# ATHAR AI | أثر — Phase 2: Competition Excellence Upgrade Task Board

**Mission:** Upgrade ATHAR AI from a working Phase 1 MVP into an exceptional, research-driven, independently audited, competition-ready submission for the **Tatweer Hackathon (Edition 2) — Community Track (Track 2: *From Visitors to Opportunity*)**.

---

## Specialist Workstreams & Execution Mode
- **Agent A (Independent Technical Auditor):** Launched as dedicated read-only `research` subagent (`9fe4e884-1849-48e2-b59a-c4e7b3fa6853`) inspecting actual code, tests, benchmark fairness, and frontend routes.
- **Agents B–G (AI Research & Optimization, Senior Product/UX Design, Economic Simulation, Backend Integration, QA/Security/Playwright, Competition Strategy):** Executed sequentially and in coordinated batches by the Principal Engineering Lead with clear file ownership to prevent edit conflicts.

---

## Priority Backlog

### P0 — Independent Audit, Git Checkpoint & Critical Defect Fixes
- [x] Create `PHASE_2_TASKS.md` and `PHASE_2_LOG.md`.
- [x] Verify official Tatweer Hackathon Community Track requirements via public web sources (`tatweerhackathon.com`).
- [ ] Complete `PHASE_1_INDEPENDENT_AUDIT.md` based on Agent A's independent source inspection.
- [ ] Create clean Git checkpoint before Phase 2 feature modifications.
- [ ] Fix any critical defects identified in the Phase 1 audit before adding Phase 2 innovations.

### P1 — Three Flagship Innovations (Full-Stack + Database + Bilingual EN/AR)
- [ ] **Innovation A — ATHAR Journey (`/[locale]/journey`):** Constrained cultural itinerary optimizer respecting explicit budget, available time, artisan availability, and exposure fairness on an explicitly labeled fictional Liwa festival pavilion layout. Integrated with Digital Heritage Passport + `SavedJourney` DB persistence.
- [ ] **Innovation B — ATHAR Memory (`/[locale]/memory`):** Post-festival Cultural Memory Agent reading actual DB stamps, saved artisans, favorite products, explored categories, and saved journeys; checks current availability; generates evidence-backed bilingual cultural memory summary & follow-up actions; includes user history controls (`DELETE /api/v1/memory/history`); strictly distinguishes digital interactions from physical attendance.
- [ ] **Innovation C — ATHAR Impact (`/[locale]/organizer/impact`):** Interactive Economic Continuity Simulator comparing Scenario A (Festival-Only) vs Scenario B (ATHAR Digital Continuity), mathematically bounded `[0, 1]` rates, zero double-counting, Conservative / Moderate / Optimistic presets, interactive Sensitivity Analysis, and strict separation from real SQLite analytics.

### P2 — Recommendation Fairness & Upgraded Scientific Evaluation
- [ ] Preserve original 45-query benchmark (`data/evaluation/queries.json` & `latest_results.json`) untouched.
- [ ] Build separate **65-query held-out evaluation dataset** (`data/evaluation/heldout_queries.json`) including EN, AR, mixed, spelling typos, multi-constraint, strict budgets, ambiguous, no-match, and **12+ adversarial prompt-injection & unsupported-fact tests**.
- [ ] Implement fair hard-constrained Structured Baseline + 4-way **Ablation Study** (Without Semantic, Without Category, Without Exposure Balance, Full Hybrid) + **Gini coefficient, Catalog Coverage, Artisan Coverage, Median & p95 latency**.
- [ ] Add Organizer Exposure Fairness visualization (Gini concentration + village discovery share) to Organizer Dashboard.

### P2 — Premium Visual Design Overhaul & Low-Typing Onboarding Polish
- [ ] Elevate Landing page visual storytelling, Digital Heritage Passport (perforated booklet & wax-seal stamp visual treatment), ATHAR Journey (editorial travel itinerary cards), ATHAR Memory (keepsake cultural album), ATHAR Impact (executive intelligence dashboard), and 1-tap quick-select low-typing artisan onboarding helpers.

### P3 — Real Browser-Based Playwright E2E Suite & Screenshots
- [ ] Install `@playwright/test` using local Chrome binary.
- [ ] Implement and run genuine browser-based Playwright E2E tests covering the full Phase 2 integrated demo story in both EN LTR and AR RTL.
- [ ] Capture actual desktop (`1440x900`) and mobile (`390x844`) screenshots across all major pages into `docs/screenshots/`.

### P4 — Competition Documentation & Final Independent Verification
- [ ] Create/update all 12 deliverables: `PHASE_1_INDEPENDENT_AUDIT.md`, `PHASE_2_TASKS.md`, `PHASE_2_LOG.md`, `docs/INNOVATION.md`, `docs/IMPACT_SIMULATION.md`, `docs/RECOMMENDATION_FAIRNESS.md`, `docs/EVALUATION.md`, `docs/COMPETITOR_ANALYSIS.md`, `docs/VALIDATION_PLAN.md`, `docs/DEMO_SCRIPT.md`, `docs/SUBMISSION.md`, `docs/FINAL_AUDIT.md`.
- [ ] Re-run backend pytest, held-out benchmark, frontend lint/typecheck/build, Playwright browser E2E, and restart persistence test.
