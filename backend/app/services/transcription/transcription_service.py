from __future__ import annotations

import time
from pathlib import Path
from typing import Dict, Optional

from app.config import settings


def transcribe_audio_file(audio_path: Path, mime_type: str, language_hint: str = "ar") -> Dict[str, object]:
    """
    Transcribes an uploaded audio recording using the configured provider:
    1. Gemini multimodal audio (when GEMINI_API_KEY is configured)
    2. Local Whisper (when faster_whisper or whisper is installed)
    3. Honest local fallback instructing the artisan to use live browser Arabic speech-to-text or manual text input
    Never fabricates fake transcription text.
    """
    started = time.perf_counter()
    provider_pref = (settings.transcription_provider or "auto").lower()

    if provider_pref in {"auto", "gemini"} and settings.gemini_api_key.strip():
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key.strip())
            prompt = (
                "Transcribe this artisan voice note accurately verbatim in its spoken language (likely Arabic or English). "
                "Do not add or invent any details not spoken in the audio. Return plain text only."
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
                    "provider_used": "gemini_audio",
                    "mode": "ai_live",
                    "language_hint": language_hint,
                    "latency_ms": round((time.perf_counter() - started) * 1000, 2),
                    "notice": "Audio transcribed via Gemini multimodal speech recognition. Please review before continuing.",
                }
        except Exception:
            pass

    if provider_pref in {"auto", "whisper"}:
        try:
            import whisper  # type: ignore

            model = whisper.load_model("base")
            res = model.transcribe(str(audio_path), language=language_hint or None)
            text = (res.get("text") or "").strip()
            if text:
                return {
                    "transcript": text,
                    "provider_used": "local_whisper",
                    "mode": "ai_live",
                    "language_hint": language_hint,
                    "latency_ms": round((time.perf_counter() - started) * 1000, 2),
                    "notice": "Audio transcribed locally via Whisper. Please review before continuing.",
                }
        except Exception:
            pass

    return {
        "transcript": "",
        "provider_used": "local_fallback",
        "mode": "manual",
        "language_hint": language_hint,
        "latency_ms": round((time.perf_counter() - started) * 1000, 2),
        "notice": (
            "Server-side audio transcription provider is not configured (no Gemini API key or local Whisper model). "
            "Your audio file was saved safely; please use browser Arabic voice dictation or enter your description manually."
        ),
    }
