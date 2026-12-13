from __future__ import annotations

import logging
import time
from pathlib import Path
from typing import Dict

from app.config import settings
from app.services.ai.providers import GeminiAIProvider

logger = logging.getLogger(__name__)


def transcribe_audio_file(audio_path: Path, mime_type: str, language_hint: str = "ar") -> Dict[str, object]:
    """
    Transcribes an uploaded audio recording using the configured provider hierarchy:
    1. Gemini multimodal audio (when GEMINI_API_KEY is securely configured in backend .env)
    2. Local faster_whisper or openai-whisper (when model weights are available locally)
    3. Honest manual/browser-dictation fallback (never fabricates fake transcript text)
    """
    started = time.perf_counter()
    provider_pref = (settings.transcription_provider or "auto").lower()

    if provider_pref in {"auto", "gemini"} and GeminiAIProvider().is_available():
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key.strip())
            prompt = (
                "Transcribe this artisan voice note verbatim in its spoken language (Arabic or English). "
                "Do not translate, summarize, or invent any product facts or prices not spoken in the audio. "
                "Return plain transcript text only."
            )
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=[
                    prompt,
                    types.Part.from_bytes(data=audio_path.read_bytes(), mime_type=mime_type or "audio/webm"),
                ],
            )
            text = (response.text or "").strip()
            if text:
                return {
                    "transcript": text,
                    "provider_used": f"gemini_audio:{settings.gemini_model}",
                    "execution_mode": "gemini_multimodal_live",
                    "mode": "ai_live",
                    "language_hint": language_hint,
                    "latency_ms": round((time.perf_counter() - started) * 1000, 2),
                    "notice": "Audio transcribed via live Gemini multimodal speech recognition. Please verify accuracy before continuing.",
                }
        except Exception as exc:
            logger.warning("Gemini audio transcription failed safely: %s", type(exc).__name__)

    if provider_pref in {"auto", "whisper"}:
        # Try faster_whisper first, then openai-whisper only if cached locally (avoid surprise network downloads in offline mode)
        try:
            from faster_whisper import WhisperModel  # type: ignore

            model = WhisperModel(settings.whisper_model_size, device="cpu", compute_type="int8", local_files_only=True)
            segments, _ = model.transcribe(str(audio_path), language=language_hint or None)
            text = " ".join(s.text.strip() for s in segments).strip()
            if text:
                return {
                    "transcript": text,
                    "provider_used": f"faster_whisper:{settings.whisper_model_size}",
                    "execution_mode": "whisper_local_live",
                    "mode": "ai_live",
                    "language_hint": language_hint,
                    "latency_ms": round((time.perf_counter() - started) * 1000, 2),
                    "notice": "Audio transcribed locally via Faster-Whisper. Please verify accuracy before continuing.",
                }
        except Exception as exc:
            logger.debug("faster_whisper unavailable locally: %s", type(exc).__name__)

        try:
            cache_dir = Path.home() / ".cache" / "whisper"
            cached_pt = list(cache_dir.glob("*.pt")) if cache_dir.exists() else []
            if cached_pt:
                import whisper  # type: ignore

                model = whisper.load_model(settings.whisper_model_size, download_root=str(cache_dir))
                res = model.transcribe(str(audio_path), language=language_hint or None)
                text = (res.get("text") or "").strip()
                if text:
                    return {
                        "transcript": text,
                        "provider_used": f"openai_whisper:{settings.whisper_model_size}",
                        "execution_mode": "whisper_local_live",
                        "mode": "ai_live",
                        "language_hint": language_hint,
                        "latency_ms": round((time.perf_counter() - started) * 1000, 2),
                        "notice": "Audio transcribed locally via OpenAI Whisper. Please verify accuracy before continuing.",
                    }
        except Exception as exc:
            logger.warning("Local Whisper transcription failed safely: %s", type(exc).__name__)

    return {
        "transcript": "",
        "provider_used": "local_fallback",
        "execution_mode": "local_deterministic_fallback",
        "mode": "manual",
        "language_hint": language_hint,
        "latency_ms": round((time.perf_counter() - started) * 1000, 2),
        "notice": (
            "No live speech transcription provider is configured (GEMINI_API_KEY is unset and no local Whisper weights are cached). "
            "Your audio file was saved safely; use live browser Arabic dictation (ar-AE) or type notes manually."
        ),
    }
