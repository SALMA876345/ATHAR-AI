# ATHAR AI | أثر — Ten-Slide Final Pitch Narrative

**Central Message:** *ATHAR AI transforms seasonal cultural visits into lasting economic opportunities for local communities.*

---

### Slide 1 — Title & Vision
- **ATHAR AI | أثر** — *From seasonal visits to lasting opportunities.*
- Tatweer Hackathon (Edition 2) — Community Track | Liwa Oasis, Al Dhafra, Abu Dhabi, UAE.
- Visual: `screenshots/01-landing-en-desktop.png` & `screenshots/02-landing-ar-rtl-desktop.png`.

### Slide 2 — The Seasonal Cliff in Al Dhafra
- Hundreds of thousands visit Liwa's seasonal festivals and fall in love with local *Khoos*, *Sadu*, pottery, and date crafts—yet economic continuity drops sharply when the festival ends.
- Artisans face bilingual digital onboarding barriers; visitors lose touch with workshops; organizers lack post-festival telemetry.

### Slide 3 — One Connected Story: From Booth to Year-Round Storefront
- Show the single continuous loop ATHAR AI implements end-to-end:
  `Artisan Onboards Craft` → `Visitor Plans ATHAR Journey` → `Collects Booth QR Passport Stamp` → `Rediscovers Artisan via ATHAR Memory` → `Sends Post-Festival Inquiry` → `Artisan Replies & Uses Opportunity Agent` → `Organizer Tracks Real Events & Models Continuity`.

### Slide 4 — Signature AI Moment: Multimodal Artisan Onboarding
- Visual: `screenshots/08-artisan-onboarding-desktop.png`.
- Upload a craft photo, dictate in Arabic or load quick craft notes, confirm price.
- Pluggable `Gemini 2.5 Flash` / `Ollama` / `Whisper` + deterministic local fallback.
- Strictly separates **Confirmed Facts** from **AI Suggestions**, reports confidence & evidence, scrubs unsupported claims, never invents prices, and requires human confirmation.

### Slide 5 — ATHAR Journey & Explainable Bilingual Discovery
- Visuals: `screenshots/05-journey-planner-desktop.png` & `screenshots/04-discover-ai-desktop.png`.
- Constrained itinerary optimizer respects time, AED budget, accessibility, and village diversity on an explicitly labeled demo festival layout.
- Bilingual AI Discovery enforces hard AED budgets (`0%` violations), `0%` hallucinations, and `100%` (12/12) adversarial prompt-injection defense.

### Slide 6 — Digital Heritage Passport & ATHAR Memory
- Visuals: `screenshots/06-passport-stamps-desktop.png` & `screenshots/07-memory-agent-desktop.png`.
- Printable booth SVG QR codes turn transient foot traffic into village stamps (with duplicate prevention).
- Weeks later, **ATHAR Memory** runs a bounded, context-selective agent over real DB records, verifies live catalog availability, and guides visitors directly to post-festival inquiries.

### Slide 7 — Bounded Artisan Opportunity Agent (Safe Agentic AI)
- Visual: `screenshots/09-artisan-dashboard-agent-desktop.png`.
- Context-selective tool calling (`focus: auto | inquiries | bilingual_copy | visibility`) with strict tool allowlists, `max_steps=5`, visible execution & skipped-tool traces, human approval for copy drafts, and `HTTP 403` prohibition on autonomous pricing.

### Slide 8 — Scientific Benchmarks & Honest Fairness Investigation
- Visuals: `charts/benchmark_comparison.png` & `charts/fairness_tradeoff.png`.
- Independent 65-query held-out benchmark (strict `P@5`, both min/max budget checks): ATHAR Hybrid reaches `0.7873 nDCG@5` vs `0.6203` Fair BM25 and `0.4613` Keyword, `0%` budget violations, `100%` no-match accuracy, `100%` adversarial defense.
- Transparently reports our Phase 2→3 fairness root-cause investigation (static DB view bias vs. position-weighted adaptive reranking on Dev vs. Untouched Confirmation splits).

### Slide 9 — Organizer Economic Intelligence & ATHAR Impact Simulator
- Visuals: `screenshots/10-organizer-analytics-desktop.png` & `screenshots/11-impact-simulator-desktop.png`.
- Strictly separates **Real Recorded SQLite Analytics** (conversion funnel, Shannon Equity, Exposure Gini, live-vs-seeded toggle) from **ATHAR Impact** (transparent, zero-double-counting scenario modeling with ±20% sensitivity analysis).

### Slide 10 — Engineering Quality, Honesty & Al Dhafra Pilot Roadmap
- `12/12` backend pytest suite · `5/5` real Chrome Playwright E2E tests · full restart persistence · zero mandatory paid APIs.
- Honest boundaries: synthetic demo data labeled, real participant validation tool live at `/feedback` ready for Milestone 3 (0 fake responses), ready for a 90-day Al Dhafra community pilot with 20–30 consenting workshops.
