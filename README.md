# ATHAR AI | أثر

**From seasonal visits to lasting opportunities.**  
*Bilingual AI-Assisted Handicraft Discovery, Multimodal Artisan Onboarding, Digital Heritage Passport & Economic Intelligence for Local Artisans in Liwa, Al Dhafra, Abu Dhabi, UAE.*

Built for the **Tatweer Hackathon — Community Track**.

---

## Key Features

- **Core Feature A — Multimodal Artisan Onboarding (`/[locale]/artisan/onboarding`):** Upload a craft photo, dictate in Arabic or type brief notes, confirm your price, inspect AI-drafted bilingual copy separated cleanly from confirmed facts, edit freely, and publish only after mandatory human confirmation. Works seamlessly with Gemini API, local Ollama, or built-in local structured fallback / manual mode.
- **Core Feature B — Explainable Bilingual Visitor Discovery (`/[locale]/discover` & `/[locale]/marketplace`):** Natural-language Arabic, English, and mixed queries with pre-ranking hard budget constraints (`0%` budget violations), `0%` product hallucination, prompt-injection defense, normalized 4-factor hybrid scoring (`50%` Semantic + `25%` Category + `15%` Budget + `10%` Fair Exposure Equity), and bilingual explanations.
- **Core Feature C — Digital Heritage Passport (`/[locale]/passport`):** Functional SVG QR codes for every artisan, local booth QR scan simulator (works without camera permissions), manual short-code entry, duplicate stamp prevention, and visit history linking back to persistent storefronts.
- **Core Feature D — Beyond the Festival (`/[locale]/favorites`, `/[locale]/inquiries`, `/[locale]/artisans/[slug]`):** Visitors save artisans/crafts during a festival and return afterward to submit tracked purchase inquiries; artisans manage availability and reply directly from their dashboard.
- **Core Feature E — Organizer Economic Intelligence Dashboard (`/[locale]/organizer/dashboard`):** Live SQLite event aggregation with conversion funnel, village exposure distribution, normalized Shannon Exposure Equity Index, explicit **Seeded Demo vs. Live Session** toggle, and honest 4-tier impact methodology.
- **Core Feature F — Artisan Opportunity Agent (`/[locale]/artisan/dashboard`):** Structured 4-tool agent that audits storefront completeness, visibility, and unanswered inquiries, prepares human-approved draft improvements, and strictly prohibits autonomous price edits (`HTTP 403`).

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

- [System Architecture & API Contract](docs/ARCHITECTURE.md)
- [AI Methodology & Scoring Math](docs/AI_METHODOLOGY.md)
- [Problem Research & Competitive Analysis](docs/RESEARCH.md)
- [Reproducible Evaluation Report](docs/EVALUATION.md)
- [Economic Impact & SDG Framework](docs/IMPACT_FRAMEWORK.md)
- [Security & Responsible AI](docs/SECURITY.md)
- [5-Minute Demo & 3-Minute Video Scripts](docs/DEMO_SCRIPT.md)
- [Competition Submission & 10-Slide Pitch Deck](docs/SUBMISSION.md)
- [Task Board](TASKS.md) & [Development Log](DEVELOPMENT_LOG.md)
