from __future__ import annotations

import secrets
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.entities import Artisan, Product, User
from app.schemas.api import ArtisanBase, ArtisanOut, ProductOut
from app.security.auth import get_optional_user, record_audit_log, require_roles
from app.security.sanitizer import sanitize_untrusted_text
from app.services.analytics.analytics_service import log_analytics_event
from app.services.passport.qr_service import ensure_artisan_qr, generate_qr_svg
from app.utils.serializers import make_slug, normalize_arabic, serialize_artisan, serialize_product

router = APIRouter(prefix="/artisans", tags=["Artisans"])


@router.get("", response_model=List[ArtisanOut])
def list_artisans(
    search: Optional[str] = Query(None, max_length=120),
    village: Optional[str] = Query(None, max_length=100),
    catalog_mode: str = Query("all"),
    listing_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Artisan)
        .options(joinedload(Artisan.products), joinedload(Artisan.qr_code))
        .order_by(Artisan.created_at.desc())
    )
    if listing_type in {"source_verified_public", "participating_artisan", "demo"}:
        stmt = stmt.where(Artisan.listing_type == listing_type)
    elif catalog_mode == "verified_only":
        stmt = stmt.where(Artisan.listing_type.in_(["source_verified_public", "participating_artisan"]))
    elif catalog_mode == "demo":
        stmt = stmt.where(Artisan.listing_type == "demo")

    artisans = db.execute(stmt).scalars().unique().all()
    results = []
    q_norm = normalize_arabic(search or "").lower().strip()
    for a in artisans:
        if village and village.lower() not in (a.village or "").lower() and village.lower() not in (a.region or "").lower():
            continue
        if q_norm:
            hay = normalize_arabic(
                f"{a.business_name_en} {a.business_name_ar} {a.craft_specialty_en} {a.craft_specialty_ar} {a.village} {a.region}"
            ).lower()
            if q_norm not in hay:
                continue
        results.append(serialize_artisan(a))
    tier_rank = {"participating_artisan": 0, "source_verified_public": 1, "demo": 2}
    results.sort(key=lambda a: (tier_rank.get(a.listing_type, 2), -a.product_count, a.id))
    return results


@router.get("/{id_or_slug}")
def get_artisan_detail(
    id_or_slug: str,
    locale: str = Query("en"),
    session_id: str = Query("web-session"),
    channel: str = Query("storefront"),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if id_or_slug.isdigit():
        artisan = (
            db.execute(
                select(Artisan)
                .options(joinedload(Artisan.products), joinedload(Artisan.qr_code))
                .where(Artisan.id == int(id_or_slug))
            )
            .scalars()
            .unique()
            .first()
        )
    else:
        artisan = (
            db.execute(
                select(Artisan)
                .options(joinedload(Artisan.products), joinedload(Artisan.qr_code))
                .where(Artisan.slug == id_or_slug)
            )
            .scalars()
            .unique()
            .first()
        )

    if not artisan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Artisan storefront not found.")

    qr = ensure_artisan_qr(db, artisan)
    log_analytics_event(
        db,
        event_type="artisan_view",
        user_id=user.id if user else None,
        session_id=session_id,
        artisan_id=artisan.id,
        locale=locale,
        metadata={"channel": channel},
        is_demo=False,
    )
    if channel == "post_festival":
        log_analytics_event(
            db,
            event_type="post_festival_visit",
            user_id=user.id if user else None,
            session_id=session_id,
            artisan_id=artisan.id,
            locale=locale,
            metadata={"source": "artisan_storefront"},
            is_demo=False,
        )
    db.commit()

    published_products = [serialize_product(p) for p in artisan.products if p.is_published]
    return {
        "artisan": serialize_artisan(artisan, product_count=len(published_products)),
        "products": published_products,
        "qr": {
            "short_code": qr.short_code,
            "code_value": qr.code_value,
            "token": artisan.qr_code_token,
            "scan_count": qr.scan_count,
        },
    }


@router.get("/{artisan_id}/qr")
def get_artisan_qr_code(artisan_id: int, db: Session = Depends(get_db)):
    artisan = db.get(Artisan, artisan_id)
    if not artisan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Artisan not found.")
    qr = ensure_artisan_qr(db, artisan)
    db.commit()
    svg = generate_qr_svg(qr.code_value)
    return {
        "artisan_id": artisan.id,
        "artisan_slug": artisan.slug,
        "business_name_en": artisan.business_name_en,
        "business_name_ar": artisan.business_name_ar,
        "short_code": qr.short_code,
        "token": artisan.qr_code_token,
        "code_value": qr.code_value,
        "scan_count": qr.scan_count,
        "svg": svg,
    }


@router.post("", response_model=ArtisanOut)
def upsert_my_artisan_profile(
    payload: ArtisanBase,
    request: Request,
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
    if artisan:
        artisan.business_name_en = sanitize_untrusted_text(payload.business_name_en, 180)
        artisan.business_name_ar = sanitize_untrusted_text(payload.business_name_ar, 180)
        artisan.craft_specialty_en = sanitize_untrusted_text(payload.craft_specialty_en, 160)
        artisan.craft_specialty_ar = sanitize_untrusted_text(payload.craft_specialty_ar, 160)
        artisan.bio_en = sanitize_untrusted_text(payload.bio_en, 2000)
        artisan.bio_ar = sanitize_untrusted_text(payload.bio_ar, 2000)
        artisan.heritage_story_en = sanitize_untrusted_text(payload.heritage_story_en, 2500)
        artisan.heritage_story_ar = sanitize_untrusted_text(payload.heritage_story_ar, 2500)
        artisan.location_en = sanitize_untrusted_text(payload.location_en, 160)
        artisan.location_ar = sanitize_untrusted_text(payload.location_ar, 160)
        artisan.village = sanitize_untrusted_text(payload.village, 100)
        artisan.years_active = payload.years_active
    else:
        artisan = Artisan(
            user_id=user.id,
            slug=make_slug(payload.business_name_en),
            business_name_en=sanitize_untrusted_text(payload.business_name_en, 180),
            business_name_ar=sanitize_untrusted_text(payload.business_name_ar, 180),
            craft_specialty_en=sanitize_untrusted_text(payload.craft_specialty_en, 160),
            craft_specialty_ar=sanitize_untrusted_text(payload.craft_specialty_ar, 160),
            bio_en=sanitize_untrusted_text(payload.bio_en, 2000),
            bio_ar=sanitize_untrusted_text(payload.bio_ar, 2000),
            heritage_story_en=sanitize_untrusted_text(payload.heritage_story_en, 2500),
            heritage_story_ar=sanitize_untrusted_text(payload.heritage_story_ar, 2500),
            location_en=sanitize_untrusted_text(payload.location_en, 160),
            location_ar=sanitize_untrusted_text(payload.location_ar, 160),
            village=sanitize_untrusted_text(payload.village, 100),
            years_active=payload.years_active,
            qr_code_token=f"athar-art-{secrets.token_hex(6)}",
            is_demo=False,
        )
        db.add(artisan)
        db.flush()
        ensure_artisan_qr(db, artisan)

    record_audit_log(db, "artisan_profile_upsert", "artisan", str(artisan.id), actor_user_id=user.id, request=request)
    db.commit()
    db.refresh(artisan)
    return serialize_artisan(artisan)
