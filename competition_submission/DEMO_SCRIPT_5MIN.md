# ATHAR AI | أثر — Five-Minute Live Judge Demonstration Script

> **Central Storyline:** *Artisan onboarding → bilingual storefront → personalized discovery → cultural journey → passport stamp → saved relationship → post-festival inquiry → artisan response → organizer analytics (+ Impact Simulator strictly as hypothetical scenario analysis).*
>
> **Live Public Cloud URL (No Laptop Needed):** https://athar-ai-one.vercel.app/en (Arabic RTL: https://athar-ai-one.vercel.app/ar) — hosted at AED 0 on Vercel Hobby Free + Render Free + Neon Free PostgreSQL (`ATHAR_PUBLIC_TESTING_MODE=true` locks privileged demo Artisan/Organizer roles publicly).
>
> **Full 3-Role Local Judge Mode (2 min prior):** For live Artisan Onboarding, Opportunity Agent, and Organizer Analytics demonstrations with all 3 demo roles unlocked, run `.\scripts\reset-demo.ps1` and `.\scripts\start.ps1`, then open `http://127.0.0.1:3000/en`. Note transparently whether `gemini_configured` is `true` (live Gemini 2.5 Flash) or `false` (deterministic local fallback).

---

## Minute 0:00 – 0:30 | Hook, Problem & Bilingual Identity
- **Screen:** `http://127.0.0.1:3000/en` → click **العربية** → `/ar` → switch back to `/en`.
- **Say:**
  > "Every winter, thousands of visitors travel to Liwa in Al Dhafra and fall in love with Emirati *Khoos* palm weaving, *Al Sadu* textiles, and desert pottery. But when the festival ends, those relationships vanish. **ATHAR AI — أثر** turns a single seasonal visit into a lasting digital bridge between visitors and local artisans—fully bilingual in English LTR and native Arabic RTL."

## Minute 0:30 – 1:25 | Step 1 & 2: Multimodal Artisan Onboarding → Bilingual Storefront
- **Click:** Header **Sign In** → 1-Click **Demo Artisan** (`Al-Nakhla Khoos Collective`) → **Onboarding** (`/en/artisan/onboarding`).
- **Action:**
  1. Upload a craft photo (or click **Quick Sadu Sample**).
  2. Enter brief Arabic notes + confirm price `145 AED` (note: do **not** invent prices; show the active mode badge: *Gemini Live* or *Deterministic Local Fallback*).
  3. Click **Draft Bilingual Listing with AI**.
  4. Point directly at the two separated panels: **Confirmed Artisan Facts** vs. **AI Suggestions & Confidence**, plus missing-information flags.
  5. Tick **Human Confirmation** and click **Confirm & Publish Listing**.
  6. Open the newly published item in **Marketplace** (`/en/marketplace`) to show the live bilingual storefront card immediately persisted in SQLite.
- **Say:**
  > "Artisans with limited digital experience upload a photo, speak or type brief Arabic notes, and confirm their own price. ATHAR separates confirmed facts from AI suggestions, scrubs unverified claims, never fabricates prices, and requires human confirmation before publishing a bilingual storefront."

## Minute 1:25 – 2:10 | Step 3: Explainable Bilingual AI Discovery
- **Click:** Header **Switch Role** → **Demo Visitor** → **AI Discover** (`/en/discover`).
- **Action:**
  1. Enter: `"I want an authentic handmade gift under AED 150 that represents Emirati culture."`
  2. Click **Find Matches**.
  3. Highlight: every returned product is `≤ 150 AED` (`0.0%` budget violation), every item is a real database record (`0.0%` hallucination), and each card displays its 4-component explainable score breakdown (*Semantic, Category, Budget, Fairness Tie-Breaker*).
- **Say:**
  > "Hard budget and availability constraints run *before* ranking—guaranteeing zero budget violations and zero invented products. Every recommendation explains exactly why it matched."

## Minute 2:10 – 2:45 | Step 4: ATHAR Journey — Constrained Cultural Itinerary
- **Click:** **Journey** (`/en/journey`).
- **Action:**
  1. Set **Time:** `90 min`, **Budget:** `350 AED`, **Stops:** `3`, select **Palm-Frond Weaving** + **Pottery**.
  2. Click **Generate Cultural Journey** → point out fictional festival booth zones (explicitly labeled synthetic), estimated timing, budget breakdown, and cultural highlights.
  3. Click **Save Journey** to link it with the visitor's Heritage Passport.

## Minute 2:45 – 3:35 | Step 5, 6 & 7: Passport Stamp → Saved Relationship → Post-Festival Inquiry
- **Click:** **Passport** (`/en/passport`).
- **Action:**
  1. Enter booth QR code `LIWA-CLAY03` → click **Record Stamp** (shows new stamp + village progress).
  2. Re-enter `LIWA-CLAY03` → show **duplicate stamp prevention** toast.
  3. Click **Save Artisan** (or show already-saved artisans) to lock in the persistent relationship.
  4. Navigate to **Memory** (`/en/memory`) — *"Fast-forward three weeks after the festival closes."*
  5. Highlight the **Bounded Memory Agent Trace** (only allowlisted tools executed, real catalog availability checked, explicit *Digital interaction ≠ verified physical attendance* label).
  6. Click **Send Post-Festival Inquiry** on a follow-up recommendation (`qty: 2`) and submit.
- **Say:**
  > "This is our core differentiator—*Beyond the Festival*. Weeks later, ATHAR Memory checks live catalog availability across the visitor's saved artisans and guides a direct post-festival purchase inquiry without intrusive automated messaging."

## Minute 3:35 – 4:15 | Step 8: Artisan Response & Context-Selective Opportunity Agent
- **Click:** Switch to **Demo Artisan** → **Studio** (`/en/artisan/dashboard`).
- **Action:**
  1. Show the newly arrived visitor inquiry in **Customer Inquiries**, write a short bilingual reply, and update status to **Responded**.
  2. Select a focused mode (e.g., *Visibility & Bilingual Completeness*) and click **Run Opportunity Agent**.
  3. Point to the **Agent Activity Panel**: shows *selected tools*, *intentionally skipped tools*, evidence citations, and a human-approval **Apply Draft** button—noting that autonomous price edits are strictly blocked (`HTTP 403`).

## Minute 4:15 – 5:00 | Step 9: Organizer Live Telemetry + Hypothetical Impact Simulator
- **Click:** Switch to **Demo Organizer** → **Organizer** (`/en/organizer/dashboard`).
- **Action:**
  1. Toggle **Include Seeded Demo Data** **OFF** to show **real recorded events from this exact 5-minute demo** (views, QR stamps, favorites, inquiries, artisan exposure Gini).
  2. Open **ATHAR Impact** (`/en/organizer/impact`).
  3. Explicitly state: *"Everything on this screen is a **hypothetical scenario projection**, strictly separated from real analytics above."*
  4. Toggle **Conservative → Moderate → Optimistic** presets and point to the **Scenario A (Festival-Only) vs. Scenario B (ATHAR Continuity)** chart and **±20% Sensitivity Analysis**.
- **Closing Line:**
  > "Real recorded telemetry when measuring today; transparent, zero-double-counting scenario modeling when planning tomorrow. **ATHAR AI | أثر** — *One visit. A lasting impact.*"

---

## Live Contingency Fallbacks
- **No Camera / Poor Lighting for QR:** Use manual code entry (`LIWA-CLAY03`, `LIWA-KHOOS01`, `LIWA-SADU02`) directly in `/en/passport`.
- **No Internet / No `GEMINI_API_KEY`:** Application runs 100% locally on `127.0.0.1` using deterministic bilingual NLP/TF-IDF fallback, transparently labeled in the UI.
- **Reset Between Judge Tables:** Run `.\scripts\reset-demo.ps1` (~3 seconds); preserves any real rows in `participant_feedback`.
