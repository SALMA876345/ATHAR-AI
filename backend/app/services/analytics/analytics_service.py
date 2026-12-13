from __future__ import annotations

import json
from collections import Counter, defaultdict
from typing import Any, Dict, List, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.entities import (
    AnalyticsEvent,
    Artisan,
    Favorite,
    Inquiry,
    PassportStamp,
    Product,
    User,
)


def log_analytics_event(
    db: Session,
    event_type: str,
    user_id: Optional[int] = None,
    session_id: str = "anonymous",
    artisan_id: Optional[int] = None,
    product_id: Optional[int] = None,
    locale: str = "en",
    metadata: Optional[dict] = None,
    is_demo: bool = False,
) -> AnalyticsEvent:
    ev = AnalyticsEvent(
        event_type=event_type,
        user_id=user_id,
        session_id=session_id or "anonymous",
        artisan_id=artisan_id,
        product_id=product_id,
        locale=locale or "en",
        metadata_json=json.dumps(metadata or {}, ensure_ascii=False),
        is_demo=is_demo,
    )
    db.add(ev)
    return ev


def build_organizer_analytics(db: Session, include_demo: bool = True) -> Dict[str, Any]:
    """
    Aggregates REAL database records and analytics events.
    Explicitly separates seeded demo records from live runtime events.
    """
    artisans = db.execute(select(Artisan)).scalars().all()
    products = db.execute(select(Product).where(Product.is_published == True)).scalars().all()  # noqa: E712
    inquiries = db.execute(select(Inquiry)).scalars().all()
    favorites = db.execute(select(Favorite)).scalars().all()
    stamps = db.execute(select(PassportStamp)).scalars().all()

    events_query = select(AnalyticsEvent)
    if not include_demo:
        events_query = events_query.where(AnalyticsEvent.is_demo == False)  # noqa: E712
    events = db.execute(events_query).scalars().all()

    demo_events_count = sum(1 for e in events if e.is_demo)
    live_events_count = sum(1 for e in events if not e.is_demo)

    event_counts = Counter(e.event_type for e in events)

    # Unique visitors approximated by distinct user_ids + distinct anonymous sessions
    unique_actors = set()
    for e in events:
        if e.user_id is not None:
            unique_actors.add(f"u:{e.user_id}")
        elif e.session_id:
            unique_actors.add(f"s:{e.session_id}")
    registered_visitors = db.execute(select(func.count(User.id)).where(User.role == "visitor")).scalar() or 0
    unique_visitors = max(len(unique_actors), registered_visitors if include_demo else len(unique_actors))

    filtered_inquiries = inquiries if include_demo else [i for i in inquiries if not i.is_demo]
    post_festival_inquiries = sum(1 for i in filtered_inquiries if i.context_channel == "post_festival_storefront")
    during_festival_inquiries = sum(1 for i in filtered_inquiries if i.context_channel == "during_festival")

    # Exposure distribution per artisan (views + QR + favorites + inquiries)
    artisan_views = Counter(e.artisan_id for e in events if e.artisan_id and e.event_type in {"artisan_view", "product_view"})
    artisan_qr = Counter(e.artisan_id for e in events if e.artisan_id and e.event_type in {"qr_scan", "passport_stamp"})
    artisan_inquiries = Counter(i.artisan_id for i in filtered_inquiries)

    exposure_distribution: List[Dict[str, Any]] = []
    for a in artisans:
        exposure_distribution.append(
            {
                "artisan_id": a.id,
                "name_en": a.business_name_en,
                "name_ar": a.business_name_ar,
                "village": a.village,
                "views": artisan_views.get(a.id, 0),
                "qr_interactions": artisan_qr.get(a.id, 0),
                "inquiries": artisan_inquiries.get(a.id, 0),
                "product_count": sum(1 for p in products if p.artisan_id == a.id),
                "is_demo": a.is_demo,
            }
        )
    exposure_distribution.sort(key=lambda x: (x["views"] + x["qr_interactions"] * 2 + x["inquiries"] * 4), reverse=True)

    # Category engagement breakdown
    product_category_map = {p.id: p.category for p in products}
    cat_views = Counter()
    for e in events:
        if e.product_id and e.product_id in product_category_map:
            cat_views[product_category_map[e.product_id]] += 1
    category_counts = Counter(p.category for p in products)
    category_breakdown = [
        {
            "category": cat,
            "products": category_counts[cat],
            "views": cat_views.get(cat, 0),
        }
        for cat in sorted(category_counts.keys())
    ]

    # Daily engagement series (last available dates)
    daily_map: Dict[str, Dict[str, int]] = defaultdict(lambda: {"views": 0, "qr": 0, "inquiries": 0})
    for e in events:
        day = e.created_at.strftime("%Y-%m-%d") if e.created_at else "unknown"
        if e.event_type in {"product_view", "artisan_view", "discovery_query"}:
            daily_map[day]["views"] += 1
        elif e.event_type in {"qr_scan", "passport_stamp"}:
            daily_map[day]["qr"] += 1
        elif e.event_type == "inquiry_create":
            daily_map[day]["inquiries"] += 1
    timeline = [
        {"date": d, **daily_map[d]}
        for d in sorted(daily_map.keys())[-14:]
    ]

    product_views = event_counts.get("product_view", 0)
    artisan_profile_views = event_counts.get("artisan_view", 0)
    qr_interactions = event_counts.get("qr_scan", 0) + event_counts.get("passport_stamp", 0)
    favorites_count = max(len(favorites), event_counts.get("favorite_add", 0)) if include_demo else event_counts.get("favorite_add", 0)
    inquiries_count = len(filtered_inquiries)
    repeat_visits = event_counts.get("repeat_visit", 0)
    post_festival_visits = event_counts.get("post_festival_visit", 0) + post_festival_inquiries

    funnel = [
        {"stage": "discovery_views", "label_en": "Product & Artisan Views", "label_ar": "مشاهدات المنتجات والحرفيين", "count": product_views + artisan_profile_views},
        {"stage": "qr_passport", "label_en": "QR & Passport Interactions", "label_ar": "تفاعلات رمز QR والجواز", "count": qr_interactions},
        {"stage": "favorites", "label_en": "Saved Artisans & Crafts", "label_ar": "الحرفيون والمنتجات المحفوظة", "count": favorites_count},
        {"stage": "inquiries", "label_en": "Purchase Inquiries (Intent)", "label_ar": "استفسارات الشراء (نية الشراء)", "count": inquiries_count},
        {"stage": "replied_completed", "label_en": "Artisan-Replied / Completed", "label_ar": "استفسارات تم الرد عليها / مكتملة", "count": sum(1 for i in filtered_inquiries if i.status in {"replied", "completed"})},
    ]

    # Exposure equity indicators: Normalized Shannon entropy (0..1, higher=fairer) AND Gini coefficient (0..1, lower=fairer)
    raw_views = [row["views"] for row in exposure_distribution]
    view_vals = [v + 1 for v in raw_views]
    total_v = sum(view_vals)
    equity_index = 1.0
    if len(view_vals) > 1 and total_v > 0:
        import math
        probs = [v / total_v for v in view_vals]
        entropy = -sum(p * math.log(p) for p in probs if p > 0)
        equity_index = round(entropy / math.log(len(view_vals)), 3)

    gini_concentration = 0.0
    if len(raw_views) > 1 and sum(raw_views) > 0:
        sorted_v = sorted(raw_views)
        n = len(sorted_v)
        cum = sum((2 * (i + 1) - n - 1) * val for i, val in enumerate(sorted_v))
        gini_concentration = round(cum / (n * sum(sorted_v)), 4)

    artisans_with_views = sum(1 for row in exposure_distribution if row["views"] > 0)
    artisan_exposure_coverage = round(artisans_with_views / max(len(exposure_distribution), 1), 3)
    total_raw_views = max(sum(raw_views), 1)
    for row in exposure_distribution:
        row["exposure_share_pct"] = round((row["views"] / total_raw_views) * 100, 1)

    return {
        "data_transparency": {
            "include_demo_data": include_demo,
            "seeded_demo_events": demo_events_count,
            "live_session_events": live_events_count,
            "seeded_artisans": sum(1 for a in artisans if a.is_demo),
            "live_artisans": sum(1 for a in artisans if not a.is_demo),
            "notice_en": (
                "Metrics aggregate real rows from the local SQLite database. Seeded Liwa demonstration records "
                "are clearly tagged and can be toggled off to inspect live session events only. Purchase inquiries "
                "measure purchase intent — not completed financial transactions."
            ),
            "notice_ar": (
                "تجمع المؤشرات سجلات حقيقية من قاعدة البيانات المحلية. البيانات التجريبية المبدئية لمنطقة ليوا "
                "موسومة بوضوح ويمكن إخفاؤها لعرض أحداث الجلسة الحية فقط. تقيس الاستفسارات نية الشراء وليست معاملات مالية مكتملة."
            ),
        },
        "kpis": {
            "registered_artisans": len(artisans) if include_demo else sum(1 for a in artisans if not a.is_demo),
            "published_products": len(products) if include_demo else sum(1 for p in products if not p.is_demo),
            "unique_visitors": unique_visitors,
            "product_views": product_views,
            "artisan_profile_views": artisan_profile_views,
            "qr_interactions": qr_interactions,
            "passport_stamps": len(stamps) if include_demo else event_counts.get("passport_stamp", 0),
            "favorites": favorites_count,
            "purchase_inquiries": inquiries_count,
            "repeat_visits": repeat_visits,
            "post_festival_engagement": post_festival_visits,
            "during_festival_inquiries": during_festival_inquiries,
            "post_festival_inquiries": post_festival_inquiries,
            "exposure_equity_index": equity_index,
            "gini_exposure_concentration": gini_concentration,
            "artisan_exposure_coverage": artisan_exposure_coverage,
        },
        "funnel": funnel,
        "exposure_distribution": exposure_distribution,
        "category_breakdown": category_breakdown,
        "timeline": timeline,
        "impact_methodology": {
            "metric_tiers": [
                {
                    "tier": "1. Engagement Indicators (Measured Now)",
                    "tier_ar": "١. مؤشرات التفاعل (مقاسة حالياً)",
                    "description_en": "Views, QR scans, Heritage Passport stamps, saved artisans, and repeat visits logged directly in the database.",
                    "description_ar": "المشاهدات، مسح QR، أختام جواز التراث، حفظ الحرفيين، والزيارات المتكررة المسجلة مباشرة في قاعدة البيانات.",
                },
                {
                    "tier": "2. Purchase Intent (Measured Now)",
                    "tier_ar": "٢. نية الشراء (مقاسة حالياً)",
                    "description_en": "Structured product inquiries submitted during and after the festival, plus artisan response rates.",
                    "description_ar": "استفسارات الشراء المهيكلة المرسلة أثناء المهرجان وبعده، بالإضافة إلى معدل استجابة الحرفيين.",
                },
                {
                    "tier": "3. Actual Transactions (Phase 2 — Not Yet Measured)",
                    "tier_ar": "٣. المعاملات الفعلية (المرحلة الثانية — غير مقاسة بعد)",
                    "description_en": "Verified off-season sales once payment/delivery rails and artisan self-reported order closures are onboarded with community partners.",
                    "description_ar": "المبيعات الفعلية خارج موسم المهرجان بعد دمج قنوات الدفع والتوصيل وتأكيدات الطلب مع شركاء المجتمع.",
                },
                {
                    "tier": "4. Sustainable Income Impact (Longitudinal Hypothesis)",
                    "tier_ar": "٤. الأثر الاقتصادي المستدام (فرضية طويلة المدى)",
                    "description_en": "By retaining visitor relationships via QR passports and persistent digital storefronts, artisans can potentially extend seasonal festival discovery into year-round custom orders. Income gains are a hypothesis to validate in a real Al Dhafra pilot — not a proven outcome.",
                    "description_ar": "من خلال استدامة العلاقة مع الزوار عبر جواز التراث والمتاجر الرقمية، يمكن للحرفيين تحويل زيارات المهرجان الموسمية إلى طلبات على مدار العام. الزيادة الفعلية في الدخل فرضية تحتاج لاختبار ميداني في الظفرة وليست نتيجة مثبتة بعد.",
                },
            ]
        },
    }
