# ATHAR AI | أثر — Project Summary

**Track:** Tatweer Hackathon (Edition 2) — Community Track (*Track 2: From Visitors to Opportunity*)  
**Target Community:** Local artisans and traditional handicraft producers in Liwa Oasis, Al Dhafra, Abu Dhabi, UAE.  
**Core Thesis:** *ATHAR AI transforms seasonal cultural visits into lasting economic opportunities for local communities.*  
**Live Public Cloud URL:** https://athar-ai-one.vercel.app/en (Arabic RTL: https://athar-ai-one.vercel.app/ar) · **GitHub:** https://github.com/SALMA876345/ATHAR-AI

---

## Executive Overview

Every year, major seasonal heritage events in Al Dhafra—such as the Liwa Date Festival and Liwa International Festival—bring hundreds of thousands of domestic and international visitors into contact with Emirati handicrafts (*Al Khoos* palm-frond weaving, *Al Sadu* textiles, desert pottery, and traditional date hospitality crafts). When the festival tents close, most visitor relationships end abruptly.

**ATHAR AI | أثر** is a bilingual (Arabic RTL / English LTR), local-first AI platform connecting physical seasonal festival encounters with persistent digital storefronts, structured purchase inquiries, and community-level economic intelligence:

1. **Multimodal Artisan Onboarding (`/[locale]/artisan/onboarding`):** Enables artisans to publish bilingual listings with minimal typing via photo upload, Arabic voice dictation/audio upload, explicit price confirmation, strict separation of confirmed facts vs. AI suggestions, confidence & evidence indicators, and mandatory human confirmation.
2. **Explainable Bilingual AI Discovery (`/[locale]/discover` & `/marketplace`):** Supports Arabic, English, and mixed-language queries with pre-ranking hard AED budget constraints (`0%` violations), `0%` product hallucination, `100%` adversarial prompt-injection defense (`12/12`), and transparent score explanations.
3. **ATHAR Journey (`/[locale]/journey`):** Constrained cultural itinerary planner respecting visitor time, budget, craft interests, accessibility preferences, and village exposure fairness on an explicitly labeled demo festival layout—integrated with Digital Heritage Passport stamps.
4. **Digital Heritage Passport & ATHAR Memory (`/[locale]/passport`, `/memory`):** Printable functional SVG QR codes at festival booths connect to a post-festival Cultural Memory Agent grounded strictly in real database records that checks current craft availability and guides visitors back to saved artisans for year-round inquiries.
5. **Bounded Artisan Opportunity Agent (`/[locale]/artisan/dashboard`):** Context-selective, allowlisted tool-calling agent that audits storefront gaps and visitor demand, prepares human-approved bilingual copy drafts, and strictly prohibits autonomous price changes (`HTTP 403`).
6. **Organizer Intelligence & ATHAR Impact (`/[locale]/organizer/dashboard`, `/organizer/impact`):** Separates real recorded SQLite events (conversion funnel, Shannon equity, Gini concentration, coverage) from a transparent, zero-double-counting economic continuity scenario simulator with ±20% sensitivity analysis.

---

## Technical Integrity Snapshot

- **Stack:** Next.js 14 + TypeScript + Tailwind CSS + Recharts + FastAPI + SQLAlchemy/SQLite (PostgreSQL-ready) + pluggable `Gemini 2.5 Flash` / `Ollama` / `Whisper` / deterministic local NLP fallback (zero mandatory paid APIs).
- **Automated Verification:** `12/12` backend pytest suite, `5/5` real Chrome Playwright E2E tests (EN LTR + AR RTL + 390×844 mobile), offline Next.js production build across all 18 routes, and full backend restart persistence verified.
- **Honesty Commitment:** All seeded Liwa artisans, baseline analytics, and simulation scenarios are explicitly labeled. Real participant validation (`/[locale]/feedback`) is stored strictly separately in Neon PostgreSQL (`3` genuine remote visitor evaluations collected Dec 18, 2026; mean `4.67/5.00`; zero fabricated responses).
