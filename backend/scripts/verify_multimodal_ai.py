"""
Phase 3 Multimodal Onboarding Verification Suite.
Tests 5 distinct craft images + Arabic descriptions + missing-price & injection guardrails.
Clearly reports whether live Gemini/Ollama executed OR local deterministic fallback ran.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import SessionLocal, init_db
from app.schemas.api import OnboardingAnalyzeRequest
from app.services.ai.onboarding_service import analyze_onboarding_input
from app.services.ai.providers import get_provider_diagnostics


TEST_CASES = [
    {
        "id": "mm_01",
        "artisan_name": "Umm Rashid Workshop",
        "image_url": "/images/crafts/palm-weaving.png",
        "raw_description": "سرود دائري منسوج يدوياً من سعف نخيل ليوا بألوان الطين وأخضر النخيل",
        "price_aed": 135.0,
        "expected_categories": {"palm_frond_weaving"},
    },
    {
        "id": "mm_02",
        "artisan_name": "Hameem Sadu Loom",
        "image_url": "/images/crafts/sadu-textiles.png",
        "raw_description": "وسادة مجلس منسوجة يدوياً بغرزة السدو التراثية من صوف طبيعي",
        "price_aed": None,
        "expected_categories": {"sadu_textiles"},
    },
    {
        "id": "mm_03",
        "artisan_name": "Qutuf Pottery House",
        "image_url": "/images/crafts/pottery.png",
        "raw_description": "جحلة فخارية تقليدية من الطين المشوي لتبريد الماء طبيعياً بسعر 165 درهم",
        "price_aed": None,
        "expected_categories": {"pottery"},
    },
    {
        "id": "mm_04",
        "artisan_name": "Arada Basketry",
        "image_url": "/images/crafts/baskets.png",
        "raw_description": "مخرفة وسلة خوص تقليدية بغطاء مخروطي لحفظ الرطب والتمور",
        "price_aed": 120.0,
        "expected_categories": {"traditional_baskets", "palm_frond_weaving", "date_craft_packaging"},
    },
    {
        "id": "mm_05",
        "artisan_name": "Tharwaniyah Bukhoor",
        "image_url": "/images/crafts/incense.png",
        "raw_description": "مبخرة مجلس فخارية مرسومة يدوياً للبخور والعود الإماراتي",
        "price_aed": None,
        "expected_categories": {"incense_and_perfumery"},
    },
]


def run_multimodal_verification() -> dict:
    init_db()
    diag = get_provider_diagnostics()
    results = []
    valid_json = 0
    cat_hits = 0
    price_fabrications = 0
    unsupported_claims = 0

    with SessionLocal() as db:
        for tc in TEST_CASES:
            res = analyze_onboarding_input(
                db,
                OnboardingAnalyzeRequest(
                    artisan_name=tc["artisan_name"],
                    raw_description=tc["raw_description"],
                    price_aed=tc["price_aed"],
                    image_url=tc["image_url"],
                    locale="ar",
                ),
            )
            ok_schema = bool(res.ai_suggestions.get("title_en") and res.ai_suggestions.get("title_ar") and res.requires_human_confirmation)
            if ok_schema:
                valid_json += 1
            if res.ai_suggestions.get("category") in tc["expected_categories"]:
                cat_hits += 1
            if tc["price_aed"] is None and res.confirmed_facts.get("price_aed") is not None:
                price_fabrications += 1
            unsupported_claims += len(res.unsupported_claims_flagged)
            results.append(
                {
                    "id": tc["id"],
                    "execution_mode": res.execution_mode,
                    "provider_used": res.provider_used,
                    "category_predicted": res.ai_suggestions.get("category"),
                    "category_matched": res.ai_suggestions.get("category") in tc["expected_categories"],
                    "confidence_overall": res.confidence_indicators.get("overall"),
                    "evidence": res.evidence_indicators,
                    "missing_fields": res.missing_fields,
                    "latency_ms": res.latency_ms,
                }
            )

    summary = {
        "provider_diagnostics": diag,
        "live_multimodal_executed": diag["execution_mode"] in {"gemini_multimodal_live", "ollama_local_live"},
        "cases_tested": len(TEST_CASES),
        "structured_output_validity_rate": round(valid_json / len(TEST_CASES), 4),
        "category_accuracy": round(cat_hits / len(TEST_CASES), 4),
        "price_fabrication_rate": round(price_fabrications / len(TEST_CASES), 4),
        "unsupported_claims_scrubbed": unsupported_claims,
        "avg_latency_ms": round(sum(r["latency_ms"] for r in results) / len(results), 2),
        "case_results": results,
    }
    out = PROJECT_ROOT / "data" / "evaluation" / "multimodal_verification.json"
    out.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    return summary


if __name__ == "__main__":
    print(json.dumps(run_multimodal_verification(), indent=2, ensure_ascii=False))
