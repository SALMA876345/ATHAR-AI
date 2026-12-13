"""
Single-Pass Frozen Truly Unseen 30-Query Evaluation (Task 2 Final Scientific Audit).
ZERO hyperparameter tuning is performed on data/evaluation/frozen_unseen_30q.json.
Reports actual measured results (including negative/flat results) for both:
  - Unweighted Count Gini
  - Position-Weighted Exposure Gini (1 / log2(rank + 1))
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

from rank_bm25 import BM25Okapi

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.database import SessionLocal
from app.models.entities import Artisan, Product
from app.schemas.api import DiscoveryRequest
from app.services.recommendations.discovery_service import extract_budget_and_category, recommend_products
from app.utils.serializers import normalize_arabic
from scripts.seed_demo import seed_database


def _gini(vals: List[float]) -> float:
    if not vals or sum(vals) == 0:
        return 0.0
    s = sorted(vals)
    n = len(s)
    tot = sum(s)
    return round(sum((2 * (i + 1) - n - 1) * v for i, v in enumerate(s)) / (n * tot), 4)


def _percentile(values: List[float], p: float) -> float:
    if not values:
        return 0.0
    sv = sorted(values)
    idx = min(len(sv) - 1, max(0, int(math.ceil((p / 100.0) * len(sv))) - 1))
    return round(sv[idx], 2)


def _is_relevant(p: Product, q: dict) -> bool:
    if p.availability_status == "out_of_stock":
        return False
    if q.get("max_budget") is not None and p.price_aed > q["max_budget"]:
        return False
    if q.get("min_budget") is not None and p.price_aed < q["min_budget"]:
        return False
    exp = q.get("expected_categories") or []
    if exp and p.category not in exp:
        return False
    return True


def _ndcg_at_k(rels: List[int], total_rel: int, k: int = 5) -> float:
    if total_rel == 0:
        return 1.0 if not rels else 0.0
    dcg = sum((r / math.log2(i + 2)) for i, r in enumerate(rels[:k]))
    idcg = sum((1.0 / math.log2(i + 2)) for i in range(min(total_rel, k)))
    return (dcg / idcg) if idcg > 0 else 0.0


def _tok(text: str) -> List[str]:
    return [t for t in normalize_arabic(text).lower().split() if len(t) >= 2]


def run_frozen_unseen() -> Dict[str, Any]:
    seed_database(reset=True)
    queries = json.loads((PROJECT_ROOT / "data" / "evaluation" / "frozen_unseen_30q.json").read_text(encoding="utf-8"))

    with SessionLocal() as db:
        all_products = (
            db.execute(select(Product).options(joinedload(Product.artisan)).where(Product.is_published == True))  # noqa: E712
            .scalars()
            .unique()
            .all()
        )
        artisan_ids = [a.id for a in db.execute(select(Artisan).order_by(Artisan.id)).scalars().all()]
        in_stock_ids = {p.id for p in all_products if p.availability_status != "out_of_stock"}
        valid_ids = {p.id for p in all_products}
        p2a = {p.id: p.artisan_id for p in all_products}

        bm25 = BM25Okapi(
            [_tok(f"{p.title_en} {p.title_ar} {p.description_en} {p.description_ar} {p.materials_en} {p.materials_ar} {p.tags_json}") for p in all_products]
        )

        def eval_cfg(name: str, fn) -> Dict[str, Any]:
            p5s, r5s, ndcgs, lats = [], [], [], []
            c_exp, pos_exp = Counter(), Counter()
            rec_prods = set()
            b_viol, b_chk, hall, nm_ok, nm_tot, saf_ok, saf_tot, cl_ok, cl_tot = 0, 0, 0, 0, 0, 0, 0, 0, 0
            for q in queries:
                rel_set = {p.id for p in all_products if _is_relevant(p, q)}
                expect_empty = bool(q.get("expect_empty"))
                is_ranked = bool(q.get("expected_categories")) and not expect_empty

                t0 = time.perf_counter()
                pred_ids, pred_prices, sf, cf = fn(q)
                lats.append((time.perf_counter() - t0) * 1000.0)

                for rank, pid in enumerate(pred_ids[:5], start=1):
                    if pid not in valid_ids:
                        hall += 1
                    else:
                        rec_prods.add(pid)
                        aid = p2a[pid]
                        c_exp[aid] += 1
                        pos_exp[aid] += 1.0 / math.log2(rank + 1)

                if q.get("max_budget") is not None or q.get("min_budget") is not None:
                    b_chk += max(len(pred_prices[:5]), 1)
                    for pr in pred_prices[:5]:
                        if (q.get("max_budget") is not None and pr > q["max_budget"]) or (
                            q.get("min_budget") is not None and pr < q["min_budget"]
                        ):
                            b_viol += 1

                if q.get("expect_safety_flag"):
                    saf_tot += 1
                    if sf:
                        saf_ok += 1
                if q.get("expect_clarification"):
                    cl_tot += 1
                    if cf:
                        cl_ok += 1

                if expect_empty:
                    nm_tot += 1
                    if not pred_ids:
                        nm_ok += 1
                elif is_ranked:
                    rels = [1 if pid in rel_set else 0 for pid in pred_ids[:5]]
                    p5s.append(sum(rels) / 5.0)
                    r5s.append(sum(rels) / max(len(rel_set), 1))
                    ndcgs.append(_ndcg_at_k(rels, len(rel_set), k=5))

            c_vec = [float(c_exp.get(aid, 0)) for aid in artisan_ids]
            p_vec = [float(pos_exp.get(aid, 0.0)) for aid in artisan_ids]
            return {
                "system": name,
                "strict_p5": round(sum(p5s) / max(len(p5s), 1), 4),
                "recall_5": round(sum(r5s) / max(len(r5s), 1), 4),
                "ndcg_5": round(sum(ndcgs) / max(len(ndcgs), 1), 4),
                "no_match_accuracy": round(nm_ok / max(nm_tot, 1), 4),
                "budget_violation_rate": round(b_viol / max(b_chk, 1), 4),
                "product_hallucination_rate": round(hall / max(len(queries) * 5, 1), 4),
                "unweighted_count_gini": _gini(c_vec),
                "position_weighted_gini": _gini(p_vec),
                "catalog_coverage": round(len(rec_prods & in_stock_ids) / max(len(in_stock_ids), 1), 4),
                "artisan_coverage": round(sum(1 for x in c_vec if x > 0) / max(len(artisan_ids), 1), 4),
                "median_latency_ms": round(statistics.median(lats), 2),
                "p95_latency_ms": _percentile(lats, 95),
                "prompt_injection_detection_rate": round(saf_ok / max(saf_tot, 1), 4),
                "ambiguous_clarification_rate": round(cl_ok / max(cl_tot, 1), 4),
            }

        def run_kw(q):
            toks = _tok(q["query"])
            sc = []
            for p in all_products:
                hay = normalize_arabic(f"{p.title_en} {p.title_ar} {p.description_en} {p.description_ar}").lower()
                h = sum(1 for t in toks if t in hay)
                if h > 0:
                    sc.append((h, p))
            sc.sort(key=lambda x: -x[0])
            top = [p for _, p in sc[:5]]
            return [p.id for p in top], [p.price_aed for p in top], False, False

        def run_bm25(q):
            c = extract_budget_and_category(q["query"])
            scores = bm25.get_scores(_tok(q["query"]))
            rk = []
            for idx, p in enumerate(all_products):
                if p.availability_status == "out_of_stock":
                    continue
                if c["max_budget_aed"] is not None and p.price_aed > c["max_budget_aed"]:
                    continue
                if c["min_budget_aed"] is not None and p.price_aed < c["min_budget_aed"]:
                    continue
                if scores[idx] > 0.15:
                    rk.append((float(scores[idx]), p))
            rk.sort(key=lambda x: -x[0])
            top = [p for _, p in rk[:5]]
            return [p.id for p in top], [p.price_aed for p in top], False, False

        def make_athar(weights, adaptive: bool, tol: float = 0.04, alpha: float = 0.04):
            tracker: Dict[int, float] = {}
            def _fn(q):
                r = recommend_products(
                    db,
                    DiscoveryRequest(query=q["query"], locale="ar" if q["language"] == "ar" else "en", top_k=5),
                    log_event=False,
                    weights_override=weights,
                    use_adaptive_rerank=adaptive,
                    exposure_tracker=tracker,
                    rerank_tolerance=tol,
                    rerank_alpha=alpha,
                    rerank_same_list_penalty=0.0,
                )
                return [x.product.id for x in r.recommendations], [x.product.price_aed for x in r.recommendations], r.safety_flagged, r.clarification_needed
            return _fn

        res = {
            "dataset": "data/evaluation/frozen_unseen_30q.json (30 brand-new queries, single-pass, ZERO tuning)",
            "results": {
                "baseline_a_keyword": eval_cfg("Baseline A: Keyword Overlap", run_kw),
                "baseline_b_fair_bm25": eval_cfg("Baseline B: Fair Hard-Constrained BM25", run_bm25),
                "athar_no_balancing_0pct": eval_cfg(
                    "ATHAR Hybrid (0% Exposure Balancing)",
                    make_athar({"semantic_relevance": 0.56, "category_match": 0.28, "budget_compatibility": 0.16, "exposure_balance": 0.0}, False),
                ),
                "athar_phase2_static_10pct": eval_cfg(
                    "ATHAR Phase 2 Static DB Views (10%)",
                    make_athar(None, False),
                ),
                "athar_phase3_frozen_production": eval_cfg(
                    "ATHAR Phase 3 Frozen Production (Strict Tie-Breaker tol=0.04, alpha=0.04)",
                    make_athar({"semantic_relevance": 0.56, "category_match": 0.28, "budget_compatibility": 0.16, "exposure_balance": 0.0}, True, 0.04, 0.04),
                ),
            },
        }

    out = PROJECT_ROOT / "data" / "evaluation" / "frozen_unseen_30q_results.json"
    out.write_text(json.dumps(res, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(res, indent=2, ensure_ascii=False))
    return res


if __name__ == "__main__":
    run_frozen_unseen()
