from __future__ import annotations

import os
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent
DEFAULT_DB_PATH = BASE_DIR / "data" / "athar.db"
DEFAULT_UPLOAD_DIR = BASE_DIR / "uploads"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(PROJECT_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "ATHAR AI | أثر API"
    app_version: str = "1.0.0"
    app_env: str = "development"
    app_host: str = "127.0.0.1"
    app_port: int = 8000
    frontend_url: str = "http://127.0.0.1:3000"
    cors_origins: str = "http://127.0.0.1:3000,http://localhost:3000"

    database_url: str = f"sqlite:///{DEFAULT_DB_PATH.as_posix()}"
    upload_dir: str = str(DEFAULT_UPLOAD_DIR)
    max_upload_size_mb: int = 10

    secret_key: str = "athar-ai-local-dev-secret-key-change-in-production-2026"
    access_token_expire_minutes: int = 720
    jwt_algorithm: str = "HS256"

    # AI Provider configuration (all optional; local fallback always works)
    ai_provider: str = "auto"  # auto | gemini | ollama | local_fallback
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "llama3.2"
    transcription_provider: str = "auto"  # auto | gemini | whisper | local_fallback
    embedding_provider: str = "auto"  # auto | sentence_transformers | tfidf_hybrid

    rate_limit_requests_per_minute: int = 180

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        p = Path(self.upload_dir)
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def db_directory(self) -> Path:
        p = BASE_DIR / "data"
        p.mkdir(parents=True, exist_ok=True)
        return p


settings = Settings()
settings.db_directory
settings.upload_path
