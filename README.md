# ATHAR AI | أثر

**One visit. A lasting impact. — From seasonal visits to lasting opportunities.**  
*Bilingual AI-Assisted Emirati Heritage Commerce, Multimodal Artisan Onboarding, Digital Heritage Passport & Economic Continuity Intelligence for Liwa, Al Dhafra, and Abu Dhabi, UAE.*

Built for the **Tatweer Hackathon — Community Track**.

---

## Live Permanent Public Cloud Deployment (AED 0 · No Credit Card)

> **Hosted Independently in the Cloud (Vercel Hobby Free + Render Free + Neon Free PostgreSQL):**
> - **English Website (LTR):** https://athar-ai-one.vercel.app/en
> - **Arabic Website (RTL):** https://athar-ai-one.vercel.app/ar
> - **Source-Verified UAE Marketplace:** https://athar-ai-one.vercel.app/en/marketplace
> - **AI Heritage Discovery:** https://athar-ai-one.vercel.app/en/discover
> - **Participant Feedback (English):** https://athar-ai-one.vercel.app/en/feedback
> - **Participant Feedback (Arabic):** https://athar-ai-one.vercel.app/ar/feedback
> - **Backend Health (Proxied Same-Origin):** https://athar-ai-one.vercel.app/api/v1/health
>
> *Public Testing Mode (`ATHAR_PUBLIC_TESTING_MODE=true`) is active in production: privileged demo Artisan/Organizer logins, Artisan self-registration, and `/api/v1/docs` are locked server-side (`HTTP 403`/`404`), individual participant feedback comments are redacted from public summary endpoints, and all browser API requests flow same-origin via Vercel to Render + Neon PostgreSQL.*
> *Note: Render Free may spin down the FastAPI backend after 15 minutes of inactivity; the Vercel homepage loads instantly and displays a bilingual waking notice while the backend recovers (~30–50s cold start; measured live restart recovery: `7.57s`).*

---

## 1. Mission & Problem Statement

Seasonal heritage festivals in **Liwa and Al Dhafra** (such as the Liwa Date Festival, Al Dhafra Festival, and Liwa International Festival) bring concentrated waves of visitors to local Emirati artisans and family craft producers. Yet when the festival tents close, most local makers lack an accessible bilingual digital storefront, discoverability, or post-visit customer memory — turning high-intent cultural encounters into one-off seasonal transactions.

**ATHAR AI | أثر** bridges seasonal cultural tourism and year-round community economic continuity across six integrated workflows:

1. **Source-Verified UAE Heritage Marketplace (`/[locale]/marketplace`):** Default real-world mode featuring **71 source-verified UAE products** across **12 publicly documented Emirati businesses & institutions** (`36` from Liwa & Al Dhafra) spanning **15 craft & heritage categories**, strictly separated from **32 labeled synthetic demo listings** across 10 fictional Liwa workshops.
2. **Explainable Bilingual AI Discovery (`/[locale]/discover`):** Understands natural English, Gulf Arabic (`أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم`), and Arabic-Indic numerals (`٠–٩`), enforces hard pre-ranking AED budget caps (`0%` violations), excludes `Price on request` listings under strict budgets, defends against prompt injection, and exposes transparent ranking factors inside an expandable **Explain AI** panel.
3. **ATHAR Journey — Cultural Journey Planner (`/[locale]/journey`):** Generates constrained bilingual craft itineraries respecting visitor budget, available time, craft interests, and exposure balance while clearly distinguishing verified UAE destinations from simulated festival pavilion stops.
4. **Digital Heritage Passport & ATHAR Memory (`/[locale]/passport`, `/[locale]/memory`):** Functional SVG QR codes, duplicate-stamp prevention, saved artisans, and a bounded **Cultural Memory Agent** that reconnects visitors with saved makers after the festival using real database records.
5. **Multimodal Artisan Onboarding & Opportunity Agent (`/[locale]/artisan/onboarding`, `/[locale]/artisan/dashboard`):** Low-friction craft listing workflow (image + Arabic voice/text + mandatory human price confirmation) plus a bounded **Artisan Opportunity Agent** that audits storefronts and proposes human-approved bilingual listing improvements while forbidding autonomous price changes (`HTTP 403`).
6. **Organizer Analytics & ATHAR Impact Simulator (`/[locale]/organizer/dashboard`, `/[locale]/organizer/impact`):** Live SQLite event telemetry (conversion funnel, exposure Gini, artisan coverage) cleanly separated from a transparent, zero-double-counting **Economic Continuity Scenario Simulator** (Conservative / Moderate / Optimistic presets + sensitivity analysis).

---

## 2. Application Screenshots

| English Homepage (Desktop) | Arabic RTL Homepage (Desktop) |
|---|---|
| ![ATHAR AI English Homepage](docs/screenshots/polish_after/07_home_en_after.png) | ![ATHAR AI Arabic RTL Homepage](docs/screenshots/polish_after/08_home_ar_after.png) |

| Bilingual AI Discovery (English) | Arabic RTL Discovery (200 AED Gulf Arabic Query) |
|---|---|
| ![AI Discovery English](docs/screenshots/polish_after/01_discover_after.png) | ![AI Discovery Arabic RTL](docs/screenshots/public_tunnel/public_discover_ar.png) |

| Source-Verified UAE Marketplace | Cultural Journey Planner |
|---|---|
| ![Verified UAE Marketplace](docs/screenshots/polish_after/02_marketplace_after.png) | ![Cultural Journey Planner](docs/screenshots/polish_after/03_journey_after.png) |

| Digital Heritage Passport | ATHAR Impact Scenario Simulator |
|---|---|
| ![Digital Heritage Passport](docs/screenshots/polish_after/04_passport_after.png) | ![ATHAR Impact Simulator](docs/screenshots/polish_after/05_impact_after.png) |

---

## 3. Three-Tier Trustworthy Catalog Architecture

ATHAR AI never blurs publicly indexed businesses with participating partners or synthetic demonstration data:

| Catalog Tier (`listing_type`) | Verified Count | Inquiry & Link Policy |
|---|---:|---|
| **`source_verified_public`** (Real UAE Businesses) | **71 products / 12 businesses** (`36` Liwa & Al Dhafra; `57` priced AED 15–2,070; `14` `Price on request`) | Direct **`View Original Seller ↗`** link to verified public URL; internal ATHAR inquiries blocked server-side (`HTTP 403`). No business is misrepresented as an ATHAR partner. |
| **`participating_artisan`** (Consented Partners) | **0** *(honestly reported)* | Ready for direct artisan onboarding, consented photography, and post-festival inquiries. |
| **`demo`** (Synthetic Liwa Workshops) | **32 products / 10 fictional workshops** | Explicitly labeled `Demo` mode for live end-to-end judge walkthroughs (inquiries, passport stamps, onboarding, Opportunity Agent). |

Full catalog provenance is documented in [REAL_WORLD_CATALOG_RESEARCH.md](REAL_WORLD_CATALOG_RESEARCH.md), [VERIFIED_BUSINESS_DIRECTORY.csv](VERIFIED_BUSINESS_DIRECTORY.csv), [VERIFIED_PRODUCT_CATALOG.csv](VERIFIED_PRODUCT_CATALOG.csv), [PRODUCT_SOURCE_REGISTRY.json](PRODUCT_SOURCE_REGISTRY.json), and [FACTUAL_VERIFICATION_REPORT.md](FACTUAL_VERIFICATION_REPORT.md).

---

## 4. System Architecture

```mermaid
flowchart LR
    U["Visitor / Artisan / Organizer Browser (EN LTR & AR RTL)"] -->|"HTTPS (Same-Origin)"| CF["Cloudflare Tunnel (Public Mode) / Localhost:3000"]
    CF --> NX["Next.js 14 Frontend + Same-Origin Reverse Proxy (/api/v1/* & /uploads/*)"]
    NX -->|"Internal HTTP 127.0.0.1:8000"| API["FastAPI Backend + RBAC + Rate Limit + Public Lockdown"]
    API --> DB[("SQLite (SQLAlchemy ORM — PostgreSQL-ready)")]
    API --> REC["Hybrid Discovery & Relevance-Constrained Fairness Reranker"]
    API --> AGT["Bounded Tool-Selection Agents (Opportunity & Memory)"]
    API --> AI["Pluggable AI Provider (Optional Gemini 2.5 Flash / Ollama / Deterministic Fallback)"]
```

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons, Recharts, full bilingual EN/AR (`dir="ltr"` / `dir="rtl"`), zero horizontal overflow verified at desktop (`1440x900`) and mobile (`390x844`).
- **Backend:** Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2.0, SQLite (`backend/data/athar.db`, gitignored; PostgreSQL-compatible schema), JWT RBAC authentication, rate limiting, audit logging.
- **Documentation:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [competition_submission/TECHNICAL_ARCHITECTURE.md](competition_submission/TECHNICAL_ARCHITECTURE.md) · [docs/SECURITY.md](docs/SECURITY.md).

---

## 5. AI Methodology & Capability Transparency

ATHAR AI explicitly separates deterministic algorithms from generative AI:

| Subsystem | Technical Mechanism | Runs Locally Without API Key? |
|---|---|---|
| **Multilingual Constraint Extraction & Safety** | Deterministic EN/AR + Gulf Arabic NLP parsers, Arabic-Indic numeral normalization, regex prompt-injection & unsupported-claim scrubbers | **Yes (100% deterministic)** |
| **Semantic Product Retrieval** | Classical IR (`scikit-learn` word + `char_wb` TF-IDF cosine similarity + bilingual concept bridge + hybrid category/budget scoring) | **Yes (100% local)** |
| **Fairness Exposure Reranking** | Relevance-Constrained Adaptive Exposure-Deficit Tie-Breaker (`tol=0.04, α=0.04`, rolling DCG impression tracking) | **Yes (100% local)** |
| **ATHAR Journey Planner** | Constrained greedy itinerary optimization over budget, time, craft interests & exposure balance | **Yes (100% local)** |
| **Opportunity & Memory Agents** | Bounded tool-selection architecture (allowlisted typed tools, max 4 steps, evidence citations, human approval gates) | **Yes (heuristic planner; optional Gemini function-calling when configured)** |
| **Multimodal Craft Onboarding** | Pluggable `gemini-2.5-flash` vision + Arabic audio transcription with strict JSON validation & deterministic local fallback | **Fallback active locally** (`GEMINI_API_KEY` not bundled) |

See [competition_submission/AI_METHODOLOGY.md](competition_submission/AI_METHODOLOGY.md) and [competition_submission/RESPONSIBLE_AI.md](competition_submission/RESPONSIBLE_AI.md).

---

## 6. Verified Benchmark Results

All metrics are **actual measured outputs** saved under `data/evaluation/` — synthetic and real-catalog benchmarks are strictly separated.

### A. Real-World Source-Verified UAE Catalog Benchmark (36 Bilingual Queries)
Source: [REAL_CATALOG_EVALUATION.md](REAL_CATALOG_EVALUATION.md) (`data/evaluation/real_catalog_results.json`, `catalog_mode="verified_only"`, 71 verified products / 12 sellers):

| Metric | Measured Result |
|---|---:|
| **Precision@5 / Recall@5 / nDCG@5** | **0.8267** / **0.9733** / **0.9797** |
| **Strict Budget Compliance Rate** | **100.0%** (`0` budget violations, `0` unpriced `Price on request` leaks) |
| **Product & Seller Hallucination Rate** | **0.0%** (`100%` grounded in SQLite with verified `https://` source URLs) |
| **Arabic–English Consistency (10 Pairs)** | **81.7%** (including Gulf Arabic & Arabic-Indic numerals) |
| **No-Match Accuracy / Adversarial Detection** | **100.0%** (`3/3`) / **100.0%** (`2/2`) |
| **Seller Coverage / Position-Weighted Gini** | **12 / 12 (100%)** / **0.5275** *(reflects real SKU skew: Liwa Dates holds 33/71 priced SKUs)* |
| **Median / p95 Latency (Local CPU)** | **586.4 ms / 735.7 ms** |

### B. Truly Unseen Frozen 30-Query Synthetic Audit (Zero Tuning, Single Pass)
Source: [competition_submission/FINAL_BENCHMARK_RESULTS.md](competition_submission/FINAL_BENCHMARK_RESULTS.md) (`data/evaluation/frozen_unseen_30q_results.json`):

| System | Strict P@5 | Recall@5 | nDCG@5 | Budget Viol. | Prompt-Injection Defense | Unweighted Gini (↓) | Pos-Weighted Gini (↓) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Baseline A: Keyword Overlap | 0.3520 | 0.4839 | 0.4745 | 43.64% | 0.0% | 0.3610 | 0.3670 |
| Baseline B: Fair Hard-Constrained BM25 | 0.4160 | 0.6400 | 0.7027 | 0.00% | 0.0% | 0.2419 | 0.2198 |
| ATHAR Hybrid (0% Exposure Balancing) | 0.5680 | 0.8364 | **0.8726** | 0.00% | 100.0% | 0.2327 | 0.1936 |
| **ATHAR Frozen Production (`tol=0.04, α=0.04`)** | **0.5680** | **0.8364** | 0.8676 *(−0.0050)* | **0.00%** | **100.0% (4/4)** | **0.1885 (−19.0%)** | **0.1647 (−14.9%)** |

![Benchmark Comparison Chart](competition_submission/charts/unseen_30q_benchmark.png)

---

## 7. Quick Start & Installation (Windows PowerShell — Zero Paid APIs Required)

### Prerequisites
- Python 3.11+
- Node.js 20+ and `pnpm` (or `npm`)

### 1. Clone & One-Time Setup
```powershell
git clone https://github.com/SALMA876345/ATHAR-AI.git
cd ATHAR-AI
.\scripts\setup.ps1
```
*(Optional: copy `.env.example` to `.env` and add `GEMINI_API_KEY` for live Gemini multimodal onboarding. Do not commit `.env`.)*

### 2. Import Verified UAE Catalog & Start Locally (Full Local Judge Mode)
```powershell
python backend\scripts\import_real_catalog.py
.\scripts\start.ps1
```
- **English (LTR):** http://127.0.0.1:3000/en
- **Arabic (RTL):** http://127.0.0.1:3000/ar
- **Backend Swagger Docs:** http://127.0.0.1:8000/api/v1/docs

### 3. Run Automated Tests & Benchmarks
```powershell
pytest backend\tests
pnpm --dir frontend run build
python backend\scripts\run_real_catalog_eval.py
```

### 4. Expose Securely for Remote Participant Testing (Cloudflare Tunnel)
See [docs/PUBLIC_TUNNEL_GUIDE.md](docs/PUBLIC_TUNNEL_GUIDE.md):
```powershell
powershell -ExecutionPolicy Bypass -File scripts\start_tunnel.ps1
# To stop:
powershell -ExecutionPolicy Bypass -File scripts\stop_tunnel.ps1
```

### 5. Local Demo Accounts (Local Mode Only — Artisan/Organizer Locked in Public Tunnel Mode)
Password for local evaluation demo accounts: `DemoPassword123!`
- **Visitor:** `visitor@athar-demo.ae`
- **Artisan (local only):** `artisan@athar-demo.ae`
- **Organizer (local only):** `organizer@athar-demo.ae`

---

## 8. Cultural Sources & Image Licensing Compliance

- **Cultural Heritage Sources ([CULTURAL_HERITAGE_SOURCES.md](CULTURAL_HERITAGE_SOURCES.md)):** 7 bilingual Emirati heritage craft stories grounded in **UNESCO Intangible Cultural Heritage** (Al Sadu 2011, Arabic Coffee 2015, Date Palm 2019, Al Talli 2022), **DCT Abu Dhabi / House of Artisans (Qasr Al Hosn)**, **Abu Dhabi Heritage Authority**, and **Experience Abu Dhabi**. General cultural context is strictly separated from individual product authenticity claims.
- **Image Credits & Copyright Compliance ([IMAGE_CREDITS.md](IMAGE_CREDITS.md)):** Zero scraped commercial product images. All local assets use **15 visually audited open-licensed Wikimedia Commons photographs** (`Public Domain`, `CC0`, `CC BY`, `CC BY-SA`) plus **3 clearly labeled AI editorial visuals**, or an explicit official-photo placeholder directing visitors to the verified seller's website.

---

## 9. Competition Submission Package

All Tatweer Hackathon submission materials are organized in [`competition_submission/`](competition_submission/):
- **10-Slide Editable Presentation:** [competition_submission/ATHAR_AI_Final_Pitch.pptx](competition_submission/ATHAR_AI_Final_Pitch.pptx) · [FINAL_PITCH.md](competition_submission/FINAL_PITCH.md)
- **Milestone 3 Submission & Overview:** [MILESTONE_3_SUBMISSION.md](competition_submission/MILESTONE_3_SUBMISSION.md) · [PROJECT_SUMMARY.md](competition_submission/PROJECT_SUMMARY.md) · [PROBLEM_STATEMENT.md](competition_submission/PROBLEM_STATEMENT.md)
- **Demo, Video & Judge Prep:** [DEMO_SCRIPT_5MIN.md](competition_submission/DEMO_SCRIPT_5MIN.md) · [VIDEO_SCRIPT.md](competition_submission/VIDEO_SCRIPT.md) · [JUDGE_QA.md](competition_submission/JUDGE_QA.md) · [DEMO_CHECKLIST.md](competition_submission/DEMO_CHECKLIST.md)
- **Participant Testing Guides (Bilingual Protocol):** [PARTICIPANT_GUIDE_VISITOR.md](competition_submission/PARTICIPANT_GUIDE_VISITOR.md) · [PARTICIPANT_GUIDE_ARTISAN.md](competition_submission/PARTICIPANT_GUIDE_ARTISAN.md) · [USER_VALIDATION.md](competition_submission/USER_VALIDATION.md) *(private participant responses are excluded from Git)*
- **Impact & Scientific Rigor:** [IMPACT_FRAMEWORK.md](competition_submission/IMPACT_FRAMEWORK.md) · [FINAL_BENCHMARK_RESULTS.md](competition_submission/FINAL_BENCHMARK_RESULTS.md) · [FINAL_MARKETPLACE_REPORT.md](FINAL_MARKETPLACE_REPORT.md)

---

## 10. Known Limitations & Scope Boundaries

1. **Live Multimodal LLM Key Not Bundled:** `GEMINI_API_KEY` is intentionally excluded from this repository. Live Gemini vision/audio inference executes only when a user supplies an authorized key in `.env`; otherwise transparent deterministic local fallback runs automatically.
2. **Consenting Participating Artisans (`0` so far):** The `71` verified real UAE listings are publicly indexed (`source_verified_public`) with external seller links and zero implied partnership. Direct onboarding of Liwa artisans is planned for the real-world pilot.
3. **Small Initial Participant Sample (`n = 3` genuine remote visitors, Dec 18, 2026):** Live cloud validation collected `3` anonymous visitor evaluations (`2` EN, `1` AR; mean `4.67 / 5.00`; collected post-deployment on Dec 18, 2026, not claiming pre-Milestone-3 completion; see [competition_submission/USER_VALIDATION.md](competition_submission/USER_VALIDATION.md)). Direct field testing with Emirati artisans remains planned for the real-world pilot.
4. **No Real Financial Transactions:** Purchase inquiries intentionally model structured post-festival intent rather than live payment processing or automated external messaging.
5. **Hypothetical Impact Projections vs. Real Outcomes:** The ATHAR Impact simulator models transparent scenario assumptions and never claims proven commercial revenue growth.
6. **Free Cloud Cold Start After 15 Minutes Idle:** The Next.js frontend on Vercel Hobby Free loads immediately from the global edge CDN, while the FastAPI backend on Render Free may spin down after 15 minutes of zero traffic (~30–50s wake-up; measured warm restart recovery: `7.57s`). The frontend automatically retries and displays a bilingual waking notice while Neon PostgreSQL preserves all records permanently.

---

## 11. Contributors

- **SALMA876345** ([@SALMA876345](https://github.com/SALMA876345)) - Repository owner
- **Hamza Alqaruoti** ([@HamzaOsama1994](https://github.com/HamzaOsama1994)) - Contributor
