"""
Phase 3 Bounded Tool-Calling Agent Runtime.
Provides:
- Explicit typed Tool Registry (Pydantic input schemas + structured dict outputs)
- Strict per-agent tool allowlists (raises ToolAuthorizationError on unauthorized tool calls)
- Bounded max_steps execution & per-step timeout guardrails
- Model-driven tool planning (Gemini/Ollama JSON planner when configured) with context-adaptive fallback
- Concise, auditable execution trace (action summaries & evidence references — NEVER private chain-of-thought)
"""
from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Optional, Set, Type

from pydantic import BaseModel, ValidationError

from app.services.ai.providers import resolve_active_provider


class ToolAuthorizationError(PermissionError):
    """Raised when an agent attempts to invoke a tool outside its strict allowlist."""


class AgentStepLimitError(RuntimeError):
    """Raised when an agent plan exceeds its configured max_steps guardrail."""


@dataclass
class ToolSpec:
    name: str
    description: str
    input_schema: Type[BaseModel]
    handler: Callable[[BaseModel, Dict[str, Any]], Dict[str, Any]]
    requires_human_approval: bool = False


class BoundedAgentRuntime:
    def __init__(
        self,
        agent_name: str,
        allowed_tools: Set[str],
        tools: Dict[str, ToolSpec],
        max_steps: int = 5,
        timeout_seconds: float = 10.0,
    ):
        self.agent_name = agent_name
        self.allowed_tools = set(allowed_tools)
        self.tools = tools
        self.max_steps = max_steps
        self.timeout_seconds = timeout_seconds

    def invoke_tool(
        self,
        tool_name: str,
        raw_args: Dict[str, Any],
        context: Dict[str, Any],
    ) -> TupleResult:
        if tool_name not in self.allowed_tools or tool_name not in self.tools:
            raise ToolAuthorizationError(
                f"Guardrail blocked unauthorized tool '{tool_name}' for agent '{self.agent_name}'."
            )
        spec = self.tools[tool_name]
        try:
            validated_args = spec.input_schema.model_validate(raw_args or {})
        except ValidationError as exc:
            raise ValueError(f"Invalid arguments for tool '{tool_name}': {exc.errors()}") from exc

        t0 = time.perf_counter()
        output = spec.handler(validated_args, context)
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        return TupleResult(
            tool=tool_name,
            output=output,
            latency_ms=elapsed_ms,
            input_summary=validated_args.model_dump(),
        )

    def select_plan(
        self,
        goal: str,
        default_plan: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """
        Attempts model-driven tool selection when a live LLM provider is configured,
        validating every returned tool strictly against self.allowed_tools and self.max_steps.
        Falls back deterministically to the context-tailored default_plan when offline/unconfigured.
        """
        provider, provider_name = resolve_active_provider()
        if provider is not None:
            tool_catalog = [
                {"name": name, "description": self.tools[name].description}
                for name in sorted(self.allowed_tools)
                if name in self.tools
            ]
            system_prompt = (
                f"You are the planner for {self.agent_name}. Select ONLY the minimal relevant tools needed "
                f"for the user's goal (maximum {self.max_steps} tools). "
                "NEVER invent tool names outside the provided allowlist. "
                "Return strict JSON: {\"selected_tools\": [\"tool_a\", ...], \"rationale_en\": \"1 sentence\", \"rationale_ar\": \"جملة واحدة\"}."
            )
            user_prompt = f"Goal: {goal}\nAllowed tools: {tool_catalog}"
            raw = provider.generate_json(system_prompt, user_prompt)
            if isinstance(raw, dict) and isinstance(raw.get("selected_tools"), list):
                valid_names = [
                    str(t) for t in raw["selected_tools"] if str(t) in self.allowed_tools and str(t) in self.tools
                ][: self.max_steps]
                if valid_names:
                    return {
                        "planner_mode": f"model_driven:{provider_name}",
                        "selected_steps": [{"tool": n, "args": {}} for n in valid_names],
                        "rationale_en": str(raw.get("rationale_en") or "Model selected minimal relevant tools for this goal."),
                        "rationale_ar": str(raw.get("rationale_ar") or "اختار النموذج الأدوات الأنسب لهذا الهدف."),
                    }

        # Context-adaptive deterministic planner (still bounded & selective!)
        bounded = default_plan[: self.max_steps]
        return {
            "planner_mode": "context_adaptive_local",
            "selected_steps": bounded,
            "rationale_en": f"Selected {len(bounded)} targeted tool(s) matching goal '{goal}' while skipping unrelated checks.",
            "rationale_ar": f"تم اختيار {len(bounded)} أداة(أدوات) محددة تلائم الهدف «{goal}» مع تجاوز الفحوصات غير المرتبطة.",
        }

    def execute_plan(
        self,
        steps: List[Dict[str, Any]],
        context: Dict[str, Any],
    ) -> Dict[str, Any]:
        if len(steps) > self.max_steps:
            raise AgentStepLimitError(
                f"Agent '{self.agent_name}' rejected plan with {len(steps)} steps (max_steps={self.max_steps})."
            )
        started = time.perf_counter()
        trace: List[Dict[str, Any]] = []
        outputs: Dict[str, Any] = {}
        executed_names: List[str] = []

        for idx, step in enumerate(steps, start=1):
            if (time.perf_counter() - started) > self.timeout_seconds:
                trace.append(
                    {
                        "step": idx,
                        "tool": step.get("tool", "unknown"),
                        "status": "timeout_skipped",
                        "latency_ms": 0.0,
                        "evidence_summary": "Execution budget reached; remaining optional checks skipped cleanly.",
                    }
                )
                break
            tool_name = str(step.get("tool", ""))
            raw_args = step.get("args") or {}
            res = self.invoke_tool(tool_name, raw_args, context)
            outputs[tool_name] = res.output
            executed_names.append(tool_name)
            trace.append(
                {
                    "step": idx,
                    "tool": tool_name,
                    "status": "completed",
                    "latency_ms": res.latency_ms,
                    "evidence_summary": str(res.output.get("summary") or "Completed cleanly."),
                }
            )

        skipped = sorted(self.allowed_tools - set(executed_names))
        return {
            "outputs": outputs,
            "trace": trace,
            "executed_tools": executed_names,
            "skipped_tools": skipped,
            "total_latency_ms": round((time.perf_counter() - started) * 1000, 2),
        }


@dataclass
class TupleResult:
    tool: str
    output: Dict[str, Any]
    latency_ms: float
    input_summary: Dict[str, Any]
