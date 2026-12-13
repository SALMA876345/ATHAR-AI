# ATHAR AI | أثر — System Architecture & Technical Specification

## 1. Executive Summary

**ATHAR AI | أثر** ("From seasonal visits to lasting opportunities") is a bilingual (Arabic RTL / English LTR), AI-assisted digital commerce and cultural heritage platform designed specifically for local artisans and traditional handicraft producers in **Liwa, Al Dhafra, Abu Dhabi, UAE**.

The system is architected to be **100% locally executable with zero mandatory paid APIs or heavy microservices**, while providing clean provider abstractions so teams or organizers can plug in Google Gemini API, local Ollama models, Whisper transcription, or PostgreSQL without redesigning application logic.

---

## 2. High-Level Architecture

```mermaid
flowchart LR
    subgraph Client["Next.js Frontend (127.0.0.1:3000)"]
        UI["Bilingual UI (EN LTR / AR RTL)"]
        ONB["Artisan Onboarding Wizard"]
        MKT["Marketplace & AI Discovery"]
        PASS["Digital Heritage Passport"]
        DASH["Artisan & Organizer Dashboards"]
    end

    subgraph API["FastAPI Backend (127.0.0.1:8000/api/v1)"]
        AUTH["Auth & Server-Side RBAC"]
        CORE["Artisans, Products, Media, QR, Passport, Favorites, Inquiries"]
        ANALYTICS["Real-Time Event Aggregation"]
        AI["AI Orchestration Layer"]
        AGENT["Artisan Opportunity Agent"]
    end

    subgraph Providers["Pluggable AI Providers (Fallback-Safe)"]
        GEM["Gemini API (Optional)"]
        OLL["Ollama Local (Optional)"]
        LOC["Deterministic Bilingual NLP & Hybrid Scorer (Built-in)"]
    end

    subgraph Storage["Persistence Layer"]
        DB["SQLite (athar.db) via SQLAlchemy\n(PostgreSQL-Ready)"]
        FS["Sanitized Local Uploads (/uploads)"]
    end

    Client <-->|JSON / Multipart REST + Bearer JWT| API
    AI --> Providers
    AGENT --> DB
    AGENT --> Providers
    CORE --> DB
    CORE --> FS
    ANALYTICS --> DB
```

---

## 3. Core Database Schema (SQLAlchemy ORM)

All tables are defined in `backend/app/models/` and initialized automatically via SQLAlchemy metadata (PostgreSQL-compatible standard types):

1. **`users`**: `id`, `email`, `full_name`, `full_name_ar`, `password_hash` (PBKDF2-SHA256), `role` (`visitor` | `artisan` | `organizer`), `preferred_locale` (`en` | `ar`), `is_demo`, `created_at`.
2. **`artisans`**: `id`, `user_id` (FK), `slug`, `business_name_en`, `business_name_ar`, `craft_specialty_en`, `craft_specialty_ar`, `bio_en`, `bio_ar`, `heritage_story_en`, `heritage_story_ar`, `location_en`, `location_ar`, `village`, `avatar_url`, `cover_url`, `years_active`, `qr_code_token`, `is_verified_demo`, `is_demo`, `created_at`, `updated_at`.
3. **`products`**: `id`, `artisan_id` (FK), `slug`, `title_en`, `title_ar`, `description_en`, `description_ar`, `cultural_story_en`, `cultural_story_ar`, `category`, `tags_json`, `materials_en`, `materials_ar`, `price_aed`, `availability_status` (`available` | `made_to_order` | `out_of_stock`), `stock_quantity`, `dimensions_note`, `image_url`, `is_published`, `ai_generated_metadata_json`, `human_confirmed`, `is_demo`, `created_at`, `updated_at`.
4. **`product_media`**: `id`, `product_id` (FK), `file_url`, `media_type` (`image` | `audio`), `mime_type`, `file_size_bytes`, `is_primary`, `uploaded_by_user_id`, `created_at`.
5. **`visitor_preferences`**: `id`, `user_id` (FK), `preferred_categories_json`, `max_budget_aed`, `preferred_language`, `recent_queries_json`, `updated_at`.
6. **`favorites`**: `id`, `user_id` (FK), `target_type` (`product` | `artisan`), `product_id` (FK, nullable), `artisan_id` (FK, nullable), `created_at` (unique constraint per user+target).
7. **`heritage_passports`**: `id`, `user_id` (FK, unique), `passport_code`, `title_en`, `title_ar`, `created_at`.
8. **`passport_stamps`**: `id`, `passport_id` (FK), `artisan_id` (FK), `qr_code_id` (FK), `stamp_title_en`, `stamp_title_ar`, `verification_method` (`qr_scan_demo` | `manual_code_entry`), `collected_at` (unique constraint on `(passport_id, artisan_id)` for duplicate prevention).
9. **`qr_codes`**: `id`, `artisan_id` (FK, unique), `code_value`, `short_code`, `scan_count`, `created_at`.
10. **`inquiries`**: `id`, `visitor_id` (FK), `artisan_id` (FK), `product_id` (FK, nullable), `visitor_name`, `visitor_contact`, `message`, `quantity`, `context_channel` (`during_festival` | `post_festival_storefront`), `status` (`new` | `reviewed` | `replied` | `completed` | `archived`), `artisan_reply`, `is_demo`, `created_at`, `updated_at`.
11. **`analytics_events`**: `id`, `event_type` (`product_view` | `artisan_view` | `qr_scan` | `passport_stamp` | `favorite_add` | `inquiry_create` | `discovery_query` | `repeat_visit` | `post_festival_visit` | `onboarding_publish`), `user_id` (nullable), `session_id`, `artisan_id` (nullable), `product_id` (nullable), `locale`, `metadata_json`, `is_demo`, `created_at`.
12. **`ai_generation_records`**: `id`, `user_id`, `task_type` (`onboarding_extract` | `audio_transcribe` | `discovery_rank` | `opportunity_agent`), `provider_used`, `mode` (`ai_live` | `local_fallback` | `manual`), `input_summary`, `output_json`, `latency_ms`, `validation_passed`, `human_approved`, `created_at`.
13. **`audit_logs`**: `id`, `actor_user_id` (nullable), `action`, `resource_type`, `resource_id`, `details_json`, `ip_address`, `created_at`.

---

## 4. REST API Contract (`/api/v1`)

| Domain | Method & Path | Access | Description |
|---|---|---|---|
| **Health** | `GET /api/v1/health` | Public | Backend, DB, and AI provider status |
| **Auth** | `POST /api/v1/auth/register` | Public | Create visitor or artisan account |
| **Auth** | `POST /api/v1/auth/login` | Public | Email/password login -> JWT token |
| **Auth** | `GET /api/v1/auth/me` | Auth | Current user profile + artisan link |
| **Auth** | `GET /api/v1/auth/demo-accounts` | Public | Demo credentials list for testing/judges |
| **Artisans** | `GET /api/v1/artisans` | Public | List artisans with product counts & filter |
| **Artisans** | `GET /api/v1/artisans/{id_or_slug}` | Public | Artisan storefront + products + QR info (logs `artisan_view`) |
| **Artisans** | `POST /api/v1/artisans` | Artisan/Org | Create or update artisan profile |
| **Artisans** | `GET /api/v1/artisans/{id}/qr` | Public | Returns functional SVG QR code + short code + target URL |
| **Products** | `GET /api/v1/products` | Public | Search, category, price min/max, artisan, availability filters |
| **Products** | `GET /api/v1/products/{id}` | Public | Product detail + artisan summary (logs `product_view`) |
| **Products** | `POST /api/v1/products` | Artisan | Publish new product (requires `human_confirmed=true`) |
| **Products** | `PATCH /api/v1/products/{id}` | Artisan (owner) | Update product details, bilingual text, availability |
| **Products** | `DELETE /api/v1/products/{id}` | Artisan (owner) | Delete product |
| **Media** | `POST /api/v1/media/upload` | Auth | Safe validated image/audio upload (allowlist + size + UUID path) |
| **Onboarding AI** | `POST /api/v1/ai/onboarding/analyze` | Auth | Multimodal photo + Arabic voice/text -> structured bilingual JSON separating `confirmed_facts` vs `ai_suggestions` + `missing_fields` |
| **Onboarding AI** | `POST /api/v1/ai/transcribe` | Auth | Audio transcription (Gemini / Whisper / graceful fallback) |
| **Discovery AI** | `POST /api/v1/discovery/recommend` | Public/Auth | Hybrid multilingual discovery with hard budget/availability filters, normalized score components, explanations, and prompt-injection defense |
| **Favorites** | `GET /api/v1/favorites` | Auth | User's saved products & artisans |
| **Favorites** | `POST /api/v1/favorites` | Auth | Save a product or artisan |
| **Favorites** | `DELETE /api/v1/favorites/{id}` | Auth | Remove saved favorite |
| **Passport** | `GET /api/v1/passport/me` | Auth | Visitor's Digital Heritage Passport, stamps, progress |
| **Passport** | `POST /api/v1/passport/collect` | Auth | Collect stamp via QR code token or short code (prevents duplicates) |
| **Inquiries** | `GET /api/v1/inquiries` | Auth | Visitor's sent inquiries OR Artisan's received inquiries |
| **Inquiries** | `POST /api/v1/inquiries` | Auth | Submit purchase inquiry (tagged `during_festival` or `post_festival_storefront`) |
| **Inquiries** | `PATCH /api/v1/inquiries/{id}` | Artisan (owner) | Update inquiry status & artisan reply |
| **Opportunity Agent** | `GET /api/v1/agent/opportunities` | Artisan | Runs structured tool-call inspection of artisan storefront & engagement; returns evidence-backed draft suggestions & action log |
| **Opportunity Agent** | `POST /api/v1/agent/opportunities/apply` | Artisan | Applies a human-approved draft improvement (never modifies price autonomously) |
| **Analytics** | `GET /api/v1/analytics/organizer` | Organizer | Real DB event aggregation, funnel, exposure distribution, seeded vs live breakdown |
| **Analytics** | `POST /api/v1/analytics/event` | Public/Auth | Log explicit engagement events (e.g. `repeat_visit`, `post_festival_visit`) |

---

## 5. Hybrid Recommendation Scoring Formula

Hard constraints (explicit max/min budget in AED, `is_published == True`, excluding `out_of_stock` unless requested) are enforced **strictly before scoring** (`0%` budget violation guarantee).

For remaining candidate products $p$ given query $q$:

$$S(q, p) = 0.50 \cdot S_{\text{sem}}(q, p) + 0.25 \cdot S_{\text{cat}}(q, p) + 0.15 \cdot S_{\text{bud}}(q, p) + 0.10 \cdot S_{\text{exp}}(p)$$

Where each component is normalized to $[0, 1]$:
- $S_{\text{sem}}(q, p)$: Multilingual semantic + lexical hybrid similarity (TF-IDF cosine over bilingual Arabic/English normalized text + cross-lingual handicraft concept bridge + optional dense embeddings).
- $S_{\text{cat}}(q, p)$: Exact or related handicraft category & occasion match score.
- $S_{\text{bud}}(q, p)$: Budget fit score (rewards items comfortably within budget without penalizing authentic mid-range crafts).
- $S_{\text{exp}}(p)$: Bounded exposure-balancing factor $1 / (1 + \ln(1 + \text{views}_p / \bar{v}))$, capped at 10% weight to lift underrepresented Liwa artisans without overriding relevance.

---

## 6. Visual Design System (Liwa Oasis Identity)

- **Warm Ivory (Canvas):** `#F8F5EE`
- **Desert Sand (Borders / Secondary Surface):** `#D8C3A5`
- **Deep Palm Green (Primary Brand / CTA):** `#214E3B`
- **Terracotta (Heritage Accent):** `#B66A50`
- **Charcoal (Primary Ink):** `#222B26`
- **Muted Gold (Passport & Craft Highlights):** `#C3A36B`
- **Typography:** Editorial serif + clean geometric sans (`Playfair Display` / `Plus Jakarta Sans` for EN; `Amiri` / `IBM Plex Sans Arabic` for AR) with full `dir="rtl"` support on `/ar/*`.
