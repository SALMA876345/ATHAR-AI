# ATHAR AI | أثر — Cloud Production Security Audit

**Audited Environment:** https://athar-ai-one.vercel.app + https://athar-ai-backend.onrender.com + Neon (`frosty-dawn-83702030`)  
**Audit Date:** December 18, 2026

---

## 1. Verified Live Security Controls

| Security Control | Verified Live Production Behavior | Status |
|---|---|---|
| **Public Testing Mode Active** | `/api/v1/health` reports `"public_testing_mode": true` | **PASS** |
| **TLS / HTTPS + Security Headers** | Valid HTTPS certificate on Vercel & Render + `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy` | **PASS** |
| **API Docs Disabled Publicly** | `/api/v1/docs` -> `HTTP 404`; `/api/v1/openapi.json` -> `HTTP 404` | **PASS** |
| **Demo Organizer Login Blocked** | `POST /api/v1/auth/login` (`organizer@athar-demo.ae`) -> `HTTP 403` | **PASS** |
| **Demo Artisan Login Blocked** | `POST /api/v1/auth/login` (`artisan@athar-demo.ae`) -> `HTTP 403` | **PASS** |
| **Artisan Self-Registration Blocked** | `POST /api/v1/auth/register` (`role="artisan"`) -> `HTTP 403` | **PASS** |
| **Demo Accounts Endpoint Hardened** | `GET /api/v1/auth/demo-accounts` exposes `["visitor"]` only | **PASS** |
| **Organizer Analytics Protected** | `GET /api/v1/analytics/organizer` unauthenticated -> `HTTP 401/403` | **PASS** |
| **Private Participant Comments Redacted** | `GET /api/v1/feedback/summary` returns `responses: []` (aggregate counts only) | **PASS** |
| **Database Files Not Downloadable** | Production DB resides in TLS-encrypted Neon PostgreSQL; `https://athar-ai-backend.onrender.com/athar.db` returns `HTTP 404`; Vercel serves HTML fallback (no `.db` file exists in either deployment) | **PASS** |
| **Cryptographic Session Secret** | Fresh 256-bit random `SECRET_KEY` generated at provisioning time on Render (not committed to Git) | **PASS** |
| **CORS Origin Scoped** | `CORS_ORIGINS` & `FRONTEND_URL` locked strictly to `https://athar-ai-one.vercel.app` | **PASS** |
| **Git Repository & History Secret Scan** | `0` API keys, `0` DB files, `0` `.env` files, `0` private participant CSVs across all commits | **PASS** |

---

## 2. Known Security Scope Boundaries

- **Account Security (Owner Action):** Vercel CLI recommends enabling 2FA on your Vercel account (`https://vercel.com/account/settings/authentication?setup=authenticator`).
- **Rate Limiting:** FastAPI uses in-memory per-IP rate limiting (`300 req/min` in production); multi-instance scaling in future phases should move rate-limit counters to Redis.
- **Hackathon MVP Scope:** Not formally penetration-tested or PCI-certified; handles zero payment or sensitive personal information.
