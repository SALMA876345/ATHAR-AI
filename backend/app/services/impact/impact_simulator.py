"""Innovation C: ATHAR Impact — Economic Continuity Scenario Simulator."""
from __future__ import annotations

from typing import Any, Dict, List


PRESET_SCENARIOS: Dict[str, Dict[str, Any]] = {
    "conservative": {
        "label_en": "Conservative Scenario",
        "label_ar": "السيناريو المتحفظ",
        "description_en": "Cautious adoption assumptions: modest QR scanning, low post-festival return, conservative order closure.",
        "description_ar": "افتراضات حذرة: معدل حفظ منخفض وعودة محدودة بعد المهرجان.",
        "params": {
            "festival_visitors": 25000,
            "artisan_discovery_rate": 0.18,
            "artisan_save_rate": 0.12,
            "post_festival_return_rate": 0.15,
            "purchase_inquiry_rate": 0.12,
            "inquiry_to_purchase_conversion": 0.25,
            "avg_order_value_aed": 130.0,
            "participating_artisans": 25,
        },
    },
    "moderate": {
        "label_en": "Moderate Scenario",
        "label_ar": "السيناريو المعتدل",
        "description_en": "Balanced pilot assumptions with active booth QR plaques and Digital Heritage Passport engagement.",
        "description_ar": "افتراضات متوازنة مع تفعيل بطاقات QR وجواز التراث في الأجنحة.",
        "params": {
            "festival_visitors": 40000,
            "artisan_discovery_rate": 0.28,
            "artisan_save_rate": 0.22,
            "post_festival_return_rate": 0.25,
            "purchase_inquiry_rate": 0.18,
            "inquiry_to_purchase_conversion": 0.35,
            "avg_order_value_aed": 165.0,
            "participating_artisans": 35,
        },
    },
    "optimistic": {
        "label_en": "Optimistic Scenario",
        "label_ar": "السيناريو المتفائل",
        "description_en": "High institutional adoption across Al Dhafra festivals with corporate/Eid gifting re-engagement.",
        "description_ar": "تبنٍ واسع عبر مهرجانات الظفرة مع عودة الطلبات في مواسم العيد والهدايا.",
        "params": {
            "festival_visitors": 65000,
            "artisan_discovery_rate": 0.38,
            "artisan_save_rate": 0.32,
            "post_festival_return_rate": 0.35,
            "purchase_inquiry_rate": 0.24,
            "inquiry_to_purchase_conversion": 0.45,
            "avg_order_value_aed": 210.0,
            "participating_artisans": 50,
        },
    },
}


def _compute_core(p: Dict[str, float]) -> Dict[str, float]:
    """
    Transparent, zero-double-counting economic continuity formulas.
    All rates are bounded in [0, 1].
    Scenario A (Festival-Only): only immediate on-site booth inquiries occur (modeled at 50% of digital inquiry propensity
      because visitors have limited time/luggage on-site and lose contact afterward).
    Scenario B (With ATHAR Digital Continuity):
      - Retains the exact same on-site inquiries as Scenario A.
      - Computes saved relationships ONLY from the disjoint remaining discoverers who did NOT already inquire on-site
        (prevents double-counting!).
      - Computes post-festival return visits -> post-festival inquiries -> hypothetical completed purchases.
    """
    visitors = max(1.0, float(p["festival_visitors"]))
    disc_r = min(max(float(p["artisan_discovery_rate"]), 0.0), 1.0)
    save_r = min(max(float(p["artisan_save_rate"]), 0.0), 1.0)
    ret_r = min(max(float(p["post_festival_return_rate"]), 0.0), 1.0)
    inq_r = min(max(float(p["purchase_inquiry_rate"]), 0.0), 1.0)
    conv_r = min(max(float(p["inquiry_to_purchase_conversion"]), 0.0), 1.0)
    aov = max(1.0, float(p["avg_order_value_aed"]))
    artisans = max(1.0, float(p["participating_artisans"]))

    # Shared top-of-funnel physical festival discoveries
    discoveries = visitors * disc_r

    # Scenario A: Festival-only (no digital continuity after booth visit)
    onsite_inquiry_rate = min(1.0, inq_r * 0.50)
    inquiries_a = discoveries * onsite_inquiry_rate
    purchases_a = inquiries_a * conv_r
    value_a = purchases_a * aov

    # Scenario B: ATHAR Digital Continuity — strictly disjoint cohort for post-festival funnel
    remaining_non_inquirers = max(0.0, discoveries - inquiries_a)
    saved_relationships = remaining_non_inquirers * save_r
    repeat_engagement = saved_relationships * ret_r
    post_festival_inquiries = repeat_engagement * inq_r

    total_inquiries_b = inquiries_a + post_festival_inquiries
    purchases_b = total_inquiries_b * conv_r
    value_b = purchases_b * aov

    inc_inquiries = post_festival_inquiries
    inc_purchases = purchases_b - purchases_a
    inc_value = value_b - value_a
    uplift_pct = (inc_value / value_a * 100.0) if value_a > 0 else 0.0

    return {
        "discoveries": round(discoveries, 1),
        "saved_relationships_a": 0.0,
        "saved_relationships_b": round(saved_relationships, 1),
        "repeat_engagement_a": 0.0,
        "repeat_engagement_b": round(repeat_engagement, 1),
        "inquiries_a": round(inquiries_a, 1),
        "inquiries_b": round(total_inquiries_b, 1),
        "purchases_a": round(purchases_a, 1),
        "purchases_b": round(purchases_b, 1),
        "value_a_aed": round(value_a, 2),
        "value_b_aed": round(value_b, 2),
        "incremental_inquiries": round(inc_inquiries, 1),
        "incremental_purchases": round(inc_purchases, 1),
        "incremental_value_aed": round(inc_value, 2),
        "per_artisan_value_a_aed": round(value_a / artisans, 2),
        "per_artisan_value_b_aed": round(value_b / artisans, 2),
        "per_artisan_incremental_aed": round(inc_value / artisans, 2),
        "hypothetical_uplift_pct": round(uplift_pct, 1),
    }


def run_economic_continuity_simulation(params: Dict[str, float]) -> Dict[str, Any]:
    base = _compute_core(params)

    # Sensitivity analysis: vary each adjustable lever by -20% and +20% (clamped to valid bounds)
    levers = [
        ("artisan_save_rate", "Artisan Save Rate (QR / Storefront)", "معدل حفظ الحرفيين"),
        ("post_festival_return_rate", "Post-Festival Return Rate", "معدل العودة بعد المهرجان"),
        ("purchase_inquiry_rate", "Purchase Inquiry Rate", "معدل استفسارات الشراء"),
        ("inquiry_to_purchase_conversion", "Assumed Inquiry-to-Purchase Conversion", "معدل تحول الاستفسار إلى شراء افتراضي"),
        ("avg_order_value_aed", "Hypothetical Avg Order Value (AED)", "متوسط قيمة الطلب الافتراضي"),
        ("artisan_discovery_rate", "Festival Artisan Discovery Rate", "معدل اكتشاف الحرفيين في المهرجان"),
    ]

    sensitivity: List[Dict[str, Any]] = []
    for key, label_en, label_ar in levers:
        val = float(params[key])
        is_rate = key != "avg_order_value_aed"
        low_val = max(0.01, val * 0.80)
        high_val = min(1.0, val * 1.20) if is_rate else val * 1.20

        p_low = dict(params, **{key: low_val})
        p_high = dict(params, **{key: high_val})
        res_low = _compute_core(p_low)["incremental_value_aed"]
        res_high = _compute_core(p_high)["incremental_value_aed"]
        swing = round(res_high - res_low, 2)

        sensitivity.append(
            {
                "parameter": key,
                "label_en": label_en,
                "label_ar": label_ar,
                "low_incremental_aed": res_low,
                "base_incremental_aed": base["incremental_value_aed"],
                "high_incremental_aed": res_high,
                "swing_aed": swing,
            }
        )

    sensitivity.sort(key=lambda x: -x["swing_aed"])

    # Precompute all 3 benchmark presets for side-by-side reference
    presets_summary = {
        k: {
            "label_en": v["label_en"],
            "label_ar": v["label_ar"],
            "description_en": v["description_en"],
            "description_ar": v["description_ar"],
            "params": v["params"],
            "results": _compute_core(v["params"]),
        }
        for k, v in PRESET_SCENARIOS.items()
    }

    return {
        "is_hypothetical_projection": True,
        "simulation_disclaimer_en": (
            "HYPOTHETICAL SCENARIO PROJECTION — NOT ACTUAL TRANSACTIONS: All outputs below are deterministic mathematical "
            "projections derived solely from your selected assumptions. They do not represent proven revenue or actual "
            "completed sales in ATHAR AI. See Organizer Analytics for real recorded application events."
        ),
        "simulation_disclaimer_ar": (
            "توقعات سيناريو افتراضي — وليست معاملات فعلية: جميع الأرقام أدناه هي حسابات رياضية افتراضية ناتجة عن "
            "الافتراضات المختارة فقط، ولا تمثل مبيعات حقيقية أو أرباحاً محققة. راجع لوحة التحليلات للأحداث المسجلة فعلياً."
        ),
        "inputs": params,
        "scenario_a_festival_only": {
            "label_en": "Scenario A: Festival-Only Engagement",
            "label_ar": "السيناريو أ: التفاعل خلال المهرجان فقط",
            "discoveries": base["discoveries"],
            "saved_relationships": base["saved_relationships_a"],
            "repeat_engagement": base["repeat_engagement_a"],
            "purchase_inquiries": base["inquiries_a"],
            "hypothetical_purchases": base["purchases_a"],
            "hypothetical_economic_value_aed": base["value_a_aed"],
            "per_artisan_hypothetical_value_aed": base["per_artisan_value_a_aed"],
        },
        "scenario_b_athar_continuity": {
            "label_en": "Scenario B: With ATHAR Digital Continuity",
            "label_ar": "السيناريو ب: مع الاستمرارية الرقمية عبر أثر",
            "discoveries": base["discoveries"],
            "saved_relationships": base["saved_relationships_b"],
            "repeat_engagement": base["repeat_engagement_b"],
            "purchase_inquiries": base["inquiries_b"],
            "hypothetical_purchases": base["purchases_b"],
            "hypothetical_economic_value_aed": base["value_b_aed"],
            "per_artisan_hypothetical_value_aed": base["per_artisan_value_b_aed"],
        },
        "incremental_opportunity": {
            "additional_saved_relationships": base["saved_relationships_b"],
            "additional_repeat_visits": base["repeat_engagement_b"],
            "additional_purchase_inquiries": base["incremental_inquiries"],
            "additional_hypothetical_purchases": base["incremental_purchases"],
            "additional_hypothetical_value_aed": base["incremental_value_aed"],
            "per_artisan_incremental_value_aed": base["per_artisan_incremental_aed"],
            "hypothetical_uplift_percent": base["hypothetical_uplift_pct"],
        },
        "sensitivity_analysis": sensitivity,
        "presets": presets_summary,
    }
