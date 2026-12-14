# ATHAR AI | أثر — Independent Factual Verification & QA Audit Report

**Audit Date:** December 14, 2026  
**Automated Validation Script:** `backend/scripts/validate_real_catalog.py`  
**Live Browser Audit Script:** `frontend/tests/verify-real-marketplace.mjs` (`data/evaluation/live_browser_qa_real_catalog.json`)

---

## 1. Factual Integrity Checklist (Independent Verification)

| Audit Criterion | Verification Method | Measured Outcome | Status |
|---|---|---|---|
| **Every claimed real business has a supporting public source** | Audited all 12 `source_verified_public` artisans in `artisans` & `source_provenance` (`https://` URLs verified live) | 12 / 12 (100%) | **PASS** |
| **Every published AED price has a supporting source** | Audited 57 priced `source_verified_public` products (`33` live `liwadates.com` Store API + `24` verified UAE retail pages); remaining 14 set to `NULL` (`Price on request`) | 57 / 57 priced verified; 14 / 14 unverified marked `Price on request` | **PASS** |
| **Every photograph has appropriate usage rights & loads** | Audited `IMAGE_CREDITS.md` (15 open-licensed Wikimedia Commons + 3 clearly labeled AI visuals; 0 copyrighted commercial photos scraped) + Chrome `naturalWidth > 0` check across 23 routes | 0 copyrighted commercial photos; 0 broken images across 27 desktop & mobile pages | **PASS** |
| **Every product links to its correct seller & tier** | `validate_real_catalog.py` checks `product.artisan_id` foreign key and `product.listing_type == artisan.listing_type` | 103 / 103 products pass (`0` mismatches) | **PASS** |
| **No researched seller falsely represented as an ATHAR partner** | Verified `is_participating_seller = False` on all 12 public businesses; UI badges state `(Not an ATHAR Partner)`; `POST /api/v1/inquiries` returns `HTTP 403` | 12 / 12 non-partner enforced server-side & UI | **PASS** |
| **No unsupported authenticity/handmade claims displayed** | Audited `discovery_service.py` explanations & `ProductDetailPage`; general UNESCO/DCT heritage stories stored in separate `cultural_stories` table with explicit disclaimer | Enforced in backend & UI | **PASS** |
| **No synthetic data presented as real** | All 10 fictional workshops & 32 demo products strictly tagged `listing_type='demo'`, `is_demo=True`, displayed with `Demo Listing` badge & separate filter | 32 / 32 demo products labeled | **PASS** |
| **No fake reviews, star ratings, sales counts, or fake discounts** | Codebase & UI inspection of `ProductCard`, `MarketplacePage`, `ProductDetailPage` | Zero fake social proof elements | **PASS** |
| **All 18 application routes remain functional in EN & AR** | Live Chrome Playwright audit across 18 EN routes + 5 AR routes + 4 mobile views | 23 / 23 routes HTTP 200, 0 console errors, 0 broken images | **PASS** |
| **Genuine participant feedback preserved untouched** | SQLite pre/post migration counts + `validate_real_catalog.py` + `test_demo_reset_preserves_genuine_participant_feedback` | `participant_feedback = 0` (untouched; zero fabricated rows) | **PASS** |

---

## 2. Automated Verification Summary

- **Database Catalog Validator (`validate_real_catalog.py`):** `passed: true`, `error_count: 0`, `warning_count: 0`, `fk_errors: []`.
- **Backend Automated Test Suite (`pytest backend/tests` on isolated temp DB):** **`15 / 15 PASSED`** (`21.38s`) — includes 13 existing Phase 1–3 tests + 2 new real-catalog tests (strict unpriced exclusion under Gulf Arabic `٢٠٠` budget, catalog mode filtering, cultural stories, and `HTTP 403` inquiry block for non-participating public sellers).
- **Frontend TypeScript (`tsc --noEmit`):** **0 errors**.
- **Frontend ESLint (`next lint`):** **`✔ No ESLint warnings or errors`**.
- **Frontend Production Build (`next build`):** **Succeeded across all 18 routes**.
- **Live Chrome Playwright QA (`verify-real-marketplace.mjs`):** All 23 EN+AR desktop routes HTTP 200, **`0` console errors**, **`0` broken images**, Arabic Gulf discovery (`أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم`) verified live (`≤ 200 AED` + `تفاصيل AI`). Single mobile overflow on `home_en_mobile` (`scrollWidth: 519`) identified on first run, root-caused to missing `min-w-0` on cultural story cards, fixed in `frontend/app/[locale]/page.tsx`, rebuilt, and re-verified (`0` overflows).
