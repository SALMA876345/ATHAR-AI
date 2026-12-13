from __future__ import annotations

import io
import secrets
from typing import Tuple

import qrcode
import qrcode.image.svg
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.entities import AnalyticsEvent, Artisan, HeritagePassport, PassportStamp, QRCode, User
from app.schemas.api import PassportOut, PassportStampOut


VERIFICATION_DISCLAIMER_EN = (
    "Demo verification notice: Collecting a stamp via QR scan or short code records a digital "
    "interaction with the artisan's storefront. Physical attendance is only cryptographically verified "
    "when paired with rotating booth codes or organizer check-in hardware."
)
VERIFICATION_DISCLAIMER_AR = (
    "ملاحظة توثيق تجريبية: يوثّق جمع الختم عبر رمز QR أو الرمز المختصر تفاعلاً رقمياً مع متجر الحرفي. "
    "لا يثبت المسح الحضور الميداني الفعلي إلا عند ربطه برموز جناح متغيرة أو جهاز تحقق لدى المنظمين."
)


def ensure_artisan_qr(db: Session, artisan: Artisan) -> QRCode:
    existing = db.execute(select(QRCode).where(QRCode.artisan_id == artisan.id)).scalar_one_or_none()
    if existing:
        return existing
    short_code = f"LIWA-{artisan.id:02d}{secrets.token_hex(2).upper()}"
    code_value = f"{settings.frontend_url}/en/passport?scan={artisan.qr_code_token}"
    qr = QRCode(
        artisan_id=artisan.id,
        code_value=code_value,
        short_code=short_code,
        scan_count=0,
    )
    db.add(qr)
    db.flush()
    return qr


def generate_qr_svg(payload: str) -> str:
    factory = qrcode.image.svg.SvgPathImage
    img = qrcode.make(payload, image_factory=factory, box_size=8, border=2)
    buf = io.BytesIO()
    img.save(buf)
    svg_text = buf.getvalue().decode("utf-8")
    # Theme the SVG path in Deep Palm Green (#214E3B)
    svg_text = svg_text.replace('fill="#000000"', 'fill="#214E3B"')
    return svg_text


def get_or_create_passport(db: Session, user: User) -> HeritagePassport:
    passport = db.execute(select(HeritagePassport).where(HeritagePassport.user_id == user.id)).scalar_one_or_none()
    if passport:
        return passport
    code = f"ATHAR-LIWA-{user.id:04d}-{secrets.token_hex(2).upper()}"
    passport = HeritagePassport(
        user_id=user.id,
        passport_code=code,
    )
    db.add(passport)
    db.commit()
    db.refresh(passport)
    return passport


def build_passport_response(db: Session, user: User) -> PassportOut:
    passport = get_or_create_passport(db, user)
    total_artisans = db.execute(select(func.count(Artisan.id))).scalar() or 0

    stamps_rows = (
        db.execute(
            select(PassportStamp)
            .where(PassportStamp.passport_id == passport.id)
            .order_by(PassportStamp.collected_at.desc())
        )
        .scalars()
        .all()
    )

    stamp_items = []
    for st in stamps_rows:
        artisan = db.get(Artisan, st.artisan_id)
        if not artisan:
            continue
        stamp_items.append(
            PassportStampOut(
                id=st.id,
                artisan_id=artisan.id,
                artisan_slug=artisan.slug,
                artisan_name_en=artisan.business_name_en,
                artisan_name_ar=artisan.business_name_ar,
                craft_specialty_en=artisan.craft_specialty_en,
                craft_specialty_ar=artisan.craft_specialty_ar,
                village=artisan.village,
                stamp_title_en=st.stamp_title_en,
                stamp_title_ar=st.stamp_title_ar,
                verification_method=st.verification_method,
                collected_at=st.collected_at,
            )
        )

    progress = round((len(stamp_items) / total_artisans) * 100, 1) if total_artisans > 0 else 0.0
    return PassportOut(
        passport_code=passport.passport_code,
        title_en=passport.title_en,
        title_ar=passport.title_ar,
        stamps_count=len(stamp_items),
        total_artisans_available=total_artisans,
        progress_percent=min(progress, 100.0),
        stamps=stamp_items,
        verification_disclaimer_en=VERIFICATION_DISCLAIMER_EN,
        verification_disclaimer_ar=VERIFICATION_DISCLAIMER_AR,
    )


def collect_passport_stamp(
    db: Session,
    user: User,
    raw_code: str,
    verification_method: str = "qr_scan_demo",
) -> Tuple[PassportStampOut, bool, Artisan]:
    """
    Resolve artisan from QR token, short code, full scan URL, or slug.
    Enforces duplicate stamp prevention per (passport_id, artisan_id).
    Returns (stamp_out, already_collected, artisan).
    """
    cleaned = raw_code.strip()
    if "scan=" in cleaned:
        cleaned = cleaned.split("scan=")[-1].split("&")[0].strip()

    # Match against Artisan qr_code_token, slug, or QRCode short_code
    qr_record = db.execute(
        select(QRCode).where(
            (func.upper(QRCode.short_code) == cleaned.upper()) | (QRCode.code_value == raw_code.strip())
        )
    ).scalar_one_or_none()

    artisan = None
    if qr_record:
        artisan = db.get(Artisan, qr_record.artisan_id)
    else:
        artisan = db.execute(
            select(Artisan).where(
                (Artisan.qr_code_token == cleaned) | (Artisan.slug == cleaned.lower())
            )
        ).scalar_one_or_none()
        if artisan:
            qr_record = ensure_artisan_qr(db, artisan)

    if not artisan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="QR code or artisan stamp code not recognized. Please verify the code.",
        )

    passport = get_or_create_passport(db, user)

    # Log QR scan event
    if qr_record:
        qr_record.scan_count += 1
    db.add(
        AnalyticsEvent(
            event_type="qr_scan",
            user_id=user.id,
            session_id=f"user-{user.id}",
            artisan_id=artisan.id,
            locale=user.preferred_locale,
            metadata_json=f'{{"method": "{verification_method}"}}',
            is_demo=False,
        )
    )

    existing_stamp = db.execute(
        select(PassportStamp).where(
            PassportStamp.passport_id == passport.id,
            PassportStamp.artisan_id == artisan.id,
        )
    ).scalar_one_or_none()

    if existing_stamp:
        db.commit()
        return (
            PassportStampOut(
                id=existing_stamp.id,
                artisan_id=artisan.id,
                artisan_slug=artisan.slug,
                artisan_name_en=artisan.business_name_en,
                artisan_name_ar=artisan.business_name_ar,
                craft_specialty_en=artisan.craft_specialty_en,
                craft_specialty_ar=artisan.craft_specialty_ar,
                village=artisan.village,
                stamp_title_en=existing_stamp.stamp_title_en,
                stamp_title_ar=existing_stamp.stamp_title_ar,
                verification_method=existing_stamp.verification_method,
                collected_at=existing_stamp.collected_at,
            ),
            True,
            artisan,
        )

    stamp = PassportStamp(
        passport_id=passport.id,
        artisan_id=artisan.id,
        qr_code_id=qr_record.id if qr_record else None,
        stamp_title_en=f"{artisan.village} Heritage Stamp — {artisan.craft_specialty_en}",
        stamp_title_ar=f"ختم تراث {artisan.village} — {artisan.craft_specialty_ar}",
        verification_method=verification_method,
    )
    db.add(stamp)
    db.add(
        AnalyticsEvent(
            event_type="passport_stamp",
            user_id=user.id,
            session_id=f"user-{user.id}",
            artisan_id=artisan.id,
            locale=user.preferred_locale,
            metadata_json=f'{{"method": "{verification_method}"}}',
            is_demo=False,
        )
    )
    db.commit()
    db.refresh(stamp)

    return (
        PassportStampOut(
            id=stamp.id,
            artisan_id=artisan.id,
            artisan_slug=artisan.slug,
            artisan_name_en=artisan.business_name_en,
            artisan_name_ar=artisan.business_name_ar,
            craft_specialty_en=artisan.craft_specialty_en,
            craft_specialty_ar=artisan.craft_specialty_ar,
            village=artisan.village,
            stamp_title_en=stamp.stamp_title_en,
            stamp_title_ar=stamp.stamp_title_ar,
            verification_method=stamp.verification_method,
            collected_at=stamp.collected_at,
        ),
        False,
        artisan,
    )
