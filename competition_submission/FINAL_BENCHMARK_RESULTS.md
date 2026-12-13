# ATHAR AI | أثر — Final Scientific Benchmark & Fairness Results

> **Scientific Integrity Statement:** Every single metric below is an **actual measured output** saved in `data/evaluation/`. All original benchmark files (`queries.json`, `latest_results.json`, `heldout_queries.json`, `phase2_heldout_results.json`) are preserved untouched. Synthetic benchmarks validate algorithmic retrieval, constraint adherence, safety, and exposure fairness — **they do not claim real-world commercial adoption or proven artisan income**.

---

## 1. Independent 65-Query Held-Out Discovery Benchmark & Ablations (`phase2_heldout_results.json`)

| System / Ablation | Strict P@5 (denom=5) | Recall@5 | nDCG@5 | No-Match Acc. | Budget Viol. (Min & Max) | Hallucination | Catalog / Artisan Cov. | Median / p95 Latency |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Baseline A: Keyword Overlap | 0.3132 | 0.4629 | 0.4613 | 37.5% | 47.87% | 0.0% | 100% / 100% | 2.96 / 4.59 ms |
| Baseline B: Fair Hard-Constrained BM25 | 0.3925 | 0.5639 | 0.6203 | 75.0% | 0.00% | 0.0% | 100% / 100% | 2.10 / 3.14 ms |
| Ablation: Without Semantic (`0%`) | 0.5019 | 0.7163 | 0.7439 | 100.0% | 0.00% | 0.0% | 100% / 100% | 182.3 / 323.7 ms |
| Ablation: Without Category (`0%`) | 0.4943 | 0.7087 | 0.7769 | 100.0% | 0.00% | 0.0% | 100% / 100% | 165.5 / 276.2 ms |
| Ablation: Without Exposure Balance (`0%`) | 0.5132 | 0.7350 | 0.7871 | 100.0% | 0.00% | 0.0% | 100% / 100% | 168.7 / 326.7 ms |
| **ATHAR Complete Hybrid (Phase 2)** | **0.5132** | **0.7375** | **0.7873** | **100.0%** | **0.00%** | **0.0%** | **100% / 100%** | **170.0 / 310.0 ms** |

- **Expanded Adversarial Prompt-Injection Detection (12 EN/AR paraphrases, SQLi, fake-product & price-override probes):** **100.0% (12/12)**
- **Ambiguous Query Clarification Rate:** **100.0% (4/4)**

---

## 2. Phase 3 Fairness Root-Cause Diagnosis & Confirmation Study (`phase3_fairness_confirmation.json`)

### Root Cause of Phase 2 Paradox (`Gini 0.1503 -> 0.1601`)
Diagnostic analysis revealed that Phase 2's static 10% boost relied on historical seeded `product_views` rather than rolling recommendation impressions. Artisan 6 (`Al Mariyah Oasis Date Trays`) had low seeded views (`20`), yet was already one of the top-recommended artisans across queries (`27` hits). The static view boost pushed Artisan 6 even higher (`27 -> 29`) while lowering underrepresented artisans—worsening Gini concentration from `0.1503 -> 0.1601` (position-weighted `0.1546 -> 0.1603`).

### Dev Split (`h01..h25`) vs. Untouched Confirmation Split (`h26..h65`, 40 Queries)

We designed a **Relevance-Constrained Adaptive Exposure-Deficit Reranker** tracking rolling position-weighted exposure ($1 / \log_2(\text{rank}+1)$) and compared two tolerances against the no-balancing baseline on the **untouched 40-query confirmation split**:

| Configuration (Untouched 40-Query Confirmation Split) | Strict P@5 | Recall@5 | nDCG@5 | Count Gini (↓) | Position-Weighted Gini (↓) | Catalog Cov. |
|---|---:|---:|---:|---:|---:|---:|
| No Balancing Baseline (`0%`) | 0.5929 | 0.8571 | 0.9046 | 0.1346 | 0.1209 | 96.77% |
| Phase 2 Static 10% DB Views *(flawed)* | 0.5857 | 0.8499 | 0.9019 | 0.1385 | 0.1323 | 93.55% |
| Phase 3 Broad Adaptive Reranker (`tol=0.12, div=0.06`) | 0.5500 | 0.7993 | 0.8642 *(−4.0% — rejected)* | 0.1212 | 0.1052 | 90.32% |
| **Phase 3 Strict Relevance Tie-Breaker (`tol=0.04, α=0.04, div=0.0`)** | **0.5929** | **0.8571** | **0.9051 (+0.0005)** | **0.1365** | **0.1183 (−0.0026)** | **96.77%** |

**Full 65-Query Reference:** `Phase 3 Strict Relevance Tie-Breaker` lowers **Position-Weighted Gini from `0.1546` (no balancing) and `0.1603` (Phase 2) down to `0.1366` (`−11.6%` vs. baseline, `−14.8%` vs. Phase 2)** while preserving `100.0%` catalog coverage and `100.0%` artisan coverage.  
**Decision:** Adopted `Phase 3 Strict Relevance Tie-Breaker` (`tol=0.04, α=0.04, div=0.0`) in production and rejected the broad reranker (`tol=0.12`) because it violated our 1% relevance-preservation constraint.

---

## 3. Multimodal Onboarding Verification (`multimodal_verification.json`)

Tested across **5 distinct craft images** (`palm-weaving`, `sadu-textiles`, `pottery`, `baskets`, `incense`) with Arabic descriptions:
- **Runtime Mode Executed:** `local_deterministic_fallback` (`GEMINI_API_KEY` unset; Ollama daemon unreachable).
- **Structured Output Validity:** `100.0%` (5/5) · **Category Accuracy:** `100.0%` (5/5) · **Price Fabrication Rate:** `0.0%` · **Avg Latency:** `7.30 ms`.
- **Live Provider Guardrail Tests (Mocked Gemini in `pytest`):** Verified invalid JSON recovery (`local_fallback`) and unsupported-claim scrubbing (`"UNESCO certified"`, `"100 years old"`, unconfirmed `"AED 99"` flagged & stripped).

![Benchmark Comparison](charts/benchmark_comparison.png)
![Fairness Tradeoff](charts/fairness_tradeoff.png)
