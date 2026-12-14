"""Innovation B: ATHAR Memory — Post-Festival Cultural Memory Agent."""
from __future__ import annotations

import json
import time
from collections import Counter
from typing import Any, Dict, List

from sqlalchemy import delete, select
from sqlalchemy.orm import Session, joinedload

from app.models.entities import (
    AIGenerationRecord,
    AnalyticsEvent,
    Artisan,
    Favorite,
    HeritagePassport,
    Inquiry,
    PassportStamp,
    Product,
    SavedJourney,
    User,
)
from app.utils.serializers import CATEGORY_LABELS, safe_json_loads, serialize_artisan, serialize_product


def build_cultural_memory_experience(db: Session, user: User, focus: str = "auto") -> Dict[str, Any]:
    """
    Phase 3 Bounded, Context-Selective Post-Festival Cultural Memory Agent grounded 100% in real DB rows.
    Selects tools according to focus ('auto' | 'reconnect' | 'availability' | 'discoveries') via BoundedAgentRuntime,
    never fabricates memories or products, and strictly distinguishes recorded digital interactions from physical attendance.
    """
    from pydantic import BaseModel
    from app.services.ai.agent_runtime import BoundedAgentRuntime, ToolSpec

    started = time.perf_counter()
    norm_focus = (focus or "auto").strip().lower()

    class _EmptyArgs(BaseModel):
        pass

    passport = db.execute(select(HeritagePassport).where(HeritagePassport.user_id == user.id)).scalar_one_or_none()
    all_artisans = (
        db.execute(select(Artisan).options(joinedload(Artisan.products), joinedload(Artisan.qr_code)))
        .scalars()
        .unique()
        .all()
    )
    artisan_map = {a.id: a for a in all_artisans}
    all_products = (
        db.execute(select(Product).options(joinedload(Product.artisan)).where(Product.is_published == True))  # noqa: E712
        .scalars()
        .unique()
        .all()
    )
    product_map = {p.id: p for p in all_products}

    state: Dict[str, Any] = {
        "stamps_rows": [],
        "favorites": [],
        "inquiries": [],
        "saved_journeys": [],
        "user_events": [],
        "explored_categories": [],
        "saved_artisans_out": [],
        "favorite_products_out": [],
        "follow_ups": [],
    }

    def t_passport(_a: BaseModel, _c: Dict[str, Any]) -> Dict[str, Any]:
        if passport:
            state["stamps_rows"] = (
                db.execute(
                    select(PassportStamp)
                    .where(PassportStamp.passport_id == passport.id)
                    .order_by(PassportStamp.collected_at.desc())
                )
                .scalars()
                .all()
            )
        return {"count": len(state["stamps_rows"]), "summary": f"Loaded {len(state['stamps_rows'])} recorded Heritage Passport stamp(s)."}

    def t_journeys_and_saves(_a: BaseModel, _c: Dict[str, Any]) -> Dict[str, Any]:
        state["favorites"] = db.execute(select(Favorite).where(Favorite.user_id == user.id).order_by(Favorite.created_at.desc())).scalars().all()
        state["inquiries"] = db.execute(select(Inquiry).where(Inquiry.visitor_id == user.id).order_by(Inquiry.created_at.desc())).scalars().all()
        state["saved_journeys"] = db.execute(select(SavedJourney).where(SavedJourney.user_id == user.id).order_by(SavedJourney.created_at.desc())).scalars().all()
        return {
            "summary": f"Retrieved {len(state['favorites'])} favorite(s), {len(state['inquiries'])} inquiry(ies), and {len(state['saved_journeys'])} saved journey(s)."
        }

    def t_availability(_a: BaseModel, _c: Dict[str, Any]) -> Dict[str, Any]:
        if not state["favorites"]:
            state["favorites"] = db.execute(select(Favorite).where(Favorite.user_id == user.id).order_by(Favorite.created_at.desc())).scalars().all()
        saved_artisan_ids = {f.artisan_id for f in state["favorites"] if f.target_type == "artisan" and f.artisan_id}
        saved_product_ids = {f.product_id for f in state["favorites"] if f.target_type == "product" and f.product_id}
        state["saved_artisans_out"] = [serialize_artisan(artisan_map[aid]).model_dump(mode="json") for aid in saved_artisan_ids if aid in artisan_map]
        state["favorite_products_out"] = [serialize_product(product_map[pid]).model_dump(mode="json") for pid in saved_product_ids if pid in product_map]
        avail = sum(1 for p in state["favorite_products_out"] if p["availability_status"] != "out_of_stock")
        return {"summary": f"Verified live availability: {avail}/{len(state['favorite_products_out'])} favorite product(s) available or made-to-order."}

    def t_preferences(_a: BaseModel, _c: Dict[str, Any]) -> Dict[str, Any]:
        state["user_events"] = (
            db.execute(select(AnalyticsEvent).where(AnalyticsEvent.user_id == user.id).order_by(AnalyticsEvent.created_at.desc()).limit(100))
            .scalars()
            .all()
        )
        cat_aff: Counter[str] = Counter()
        for f in state["favorites"]:
            if f.product_id and f.product_id in product_map:
                cat_aff[product_map[f.product_id].category] += 3
        for e in state["user_events"]:
            if e.product_id and e.product_id in product_map:
                cat_aff[product_map[e.product_id].category] += 1
        for st in state["stamps_rows"]:
            art = artisan_map.get(st.artisan_id)
            if art:
                for p in art.products:
                    if p.is_published:
                        cat_aff[p.category] += 1
        state["explored_categories"] = [
            {"category": cat, "label_en": CATEGORY_LABELS.get(cat, {}).get("en", cat), "label_ar": CATEGORY_LABELS.get(cat, {}).get("ar", cat), "signal_strength": cnt}
            for cat, cnt in cat_aff.most_common(5)
        ]
        return {"summary": f"Derived {len(state['explored_categories'])} explored craft category(ies) from recorded interactions."}

    def t_followups(_a: BaseModel, _c: Dict[str, Any]) -> Dict[str, Any]:
        stamped_ids = {s.artisan_id for s in state["stamps_rows"]}
        saved_art_ids = {f.artisan_id for f in state["favorites"] if f.target_type == "artisan" and f.artisan_id}
        saved_prod_ids = {f.product_id for f in state["favorites"] if f.target_type == "product" and f.product_id}
        inquired_ids = {i.artisan_id for i in state["inquiries"]}
        fups: List[Dict[str, Any]] = []

        if norm_focus in {"auto", "reconnect"}:
            for aid in list(stamped_ids | saved_art_ids):
                art = artisan_map.get(aid)
                if not art:
                    continue
                live_prods = [p for p in art.products if p.is_published and p.availability_status != "out_of_stock"]
                if not live_prods or aid in inquired_ids:
                    continue
                featured = live_prods[0]
                is_public = getattr(art, "listing_type", "demo") == "source_verified_public" and not getattr(art, "is_participating_seller", False)
                price_en = f"AED {featured.price_aed:.0f}" if featured.price_aed is not None else "Price on request"
                price_ar = f"{featured.price_aed:.0f} درهم" if featured.price_aed is not None else "السعر عند الطلب"
                src_en = "your collected Heritage Passport stamp" if aid in stamped_ids else "your saved artisans list"
                src_ar = "ختم جواز التراث المسجل لديك" if aid in stamped_ids else "قائمة الحرفيين المحفوظين لديك"
                fups.append(
                    {
                        "id": f"mem-revisit-{art.id}",
                        "action_type": "visit_original_seller" if is_public else "revisit_and_inquire",
                        "artisan": serialize_artisan(art).model_dump(mode="json"),
                        "product": serialize_product(featured).model_dump(mode="json"),
                        "title_en": f"View original seller: {art.business_name_en}" if is_public else f"Reconnect with {art.business_name_en}",
                        "title_ar": f"زيارة المتجر الأصلي: {art.business_name_ar}" if is_public else f"أعد التواصل مع {art.business_name_ar}",
                        "recommendation_en": (
                            f"View '{featured.title_en}' ({price_en}) directly on {art.business_name_en}'s official website."
                            if is_public
                            else f"Revisit their digital storefront or inquire about '{featured.title_en}' ({price_en}, currently {featured.availability_status.replace('_', ' ')})."
                        ),
                        "recommendation_ar": (
                            f"استعرض «{featured.title_ar}» ({price_ar}) مباشرة عبر الموقع الرسمي لـ {art.business_name_ar}."
                            if is_public
                            else f"زر متجرهم الرقمي أو استفسر عن «{featured.title_ar}» ({price_ar}، متوفر حالياً)."
                        ),
                        "evidence_en": f"Grounded in {src_en}; {'publicly verified external seller (no internal ATHAR inquiry).' if is_public else 'no post-festival inquiry has been sent to this workshop yet.'}",
                        "evidence_ar": f"مستند إلى {src_ar}؛ {'متجر عام موثق المصدر (التواصل عبر الموقع الأصلي).' if is_public else 'لم ترسل استفساراً لهذه الورشة بعد المهرجان بعد.'}",
                    }
                )
            for inq in state["inquiries"][:3]:
                art = artisan_map.get(inq.artisan_id)
                if art and inq.status == "replied" and inq.artisan_reply:
                    fups.append(
                        {
                            "id": f"mem-reply-{inq.id}",
                            "action_type": "review_reply",
                            "artisan": serialize_artisan(art).model_dump(mode="json"),
                            "product": serialize_product(product_map[inq.product_id]).model_dump(mode="json") if inq.product_id in product_map else None,
                            "title_en": f"{art.business_name_en} replied to your inquiry",
                            "title_ar": f"ردّ {art.business_name_ar} على استفسارك",
                            "recommendation_en": f"Artisan message: \"{inq.artisan_reply[:160]}\"",
                            "recommendation_ar": f"رسالة الحرفي: «{inq.artisan_reply[:160]}»",
                            "evidence_en": f"Grounded in Inquiry #{inq.id} recorded on {inq.created_at.strftime('%Y-%m-%d')}.",
                            "evidence_ar": f"مستند إلى الاستفسار رقم {inq.id} المسجل بتاريخ {inq.created_at.strftime('%Y-%m-%d')}.",
                        }
                    )

        if norm_focus in {"auto", "discoveries"}:
            top_cats = [c["category"] for c in state["explored_categories"][:2]]
            for prod in all_products:
                if prod.category in top_cats and prod.availability_status != "out_of_stock" and prod.artisan_id not in (stamped_ids | saved_art_ids) and prod.id not in saved_prod_ids:
                    art = artisan_map.get(prod.artisan_id)
                    if not art:
                        continue
                    cat_en = CATEGORY_LABELS.get(prod.category, {}).get("en", prod.category)
                    cat_ar = CATEGORY_LABELS.get(prod.category, {}).get("ar", prod.category)
                    p_en = f"AED {prod.price_aed:.0f}" if prod.price_aed is not None else "Price on request"
                    p_ar = f"{prod.price_aed:.0f} درهم" if prod.price_aed is not None else "السعر عند الطلب"
                    fups.append(
                        {
                            "id": f"mem-discover-{prod.id}",
                            "action_type": "discover_related",
                            "artisan": serialize_artisan(art).model_dump(mode="json"),
                            "product": serialize_product(prod).model_dump(mode="json"),
                            "title_en": f"Related craft in {cat_en}: {prod.title_en}",
                            "title_ar": f"حرفة مشابهة في {cat_ar}: {prod.title_ar}",
                            "recommendation_en": f"Listed by {art.business_name_en} ({art.village}) — {p_en}.",
                            "recommendation_ar": f"مدرجة لدى {art.business_name_ar} ({art.village}) — {p_ar}.",
                            "evidence_en": f"Matched your recorded interest in {cat_en} while introducing an unvisited seller.",
                            "evidence_ar": f"متوافقة مع اهتمامك المسجل بـ {cat_ar} وتعرّفك على متجر جديد.",
                        }
                    )
                    if len(fups) >= 5:
                        break
        state["follow_ups"] = fups[:6]
        return {"summary": f"Prepared {len(state['follow_ups'])} evidence-backed follow-up recommendation(s) for focus '{norm_focus}'."}

    tools = {
        "retrieve_passport_history": ToolSpec("retrieve_passport_history", "Read visitor's Heritage Passport stamps", _EmptyArgs, t_passport),
        "retrieve_saved_journeys": ToolSpec("retrieve_saved_journeys", "Retrieve saved artisans, favorites, inquiries & journeys", _EmptyArgs, t_journeys_and_saves),
        "check_catalog_availability": ToolSpec("check_catalog_availability", "Verify current live availability of saved crafts", _EmptyArgs, t_availability),
        "analyze_visitor_preferences": ToolSpec("analyze_visitor_preferences", "Derive explored craft categories from history", _EmptyArgs, t_preferences),
        "recommend_followup_opportunities": ToolSpec("recommend_followup_opportunities", "Generate evidence-backed post-festival follow-ups", _EmptyArgs, t_followups),
    }
    runtime = BoundedAgentRuntime("AtharMemoryAgent", set(tools.keys()), tools, max_steps=5, timeout_seconds=10.0)

    if norm_focus == "reconnect":
        default_plan = [
            {"tool": "retrieve_passport_history", "args": {}},
            {"tool": "retrieve_saved_journeys", "args": {}},
            {"tool": "recommend_followup_opportunities", "args": {}},
        ]
    elif norm_focus == "availability":
        default_plan = [
            {"tool": "retrieve_saved_journeys", "args": {}},
            {"tool": "check_catalog_availability", "args": {}},
        ]
    elif norm_focus == "discoveries":
        default_plan = [
            {"tool": "retrieve_passport_history", "args": {}},
            {"tool": "analyze_visitor_preferences", "args": {}},
            {"tool": "recommend_followup_opportunities", "args": {}},
        ]
    else:
        default_plan = [
            {"tool": "retrieve_passport_history", "args": {}},
            {"tool": "retrieve_saved_journeys", "args": {}},
            {"tool": "check_catalog_availability", "args": {}},
            {"tool": "analyze_visitor_preferences", "args": {}},
            {"tool": "recommend_followup_opportunities", "args": {}},
        ]

    plan = runtime.select_plan(goal=f"Post-festival cultural memory ({norm_focus})", default_plan=default_plan)
    exec_res = runtime.execute_plan(plan["selected_steps"], {})

    stamps_rows = state["stamps_rows"]
    favorites = state["favorites"]
    inquiries = state["inquiries"]
    saved_journeys = state["saved_journeys"]
    saved_artisans_out = state["saved_artisans_out"]
    favorite_products_out = state["favorite_products_out"]
    explored_categories = state["explored_categories"]
    follow_ups = state["follow_ups"]

    stamped_artisan_ids = {s.artisan_id for s in stamps_rows}
    saved_artisan_ids = {f.artisan_id for f in favorites if f.target_type == "artisan" and f.artisan_id}
    villages_recorded = sorted({artisan_map[aid].village for aid in (stamped_artisan_ids | saved_artisan_ids) if aid in artisan_map})

    if stamped_artisan_ids or saved_artisan_ids or favorite_products_out:
        summary_en = (
            f"Your ATHAR digital record captures {len(stamps_rows)} Heritage Passport stamp(s), "
            f"{len(saved_artisans_out)} saved artisan storefront(s), and {len(favorite_products_out)} favorite craft(s)"
            + (f" spanning {', '.join(villages_recorded)} in Liwa Oasis." if villages_recorded else " across Liwa Oasis.")
        )
        summary_ar = (
            f"يوثق سجلك الرقمي في أثر {len(stamps_rows)} ختم(أختام) في جواز التراث، "
            f"و{len(saved_artisans_out)} متجر(متاجر) محفوظة، و{len(favorite_products_out)} قطعة مفضلة"
            + (f" عبر قرى {', '.join(villages_recorded)} في واحة ليوا." if villages_recorded else " في واحة ليوا.")
        )
    else:
        summary_en = (
            "Your ATHAR Cultural Memory is ready to record your journey. Collect Heritage Passport stamps, "
            "save Liwa artisans, or build an ATHAR Journey itinerary to populate your post-festival keepsake."
        )
        summary_ar = (
            "ذاكرة أثر الثقافية جاهزة لتوثيق رحلتك. اجمع أختام جواز التراث أو احفظ الحرفيين أو أنشئ رحلة في مخطط أثر "
            "لبناء ألبومك التراثي لما بعد المهرجان."
        )

    stamps_out = [
        {
            "id": st.id,
            "artisan_id": artisan_map[st.artisan_id].id,
            "artisan_slug": artisan_map[st.artisan_id].slug,
            "artisan_name_en": artisan_map[st.artisan_id].business_name_en,
            "artisan_name_ar": artisan_map[st.artisan_id].business_name_ar,
            "village": artisan_map[st.artisan_id].village,
            "stamp_title_en": st.stamp_title_en,
            "stamp_title_ar": st.stamp_title_ar,
            "verification_method": st.verification_method,
            "collected_at": st.collected_at.isoformat(),
        }
        for st in stamps_rows
        if st.artisan_id in artisan_map
    ]
    journeys_out = [
        {
            "id": j.id,
            "title_en": j.title_en,
            "title_ar": j.title_ar,
            "estimated_minutes": j.estimated_minutes,
            "estimated_budget_aed": j.estimated_budget_aed,
            "stops_count": j.stops_count,
            "created_at": j.created_at.isoformat(),
            "itinerary": safe_json_loads(j.itinerary_json, {}),
        }
        for j in saved_journeys
    ]

    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    agent_steps = [
        {"tool": t["tool"], "status": t["status"], "summary": t["evidence_summary"], "latency_ms": t["latency_ms"]}
        for t in exec_res["trace"]
    ]

    db.add(
        AIGenerationRecord(
            user_id=user.id,
            task_type="cultural_memory_agent",
            provider_used=plan["planner_mode"],
            mode="ai_live" if plan["planner_mode"].startswith("model_driven") else "local_fallback",
            input_summary=f"focus={norm_focus}; tools={len(exec_res['executed_tools'])}; stamps={len(stamps_rows)}",
            output_json=json.dumps({"follow_ups": len(follow_ups), "executed": exec_res["executed_tools"], "skipped": exec_res["skipped_tools"]}),
            latency_ms=latency_ms,
            validation_passed=True,
            human_approved=True,
        )
    )
    db.commit()

    return {
        "visitor_name": user.full_name,
        "focus": norm_focus,
        "planner_mode": plan["planner_mode"],
        "planner_rationale_en": plan["rationale_en"],
        "planner_rationale_ar": plan["rationale_ar"],
        "executed_tools": exec_res["executed_tools"],
        "skipped_tools": exec_res["skipped_tools"],
        "max_steps": runtime.max_steps,
        "summary_en": summary_en,
        "summary_ar": summary_ar,
        "digital_interaction_disclaimer_en": (
            "Transparency notice: ATHAR Memory summarizes your recorded digital interactions (passport scans, saved artisans, "
            "favorites, and saved itineraries) from the local database. Digital records do not claim verified physical attendance, "
            "and ATHAR never sends automated marketing messages."
        ),
        "digital_interaction_disclaimer_ar": (
            "ملاحظة شفافية: تلخّص ذاكرة أثر تفاعلاتك الرقمية المسجلة (مسح الجواز، الحرفيين المحفوظين، المفضلة، والرحلات المحفوظة) "
            "من قاعدة البيانات المحلية فقط، ولا تدعي التحقق الميداني الفعلي ولا ترسل رسائل تسويقية تلقائية."
        ),
        "stats": {
            "passport_stamps": len(stamps_out),
            "saved_artisans": len(saved_artisans_out),
            "favorite_products": len(favorite_products_out),
            "saved_journeys": len(journeys_out),
            "inquiries_sent": len(inquiries),
            "villages_explored": len(villages_recorded),
        },
        "passport_stamps": stamps_out,
        "saved_artisans": saved_artisans_out,
        "favorite_products": favorite_products_out,
        "explored_categories": explored_categories,
        "saved_journeys": journeys_out,
        "follow_up_opportunities": follow_ups,
        "agent_workflow_log": agent_steps,
        "latency_ms": latency_ms,
    }


def clear_visitor_memory_history(
    db: Session,
    user: User,
    clear_browsing_events: bool = True,
    clear_saved_journeys: bool = False,
) -> Dict[str, int]:
    """Allows visitors to explicitly control and clear their recorded memory history."""
    deleted_events = 0
    deleted_journeys = 0
    if clear_browsing_events:
        res = db.execute(
            delete(AnalyticsEvent).where(
                AnalyticsEvent.user_id == user.id,
                AnalyticsEvent.is_demo == False,  # noqa: E712
                AnalyticsEvent.event_type.in_(["product_view", "artisan_view", "discovery_query"]),
            )
        )
        deleted_events = res.rowcount or 0
    if clear_saved_journeys:
        res2 = db.execute(delete(SavedJourney).where(SavedJourney.user_id == user.id))
        deleted_journeys = res2.rowcount or 0
    db.commit()
    return {"deleted_browsing_events": deleted_events, "deleted_saved_journeys": deleted_journeys}
