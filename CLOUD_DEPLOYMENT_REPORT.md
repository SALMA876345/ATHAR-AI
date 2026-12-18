# ATHAR AI | أثر — Cloud Deployment Report

**Deployment Date:** December 18, 2026  
**Status:** **LIVE & VERIFIED IN PRODUCTION (Independent of Local Laptop)**  
**Total Cost:** **AED 0 / month** (Zero credit cards, zero debit cards, zero payment methods on file)  
**GitHub Repository:** https://github.com/SALMA876345/ATHAR-AI

---

## 1. Live Production URLs

| Endpoint | Verified Live Public HTTPS URL |
|---|---|
| **Permanent Public App (Root)** | https://athar-ai-one.vercel.app |
| **English Website (LTR)** | https://athar-ai-one.vercel.app/en |
| **Arabic Website (RTL)** | https://athar-ai-one.vercel.app/ar |
| **Source-Verified UAE Marketplace** | https://athar-ai-one.vercel.app/en/marketplace |
| **Bilingual AI Discovery** | https://athar-ai-one.vercel.app/en/discover |
| **Participant Feedback (EN / AR)** | https://athar-ai-one.vercel.app/en/feedback · https://athar-ai-one.vercel.app/ar/feedback |
| **Same-Origin Backend Health** | https://athar-ai-one.vercel.app/api/v1/health |
| **Direct Render Backend Origin** | https://athar-ai-backend.onrender.com/api/v1/health |

---

## 2. Production Architecture

```text
Visitor / Judge Browser (HTTPS)
   │
   ▼
Vercel Hobby Free (Global Edge CDN + Next.js 14 Production SSR)
   ├── Static pages, EN/AR UI, craft images (/images/**) -> Served immediately (<300ms, never sleeps)
   └── Same-Origin Rewrites (/api/v1/* & /uploads/*) via BACKEND_INTERNAL_URL
         │
         ▼
Render Free Web Service (srv-dcihgq29lscs73dpdttg · Frankfurt · Python 3.11 · 512 MB RAM)
   ├── FastAPI + Uvicorn (1 worker, --proxy-headers, ATHAR_PUBLIC_TESTING_MODE=true)
   ├── Local deterministic bilingual NLP + TF-IDF discovery + fairness reranker (~215.2 MB RSS)
   └── Optional Cloudinary Free upload support (graceful fallback to /uploads)
         │
         ▼ (TLS + psycopg3 connection pool)
Neon Free PostgreSQL (Project: frosty-dawn-83702030 · Org: org-proud-tree-34918730 · Branch: production)
   └── 17 tables · 103 products (71 source-verified UAE + 32 demo) · 22 artisans (12 UAE + 10 demo) · 7 cultural stories
```

---

## 3. Database Migration Verification (`SQLite -> Neon PostgreSQL`)

Migrated idempotently from `backups/pre-cloud-migration/athar.db` (`708,608` bytes, SHA-256 `5165a88bfcfb163cd17740c66d35fbb53e07c4439c75d5bddc0f27cee97ab515`) via `backend/scripts/migrate_sqlite_to_postgres.py`:

| Table | SQLite Rows | Neon PostgreSQL Rows | Parity |
|---|---:|---:|---|
| `users` | 25 | 25 | 100% |
| `artisans` | 22 (`12` UAE + `10` demo) | 22 (`12` UAE + `10` demo) | 100% |
| `qr_codes` | 22 | 22 | 100% |
| `products` | 103 (`71` verified + `32` demo) | 103 (`71` verified + `32` demo) | 100% |
| `cultural_stories` | 7 | 7 | 100% |
| `source_provenance` | 83 | 83 | 100% |
| `analytics_events` | 440 | 440 | 100% |
| `ai_generation_records` | 31 | 31 | 100% |
| `audit_logs` | 15 | 15 | 100% |
| `favorites` | 4 | 4 | 100% |
| `heritage_passports` | 2 | 2 | 100% |
| `passport_stamps` | 3 | 3 | 100% |
| `inquiries` | 5 | 5 | 100% |
| `participant_feedback` | 0 | 0 | 100% (preserved untouched) |

All PostgreSQL `SERIAL` sequences were synchronized past `MAX(id)` and verified via live visitor registration and feedback submission over HTTPS.

---

## 4. Cold-Start & Restart Behavior

- **Vercel Frontend:** Never sleeps; homepage, Arabic RTL, navigation, and static craft imagery load immediately.
- **Render Free Backend:** Sleeps after 15 minutes of inactivity (~30–50s cold start). Frontend `apiFetch` automatically retries `502`/`503`/`504` responses while displaying a bilingual `BackendWakeBanner` (no artificial keep-alive traffic).
- **Measured Live Restart Recovery:** `7.57 seconds` (`render restart srv-dcihgq29lscs73dpdttg`) with **100% database write persistence** verified across the restart.
