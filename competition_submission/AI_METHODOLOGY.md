# ATHAR AI | أثر — AI Methodology & Agent Architecture

## 1. Pluggable Multimodal Provider Layer (`providers.py`, `onboarding_service.py`, `transcription_service.py`)
- **Provider Hierarchy:** `Gemini 2.5 Flash` (when `GEMINI_API_KEY` is configured in backend `.env`) → `Local Ollama` (when daemon reachable with models; supports base64 image vision) → `Local Deterministic Bilingual NLP Fallback`.
- **Audio Transcription Hierarchy:** `Gemini 2.5 Flash multimodal audio` → `Faster-Whisper` / cached `OpenAI Whisper` → browser live Arabic dictation (`ar-AE`) & manual text fallback.
- **Structured Output Validation & Anti-Hallucination:** Every live LLM output is validated against `ValidatedAIOnboardingOutput` (Pydantic v2). Invalid JSON degrades cleanly to local fallback. An unsupported-claim scrubber flags/removes unverified claims (`"UNESCO certified"`, `"100 years old"`, invented prices) not present in the artisan's input.
- **Confidence & Evidence Indicators:** Every onboarding response explicitly reports `execution_mode`, per-field confidence scores, evidence provenance (`live_multimodal_vision` vs `fallback_image_not_inspected_no_live_key`), and missing fields.

## 2. Constraint-First Hybrid Bilingual Discovery (`discovery_service.py`)
1. **Sanitization & Multilingual Parsing:** Neutralizes EN/AR prompt injections (`12` regex families), normalizes Arabic orthography & Arabic-Indic digits (`٠–٩`), extracts explicit `min_budget` and `max_budget` in AED, and matches canonical craft concepts on word boundaries.
2. **Pre-Ranking Hard Filtering:** Strictly filters `is_published == True`, excludes `out_of_stock`, and enforces `min_budget <= price_aed <= max_budget` BEFORE any scoring—guaranteeing `0.0%` budget violations and `0.0%` product hallucinations.
3. **Hybrid Scoring:** Word (1–2 gram) + Character (`char_wb` 3–5 gram) TF-IDF cosine similarity over expanded bilingual documents (`56%` semantic / `28%` category / `16%` budget fit, plus optional relevance-constrained exposure tie-breaking evaluated strictly in `FINAL_BENCHMARK_RESULTS.md`).

## 3. Bounded Tool-Calling Agent Runtime (`agent_runtime.py`)
Both the **Artisan Opportunity Agent** and **ATHAR Memory Agent** run on `BoundedAgentRuntime`:
- **Typed Tool Registry:** 10 domain tools with Pydantic input schemas and structured outputs.
- **Context-Selective Planning:** Selects ONLY the tools needed for the requested `focus` (`auto`, `inquiries`, `bilingual_copy`, `visibility`, `reconnect`, `availability`, `discoveries`)—explicitly reporting `executed_tools` and `skipped_tools` in the Agent Activity Panel (without exposing private chain-of-thought).
- **Hard Safety Guardrails:** Strict per-agent tool allowlist (`ToolAuthorizationError` on unauthorized calls), `max_steps=5` cap (`AgentStepLimitError`), `10s` timeout budget, human-approval requirement for storefront drafts, and `HTTP 403` prohibition on autonomous price modifications.
