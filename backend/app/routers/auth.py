from __future__ import annotations

import secrets
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.entities import Artisan, User
from app.schemas.api import AuthResponse, LoginRequest, RegisterRequest, UserSummary
from app.security.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    record_audit_log,
    verify_password,
)
from app.security.sanitizer import sanitize_untrusted_text
from app.services.passport.qr_service import ensure_artisan_qr, get_or_create_passport
from app.utils.serializers import make_slug

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _to_user_summary(db: Session, user: User) -> UserSummary:
    artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
    return UserSummary(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        full_name_ar=user.full_name_ar,
        role=user.role,
        preferred_locale=user.preferred_locale,
        is_demo=user.is_demo,
        artisan_id=artisan.id if artisan else None,
        artisan_slug=artisan.slug if artisan else None,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    if settings.is_public_testing and payload.role != "visitor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Self-registration is limited to Visitor accounts during public participant testing.",
        )
    existing = db.execute(select(User).where(User.email == payload.email)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    user = User(
        email=payload.email,
        full_name=sanitize_untrusted_text(payload.full_name, 160),
        full_name_ar=sanitize_untrusted_text(payload.full_name_ar or payload.full_name, 160),
        password_hash=hash_password(payload.password),
        role=payload.role,
        preferred_locale=payload.preferred_locale,
        is_demo=False,
    )
    db.add(user)
    db.flush()

    if payload.role == "artisan":
        b_en = sanitize_untrusted_text(payload.business_name_en or f"{user.full_name} Crafts", 180)
        b_ar = sanitize_untrusted_text(payload.business_name_ar or f"حرف {user.full_name}", 180)
        artisan = Artisan(
            user_id=user.id,
            slug=make_slug(b_en),
            business_name_en=b_en,
            business_name_ar=b_ar,
            craft_specialty_en=sanitize_untrusted_text(payload.craft_specialty_en or "Traditional Emirati Handicrafts", 160),
            craft_specialty_ar=sanitize_untrusted_text(payload.craft_specialty_ar or "الحرف الإماراتية التقليدية", 160),
            qr_code_token=f"athar-art-{secrets.token_hex(6)}",
            is_demo=False,
        )
        db.add(artisan)
        db.flush()
        ensure_artisan_qr(db, artisan)

    get_or_create_passport(db, user)
    record_audit_log(db, "user_register", "user", str(user.id), actor_user_id=user.id, details={"role": user.role}, request=request)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    return AuthResponse(access_token=token, user=_to_user_summary(db, user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if settings.is_public_testing and user.is_demo and user.role in {"artisan", "organizer"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Privileged demo accounts (Artisan / Organizer) are disabled in Public Testing Mode. "
                "Please sign in with the Demo Visitor account or create a Visitor account."
            ),
        )

    record_audit_log(db, "user_login", "user", str(user.id), actor_user_id=user.id, request=request)
    db.commit()
    token = create_access_token(user)
    return AuthResponse(access_token=token, user=_to_user_summary(db, user))


@router.get("/me", response_model=UserSummary)
def get_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _to_user_summary(db, user)


@router.get("/demo-accounts")
def list_demo_accounts():
    """Returns clearly labeled synthetic demo credentials for judges and evaluators."""
    accounts = [
        {
            "role": "visitor",
            "label_en": "Demo Visitor — Layla Al Mansoori",
            "label_ar": "زائر تجريبي — ليلى المنصوري",
            "email": "visitor@athar-demo.ae",
            "password": "DemoPassword123!",
        }
    ]
    if not settings.is_public_testing:
        accounts.extend(
            [
                {
                    "role": "artisan",
                    "label_en": "Demo Artisan — Umm Rashid Khoos Workshop (Fictional)",
                    "label_ar": "حرفي تجريبي — ورشة أم راشد للخوص (بيانات تجريبية)",
                    "email": "artisan@athar-demo.ae",
                    "password": "DemoPassword123!",
                },
                {
                    "role": "organizer",
                    "label_en": "Demo Organizer — Al Dhafra Heritage Coordinator",
                    "label_ar": "منظم تجريبي — منسق تراث الظفرة",
                    "email": "organizer@athar-demo.ae",
                    "password": "DemoPassword123!",
                },
            ]
        )
    return {
        "notice": (
            "Public Testing Mode active: privileged demo accounts (Artisan / Organizer) are disabled for security."
            if settings.is_public_testing
            else "Fictional demonstration accounts seeded for evaluation only."
        ),
        "public_testing_mode": settings.is_public_testing,
        "accounts": accounts,
    }
