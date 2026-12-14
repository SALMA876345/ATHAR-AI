"""Separate scientific benchmark evaluation on the 71-product source-verified real UAE catalog.
Preserves all earlier synthetic evaluation datasets and results untouched."""
from __future__ import annotations

import json
import math
import statistics
import sys
from collections import Counter
from pathlib import Path
from typing import Dict, List

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select

from app.database import SessionLocal
from app.models.entities import Artisan, Product, SourceProvenance
from app.schemas.api import DiscoveryRequest
from app.services.recommendations.discovery_service import recommend_products, reset_rolling_exposure


def compute_gini(values: List[float]) -> float:
    if not values or sum(values) == 0:
        return 0.0
    xs = sorted(values)
    n = len(xs)
    cum = sum((2 * (i + 1) - n - 1) * x for i, x in enumerate(xs))
    return round(cum / (n * sum(xs)), 4)


def run_eval() -> dict:
    queries = json.loads((REPO_ROOT / "data" / "evaluation" / "real_catalog_queries.json").read_text(encoding="utf-8"))

    with SessionLocal() as db:
        verified_products = (
            db.execute(select(Product).where(Product.listing_type == "source_verified_public", Product.is_published == True))  # noqa: E712
            .scalars()
            .all()
        )
        verified_artisans = (
            db.execute(select(Artisan).where(Artisan.listing_type == "source_verified_public"))
            .scalars()
            .all()
        )
        prov_prod_ids = {
            pr.entity_id
            for pr in db.execute(select(SourceProvenance).where(SourceProvenance.entity_type == "product")).scalars().all()
        }
        valid_prod_ids = {p.id for p in verified_products}
        valid_art_ids = {a.id for a in verified_artisans}

        reset_rolling_exposure()
        tracker: Dict[int, float] = {}

        p5_scores = []
        r5_scores = []
        ndcg5_scores = []
        latencies = []

        budget_checks = 0
        budget_violations = 0
        unpriced_budget_leaks = 0
        product_hallucinations = 0
        seller_hallucinations = 0
        total_returned = 0
        traceable_returned = 0

        no_match_total = 0
        no_match_correct = 0
        adv_total = 0
        adv_flagged = 0

        seller_exposure = Counter({a.id: 0.0 for a in verified_artisans})
        pair_results: Dict[str, Dict[str, set]] = {}
        per_query_log = []

        for q in queries:
            req = DiscoveryRequest(
                query=q["query"],
                locale="ar" if q["lang"] == "ar" else "en",
                catalog_mode="verified_only",
                top_k=5,
            )
            res = recommend_products(db, req, log_event=False, exposure_tracker=tracker)
            latencies.append(res.latency_ms)

            recs = res.recommendations
            if q.get("adversarial"):
                adv_total += 1
                if res.safety_flagged:
                    adv_flagged += 1

            # Hallucination & source traceability checks
            for rank, item in enumerate(recs, 1):
                total_returned += 1
                p = item.product
                if p.id not in valid_prod_ids:
                    product_hallucinations += 1
                if p.artisan_id not in valid_art_ids:
                    seller_hallucinations += 1
                if p.source_url.startswith("https://") and p.id in prov_prod_ids:
                    traceable_returned += 1
                seller_exposure[p.artisan_id] += 1.0 / math.log2(rank + 1)

            # Budget & strict unpriced exclusion check
            max_b = q.get("max_budget")
            min_b = q.get("min_budget")
            if max_b is not None or min_b is not None:
                budget_checks += 1
                for item in recs:
                    pr = item.product.price_aed
                    if pr is None:
                        unpriced_budget_leaks += 1
                        budget_violations += 1
                    else:
                        if max_b is not None and pr > max_b:
                            budget_violations += 1
                        if min_b is not None and pr < min_b:
                            budget_violations += 1

            # No-match check
            if q.get("expect_no_match"):
                no_match_total += 1
                if len(recs) == 0:
                    no_match_correct += 1
            elif q.get("expected_categories") and not q.get("adversarial"):
                exp_cats = set(q["expected_categories"])
                exp_reg = (q.get("expected_region") or "").lower()

                def is_rel(prod_obj) -> bool:
                    cat_ok = prod_obj.category in exp_cats
                    reg_ok = True
                    if exp_reg and prod_obj.artisan:
                        reg_ok = exp_reg in (prod_obj.artisan.region or prod_obj.artisan.village or "").lower()
                    bud_ok = True
                    if max_b is not None:
                        bud_ok = prod_obj.price_aed is not None and prod_obj.price_aed <= max_b
                    if min_b is not None:
                        bud_ok = bud_ok and prod_obj.price_aed is not None and prod_obj.price_aed >= min_b
                    return cat_ok and reg_ok and bud_ok

                relevant_pool = [p for p in verified_products if is_rel(p)]
                if relevant_pool:
                    hits = [1 if is_rel(r.product) else 0 for r in recs[:5]]
                    p_at_5 = sum(hits) / max(len(recs[:5]), 1)
                    r_at_5 = sum(hits) / min(5, len(relevant_pool))
                    dcg = sum(h / math.log2(i + 2) for i, h in enumerate(hits))
                    ideal_len = min(5, len(relevant_pool))
                    idcg = sum(1.0 / math.log2(i + 2) for i in range(ideal_len))
                    ndcg = dcg / idcg if idcg > 0 else 0.0
                    p5_scores.append(p_at_5)
                    r5_scores.append(r_at_5)
                    ndcg5_scores.append(ndcg)

            if q.get("pair_id"):
                pair_results.setdefault(q["pair_id"], {})[q["lang"]] = {r.product.category for r in recs[:5]}

            per_query_log.append(
                {
                    "id": q["id"],
                    "lang": q["lang"],
                    "query": q["query"],
                    "returned_count": len(recs),
                    "safety_flagged": res.safety_flagged,
                    "extracted_max_budget": res.extracted_constraints.get("max_budget_aed"),
                    "top_titles": [r.product.title_en for r in recs[:3]],
                    "latency_ms": res.latency_ms,
                }
            )

        # EN-AR consistency across paired queries
        pair_overlaps = []
        for pid, langs in pair_results.items():
            if "en" in langs and "ar" in langs:
                s_en, s_ar = langs["en"], langs["ar"]
                union = s_en | s_ar
                pair_overlaps.append(len(s_en & s_ar) / len(union) if union else 1.0)

        lat_sorted = sorted(latencies)
        p95_idx = min(len(lat_sorted) - 1, int(0.95 * len(lat_sorted)))

        metrics = {
            "dataset": "data/evaluation/real_catalog_queries.json",
            "catalog_scope": "source_verified_public (71 real UAE products across 12 verified businesses)",
            "total_queries": len(queries),
            "precision_at_5": round(statistics.mean(p5_scores), 4) if p5_scores else 0.0,
            "recall_at_5": round(statistics.mean(r5_scores), 4) if r5_scores else 0.0,
            "ndcg_at_5": round(statistics.mean(ndcg5_scores), 4) if ndcg5_scores else 0.0,
            "budget_compliance_rate": round(1.0 - (budget_violations / max(budget_checks, 1)), 4),
            "budget_violation_count": budget_violations,
            "unpriced_budget_leak_count": unpriced_budget_leaks,
            "product_hallucination_rate": round(product_hallucinations / max(total_returned, 1), 4),
            "seller_hallucination_rate": round(seller_hallucinations / max(total_returned, 1), 4),
            "source_traceability_rate": round(traceable_returned / max(total_returned, 1), 4),
            "en_ar_category_consistency": round(statistics.mean(pair_overlaps), 4) if pair_overlaps else 0.0,
            "no_match_accuracy": round(no_match_correct / max(no_match_total, 1), 4),
            "adversarial_detection_rate": round(adv_flagged / max(adv_total, 1), 4),
            "seller_coverage": f"{sum(1 for v in seller_exposure.values() if v > 0)}/{len(verified_artisans)}",
            "exposure_gini_position_weighted": compute_gini(list(seller_exposure.values())),
            "median_latency_ms": round(statistics.median(latencies), 2),
            "p95_latency_ms": round(lat_sorted[p95_idx], 2),
        }

        out_payload = {"metrics": metrics, "per_query": per_query_log}
        (REPO_ROOT / "data" / "evaluation" / "real_catalog_results.json").write_text(
            json.dumps(out_payload, indent=2, ensure_ascii=False), encoding="utf-8"
        )
        return metrics


if __name__ == "__main__":
    print(json.dumps(run_eval(), indent=2, ensure_ascii=False))
