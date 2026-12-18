from __future__ import annotations

import json
import secrets
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.models.entities import Artisan, CulturalStory, Product, ProductMedia, User
from app.schemas.api import ALLOWED_CATEGORIES, CulturalStoryOut, ProductCreateRequest, ProductOut, ProductUpdateRequest
from app.security.auth import get_current_user, get_optional_user, record_audit_log, require_roles
from app.security.sanitizer import (
    read_upload_bounded,
    sanitize_untrusted_text,
    validate_and_build_upload_path,
    validate_safe_media_url,
)
from app.services.analytics.analytics_service import log_analytics_event
from app.services.media_storage import upload_to_cloudinary_if_configured
from app.services.passport.qr_service import ensure_artisan_qr
from app.utils.serializers import CATEGORY_LABELS, make_slug, normalize_arabic, serialize_product

router = APIRouter(tags=["Products & Media"])


@router.get("/categories")
def list_categories():
    return [
        {"key": k, "label_en": v["en"], "label_ar": v["ar"]}
        for k, v in CATEGORY_LABELS.items()
    ]


@router.get("/cultural-stories", response_model=List[CulturalStoryOut])
def list_cultural_stories(
    craft_key: Optional[str] = Query(None, max_length=80),
    db: Session = Depends(get_db),
):
    stmt = select(CulturalStory).order_by(CulturalStory.id.asc())
    if craft_key:
        # Map related craft keys to the 7 core stories when exact match isn't found
        alias = {
            "date_craft_packaging": "liwa_dates",
            "traditional_baskets": "palm_frond_weaving",
            "mabkhara_burners": "incense_and_perfumery",
            "handmade_gifts": "liwa_dates",
            "traditional_foods": "liwa_dates",
            "household_crafts": "palm_frond_weaving",
            "contemporary_emirati_crafts": "talli_embroidery",
            "heritage_jewelry": "al_talli_embroidery",
            "cultural_souvenirs": "al_sadu_weaving",
        }.get(craft_key, craft_key)
        exact = db.execute(select(CulturalStory).where(CulturalStory.craft_key == craft_key)).scalars().all()
        if exact:
            return exact
        mapped = db.execute(select(CulturalStory).where(CulturalStory.craft_key == alias)).scalars().all()
        if mapped:
            return mapped
    return db.execute(stmt).scalars().all()


@router.get("/catalog/summary")
def get_catalog_summary(db: Session = Depends(get_db)):
    artisans = db.execute(select(Artisan)).scalars().all()
    products = db.execute(select(Product).where(Product.is_published == True)).scalars().all()  # noqa: E712
    stories_count = len(db.execute(select(CulturalStory.id)).scalars().all())
    verified_businesses = [a for a in artisans if a.listing_type == "source_verified_public"]
    participating_sellers = [a for a in artisans if a.listing_type == "participating_artisan" or a.is_participating_seller]
    demo_artisans = [a for a in artisans if a.listing_type == "demo" or a.is_demo]

    verified_products = [p for p in products if p.listing_type == "source_verified_public"]
    participating_products = [p for p in products if p.listing_type == "participating_artisan"]
    demo_products = [p for p in products if p.listing_type == "demo" or p.is_demo]

    liwa_dhafra_verified = [
        p for p in verified_products
        if p.artisan and ("liwa" in (p.artisan.region or p.artisan.village or "").lower() or "dhafra" in (p.artisan.region or p.artisan.village or "").lower())
    ]
    return {
        "researched_businesses": len(verified_businesses),
        "consenting_participating_sellers": len(participating_sellers),
        "demo_workshops": len(demo_artisans),
        "verified_products": len(verified_products),
        "verified_liwa_al_dhafra_products": len(liwa_dhafra_verified),
        "verified_products_with_published_price": sum(1 for p in verified_products if p.price_aed is not None),
        "verified_products_price_on_request": sum(1 for p in verified_products if p.price_aed is None),
        "participating_products": len(participating_products),
        "demo_products": len(demo_products),
        "total_published_products": len(products),
        "cultural_stories_count": stories_count,
    }


@router.get("/products", response_model=List[ProductOut])
def list_products(
    search: Optional[str] = Query(None, max_length=160),
    category: Optional[str] = Query(None, max_length=80),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, gt=0),
    artisan_id: Optional[int] = Query(None),
    availability: Optional[str] = Query(None),
    catalog_mode: str = Query("all"),
    listing_type: Optional[str] = Query(None),
    region: Optional[str] = Query(None, max_length=100),
    priced_only: bool = Query(False),
    sort: str = Query("featured"),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Product)
        .options(joinedload(Product.artisan))
        .where(Product.is_published == True)  # noqa: E712
    )
    if listing_type in {"source_verified_public", "participating_artisan", "demo"}:
        stmt = stmt.where(Product.listing_type == listing_type)
    elif catalog_mode == "verified_only":
        stmt = stmt.where(Product.listing_type.in_(["source_verified_public", "participating_artisan"]))
    elif catalog_mode == "demo":
        stmt = stmt.where(Product.listing_type == "demo")

    if category and category in ALLOWED_CATEGORIES:
        stmt = stmt.where(Product.category == category)
    if min_price is not None:
        stmt = stmt.where(Product.price_aed.is_not(None), Product.price_aed >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price_aed.is_not(None), Product.price_aed <= max_price)
    if priced_only:
        stmt = stmt.where(Product.price_aed.is_not(None))
    if artisan_id is not None:
        stmt = stmt.where(Product.artisan_id == artisan_id)
    if availability in {"available", "made_to_order", "out_of_stock", "check_with_seller"}:
        stmt = stmt.where(Product.availability_status == availability)

    rows = db.execute(stmt.order_by(Product.created_at.desc())).scalars().unique().all()

    if region and region.strip():
        rn = region.strip().lower()
        rows = [
            p for p in rows
            if p.artisan and (rn in (p.artisan.region or "").lower() or rn in (p.artisan.village or "").lower() or rn in (p.artisan.location_en or "").lower())
        ]

    if search and search.strip():
        q = normalize_arabic(search.strip()).lower()
        filtered = []
        for p in rows:
            hay = normalize_arabic(
                f"{p.title_en} {p.title_ar} {p.description_en} {p.description_ar} {p.materials_en} {p.materials_ar} {p.tags_json} {p.category}"
            ).lower()
            if p.artisan:
                hay += " " + normalize_arabic(
                    f"{p.artisan.business_name_en} {p.artisan.business_name_ar} {p.artisan.village} {p.artisan.region}"
                ).lower()
            if all(tok in hay for tok in q.split()[:6]):
                filtered.append(p)
        rows = filtered

    if sort == "price_asc":
        rows.sort(key=lambda p: (p.price_aed is None, p.price_aed if p.price_aed is not None else 999999.0))
    elif sort == "price_desc":
        rows.sort(key=lambda p: (p.price_aed is None, -(p.price_aed if p.price_aed is not None else -1.0)))
    elif sort == "featured":
        tier_rank = {"participating_artisan": 0, "source_verified_public": 1, "demo": 2}
        rows.sort(key=lambda p: (tier_rank.get(p.listing_type, 2), p.price_aed is None, p.id))

    return [serialize_product(p) for p in rows]


@router.get("/products/mine", response_model=List[ProductOut])
def list_my_artisan_products(
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
    if not artisan:
        return []
    rows = (
        db.execute(
            select(Product)
            .options(joinedload(Product.artisan))
            .where(Product.artisan_id == artisan.id)
            .order_by(Product.created_at.desc())
        )
        .scalars()
        .unique()
        .all()
    )
    return [serialize_product(p) for p in rows]


@router.get("/products/{product_id}", response_model=ProductOut)
def get_product_detail(
    product_id: int,
    locale: str = Query("en"),
    session_id: str = Query("web-session"),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    product = (
        db.execute(
            select(Product).options(joinedload(Product.artisan)).where(Product.id == product_id)
        )
        .scalars()
        .unique()
        .first()
    )
    if not product or (not product.is_published and (not user or (user.role != "organizer" and product.artisan.user_id != user.id))):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    log_analytics_event(
        db,
        event_type="product_view",
        user_id=user.id if user else None,
        session_id=session_id,
        artisan_id=product.artisan_id,
        product_id=product.id,
        locale=locale,
        is_demo=False,
    )
    db.commit()
    return serialize_product(product)


@router.get("/products/{product_id}/related", response_model=List[ProductOut])
def get_related_products(
    product_id: int,
    limit: int = Query(4, ge=1, le=8),
    db: Session = Depends(get_db),
):
    current = db.get(Product, product_id)
    if not current:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    rows = (
        db.execute(
            select(Product)
            .options(joinedload(Product.artisan))
            .where(Product.is_published == True, Product.id != product_id)  # noqa: E712
        )
        .scalars()
        .unique()
        .all()
    )
    rows.sort(
        key=lambda p: (
            0 if p.category == current.category else 1,
            0 if p.listing_type == current.listing_type else 1,
            0 if p.artisan_id != current.artisan_id else 1,
            p.id,
        )
    )
    return [serialize_product(p) for p in rows[:limit]]


@router.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreateRequest,
    request: Request,
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    if not payload.human_confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Artisan confirmation (human_confirmed=true) is required before publishing any listing.",
        )

    artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
    if not artisan:
        artisan = Artisan(
            user_id=user.id,
            slug=make_slug(user.full_name),
            business_name_en=f"{user.full_name} Workshop",
            business_name_ar=f"ورشة {user.full_name}",
            craft_specialty_en="Traditional Emirati Handicrafts",
            craft_specialty_ar="الحرف الإماراتية التقليدية",
            qr_code_token=f"athar-art-{secrets.token_hex(6)}",
            is_demo=False,
        )
        db.add(artisan)
        db.flush()
        ensure_artisan_qr(db, artisan)

    product = Product(
        artisan_id=artisan.id,
        slug=make_slug(payload.title_en),
        title_en=sanitize_untrusted_text(payload.title_en, 220),
        title_ar=sanitize_untrusted_text(payload.title_ar, 220),
        description_en=sanitize_untrusted_text(payload.description_en, 3000),
        description_ar=sanitize_untrusted_text(payload.description_ar, 3000),
        cultural_story_en=sanitize_untrusted_text(payload.cultural_story_en, 2500),
        cultural_story_ar=sanitize_untrusted_text(payload.cultural_story_ar, 2500),
        category=payload.category,
        tags_json=json.dumps([sanitize_untrusted_text(t, 40) for t in payload.tags[:15]], ensure_ascii=False),
        materials_en=sanitize_untrusted_text(payload.materials_en, 240),
        materials_ar=sanitize_untrusted_text(payload.materials_ar, 240),
        price_aed=round(float(payload.price_aed), 2),
        availability_status=payload.availability_status,
        stock_quantity=payload.stock_quantity,
        dimensions_note=sanitize_untrusted_text(payload.dimensions_note, 160),
        image_url=validate_safe_media_url(payload.image_url),
        listing_type="demo" if artisan.is_demo else "participating_artisan",
        verification_status="demo_synthetic" if artisan.is_demo else "artisan_confirmed",
        is_published=payload.is_published,
        human_confirmed=True,
        ai_generated_metadata_json=json.dumps(payload.ai_generated_metadata or {}, ensure_ascii=False),
        is_demo=bool(artisan.is_demo),
    )
    db.add(product)
    db.flush()

    log_analytics_event(
        db,
        event_type="onboarding_publish",
        user_id=user.id,
        session_id=f"user-{user.id}",
        artisan_id=artisan.id,
        product_id=product.id,
        locale=user.preferred_locale,
        metadata={"category": product.category},
        is_demo=False,
    )
    record_audit_log(db, "product_create", "product", str(product.id), actor_user_id=user.id, request=request)
    db.commit()

    loaded = (
        db.execute(select(Product).options(joinedload(Product.artisan)).where(Product.id == product.id))
        .scalars()
        .unique()
        .one()
    )
    return serialize_product(loaded)


@router.patch("/products/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    payload: ProductUpdateRequest,
    request: Request,
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    product = (
        db.execute(select(Product).options(joinedload(Product.artisan)).where(Product.id == product_id))
        .scalars()
        .unique()
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    if user.role != "organizer" and product.artisan.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only edit your own products.")

    data = payload.model_dump(exclude_unset=True)
    if "category" in data:
        data["category"] = str(data["category"]).strip().lower()
        if data["category"] not in ALLOWED_CATEGORIES:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported category.")
    if "image_url" in data and data["image_url"] is not None:
        data["image_url"] = validate_safe_media_url(data["image_url"])
    if data.get("human_confirmed") is False and (data.get("is_published", product.is_published)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Published products must remain human-confirmed.",
        )

    for field, val in data.items():
        if field == "tags":
            product.tags_json = json.dumps([sanitize_untrusted_text(str(t), 40) for t in val[:15]], ensure_ascii=False)
        elif isinstance(val, str):
            setattr(product, field, sanitize_untrusted_text(val, 3000))
        else:
            setattr(product, field, val)

    record_audit_log(db, "product_update", "product", str(product.id), actor_user_id=user.id, details={"fields": list(data.keys())}, request=request)
    db.commit()
    db.refresh(product)
    return serialize_product(product)


@router.get("/products/{product_id}/related", response_model=List[ProductOut])
def get_related_products(
    product_id: int,
    limit: int = Query(4, ge=1, le=8),
    db: Session = Depends(get_db),
):
    current = db.get(Product, product_id)
    if not current:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    rows = (
        db.execute(
            select(Product)
            .options(joinedload(Product.artisan))
            .where(Product.is_published == True, Product.id != product_id)  # noqa: E712
        )
        .scalars()
        .unique()
        .all()
    )
    rows.sort(
        key=lambda p: (
            0 if p.category == current.category else 1,
            0 if p.listing_type == current.listing_type else 1,
            0 if p.artisan_id != current.artisan_id else 1,
            p.id,
        )
    )
    return [serialize_product(p) for p in rows[:limit]]


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    request: Request,
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    product = (
        db.execute(select(Product).options(joinedload(Product.artisan)).where(Product.id == product_id))
        .scalars()
        .unique()
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    if user.role != "organizer" and product.artisan.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only delete your own products.")

    record_audit_log(db, "product_delete", "product", str(product.id), actor_user_id=user.id, request=request)
    db.delete(product)
    db.commit()


@router.post("/media/upload")
async def upload_media(
    file: UploadFile = File(...),
    media_kind: str = Form("image"),
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    content = await read_upload_bounded(file, settings.max_upload_size_mb * 1024 * 1024)
    target_path, relative_key, normalized_type = validate_and_build_upload_path(
        original_filename=file.filename or "upload.png",
        content_type=file.content_type or "",
        content_bytes=content,
        media_kind=media_kind,
    )
    target_path.write_bytes(content)
    cloudinary_url = upload_to_cloudinary_if_configured(
        content_bytes=content,
        filename=file.filename or "upload.png",
        content_type=file.content_type or "application/octet-stream",
        media_kind=media_kind,
    )
    public_url = cloudinary_url or f"/uploads/{relative_key}"

    media = ProductMedia(
        file_url=public_url,
        media_type=normalized_type,
        mime_type=file.content_type or "application/octet-stream",
        file_size_bytes=len(content),
        uploaded_by_user_id=user.id,
    )
    db.add(media)
    db.commit()
    db.refresh(media)
    return {
        "id": media.id,
        "file_url": public_url,
        "media_type": normalized_type,
        "file_size_bytes": len(content),
    }
