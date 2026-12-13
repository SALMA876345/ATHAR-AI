from __future__ import annotations

import base64
import json
import logging
import re
import time
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


def _extract_json_object(raw_text: str) -> Optional[Dict[str, Any]]:
    """Safely parse strict JSON from a model response (handling optional markdown code fences)."""
    if not raw_text:
        return None
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned).strip()
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


class BaseAIProvider(ABC):
    name: str = "base"
    execution_mode: str = "local_deterministic_fallback"

    @abstractmethod
    def is_available(self) -> bool:
        raise NotImplementedError

    @abstractmethod
    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        image_path: Optional[Path] = None,
    ) -> Optional[Dict[str, Any]]:
        raise NotImplementedError


class GeminiAIProvider(BaseAIProvider):
    name = "gemini"
    execution_mode = "gemini_multimodal_live"

    def is_available(self) -> bool:
        key = (settings.gemini_api_key or "").strip()
        return bool(key) and not key.lower().startswith("your-") and len(key) >= 16

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        image_path: Optional[Path] = None,
    ) -> Optional[Dict[str, Any]]:
        if not self.is_available():
            return None
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key.strip())
            contents: list[Any] = [user_prompt]
            if image_path and image_path.exists():
                ext = image_path.suffix.lower()
                mime = "image/png" if ext == ".png" else ("image/webp" if ext == ".webp" else "image/jpeg")
                contents.append(types.Part.from_bytes(data=image_path.read_bytes(), mime_type=mime))

            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    response_mime_type="application/json",
                    temperature=0.15,
                ),
            )
            return _extract_json_object(response.text or "")
        except Exception as exc:
            logger.warning("Gemini provider failed safely (%s); degrading to local fallback.", type(exc).__name__)
            return None


class OllamaAIProvider(BaseAIProvider):
    name = "ollama"
    execution_mode = "ollama_local_live"
    _cached_available: Optional[bool] = None
    _cached_models: list[str] = []
    _cached_at: float = 0.0

    @staticmethod
    def _model_matches(installed_name: str, requested: str) -> bool:
        inst = installed_name.strip().lower()
        req = requested.strip().lower()
        if not req:
            return False
        return inst == req or inst == f"{req}:latest" or inst.split(":")[0] == req

    @staticmethod
    def _supports_vision(model_name: str) -> bool:
        m = model_name.lower()
        return any(tok in m for tok in ("vision", "llava", "vl", "gemma3", "minicpm-v", "bakllava"))

    def _probe(self) -> tuple[bool, list[str]]:
        if settings.ai_provider == "local_fallback":
            return False, []
        now = time.monotonic()
        if self._cached_available is not None and (now - self._cached_at) < 60.0:
            return bool(self._cached_available), list(self._cached_models)
        try:
            resp = httpx.get(f"{settings.ollama_base_url}/api/tags", timeout=0.35)
            if resp.status_code == 200:
                models = [
                    str(m.get("name", ""))
                    for m in resp.json().get("models", [])
                    if isinstance(m, dict) and m.get("name")
                ]
                has_requested = any(self._model_matches(m, settings.ollama_model) for m in models)
                OllamaAIProvider._cached_models = models
                OllamaAIProvider._cached_available = has_requested
            else:
                OllamaAIProvider._cached_models = []
                OllamaAIProvider._cached_available = False
        except Exception:
            OllamaAIProvider._cached_models = []
            OllamaAIProvider._cached_available = False
        OllamaAIProvider._cached_at = now
        return bool(OllamaAIProvider._cached_available), list(OllamaAIProvider._cached_models)

    def is_available(self) -> bool:
        ok, _ = self._probe()
        return ok

    def installed_models(self) -> list[str]:
        _, models = self._probe()
        return models

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        image_path: Optional[Path] = None,
    ) -> Optional[Dict[str, Any]]:
        if not self.is_available():
            return None
        try:
            user_msg: Dict[str, Any] = {"role": "user", "content": user_prompt}
            if image_path and image_path.exists() and self._supports_vision(settings.ollama_model):
                user_msg["images"] = [base64.b64encode(image_path.read_bytes()).decode("ascii")]
            payload = {
                "model": settings.ollama_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    user_msg,
                ],
                "format": "json",
                "stream": False,
            }
            resp = httpx.post(
                f"{settings.ollama_base_url}/api/chat",
                json=payload,
                timeout=settings.ai_timeout_seconds,
            )
            if resp.status_code != 200:
                return None
            content = resp.json().get("message", {}).get("content", "")
            return _extract_json_object(content)
        except Exception as exc:
            logger.warning("Ollama provider failed safely (%s); degrading to local fallback.", type(exc).__name__)
            return None


def resolve_active_provider() -> tuple[Optional[BaseAIProvider], str]:
    mode = (settings.ai_provider or "auto").lower().strip()
    if mode == "local_fallback":
        return None, "local_deterministic_nlp"
    if mode == "gemini":
        g = GeminiAIProvider()
        return (g, "gemini") if g.is_available() else (None, "local_deterministic_nlp")
    if mode == "ollama":
        o = OllamaAIProvider()
        return (o, "ollama") if o.is_available() else (None, "local_deterministic_nlp")

    g = GeminiAIProvider()
    if g.is_available():
        return g, "gemini"
    o = OllamaAIProvider()
    if o.is_available():
        return o, "ollama"
    return None, "local_deterministic_nlp"


def get_provider_diagnostics() -> Dict[str, Any]:
    """Safe diagnostics report (NEVER exposes API keys or secrets)."""
    g = GeminiAIProvider()
    o = OllamaAIProvider()
    active_obj, active_name = resolve_active_provider()
    return {
        "configured_mode": settings.ai_provider,
        "active_provider": active_name,
        "execution_mode": active_obj.execution_mode if active_obj else "local_deterministic_fallback",
        "gemini_configured": g.is_available(),
        "gemini_model": settings.gemini_model,
        "ollama_reachable_with_models": o.is_available(),
        "ollama_model": settings.ollama_model,
        "ollama_installed_models": o.installed_models(),
        "local_fallback_ready": True,
    }
