# ATHAR AI | أثر — Live Cloud Production Test Results

**Target Public URL:** https://athar-ai-one.vercel.app/en (root `/` redirects cleanly to `/en`)  
**Final Exhaustive Verification Timestamp:** `2026-12-18T11:46:14Z`  
**Raw Machine-Readable Reports:**
- `data/evaluation/final_cloud_18route_verification.json` (all 18 routes EN + AR, 71 verified products, images, auth, passport, AI discovery, feedback)
- `data/evaluation/cloud_production_verification.json` (desktop + mobile + screenshots under `docs/screenshots/cloud_production/`)

---

## 1. Laptop Independence & Free-Plan Verification

Verified directly before and during live cloud testing:
- **Localhost ports on developer laptop:** `127.0.0.1:3000` (`open=False`), `127.0.0.1:8000` (`open=False`), `cloudflared` (`running=False`) -> **100% independent of laptop**.
- **Cloud Plans Verified via Official CLIs:**
  - **Vercel:** `salma876345` · project `athar-ai` (`https://athar-ai-one.vercel.app`) — **Hobby Free** (no payment method).
  - **Render:** `srv-dcihgq29lscs73dpdttg` (`athar-ai-backend`, `https://athar-ai-backend.onrender.com`) — **`plan=free`**, **`region=frankfurt`**, `suspended=not_suspended` (no payment method).
  - **Neon:** `frosty-dawn-83702030` (`ATHAR AI`, `org-proud-tree-34918730`) — **Free Tier**, `aws-eu-central-1` (Frankfurt), PostgreSQL 18 (no payment method).
- **All 17 Neon PostgreSQL Tables Verified:** `users` (25), `artisans` (22: `12` verified UAE + `10` demo), `qr_codes` (22), `products` (103: `71` verified UAE + `32` demo), `cultural_stories` (7), `source_provenance` (83), `analytics_events` (442), `ai_generation_records` (33), `audit_logs` (18), `favorites` (4), `heritage_passports` (2), `passport_stamps` (3), `inquiries` (5), `participant_feedback` (0), `product_media` (0), `saved_journeys` (0), `visitor_preferences` (0).

---

## 2. Automated Backend & Frontend Regression Tests

| Suite | Result | Details |
|---|---|---|
| `pytest backend/tests -q` | **16 / 16 PASSED** (`7.08s`) | RBAC, public testing lockdown, discovery, budget constraints, passport duplicate prevention, inquiries, opportunity agent, feedback |
| `pnpm --dir frontend run build` | **PASSED (0 errors)** | All 18 App Router routes compiled cleanly with same-origin `/api/v1` config |

---

## 3. Real Chrome 18-Route (EN + AR) & Full Workflow Cloud E2E Results

Executed in headless Chrome against `https://athar-ai-one.vercel.app` via `frontend/tests/verify-all-18-routes-cloud.mjs`:

| Verification Check | Measured Result | Status |
|---|---|---|
| **Root `/` Redirect** | Edge HTTP 307 `Location: /en` -> `https://athar-ai-one.vercel.app/en` (`HTTP 200`) | **PASS** |
| **All 17 Dynamic Routes × 2 Locales (EN LTR + AR RTL)** | **34 / 34 PASS** (`HTTP 200`, correct `dir="ltr"` / `dir="rtl"`, `0` broken images, `0` desktop overflow) | **PASS** |
| **Source-Verified UAE Catalog** | **71 / 71** verified products across **12 / 12** verified UAE businesses | **PASS** |
| **Verified Product Image Audit** | **12 / 12** distinct static product image assets returned `HTTP 200` (`image/png`, non-zero bytes); intentional `placeholder://official-seller-photo` renders copyright-safe seller-photo card (`0` broken `<img>` in Chrome) | **PASS** |
| **English AI Discovery + Strict Budget (`≤ 150 AED`)** | `6` matches returned, `max_budget_aed=150` parsed, **`0` budget violations** | **PASS** |
| **Arabic Gulf AI Discovery + Strict Budget (`≤ 200 AED`)** | `6` matches returned, `max_budget_aed=200` parsed, **`0` budget violations** | **PASS** |
| **Visitor Registration + Login Roundtrip (Neon)** | `POST /api/v1/auth/register` (`HTTP 201`) -> `POST /api/v1/auth/login` (`HTTP 200`) | **PASS** |
| **Heritage Passport Collect & Duplicate Prevention** | `POST /api/v1/passport/collect` (`LIWA-CLAY03`): 1st `already_collected=False` (`HTTP 200`), 2nd `already_collected=True` (`HTTP 200`) | **PASS** |
| **Mobile Responsiveness (`390×844` across 6 EN/AR routes)** | **6 / 6 PASS** (`scrollWidth=390`, `0` horizontal overflow, `0` broken images) | **PASS** |
| **Runtime Hygiene (Across Entire Run)** | **`0`** localhost/127.0.0.1 requests · **`0`** HTTP 5xx API errors · **`0`** page errors · **`0`** console errors | **PASS** |

---

## 4. Database Persistence & Render Backend Restart Recovery

1. Submitted tagged verification probe via `https://athar-ai-one.vercel.app/en/feedback` -> `/api/v1/feedback/summary` incremented `0 -> 1`.
2. Triggered live Render backend restart (`render restart srv-dcihgq29lscs73dpdttg --confirm`).
3. **Measured Recovery Time to `HTTP 200` `/api/v1/health`:** **`7.57 seconds`** (`database: connected`).
4. Confirmed `feedback_persisted_across_restart = True` (`genuine_responses_count = 1`, `verified_products = 71`).
5. Cleanly deleted ONLY synthetic QA probe feedback (`QA-CLOUD-VERIFY`, `QA-FINAL-VERIFY`) and synthetic QA visitor accounts (`qa-*@athar-verify.test`) from Neon PostgreSQL -> verified final state: **`participant_feedback = 0`**, **`users = 25`**, **`verified_products = 71`**.
