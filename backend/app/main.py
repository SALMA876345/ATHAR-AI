from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.config import settings
from app.database import SessionLocal, init_db
from app.routers import ai, artisans, auth, engagement, phase2, products
from app.security.sanitizer import rate_limiter
from app.services.ai.providers import resolve_active_provider


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "ATHAR AI | أثر — Bilingual AI-powered handicraft discovery, multimodal artisan onboarding, "
        "Digital Heritage Passport, Beyond-the-Festival customer relationships, and Economic Intelligence "
        "for local artisans in Liwa, Al Dhafra, Abu Dhabi, UAE."
    ),
    openapi_url="/api/v1/openapi.json",
    docs_url="/api/v1/docs",
    redoc_url="/api/v1/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def apply_rate_limit_and_security_headers(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    try:
        rate_limiter.check(client_ip)
    except Exception as exc:
        return JSONResponse(status_code=429, content={"detail": getattr(exc, "detail", "Rate limit exceeded.")})
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# Serve validated local uploads cleanly
app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

# Register REST API v1 routers
API_PREFIX = "/api/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(artisans.router, prefix=API_PREFIX)
app.include_router(products.router, prefix=API_PREFIX)
app.include_router(ai.router, prefix=API_PREFIX)
app.include_router(engagement.router, prefix=API_PREFIX)
app.include_router(phase2.router, prefix=API_PREFIX)


@app.get(f"{API_PREFIX}/health", tags=["System"])
def health_check():
    db_ok = False
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
            db_ok = True
    except Exception:
        db_ok = False

    _, active_provider = resolve_active_provider()
    return {
        "status": "ok" if db_ok else "degraded",
        "service": "athar-ai-backend",
        "version": settings.app_version,
        "database": "connected" if db_ok else "error",
        "ai_provider_active": active_provider,
        "local_fallback_ready": True,
    }
