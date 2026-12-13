# ATHAR AI | أثر — Live Judge Demo Checklist

## Pre-Demo Prep (2 Minutes Before Pitch)
- [ ] Run `.\scripts\reset-demo.ps1` to guarantee pristine seeded Liwa demo data (`10` artisans, `32` products, `5` inquiries, `378` events; `participant_feedback` preserved).
- [ ] *(Optional — for live Gemini multimodal vision & audio during pitch)* Copy `.env.example` to `.env`, set `GEMINI_API_KEY=<your-key>` (never commit `.env`!), and verify `GET http://127.0.0.1:8000/api/v1/health` shows `"gemini_configured": true`.
- [ ] Run `.\scripts\start.ps1` and verify `http://127.0.0.1:3000/en` and `http://127.0.0.1:8000/api/v1/health` respond cleanly.

## Live Demo Flow (5 Minutes)
- [ ] **Landing & RTL:** Show `/en`, switch to `/ar` (`العربية`) to demonstrate complete RTL layout, switch back to `/en`.
- [ ] **Artisan Onboarding:** Sign in as **Demo Artisan** (`1-Click Demo Roles`) → `/en/artisan/onboarding` → click **Quick Sadu Sample** → **Draft Bilingual Listing with AI** → highlight Confirmed Facts vs. AI Suggestions & Confidence badge → check mandatory confirmation → **Confirm & Publish Listing**.
- [ ] **ATHAR Journey:** Switch to **Demo Visitor** → `/en/journey` → set `90 min`, `350 AED`, `3 stops` → **Generate Cultural Journey** → **Save Journey**.
- [ ] **Explainable AI Discovery:** `/en/discover` → run `"authentic handmade gift under AED 150"` → show strict `≤ 150 AED` constraint & 4-factor score pills.
- [ ] **Heritage Passport:** `/en/passport` → enter `LIWA-CLAY03` → show new stamp → enter `LIWA-CLAY03` again to show duplicate prevention.
- [ ] **ATHAR Memory & Inquiry:** `/en/memory` → show 5-step agent trace & digital-vs-physical disclaimer → click **Send Post-Festival Inquiry** on a follow-up card and submit.
- [ ] **Artisan Studio & Opportunity Agent:** Switch to **Demo Artisan** → `/en/artisan/dashboard` → reply to inquiry → choose Focus mode → click **Run Opportunity Agent** to show selective executed vs. skipped tools & human-approved draft apply.
- [ ] **Organizer Analytics & ATHAR Impact:** Switch to **Demo Organizer** → `/en/organizer/dashboard` → toggle *Include Seeded Demo Data* OFF to show live events + Gini metric → open `/en/organizer/impact` → switch Conservative/Moderate/Optimistic presets & highlight sensitivity chart.
- [ ] **Post-Demo Cleanup:** Run `.\scripts\stop.ps1` (and `.\scripts\reset-demo.ps1` if presenting again).
