"""Validate every imported source-verified business, product, image file, and provenance record."""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
PUBLIC_DIR = REPO_ROOT / "frontend" / "public"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select

from app.database import SessionLocal
from app.models.entities import Artisan, CulturalStory, ParticipantFeedback, Product, SourceProvenance
from app.schemas.api import ALLOWED_CATEGORIES


def run_validation() -> dict:
    errors = []
    warnings = []

    with SessionLocal() as db:
        artisans = db.execute(select(Artisan)).scalars().all()
        products = db.execute(select(Product)).scalars().all()
        provenances = db.execute(select(SourceProvenance)).scalars().all()
        stories = db.execute(select(CulturalStory)).scalars().all()
        feedback_count = len(db.execute(select(ParticipantFeedback.id)).scalars().all())

        art_by_id = {a.id: a for a in artisans}
        pub_artisans = [a for a in artisans if a.listing_type == "source_verified_public"]
        demo_artisans = [a for a in artisans if a.listing_type == "demo"]
        part_artisans = [a for a in artisans if a.listing_type == "participating_artisan"]

        pub_products = [p for p in products if p.listing_type == "source_verified_public"]
        demo_products = [p for p in products if p.listing_type == "demo"]
        part_products = [p for p in products if p.listing_type == "participating_artisan"]

        # 1. Check every source_verified_public business
        for a in pub_artisans:
            if not (a.source_url or "").startswith("https://"):
                errors.append(f"Artisan {a.slug} missing valid https source_url")
            if a.is_participating_seller:
                errors.append(f"Artisan {a.slug} is source_verified_public but marked is_participating_seller=True")
            if a.is_demo:
                errors.append(f"Artisan {a.slug} is source_verified_public but marked is_demo=True")

        # 2. Check duplicate external codes or slugs
        ext_codes = [p.external_product_code for p in pub_products if p.external_product_code]
        dupes = [k for k, v in Counter(ext_codes).items() if v > 1]
        if dupes:
            errors.append(f"Duplicate external_product_code values: {dupes}")

        # 3. Check every product
        missing_images = []
        for p in products:
            if p.category not in ALLOWED_CATEGORIES:
                errors.append(f"Product {p.id} ({p.slug}) has invalid category '{p.category}'")
            if p.artisan_id not in art_by_id:
                errors.append(f"Product {p.id} references missing artisan_id={p.artisan_id}")
            else:
                parent = art_by_id[p.artisan_id]
                if p.listing_type != parent.listing_type:
                    errors.append(f"Product {p.slug} listing_type={p.listing_type} != seller listing_type={parent.listing_type}")

            if p.listing_type == "source_verified_public":
                if not (p.source_url or "").startswith("https://"):
                    errors.append(f"Verified product {p.slug} missing https source_url")
                if not p.verified_at:
                    errors.append(f"Verified product {p.slug} missing verified_at")
                if not p.image_license:
                    errors.append(f"Verified product {p.slug} missing image_license")
                if p.price_aed is not None and p.price_aed <= 0:
                    errors.append(f"Verified product {p.slug} has non-positive price {p.price_aed}")
                if p.image_url in {"/images/crafts/palm-weaving.png", "/images/crafts/baskets.png"}:
                    errors.append(f"Verified product {p.slug} must not display AI-generated imagery ({p.image_url})")
                if not p.image_is_representative:
                    warnings.append(f"Verified product {p.slug} not marked image_is_representative")

            if p.image_url.startswith("/"):
                local_file = PUBLIC_DIR / p.image_url.lstrip("/")
                if not local_file.exists():
                    missing_images.append(f"{p.slug} -> {p.image_url}")

        if missing_images:
            errors.append(f"Missing local image files: {missing_images[:10]}")

        # 4. Check provenance coverage
        prov_prod_ids = {pr.entity_id for pr in provenances if pr.entity_type == "product"}
        prov_art_ids = {pr.entity_id for pr in provenances if pr.entity_type == "artisan"}
        for a in pub_artisans:
            if a.id not in prov_art_ids:
                errors.append(f"Missing SourceProvenance row for verified artisan {a.slug}")
        for p in pub_products:
            if p.id not in prov_prod_ids:
                errors.append(f"Missing SourceProvenance row for verified product {p.slug}")

        liwa_dhafra_count = sum(
            1
            for p in pub_products
            if art_by_id[p.artisan_id].region and ("liwa" in art_by_id[p.artisan_id].region.lower() or "dhafra" in art_by_id[p.artisan_id].region.lower())
        )

        return {
            "passed": len(errors) == 0,
            "error_count": len(errors),
            "warning_count": len(warnings),
            "errors": errors,
            "warnings": warnings,
            "counts": {
                "source_verified_businesses": len(pub_artisans),
                "participating_artisans": len(part_artisans),
                "demo_workshops": len(demo_artisans),
                "source_verified_products": len(pub_products),
                "verified_liwa_al_dhafra_products": liwa_dhafra_count,
                "verified_priced_products": sum(1 for p in pub_products if p.price_aed is not None),
                "verified_price_on_request_products": sum(1 for p in pub_products if p.price_aed is None),
                "participating_products": len(part_products),
                "demo_products": len(demo_products),
                "total_products": len(products),
                "provenance_records": len(provenances),
                "cultural_stories": len(stories),
                "genuine_participant_feedback_preserved": feedback_count,
                "categories_with_verified_products": len({p.category for p in pub_products}),
            },
        }


if __name__ == "__main__":
    result = run_validation()
    print(json.dumps(result, indent=2, ensure_ascii=False))
    if not result["passed"]:
        sys.exit(1)
