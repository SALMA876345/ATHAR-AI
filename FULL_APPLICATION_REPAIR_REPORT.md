# ATHAR AI | أثر — Full Application Functionality Repair Report

> **Repair Status:** **COMPLETE & VERIFIED LIVE IN REAL CHROME**  
> **Live Running Servers (Kept Active):**
> - **Frontend (Production Next.js 14):** `http://127.0.0.1:3000/en` (English LTR) & `http://127.0.0.1:3000/ar` (Arabic RTL)
> - **Backend (FastAPI + SQLite):** `http://127.0.0.1:8000/api/v1/health` & `http://127.0.0.1:8000/api/v1/docs`
> - **Database Preservation:** Live `backend/data/athar.db` was **NOT reset**; `participant_feedback` remains untouched at **`0`** genuine responses (all destructive/write E2E & participant tests executed against an isolated temporary SQLite database).
> - **Specialist Execution Disclosure:** All five specialist workstreams (Frontend Routing/Navigation, Backend/API Integration, Auth/RBAC, Browser Debugging, Independent QA) were executed rigorously in sequence directly via terminal, file tools, and real Chrome Playwright automation rather than spawning external subagent instances.

---

## 1. Root Causes Diagnosed & Fixed

Inspection of the actual live running processes (`127.0.0.1:3000` & `127.0.0.1:8000`), network traces, DOM stacking, viewport breakpoints, and startup scripts uncovered **seven real runtime defects**:

### Root Cause 1 — Stale `.next` Production/Dev Collision, Cold Compilation Stalls & Orphaned Processes (`scripts/start.ps1`, `scripts/stop.ps1`)
- **Diagnosis:** `scripts/start.ps1` launched `pnpm run dev` (`next dev`) on top of an already-compiled production `.next/` directory, causing 3–10s cold route compilation stalls per link click and dev/prod chunk collisions after the homepage loaded. Additionally, `start.ps1` saved the `pnpm` wrapper PID (`28668`) rather than the child `node` process listening on port `3000` (`5588`), so `stop.ps1` left orphaned `next` processes holding port `3000`. A UTF-8 em-dash without BOM also caused a PowerShell 5.1 parse error.
- **Fix:**
  - Updated [start.ps1](scripts/start.ps1) to serve the pre-built production `next start -H 127.0.0.1 -p 3000` server by default (auto-building if `.next/BUILD_ID` is absent; optional `-Dev` cleans `.next` first), wait until both `127.0.0.1:8000/api/v1/health` and `127.0.0.1:3000/en` return HTTP 200, and use pure ASCII for Windows PowerShell 5.1 compatibility.
  - Updated [stop.ps1](scripts/stop.ps1) to stop both `.athar_pids` and any processes bound to `127.0.0.1:3000` / `127.0.0.1:8000`.

### Root Cause 2 — Primary Navigation Hidden on Standard Windows Laptops (`1024px–1279px`) & Mobile Signed-In Overflow (`frontend/components/ui/Navbar.tsx`)
- **Diagnosis:**
  - On standard Windows laptops (`1920×1080` at default 150% DPI scaling = `1263px` CSS viewport width, or `1366×768`), `<nav className="hidden ... xl:flex">` hid **all 8 primary navigation links** (`Discover`, `Journey`, `Marketplace`, `Artisans`, `Passport`, `Memory`, `Saved`, `Inquiries`) because Tailwind `xl:` begins at `1280px`! Verified live at `1200×768`: `Primary <nav> visible: false`.
  - When signed in as a Visitor, `Impact` (`/organizer/impact`, a public page) disappeared from the header.
  - When signed in on `390px` mobile screens, the account role pill caused horizontal overflow (`scrollWidth > innerWidth`) and hid the account switcher button on `< sm`.
- **Fix:** Updated [Navbar.tsx](frontend/components/ui/Navbar.tsx) to:
  - Render a clean secondary laptop navigation bar (`lg:flex xl:hidden`) showing all 8 primary links from `1024px–1279px`, while keeping single-line navigation at `1280px+`.
  - Keep `Impact` accessible for all roles and include `Feedback` in the mobile drawer.
  - Make the signed-in account switcher button compact and accessible on `390px` mobile with zero horizontal overflow (`mobileOk: true` across all 18 routes).

### Root Cause 3 — `AuthModal` Opened Behind `InquiryModal` (Z-Index Stacking Bug) & Unsynced Contact Email (`AuthModal.tsx`, `InquiryModal.tsx`)
- **Diagnosis:** Both `AuthModal` (rendered before `<main>` in `[locale]/layout.tsx`) and `InquiryModal` (rendered inside `<main>`) used `z-50`. When an unauthenticated visitor clicked **Send Inquiry** on any product/storefront and then clicked **Sign In** inside the inquiry modal, `AuthModal` opened **behind** `InquiryModal` (`elementFromPoint` confirmed `InquiryModal` intercepted clicks!). Furthermore, `InquiryModal`'s `contact` input did not sync `user.email` after signing in.
- **Fix:** Raised [AuthModal.tsx](frontend/components/ui/AuthModal.tsx) to `z-[70]` (verified `topmostId: "auth-modal-title"` in live Chrome) and added a `useEffect` in [InquiryModal.tsx](frontend/components/marketplace/InquiryModal.tsx) syncing `user.email`.

### Root Cause 4 — Backend Rate Limiter Placed Outside `CORSMiddleware` & Counting `OPTIONS` Preflights (`backend/app/main.py`, `backend/app/config.py`)
- **Diagnosis:** `@app.middleware("http")` ran outside `CORSMiddleware`, counting `OPTIONS` preflight requests and `/api/v1/health` against a `180/min` cap. Rapid multi-page browsing or dragging Impact Simulator sliders could trigger HTTP `429` responses **without CORS headers**, causing browsers to fail subsequent API requests across pages.
- **Fix:** Reordered middleware in [main.py](backend/app/main.py) so `CORSMiddleware` wraps the rate-limit middleware, exempted `OPTIONS` preflights and `/api/v1/health`, and raised the local/demo rate limit to `600/min` in [config.py](backend/app/config.py).

### Root Cause 5 — `OllamaAIProvider` False-Positive Availability & 404/400 Failures on Host (`backend/app/services/ai/providers.py`)
- **Diagnosis:** On the host machine, Ollama is running at `127.0.0.1:11434` with `qwen2.5:7b-instruct`, `qwen2.5:1.5b`, `qwen3:8b`, and `nomic-embed-text:latest` — **not** `llama3.2`. `OllamaAIProvider.is_available()` only checked `len(models) > 0`, so `/api/v1/health` falsely claimed `"ollama_local_live"` and onboarding stalled `~2000ms` sending `model: "llama3.2"` + base64 `"images"` to a non-vision Ollama server before falling back.
- **Fix:** Updated [providers.py](backend/app/services/ai/providers.py) to verify whether `settings.ollama_model` is actually installed in `/api/tags`, never attach `"images"` to non-vision Ollama models, and report `ollama_installed_models` honestly. `/api/v1/health` now truthfully reports `local_deterministic_nlp` when `llama3.2` and `GEMINI_API_KEY` are absent.

### Root Cause 6 — Role-Access & Hydration Polish Across Protected Pages (`onboarding`, `favorites`, `inquiries`, `passport`, `artisans/[slug]`, `products/[id]`)
- **Diagnosis & Fixes:**
  - [artisan/onboarding/page.tsx](frontend/app/%5Blocale%5D/artisan/onboarding/page.tsx): Guarded photo upload, audio upload, and AI draft triggers when signed in as a `visitor` with a clear localized role notice + 1-click Demo Artisan modal prompt (preserving server-side RBAC `HTTP 403`).
  - [favorites/page.tsx](frontend/app/%5Blocale%5D/favorites/page.tsx), [inquiries/page.tsx](frontend/app/%5Blocale%5D/inquiries/page.tsx), [passport/page.tsx](frontend/app/%5Blocale%5D/passport/page.tsx): Added `authLoading` checks to prevent unauthenticated gate flashes on direct URL refresh (`F5`).
  - [passport/page.tsx](frontend/app/%5Blocale%5D/passport/page.tsx): Added `min-w-0` to CSS Grid columns and short-code input to eliminate `390px` mobile horizontal overflow.
  - [artisans/[slug]/page.tsx](frontend/app/%5Blocale%5D/artisans/%5Bslug%5D/page.tsx) & [products/[id]/page.tsx](frontend/app/%5Blocale%5D/products/%5Bid%5D/page.tsx): Wrapped favorite save handlers in `try/catch` to prevent unhandled rejections on duplicate saves.
  - [artisans/page.tsx](frontend/app/%5Blocale%5D/artisans/page.tsx) & [page.tsx](frontend/app/%5Blocale%5D/page.tsx): Wrapped artisan `avatar_url` with `resolveMediaUrl()`.

---

## 2. Independent 18-Route Live Browser Verification Matrix

Verified directly in headless Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) against the **actual live running servers** (`http://127.0.0.1:3000` & `http://127.0.0.1:8000`) covering direct URL access, browser refresh (`F5`), English LTR, Arabic RTL, Desktop `1280×800`, Laptop `1200×768`, and Mobile `390×844`:

| # | Route | Actual URL | HTTP (EN/AR) | Render Status | Console Errs | API Errs | Auth Requirement | EN / AR RTL | Desktop / 1200 / Mobile | Screenshot | Final |
|---|---|---|---|---|---:|---:|---|---|---|---|---|
| 1 | Root Redirect | `/` → `/en` | `307→200` | Redirects cleanly | `0` | `0` | Public | EN | PASS / PASS / PASS | `00-laptop-1200-navbar.png` | **PASS** |
| 2 | Homepage | `/[locale]` | `200 / 200` | Hero, pillars, catalog, artisans | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `01-home-en.png`, `01b-home-ar-rtl.png`, `01c-home-mobile-390.png` | **PASS** |
| 3 | AI Discovery | `/[locale]/discover` | `200 / 200` | Search, budget guardrails, 4-factor cards | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `02-discover-en.png` | **PASS** |
| 4 | Marketplace | `/[locale]/marketplace` | `200 / 200` | 32 real DB crafts, filters, Inquiry modal | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `03-marketplace-en.png` | **PASS** |
| 5 | Product Details | `/[locale]/products/1` | `200 / 200` | Full craft info, story, save, inquiry | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `04-product-detail-en.png` | **PASS** |
| 6 | Artisans Directory | `/[locale]/artisans` | `200 / 200` | 10 Liwa workshops, search, QR codes | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `05-artisans-en.png` | **PASS** |
| 7 | Artisan Storefront | `/[locale]/artisans/umm-rashid-khoos-workshop` | `200 / 200` | Storefront, SVG QR, catalog, stamp/save | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `06-storefront-en.png` | **PASS** |
| 8 | Journey Planner | `/[locale]/journey` | `200 / 200` | Constrained itinerary optimizer + Save | `0` | `0` | Public (Save = Auth) | PASS / RTL OK | PASS / PASS / PASS | `07-journey-en.png` | **PASS** |
| 9 | Heritage Passport | `/[locale]/passport` | `200 / 200` | Passport card, code entry, QR sim, dup check | `0` | `0` | Public preview; Collect = Auth | PASS / RTL OK | PASS / PASS / PASS | `08-passport-en.png` | **PASS** |
| 10 | Memory Agent | `/[locale]/memory` | `200 / 200` | Keepsake album, 5-step trace, follow-ups | `0` | `0` | Auth required | PASS / RTL OK | PASS / PASS / PASS | `09-memory-en.png` | **PASS** |
| 11 | Saved Products | `/[locale]/favorites` | `200 / 200` | Saved artisans & crafts + remove | `0` | `0` | Auth required | PASS / RTL OK | PASS / PASS / PASS | `10-favorites-en.png` | **PASS** |
| 12 | Purchase Inquiries | `/[locale]/inquiries` | `200 / 200` | Visitor inquiry log & artisan replies | `0` | `0` | Auth required | PASS / RTL OK | PASS / PASS / PASS | `11-inquiries-en.png` | **PASS** |
| 13 | Artisan Onboarding | `/[locale]/artisan/onboarding` | `200 / 200` | Photo/audio/notes → bilingual review → publish | `0` | `0` | Artisan/Organizer for AI & Publish | PASS / RTL OK | PASS / PASS / PASS | `12-onboarding-en.png` | **PASS** |
| 14 | Artisan Studio & Agent | `/[locale]/artisan/dashboard` | `200 / 200` | Products, inquiries, QR, Opportunity Agent | `0` | `0` | Artisan/Organizer role | PASS / RTL OK | PASS / PASS / PASS | `13-artisan-studio-en.png` | **PASS** |
| 15 | Artisan Products Redirect | `/[locale]/artisan/products` | `200 / 200` | Clean server redirect → `/artisan/dashboard` | `0` | `0` | Redirects to Studio | PASS / RTL OK | PASS / PASS / PASS | *(redirects to #14)* | **PASS** |
| 16 | Organizer Dashboard | `/[locale]/organizer/dashboard` | `200 / 200` | Real DB KPIs, funnel, exposure Gini chart | `0` | `0` | Organizer role (Server RBAC) | PASS / RTL OK | PASS / PASS / PASS | `14-organizer-dashboard-en.png` | **PASS** |
| 17 | Impact Simulator | `/[locale]/organizer/impact` | `200 / 200` | Presets, sliders, charts, sensitivity (Hypothetical) | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `15-impact-simulator-en.png` | **PASS** |
| 18 | Participant Feedback | `/[locale]/feedback` | `200 / 200` | Zero-PII bilingual form + live counter (`0`) | `0` | `0` | Public | PASS / RTL OK | PASS / PASS / PASS | `16-feedback-en.png` | **PASS** |

All 19 repair QA screenshots are saved under `docs/screenshots/repair_qa/`.

---

## 3. Complete Interactive User Journeys & Automated Test Results

All write/mutation journeys were verified in real Chrome against an **isolated temporary SQLite database** (never touching live `backend/data/athar.db` or inserting fake rows into genuine `participant_feedback`):

- **Visitor Journey:** Sign in (`visitor@athar-demo.ae`) → Click Discover → Run AED 150 query → Click Marketplace → Open Product Details → Save → Click Journey → Generate & Save Journey → Click Passport → Collect `LIWA-CLAY03` → Click Memory → Submit Post-Festival Inquiry → **PASS**.
- **Artisan Journey:** Switch to Artisan (`artisan@athar-demo.ae`) → Click List Craft → Quick Sadu Sample → Draft Bilingual Listing → Confirm checkbox → Publish → Go to Studio → Run Opportunity Agent → Verify Incoming Inquiries → View Public Storefront → **PASS**.
- **Organizer Journey:** Switch to Organizer (`organizer@athar-demo.ae`) → View Analytics & Exposure Distribution → Open Impact Simulator → Switch Optimistic preset & adjust visitor slider → **PASS**.
- **Participant Journey (Isolated Temp DB Only):** Open `/en/feedback` → Complete form → Submit → Reload page → Confirmed `Genuine participant responses recorded: 1` persisted cleanly → **PASS** *(live DB remains strictly at `0`)*.
- **Laptop `1200×768` Nav Check:** All 8 primary links visible (`visible: true, linkCount: 8`) → **PASS**.
- **Modal Z-Index Check:** Unauthenticated `InquiryModal` → Sign In → `AuthModal` confirmed topmost (`topmostId: "auth-modal-title"`) → **PASS**.

### Full Automated Verification Suite
| Check | Command | Measured Result |
|---|---|---|
| **Backend Pytest (Isolated Temp DB)** | `pytest backend/tests/test_athar_api.py -v` | **`13 / 13 PASSED`** (`5.99s`) |
| **Frontend TypeScript** | `pnpm --dir frontend run typecheck` | **`0 errors`** |
| **Frontend ESLint** | `pnpm --dir frontend run lint` | **`✔ No ESLint warnings or errors`** |
| **Frontend Production Build** | `pnpm --dir frontend run build` | **`✓ Compiled successfully` (all 18 routes)** |
| **Playwright Chrome E2E (Isolated Temp DB)** | `pnpm --dir frontend exec playwright test` | **`6 / 6 PASSED`** (`14.0s`) |
| **Live Host Servers Running** | `127.0.0.1:8000` (FastAPI) & `127.0.0.1:3000` (Next.js prod) | **BOTH ACTIVE & VERIFIED (`18/18 PASS`)** |
