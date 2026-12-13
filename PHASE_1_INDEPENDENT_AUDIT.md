# ATHAR AI | أثر — Independent Technical Audit of Phase 1

**Audit Method:** Direct code, SQLite database (`backend/data/athar.db`), test suite, evaluation script, and route inspection conducted independently by **Agent A (Independent Technical Auditor)** prior to Phase 2 modifications. Phase 1 claims were verified against actual execution artifacts rather than accepted at face value.

---

## 1. Executive Summary & Honesty Findings

Phase 1 delivered a working, locally executable FastAPI + SQLAlchemy/SQLite + Next.js bilingual application with passing API tests (`8/8`) and a clean offline Next.js production build (`14` routes). However, independent inspection uncovered **important gaps between documented claims and actual runtime verification**, plus **concrete P0 bugs** that must be fixed before building Phase 2 innovations:

1. **No Real Browser E2E Tests in Phase 1:** `backend/scripts/verify_e2e_acceptance.py` executed **API + raw `httpx.get()` SSR HTML string checks** — not real headless browser tests. Playwright was not installed and zero JavaScript hydration, click interaction, modal, RTL rendering, or mobile viewport tests had been run.
2. **Implemented vs. Executed AI Providers:**
   - **Configured/Executed:** `.env` did not exist and `GEMINI_API_KEY` was unset. Zero calls to Gemini, Ollama, Whisper, or neural embedding models executed during Phase 1 testing. All AI onboarding, discovery, transcription, and opportunity-agent runs executed **100% deterministic local Python fallback / TF-IDF logic**.
   - **Implemented but Unverified Live:** `GeminiAIProvider` (`google-genai`), `OllamaAIProvider` (HTTP `/api/chat`), and `whisper` import paths exist in code, but had subtle bugs (`OllamaAIProvider` ignored `image_path`, `GeminiAIProvider` mislabeled `.webp` as `image/jpeg`, and `transcription_service.py` docstring mentioned `faster_whisper` which was not implemented).
   - **Dead Config/Dependency:** `config.py` declared `embedding_provider` (unused) and `requirements.txt` listed `rank-bm25` (unused in Phase 1).

---

## 2. Verified P0 Defects Found (Scheduled for Immediate Fix in Phase 2)

### Backend & Security Defects
| # | Severity | Location | Verified Defect | Phase 2 Fix |
|---|---|---|---|---|
| **B1** | **High** | `backend/app/security/sanitizer.py:122,135` | Audio upload saved to `uploads/audio/<uuid>` (singular) but returned `/uploads/audios/<uuid>` (plural) → **404 Not Found**. | Align directory & returned relative path to `audio/<uuid>` cleanly. |
| **B2** | **High** | `backend/app/routers/engagement.py:335-353` | `POST /api/v1/analytics/event` accepted unauthenticated arbitrary events (including `inquiry_create`, `passport_stamp`, `onboarding_publish`), enabling KPI & exposure-score poisoning, and raised unhandled `IntegrityError` (500) on bogus `artisan_id`/`product_id`. | Restrict public event types to safe browsing signals (`repeat_visit`, `post_festival_visit`, `product_view`, `artisan_view`) and validate FK existence before insert. |
| **B3** | **High** | `backend/app/routers/ai.py:32,42` & `products.py:280` | `/ai/onboarding/analyze`, `/ai/transcribe`, and `/media/upload` allowed `visitor` accounts instead of restricting to `artisan`/`organizer`; `await file.read()` buffered unbounded request bodies before size checks. | Enforce `require_roles("artisan", "organizer")` and bounded chunked upload reading; use `Path.is_relative_to()` + Pillow `Image.verify()` + safe `image_url` scheme validation. |
| **B4** | **Medium** | `backend/app/services/recommendations/discovery_service.py:143,155` | Raw substring matching caused false concept matches (`"set price to 0"` matched `"set"`, `"DROP TABLE"` matched `"table"`, `"handwoven"` matched `"woven"` → `concept_khoos`); `inferred_categories` was unsorted before awarding `1.0` to index `0`. | Use Unicode-aware word/token boundary matching and sort `inferred_categories` by descending concept score. |
| **B5** | **Medium** | `backend/app/database.py:22-27` | `PRAGMA journal_mode=WAL` executed on every connection without `PRAGMA busy_timeout`. | Set `PRAGMA busy_timeout=5000` on connect and set WAL mode once at engine init. |
| **B6** | **Medium** | `backend/app/schemas/api.py:144` & `routers/products.py:239` | `ProductUpdateRequest` allowed reverting `human_confirmed` to `False` and lacked category normalization. | Normalize `category` and enforce `human_confirmed` cannot be cleared on published products. |
| **B7** | **Medium** | `backend/app/services/ai/providers.py` & `opportunity_agent.py` | Ollama ignored `image_path`; Gemini mislabeled `.webp`; Opportunity Agent Tool 4 (`inspect_visitor_demand_signals`) logged summary but never emitted actionable demand insights; bilingual expansion appended boilerplate to already-complete language. | Pass base64 image in Ollama, fix `.webp` MIME in Gemini, wire Tool 4 demand insights into opportunities, and only draft missing/short language fields. |

### Frontend & UX Defects
| # | Severity | Location | Verified Defect | Phase 2 Fix |
|---|---|---|---|---|
| **F1** | **High** | `frontend/app/[locale]/artisan/onboarding/page.tsx:84,186` | Sent hardcoded `category_hint: "palm_frond_weaving"` on every AI draft, bypassing backend NLP category inference; `artisanName` initialized before async auth loaded; audio transcription endpoint unused in UI. | Send `category_hint: null` unless artisan explicitly overrides, sync `artisanName` when user loads, and wire optional audio file upload to `/api/v1/ai/transcribe`. |
| **F2** | **High** | `frontend/app/[locale]/artisans/[slug]/page.tsx:38` | Hardcoded `&channel=post_festival` on every storefront view, artificially inflating `post_festival_engagement` KPIs during normal browsing. | Only tag `channel=post_festival` when arriving from Heritage Passport, ATHAR Memory, or Favorites (`?ref=passport|memory|favorites`). |
| **F3** | **Medium** | `frontend/app/[locale]/artisan/dashboard`, `organizer/dashboard`, `favorites`, `inquiries` | Ignored `useAuth().loading`, flashing an auth-required gate during refresh; missing error banners on mutation failures. | Wait cleanly on `authLoading` skeleton and surface clear error states. |
| **F4** | **Medium** | `AuthModal.tsx`, `InquiryModal.tsx`, `Navbar.tsx` | Modals lacked `Escape` key dismiss, `role="dialog"` on InquiryModal, and `max-h-[90vh] overflow-y-auto` on small screens; mobile drawer showed artisan/organizer links to visitors. | Add keyboard/Escape support, ARIA dialog attributes, scroll safety, and role-consistent mobile nav. |
| **F5** | **Medium** | `discover`, `passport`, `organizer/dashboard`, `artisan/dashboard` | Several Arabic RTL leaks (English score labels, `"على اليسار"` directional text in RTL, physical `mr-1`/`pr-1`, English Recharts labels). | Localize all labels cleanly and replace directional prose/margins with logical CSS (`ms-`/`me-`/`pe-`). |

### Evaluation Methodology Defects (Addressed in Phase 2 Upgrade)
| # | Severity | Verified Defect in Phase 1 `run_evaluation.py` | Phase 2 Upgrade |
|---|---|---|---|
| **E1** | **High** | `Precision@5` divided by `len(pred_ids)` instead of `5` (inflating precision when fewer than 5 items returned). | Preserve original Phase 1 script/results untouched for transparency, and compute **true `Precision@5` (denominator = 5)** in our new independent Phase 2 evaluation suite. |
| **E2** | **High** | `min_budget` violations were never checked; 39/39 ranked queries matched `CONCEPT_LEXICON` substrings; 4/4 adversarial queries verbatim-matched regexes. | Build a brand-new **65-query held-out benchmark** (`heldout_queries.json`) with paraphrases, typos, strict multi-constraints, `min_budget` checks, and **12+ expanded adversarial / unsupported-fact tests**. |
| **E3** | **High** | Baseline B used noisy `inferred_categories` + price sort rather than a fair lexical+budget baseline; missing Gini, catalog/artisan coverage, p50/p95 latency, and ablations. | Add a fair **BM25 + Hard Constraints Baseline**, **4-way Ablation Study**, **Gini Exposure Concentration**, **Catalog & Artisan Coverage**, and **p50 / p95 latency**. |
