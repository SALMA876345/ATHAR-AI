from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.entities import Artisan, User
from app.schemas.api import (
    DiscoveryRequest,
    DiscoveryResponse,
    OnboardingAnalysisResponse,
    OnboardingAnalyzeRequest,
    OpportunityApplyRequest,
)
from app.security.auth import get_current_user, get_optional_user, record_audit_log, require_roles
from app.security.sanitizer import read_upload_bounded, validate_and_build_upload_path
from app.services.ai.onboarding_service import analyze_onboarding_input
from app.services.ai.opportunity_agent import apply_approved_opportunity_draft, run_artisan_opportunity_agent
from app.services.recommendations.discovery_service import recommend_products
from app.services.transcription.transcription_service import transcribe_audio_file
from app.utils.serializers import serialize_product

router = APIRouter(tags=["AI & Discovery"])


@router.post("/ai/onboarding/analyze", response_model=OnboardingAnalysisResponse)
def onboarding_analyze(
    payload: OnboardingAnalyzeRequest,
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    return analyze_onboarding_input(db, payload, user_id=user.id)


@router.post("/ai/transcribe")
async def transcribe_voice_note(
    file: UploadFile = File(...),
    language_hint: str = Form("ar"),
    user: User = Depends(require_roles("artisan", "organizer")),
):
    content = await read_upload_bounded(file, settings.max_upload_size_mb * 1024 * 1024)
    target_path, relative_key, _ = validate_and_build_upload_path(
        original_filename=file.filename or "voice.webm",
        content_type=file.content_type or "audio/webm",
        content_bytes=content,
        media_kind="audio",
    )
    target_path.write_bytes(content)
    result = transcribe_audio_file(target_path, file.content_type or "audio/webm", language_hint=language_hint)
    result["audio_url"] = f"/uploads/{relative_key}"
    return result


@router.post("/discovery/recommend", response_model=DiscoveryResponse)
def discovery_recommend(
    payload: DiscoveryRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    return recommend_products(db, payload, user_id=user.id if user else None, log_event=True)


@router.get("/agent/opportunities")
def get_artisan_opportunities(
    focus: str = "auto",
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
    if not artisan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No artisan profile linked to this account yet.",
        )
    return run_artisan_opportunity_agent(db, artisan, focus=focus)


@router.post("/agent/opportunities/apply")
def apply_opportunity_draft(
    payload: OpportunityApplyRequest,
    request: Request,
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
    if not artisan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No artisan profile found.")
    updated = apply_approved_opportunity_draft(
        db=db,
        artisan=artisan,
        product_id=payload.product_id,
        field_updates=payload.field_updates,
        human_approved=payload.human_approved,
    )
    record_audit_log(
        db,
        "opportunity_agent_apply",
        "product",
        str(updated.id),
        actor_user_id=user.id,
        details={"opportunity_id": payload.opportunity_id, "fields": list(payload.field_updates.keys())},
        request=request,
    )
    db.commit()
    return {"status": "applied", "product": serialize_product(updated)}
