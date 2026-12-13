# ATHAR AI | أثر — Economic Impact Framework & Continuity Modeling

## 1. Strict Separation: Measured Events vs. Hypothetical Projections

| Layer | Where in ATHAR AI | Measurement Status | What It Measures |
|---|---|---|---|
| **Tier 1: Engagement Indicators** | Organizer Analytics (`/organizer/dashboard`) | **Measured Live in SQLite** | Registered artisans, published crafts, unique visitors, views, QR scans, Heritage Passport stamps, saved artisans, repeat visits, Shannon Equity, Exposure Gini, Artisan Coverage. |
| **Tier 2: Purchase Intent** | Organizer Analytics (`/organizer/dashboard`) | **Measured Live in SQLite** | Structured purchase inquiries (`during_festival` vs `post_festival_storefront`), requested quantities, artisan response rate. |
| **Tier 3: Scenario Modeling** | ATHAR Impact Simulator (`/organizer/impact`) | **Hypothetical Projection Only** | Scenario A (Festival-Only) vs Scenario B (ATHAR Digital Continuity) using bounded `[0, 1]` rates, disjoint non-double-counting cohorts (`Remaining = Discoveries - OnSiteInquiries`), Conservative/Moderate/Optimistic presets, and ±20% Sensitivity Analysis. |
| **Tier 4: Proven Transactions & Livelihood Gain** | Future Al Dhafra Community Pilot (Phase 4) | **Not Yet Proven** | Real off-season order closures and year-over-year artisan income retention validated in a consenting community pilot. |

## 2. Non-Double-Counting Mathematical Check
In `backend/app/services/impact/impact_simulator.py`:
- Every rate is Pydantic-validated in $[0, 1]$.
- On-site festival inquiries $Q_A$ are subtracted from total festival discoveries $D$ before applying the digital save rate ($D_{\text{rem}} = \max(0, D - Q_A)$), guaranteeing that no visitor is counted twice across on-site and post-festival funnels.
- All outputs carry explicit bilingual disclaimers stating projections are **not actual financial transactions**.

## 3. UN SDG Alignment
- **SDG 8 (8.3, 8.9):** Micro-enterprise continuity & sustainable cultural tourism.
- **SDG 10 (10.2):** Inclusive bilingual digital participation for rural artisans.
- **SDG 11 (11.4):** Safeguarding Emirati intangible cultural heritage (*Al Khoos*, *Al Sadu*, desert pottery).
- **SDG 12:** Locally sourced handmade goods and reusable palm-frond date packaging.
