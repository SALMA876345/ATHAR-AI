from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    full_name_ar: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="visitor", nullable=False, index=True)
    preferred_locale: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    artisan_profile: Mapped[Optional["Artisan"]] = relationship("Artisan", back_populates="user", uselist=False)
    passport: Mapped[Optional["HeritagePassport"]] = relationship("HeritagePassport", back_populates="user", uselist=False)
    preferences: Mapped[Optional["VisitorPreference"]] = relationship("VisitorPreference", back_populates="user", uselist=False)


class Artisan(Base):
    __tablename__ = "artisans"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(140), unique=True, index=True, nullable=False)
    business_name_en: Mapped[str] = mapped_column(String(180), nullable=False)
    business_name_ar: Mapped[str] = mapped_column(String(180), nullable=False)
    craft_specialty_en: Mapped[str] = mapped_column(String(160), nullable=False)
    craft_specialty_ar: Mapped[str] = mapped_column(String(160), nullable=False)
    bio_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    bio_ar: Mapped[str] = mapped_column(Text, default="", nullable=False)
    heritage_story_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    heritage_story_ar: Mapped[str] = mapped_column(Text, default="", nullable=False)
    location_en: Mapped[str] = mapped_column(String(160), default="Liwa Oasis, Al Dhafra, Abu Dhabi", nullable=False)
    location_ar: Mapped[str] = mapped_column(String(160), default="واحة ليوا، الظفرة، أبوظبي", nullable=False)
    village: Mapped[str] = mapped_column(String(100), default="Mezaira'a", nullable=False)
    avatar_url: Mapped[str] = mapped_column(String(500), default="/images/artisan-placeholder.svg", nullable=False)
    cover_url: Mapped[str] = mapped_column(String(500), default="/images/liwa-oasis-hero.png", nullable=False)
    years_active: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    qr_code_token: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    listing_type: Mapped[str] = mapped_column(String(32), default="demo", nullable=False, index=True)
    source_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    region: Mapped[str] = mapped_column(String(120), default="Liwa / Al Dhafra", nullable=False)
    verified_at: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    is_participating_seller: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="artisan_profile")
    products: Mapped[list["Product"]] = relationship("Product", back_populates="artisan", cascade="all, delete-orphan")
    qr_code: Mapped[Optional["QRCode"]] = relationship("QRCode", back_populates="artisan", uselist=False, cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    artisan_id: Mapped[int] = mapped_column(ForeignKey("artisans.id", ondelete="CASCADE"), index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(180), unique=True, index=True, nullable=False)
    title_en: Mapped[str] = mapped_column(String(220), nullable=False)
    title_ar: Mapped[str] = mapped_column(String(220), nullable=False)
    description_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    description_ar: Mapped[str] = mapped_column(Text, default="", nullable=False)
    cultural_story_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    cultural_story_ar: Mapped[str] = mapped_column(Text, default="", nullable=False)
    category: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    tags_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    materials_en: Mapped[str] = mapped_column(String(240), default="", nullable=False)
    materials_ar: Mapped[str] = mapped_column(String(240), default="", nullable=False)
    price_aed: Mapped[Optional[float]] = mapped_column(Float, index=True, nullable=True)
    availability_status: Mapped[str] = mapped_column(String(32), default="available", nullable=False, index=True)
    stock_quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    dimensions_note: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), default="/images/crafts/palm-weaving.png", nullable=False)
    listing_type: Mapped[str] = mapped_column(String(32), default="demo", nullable=False, index=True)
    source_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    image_source_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    image_license: Mapped[str] = mapped_column(String(240), default="", nullable=False)
    image_is_representative: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verified_at: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    verification_status: Mapped[str] = mapped_column(String(32), default="demo_synthetic", nullable=False)
    external_product_code: Mapped[Optional[str]] = mapped_column(String(80), nullable=True, index=True)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    ai_generated_metadata_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    human_confirmed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    artisan: Mapped["Artisan"] = relationship("Artisan", back_populates="products")
    media: Mapped[list["ProductMedia"]] = relationship("ProductMedia", back_populates="product", cascade="all, delete-orphan")


class ProductMedia(Base):
    __tablename__ = "product_media"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[Optional[int]] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), nullable=True, index=True)
    file_url: Mapped[str] = mapped_column(String(500), nullable=False)
    media_type: Mapped[str] = mapped_column(String(32), default="image", nullable=False)
    mime_type: Mapped[str] = mapped_column(String(80), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    uploaded_by_user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    product: Mapped[Optional["Product"]] = relationship("Product", back_populates="media")


class VisitorPreference(Base):
    __tablename__ = "visitor_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    preferred_categories_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    max_budget_aed: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    recent_queries_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="preferences")


class Favorite(Base):
    __tablename__ = "favorites"
    __table_args__ = (
        UniqueConstraint("user_id", "target_type", "product_id", name="uq_fav_user_product"),
        UniqueConstraint("user_id", "target_type", "artisan_id", name="uq_fav_user_artisan"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    target_type: Mapped[str] = mapped_column(String(24), nullable=False)  # product | artisan
    product_id: Mapped[Optional[int]] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), nullable=True)
    artisan_id: Mapped[Optional[int]] = mapped_column(ForeignKey("artisans.id", ondelete="CASCADE"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class HeritagePassport(Base):
    __tablename__ = "heritage_passports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    passport_code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    title_en: Mapped[str] = mapped_column(String(140), default="Liwa Heritage Explorer Passport", nullable=False)
    title_ar: Mapped[str] = mapped_column(String(140), default="جواز استكشاف تراث ليوا", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="passport")
    stamps: Mapped[list["PassportStamp"]] = relationship("PassportStamp", back_populates="passport", cascade="all, delete-orphan")


class QRCode(Base):
    __tablename__ = "qr_codes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    artisan_id: Mapped[int] = mapped_column(ForeignKey("artisans.id", ondelete="CASCADE"), unique=True, nullable=False)
    code_value: Mapped[str] = mapped_column(String(200), unique=True, index=True, nullable=False)
    short_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    scan_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    artisan: Mapped["Artisan"] = relationship("Artisan", back_populates="qr_code")


class PassportStamp(Base):
    __tablename__ = "passport_stamps"
    __table_args__ = (
        UniqueConstraint("passport_id", "artisan_id", name="uq_passport_artisan_stamp"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    passport_id: Mapped[int] = mapped_column(ForeignKey("heritage_passports.id", ondelete="CASCADE"), index=True, nullable=False)
    artisan_id: Mapped[int] = mapped_column(ForeignKey("artisans.id", ondelete="CASCADE"), index=True, nullable=False)
    qr_code_id: Mapped[Optional[int]] = mapped_column(ForeignKey("qr_codes.id", ondelete="SET NULL"), nullable=True)
    stamp_title_en: Mapped[str] = mapped_column(String(160), nullable=False)
    stamp_title_ar: Mapped[str] = mapped_column(String(160), nullable=False)
    verification_method: Mapped[str] = mapped_column(String(40), default="qr_scan_demo", nullable=False)
    collected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    passport: Mapped["HeritagePassport"] = relationship("HeritagePassport", back_populates="stamps")


class Inquiry(Base):
    __tablename__ = "inquiries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    visitor_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    artisan_id: Mapped[int] = mapped_column(ForeignKey("artisans.id", ondelete="CASCADE"), index=True, nullable=False)
    product_id: Mapped[Optional[int]] = mapped_column(ForeignKey("products.id", ondelete="SET NULL"), nullable=True, index=True)
    visitor_name: Mapped[str] = mapped_column(String(160), nullable=False)
    visitor_contact: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    context_channel: Mapped[str] = mapped_column(String(40), default="post_festival_storefront", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="new", nullable=False, index=True)
    artisan_reply: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    event_type: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    session_id: Mapped[str] = mapped_column(String(80), default="anonymous", nullable=False, index=True)
    artisan_id: Mapped[Optional[int]] = mapped_column(ForeignKey("artisans.id", ondelete="SET NULL"), nullable=True, index=True)
    product_id: Mapped[Optional[int]] = mapped_column(ForeignKey("products.id", ondelete="SET NULL"), nullable=True, index=True)
    locale: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    metadata_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)


class AIGenerationRecord(Base):
    __tablename__ = "ai_generation_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    task_type: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    provider_used: Mapped[str] = mapped_column(String(64), nullable=False)
    mode: Mapped[str] = mapped_column(String(32), nullable=False)  # ai_live | local_fallback | manual
    input_summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    output_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    latency_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    validation_passed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    human_approved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    actor_user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    resource_type: Mapped[str] = mapped_column(String(64), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    details_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    ip_address: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class SavedJourney(Base):
    __tablename__ = "saved_journeys"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    title_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    preferences_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    itinerary_json: Mapped[str] = mapped_column(Text, default="{}", nullable=False)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    estimated_budget_aed: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    stops_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ParticipantFeedback(Base):
    """Stores GENUINE human participant validation responses strictly separate from synthetic demo data."""
    __tablename__ = "participant_feedback"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    participant_code: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    participant_role: Mapped[str] = mapped_column(String(40), default="visitor", nullable=False)
    locale: Mapped[str] = mapped_column(String(8), default="en", nullable=False)
    consent_given: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ease_of_navigation: Mapped[int] = mapped_column(Integer, nullable=False)
    clarity_of_solution: Mapped[int] = mapped_column(Integer, nullable=False)
    ease_of_onboarding: Mapped[int] = mapped_column(Integer, nullable=False)
    discovery_usefulness: Mapped[int] = mapped_column(Integer, nullable=False)
    post_festival_saving_usefulness: Mapped[int] = mapped_column(Integer, nullable=False)
    likelihood_to_use: Mapped[int] = mapped_column(Integer, nullable=False)
    most_valuable_feature: Mapped[str] = mapped_column(Text, default="", nullable=False)
    main_difficulty: Mapped[str] = mapped_column(Text, default="", nullable=False)
    suggested_improvements: Mapped[str] = mapped_column(Text, default="", nullable=False)
    is_genuine_participant: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class SourceProvenance(Base):
    """Audit-grade provenance table linking every source-verified business and product to its public source."""
    __tablename__ = "source_provenance"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    entity_type: Mapped[str] = mapped_column(String(24), index=True, nullable=False)  # artisan | product
    entity_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    external_code: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    source_name: Mapped[str] = mapped_column(String(200), nullable=False)
    source_url: Mapped[str] = mapped_column(String(500), nullable=False)
    image_source_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    image_license: Mapped[str] = mapped_column(String(240), default="", nullable=False)
    verification_status: Mapped[str] = mapped_column(String(32), default="source_verified", nullable=False)
    verified_at: Mapped[str] = mapped_column(String(40), nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class CulturalStory(Base):
    """Bilingual general Emirati craft stories strictly separated from product-specific claims."""
    __tablename__ = "cultural_stories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    craft_key: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    title_en: Mapped[str] = mapped_column(String(200), nullable=False)
    title_ar: Mapped[str] = mapped_column(String(200), nullable=False)
    subtitle_en: Mapped[str] = mapped_column(String(240), default="", nullable=False)
    subtitle_ar: Mapped[str] = mapped_column(String(240), default="", nullable=False)
    story_en: Mapped[str] = mapped_column(Text, nullable=False)
    story_ar: Mapped[str] = mapped_column(Text, nullable=False)
    heritage_context_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    heritage_context_ar: Mapped[str] = mapped_column(Text, default="", nullable=False)
    source_name: Mapped[str] = mapped_column(String(220), default="", nullable=False)
    source_url: Mapped[str] = mapped_column(String(500), default="", nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), default="/images/catalog/sadu-majlis.png", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
