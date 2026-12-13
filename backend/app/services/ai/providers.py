from __future__ import annotations

import json
import logging
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Dict, Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


class BaseAIProvider(ABC):
    name: str = "base"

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

    def is_available(self) -> bool:
        return bool(settings.gemini_api_key and settings.gemini_api_key.strip())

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
                contents.append(
                    types.Part.from_bytes(data=image_path.read_bytes(), mime_type=mime)
                )

            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    response_mime_type="application/json",
                    temperature=0.2,
                ),
            )
            text = (response.text or "").strip()
            if not text:
                return None
            return json.loads(text)
        except Exception as exc:
            logger.warning("Gemini provider failed, falling back cleanly: %s", exc)
            return None


class OllamaAIProvider(BaseAIProvider):
    name = "ollama"
    _cached_available: Optional[bool] = None
    _cached_at: float = 0.0

    def is_available(self) -> bool:
        import time

        if settings.ai_provider == "local_fallback":
            return False
        now = time.monotonic()
        if self._cached_available is not None and (now - self._cached_at) < 60.0:
            return self._cached_available
        try:
            resp = httpx.get(f"{settings.ollama_base_url}/api/tags", timeout=0.35)
            if resp.status_code == 200:
                models = resp.json().get("models", [])
                OllamaAIProvider._cached_available = len(models) > 0
            else:
                OllamaAIProvider._cached_available = False
        except Exception:
            OllamaAIProvider._cached_available = False
        OllamaAIProvider._cached_at = now
        return bool(OllamaAIProvider._cached_available)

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
            if image_path and image_path.exists():
                import base64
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
                timeout=12.0,
            )
            if resp.status_code != 200:
                return None
            content = resp.json().get("message", {}).get("content", "")
            return json.loads(content)
        except Exception as exc:
            logger.warning("Ollama provider failed, falling back cleanly: %s", exc)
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

    # auto mode: Gemini -> Ollama -> local_deterministic_nlp
    g = GeminiAIProvider()
    if g.is_available():
        return g, "gemini"
    o = OllamaAIProvider()
    if o.is_available():
        return o, "ollama"
    return None, "local_deterministic_nlp"
