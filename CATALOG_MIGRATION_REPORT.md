# ATHAR AI | أثر — Real-World Catalog Database Migration Report

**Migration Script:** `backend/scripts/migrate_real_catalog.py`  
**Validation Script:** `backend/scripts/validate_real_catalog.py`  
**Database:** `backend/data/athar.db`  
**Pre-Migration Backup:** `backend/data/athar.db.pre_real_catalog.bak` (verified intact)

---

## 1. Schema Upgrade Summary (Non-Destructive)

1. **`artisans` table upgraded with provenance & participation columns:**
   - `listing_type` (`source_verified_public` | `participating_artisan` | `demo`)
   - `source_url`, `region`, `verified_at`, `is_participating_seller`
2. **`products` table upgraded atomically (preserving all original IDs & foreign keys):**
   - `price_aed` migrated from `NOT NULL` to `NULLABLE` (`NULL` = `Price on request`)
   - Added `listing_type`, `source_url`, `image_source_url`, `image_license`, `image_is_representative`, `verified_at`, `verification_status`, `external_product_code`
   - Added indexes on `listing_type` and `external_product_code`
3. **New tables created:**
   - `source_provenance` (83 audit records covering all 12 real businesses and 71 real products)
   - `cultural_stories` (7 bilingual Emirati heritage craft stories strictly separated from product claims)
4. **Foreign Key Integrity Check:** `PRAGMA foreign_key_check` returned **`0` errors**.

---

## 2. Existing Data Preservation Verification

| Table / Metric | Before Migration | After Run 1 | After Run 2 (Idempotency) | Preserved? |
|---|---:|---:|---:|---|
| Existing Users (incl. Demo Visitor/Artisan/Organizer) | 13 | 13 (+12 non-login public-directory owners) | 25 total | Yes |
| Favorites | 4 | 4 | 4 | Yes |
| Heritage Passports | 2 | 2 | 2 | Yes |
| Passport Stamps | 3 | 3 | 3 | Yes |
| Purchase Inquiries | 5 | 5 | 5 | Yes |
| Genuine Participant Feedback (`participant_feedback`) | 0 | 0 | 0 | Yes (untouched) |
| Demo Workshops (`listing_type='demo'`) | 10 | 10 | 10 | Yes |
| Demo Products (`listing_type='demo'`) | 32 | 32 | 32 | Yes |

---

## 3. Idempotent Real-Catalog Import & Validation Results

- **Run 1 (`migrate_real_catalog.py`):** Inserted `12` verified businesses, `71` verified products, `7` cultural stories, `83` provenance records.
- **Run 2 (`migrate_real_catalog.py`):** Inserted **`0` duplicates** (updated existing `12` businesses, `71` products, `7` stories cleanly).
- **Automated Validation (`validate_real_catalog.py`):**
  - `passed`: **`true`**
  - `error_count`: **`0`**
  - `warning_count`: **`0`**
  - `source_verified_businesses`: **12**
  - `participating_artisans`: **0**
  - `demo_workshops`: **10**
  - `source_verified_products`: **71** (`57` published AED prices, `14` `Price on request`)
  - `verified_liwa_al_dhafra_products`: **36**
  - `demo_products`: **32**
  - `total_products`: **103**
  - `categories_with_verified_products`: **15 / 15**
  - All local image files verified present on disk (`0` missing).
