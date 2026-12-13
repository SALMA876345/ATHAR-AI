from __future__ import annotations

import json
import re
import uuid
from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.entities import Artisan, Inquiry, Product
from app.schemas.api import ArtisanOut, InquiryOut, ProductArtisanBrief, ProductOut


CATEGORY_LABELS = {
    "palm_frond_weaving": {"en": "Palm-Frond Weaving (Khoos)", "ar": "سف الخوص (سعف النخيل)"},
    "traditional_baskets": {"en": "Traditional Baskets", "ar": "السلال التراثية"},
    "sadu_textiles": {"en": "Sadu-Inspired Textiles", "ar": "منسوجات السدو"},
    "pottery": {"en": "Desert Pottery & Clay", "ar": "الفخار التراثي"},
    "handmade_gifts": {"en": "Handmade Gifts", "ar": "هدايا يدوية"},
    "cultural_souvenirs": {"en": "Cultural Souvenirs", "ar": "تذكارات ثقافية"},
    "date_craft_packaging": {"en": "Liwa Date Craft & Trays", "ar": "أطباق وتغليف تمور ليوا"},
    "incense_and_perfumery": {"en": "Emirati Bukhoor & Crafts", "ar": "البخور والمباخر التراثية"},
}


def make_slug(text: str, suffix_len: int = 6) -> str:
    base = re.sub(r"[^a-zA-Z0-9]+", "-", (text or "item").lower()).strip("-")
    if not base:
        base = "craft"
    return f"{base[:60]}-{uuid.uuid4().hex[:suffix_len]}"


def normalize_arabic(text: str) -> str:
    if not text:
        return ""
    # Strip diacritics (tashkeel) and tatweel
    text = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", text)
    # Normalize alef, teh marbuta, alef maksura
    text = re.sub(r"[إأآا]", "ا", text)
    text = text.replace("ى", "ي").replace("ة", "ه")
    # Convert Arabic-Indic digits to Western digits
    arabic_digits = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
    return text.translate(arabic_digits)


def safe_json_loads(raw: str, default):
    try:
        return json.loads(raw) if raw else default
    except Exception:
        return default


def serialize_artisan(artisan: Artisan, product_count: Optional[int] = None) -> ArtisanOut:
    count = product_count if product_count is not None else len([p for p in (artisan.products or []) if p.is_published])
    return ArtisanOut(
        id=artisan.id,
        user_id=artisan.user_id,
        slug=artisan.slug,
        business_name_en=artisan.business_name_en,
        business_name_ar=artisan.business_name_ar,
        craft_specialty_en=artisan.craft_specialty_en,
        craft_specialty_ar=artisan.craft_specialty_ar,
        bio_en=artisan.bio_en,
        bio_ar=artisan.bio_ar,
        heritage_story_en=artisan.heritage_story_en,
        heritage_story_ar=artisan.heritage_story_ar,
        location_en=artisan.location_en,
        location_ar=artisan.location_ar,
        village=artisan.village,
        avatar_url=artisan.avatar_url,
        cover_url=artisan.cover_url,
        years_active=artisan.years_active,
        qr_code_token=artisan.qr_code_token,
        short_code=artisan.qr_code.short_code if artisan.qr_code else None,
        product_count=count,
        is_demo=artisan.is_demo,
        created_at=artisan.created_at,
    )


def serialize_product(product: Product) -> ProductOut:
    artisan_brief = None
    if product.artisan:
        artisan_brief = ProductArtisanBrief(
            id=product.artisan.id,
            slug=product.artisan.slug,
            business_name_en=product.artisan.business_name_en,
            business_name_ar=product.artisan.business_name_ar,
            craft_specialty_en=product.artisan.craft_specialty_en,
            craft_specialty_ar=product.artisan.craft_specialty_ar,
            village=product.artisan.village,
            location_en=product.artisan.location_en,
            location_ar=product.artisan.location_ar,
            is_demo=product.artisan.is_demo,
        )
    tags = safe_json_loads(product.tags_json, [])
    if not isinstance(tags, list):
        tags = []
    ai_meta = safe_json_loads(product.ai_generated_metadata_json, {})
    if not isinstance(ai_meta, dict):
        ai_meta = {}
    return ProductOut(
        id=product.id,
        artisan_id=product.artisan_id,
        slug=product.slug,
        title_en=product.title_en,
        title_ar=product.title_ar,
        description_en=product.description_en,
        description_ar=product.description_ar,
        cultural_story_en=product.cultural_story_en,
        cultural_story_ar=product.cultural_story_ar,
        category=product.category,
        tags=[str(t) for t in tags],
        materials_en=product.materials_en,
        materials_ar=product.materials_ar,
        price_aed=float(product.price_aed),
        availability_status=product.availability_status,
        stock_quantity=int(product.stock_quantity),
        dimensions_note=product.dimensions_note,
        image_url=product.image_url,
        is_published=bool(product.is_published),
        human_confirmed=bool(product.human_confirmed),
        ai_generated_metadata=ai_meta,
        is_demo=bool(product.is_demo),
        created_at=product.created_at,
        artisan=artisan_brief,
    )


def serialize_inquiry(db: Session, inq: Inquiry) -> InquiryOut:
    artisan = db.get(Artisan, inq.artisan_id)
    product = db.get(Product, inq.product_id) if inq.product_id else None
    return InquiryOut(
        id=inq.id,
        visitor_id=inq.visitor_id,
        artisan_id=inq.artisan_id,
        product_id=inq.product_id,
        visitor_name=inq.visitor_name,
        visitor_contact=inq.visitor_contact,
        message=inq.message,
        quantity=inq.quantity,
        context_channel=inq.context_channel,
        status=inq.status,
        artisan_reply=inq.artisan_reply,
        is_demo=inq.is_demo,
        created_at=inq.created_at,
        updated_at=inq.updated_at,
        artisan_name_en=artisan.business_name_en if artisan else None,
        artisan_name_ar=artisan.business_name_ar if artisan else None,
        product_title_en=product.title_en if product else None,
        product_title_ar=product.title_ar if product else None,
        product_price_aed=float(product.price_aed) if product else None,
    )
