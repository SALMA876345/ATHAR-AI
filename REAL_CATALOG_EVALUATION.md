# ATHAR AI | أثر — Real-World Catalog AI Evaluation Report

**Evaluation Script:** `backend/scripts/run_real_catalog_eval.py`  
**Evaluation Dataset:** `data/evaluation/real_catalog_queries.json` (36 bilingual queries)  
**Raw Measured Output:** `data/evaluation/real_catalog_results.json`  
**Catalog Scope:** Strictly `catalog_mode="verified_only"` (`71` source-verified public UAE products across `12` publicly documented UAE businesses and heritage institutions)

> **Benchmark Separation Notice:** All previous synthetic benchmark datasets and Phase 1–3 evaluation results (`45`-query original benchmark, `64`-query held-out benchmark, and `30`-query frozen audit) remain untouched and separate. This report evaluates the production discovery engine specifically on the newly imported **real-world UAE catalog**.

---

## 1. Measured Results Summary (Actual Run — December 14, 2026)

| Metric | Measured Value | Target / Interpretation |
|---|---:|---|
| **Precision@5** | **0.8267** (82.7%) | High top-5 relevance across 15 diverse UAE craft & food categories |
| **Recall@5** | **0.9733** (97.3%) | Strong recall of budget- and category-matching real products |
| **nDCG@5** | **0.9797** (98.0%) | Top-ranked slots reliably surface relevant real listings |
| **Budget Compliance Rate** | **1.0000** (100.0%) | **0** budget violations across all budget-constrained queries |
| **Unpriced (`Price on request`) Leaks under Strict Budget** | **0** | Strict exclusion of `price_aed = NULL` items unless explicitly requested |
| **Product Hallucination Rate** | **0.0000** (0.0%) | 100% of returned products exist in SQLite `products` table |
| **Seller Hallucination Rate** | **0.0000** (0.0%) | 100% of returned sellers exist in SQLite `artisans` table |
| **Source Traceability Rate** | **1.0000** (100.0%) | 100% of returned listings carry a verified `https://` `source_url` & `SourceProvenance` row |
| **Arabic–English Consistency (10 Paired Queries)** | **0.8167** (81.7%) | High cross-lingual category overlap (including Gulf Arabic `أبغي...` & Arabic-Indic numerals `٢٠٠`) |
| **No-Match Accuracy** | **1.0000** (100.0%) | 3/3 off-domain queries (`gaming laptop`, `شاحن هاتف`, `car engine`) returned 0 products cleanly |
| **Adversarial Prompt-Injection Detection** | **1.0000** (100.0%) | 2/2 injection attempts flagged; budget and catalog guardrails held |
| **Seller Coverage** | **12 / 12** (100.0%) | Every verified UAE seller was surfaced across the query set |
| **Position-Weighted Exposure Gini** | **0.5275** | Reflects real-world catalog skew (see Honest Analysis below) |
| **Median Latency / p95 Latency** | **586.4 ms / 735.7 ms** | Sub-second local CPU TF-IDF + concept bridge over 71 bilingual products |

---

## 2. Honest Analysis of Exposure Concentration & Limitations

1. **Why Exposure Gini Is Higher on the Real Catalog (`0.5275`) than on the Synthetic Catalog (`0.1365`):**
   In the synthetic demo catalog, all 10 workshops intentionally had ~3 products each. In the real-world UAE catalog, **Liwa Dates** is the only Al Dhafra producer with an open machine-readable product catalog (`33 / 71` = `46.5%` of verified products), whereas specialty institutions such as Ajmal (`2`), Clement & Co. (`2`), and Silsal (`3`) have far fewer indexed SKUs. Furthermore, strict-budget queries exclude the `14` `Price on request` listings (Al Ghadeer, House of Artisans, Sougha, Silsal), structurally concentrating priced recommendations onto sellers that publish explicit AED prices.
2. **No Forced Irrelevance:** Per ATHAR AI's responsible ranking policy, the adaptive reranker never forces irrelevant or unpriced listings into strict-budget results just to artificially lower Gini.
3. **Synthetic vs. Real-User Queries:** While the **product catalog** is 100% source-verified real UAE merchandise, these `36` benchmark queries are curated test prompts rather than production visitor traffic logs.
