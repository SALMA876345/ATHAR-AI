# ATHAR AI | أثر — Phase 2 Innovations Specification

## Overview

Building on ATHAR AI's Phase 1 foundation (Multimodal Onboarding, Explainable Hybrid Discovery, Digital Heritage Passport, Persistent Inquiries, Opportunity Agent, and Organizer Analytics), Phase 2 introduces three tightly integrated, database-grounded innovations designed specifically for the **Tatweer Hackathon Community Track (*From Visitors to Opportunity*)**:

---

## Innovation A: ATHAR Journey — Constrained AI Cultural Journey Planner

**Route:** `/[locale]/journey` | **API:** `POST /api/v1/journey/plan`, `GET/POST/DELETE /api/v1/journey/saved`  
**Service:** `backend/app/services/journey/journey_service.py`

### Optimization Formulation
Given visitor preferences — available time $T_{\max}$ (minutes), craft budget cap $B_{\max}$ (AED), craft interests $I$, cultural themes $C$, preferred stops $K$, and optional accessibility/relaxed-pace flags — the planner selects an ordered sequence of real database artisans $a_1, \dots, a_m$ ($m \le K$) and signature available products $p^*(a_i)$ maximizing:

$$\max \sum_{i=1}^{m} \Big( 0.40 \cdot \text{InterestMatch}(a_i, p^*) + 0.25 \cdot \text{CulturalFit}(a_i) + 0.20 \cdot \text{BudgetEff}(p^*) + 0.15 \cdot \text{ExposureFair}(a_i) + \beta_{\text{zone}} + \beta_{\text{stamp}} - \gamma_{\text{dup}} \Big)$$

Subject to **strict hard constraints**:
1. **Catalog Grounding:** Every artisan and featured product exists in SQLite with `is_published = True` and `availability_status != "out_of_stock"`.
2. **Cumulative Budget Bound:** $\sum_{i=1}^{m} \text{price}(p^*(a_i)) \le B_{\max}$.
3. **Cumulative Time Bound:** $\sum_{i=1}^{m} (t_{\text{stop}} + t_{\text{walk}}(z_{i-1}, z_i)) \le T_{\max}$.
4. **Explicitly Fictional Demo Layout:** Uses 4 clearly labeled synthetic festival zones (`Demo Zone A–D`, `15 min` standard / `22 min` relaxed stop, `4–12 min` demo transitions) — never inventing real geographic GPS coordinates or real artisan opening hours.
5. **Passport Integration:** Flags whether each stop is already stamped or unlocks a new Digital Heritage Passport stamp, and saves itineraries to the `saved_journeys` table.

---

## Innovation B: ATHAR Memory — Grounded Post-Festival Cultural Memory Agent

**Route:** `/[locale]/memory` | **API:** `GET /api/v1/memory/me`, `POST /api/v1/memory/clear`  
**Service:** `backend/app/services/memory/memory_service.py`

### 5-Step Grounded Agentic Workflow
1. `retrieve_passport_stamps()` — reads real `PassportStamp` records.
2. `retrieve_saved_relationships()` — loads saved artisans, favorite products, inquiries, and saved journeys.
3. `analyze_explored_categories()` — infers craft category affinities from recorded interactions.
4. `verify_current_catalog_availability()` — queries live SQLite product stock/availability so visitors are never steered toward sold-out items.
5. `synthesize_followup_opportunities()` — produces bilingual follow-up cards (reconnect with a stamped artisan not yet inquired with, review an artisan reply, or explore an unvisited workshop in a matching craft category), citing the exact DB record behind each recommendation.

### Safeguards & User Agency
- **Zero Fabricated Memories:** Explicitly labels all items as *recorded digital interactions* rather than verified physical attendance.
- **Zero Automated Outreach:** Never sends unsolicited emails, SMS, or push notifications.
- **Privacy Controls:** Visitors can clear browsing signals or delete saved journeys at any time.

---

## Innovation C: ATHAR Impact — Economic Continuity Simulator

**Route:** `/[locale]/organizer/impact` | **API:** `GET /api/v1/impact/presets`, `POST /api/v1/impact/simulate`  
**Service:** `backend/app/services/impact/impact_simulator.py`

Allows cultural organizers to model **Scenario A (Festival-Only Engagement)** vs **Scenario B (Festival + ATHAR Digital Continuity)** using bounded `[0, 1]` behavioral rates, disjoint cohort math preventing double-counting, three documented presets (`Conservative`, `Moderate`, `Optimistic`), and a 6-lever ±20% **One-at-a-Time Sensitivity Analysis**. Strictly separated visually and structurally from real recorded SQLite analytics (`/organizer/dashboard`).
