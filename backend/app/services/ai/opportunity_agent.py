from __future__ import annotations

import json
import time
from collections import Counter
from typing import Any, Dict, List

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import AIGenerationRecord, AnalyticsEvent, Artisan, Inquiry, Product
from app.security.sanitizer import sanitize_untrusted_text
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


def run_artisan_opportunity_agent(db: Session, artisan: Artisan) -> Dict[str, Any]:
    """
    Lightweight, transparent Artisan Opportunity Agent (Core Feature F).
    Executes 4 structured inspection tool calls over real DB rows, logs every tool call,
    and returns evidence-backed suggestions & draft improvements requiring human approval.
    NEVER proposes or executes autonomous price changes.
    """
    started = time.perf_counter()
    action_log: List[Dict[str, Any]] = []
    opportunities: List[Dict[str, Any]] = []

    # Tool 1: Inspect storefront product catalog completeness
    products = (
        db.execute(select(Product).where(Product.artisan_id == artisan.id).order_by(Product.created_at.desc()))
        .scalars()
        .all()
    )
    action_log.append(
        {
            "tool": "inspect_product_completeness",
            "status": "completed",
            "summary": f"Checked {len(products)} products for bilingual descriptions, cultural stories, materials, and tags.",
        }
    )

    # Tool 2: Inspect engagement & visibility distribution
    view_rows = (
        db.execute(
            select(AnalyticsEvent.product_id).where(
                AnalyticsEvent.artisan_id == artisan.id,
                AnalyticsEvent.event_type == "product_view",
            )
        )
        .scalars()
        .all()
    )
    view_counts = Counter(view_rows)
    avg_views = (sum(view_counts.values()) / max(len(products), 1)) if products else 0.0
    action_log.append(
        {
            "tool": "inspect_engagement_visibility",
            "status": "completed",
            "summary": f"Analyzed {sum(view_counts.values())} product view events (avg {avg_views:.1f} views/product).",
        }
    )

    # Tool 3: Inspect unanswered inquiries
    open_inquiries = (
        db.execute(
            select(Inquiry).where(
                Inquiry.artisan_id == artisan.id,
                Inquiry.status.in_(["new", "reviewed"]),
            )
        )
        .scalars()
        .all()
    )
    action_log.append(
        {
            "tool": "inspect_unanswered_inquiries",
            "status": "completed",
            "summary": f"Found {len(open_inquiries)} open visitor inquiries awaiting response.",
        }
    )

    # Tool 4: Inspect platform-wide visitor search preferences
    recent_queries = (
        db.execute(
            select(AnalyticsEvent)
            .where(AnalyticsEvent.event_type == "discovery_query")
            .order_by(AnalyticsEvent.created_at.desc())
            .limit(40)
        )
        .scalars()
        .all()
    )
    bilingual_ar_queries = sum(1 for q in recent_queries if q.locale == "ar")
    action_log.append(
        {
            "tool": "inspect_visitor_demand_signals",
            "status": "completed",
            "summary": f"Reviewed {len(recent_queries)} recent visitor discovery queries ({bilingual_ar_queries} Arabic sessions).",
        }
    )

    # Build evidence-backed opportunities
    if open_inquiries:
        opportunities.append(
            {
                "id": f"opp-inquiries-{artisan.id}",
                "priority": "high",
                "type": "unanswered_inquiries",
                "product_id": open_inquiries[0].product_id,
                "title_en": f"{len(open_inquiries)} visitor inquiry(ies) awaiting your reply",
                "title_ar": f"لديك {len(open_inquiries)} استفسار(ات) من الزوار بانتظار الرد",
                "evidence_en": (
                    f"You have {len(open_inquiries)} open inquiry(ies) with status 'new' or 'reviewed'. "
                    "Timely responses help convert festival discovery into lasting post-festival orders."
                ),
                "evidence_ar": (
                    f"يوجد {len(open_inquiries)} استفسار بحالة 'جديد' أو 'قيد المراجعة'. "
                    "الرد السريع يساعد على تحويل تفاعل الزوار إلى علاقة مستمرة بعد المهرجان."
                ),
                "requires_human_approval": True,
                "can_auto_apply_draft": False,
                "draft_updates": None,
            }
        )

    for p in products:
        tags = safe_json_loads(p.tags_json, [])
        cat_en = CATEGORY_LABELS.get(p.category, {}).get("en", p.category)
        cat_ar = CATEGORY_LABELS.get(p.category, {}).get("ar", p.category)

        # Missing or brief cultural story
        if len((p.cultural_story_en or "").strip()) < 40 or len((p.cultural_story_ar or "").strip()) < 30:
            draft_story_en = (
                p.cultural_story_en.strip()
                if len((p.cultural_story_en or "").strip()) >= 40
                else f"Crafted in {artisan.village}, Liwa Oasis as part of {artisan.business_name_en}'s {cat_en.lower()} practice. [Artisan: please customize with your personal craft memory before saving.]"
            )
            draft_story_ar = (
                p.cultural_story_ar.strip()
                if len((p.cultural_story_ar or "").strip()) >= 30
                else f"قطعة من {cat_ar} أُعدّت في {artisan.village} بواحة ليوا ضمن أعمال {artisan.business_name_ar}. [يرجى إضافة قصتك الخاصة مع هذه الحرفة قبل الاعتماد.]"
            )
            opportunities.append(
                {
                    "id": f"opp-story-{p.id}",
                    "priority": "medium",
                    "type": "missing_cultural_story",
                    "product_id": p.id,
                    "product_title_en": p.title_en,
                    "product_title_ar": p.title_ar,
                    "title_en": f"Add bilingual heritage story to '{p.title_en}'",
                    "title_ar": f"أضف قصة تراثية ثنائية اللغة لـ «{p.title_ar}»",
                    "evidence_en": (
                        f"Current cultural story is short ({len(p.cultural_story_en or '')} EN / {len(p.cultural_story_ar or '')} AR chars). "
                        "Cultural storytelling improves visitor trust and semantic discovery."
                    ),
                    "evidence_ar": (
                        f"القصة التراثية الحالية قصيرة ({len(p.cultural_story_ar or '')} حرف عربي). "
                        "إثراء القصة التراثية يعزز ثقة الزوار وظهور المنتج في البحث الذكي."
                    ),
                    "requires_human_approval": True,
                    "can_auto_apply_draft": True,
                    "draft_updates": {
                        "cultural_story_en": draft_story_en,
                        "cultural_story_ar": draft_story_ar,
                    },
                }
            )

        # Low visibility + sparse tags
        p_views = view_counts.get(p.id, 0)
        if p_views <= max(1, int(avg_views * 0.5)) and len(tags) < 4:
            suggested_tags = list(
                dict.fromkeys(tags + [p.category.replace("_", "-"), "liwa-oasis", "emirati-heritage", "handmade-gift"])
            )[:6]
            opportunities.append(
                {
                    "id": f"opp-visibility-{p.id}",
                    "priority": "medium",
                    "type": "low_visibility_tags",
                    "product_id": p.id,
                    "product_title_en": p.title_en,
                    "product_title_ar": p.title_ar,
                    "title_en": f"Enrich discovery tags for low-visibility item '{p.title_en}'",
                    "title_ar": f"أضف وسوم بحث لتحسين ظهور «{p.title_ar}»",
                    "evidence_en": (
                        f"This product has only {p_views} recorded view(s) vs storefront average ({avg_views:.1f}) "
                        f"and currently has {len(tags)} discovery tag(s)."
                    ),
                    "evidence_ar": (
                        f"حصل هذا المنتج على {p_views} مشاهدة فقط مقارنة بمتوسط متجرك ({avg_views:.1f}) "
                        f"ويحتوي حالياً على {len(tags)} وسم فقط."
                    ),
                    "requires_human_approval": True,
                    "can_auto_apply_draft": True,
                    "draft_updates": {
                        "tags": suggested_tags,
                    },
                }
            )

        # Incomplete bilingual descriptions (only draft the specific incomplete language!)
        en_short = len((p.description_en or "").strip()) < 35
        ar_short = len((p.description_ar or "").strip()) < 35
        if en_short or ar_short:
            draft_updates: Dict[str, Any] = {}
            if en_short:
                draft_updates["description_en"] = (
                    ((p.description_en or "").strip() + " " if (p.description_en or "").strip() else "")
                    + f"Handcrafted {cat_en.lower()} from {artisan.village}, Liwa Oasis."
                )
            if ar_short:
                draft_updates["description_ar"] = (
                    ((p.description_ar or "").strip() + " " if (p.description_ar or "").strip() else "")
                    + f"قطعة {cat_ar} مصنوعة يدوياً من {artisan.village} في واحة ليوا."
                )
            opportunities.append(
                {
                    "id": f"opp-bilingual-{p.id}",
                    "priority": "high",
                    "type": "incomplete_bilingual_description",
                    "product_id": p.id,
                    "product_title_en": p.title_en,
                    "product_title_ar": p.title_ar,
                    "title_en": f"Expand bilingual description for '{p.title_en}'",
                    "title_ar": f"وسّع الوصف ثنائي اللغة لـ «{p.title_ar}»",
                    "evidence_en": (
                        "Visitors browse ATHAR AI in both Arabic and English. Complete descriptions in both languages "
                        "improve cross-lingual recommendations."
                    ),
                    "evidence_ar": (
                        "يتصفح الزوار منصة أثر باللغتين العربية والإنجليزية. إكمال الوصف باللغتين يحسن ظهور المنتج في التوصيات."
                    ),
                    "requires_human_approval": True,
                    "can_auto_apply_draft": True,
                    "draft_updates": draft_updates,
                }
            )

    # Surface visitor demand insight from Tool 4 when bilingual search activity exists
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
                "evidence_en": (
                    f"Of the last {len(recent_queries)} recorded discovery queries, {bilingual_ar_queries} ({ar_pct}%) "
                    "were in Arabic. Keeping Arabic craft terms (such as خوص، سدو، تمور ليوا) clear in your tags boosts discovery."
                ),
                "evidence_ar": (
                    f"من بين آخر {len(recent_queries)} عملية بحث مسجلة، كانت {bilingual_ar_queries} ({ar_pct}٪) باللغة العربية. "
                    "إبقاء المصطلحات الحرفية العربية واضحة في الوسوم يعزز ظهور منتجاتك."
                ),
                "requires_human_approval": False,
                "can_auto_apply_draft": False,
                "draft_updates": None,
            }
        )

    if not opportunities and products:
        opportunities.append(
            {
                "id": f"opp-healthy-{artisan.id}",
                "priority": "low",
                "type": "storefront_healthy",
                "product_id": products[0].id,
                "title_en": "Your bilingual storefront listings are well-structured",
                "title_ar": "قائمة منتجاتك ثنائية اللغة مكتملة ومنظمة بشكل ممتاز",
                "evidence_en": (
                    f"All {len(products)} published product(s) include bilingual copy and you have no unanswered inquiries. "
                    "Consider sharing your Heritage Passport QR card at upcoming Liwa community events."
                ),
                "evidence_ar": (
                    f"جميع منتجاتك ({len(products)}) تحتوي على وصف ثنائي اللغة ولا توجد استفسارات متأخرة. "
                    "ننصح بمشاركة بطاقة QR الخاصة بجواز التراث مع زوار الفعاليات القادمة."
                ),
                "requires_human_approval": False,
                "can_auto_apply_draft": False,
                "draft_updates": None,
            }
        )

    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    result = {
        "artisan_id": artisan.id,
        "artisan_name_en": artisan.business_name_en,
        "artisan_name_ar": artisan.business_name_ar,
        "policy_guardrail": "Human-in-the-loop required: this agent never publishes edits or changes product prices autonomously.",
        "action_log": action_log,
        "opportunities": opportunities[:8],
        "latency_ms": latency_ms,
    }

    db.add(
        AIGenerationRecord(
            user_id=artisan.user_id,
            task_type="opportunity_agent",
            provider_used="structured_tool_workflow_agent",
            mode="local_fallback",
            input_summary=f"artisan_id={artisan.id}; products={len(products)}; open_inquiries={len(open_inquiries)}",
            output_json=json.dumps({"opportunities_count": len(opportunities), "tools_run": len(action_log)}),
            latency_ms=latency_ms,
            validation_passed=True,
            human_approved=False,
        )
    )
    db.commit()
    return result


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
