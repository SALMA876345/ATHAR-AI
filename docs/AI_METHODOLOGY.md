# ATHAR AI | أثر — AI Methodology & Responsible Design

## 1. Design Philosophy: Local-First, Transparent, and Human-Confirmed

ATHAR AI's AI architecture was engineered specifically for the realities of a rural heritage community in **Liwa, Al Dhafra, Abu Dhabi**:
- **Zero Mandatory Paid Dependencies:** Every AI workflow supports a clean pluggable provider hierarchy (`Gemini API` -> `Local Ollama` -> `Built-in Deterministic Bilingual NLP & Hybrid Scorer`). If an external API key is absent, rate-limited, or offline, the application degrades gracefully with explicit UI status indicators.
- **Zero Fabrication Guarantee:** Neither onboarding nor visitor discovery is permitted to invent product prices, artisan identities, stock counts, catalog items, or cultural authenticity certifications.
- **Human-in-the-Loop Enforcement:** Server-side API validation (`human_confirmed=True` required on `POST /api/v1/products`, `human_approved=True` on `POST /api/v1/agent/opportunities/apply`) prevents unreviewed AI text from being published.

---

## 2. Core AI Pipeline A: Multimodal Artisan Onboarding

**Code:** `backend/app/services/ai/onboarding_service.py`, `backend/app/services/transcription/transcription_service.py`

1. **Inputs:** Artisan name (confirmed), uploaded product photograph (validated by extension, MIME, and magic bytes), optional Arabic voice dictation / audio recording, optional text notes, and explicit AED price.
2. **Untrusted Data Treatment:** All artisan notes pass through `sanitize_untrusted_text()` and `detect_prompt_injection()` before structuring. Instruction-like clauses embedded in notes are neutralized and reported in `safety_notices`.
3. **Structured Output Schema:** Returns validated JSON strictly separating:
   - `confirmed_facts`: Only data explicitly provided by the artisan (`artisan_name`, `price_aed`, `image_uploaded`).
   - `ai_suggestions`: Draft `title_en`, `title_ar`, `description_en`, `description_ar`, `cultural_story_en`, `cultural_story_ar`, `category`, `tags`, `materials_en`, `materials_ar`.
   - `missing_fields`: Explicit prompts for missing price, photo, or description.
4. **Price Anti-Hallucination Rule:** Even if a number appears inside free-text notes (e.g., `"بسعر 130 درهم"`), it is surfaced only as an informational `detected_price_mention_aed` hint and NEVER copied into `confirmed_facts.price_aed` or published without explicit confirmation.

---

## 3. Core AI Pipeline B: Hybrid Bilingual Semantic Discovery

**Code:** `backend/app/services/recommendations/discovery_service.py`

### Stage 1 — Sanitization & Multilingual Constraint Extraction
- Detects language (`en`, `ar`, `mixed`) and normalizes Arabic orthography (strips tashkeel/diacritics, unifies Alef variants `إأآا -> ا`, normalizes `ة -> ه`, `ى -> ي`, and converts Arabic-Indic digits `٠-٩` to `0-9`).
- Extracts explicit budget bounds (`under 150 AED`, `أقل من 120 درهم`, `between 90 and 150`, `من 50 إلى 150 درهم`) and maps Arabic/English handicraft terms to canonical heritage concepts (`concept_khoos`, `concept_sadu`, `concept_pottery`, `concept_basket`, `concept_dates`, `concept_incense`, `concept_gift`, `concept_souvenir`).

### Stage 2 — Hard Constraint Filtering (Pre-Ranking)
Before any relevance scoring occurs, the database catalog is filtered strictly on:
- `is_published == True`
- `availability_status != "out_of_stock"` (unless explicitly requested)
- `price_aed <= max_budget_aed` and `price_aed >= min_budget_aed`
- Explicit category filter if selected

This guarantees a **0.0% budget constraint violation rate** and **0.0% product hallucination rate** (every returned product is a real SQLAlchemy row).

### Stage 3 — Normalized Hybrid Scoring Formula

For each surviving candidate $p$ given query $q$:

$$S(q, p) = 0.50 \cdot S_{\text{sem}}(q, p) + 0.25 \cdot S_{\text{cat}}(q, p) + 0.15 \cdot S_{\text{bud}}(q, p) + 0.10 \cdot S_{\text{exp}}(p)$$

- **$S_{\text{sem}}(q, p) \in [0, 1]$ (50%):** Hybrid word-level (1–2 grams) + character n-gram (`char_wb` 3–5 grams) TF-IDF cosine similarity over expanded bilingual product documents enriched with the cross-lingual craft concept bridge. Character n-grams handle Arabic morphological prefixes/suffixes (`الـ`, `وـ`, plural forms) smoothly without heavy GPU models.
- **$S_{\text{cat}}(q, p) \in [0, 1]$ (25%):** Exact and concept-related handicraft category alignment.
- **$S_{\text{bud}}(q, p) \in [0, 1]$ (15%):** Budget fit score rewarding value comfortably inside the visitor's budget range.
- **$S_{\text{exp}}(p) \in (0, 1]$ (10%):** Bounded exposure-balancing component:
  $$S_{\text{exp}}(p) = \frac{1}{1 + \ln\left(1 + \frac{\text{views}_p}{\bar{v}}\right)}$$
  Capped at 10% weight so underrepresented Liwa villages gain fair visibility without overriding visitor relevance.
- **No Sensitive Profiling:** Zero demographic, nationality, age, gender, or sensitive personal attributes are collected or used in ranking.

---

## 4. Core AI Pipeline C: Artisan Opportunity Agent

**Code:** `backend/app/services/ai/opportunity_agent.py`

A structured, auditable 4-tool workflow that reviews an artisan's real storefront database state:
1. `inspect_product_completeness()` — flags missing/short Arabic or English descriptions and missing cultural stories.
2. `inspect_engagement_visibility()` — compares each product's real `product_view` count against the storefront average.
3. `inspect_unanswered_inquiries()` — surfaces `new` or `reviewed` visitor inquiries needing response.
4. `inspect_visitor_demand_signals()` — summarizes recent bilingual discovery activity.

**Safety Policy:** Draft updates are strictly restricted to an allowlist of text/tag fields (`description_en/ar`, `cultural_story_en/ar`, `materials_en/ar`, `tags`). Attempting to pass `price_aed` or identity fields to `/agent/opportunities/apply` returns HTTP `403 Forbidden`.
