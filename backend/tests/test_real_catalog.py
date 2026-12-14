"""Tests for Real-World Catalog Transformation: listing types, nullable prices, Arabic-Indic budgets, inquiry guardrails, and cultural stories."""
from __future__ import annotations

import json
import secrets

from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models.entities import Artisan, CulturalStory, Product, User
from app.security.auth import hash_password

client = TestClient(app)


def _demo_visitor_headers() -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"email": "visitor@athar-demo.ae", "password": "DemoPassword123!"})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _seed_public_verified_item() -> tuple[int, int, int]:
    """Create a source_verified_public seller with one priced product (120 AED) and one Price-on-request product (None)."""
    with SessionLocal() as db:
        u = User(
            email=f"pub-test-{secrets.token_hex(4)}@catalog.athar.local",
            full_name="Test Verified UAE House",
            full_name_ar="دار تراث إماراتي للاختبار",
            password_hash=hash_password(secrets.token_urlsafe(16)),
            role="artisan",
            preferred_locale="en",
            is_demo=False,
        )
        db.add(u)
        db.flush()

        art = Artisan(
            user_id=u.id,
            slug=f"verified-test-house-{secrets.token_hex(4)}",
            business_name_en="Test Verified UAE House",
            business_name_ar="دار تراث إماراتي للاختبار",
            craft_specialty_en="Al Sadu & Liwa Gifts",
            craft_specialty_ar="السدو وهدايا ليوا",
            village="Liwa / Al Dhafra",
            region="Liwa / Al Dhafra",
            qr_code_token=f"athar-pub-test-{secrets.token_hex(4)}",
            listing_type="source_verified_public",
            source_url="https://liwadates.com/",
            verified_at="2026-12-14",
            is_participating_seller=False,
            is_demo=False,
        )
        db.add(art)
        db.flush()

        priced = Product(
            artisan_id=art.id,
            slug=f"verified-liwa-gift-{secrets.token_hex(4)}",
            title_en="Liwa Heritage Gift Box",
            title_ar="صندوق هدية ليوا التراثي",
            description_en="Source-verified Emirati heritage gift box from Liwa.",
            description_ar="صندوق هدية إماراتية تراثية موثق المصدر من ليوا.",
            category="handmade_gifts",
            tags_json=json.dumps(["liwa", "gift", "emirati"]),
            materials_en="Assorted dates in gift box",
            materials_ar="تمور متنوعة في صندوق هدايا",
            price_aed=120.0,
            availability_status="available",
            stock_quantity=1,
            image_url="/images/catalog/liwa-khalas-dates.png",
            listing_type="source_verified_public",
            source_url="https://liwadates.com/product/liwa-golden-box/",
            image_license="CC BY-SA 4.0",
            image_is_representative=True,
            verified_at="2026-12-14",
            verification_status="source_verified",
            external_product_code=f"TEST-PRICED-{secrets.token_hex(3)}",
            is_published=True,
            human_confirmed=True,
            is_demo=False,
        )
        unpriced = Product(
            artisan_id=art.id,
            slug=f"verified-sadu-por-{secrets.token_hex(4)}",
            title_en="Al Sadu Heritage Woven Gift Piece",
            title_ar="قطعة سدو تراثية للإهداء",
            description_en="Source-verified Al Sadu woven heritage piece with price on request.",
            description_ar="قطعة سدو تراثية موثقة المصدر بالسعر عند الطلب.",
            category="handmade_gifts",
            tags_json=json.dumps(["sadu", "gift", "emirati"]),
            materials_en="Traditional woven wool",
            materials_ar="صوف منسوج تقليدي",
            price_aed=None,
            availability_status="check_with_seller",
            stock_quantity=0,
            image_url="/images/catalog/sadu-majlis.png",
            listing_type="source_verified_public",
            source_url="https://alghadeeruaecrafts.ae/",
            image_license="CC0",
            image_is_representative=True,
            verified_at="2026-12-14",
            verification_status="source_verified",
            external_product_code=f"TEST-POR-{secrets.token_hex(3)}",
            is_published=True,
            human_confirmed=True,
            is_demo=False,
        )
        story = CulturalStory(
            slug=f"test-sadu-story-{secrets.token_hex(3)}",
            craft_key="sadu_textiles",
            title_en="Al Sadu Weaving",
            title_ar="نسج السدو",
            subtitle_en="UNESCO Heritage",
            subtitle_ar="تراث اليونسكو",
            story_en="Traditional Bedouin loom weaving across Abu Dhabi and Al Dhafra.",
            story_ar="النسيج البدوي التقليدي في أبوظبي والظفرة.",
            heritage_context_en="General cultural context only.",
            heritage_context_ar="سياق ثقافي عام فقط.",
            source_name="UNESCO",
            source_url="https://ich.unesco.org/",
            image_url="/images/catalog/sadu-majlis.png",
        )
        db.add_all([priced, unpriced, story])
        db.commit()
        return art.id, priced.id, unpriced.id


def test_real_catalog_mode_and_strict_unpriced_exclusion():
    art_id, priced_id, unpriced_id = _seed_public_verified_item()

    # 1. Catalog mode filtering separates source_verified_public from demo
    pub_list = client.get("/api/v1/products?catalog_mode=verified_only").json()
    assert any(p["id"] == priced_id for p in pub_list)
    assert any(p["id"] == unpriced_id and p["price_aed"] is None for p in pub_list)
    assert all(p["listing_type"] != "demo" for p in pub_list)

    # 2. Strict budget query in Gulf Arabic with Arabic-Indic numerals (٢٠٠ -> 200) MUST exclude price_aed=None
    res = client.post(
        "/api/v1/discovery/recommend",
        json={
            "query": "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم",
            "locale": "ar",
            "catalog_mode": "verified_only",
            "top_k": 10,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["extracted_constraints"]["max_budget_aed"] == 200.0
    returned_ids = [r["product"]["id"] for r in body["recommendations"]]
    assert priced_id in returned_ids
    assert unpriced_id not in returned_ids
    assert all(r["product"]["price_aed"] is not None and r["product"]["price_aed"] <= 200.0 for r in body["recommendations"])

    # 3. Cultural stories, related products & catalog summary endpoints
    stories_res = client.get("/api/v1/cultural-stories")
    assert stories_res.status_code == 200
    assert len(stories_res.json()) >= 1

    rel_res = client.get(f"/api/v1/products/{priced_id}/related")
    assert rel_res.status_code == 200
    assert all(item["id"] != priced_id for item in rel_res.json())

    sum_res = client.get("/api/v1/catalog/summary")
    assert sum_res.status_code == 200
    assert sum_res.json()["researched_businesses"] >= 1


def test_public_non_participating_seller_blocks_direct_athar_inquiry():
    art_id, priced_id, _ = _seed_public_verified_item()
    visitor_headers = _demo_visitor_headers()

    res = client.post(
        "/api/v1/inquiries",
        headers=visitor_headers,
        json={
            "artisan_id": art_id,
            "product_id": priced_id,
            "message": "Attempting direct inquiry to a non-participating public business",
            "quantity": 1,
        },
    )
    assert res.status_code == 403
    assert "View Original Seller" in res.json()["detail"]
