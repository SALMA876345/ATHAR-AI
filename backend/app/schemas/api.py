from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# --- Auth ---

class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=160)
    full_name_ar: Optional[str] = Field(None, max_length=160)
    role: Literal["visitor", "artisan"] = "visitor"
    preferred_locale: Literal["en", "ar"] = "en"
    business_name_en: Optional[str] = Field(None, max_length=180)
    business_name_ar: Optional[str] = Field(None, max_length=180)
    craft_specialty_en: Optional[str] = Field(None, max_length=160)
    craft_specialty_ar: Optional[str] = Field(None, max_length=160)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Please provide a valid email address.")
        return v


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    full_name_ar: Optional[str] = None
    role: str
    preferred_locale: str
    is_demo: bool
    artisan_id: Optional[int] = None
    artisan_slug: Optional[str] = None


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


# --- Artisans ---

class ArtisanBase(BaseModel):
    business_name_en: str = Field(..., min_length=2, max_length=180)
    business_name_ar: str = Field(..., min_length=2, max_length=180)
    craft_specialty_en: str = Field(..., min_length=2, max_length=160)
    craft_specialty_ar: str = Field(..., min_length=2, max_length=160)
    bio_en: str = Field("", max_length=2000)
    bio_ar: str = Field("", max_length=2000)
    heritage_story_en: str = Field("", max_length=2500)
    heritage_story_ar: str = Field("", max_length=2500)
    location_en: str = Field("Liwa Oasis, Al Dhafra, Abu Dhabi", max_length=160)
    location_ar: str = Field("واحة ليوا، الظفرة، أبوظبي", max_length=160)
    village: str = Field("Mezaira'a", max_length=100)
    years_active: int = Field(5, ge=0, le=90)


class ArtisanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    slug: str
    business_name_en: str
    business_name_ar: str
    craft_specialty_en: str
    craft_specialty_ar: str
    bio_en: str
    bio_ar: str
    heritage_story_en: str
    heritage_story_ar: str
    location_en: str
    location_ar: str
    village: str
    avatar_url: str
    cover_url: str
    years_active: int
    qr_code_token: str
    short_code: Optional[str] = None
    product_count: int = 0
    listing_type: str = "demo"
    source_url: str = ""
    region: str = "Liwa / Al Dhafra"
    verified_at: str = ""
    is_participating_seller: bool = False
    is_demo: bool
    created_at: datetime


# --- Products ---

ALLOWED_CATEGORIES = {
    "sadu_textiles",
    "palm_frond_weaving",
    "talli_embroidery",
    "pottery",
    "liwa_dates",
    "arabic_coffee_accessories",
    "incense_and_perfumery",
    "mabkhara_burners",
    "traditional_baskets",
    "heritage_jewelry",
    "handmade_gifts",
    "household_crafts",
    "cultural_souvenirs",
    "traditional_foods",
    "contemporary_emirati_crafts",
    "date_craft_packaging",
}


class ProductCreateRequest(BaseModel):
    title_en: str = Field(..., min_length=2, max_length=220)
    title_ar: str = Field(..., min_length=2, max_length=220)
    description_en: str = Field(..., min_length=5, max_length=3000)
    description_ar: str = Field(..., min_length=5, max_length=3000)
    cultural_story_en: str = Field("", max_length=2500)
    cultural_story_ar: str = Field("", max_length=2500)
    category: str = Field(..., min_length=2, max_length=80)
    tags: List[str] = Field(default_factory=list, max_length=15)
    materials_en: str = Field("", max_length=240)
    materials_ar: str = Field("", max_length=240)
    price_aed: float = Field(..., gt=0, le=50000)
    availability_status: Literal["available", "made_to_order", "out_of_stock", "check_with_seller"] = "available"
    stock_quantity: int = Field(1, ge=0, le=1000)
    dimensions_note: str = Field("", max_length=160)
    image_url: str = Field("/images/crafts/palm-weaving.png", max_length=500)
    is_published: bool = True
    human_confirmed: bool = True
    ai_generated_metadata: Dict[str, Any] = Field(default_factory=dict)

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        norm = v.strip().lower()
        if norm not in ALLOWED_CATEGORIES:
            raise ValueError(f"Unsupported category '{v}'. Allowed: {sorted(ALLOWED_CATEGORIES)}")
        return norm


class ProductUpdateRequest(BaseModel):
    title_en: Optional[str] = Field(None, min_length=2, max_length=220)
    title_ar: Optional[str] = Field(None, min_length=2, max_length=220)
    description_en: Optional[str] = Field(None, min_length=5, max_length=3000)
    description_ar: Optional[str] = Field(None, min_length=5, max_length=3000)
    cultural_story_en: Optional[str] = Field(None, max_length=2500)
    cultural_story_ar: Optional[str] = Field(None, max_length=2500)
    category: Optional[str] = Field(None, min_length=2, max_length=80)
    tags: Optional[List[str]] = Field(None, max_length=15)
    materials_en: Optional[str] = Field(None, max_length=240)
    materials_ar: Optional[str] = Field(None, max_length=240)
    price_aed: Optional[float] = Field(None, gt=0, le=50000)
    availability_status: Optional[Literal["available", "made_to_order", "out_of_stock", "check_with_seller"]] = None
    stock_quantity: Optional[int] = Field(None, ge=0, le=1000)
    dimensions_note: Optional[str] = Field(None, max_length=160)
    image_url: Optional[str] = Field(None, max_length=500)
    is_published: Optional[bool] = None
    human_confirmed: Optional[bool] = None


class ProductArtisanBrief(BaseModel):
    id: int
    slug: str
    business_name_en: str
    business_name_ar: str
    craft_specialty_en: str
    craft_specialty_ar: str
    village: str
    location_en: str
    location_ar: str
    region: str = "Liwa / Al Dhafra"
    listing_type: str = "demo"
    source_url: str = ""
    is_participating_seller: bool = False
    is_demo: bool


class ProductOut(BaseModel):
    id: int
    artisan_id: int
    slug: str
    title_en: str
    title_ar: str
    description_en: str
    description_ar: str
    cultural_story_en: str
    cultural_story_ar: str
    category: str
    tags: List[str]
    materials_en: str
    materials_ar: str
    price_aed: Optional[float] = None
    availability_status: str
    stock_quantity: int
    dimensions_note: str
    image_url: str
    listing_type: str = "demo"
    source_url: str = ""
    image_source_url: str = ""
    image_license: str = ""
    image_is_representative: bool = False
    verified_at: str = ""
    verification_status: str = "demo_synthetic"
    external_product_code: Optional[str] = None
    is_published: bool
    human_confirmed: bool
    ai_generated_metadata: Dict[str, Any]
    is_demo: bool
    created_at: datetime
    artisan: Optional[ProductArtisanBrief] = None


class CulturalStoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    craft_key: str
    title_en: str
    title_ar: str
    subtitle_en: str
    subtitle_ar: str
    story_en: str
    story_ar: str
    heritage_context_en: str
    heritage_context_ar: str
    source_name: str
    source_url: str
    image_url: str


# --- AI Onboarding ---

class OnboardingAnalyzeRequest(BaseModel):
    artisan_name: str = Field(..., min_length=1, max_length=180)
    raw_description: str = Field("", max_length=2500)
    price_aed: Optional[float] = Field(None, gt=0, le=50000)
    image_url: Optional[str] = Field(None, max_length=500)
    category_hint: Optional[str] = Field(None, max_length=80)
    locale: Literal["en", "ar"] = "ar"
    force_manual: bool = False


class OnboardingAnalysisResponse(BaseModel):
    processing_mode: Literal["ai_live", "local_fallback", "manual"]
    execution_mode: str = "local_deterministic_fallback"
    provider_used: str
    requires_human_confirmation: bool = True
    confirmed_facts: Dict[str, Any]
    ai_suggestions: Dict[str, Any]
    confidence_indicators: Dict[str, float] = Field(default_factory=dict)
    evidence_indicators: Dict[str, str] = Field(default_factory=dict)
    unsupported_claims_flagged: List[str] = Field(default_factory=list)
    missing_fields: List[str]
    safety_notices: List[str]
    latency_ms: float


# --- AI Discovery ---

class DiscoveryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=600)
    locale: Literal["en", "ar"] = "en"
    max_budget_aed: Optional[float] = Field(None, gt=0, le=50000)
    min_budget_aed: Optional[float] = Field(None, ge=0, le=50000)
    category: Optional[str] = Field(None, max_length=80)
    include_out_of_stock: bool = False
    include_unpriced: bool = False
    catalog_mode: Literal["all", "verified_only", "demo"] = "all"
    top_k: int = Field(6, ge=1, le=20)
    session_id: Optional[str] = Field(None, max_length=80)


class ScoreBreakdown(BaseModel):
    semantic_relevance: float
    category_match: float
    budget_compatibility: float
    exposure_balance: float
    final_score: float


class DiscoveryRecommendationItem(BaseModel):
    product: ProductOut
    scores: ScoreBreakdown
    explanation_en: str
    explanation_ar: str
    matched_signals: List[str]


class DiscoveryResponse(BaseModel):
    query: str
    sanitized_query: str
    detected_language: str
    extracted_constraints: Dict[str, Any]
    clarification_needed: bool
    clarification_question_en: Optional[str] = None
    clarification_question_ar: Optional[str] = None
    safety_flagged: bool = False
    safety_notice: Optional[str] = None
    provider_used: str
    scoring_weights: Dict[str, float]
    total_candidates_after_constraints: int
    recommendations: List[DiscoveryRecommendationItem]
    latency_ms: float


# --- Favorites ---

class FavoriteCreateRequest(BaseModel):
    target_type: Literal["product", "artisan"]
    product_id: Optional[int] = None
    artisan_id: Optional[int] = None


class FavoriteOut(BaseModel):
    id: int
    target_type: str
    product_id: Optional[int] = None
    artisan_id: Optional[int] = None
    created_at: datetime
    product: Optional[ProductOut] = None
    artisan: Optional[ArtisanOut] = None


# --- Heritage Passport ---

class PassportCollectRequest(BaseModel):
    code: str = Field(..., min_length=3, max_length=200)
    verification_method: Literal["qr_scan_demo", "manual_code_entry"] = "qr_scan_demo"


class PassportStampOut(BaseModel):
    id: int
    artisan_id: int
    artisan_slug: str
    artisan_name_en: str
    artisan_name_ar: str
    craft_specialty_en: str
    craft_specialty_ar: str
    village: str
    stamp_title_en: str
    stamp_title_ar: str
    verification_method: str
    collected_at: datetime


class PassportOut(BaseModel):
    passport_code: str
    title_en: str
    title_ar: str
    stamps_count: int
    total_artisans_available: int
    progress_percent: float
    stamps: List[PassportStampOut]
    verification_disclaimer_en: str
    verification_disclaimer_ar: str


# --- Inquiries ---

class InquiryCreateRequest(BaseModel):
    artisan_id: int
    product_id: Optional[int] = None
    visitor_name: Optional[str] = Field(None, max_length=160)
    visitor_contact: str = Field("", max_length=160)
    message: str = Field(..., min_length=5, max_length=1500)
    quantity: int = Field(1, ge=1, le=200)
    context_channel: Literal["during_festival", "post_festival_storefront"] = "post_festival_storefront"


class InquiryUpdateRequest(BaseModel):
    status: Literal["new", "reviewed", "replied", "completed", "archived"]
    artisan_reply: Optional[str] = Field(None, max_length=1500)


class InquiryOut(BaseModel):
    id: int
    visitor_id: int
    artisan_id: int
    product_id: Optional[int] = None
    visitor_name: str
    visitor_contact: str
    message: str
    quantity: int
    context_channel: str
    status: str
    artisan_reply: Optional[str] = None
    is_demo: bool
    created_at: datetime
    updated_at: datetime
    artisan_name_en: Optional[str] = None
    artisan_name_ar: Optional[str] = None
    product_title_en: Optional[str] = None
    product_title_ar: Optional[str] = None
    product_price_aed: Optional[float] = None


# --- Analytics ---

class AnalyticsEventCreate(BaseModel):
    event_type: Literal[
        "product_view",
        "artisan_view",
        "qr_scan",
        "passport_stamp",
        "favorite_add",
        "inquiry_create",
        "discovery_query",
        "repeat_visit",
        "post_festival_visit",
        "onboarding_publish",
    ]
    artisan_id: Optional[int] = None
    product_id: Optional[int] = None
    session_id: str = Field("web-session", max_length=80)
    locale: Literal["en", "ar"] = "en"
    metadata: Dict[str, Any] = Field(default_factory=dict)


# --- Opportunity Agent ---

class OpportunityApplyRequest(BaseModel):
    opportunity_id: str
    product_id: int
    field_updates: Dict[str, Any]
    human_approved: bool = True
