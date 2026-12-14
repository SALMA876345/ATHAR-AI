# ATHAR AI | أثر — Real-World UAE Cultural Marketplace Research Report

**Verification Date:** December 14, 2026  
**Geographic Priority:** Liwa Oasis, Mezaira'a, Al Dhafra, and Abu Dhabi, UAE (supplemented by verified UAE-wide heritage houses where needed to cover all 15 craft categories)

---

## 1. Research Methodology & Integrity Rules

To transition ATHAR AI from a purely synthetic hackathon demonstration into a realistic, source-backed Emirati cultural commerce platform without violating intellectual property or fabricating partnerships:

1. **Primary Source Verification:** Public UAE businesses, social enterprises, and Abu Dhabi heritage institutions were verified directly via live web research (`search_web`) and public storefront endpoints (`liwadates.com` public WooCommerce Store API).
2. **Strict Three-Tier Listing Taxonomy:**
   - `source_verified_public` — Real products documented from public URLs. **None of these businesses are represented as ATHAR partners.** Visitors are routed to **`View Original Seller ↗`**; internal ATHAR purchase inquiries are server-side disabled (`HTTP 403`).
   - `participating_artisan` — Real artisans who explicitly consent and onboard directly onto ATHAR AI (**currently 0 consenting sellers**, transparently disclosed).
   - `demo` — Preserved fictional Liwa workshops (`10` workshops, `32` synthetic products) retained exclusively for live hackathon demonstrations, onboarding/inquiry workflows, and regression parity with Phase 1–3 benchmarks.
3. **Zero Fabricated Fields:** Missing public prices are stored as `NULL` and displayed as **`Price on request`** (never invented). Unverified stock status is stored as `check_with_seller` and displayed as **`Check availability with seller`**. Dimensions are omitted unless explicitly documented by the seller.
4. **Copyright-Safe Photography:** Zero commercial retail product images were scraped or mirrored. All displayed images are locally hosted, visually audited open-licensed Wikimedia Commons photographs (15 files) or clearly labeled AI-generated editorial visuals (3 files), explicitly tagged `image_is_representative = true` for `source_verified_public` items.

---

## 2. Verified Directory Summary (12 Real UAE Businesses & Heritage Initiatives)

| # | Business / Institution | Region | Type | Verified Products | Pricing Basis | Status |
|---|---|---|---|---:|---|---|
| 1 | **Liwa Dates** (`liwadates.com`) | Liwa / Al Dhafra | Emirati Date Producer & Heritage Gifting | 33 | Exact live AED prices | `source_verified_public` |
| 2 | **Al Ghadeer UAE Crafts** (`alghadeeruaecrafts.ae`) | Abu Dhabi | Emirates Red Crescent Women's Craft Initiative | 5 | Price on request | `source_verified_public` |
| 3 | **House of Artisans — Qasr Al Hosn** (`qasralhosn.ae`) | Abu Dhabi | Cultural Heritage Institution (DCT Abu Dhabi) | 3 | Price on request | `source_verified_public` |
| 4 | **Sougha — Khalifa Fund** (`khalifafund.ae`) | Al Dhafra / Abu Dhabi | Social Enterprise Craft Program | 3 | Price on request | `source_verified_public` |
| 5 | **Irthi Contemporary Crafts Council** (`shop.irthi.com`) | Sharjah / UAE | Contemporary Craft Council (NAMA) | 8 | Exact published AED prices | `source_verified_public` |
| 6 | **Zadina by Al Foah** (`zadina.ae`) | Abu Dhabi / Al Ain | Luxury Emirati Date Gifting | 3 | Exact published AED prices | `source_verified_public` |
| 7 | **Yas Perfumes** (`yasperfumes.com`) | Abu Dhabi | Emirati Dokhoon & Perfumery House | 3 | Exact published AED prices | `source_verified_public` |
| 8 | **Lootah Perfumes** (`lootahperfumes.com`) | Dubai / UAE | Emirati Family Perfumery & Bakhoor | 3 | Exact published AED prices | `source_verified_public` |
| 9 | **Ajmal Perfumes** (`en-ae.ajmal.com`) | Dubai / UAE | UAE Heritage Fragrance & Dakhoon | 2 | Exact published AED prices | `source_verified_public` |
| 10 | **Silsal** (`silsal.com`) | Dubai / Abu Dhabi | Middle Eastern Porcelain & Coffee/Mabkhara | 3 | Price on request | `source_verified_public` |
| 11 | **Hatta Honey** (`hattahoney.ae`) | Hatta / Dubai, UAE | Emirati Native Honey Producer | 3 | Exact published AED prices | `source_verified_public` |
| 12 | **Clement & Co.** (`clement-co.com`) | Dubai / UAE | UAE Heritage-Inspired Jewelry | 2 | Exact published AED prices | `source_verified_public` |

---

## 3. Catalog Coverage Across All 15 Requested Craft & Heritage Categories

- **Total Source-Verified Public Products:** **71**
- **Verified Liwa & Al Dhafra Products:** **36** (33 Liwa Dates + 3 Sougha Al Dhafra)
- **Products with Published AED Prices:** **57** (range: AED 15.00 to AED 2,070.00)
- **Products Marked `Price on request`:** **14** (Al Ghadeer, House of Artisans, Sougha, Silsal)
- **Categories Covered:** **15 / 15** (`sadu_textiles`, `palm_frond_weaving`, `talli_embroidery`, `pottery`, `liwa_dates`, `arabic_coffee_accessories`, `incense_and_perfumery`, `mabkhara_burners`, `traditional_baskets`, `heritage_jewelry`, `handmade_gifts`, `household_crafts`, `cultural_souvenirs`, `traditional_foods`, `contemporary_emirati_crafts`)
- **Preserved Demo Listings:** **32** products across **10** fictional Liwa workshops (kept strictly labeled `demo`)

---

## 4. Documented Data Gaps & Real-World Onboarding Opportunity

1. **Micro-Artisan Digital Invisibility in Liwa / Mezaira'a:** Most individual home-based Al Khoos and Al Sadu weavers in Liwa and Al Dhafra do **not** have public e-commerce websites with machine-readable product catalogs or published SKU prices — they exhibit seasonally at the Liwa Date Festival, Al Dhafra Festival, or through institutional umbrellas (Sougha, Al Ghadeer, House of Artisans). This empirical finding directly validates ATHAR AI's core mission!
2. **Product-Specific Consented Photography:** Commercial stores do not grant open reuse licenses for SKU photos; once real artisans onboard onto ATHAR AI as `participating_artisan` sellers, their own uploaded photographs will replace representative imagery.
3. **Price Transparency for Heritage Craft Institutions:** Institutional craft shops (Al Ghadeer, Qasr Al Hosn House of Artisans, Sougha) often operate via in-person boutiques or custom corporate quoting rather than fixed public web SKU pricing. ATHAR handles this honestly with `Price on request` and excludes unpriced items from strict-budget AI recommendations.
