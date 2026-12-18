from __future__ import annotations

import hashlib
import time
from typing import Optional

import httpx

from app.config import settings


def upload_to_cloudinary_if_configured(
    *,
    content_bytes: bytes,
    filename: str,
    content_type: str,
    media_kind: str = "image",
) -> Optional[str]:
    """
    Upload dynamic artisan media to Cloudinary Free CDN when credentials are configured.
    Returns the permanent HTTPS secure_url, or None to fall back to local /uploads/ storage.
    Uses standard signed Cloudinary Upload API via httpx (no extra SDK bloat).
    """
    if not settings.cloudinary_enabled:
        return None

    cloud_name = settings.cloudinary_cloud_name.strip()
    api_key = settings.cloudinary_api_key.strip()
    api_secret = settings.cloudinary_api_secret.strip()
    folder = settings.cloudinary_folder.strip() or "athar-ai"
    resource_type = "video" if media_kind == "audio" else "image"

    timestamp = str(int(time.time()))
    # Cloudinary signature: alphabetically sorted params + api_secret
    sign_payload = f"folder={folder}&timestamp={timestamp}{api_secret}"
    signature = hashlib.sha1(sign_payload.encode("utf-8")).hexdigest()

    url = f"https://api.cloudinary.com/v1_1/{cloud_name}/{resource_type}/upload"
    try:
        with httpx.Client(timeout=20.0) as client:
            resp = client.post(
                url,
                data={
                    "api_key": api_key,
                    "timestamp": timestamp,
                    "folder": folder,
                    "signature": signature,
                },
                files={"file": (filename, content_bytes, content_type or "application/octet-stream")},
            )
            if resp.status_code == 200:
                secure_url = resp.json().get("secure_url")
                if isinstance(secure_url, str) and secure_url.startswith("https://"):
                    return secure_url
    except Exception:
        return None
    return None
