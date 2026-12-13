# ATHAR AI | أثر

**From seasonal visits to lasting opportunities.**  
*Bilingual AI-Assisted Handicraft Discovery, Multimodal Artisan Onboarding, Digital Heritage Passport & Economic Intelligence for Local Artisans in Liwa, Al Dhafra, Abu Dhabi, UAE.*

Built for the **Tatweer Hackathon — Community Track**.

---

## Key Features (Phase 1 + Phase 2 Competition Innovations)

- **Core Feature A — Multimodal Artisan Onboarding (`/[locale]/artisan/onboarding`):** Minimal-typing craft listing with photo upload, Arabic voice dictation / audio upload (`/api/v1/ai/transcribe`), explicit price confirmation, strict separation of confirmed facts vs. AI suggestions, and mandatory human confirmation.
- **Core Feature B — Explainable Bilingual Visitor Discovery (`/[locale]/discover` & `/[locale]/marketplace`):** Natural Arabic, English, and mixed queries with pre-ranking hard AED budget constraints (`0%` violations), `0%` product hallucination, `100%` prompt-injection defense (12/12 held-out cases), and transparent 4-factor hybrid scoring (`50%` Semantic + `25%` Category + `15%` Budget + `10%` Fair Exposure Equity).
- **Innovation A — ATHAR Journey (`/[locale]/journey`):** Constrained cultural itinerary planner respecting visitor time, AED budget, craft/cultural interests, accessibility preferences, and village exposure fairness on an explicitly labeled demo festival layout — integrated with Heritage Passport stamps and saved journeys.
- **Core Feature C — Digital Heritage Passport (`/[locale]/passport`):** Functional SVG QR codes for every artisan, local booth QR scan simulator, manual short-code entry, and duplicate stamp prevention.
- **Innovation B — ATHAR Memory (`/[locale]/memory`):** Grounded 5-step post-festival Cultural Memory Agent reading real database stamps, saved artisans, favorite products, and journeys, verifying live catalog availability, and surfacing evidence-backed follow-up inquiries with visitor privacy/history controls.
- **Core Feature D & F — Beyond the Festival & Artisan Opportunity Agent (`/[locale]/inquiries`, `/[locale]/artisan/dashboard`):** Persistent post-festival purchase inquiries plus an auditable 4-tool Opportunity Agent that prepares human-approved bilingual copy improvements while prohibiting autonomous price changes (`HTTP 403`).
- **Core Feature E & Innovation C — Organizer Intelligence & ATHAR Impact Simulator (`/[locale]/organizer/dashboard`, `/[locale]/organizer/impact`):** Real SQLite event aggregation (conversion funnel, Shannon Equity, Gini Exposure Concentration, Artisan Coverage, live-vs-seeded toggle) strictly separated from our zero-double-counting **ATHAR Impact** scenario simulator (Conservative/Moderate/Optimistic presets + ±20% Sensitivity Analysis).

---

## Quick Start (Windows PowerShell — Zero Paid APIs Required)

### 1. Prerequisites
- Python 3.11+
- Node.js 20+ and `pnpm` (or `npm`)

### 2. One-Time Setup & Demo Seed
```powershell
.\scripts\setup.ps1
```
*(Optional: copy `.env.example` to `.env` and set `GEMINI_API_KEY` if you want live Gemini multimodal analysis; otherwise the built-in local NLP & fallback engine runs automatically.)*

### 3. Start Backend & Frontend Servers
```powershell
.\scripts\start.ps1
```
- **Frontend (English LTR):** http://127.0.0.1:3000/en
- **Frontend (Arabic RTL):** http://127.0.0.1:3000/ar
- **Backend API & Swagger Docs:** http://127.0.0.1:8000/api/v1/docs
- **Health Check:** http://127.0.0.1:8000/api/v1/health

### 4. Stop Servers
```powershell
.\scripts\stop.ps1
```

### 5. Reset Synthetic Liwa Demo Data
```powershell
.\scripts\reset-demo.ps1
```

### 6. Run All Automated Tests & AI Evaluation Benchmark
```powershell
.\scripts\test.ps1
```

---

## Seeded Demo Accounts (Fictional Evaluation Data)

Click **Sign In -> 1-Click Demo Roles** in the top navigation bar, or sign in manually with password `DemoPassword123!`:

| Role | Email | Capabilities |
|---|---|---|
| **Visitor** | `visitor@athar-demo.ae` | Discover crafts, collect Heritage Passport QR stamps, save artisans, send post-festival inquiries |
| **Artisan** | `artisan@athar-demo.ae` | Multimodal craft onboarding, storefront management, inquiry replies, Artisan Opportunity Agent |
| **Organizer** | `organizer@athar-demo.ae` | Server-protected Economic Intelligence Dashboard & live-vs-seeded event analytics |

---

## Measured AI Evaluation Snapshot (`data/evaluation/latest_results.json`)

Executed over **45 labeled synthetic queries** (English, Arabic, mixed, budget ranges, ambiguous, no-match, prompt-injection) against the 32-product Liwa demo catalog:

| System | Precision@5 | Recall@5 | nDCG@5 | Budget Violations | No-Match Accuracy | Avg Latency |
|---|---:|---:|---:|---:|---:|---:|
| Baseline A (Keyword) | 0.4308 | 0.5618 | 0.6604 | 38.62% | 0.0% | 1.59 ms |
| Baseline B (Structured Filter) | 0.7214 | 0.6936 | 0.6774 | 0.0% | 50.0% | 0.20 ms |
| **ATHAR Hybrid (Proposed)** | **0.7504** | **0.8116** | **0.9150** | **0.0%** | **100.0%** | **56.30 ms** |

---

## Documentation Index

- [Phase 1 Independent Technical Audit](PHASE_1_INDEPENDENT_AUDIT.md) · [Final Phase 2 Audit](docs/FINAL_AUDIT.md)
- [Phase 2 Innovations (Journey, Memory, Impact)](docs/INNOVATION.md)
- [Economic Continuity Simulation Formulas](docs/IMPACT_SIMULATION.md)
- [Recommendation Fairness & Gini Analysis](docs/RECOMMENDATION_FAIRNESS.md)
- [Independent Scientific Evaluation (45 Phase 1 + 65 Phase 2 Held-Out + Ablations)](docs/EVALUATION.md)
- [Competitor Analysis & Tatweer Challenge Research](docs/COMPETITOR_ANALYSIS.md) · [Validation Plan & Questionnaires](docs/VALIDATION_PLAN.md)
- [System Architecture & API Contract](docs/ARCHITECTURE.md) · [AI Methodology](docs/AI_METHODOLOGY.md) · [Security & Responsible AI](docs/SECURITY.md)
- [5-Minute Demo & 3-Minute Video Scripts](docs/DEMO_SCRIPT.md) · [Competition Submission & 10-Slide Pitch Deck](docs/SUBMISSION.md)
- [Real Desktop & Mobile Screenshots](docs/screenshots/) · [Phase 2 Task Board](PHASE_2_TASKS.md) · [Phase 2 Execution Log](PHASE_2_LOG.md)
