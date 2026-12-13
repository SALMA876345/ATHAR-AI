"""
Phase 3 Rigorous Fairness Investigation & Confirmation Benchmark.
Uses strict train/dev vs untouched confirmation split over data/evaluation/heldout_queries.json:
  - Development Split (h01..h25, 25 queries): compare candidate reranker tolerances/weights
  - Untouched Final Confirmation Split (h26..h65, 40 queries): single-pass confirmation with ZERO tuning!
Preserves all original Phase 1 & Phase 2 benchmark files & labels untouched.
Reports both Position-Weighted Exposure Gini (1/log2(rank+1)) AND Count Gini + Strict P@5, R@5, nDCG@5.
"""
from __future__ import annotations

import json
import math
import statistics
import sys
import time
from collections import Counter
from pathlib import Path
from typing import Any, Dict, List

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.database import SessionLocal
from app.models.entities import Artisan, Product
from app.schemas.api import DiscoveryRequest
from app.services.recommendations.discovery_service import recommend_products
from scripts.seed_demo import seed_database


def _gini(vals: List[float]) -> float:
    if not vals or sum(vals) == 0:
        return 0.0
    s = sorted(vals)
    n = len(s)
    tot = sum(s)
    return round(sum((2 * (i + 1) - n - 1) * v for i, v in enumerate(s)) / (n * tot), 4)


def _is_relevant(p: Product, q: dict) -> bool:
    if p.availability_status == "out_of_stock":
        return False
    if q.get("max_budget") is not None and p.price_aed > q["max_budget"]:
        return False
    if q.get("min_budget") is not None and p.price_aed < q["min_budget"]:
        return False
    exp_cats = q.get("expected_categories") or []
    if exp_cats and p.category not in exp_cats:
        return False
    return True


def _ndcg_at_k(rels: List[int], total_rel: int, k: int = 5) -> float:
    if total_rel == 0:
        return 1.0 if not rels else 0.0
    dcg = sum((r / math.log2(i + 2)) for i, r in enumerate(rels[:k]))
    idcg = sum((1.0 / math.log2(i + 2)) for i in range(min(total_rel, k)))
    return (dcg / idcg) if idcg > 0 else 0.0


def evaluate_split(
    db,
    queries: List[dict],
    all_products: List[Product],
    artisan_ids: List[int],
    config: Dict[str, Any],
) -> Dict[str, Any]:
    in_stock_ids = {p.id for p in all_products if p.availability_status != "out_of_stock"}
    prod_to_art = {p.id: p.artisan_id for p in all_products}

    p5s, r5s, ndcgs, lats = [], [], [], []
    count_exp: Counter[int] = Counter()
    pos_exp: Counter[int] = Counter()
    rec_prods = set()
    budget_viol, budget_chk = 0, 0
    tracker: Dict[int, float] = {}

    for q in queries:
        rel_set = {p.id for p in all_products if _is_relevant(p, q)}
        expect_empty = bool(q.get("expect_empty"))
        is_ranked = bool(q.get("expected_categories")) and not expect_empty

        t0 = time.perf_counter()
        resp = recommend_products(
            db,
            DiscoveryRequest(query=q["query"], locale="ar" if q["language"] == "ar" else "en", top_k=5),
            log_event=False,
            weights_override=config.get("weights"),
            use_adaptive_rerank=config.get("adaptive", False),
            exposure_tracker=tracker,
            rerank_tolerance=config.get("tol", 0.12),
            rerank_alpha=config.get("alpha", 0.08),
            rerank_same_list_penalty=config.get("div", 0.06),
        )
        lats.append((time.perf_counter() - t0) * 1000.0)

        recs = resp.recommendations[:5]
        pred_ids = [r.product.id for r in recs]
        for rank, item in enumerate(recs, start=1):
            pid = item.product.id
            aid = prod_to_art[pid]
            rec_prods.add(pid)
            count_exp[aid] += 1
            pos_exp[aid] += 1.0 / math.log2(rank + 1)

        if q.get("max_budget") is not None or q.get("min_budget") is not None:
            budget_chk += max(len(recs), 1)
            for r in recs:
                if (q.get("max_budget") is not None and r.product.price_aed > q["max_budget"]) or (
                    q.get("min_budget") is not None and r.product.price_aed < q["min_budget"]
                ):
                    budget_viol += 1

        if is_ranked:
            rels = [1 if pid in rel_set else 0 for pid in pred_ids]
            p5s.append(sum(rels) / 5.0)
            r5s.append(sum(rels) / max(len(rel_set), 1))
            ndcgs.append(_ndcg_at_k(rels, len(rel_set), k=5))

    c_vec = [float(count_exp.get(aid, 0)) for aid in artisan_ids]
    p_vec = [float(pos_exp.get(aid, 0.0)) for aid in artisan_ids]

    return {
        "strict_p5": round(sum(p5s) / max(len(p5s), 1), 4),
        "recall_5": round(sum(r5s) / max(len(r5s), 1), 4),
        "ndcg_5": round(sum(ndcgs) / max(len(ndcgs), 1), 4),
        "budget_violation_rate": round(budget_viol / max(budget_chk, 1), 4),
        "count_gini": _gini(c_vec),
        "position_weighted_gini": _gini(p_vec),
        "catalog_coverage": round(len(rec_prods & in_stock_ids) / max(len(in_stock_ids), 1), 4),
        "artisan_coverage": round(sum(1 for x in c_vec if x > 0) / max(len(artisan_ids), 1), 4),
        "median_latency_ms": round(statistics.median(lats), 2) if lats else 0.0,
    }


def main():
    seed_database(reset=True)
    all_q = json.loads((PROJECT_ROOT / "data" / "evaluation" / "heldout_queries.json").read_text(encoding="utf-8"))
    dev_split = all_q[:25]     # h01..h25 (Dev split for comparing candidate reranker methods)
    confirm_split = all_q[25:]  # h26..h65 (Untouched 40-query confirmation split!)

    configs = {
        "no_balancing_baseline": {
            "weights": {"semantic_relevance": 0.56, "category_match": 0.28, "budget_compatibility": 0.16, "exposure_balance": 0.0},
            "adaptive": False,
        },
        "phase2_static_10pct_db_views": {
            "weights": None,
            "adaptive": False,
        },
        "phase3_adaptive_deficit_reranker_broad": {
            "weights": {"semantic_relevance": 0.50, "category_match": 0.25, "budget_compatibility": 0.15, "exposure_balance": 0.10},
            "adaptive": True,
            "tol": 0.12,
            "alpha": 0.08,
            "div": 0.06,
        },
        "phase3_strict_relevance_tiebreaker": {
            "weights": {"semantic_relevance": 0.56, "category_match": 0.28, "budget_compatibility": 0.16, "exposure_balance": 0.0},
            "adaptive": True,
            "tol": 0.04,
            "alpha": 0.04,
            "div": 0.0,
        },
    }

    with SessionLocal() as db:
        all_products = (
            db.execute(select(Product).options(joinedload(Product.artisan)).where(Product.is_published == True))  # noqa: E712
            .scalars()
            .unique()
            .all()
        )
        artisan_ids = [a.id for a in db.execute(select(Artisan).order_by(Artisan.id)).scalars().all()]

        dev_results = {k: evaluate_split(db, dev_split, all_products, artisan_ids, cfg) for k, cfg in configs.items()}
        confirm_results = {k: evaluate_split(db, confirm_split, all_products, artisan_ids, cfg) for k, cfg in configs.items()}
        full_results = {k: evaluate_split(db, all_q, all_products, artisan_ids, cfg) for k, cfg in configs.items()}

    # Objective pass/fail verdict on the untouched confirmation split for strict relevance tie-breaker
    base_c = confirm_results["no_balancing_baseline"]
    p3_broad = confirm_results["phase3_adaptive_deficit_reranker_broad"]
    p3_tight = confirm_results["phase3_strict_relevance_tiebreaker"]
    pos_gini_improved = p3_tight["position_weighted_gini"] < base_c["position_weighted_gini"]
    relevance_preserved = (base_c["ndcg_5"] - p3_tight["ndcg_5"]) <= 0.01

    report = {
        "methodology": "Dev split (h01..h25, 25 queries) vs untouched Confirmation split (h26..h65, 40 queries). All original labels preserved untouched.",
        "root_cause_of_phase2_paradox": (
            "Phase 2 used static historical DB product_views rather than rolling recommendation exposure. "
            "Artisan 6 had low seeded DB views (20) yet was already one of the top-recommended artisans across queries (27 hits), "
            "so the static DB-view bonus boosted Artisan 6 further (27 -> 29) and worsened Gini from 0.1503 -> 0.1601."
        ),
        "dev_split_25q": dev_results,
        "untouched_confirmation_split_40q": confirm_results,
        "full_65q_reference": full_results,
        "confirmation_verdict": {
            "broad_reranker_pos_gini_delta": round(p3_broad["position_weighted_gini"] - base_c["position_weighted_gini"], 4),
            "broad_reranker_ndcg_delta": round(p3_broad["ndcg_5"] - base_c["ndcg_5"], 4),
            "strict_tiebreaker_pos_gini_improved": pos_gini_improved,
            "strict_tiebreaker_pos_gini_delta": round(p3_tight["position_weighted_gini"] - base_c["position_weighted_gini"], 4),
            "strict_tiebreaker_count_gini_delta": round(p3_tight["count_gini"] - base_c["count_gini"], 4),
            "strict_tiebreaker_ndcg_delta": round(p3_tight["ndcg_5"] - base_c["ndcg_5"], 4),
            "relevance_preserved_within_1pct": relevance_preserved,
            "adopt_strict_tiebreaker": bool(pos_gini_improved and relevance_preserved),
        },
    }

    out = PROJECT_ROOT / "data" / "evaluation" / "phase3_fairness_confirmation.json"
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
