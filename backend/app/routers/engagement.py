from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.entities import Artisan, Favorite, Inquiry, Product, User
from app.schemas.api import (
    AnalyticsEventCreate,
    FavoriteCreateRequest,
    FavoriteOut,
    InquiryCreateRequest,
    InquiryOut,
    InquiryUpdateRequest,
    PassportCollectRequest,
    PassportOut,
)
from app.security.auth import get_current_user, get_optional_user, record_audit_log, require_roles
from app.security.sanitizer import sanitize_untrusted_text
from app.services.analytics.analytics_service import build_organizer_analytics, log_analytics_event
from app.services.passport.qr_service import build_passport_response, collect_passport_stamp
from app.utils.serializers import serialize_artisan, serialize_inquiry, serialize_product

router = APIRouter(tags=["Passport, Favorites, Inquiries & Analytics"])


# --- Favorites ---

@router.get("/favorites", response_model=List[FavoriteOut])
def list_favorites(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    favs = (
        db.execute(select(Favorite).where(Favorite.user_id == user.id).order_by(Favorite.created_at.desc()))
        .scalars()
        .all()
    )
    output: List[FavoriteOut] = []
    for f in favs:
        prod_out = None
        art_out = None
        if f.product_id:
            p = (
                db.execute(select(Product).options(joinedload(Product.artisan)).where(Product.id == f.product_id))
                .scalars()
                .unique()
                .first()
            )
            if p:
                prod_out = serialize_product(p)
        if f.artisan_id:
            a = (
                db.execute(
                    select(Artisan)
                    .options(joinedload(Artisan.products), joinedload(Artisan.qr_code))
                    .where(Artisan.id == f.artisan_id)
                )
                .scalars()
                .unique()
                .first()
            )
            if a:
                art_out = serialize_artisan(a)
        output.append(
            FavoriteOut(
                id=f.id,
                target_type=f.target_type,
                product_id=f.product_id,
                artisan_id=f.artisan_id,
                created_at=f.created_at,
                product=prod_out,
                artisan=art_out,
            )
        )
    return output


@router.post("/favorites", response_model=FavoriteOut, status_code=status.HTTP_201_CREATED)
def add_favorite(
    payload: FavoriteCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.target_type == "product":
        if not payload.product_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="product_id is required.")
        product = db.get(Product, payload.product_id)
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
        existing = db.execute(
            select(Favorite).where(
                Favorite.user_id == user.id,
                Favorite.target_type == "product",
                Favorite.product_id == product.id,
            )
        ).scalar_one_or_none()
        if existing:
            return FavoriteOut(
                id=existing.id,
                target_type=existing.target_type,
                product_id=existing.product_id,
                artisan_id=existing.artisan_id,
                created_at=existing.created_at,
            )
        fav = Favorite(user_id=user.id, target_type="product", product_id=product.id, artisan_id=product.artisan_id)
        db.add(fav)
        log_analytics_event(
            db,
            event_type="favorite_add",
            user_id=user.id,
            session_id=f"user-{user.id}",
            artisan_id=product.artisan_id,
            product_id=product.id,
            locale=user.preferred_locale,
            is_demo=False,
        )
    else:
        if not payload.artisan_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="artisan_id is required.")
        artisan = db.get(Artisan, payload.artisan_id)
        if not artisan:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Artisan not found.")
        existing = db.execute(
            select(Favorite).where(
                Favorite.user_id == user.id,
                Favorite.target_type == "artisan",
                Favorite.artisan_id == artisan.id,
            )
        ).scalar_one_or_none()
        if existing:
            return FavoriteOut(
                id=existing.id,
                target_type=existing.target_type,
                product_id=existing.product_id,
                artisan_id=existing.artisan_id,
                created_at=existing.created_at,
            )
        fav = Favorite(user_id=user.id, target_type="artisan", artisan_id=artisan.id)
        db.add(fav)
        log_analytics_event(
            db,
            event_type="favorite_add",
            user_id=user.id,
            session_id=f"user-{user.id}",
            artisan_id=artisan.id,
            locale=user.preferred_locale,
            is_demo=False,
        )

    db.commit()
    db.refresh(fav)
    return FavoriteOut(
        id=fav.id,
        target_type=fav.target_type,
        product_id=fav.product_id,
        artisan_id=fav.artisan_id,
        created_at=fav.created_at,
    )


@router.delete("/favorites/{favorite_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_favorite(
    favorite_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fav = db.get(Favorite, favorite_id)
    if not fav or fav.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved favorite not found.")
    db.delete(fav)
    db.commit()


# --- Digital Heritage Passport ---

@router.get("/passport/me", response_model=PassportOut)
def get_my_passport(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_passport_response(db, user)


@router.post("/passport/collect")
def collect_stamp(
    payload: PassportCollectRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stamp, already_collected, artisan = collect_passport_stamp(
        db=db,
        user=user,
        raw_code=payload.code,
        verification_method=payload.verification_method,
    )
    passport = build_passport_response(db, user)
    return {
        "already_collected": already_collected,
        "message_en": (
            f"You already collected the stamp for {artisan.business_name_en} (duplicate prevented)."
            if already_collected
            else f"Heritage stamp collected for {artisan.business_name_en}!"
        ),
        "message_ar": (
            f"لقد جمعت ختم {artisan.business_name_ar} مسبقاً (تم منع التكرار)."
            if already_collected
            else f"تم جمع ختم التراث لـ {artisan.business_name_ar} بنجاح!"
        ),
        "stamp": stamp,
        "passport": passport,
    }


# --- Beyond the Festival Inquiries ---

@router.get("/inquiries", response_model=List[InquiryOut])
def list_inquiries(
    scope: str = Query("auto"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role == "organizer" and scope == "all":
        rows = db.execute(select(Inquiry).order_by(Inquiry.created_at.desc())).scalars().all()
    elif (user.role == "artisan" and scope != "sent") or scope == "received":
        artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
        if not artisan:
            return []
        rows = (
            db.execute(select(Inquiry).where(Inquiry.artisan_id == artisan.id).order_by(Inquiry.created_at.desc()))
            .scalars()
            .all()
        )
    else:
        rows = (
            db.execute(select(Inquiry).where(Inquiry.visitor_id == user.id).order_by(Inquiry.created_at.desc()))
            .scalars()
            .all()
        )
    return [serialize_inquiry(db, r) for r in rows]


@router.post("/inquiries", response_model=InquiryOut, status_code=status.HTTP_201_CREATED)
def create_inquiry(
    payload: InquiryCreateRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    artisan = db.get(Artisan, payload.artisan_id)
    if not artisan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Artisan not found.")

    if artisan.listing_type == "source_verified_public" and not artisan.is_participating_seller:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Direct ATHAR inquiries are only enabled for consenting participating artisans and labeled demo workshops. "
                "Please use 'View Original Seller' to contact this publicly documented business directly."
            ),
        )

    product = None
    if payload.product_id:
        product = db.get(Product, payload.product_id)
        if not product or product.artisan_id != artisan.id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Product does not belong to this artisan.")

    inquiry = Inquiry(
        visitor_id=user.id,
        artisan_id=artisan.id,
        product_id=product.id if product else None,
        visitor_name=sanitize_untrusted_text(payload.visitor_name or user.full_name, 160),
        visitor_contact=sanitize_untrusted_text(payload.visitor_contact or user.email, 160),
        message=sanitize_untrusted_text(payload.message, 1500),
        quantity=payload.quantity,
        context_channel=payload.context_channel,
        status="new",
        is_demo=False,
    )
    db.add(inquiry)
    db.flush()

    log_analytics_event(
        db,
        event_type="inquiry_create",
        user_id=user.id,
        session_id=f"user-{user.id}",
        artisan_id=artisan.id,
        product_id=product.id if product else None,
        locale=user.preferred_locale,
        metadata={"context_channel": payload.context_channel, "quantity": payload.quantity},
        is_demo=False,
    )
    record_audit_log(db, "inquiry_create", "inquiry", str(inquiry.id), actor_user_id=user.id, request=request)
    db.commit()
    db.refresh(inquiry)
    return serialize_inquiry(db, inquiry)


@router.patch("/inquiries/{inquiry_id}", response_model=InquiryOut)
def update_inquiry_status(
    inquiry_id: int,
    payload: InquiryUpdateRequest,
    request: Request,
    user: User = Depends(require_roles("artisan", "organizer")),
    db: Session = Depends(get_db),
):
    inquiry = db.get(Inquiry, inquiry_id)
    if not inquiry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Inquiry not found.")

    if user.role != "organizer":
        artisan = db.execute(select(Artisan).where(Artisan.user_id == user.id)).scalar_one_or_none()
        if not artisan or inquiry.artisan_id != artisan.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update inquiries for your own storefront.")

    inquiry.status = payload.status
    if payload.artisan_reply is not None:
        inquiry.artisan_reply = sanitize_untrusted_text(payload.artisan_reply, 1500)

    record_audit_log(
        db,
        "inquiry_update",
        "inquiry",
        str(inquiry.id),
        actor_user_id=user.id,
        details={"status": payload.status},
        request=request,
    )
    db.commit()
    db.refresh(inquiry)
    return serialize_inquiry(db, inquiry)


# --- Organizer Economic Intelligence Analytics ---

@router.get("/analytics/organizer")
def get_organizer_dashboard_analytics(
    include_demo: bool = Query(True),
    _user: User = Depends(require_roles("organizer")),
    db: Session = Depends(get_db),
):
    return build_organizer_analytics(db, include_demo=include_demo)


SAFE_CLIENT_EVENTS = {"product_view", "artisan_view", "repeat_visit", "post_festival_visit"}


@router.post("/analytics/event", status_code=status.HTTP_201_CREATED)
def track_analytics_event(
    payload: AnalyticsEventCreate,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    if payload.event_type not in SAFE_CLIENT_EVENTS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="System-derived events (inquiries, stamps, onboarding) are recorded server-side only.",
        )
    if payload.artisan_id is not None and not db.get(Artisan, payload.artisan_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced artisan not found.")
    if payload.product_id is not None and not db.get(Product, payload.product_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced product not found.")

    ev = log_analytics_event(
        db,
        event_type=payload.event_type,
        user_id=user.id if user else None,
        session_id=payload.session_id,
        artisan_id=payload.artisan_id,
        product_id=payload.product_id,
        locale=payload.locale,
        metadata=payload.metadata,
        is_demo=False,
    )
    db.commit()
    return {"id": ev.id, "recorded": True}
