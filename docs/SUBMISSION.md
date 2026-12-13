# ATHAR AI | أثر — Tatweer Hackathon Community Track Submission & Pitch Deck

## 1. Verified Competition Alignment (`tatweerhackathon.com`)

- **Competition:** Tatweer Hackathon (Edition 2) — **Community Track (Track 2: *From Visitors to Opportunity*)**
- **Target Region:** Liwa Oasis, Al Dhafra, Abu Dhabi, UAE (Live Demo Day: Dec 26, Mezaira'a, Liwa)
- **Milestone Readiness:**
  - **Milestone 3 (Dec 15 — Working Core + Test with ≥ 2 Real People):** Working full-stack core is complete and verified; ready-to-execute bilingual artisan & visitor field test protocol is provided in [docs/VALIDATION_PLAN.md](VALIDATION_PLAN.md) (no fabricated interviews).
  - **Final Submission (Dec 19 — Complete MVP + Proof):** Full working MVP, Playwright browser E2E proofs, desktop/mobile screenshots (`docs/screenshots/`), 65-query held-out scientific evaluation, and independent audit complete.

---

## 2. Architecture Overview Diagram

```mermaid
flowchart TB
    subgraph FE["Next.js Bilingual Frontend (EN LTR & AR RTL — 127.0.0.1:3000)"]
        H["Landing + Marketplace + Artisans"]
        D["AI Discovery Assistant"]
        J["ATHAR Journey Planner"]
        P["Digital Heritage Passport + QR"]
        M["ATHAR Memory Agent"]
        O["Artisan Onboarding + Studio + Opportunity Agent"]
        ORG["Organizer Analytics + ATHAR Impact Simulator"]
    end

    subgraph BE["FastAPI REST API + Server-Side RBAC (127.0.0.1:8000/api/v1)"]
        SEC["PBKDF2 + HS256 JWT + Upload Hardening + Prompt-Injection Guard"]
        CORE["Artisans · Products · QR · Passport · Favorites · Inquiries"]
        AI["Hybrid Bilingual Discovery · Onboarding · Opportunity Agent"]
        P2["Constrained Journey Optimizer · Grounded Memory Agent · Impact Simulator"]
        ANA["Real DB Event Aggregation + Gini / Shannon Exposure Fairness"]
    end

    subgraph DATA["Local Persistence & Optional AI Providers"]
        DB["SQLite (athar.db, WAL + busy_timeout) — PostgreSQL-Ready"]
        PROV["Pluggable AI: Gemini API (Optional) / Ollama (Optional) / Local Deterministic NLP"]
    end

    FE <-->|REST JSON & Multipart| BE
    BE --> DATA
```

---

## 3. Competition Submission Description (Ready to Paste)

**Project Name:** ATHAR AI | أثر  
**Tagline:** From seasonal visits to lasting opportunities.  
**Track:** Tatweer Hackathon — Community Track (Al Dhafra)

ATHAR AI is a bilingual (Arabic RTL / English LTR), local-first AI platform built for local handicraft artisans, seasonal visitors, and cultural organizers in Liwa, Al Dhafra. It bridges the gap between temporary seasonal festival discovery and lasting year-round community relationships through six core pillars and three integrated Phase 2 innovations:
1. **Multimodal Artisan Onboarding:** Minimal-typing craft listing with photo upload, Arabic voice/audio/text input, strict separation of confirmed facts vs. AI suggestions, zero price fabrication, and mandatory human confirmation.
2. **Explainable Hybrid Discovery:** Bilingual Arabic/English/mixed search enforcing strict pre-ranking AED budgets (`0%` violations), `0%` hallucinations, `100%` prompt-injection detection (12/12 held-out cases), and `0.7873 nDCG@5` vs `0.6203` fair BM25 baseline on a 65-query held-out benchmark.
3. **ATHAR Journey (Innovation A):** Constrained itinerary optimizer creating time- and budget-bounded cultural craft trails on an explicitly labeled demo pavilion layout, synced with Digital Heritage Passport stamps.
4. **Digital Heritage Passport & ATHAR Memory (Innovation B):** Functional SVG QR codes, duplicate-stamp prevention, and a 5-step post-festival Cultural Memory Agent grounded strictly in real database records that verifies live availability and surfaces evidence-backed follow-up inquiries.
5. **Artisan Opportunity Agent:** Auditable 4-tool storefront auditor suggesting human-approved bilingual copy improvements while prohibiting autonomous price changes (`HTTP 403`).
6. **Organizer Intelligence & ATHAR Impact (Innovation C):** Real SQLite event aggregation (conversion funnel, Gini concentration, Shannon exposure equity, live-vs-seeded toggle) paired with a strictly separated, zero-double-counting Economic Continuity Simulator with Conservative/Moderate/Optimistic presets and ±20% sensitivity analysis.

---

## 4. Ten-Slide Competition Pitch Deck Outline

1. **Title:** ATHAR AI | أثر — *From Seasonal Visits to Lasting Opportunities* (Liwa, Al Dhafra).
2. **The Al Dhafra Challenge:** Seasonal festivals draw massive foot traffic, yet economic value leaves when tents close (UNWTO seasonal leakage + Al Dhafra artisan digital barriers).
3. **The End-to-End Solution:** One bilingual platform connecting *Before/During Festival* (Onboarding + ATHAR Journey + Discovery + QR Passport) to *Beyond the Festival* (ATHAR Memory + Persistent Storefronts + Inquiries + Opportunity Agent).
4. **Innovation A — ATHAR Journey:** Constrained optimization respecting time, AED budget, accessibility, and 15% village exposure fairness—directly linked to Heritage Passport.
5. **Innovation B — ATHAR Memory:** Grounded 5-step post-festival Cultural Memory Agent converting digital passport stamps into year-round custom & Eid gifting inquiries (zero fabricated memories, full user privacy controls).
6. **Inclusive Onboarding & Opportunity Agent:** Minimal-typing Arabic onboarding with mandatory human confirmation; auditable 4-tool Opportunity Agent that strictly forbids autonomous pricing.
7. **Scientific Evaluation & Recommendation Fairness:** 65-query independent held-out benchmark + 4-way ablations (`0.7873 nDCG@5` vs `0.6203` Fair BM25, `0%` budget violations, `100%` 12/12 adversarial defense, `0.1601` Gini exposure concentration vs `0.3314` keyword).
8. **Innovation C — ATHAR Impact Simulator:** Transparent, non-double-counting scenario model comparing Festival-Only vs. ATHAR Continuity with ±20% sensitivity analysis—strictly separated from real DB telemetry.
9. **Verification, Security & Independent Audit:** Real Chrome Playwright E2E tests (EN LTR + AR RTL + mobile), 10/10 backend pytest integration/security suite, server-side RBAC, restart persistence, and transparent audit of Phase 1 -> Phase 2 fixes.
10. **Community Pilot Roadmap (Al Dhafra):** Ready for Milestone 3 real-person usability tests (`docs/VALIDATION_PLAN.md`) and a 90-day Liwa pilot with 20–30 consenting workshops using printable booth QR plaques.

---

## 5. Transparent Disclosure of Known Limitations

1. **AI Provider Runtime Mode:** In this local evaluation environment, `GEMINI_API_KEY` is unset and no local Ollama model was pulled; all AI workflows executed using our deterministic local NLP/TF-IDF fallback (explicitly labeled in UI & logs). Live Gemini multimodal & Whisper transcription interfaces are implemented and activate automatically when configured in `.env`.
2. **Synthetic Data & Fictional Festival Layout:** All 10 seeded Liwa artisan profiles, 32 products, baseline analytics events, and ATHAR Journey pavilion zones/walk times are synthetic demo data clearly labeled across the UI.
3. **No Live Field Interviews Yet:** Field questionnaires and usability protocols are ready in [docs/VALIDATION_PLAN.md](VALIDATION_PLAN.md) for Milestone 3 execution with real participants; no participant interviews have been conducted or fabricated.
4. **No Online Payment Checkout:** Intentionally scoped to structured purchase inquiries in MVP; payment/delivery fulfillment belongs to Phase 3 with local community partners.
