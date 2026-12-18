# ATHAR AI | أثر — Live Cloud Production Test Results

**Target Public URL:** https://athar-ai-one.vercel.app  
**Test Execution Timestamp:** `2026-12-18T11:35:50Z`  
**Raw Machine-Readable Report:** `data/evaluation/cloud_production_verification.json`  
**Live Cloud Screenshots:** `docs/screenshots/cloud_production/`

---

## 1. Automated Backend & Build Regression Tests

| Suite | Result | Details |
|---|---|---|
| `pytest backend/tests -q` | **16 / 16 PASSED** | Includes `test_public_testing_security.py`, RBAC, discovery, passport, inquiries, opportunity agent, feedback |
| `pnpm --dir frontend run build` | **PASSED (0 errors)** | All 18 App Router routes compiled cleanly with same-origin API config |

---

## 2. Real Chrome Browser E2E Verification Against `https://athar-ai-one.vercel.app`

Executed via `frontend/tests/verify-cloud-production.mjs` (headless Chrome):

| Check | Measured Result | Status |
|---|---|---|
| Public HTTPS + HSTS (`Strict-Transport-Security`) | Active on `https://athar-ai-one.vercel.app` | **PASS** |
| Localhost / `127.0.0.1` Browser Requests | **0** | **PASS** |
| HTTP 5xx API Failures | **0** | **PASS** |
| Browser Console Errors | **0** | **PASS** |
| English Homepage (`/en`) | Loaded (`ATHAR AI`, `71` verified listings, `0` broken images) | **PASS** |
| Arabic RTL Homepage (`/ar`) | `dir="rtl"` active | **PASS** |
| Marketplace (`/en/marketplace`) | Shows `Source-Verified UAE Catalog (71)`, `0` broken images | **PASS** |
| English AI Discovery (`/en/discover`, `under AED 150`) | Parsed `150 AED` cap, `Explain AI` present | **PASS** |
| Arabic Gulf AI Discovery (`/ar/discover`, `بميزانية ٢٠٠ درهم`) | Parsed `200 AED` cap, `تفاصيل AI` present | **PASS** |
| Cultural Journey & Artisans Directory | `/en/journey` & `/en/artisans` (`Liwa Dates`) loaded cleanly | **PASS** |
| AuthModal Public Lockdown | Demo Artisan & Demo Organizer hidden (`artisanHidden=true`, `organizerHidden=true`) | **PASS** |
| Real Visitor Registration (`POST /api/v1/auth/register`) | HTTP 200/201 + JWT returned in Neon PostgreSQL | **PASS** |
| Heritage Passport (`/en/passport`) | Authenticated passport loaded over HTTPS | **PASS** |
| Mobile Responsiveness (`390×844` across 5 EN/AR routes) | **0** horizontal overflows (`scrollWidth=390`), **0** broken images | **PASS** |

---

## 3. Database Persistence & Render Server Restart Verification

1. Submitted tagged probe `QA-CLOUD-VERIFY` through `https://athar-ai-one.vercel.app/en/feedback` -> `/api/v1/feedback/summary` incremented `0 -> 1`.
2. Triggered a **live Render backend restart** (`render restart srv-dcihgq29lscs73dpdttg --confirm`).
3. Measured recovery time to `/api/v1/health` (`HTTP 200`, `database: connected`): **`7.57 seconds`**.
4. Re-queried `/api/v1/feedback/summary` after restart: **`genuine_responses_count = 1` (`feedback_persisted_across_restart = True`)**, `verified_products = 71`.
5. Immediately deleted ONLY the synthetic probe feedback (`QA-CLOUD-VERIFY`) and synthetic test user (`qa-cloud-%@athar-verify.test`) from Neon PostgreSQL (`final_participant_feedback = 0`, `final_users = 25`, `verified_products = 71`).
