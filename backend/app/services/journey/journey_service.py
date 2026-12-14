"""Innovation A: ATHAR Journey — Constrained Cultural Discovery Itinerary Planner."""
from __future__ import annotations

import json
import math
import time
from collections import Counter
from typing import Any, Dict, List, Optional

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.entities import AnalyticsEvent, Artisan, HeritagePassport, PassportStamp, Product, SavedJourney, User
from app.utils.serializers import CATEGORY_LABELS, serialize_artisan, serialize_product


# EXPLICITLY FICTIONAL FESTIVAL PAVILION LAYOUT (Demo Planning Assumptions Only)
# Never claims real geographic coordinates, walking distances, or verified artisan opening hours.
DEMO_FESTIVAL_ZONES: Dict[str, Dict[str, Any]] = {
    "Mezaira'a": {"zone_id": "Z1", "zone_en": "Palm Grove Pavilion (Demo Zone A)", "zone_ar": "جناح واحة النخيل (المنطقة التجريبية أ)", "booth_code": "A-01", "step_free": True},
    "Arada": {"zone_id": "Z1", "zone_en": "Palm Grove Pavilion (Demo Zone A)", "zone_ar": "جناح واحة النخيل (المنطقة التجريبية أ)", "booth_code": "A-04", "step_free": True},
    "Al Mariyah": {"zone_id": "Z1", "zone_en": "Palm Grove Pavilion (Demo Zone A)", "zone_ar": "جناح واحة النخيل (المنطقة التجريبية أ)", "booth_code": "A-07", "step_free": True},
    "Hameem": {"zone_id": "Z2", "zone_en": "Sadu Weavers Court (Demo Zone B)", "zone_ar": "ساحة نسّاجي السدو (المنطقة التجريبية ب)", "booth_code": "B-02", "step_free": True},
    "Kayyah": {"zone_id": "Z2", "zone_en": "Sadu Weavers Court (Demo Zone B)", "zone_ar": "ساحة نسّاجي السدو (المنطقة التجريبية ب)", "booth_code": "B-05", "step_free": True},
    "Qutuf": {"zone_id": "Z3", "zone_en": "Desert Kiln Courtyard (Demo Zone C)", "zone_ar": "فناء الفخار الصحراوي (المنطقة التجريبية ج)", "booth_code": "C-03", "step_free": True},
    "Wazeel": {"zone_id": "Z3", "zone_en": "Desert Kiln Courtyard (Demo Zone C)", "zone_ar": "فناء الفخار الصحراوي (المنطقة التجريبية ج)", "booth_code": "C-06", "step_free": True},
    "Tharwaniyah": {"zone_id": "Z4", "zone_en": "Oasis Hospitality Souk (Demo Zone D)", "zone_ar": "سوق ضيافة الواحة (المنطقة التجريبية د)", "booth_code": "D-01", "step_free": True},
    "Shah": {"zone_id": "Z4", "zone_en": "Oasis Hospitality Souk (Demo Zone D)", "zone_ar": "سوق ضيافة الواحة (المنطقة التجريبية د)", "booth_code": "D-04", "step_free": True},
    "Khannoor": {"zone_id": "Z4", "zone_en": "Oasis Hospitality Souk (Demo Zone D)", "zone_ar": "سوق ضيافة الواحة (المنطقة التجريبية د)", "booth_code": "D-08", "step_free": True},
}

CULTURAL_THEME_MAP: Dict[str, List[str]] = {
    "oasis_palm_heritage": ["palm_frond_weaving", "traditional_baskets", "date_craft_packaging"],
    "bedouin_weaving": ["sadu_textiles"],
    "desert_craftsmanship": ["pottery", "palm_frond_weaving"],
    "emirati_hospitality": ["date_craft_packaging", "incense_and_perfumery", "pottery"],
    "family_gifting": ["handmade_gifts", "cultural_souvenirs", "incense_and_perfumery"],
}

JOURNEY_WEIGHTS = {
    "interest_match": 0.40,
    "cultural_fit": 0.25,
    "budget_efficiency": 0.20,
    "exposure_fairness": 0.15,
}


def _zone_for_artisan(artisan: Artisan) -> Dict[str, Any]:
    if artisan.village in DEMO_FESTIVAL_ZONES:
        return DEMO_FESTIVAL_ZONES[artisan.village]
    return {
        "zone_id": "Z4",
        "zone_en": "Oasis Hospitality Souk (Demo Zone D)",
        "zone_ar": "سوق ضيافة الواحة (المنطقة التجريبية د)",
        "booth_code": f"D-{artisan.id:02d}",
        "step_free": True,
    }


def plan_cultural_journey(
    db: Session,
    available_minutes: int,
    budget_aed: float,
    product_interests: List[str],
    cultural_interests: List[str],
    preferred_stops: int,
    accessibility_step_free: bool = False,
    relaxed_pace: bool = False,
    exclude_artisan_ids: Optional[List[int]] = None,
    user: Optional[User] = None,
) -> Dict[str, Any]:
    """
    Constrained Greedy Cultural Itinerary Optimizer.
    Objective: maximize sum of weighted interest fit + cultural fit + budget efficiency + exposure fairness
    subject to HARD constraints:
      1. Real DB artisans with at least 1 published in-stock/made-to-order product
      2. Cumulative estimated time <= available_minutes (documented synthetic stop/transition model)
      3. Cumulative recommended craft budget <= budget_aed
      4. Number of stops <= preferred_stops
    """
    started = time.perf_counter()
    exclude_set = set(exclude_artisan_ids or [])

    # Documented demo time model (synthetic festival assumptions)
    stop_duration_min = 22 if (relaxed_pace or accessibility_step_free) else 15
    same_zone_walk_min = 4 if not relaxed_pace else 6
    cross_zone_walk_min = 8 if not relaxed_pace else 12

    artisans = (
        db.execute(
            select(Artisan)
            .options(joinedload(Artisan.products), joinedload(Artisan.qr_code))
            .order_by(Artisan.id.asc())
        )
        .scalars()
        .unique()
        .all()
    )

    # Exposure counts from real analytics events (for fairness component)
    view_rows = (
        db.execute(
            select(AnalyticsEvent.artisan_id).where(
                AnalyticsEvent.artisan_id.is_not(None),
                AnalyticsEvent.event_type.in_(["artisan_view", "product_view"]),
            )
        )
        .scalars()
        .all()
    )
    artisan_views = Counter(view_rows)
    avg_views = max(sum(artisan_views.values()) / max(len(artisans), 1), 1.0)

    # Check visitor's existing passport stamps to integrate Passport continuity
    stamped_artisan_ids: set[int] = set()
    if user:
        passport = db.execute(select(HeritagePassport).where(HeritagePassport.user_id == user.id)).scalar_one_or_none()
        if passport:
            stamps = db.execute(select(PassportStamp.artisan_id).where(PassportStamp.passport_id == passport.id)).scalars().all()
            stamped_artisan_ids = set(stamps)

    # Expand cultural interests into target categories
    cultural_target_cats: set[str] = set()
    for theme in cultural_interests:
        cultural_target_cats.update(CULTURAL_THEME_MAP.get(theme, []))
    interest_set = {c.strip().lower() for c in product_interests if c.strip()}

    # Build candidate pool (only participating artisans or labeled demo festival booths with published priced products <= budget)
    # NEVER fabricate synthetic festival booth numbers or walking minutes for non-participating external public businesses!
    candidates: List[Dict[str, Any]] = []
    for art in artisans:
        if art.id in exclude_set:
            continue
        if getattr(art, "listing_type", "demo") == "source_verified_public" and not getattr(art, "is_participating_seller", False):
            continue
        eligible_products = [
            p
            for p in art.products
            if p.is_published and p.availability_status != "out_of_stock" and p.price_aed is not None and p.price_aed <= budget_aed
        ]
        if not eligible_products:
            continue

        zone = _zone_for_artisan(art)
        if accessibility_step_free and not zone.get("step_free", True):
            continue

        # Pick the artisan's best matching signature product under budget
        best_prod = None
        best_prod_score = -1.0
        target_per_stop = budget_aed / max(preferred_stops, 1)

        for p in eligible_products:
            i_match = 1.0 if (interest_set and p.category in interest_set) else (0.55 if not interest_set else 0.25)
            c_match = 1.0 if (cultural_target_cats and p.category in cultural_target_cats) else (0.55 if not cultural_target_cats else 0.30)
            # Budget fit: prefers items close to or below target per-stop allocation
            if p.price_aed <= target_per_stop:
                b_fit = 0.80 + 0.20 * (p.price_aed / max(target_per_stop, 1.0))
            else:
                b_fit = max(0.35, 0.75 * (target_per_stop / max(p.price_aed, 1.0)))
            p_score = 0.50 * i_match + 0.30 * c_match + 0.20 * b_fit
            if p_score > best_prod_score:
                best_prod_score = p_score
                best_prod = p

        if best_prod is None:
            continue

        interest_score = 1.0 if (interest_set and best_prod.category in interest_set) else (0.60 if not interest_set else 0.25)
        cultural_score = 1.0 if (cultural_target_cats and best_prod.category in cultural_target_cats) else (0.60 if not cultural_target_cats else 0.30)
        budget_eff = round(min(1.0, 0.55 + 0.45 * (1.0 - min(best_prod.price_aed / max(budget_aed, 1.0), 1.0))), 4)
        a_views = artisan_views.get(art.id, 0)
        exposure_fair = round(1.0 / (1.0 + math.log1p(a_views / avg_views)), 4)

        base_utility = round(
            JOURNEY_WEIGHTS["interest_match"] * interest_score
            + JOURNEY_WEIGHTS["cultural_fit"] * cultural_score
            + JOURNEY_WEIGHTS["budget_efficiency"] * budget_eff
            + JOURNEY_WEIGHTS["exposure_fairness"] * exposure_fair,
            4,
        )

        candidates.append(
            {
                "artisan": art,
                "featured_product": best_prod,
                "eligible_products": eligible_products,
                "zone": zone,
                "scores": {
                    "interest_match": round(interest_score, 4),
                    "cultural_fit": round(cultural_score, 4),
                    "budget_efficiency": budget_eff,
                    "exposure_fairness": exposure_fair,
                    "utility": base_utility,
                },
                "already_stamped": art.id in stamped_artisan_ids,
            }
        )

    # Greedy constrained itinerary assembly respecting BOTH cumulative time and cumulative budget
    selected: List[Dict[str, Any]] = []
    used_categories: Counter[str] = Counter()
    remaining_time = available_minutes
    remaining_budget = budget_aed
    pool = list(candidates)
    last_zone_id: Optional[str] = None

    while len(selected) < preferred_stops and pool:
        best_idx = None
        best_adj_score = -999.0
        best_step_time = 0
        best_chosen_prod = None

        for idx, cand in enumerate(pool):
            walk_min = 0 if last_zone_id is None else (same_zone_walk_min if cand["zone"]["zone_id"] == last_zone_id else cross_zone_walk_min)
            step_time = stop_duration_min + walk_min
            if step_time > remaining_time:
                continue

            # Find highest-scoring product for this artisan that fits remaining_budget
            fitting_prods = [p for p in cand["eligible_products"] if p.price_aed <= remaining_budget]
            if not fitting_prods:
                continue

            chosen_prod = cand["featured_product"] if cand["featured_product"].price_aed <= remaining_budget else min(fitting_prods, key=lambda x: x.price_aed)

            # Diversity & zone-clustering bonus + uncollected passport stamp slight boost
            cat_penalty = 0.09 * used_categories[chosen_prod.category]
            zone_bonus = 0.05 if (last_zone_id and cand["zone"]["zone_id"] == last_zone_id) else 0.0
            uncollected_bonus = 0.04 if (user and not cand["already_stamped"]) else 0.0
            adj = cand["scores"]["utility"] + zone_bonus + uncollected_bonus - cat_penalty

            if adj > best_adj_score:
                best_adj_score = adj
                best_idx = idx
                best_step_time = step_time
                best_chosen_prod = chosen_prod

        if best_idx is None or best_chosen_prod is None:
            break

        picked = pool.pop(best_idx)
        walk_min = best_step_time - stop_duration_min
        remaining_time -= best_step_time
        remaining_budget = round(remaining_budget - best_chosen_prod.price_aed, 2)
        last_zone_id = picked["zone"]["zone_id"]
        used_categories[best_chosen_prod.category] += 1

        art: Artisan = picked["artisan"]
        cat_en = CATEGORY_LABELS.get(best_chosen_prod.category, {}).get("en", best_chosen_prod.category)
        cat_ar = CATEGORY_LABELS.get(best_chosen_prod.category, {}).get("ar", best_chosen_prod.category)

        reasons_en = [f"specializes in {cat_en} ({art.village} workshop)"]
        reasons_ar = [f"متخصص في {cat_ar} (ورشة {art.village})"]
        if picked["scores"]["exposure_fairness"] >= 0.72:
            reasons_en.append("supports fair discovery across underrepresented Liwa villages")
            reasons_ar.append("يدعم عدالة الظهور لحرفيي قرى ليوا الأقل مشاهدة")
        reasons_en.append(f"suggested piece fits your budget at AED {best_chosen_prod.price_aed:.0f}")
        reasons_ar.append(f"القطعة المقترحة ضمن ميزانيتك بسعر {best_chosen_prod.price_aed:.0f} درهم")
        if user and not picked["already_stamped"]:
            reasons_en.append("unlocks a new Digital Heritage Passport stamp")
            reasons_ar.append("يمنحك ختماً جديداً في جواز التراث الرقمي")

        selected.append(
            {
                "stop_number": len(selected) + 1,
                "artisan": serialize_artisan(art).model_dump(mode="json"),
                "featured_product": serialize_product(best_chosen_prod).model_dump(mode="json"),
                "demo_festival_zone": picked["zone"],
                "estimated_stop_minutes": stop_duration_min,
                "estimated_transition_minutes": walk_min,
                "scores": picked["scores"],
                "already_stamped": picked["already_stamped"],
                "explanation_en": "Selected because this workshop " + ", ".join(reasons_en[:3]) + ".",
                "explanation_ar": "تم اختيار هذه الورشة لأنها " + "، و".join(reasons_ar[:3]) + ".",
                "cultural_highlight_en": art.heritage_story_en or art.bio_en,
                "cultural_highlight_ar": art.heritage_story_ar or art.bio_ar,
            }
        )

    # Alternatives: up to 3 remaining eligible artisans not selected
    pool.sort(key=lambda c: -c["scores"]["utility"])
    alternatives = [
        {
            "artisan": serialize_artisan(c["artisan"]).model_dump(mode="json"),
            "featured_product": serialize_product(c["featured_product"]).model_dump(mode="json"),
            "demo_festival_zone": c["zone"],
            "already_stamped": c["already_stamped"],
            "scores": c["scores"],
        }
        for c in pool[:3]
    ]

    total_time = available_minutes - remaining_time
    total_budget_used = round(budget_aed - remaining_budget, 2)
    uncollected_count = sum(1 for s in selected if not s["already_stamped"])

    title_en = f"Liwa Cultural Craft Journey ({len(selected)} Workshops · {total_time} min)"
    title_ar = f"رحلة استكشاف حرف ليوا ({len(selected)} ورش · {total_time} دقيقة)"

    latency_ms = round((time.perf_counter() - started) * 1000, 2)

    return {
        "title_en": title_en,
        "title_ar": title_ar,
        "objective_weights": JOURNEY_WEIGHTS,
        "constraints_applied": {
            "available_minutes": available_minutes,
            "budget_aed": budget_aed,
            "preferred_stops": preferred_stops,
            "product_interests": list(interest_set),
            "cultural_interests": cultural_interests,
            "accessibility_step_free": accessibility_step_free,
            "relaxed_pace": relaxed_pace,
        },
        "summary": {
            "stops_planned": len(selected),
            "total_estimated_minutes": total_time,
            "remaining_minutes": remaining_time,
            "estimated_craft_budget_aed": total_budget_used,
            "remaining_budget_aed": max(0.0, round(remaining_budget, 2)),
            "new_passport_stamps_available": uncollected_count,
        },
        "demo_layout_disclaimer_en": (
            f"Demo itinerary timing uses documented synthetic festival assumptions ({stop_duration_min} min/stop, "
            f"{same_zone_walk_min}–{cross_zone_walk_min} min between fictional festival zones). "
            "No real walking distances, GPS coordinates, or live booth hours are claimed."
        ),
        "demo_layout_disclaimer_ar": (
            f"تعتمد أوقات الرحلة على افتراضات تجريبية موثّقة لمخطط مهرجان افتراضي ({stop_duration_min} دقيقة لكل ورشة، "
            f"و{same_zone_walk_min}–{cross_zone_walk_min} دقائق للتنقل بين الأجنحة الافتراضية)، ولا تمثل مسافات جغرافية حقيقية."
        ),
        "stops": selected,
        "alternatives": alternatives,
        "latency_ms": latency_ms,
    }


def save_user_journey(db: Session, user: User, journey_payload: Dict[str, Any]) -> SavedJourney:
    summary = journey_payload.get("summary") or {}
    row = SavedJourney(
        user_id=user.id,
        title_en=str(journey_payload.get("title_en") or "My Liwa Craft Journey")[:200],
        title_ar=str(journey_payload.get("title_ar") or "رحلتي في واحة ليوا")[:200],
        preferences_json=json.dumps(journey_payload.get("constraints_applied") or {}, ensure_ascii=False),
        itinerary_json=json.dumps(journey_payload, ensure_ascii=False),
        estimated_minutes=int(summary.get("total_estimated_minutes") or 0),
        estimated_budget_aed=float(summary.get("estimated_craft_budget_aed") or 0.0),
        stops_count=int(summary.get("stops_planned") or 0),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row
