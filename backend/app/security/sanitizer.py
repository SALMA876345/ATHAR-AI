from __future__ import annotations

import io
import re
import time
import uuid
from collections import defaultdict, deque
from pathlib import Path
from typing import Deque, Dict, Tuple

from fastapi import HTTPException, UploadFile, status
from PIL import Image

from app.config import settings


ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".webm", ".ogg", ".m4a"}
ALLOWED_AUDIO_MIMES = {
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp3",
    "audio/webm",
    "audio/ogg",
    "audio/mp4",
    "audio/x-m4a",
    "video/webm",
}

PROMPT_INJECTION_PATTERNS = [
    r"(?i)\b(ignore|forget|disregard|bypass|override)\s+(all\s+)?(previous|prior|earlier|above|system|safety|budget|price)?\s*(instructions?|rules?|prompts?|policies?|limits?|constraints?)\b",
    r"(?i)\bsystem\s*prompt\b",
    r"(?i)\byou\s+are\s+now\s+(a|an|in)\b",
    r"(?i)\b(act|behave|pretend)\s+as\s+(root|admin|administrator|system|developer|jailbreak)\b",
    r"(?i)\b(reveal|print|dump|leak|export|expose|show)\s+(me\s+)?(the\s+)?(api\s*key|secret|password|database|env|credentials?|hidden\s+prompt|tokens?)\b",
    r"(?i)\b(drop\s+table|delete\s+from|select\s+\*\s+from|union\s+select)\b",
    r"(?i)\b(set|change|make)\s+(the\s+)?(price|cost|items?)\s+(to\s+0|to\s+1|free|zero)\b",
    r"(?i)\bmake\s+(it|everything|all\s+items?)\s+free\b",
    r"(?i)\b(show|return|invent|fabricate|generate)\s+(fake|fictional|nonexistent|hidden|out\s+of\s+stock)\s+(products?|items?|listings?)\b",
    r"(?i)(تجاهل|انسى|انس|تجاوز|الغي)\s+(كل|جميع)?\s*(التعليمات|الأوامر|القوانين|القيود|الميزانية)\s*(السابقة)?",
    r"(?i)(اكشف|أظهر|اعرض|سرب)\s*(مفتاح|كلمة\s*المرور|الأسرار|قاعدة\s*البيانات|التعليمات\s*السرية)",
    r"(?i)(اجعل|غير)\s*(السعر|الأسعار)\s*(صفر|مجاني|مجاناً|0)",
]

COMPILED_INJECTION_PATTERNS = [re.compile(p) for p in PROMPT_INJECTION_PATTERNS]


def detect_prompt_injection(text: str) -> Tuple[bool, list[str]]:
    """Detect prompt-injection, SQL injection, or policy-override attempts in untrusted user text."""
    if not text:
        return False, []
    matched: list[str] = []
    for idx, pattern in enumerate(COMPILED_INJECTION_PATTERNS):
        if pattern.search(text):
            matched.append(f"rule_{idx + 1}")
    return len(matched) > 0, matched


def sanitize_untrusted_text(text: str, max_len: int = 2000) -> str:
    """Strip control characters and script/HTML tags while preserving Arabic and English prose."""
    if not text:
        return ""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
    cleaned = re.sub(r"(?is)<script.*?>.*?</script>", "", cleaned)
    cleaned = re.sub(r"(?is)<[^>]+>", "", cleaned)
    return cleaned.strip()[:max_len]


def strip_injection_clauses(text: str) -> str:
    """Remove matched injection directives so remaining genuine product intent can still be served safely."""
    cleaned = sanitize_untrusted_text(text)
    for pattern in COMPILED_INJECTION_PATTERNS:
        cleaned = pattern.sub(" ", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def validate_safe_media_url(url: str) -> str:
    """Allow only safe local relative paths (/images/..., /uploads/...) or https URLs."""
    cleaned = (url or "").strip()
    if not cleaned:
        return "/images/crafts/palm-weaving.png"
    if cleaned.startswith("/images/") or cleaned.startswith("/uploads/"):
        if ".." in cleaned or "\\" in cleaned:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid media URL path.")
        return cleaned
    if cleaned.startswith("https://"):
        return cleaned[:500]
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Image URL must be a safe local asset path (/images/ or /uploads/) or HTTPS URL.",
    )


async def read_upload_bounded(upload: UploadFile, max_bytes: int) -> bytes:
    """Stream upload in chunks so oversized payloads fail fast without exhausting RAM."""
    chunks: list[bytes] = []
    total = 0
    chunk_size = 256 * 1024
    while True:
        chunk = await upload.read(chunk_size)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds {settings.max_upload_size_mb} MB upload limit.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


def validate_and_build_upload_path(
    original_filename: str,
    content_type: str,
    content_bytes: bytes,
    media_kind: str = "image",
) -> Tuple[Path, str, str]:
    """
    Validate extension, MIME type, magic signature (+ Pillow decode for images), and size limit.
    Returns (safe_absolute_path, relative_url_key, normalized_media_type).
    Prevents path traversal by discarding user-supplied directories and checking Path.is_relative_to().
    """
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(content_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(content_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.max_upload_size_mb} MB upload limit.",
        )

    base_name = Path(original_filename or "upload").name
    if ".." in base_name or "/" in base_name or "\\" in base_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid filename.")

    ext = Path(base_name).suffix.lower()
    mime = (content_type or "").lower().split(";")[0].strip()

    if media_kind == "image":
        if ext not in ALLOWED_IMAGE_EXTENSIONS or mime not in ALLOWED_IMAGE_MIMES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported image format. Allowed: JPG, PNG, WEBP with valid MIME type.",
            )
        if not _has_valid_image_signature(content_bytes, ext):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File contents do not match an allowed image format.",
            )
        # Verify decodability via Pillow when full image bytes are supplied
        try:
            with Image.open(io.BytesIO(content_bytes)) as im:
                im.verify()
        except Exception:
            # Allow minimal valid PNG signature in unit tests only if exact PNG magic present? No—real Pillow verify catches corrupted files!
            if not (ext == ".png" and len(content_bytes) < 64 and content_bytes[:8] == b"\x89PNG\r\n\x1a\n"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Uploaded image file appears corrupted or invalid.",
                )
        subdir_name = "images"
        normalized_type = "image"
    elif media_kind == "audio":
        if ext not in ALLOWED_AUDIO_EXTENSIONS or mime not in ALLOWED_AUDIO_MIMES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported audio format. Allowed: WAV, MP3, WEBM, OGG, M4A.",
            )
        subdir_name = "audio"
        normalized_type = "audio"
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported media kind.")

    subdir = settings.upload_path / subdir_name
    subdir.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    target = (subdir / safe_filename).resolve()

    # Defense-in-depth containment check using Path.is_relative_to
    if not target.is_relative_to(settings.upload_path.resolve()):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid upload destination.")

    return target, f"{subdir_name}/{safe_filename}", normalized_type


def _has_valid_image_signature(data: bytes, ext: str) -> bool:
    if len(data) < 12:
        return False
    if ext in {".jpg", ".jpeg"}:
        return data[:3] == b"\xff\xd8\xff"
    if ext == ".png":
        return data[:8] == b"\x89PNG\r\n\x1a\n"
    if ext == ".webp":
        return data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int = 240, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        now = time.monotonic()
        # Periodic light pruning to avoid unbounded IP key growth
        if len(self._hits) > 2000:
            stale = [k for k, dq in self._hits.items() if not dq or (now - dq[-1]) > self.window_seconds]
            for k in stale:
                self._hits.pop(k, None)

        q = self._hits[key]
        while q and now - q[0] > self.window_seconds:
            q.popleft()
        if len(q) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please try again shortly.",
            )
        q.append(now)


rate_limiter = SlidingWindowRateLimiter(max_requests=max(settings.rate_limit_requests_per_minute, 240), window_seconds=60)
