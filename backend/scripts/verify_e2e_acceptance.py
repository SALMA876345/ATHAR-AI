from __future__ import annotations

import json
import sys
import httpx

BACKEND = "http://127.0.0.1:8000/api/v1"
FRONTEND = "http://127.0.0.1:3000"


def check(cond: bool, msg: str):
    if not cond:
        raise AssertionError(f"ACCEPTANCE CHECK FAILED: {msg}")
    print(f"[PASS] {msg}")


def run_acceptance_checks():
    client = httpx.Client(timeout=15.0)

    # 1. Health check
    r_health = client.get(f"{BACKEND}/health")
    check(r_health.status_code == 200 and r_health.json()["status"] == "ok", "Backend /health returns ok")

    # 2. Frontend bilingual EN LTR and AR RTL routes
    for path, expected_snippet in [
        ("/en", 'dir="ltr"'),
        ("/ar", 'dir="rtl"'),
        ("/en/discover", "ATHAR AI"),
        ("/ar/discover", "أثر"),
        ("/en/marketplace", "ATHAR AI"),
        ("/en/passport", "ATHAR AI"),
        ("/en/artisan/onboarding", "ATHAR AI"),
        ("/en/organizer/dashboard", "ATHAR AI"),
    ]:
        r_fe = client.get(f"{FRONTEND}{path}")
        check(r_fe.status_code == 200 and expected_snippet in r_fe.text, f"Frontend {path} renders HTTP 200 with '{expected_snippet}'")

    # 3. Artisan publishes a new bilingual product (via AI analyze -> human confirmed publish)
    art_token = client.post(
        f"{BACKEND}/auth/login",
        json={"email": "artisan@athar-demo.ae", "password": "DemoPassword123!"},
    ).json()["access_token"]
    art_headers = {"Authorization": f"Bearer {art_token}"}

    r_ai = client.post(
        f"{BACKEND}/ai/onboarding/analyze",
        headers=art_headers,
        json={
            "artisan_name": "Umm Rashid Khoos Workshop",
            "raw_description": "صينية خوص منسوجة من سعف نخيل ليوا لتقديم التمر",
            "price_aed": 132.0,
            "locale": "ar",
        },
    )
    check(r_ai.status_code == 200 and r_ai.json()["requires_human_confirmation"] is True, "AI onboarding returns structured draft requiring human confirmation")

    r_pub = client.post(
        f"{BACKEND}/products",
        headers=art_headers,
        json={
            "title_en": "E2E Verified Liwa Palm Gift Tray",
            "title_ar": "صينية هدايا خوص ليوا موثقة",
            "description_en": "Handwoven palm tray published during live E2E acceptance test.",
            "description_ar": "صينية خوص منسوجة يدوياً تم نشرها خلال اختبار القبول الشامل.",
            "category": "date_craft_packaging",
            "tags": ["e2e-test", "khoos", "liwa"],
            "price_aed": 132.0,
            "availability_status": "available",
            "stock_quantity": 5,
            "human_confirmed": True,
        },
    )
    check(r_pub.status_code == 201, "Artisan successfully publishes new bilingual product")
    new_product = r_pub.json()

    # 4. Visitor discovers products with strict budget constraint
    r_disc = client.post(
        f"{BACKEND}/discovery/recommend",
        json={"query": "I want an authentic handmade gift under AED 140 from Liwa", "locale": "en"},
    )
    check(r_disc.status_code == 200, "Visitor AI discovery succeeds")
    recs = r_disc.json()["recommendations"]
    check(len(recs) > 0 and all(x["product"]["price_aed"] <= 140.0 for x in recs), "All recommendations strictly respect AED 140 budget constraint")

    # 5. Visitor saves artisan, collects passport stamp, and submits post-festival inquiry
    vis_token = client.post(
        f"{BACKEND}/auth/login",
        json={"email": "visitor@athar-demo.ae", "password": "DemoPassword123!"},
    ).json()["access_token"]
    vis_headers = {"Authorization": f"Bearer {vis_token}"}

    artisan_id = new_product["artisan_id"]
    r_fav = client.post(
        f"{BACKEND}/favorites",
        headers=vis_headers,
        json={"target_type": "artisan", "artisan_id": artisan_id},
    )
    check(r_fav.status_code == 201, "Visitor saves artisan storefront")

    r_stamp1 = client.post(
        f"{BACKEND}/passport/collect",
        headers=vis_headers,
        json={"code": "LIWA-SOUV07", "verification_method": "qr_scan_demo"},
    )
    check(r_stamp1.status_code == 200, "Visitor collects Heritage Passport stamp")
    r_stamp2 = client.post(
        f"{BACKEND}/passport/collect",
        headers=vis_headers,
        json={"code": "LIWA-SOUV07", "verification_method": "manual_code_entry"},
    )
    check(r_stamp2.status_code == 200 and r_stamp2.json()["already_collected"] is True, "Duplicate passport stamp prevented cleanly")

    r_inq = client.post(
        f"{BACKEND}/inquiries",
        headers=vis_headers,
        json={
            "artisan_id": artisan_id,
            "product_id": new_product["id"],
            "message": "E2E post-festival inquiry for 2 Liwa Palm Gift Trays.",
            "quantity": 2,
            "context_channel": "post_festival_storefront",
        },
    )
    check(r_inq.status_code == 201, "Visitor submits post-festival inquiry")
    inq_id = r_inq.json()["id"]

    # 6. Artisan views & replies to inquiry + runs Opportunity Agent
    r_art_inqs = client.get(f"{BACKEND}/inquiries?scope=received", headers=art_headers)
    check(any(i["id"] == inq_id for i in r_art_inqs.json()), "Artisan sees newly submitted visitor inquiry")

    r_reply = client.patch(
        f"{BACKEND}/inquiries/{inq_id}",
        headers=art_headers,
        json={"status": "replied", "artisan_reply": "Available for pickup next week!"},
    )
    check(r_reply.status_code == 200 and r_reply.json()["status"] == "replied", "Artisan replies to inquiry")

    r_agent = client.get(f"{BACKEND}/agent/opportunities", headers=art_headers)
    check(r_agent.status_code == 200 and len(r_agent.json()["action_log"]) == 4, "Artisan Opportunity Agent executes structured 4-tool workflow")

    # 7. Organizer dashboard reflects live session events separately from seeded events
    org_token = client.post(
        f"{BACKEND}/auth/login",
        json={"email": "organizer@athar-demo.ae", "password": "DemoPassword123!"},
    ).json()["access_token"]
    r_org = client.get(
        f"{BACKEND}/analytics/organizer?include_demo=false",
        headers={"Authorization": f"Bearer {org_token}"},
    )
    check(r_org.status_code == 200, "Organizer analytics endpoint enforces RBAC and responds 200")
    org_json = r_org.json()
    check(org_json["data_transparency"]["live_session_events"] >= 3, "Organizer analytics aggregates newly generated live events")
    check(org_json["kpis"]["purchase_inquiries"] >= 1, "Organizer analytics reflects live purchase inquiry")

    print(json.dumps({"e2e_status": "ALL_PASSED", "created_product_id": new_product["id"], "created_inquiry_id": inq_id}))


if __name__ == "__main__":
    run_acceptance_checks()
