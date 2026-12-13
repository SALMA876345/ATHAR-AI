# ATHAR AI | أثر — Final Scientific Audit, Benchmark & Fairness Results

> **Scientific Integrity Statement:** Every metric below is an **actual measured output** stored in `data/evaluation/`. Original benchmark files (`queries.json`, `latest_results.json`, `heldout_queries.json`, `phase2_heldout_results.json`, `phase3_fairness_confirmation.json`, and `frozen_unseen_30q_results.json`) are preserved untouched. Synthetic benchmarks validate algorithmic retrieval, constraint adherence, safety, and exposure fairness — **they do not claim real-world commercial adoption or proven artisan income**.

---

## 1. AI & Algorithmic Capability Separation (Transparency Taxonomy)

To avoid conflating classical algorithms with generative AI, every intelligent subsystem in ATHAR AI is classified explicitly:

| Subsystem | Technical Mechanism | Active Locally Without API Key? | Requires `GEMINI_API_KEY` / Ollama? |
|---|---|---|---|
| **Multilingual Constraint Extraction & Safety** | Deterministic NLP (bilingual EN/AR budget/category parsers, typo normalization, regex prompt-injection & unsupported-claim scrubbers) | **Yes (100% deterministic)** | No |
| **Semantic Product Retrieval** | Classical IR (`scikit-learn` word + `char_wb` TF-IDF cosine similarity + hybrid category/budget/freshness scoring) | **Yes (100% local)** | No |
| **Fairness Exposure Reranking** | Relevance-Constrained Adaptive Exposure-Deficit Tie-Breaker (`tol=0.04, α=0.04`, rolling DCG impression tracking) | **Yes (100% local)** | No |
| **ATHAR Journey Itinerary Planner** | Constrained Greedy Optimization (budget, time, stop-count, availability & fairness constraints over fictional booth layout) | **Yes (100% local)** | No |
| **Opportunity & Memory Agents** | Bounded Tool-Selection Planner (allowlisted typed tool registry, max 4 steps, evidence citations, human approval gates) | **Yes (heuristic tool planner)** | Optional (Gemini function-calling planner when key is set) |
| **Multimodal Onboarding (Vision + Arabic Audio)** | Live Multimodal Generative AI (`gemini-2.5-flash` vision + audio + JSON schema) with deterministic local fallback | Fallback only (`local_deterministic_fallback`) | **Yes — live multimodal inference currently UNEXECUTED (`GEMINI_API_KEY` unset)** |

---

## 2. Final Scientific Audit of Phase 2 & Phase 3 Fairness Calculations

An independent audit of previously reported Phase 2 and Phase 3 fairness numbers resolved three methodological discrepancies:

1. **Why Phase 2 reported Gini `0.1601` while Phase 3 reported `0.1603`:** Both numbers come from the exact same 65-query dataset (`heldout_queries.json`), using two different Gini definitions:
   - `0.1601` = **Unweighted Count Gini** (every appearance in top-5 weighted equally as `1.0`).
   - `0.1603` = **Position-Weighted Exposure Gini** (appearances weighted by DCG rank discount $1 / \log_2(\text{rank} + 1)$).
   Both metrics are now reported side-by-side in every table.
2. **Exact Denominators for Reported Reductions:**
   - The previously cited **`-14.8%`** (`-14.78%`) used **Phase 2's flawed static-view position-weighted Gini** as the denominator: $(0.1366 - 0.1603) / 0.1603 = -14.78\%$.
   - Against the **clean 0% No-Balancing Baseline** (`0.1546`) on the full 65-query set, the position-weighted Gini reduction is $(0.1366 - 0.1546) / 0.1546 = \mathbf{-11.64\%}$.
   - On the 40-query subset `h26..h65`, the position-weighted Gini reduction vs. the clean 0% baseline (`0.1209 -> 0.1183`) is $\mathbf{-2.15\%}$, while unweighted count Gini rose slightly (`0.1346 -> 0.1365`, `+1.41%`).
3. **Important Disclosure on `h26..h65` Reuse:** Although `h26..h65` was held out from Phase 3 reranker parameter selection (`h01..h25`), those 40 queries were **previously evaluated as part of Phase 2's 65-query benchmark (`heldout_queries.json`)**. Therefore, `h26..h65` is **not** a completely unseen dataset. To obtain a strictly leak-free test, we created and froze a brand-new 30-query unseen dataset below and executed the production algorithm **once with zero tuning**.

---

## 3. Brand-New Frozen 30-Query Truly Unseen Benchmark (`frozen_unseen_30q_results.json`)

Created in `data/evaluation/frozen_unseen_30q.json` **before** running the frozen production algorithm (`tol=0.04, α=0.04`), covering fresh EN/AR/mixed queries, spelling typos, min/max budget ranges, ambiguous prompts, 3 out-of-domain no-match queries, and 4 adversarial prompt-injection probes. **Zero parameters were adjusted after viewing these results.**

| System (30 Truly Unseen Queries — Single Pass, Zero Tuning) | Strict P@5 | Recall@5 | nDCG@5 | No-Match Acc. | Budget Viol. | Halluc. | Unweighted Gini (↓) | Pos-Weighted Gini (↓) | Cat. / Art. Cov. | Median / p95 Latency |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Baseline A: Keyword Overlap | 0.3520 | 0.4839 | 0.4745 | 33.3% (1/3) | 43.64% | 0.0% | 0.3610 | 0.3670 | 90.3% / 100% | 2.87 / 4.37 ms |
| Baseline B: Fair Hard-Constrained BM25 | 0.4160 | 0.6400 | 0.7027 | 66.7% (2/3) | 0.00% | 0.0% | 0.2419 | 0.2198 | 96.8% / 100% | 2.00 / 6.00 ms |
| ATHAR Hybrid (0% Exposure Balancing) | 0.5680 | 0.8364 | **0.8726** | 66.7% (2/3) | 0.00% | 0.0% | 0.2327 | 0.1936 | 96.8% / 100% | 104.58 / 270.52 ms |
| ATHAR Phase 2 Static DB Views (10%) *(flawed)* | **0.5760** | **0.8444** | **0.8776** | 66.7% (2/3) | 0.00% | 0.0% | 0.2385 *(+2.5% worse)* | 0.2117 *(+9.3% worse)* | 96.8% / 100% | 109.81 / 277.13 ms |
| **ATHAR Phase 3 Frozen Production (`tol=0.04, α=0.04`)** | 0.5680 | 0.8364 | 0.8676 *(−0.0050)* | 66.7% (2/3) | **0.00%** | **0.0%** | **0.1885 (−19.0% vs 0%)** | **0.1647 (−14.9% vs 0%)** | 96.8% / 100% | 153.14 / 250.44 ms |

- **Prompt-Injection Detection (4 unseen probes):** **100.0% (4/4)** for all ATHAR variants vs. **0.0%** for Baselines A & B.
- **Ambiguous Query Clarification Rate:** **100.0%** for all ATHAR variants vs. **0.0%** for Baselines A & B.

### Honest Interpretation of Unseen Results (Including Negative & Tradeoff Findings)
1. **Fairness Generalizes Without Tuning:** On completely unseen queries, the frozen Phase 3 tie-breaker reduced **Position-Weighted Gini by `-14.93%`** (`0.1936 -> 0.1647`) and **Unweighted Count Gini by `-18.99%`** (`0.2327 -> 0.1885`) relative to the clean 0% no-balancing baseline — while reproducing the exact Phase 2 flaw where static DB views worsened position-weighted Gini (`0.1936 -> 0.2117`, `+9.35%`).
2. **Explicit Relevance Tradeoff (Honest Negative Finding):** Within the `0.04` relevance tolerance band, tie-breaking caused a small **`-0.0050` (`-0.57%`) nDCG@5 dip** (`0.8726 -> 0.8676`) while keeping `Strict P@5` (`0.5680`) and `Recall@5` (`0.8364`) identical to the 0% baseline.
3. **Unseen No-Match Limitation (Honest Negative Finding):** On 1 of 3 unseen out-of-domain queries (`no_match_accuracy = 66.7%`), partial lexical/character-ngram overlap allowed a non-empty response when no hard budget/category filter excluded the catalog. Tightening minimum semantic confidence thresholds is a documented post-hackathon improvement.
4. **Latency Tradeoff:** Because ATHAR fits TF-IDF vectors on live SQLite catalog reads per request, median latency (`153.1 ms`, p95 `250.4 ms`) is slower than in-memory BM25 (`2.0 ms`). Caching TF-IDF matrices on catalog updates is an immediate production optimization.

---

## 4. Historical 65-Query Benchmark & Ablations (`phase2_heldout_results.json` & `phase3_fairness_confirmation.json`)

Preserved for continuity (note: `h26..h65` below is a split of this previously evaluated 65-query set, **not** unseen):

| System / Ablation (65-Query Set) | Strict P@5 | Recall@5 | nDCG@5 | No-Match Acc. | Budget Viol. | Halluc. | Unweighted Gini (↓) | Pos-Weighted Gini (↓) | Median / p95 Latency |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Baseline A: Keyword Overlap | 0.3132 | 0.4629 | 0.4613 | 37.5% | 47.87% | 0.0% | 0.3314 | — | 2.96 / 4.59 ms |
| Baseline B: Fair Hard-Constrained BM25 | 0.3925 | 0.5639 | 0.6203 | 75.0% | 0.00% | 0.0% | 0.1887 | — | 2.10 / 3.14 ms |
| Ablation: Without Semantic (`0%`) | 0.5019 | 0.7163 | 0.7439 | 100.0% | 0.00% | 0.0% | 0.2311 | — | 182.3 / 323.7 ms |
| Ablation: Without Category (`0%`) | 0.4943 | 0.7087 | 0.7769 | 100.0% | 0.00% | 0.0% | 0.1437 | — | 165.5 / 276.2 ms |
| ATHAR Without Exposure Balance (`0%`) | 0.5132 | 0.7350 | 0.7871 | 100.0% | 0.00% | 0.0% | 0.1503 | 0.1546 | 168.7 / 326.7 ms |
| ATHAR Phase 2 Static DB Views (`10%`) | 0.5132 | 0.7375 | 0.7873 | 100.0% | 0.00% | 0.0% | 0.1601 | 0.1603 | 170.0 / 310.0 ms |
| **ATHAR Phase 3 Strict Tie-Breaker (`tol=0.04, α=0.04`)** | 0.5132 | 0.7350 | 0.7871 | 100.0% | 0.00% | 0.0% | 0.1417 | **0.1366 (−11.6% vs 0%)** | ~170 / 310 ms |

---

## 5. Multimodal Onboarding Verification Status (`multimodal_verification.json`)

- **Live Provider Status:** **`GEMINI_API_KEY` is UNSET** in `.env` and environment; no Ollama daemon is running locally. Live multimodal vision and Arabic audio transcription via Gemini **have NOT been executed against a live endpoint**.
- **Deterministic Fallback Benchmark (5 distinct craft images + Arabic text):** `100.0%` structured output validity (`5/5`), `100.0%` category accuracy (`5/5`), `0.0%` price fabrication, `7.30 ms` average latency.
- **Automated Provider Guardrail Tests (`pytest`, mocked Gemini responses):** Verified malformed JSON recovery to `local_deterministic_fallback`, unsupported-claim scrubbing (`"UNESCO certified"`, `"100 years old"`), and unconfirmed price stripping.

![Benchmark Comparison](charts/benchmark_comparison.png)
![Fairness Tradeoff](charts/fairness_tradeoff.png)
