from __future__ import annotations

import json
import time
from collections import Counter
from typing import Any, Dict, List

from fastapi import HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import AIGenerationRecord, AnalyticsEvent, Artisan, Inquiry, Product
from app.security.sanitizer import sanitize_untrusted_text
from app.services.ai.agent_runtime import BoundedAgentRuntime, ToolSpec
from app.utils.serializers import CATEGORY_LABELS, safe_json_loads


FORBIDDEN_AUTONOMOUS_FIELDS = {"price_aed", "artisan_id", "id", "is_demo", "slug"}
ALLOWED_DRAFT_FIELDS = {
    "description_en",
    "description_ar",
    "cultural_story_en",
    "cultural_story_ar",
    "materials_en",
    "materials_ar",
    "tags",
}


class EmptyToolArgs(BaseModel):
    pass


class DemandArgs(BaseModel):
    limit: int = 40


def _build_artisan_agent_runtime() -> BoundedAgentRuntime:
    def tool_get_artisan_profile(_args: BaseModel, ctx: Dict[str, Any]) -> Dict[str, Any]:
        art: Artisan = ctx["artisan"]
        return {
            "artisan_id": art.id,
            "village": art.village,
            "specialty": art.craft_specialty_en,
            "summary": f"Loaded profile for {art.business_name_en} ({art.village}, specialty: {art.craft_specialty_en}).",
        }

    def tool_inspect_published_products(_args: BaseModel, ctx: Dict[str, Any]) -> Dict[str, Any]:
        db: Session = ctx["db"]
        art: Artisan = ctx["artisan"]
        products = (
            db.execute(select(Product).where(Product.artisan_id == art.id).order_by(Product.created_at.desc()))
            .scalars()
            .all()
        )
        ctx["products"] = products
        return {
            "count": len(products),
            "summary": f"Inspected {len(products)} storefront product(s) for bilingual completeness and heritage stories.",
        }

    def tool_analyze_product_visibility(_args: BaseModel, ctx: Dict[str, Any]) -> Dict[str, Any]:
        db: Session = ctx["db"]
        art: Artisan = ctx["artisan"]
        products: List[Product] = ctx.get("products") or (
            db.execute(select(Product).where(Product.artisan_id == art.id)).scalars().all()
        )
        ctx["products"] = products
        view_rows = (
            db.execute(
                select(AnalyticsEvent.product_id).where(
                    AnalyticsEvent.artisan_id == art.id,
                    AnalyticsEvent.event_type == "product_view",
                )
            )
            .scalars()
            .all()
        )
        vc = Counter(view_rows)
        avg = (sum(vc.values()) / max(len(products), 1)) if products else 0.0
        ctx["view_counts"] = vc
        ctx["avg_views"] = avg
        return {
            "total_views": sum(vc.values()),
            "avg_views": round(avg, 2),
            "summary": f"Analyzed {sum(vc.values())} product view event(s) (avg {avg:.1f} views/product).",
        }

    def tool_inspect_unanswered_inquiries(_args: BaseModel, ctx: Dict[str, Any]) -> Dict[str, Any]:
        db: Session = ctx["db"]
        art: Artisan = ctx["artisan"]
        open_inqs = (
            db.execute(
                select(Inquiry).where(
                    Inquiry.artisan_id == art.id,
                    Inquiry.status.in_(["new", "reviewed"]),
                )
            )
            .scalars()
            .all()
        )
        ctx["open_inquiries"] = open_inqs
        return {
            "open_count": len(open_inqs),
            "summary": f"Found {len(open_inqs)} open visitor inquiry(ies) awaiting artisan reply.",
        }

    def tool_analyze_visitor_preferences(args: BaseModel, ctx: Dict[str, Any]) -> Dict[str, Any]:
        db: Session = ctx["db"]
        lim = getattr(args, "limit", 40)
        recent = (
            db.execute(
                select(AnalyticsEvent)
                .where(AnalyticsEvent.event_type == "discovery_query")
                .order_by(AnalyticsEvent.created_at.desc())
                .limit(lim)
            )
            .scalars()
            .all()
        )
        ar_count = sum(1 for q in recent if q.locale == "ar")
        ctx["recent_queries"] = recent
        ctx["bilingual_ar_queries"] = ar_count
        return {
            "total_queries": len(recent),
            "arabic_queries": ar_count,
            "summary": f"Analyzed {len(recent)} recent visitor discovery queries ({ar_count} Arabic sessions).",
        }

    def tool_generate_draft_improvements(_args: BaseModel, ctx: Dict[str, Any]) -> Dict[str, Any]:
        art: Artisan = ctx["artisan"]
        products: List[Product] = ctx.get("products") or []
        vc: Counter = ctx.get("view_counts") or Counter()
        avg_views: float = ctx.get("avg_views", 0.0)
        drafts: List[Dict[str, Any]] = []

        for p in products:
            tags = safe_json_loads(p.tags_json, [])
            cat_en = CATEGORY_LABELS.get(p.category, {}).get("en", p.category)
            cat_ar = CATEGORY_LABELS.get(p.category, {}).get("ar", p.category)

            if len((p.cultural_story_en or "").strip()) < 40 or len((p.cultural_story_ar or "").strip()) < 30:
                draft_story_en = (
                    p.cultural_story_en.strip()
                    if len((p.cultural_story_en or "").strip()) >= 40
                    else f"Crafted in {art.village}, Liwa Oasis as part of {art.business_name_en}'s {cat_en.lower()} practice. [Artisan: customize with your personal craft memory before saving.]"
                )
                draft_story_ar = (
                    p.cultural_story_ar.strip()
                    if len((p.cultural_story_ar or "").strip()) >= 30
                    else f"قطعة من {cat_ar} أُعدّت في {art.village} بواحة ليوا ضمن أعمال {art.business_name_ar}. [يرجى إضافة قصتك الخاصة قبل الاعتماد.]"
                )
                drafts.append(
                    {
                        "id": f"opp-story-{p.id}",
                        "priority": "medium",
                        "type": "missing_cultural_story",
                        "product_id": p.id,
                        "product_title_en": p.title_en,
                        "product_title_ar": p.title_ar,
                        "title_en": f"Add bilingual heritage story to '{p.title_en}'",
                        "title_ar": f"أضف قصة تراثية ثنائية اللغة لـ «{p.title_ar}»",
                        "evidence_en": f"Cultural story has {len(p.cultural_story_en or '')} EN / {len(p.cultural_story_ar or '')} AR chars.",
                        "evidence_ar": f"القصة التراثية الحالية قصيرة ({len(p.cultural_story_ar or '')} حرف عربي).",
                        "requires_human_approval": True,
                        "can_auto_apply_draft": True,
                        "draft_updates": {"cultural_story_en": draft_story_en, "cultural_story_ar": draft_story_ar},
                    }
                )

            if ctx.get("view_counts") is not None:
                p_views = vc.get(p.id, 0)
                if p_views <= max(1, int(avg_views * 0.5)) and len(tags) < 4:
                    suggested_tags = list(
                        dict.fromkeys(tags + [p.category.replace("_", "-"), "liwa-oasis", "emirati-heritage", "handmade-gift"])
                    )[:6]
                    drafts.append(
                        {
                            "id": f"opp-visibility-{p.id}",
                            "priority": "medium",
                            "type": "low_visibility_tags",
                            "product_id": p.id,
                            "product_title_en": p.title_en,
                            "product_title_ar": p.title_ar,
                            "title_en": f"Enrich discovery tags for low-visibility item '{p.title_en}'",
                            "title_ar": f"أضف وسوم بحث لتحسين ظهور «{p.title_ar}»",
                            "evidence_en": f"{p_views} view(s) vs storefront avg ({avg_views:.1f}) and only {len(tags)} tag(s).",
                            "evidence_ar": f"حصل المنتج على {p_views} مشاهدة فقط مقارنة بمتوسط متجرك ({avg_views:.1f}).",
                            "requires_human_approval": True,
                            "can_auto_apply_draft": True,
                            "draft_updates": {"tags": suggested_tags},
                        }
                    )

            en_short = len((p.description_en or "").strip()) < 35
            ar_short = len((p.description_ar or "").strip()) < 35
            if en_short or ar_short:
                du: Dict[str, Any] = {}
                if en_short:
                    du["description_en"] = (((p.description_en or "").strip() + " ") if (p.description_en or "").strip() else "") + f"Handcrafted {cat_en.lower()} from {art.village}, Liwa Oasis."
                if ar_short:
                    du["description_ar"] = (((p.description_ar or "").strip() + " ") if (p.description_ar or "").strip() else "") + f"قطعة {cat_ar} مصنوعة يدوياً من {art.village} في واحة ليوا."
                drafts.append(
                    {
                        "id": f"opp-bilingual-{p.id}",
                        "priority": "high",
                        "type": "incomplete_bilingual_description",
                        "product_id": p.id,
                        "product_title_en": p.title_en,
                        "product_title_ar": p.title_ar,
                        "title_en": f"Expand bilingual description for '{p.title_en}'",
                        "title_ar": f"وسّع الوصف ثنائي اللغة لـ «{p.title_ar}»",
                        "evidence_en": "Missing or brief description in Arabic or English reduces cross-lingual discovery.",
                        "evidence_ar": "نقص الوصف بالعربية أو الإنجليزية يقلل ظهور المنتج في الاكتشاف الذكي.",
                        "requires_human_approval": True,
                        "can_auto_apply_draft": True,
                        "draft_updates": du,
                    }
                )

        ctx["draft_opportunities"] = drafts
        return {
            "drafts_generated": len(drafts),
            "summary": f"Prepared {len(drafts)} human-approved draft improvement(s) (zero price mutations).",
        }

    tools = {
        "get_artisan_profile": ToolSpec("get_artisan_profile", "Load artisan profile & village specialty", EmptyToolArgs, tool_get_artisan_profile),
        "inspect_published_products": ToolSpec("inspect_published_products", "Inspect artisan products for bilingual completeness", EmptyToolArgs, tool_inspect_published_products),
        "analyze_product_visibility": ToolSpec("analyze_product_visibility", "Compare product view counts against storefront average", EmptyToolArgs, tool_analyze_product_visibility),
        "inspect_unanswered_inquiries": ToolSpec("inspect_unanswered_inquiries", "Find open visitor inquiries awaiting reply", EmptyToolArgs, tool_inspect_unanswered_inquiries),
        "analyze_visitor_preferences": ToolSpec("analyze_visitor_preferences", "Summarize recent bilingual visitor search signals", DemandArgs, tool_analyze_visitor_preferences),
        "generate_draft_improvements": ToolSpec("generate_draft_improvements", "Draft bilingual copy/tag improvements requiring human approval", EmptyToolArgs, tool_generate_draft_improvements, requires_human_approval=True),
    }
    return BoundedAgentRuntime(
        agent_name="ArtisanOpportunityAgent",
        allowed_tools=set(tools.keys()),
        tools=tools,
        max_steps=5,
        timeout_seconds=10.0,
    )


def run_artisan_opportunity_agent(db: Session, artisan: Artisan, focus: str = "auto") -> Dict[str, Any]:
    """
    Phase 3 Bounded, Context-Selective Artisan Opportunity Agent.
    Selects ONLY relevant tools for the requested focus ('auto' | 'inquiries' | 'bilingual_copy' | 'visibility')
    within a strict 5-step cap and strict tool allowlist.
    """
    started = time.perf_counter()
    if getattr(artisan, "listing_type", "demo") == "source_verified_public" and not getattr(artisan, "is_participating_seller", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The Artisan Opportunity Agent only operates on consenting participating artisans and labeled demo workshops, never on third-party source_verified_public catalogs.",
        )
    runtime = _build_artisan_agent_runtime()
    norm_focus = (focus or "auto").strip().lower()

    # Context-selective default plans (never blindly runs every tool!)
    if norm_focus == "inquiries":
        goal = "Check open visitor inquiries needing urgent artisan response"
        default_plan = [
            {"tool": "get_artisan_profile", "args": {}},
            {"tool": "inspect_unanswered_inquiries", "args": {}},
        ]
    elif norm_focus == "bilingual_copy":
        goal = "Audit bilingual descriptions and cultural stories and prepare human-approved drafts"
        default_plan = [
            {"tool": "inspect_published_products", "args": {}},
            {"tool": "generate_draft_improvements", "args": {}},
        ]
    elif norm_focus == "visibility":
        goal = "Identify low-visibility products and bilingual visitor search trends"
        default_plan = [
            {"tool": "inspect_published_products", "args": {}},
            {"tool": "analyze_product_visibility", "args": {}},
            {"tool": "analyze_visitor_preferences", "args": {"limit": 40}},
            {"tool": "generate_draft_improvements", "args": {}},
        ]
    else:
        goal = "Perform a balanced storefront check prioritizing inquiries, bilingual gaps, and visitor demand"
        default_plan = [
            {"tool": "inspect_published_products", "args": {}},
            {"tool": "analyze_product_visibility", "args": {}},
            {"tool": "inspect_unanswered_inquiries", "args": {}},
            {"tool": "analyze_visitor_preferences", "args": {"limit": 40}},
            {"tool": "generate_draft_improvements", "args": {}},
        ]

    plan = runtime.select_plan(goal=goal, default_plan=default_plan)
    ctx: Dict[str, Any] = {"db": db, "artisan": artisan}
    exec_result = runtime.execute_plan(plan["selected_steps"], ctx)

    opportunities: List[Dict[str, Any]] = []
    open_inquiries: List[Inquiry] = ctx.get("open_inquiries") or []
    products: List[Product] = ctx.get("products") or []
    recent_queries = ctx.get("recent_queries") or []
    bilingual_ar_queries = ctx.get("bilingual_ar_queries", 0)

    if open_inquiries:
        opportunities.append(
            {
                "id": f"opp-inquiries-{artisan.id}",
                "priority": "high",
                "type": "unanswered_inquiries",
                "product_id": open_inquiries[0].product_id,
                "title_en": f"{len(open_inquiries)} visitor inquiry(ies) awaiting your reply",
                "title_ar": f"لديك {len(open_inquiries)} استفسار(ات) من الزوار بانتظار الرد",
                "evidence_en": f"Detected {len(open_inquiries)} open inquiry(ies) in status 'new' or 'reviewed'.",
                "evidence_ar": f"يوجد {len(open_inquiries)} استفسار بحالة 'جديد' أو 'قيد المراجعة' بانتظار الرد.",
                "requires_human_approval": True,
                "can_auto_apply_draft": False,
                "draft_updates": None,
            }
        )

    opportunities.extend(ctx.get("draft_opportunities") or [])

    if recent_queries and products:
        ar_pct = round((bilingual_ar_queries / max(len(recent_queries), 1)) * 100)
        opportunities.append(
            {
                "id": f"opp-demand-{artisan.id}",
                "priority": "low",
                "type": "visitor_demand_signal",
                "product_id": products[0].id,
                "title_en": f"Bilingual visitor demand insight ({ar_pct}% Arabic queries recently)",
                "title_ar": f"مؤشر طلب الزوار ثنائي اللغة ({ar_pct}٪ استفسارات عربية مؤخراً)",
                "evidence_en": f"Of the last {len(recent_queries)} discovery queries, {bilingual_ar_queries} ({ar_pct}%) were in Arabic.",
                "evidence_ar": f"من بين آخر {len(recent_queries)} عملية بحث، كانت {bilingual_ar_queries} ({ar_pct}٪) باللغة العربية.",
                "requires_human_approval": False,
                "can_auto_apply_draft": False,
                "draft_updates": None,
            }
        )

    if not opportunities:
        opportunities.append(
            {
                "id": f"opp-healthy-{artisan.id}",
                "priority": "low",
                "type": "storefront_healthy",
                "product_id": products[0].id if products else None,
                "title_en": "No urgent gaps detected for this focus",
                "title_ar": "لم يتم رصد ثغرات عاجلة ضمن هذا النطاق",
                "evidence_en": f"Checked via {', '.join(exec_result['executed_tools'])}; all inspected records look complete.",
                "evidence_ar": "جميع السجلات التي تم فحصها مكتملة ولا توجد ثغرات عاجلة.",
                "requires_human_approval": False,
                "can_auto_apply_draft": False,
                "draft_updates": None,
            }
        )

    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    # Keep backward-compatible `action_log` PLUS rich Phase 3 execution_trace metadata
    action_log = [
        {"tool": t["tool"], "status": t["status"], "summary": t["evidence_summary"], "latency_ms": t["latency_ms"]}
        for t in exec_result["trace"]
    ]

    db.add(
        AIGenerationRecord(
            user_id=artisan.user_id,
            task_type="opportunity_agent",
            provider_used=plan["planner_mode"],
            mode="ai_live" if plan["planner_mode"].startswith("model_driven") else "local_fallback",
            input_summary=f"artisan_id={artisan.id}; focus={norm_focus}; tools={len(exec_result['executed_tools'])}",
            output_json=json.dumps({"opportunities": len(opportunities), "executed": exec_result["executed_tools"], "skipped": exec_result["skipped_tools"]}),
            latency_ms=latency_ms,
            validation_passed=True,
            human_approved=False,
        )
    )
    db.commit()

    return {
        "artisan_id": artisan.id,
        "artisan_name_en": artisan.business_name_en,
        "artisan_name_ar": artisan.business_name_ar,
        "focus": norm_focus,
        "planner_mode": plan["planner_mode"],
        "planner_rationale_en": plan["rationale_en"],
        "planner_rationale_ar": plan["rationale_ar"],
        "max_steps": runtime.max_steps,
        "executed_tools": exec_result["executed_tools"],
        "skipped_tools": exec_result["skipped_tools"],
        "policy_guardrail": "Human-in-the-loop required: bounded tool allowlist active; autonomous price edits and unauthorized DB access are strictly prohibited.",
        "action_log": action_log,
        "opportunities": opportunities[:8],
        "latency_ms": latency_ms,
    }


def apply_approved_opportunity_draft(
    db: Session,
    artisan: Artisan,
    product_id: int,
    field_updates: Dict[str, Any],
    human_approved: bool,
) -> Product:
    if not human_approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit artisan approval (human_approved=true) is required before applying draft changes.",
        )

    for forbidden in FORBIDDEN_AUTONOMOUS_FIELDS:
        if forbidden in field_updates:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Policy violation: the Opportunity Agent is prohibited from modifying '{forbidden}' (e.g. autonomous price changes are forbidden).",
            )

    product = db.get(Product, product_id)
    if not product or product.artisan_id != artisan.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found for this artisan.")

    for key, val in field_updates.items():
        if key not in ALLOWED_DRAFT_FIELDS:
            continue
        if key == "tags" and isinstance(val, list):
            product.tags_json = json.dumps([sanitize_untrusted_text(str(t), 40) for t in val[:10]], ensure_ascii=False)
        elif isinstance(val, str):
            setattr(product, key, sanitize_untrusted_text(val, 2500))

    product.human_confirmed = True
    db.commit()
    db.refresh(product)
    return product
