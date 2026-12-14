"""Safe, idempotent, non-destructive database schema migration and verified real-world catalog importer."""
from __future__ import annotations

import json
import os
import secrets
import shutil
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models.entities import (
    Artisan,
    CulturalStory,
    Favorite,
    HeritagePassport,
    Inquiry,
    ParticipantFeedback,
    PassportStamp,
    Product,
    SourceProvenance,
    User,
)
from app.security.auth import hash_password
from app.services.passport.qr_service import ensure_artisan_qr

DATA_DIR = REPO_ROOT / "data" / "real_catalog"


def _sqlite_db_path() -> Path | None:
    url = settings.database_url
    if url.startswith("sqlite:///"):
        raw = url.replace("sqlite:///", "", 1)
        p = Path(raw)
        if not p.is_absolute():
            p = BACKEND_DIR / p
        return p
    return None


def backup_database(db_path: Path) -> Path | None:
    if not db_path.exists():
        return None
    bak = db_path.with_suffix(".db.pre_real_catalog.bak")
    if not bak.exists():
        shutil.copy2(db_path, bak)
    return bak


def migrate_sqlite_schema(db_path: Path) -> Dict[str, Any]:
    """Safely upgrade existing SQLite tables without dropping or losing any existing rows."""
    report: Dict[str, Any] = {"added_artisan_columns": [], "products_rebuilt_for_nullable_price": False, "fk_errors": []}
    if not db_path.exists():
        Base.metadata.create_all(bind=engine)
        return report

    conn = sqlite3.connect(str(db_path), isolation_level=None)
    try:
        cur = conn.cursor()
        # 1. Check artisans columns
        art_cols = {row[1]: row for row in cur.execute("PRAGMA table_info(artisans)").fetchall()}
        if art_cols:
            new_art_cols = [
                ("listing_type", "VARCHAR(32) NOT NULL DEFAULT 'demo'"),
                ("source_url", "VARCHAR(500) NOT NULL DEFAULT ''"),
                ("region", "VARCHAR(120) NOT NULL DEFAULT 'Liwa / Al Dhafra'"),
                ("verified_at", "VARCHAR(40) NOT NULL DEFAULT ''"),
                ("is_participating_seller", "BOOLEAN NOT NULL DEFAULT 0"),
            ]
            for col_name, col_ddl in new_art_cols:
                if col_name not in art_cols:
                    cur.execute(f"ALTER TABLE artisans ADD COLUMN {col_name} {col_ddl}")
                    report["added_artisan_columns"].append(col_name)
            # Ensure existing demo artisans have listing_type='demo' and non-demo participating ones are labeled cleanly
            cur.execute("UPDATE artisans SET listing_type='demo' WHERE is_demo=1 AND (listing_type='' OR listing_type IS NULL)")
            cur.execute("UPDATE artisans SET listing_type='participating_artisan', is_participating_seller=1 WHERE is_demo=0 AND listing_type='demo'")

        # 2. Check products columns & nullable price_aed
        prod_cols = {row[1]: row for row in cur.execute("PRAGMA table_info(products)").fetchall()}
        if prod_cols:
            price_notnull = prod_cols.get("price_aed", (None, None, None, 1))[3]
            missing_prod_cols = [
                c for c in (
                    "listing_type",
                    "source_url",
                    "image_source_url",
                    "image_license",
                    "image_is_representative",
                    "verified_at",
                    "verification_status",
                    "external_product_code",
                )
                if c not in prod_cols
            ]
            if price_notnull == 1 or missing_prod_cols:
                # Atomic SQLite table rebuild so price_aed becomes nullable while keeping 100% of existing rows & IDs
                cur.execute("PRAGMA foreign_keys = OFF")
                cur.execute("BEGIN IMMEDIATE")
                cur.execute(
                    """
                    CREATE TABLE products_new (
                        id INTEGER NOT NULL PRIMARY KEY,
                        artisan_id INTEGER NOT NULL REFERENCES artisans(id) ON DELETE CASCADE,
                        slug VARCHAR(180) NOT NULL UNIQUE,
                        title_en VARCHAR(220) NOT NULL,
                        title_ar VARCHAR(220) NOT NULL,
                        description_en TEXT NOT NULL DEFAULT '',
                        description_ar TEXT NOT NULL DEFAULT '',
                        cultural_story_en TEXT NOT NULL DEFAULT '',
                        cultural_story_ar TEXT NOT NULL DEFAULT '',
                        category VARCHAR(80) NOT NULL,
                        tags_json TEXT NOT NULL DEFAULT '[]',
                        materials_en VARCHAR(240) NOT NULL DEFAULT '',
                        materials_ar VARCHAR(240) NOT NULL DEFAULT '',
                        price_aed FLOAT NULL,
                        availability_status VARCHAR(32) NOT NULL DEFAULT 'available',
                        stock_quantity INTEGER NOT NULL DEFAULT 1,
                        dimensions_note VARCHAR(160) NOT NULL DEFAULT '',
                        image_url VARCHAR(500) NOT NULL DEFAULT '/images/crafts/palm-weaving.png',
                        listing_type VARCHAR(32) NOT NULL DEFAULT 'demo',
                        source_url VARCHAR(500) NOT NULL DEFAULT '',
                        image_source_url VARCHAR(500) NOT NULL DEFAULT '',
                        image_license VARCHAR(240) NOT NULL DEFAULT '',
                        image_is_representative BOOLEAN NOT NULL DEFAULT 0,
                        verified_at VARCHAR(40) NOT NULL DEFAULT '',
                        verification_status VARCHAR(32) NOT NULL DEFAULT 'demo_synthetic',
                        external_product_code VARCHAR(80) NULL,
                        is_published BOOLEAN NOT NULL DEFAULT 1,
                        ai_generated_metadata_json TEXT NOT NULL DEFAULT '{}',
                        human_confirmed BOOLEAN NOT NULL DEFAULT 1,
                        is_demo BOOLEAN NOT NULL DEFAULT 0,
                        created_at DATETIME NOT NULL,
                        updated_at DATETIME NOT NULL
                    )
                    """
                )
                lt_expr = "listing_type" if "listing_type" in prod_cols else "CASE WHEN is_demo=1 THEN 'demo' ELSE 'participating_artisan' END"
                vs_expr = "verification_status" if "verification_status" in prod_cols else "CASE WHEN is_demo=1 THEN 'demo_synthetic' ELSE 'artisan_confirmed' END"
                su_expr = "source_url" if "source_url" in prod_cols else "''"
                isu_expr = "image_source_url" if "image_source_url" in prod_cols else "''"
                il_expr = "image_license" if "image_license" in prod_cols else "''"
                iir_expr = "image_is_representative" if "image_is_representative" in prod_cols else "0"
                va_expr = "verified_at" if "verified_at" in prod_cols else "''"
                epc_expr = "external_product_code" if "external_product_code" in prod_cols else "NULL"

                cur.execute(
                    f"""
                    INSERT INTO products_new (
                        id, artisan_id, slug, title_en, title_ar, description_en, description_ar,
                        cultural_story_en, cultural_story_ar, category, tags_json, materials_en, materials_ar,
                        price_aed, availability_status, stock_quantity, dimensions_note, image_url,
                        listing_type, source_url, image_source_url, image_license, image_is_representative,
                        verified_at, verification_status, external_product_code,
                        is_published, ai_generated_metadata_json, human_confirmed, is_demo, created_at, updated_at
                    )
                    SELECT
                        id, artisan_id, slug, title_en, title_ar, description_en, description_ar,
                        cultural_story_en, cultural_story_ar, category, tags_json, materials_en, materials_ar,
                        price_aed, availability_status, stock_quantity, dimensions_note, image_url,
                        {lt_expr}, {su_expr}, {isu_expr}, {il_expr}, {iir_expr},
                        {va_expr}, {vs_expr}, {epc_expr},
                        is_published, ai_generated_metadata_json, human_confirmed, is_demo, created_at, updated_at
                    FROM products
                    """
                )
                cur.execute("DROP TABLE products")
                cur.execute("ALTER TABLE products_new RENAME TO products")
                cur.execute("CREATE INDEX IF NOT EXISTS ix_products_artisan_id ON products (artisan_id)")
                cur.execute("CREATE INDEX IF NOT EXISTS ix_products_category ON products (category)")
                cur.execute("CREATE INDEX IF NOT EXISTS ix_products_price_aed ON products (price_aed)")
                cur.execute("CREATE INDEX IF NOT EXISTS ix_products_listing_type ON products (listing_type)")
                cur.execute("CREATE INDEX IF NOT EXISTS ix_products_external_code ON products (external_product_code)")
                cur.execute("COMMIT")
                cur.execute("PRAGMA foreign_keys = ON")
                report["products_rebuilt_for_nullable_price"] = True

        fk_issues = cur.execute("PRAGMA foreign_key_check").fetchall()
        report["fk_errors"] = fk_issues
        conn.commit()
    finally:
        conn.close()

    # Create any new tables (source_provenance, cultural_stories) cleanly
    Base.metadata.create_all(bind=engine)
    return report


def import_real_catalog(db: Session) -> Dict[str, Any]:
    businesses = json.loads((DATA_DIR / "verified_businesses.json").read_text(encoding="utf-8"))
    products = json.loads((DATA_DIR / "verified_products.json").read_text(encoding="utf-8"))
    stories = json.loads((DATA_DIR / "cultural_stories.json").read_text(encoding="utf-8"))

    stats = {
        "businesses_inserted": 0,
        "businesses_updated": 0,
        "products_inserted": 0,
        "products_updated": 0,
        "stories_inserted": 0,
        "stories_updated": 0,
        "provenance_upserted": 0,
    }

    slug_to_artisan: Dict[str, Artisan] = {}

    for b in businesses:
        art = db.execute(select(Artisan).where(Artisan.slug == b["slug"])).scalar_one_or_none()
        if not art:
            # Non-login directory owner record for publicly documented non-participating business
            placeholder_email = f"public-directory+{b['slug']}@catalog.athar.local"
            user = db.execute(select(User).where(User.email == placeholder_email)).scalar_one_or_none()
            if not user:
                user = User(
                    email=placeholder_email,
                    full_name=b["business_name_en"],
                    full_name_ar=b["business_name_ar"],
                    password_hash=hash_password(secrets.token_urlsafe(32)),
                    role="artisan",
                    preferred_locale="en",
                    is_demo=False,
                )
                db.add(user)
                db.flush()

            art = Artisan(
                user_id=user.id,
                slug=b["slug"],
                business_name_en=b["business_name_en"],
                business_name_ar=b["business_name_ar"],
                craft_specialty_en=b["craft_specialty_en"],
                craft_specialty_ar=b["craft_specialty_ar"],
                bio_en=b["bio_en"],
                bio_ar=b["bio_ar"],
                heritage_story_en=b["heritage_story_en"],
                heritage_story_ar=b["heritage_story_ar"],
                location_en=b["location_en"],
                location_ar=b["location_ar"],
                village=b["village"],
                region=b["region"],
                avatar_url=b["avatar_url"],
                cover_url=b["cover_url"],
                years_active=int(b.get("years_active", 5)),
                qr_code_token=f"athar-pub-{b['slug'][:24]}",
                listing_type=b["listing_type"],
                source_url=b["source_url"],
                verified_at=b["verified_at"],
                is_participating_seller=bool(b["is_participating_seller"]),
                is_demo=False,
            )
            db.add(art)
            db.flush()
            ensure_artisan_qr(db, art)
            stats["businesses_inserted"] += 1
        else:
            art.business_name_en = b["business_name_en"]
            art.business_name_ar = b["business_name_ar"]
            art.craft_specialty_en = b["craft_specialty_en"]
            art.craft_specialty_ar = b["craft_specialty_ar"]
            art.bio_en = b["bio_en"]
            art.bio_ar = b["bio_ar"]
            art.heritage_story_en = b["heritage_story_en"]
            art.heritage_story_ar = b["heritage_story_ar"]
            art.location_en = b["location_en"]
            art.location_ar = b["location_ar"]
            art.village = b["village"]
            art.region = b["region"]
            art.avatar_url = b["avatar_url"]
            art.cover_url = b["cover_url"]
            art.listing_type = b["listing_type"]
            art.source_url = b["source_url"]
            art.verified_at = b["verified_at"]
            art.is_participating_seller = bool(b["is_participating_seller"])
            art.is_demo = False
            ensure_artisan_qr(db, art)
            stats["businesses_updated"] += 1

        slug_to_artisan[b["slug"]] = art

        # Upsert SourceProvenance for business
        prov = db.execute(
            select(SourceProvenance).where(
                SourceProvenance.entity_type == "artisan",
                SourceProvenance.external_code == b["slug"],
            )
        ).scalar_one_or_none()
        if not prov:
            prov = SourceProvenance(
                entity_type="artisan",
                entity_id=art.id,
                external_code=b["slug"],
                source_name=b["business_name_en"],
                source_url=b["source_url"],
                image_source_url="",
                image_license="Representative open-licensed craft visual",
                verification_status="source_verified",
                verified_at=b["verified_at"],
                notes="Publicly documented UAE business/institution; not an ATHAR partner.",
            )
            db.add(prov)
        else:
            prov.entity_id = art.id
            prov.source_url = b["source_url"]
            prov.verified_at = b["verified_at"]
        stats["provenance_upserted"] += 1

    # Upsert verified products
    for p in products:
        art = slug_to_artisan[p["seller_slug"]]
        prod = db.execute(
            select(Product).where(Product.external_product_code == p["external_product_code"])
        ).scalar_one_or_none()
        if not prod:
            prod = db.execute(select(Product).where(Product.slug == p["slug"])).scalar_one_or_none()

        if not prod:
            prod = Product(
                artisan_id=art.id,
                slug=p["slug"],
                title_en=p["title_en"],
                title_ar=p["title_ar"],
                description_en=p["description_en"],
                description_ar=p["description_ar"],
                cultural_story_en=p["cultural_story_en"],
                cultural_story_ar=p["cultural_story_ar"],
                category=p["category"],
                tags_json=json.dumps(p["tags"], ensure_ascii=False),
                materials_en=p["materials_en"],
                materials_ar=p["materials_ar"],
                price_aed=p["price_aed"],
                availability_status=p["availability_status"],
                stock_quantity=1 if p["availability_status"] == "available" else 0,
                dimensions_note=p["dimensions_note"],
                image_url=p["image_url"],
                listing_type=p["listing_type"],
                source_url=p["source_url"],
                image_source_url=p["image_source_url"],
                image_license=p["image_license"],
                image_is_representative=bool(p["image_is_representative"]),
                verified_at=p["verified_at"],
                verification_status=p["verification_status"],
                external_product_code=p["external_product_code"],
                is_published=True,
                ai_generated_metadata_json=json.dumps(
                    {
                        "source_provenance": p["source_url"],
                        "verified_at": p["verified_at"],
                        "listing_type": p["listing_type"],
                    },
                    ensure_ascii=False,
                ),
                human_confirmed=True,
                is_demo=False,
            )
            db.add(prod)
            db.flush()
            stats["products_inserted"] += 1
        else:
            prod.artisan_id = art.id
            prod.title_en = p["title_en"]
            prod.title_ar = p["title_ar"]
            prod.description_en = p["description_en"]
            prod.description_ar = p["description_ar"]
            prod.cultural_story_en = p["cultural_story_en"]
            prod.cultural_story_ar = p["cultural_story_ar"]
            prod.category = p["category"]
            prod.tags_json = json.dumps(p["tags"], ensure_ascii=False)
            prod.materials_en = p["materials_en"]
            prod.materials_ar = p["materials_ar"]
            prod.price_aed = p["price_aed"]
            prod.availability_status = p["availability_status"]
            prod.dimensions_note = p["dimensions_note"]
            prod.image_url = p["image_url"]
            prod.listing_type = p["listing_type"]
            prod.source_url = p["source_url"]
            prod.image_source_url = p["image_source_url"]
            prod.image_license = p["image_license"]
            prod.image_is_representative = bool(p["image_is_representative"])
            prod.verified_at = p["verified_at"]
            prod.verification_status = p["verification_status"]
            prod.external_product_code = p["external_product_code"]
            prod.is_demo = False
            stats["products_updated"] += 1

        prov = db.execute(
            select(SourceProvenance).where(
                SourceProvenance.entity_type == "product",
                SourceProvenance.external_code == p["external_product_code"],
            )
        ).scalar_one_or_none()
        if not prov:
            prov = SourceProvenance(
                entity_type="product",
                entity_id=prod.id,
                external_code=p["external_product_code"],
                source_name=p["seller_name_en"],
                source_url=p["source_url"],
                image_source_url=p["image_source_url"],
                image_license=p["image_license"],
                verification_status=p["verification_status"],
                verified_at=p["verified_at"],
                notes=f"Price: {p['price_display']} | Availability: {p['availability_status']}",
            )
            db.add(prov)
        else:
            prov.entity_id = prod.id
            prov.source_url = p["source_url"]
            prov.image_source_url = p["image_source_url"]
            prov.image_license = p["image_license"]
            prov.verified_at = p["verified_at"]
        stats["provenance_upserted"] += 1

    # Upsert cultural stories
    for st in stories:
        row = db.execute(select(CulturalStory).where(CulturalStory.slug == st["slug"])).scalar_one_or_none()
        if not row:
            db.add(CulturalStory(**st))
            stats["stories_inserted"] += 1
        else:
            for k, v in st.items():
                setattr(row, k, v)
            stats["stories_updated"] += 1

    db.commit()
    return stats


def snapshot_preserved_counts(db: Session) -> Dict[str, int]:
    return {
        "users": len(db.execute(select(User.id)).scalars().all()),
        "favorites": len(db.execute(select(Favorite.id)).scalars().all()),
        "passports": len(db.execute(select(HeritagePassport.id)).scalars().all()),
        "passport_stamps": len(db.execute(select(PassportStamp.id)).scalars().all()),
        "inquiries": len(db.execute(select(Inquiry.id)).scalars().all()),
        "genuine_participant_feedback": len(db.execute(select(ParticipantFeedback.id)).scalars().all()),
        "demo_artisans": len(db.execute(select(Artisan.id).where(Artisan.is_demo == True)).scalars().all()),  # noqa: E712
        "demo_products": len(db.execute(select(Product.id).where(Product.is_demo == True)).scalars().all()),  # noqa: E712
    }


def main() -> None:
    db_path = _sqlite_db_path()
    bak = backup_database(db_path) if db_path else None
    schema_report = migrate_sqlite_schema(db_path) if db_path else {}

    with SessionLocal() as db:
        before = snapshot_preserved_counts(db)
        import_stats = import_real_catalog(db)
        after = snapshot_preserved_counts(db)

    summary = {
        "migrated_at": datetime.now(timezone.utc).isoformat(),
        "database_path": str(db_path) if db_path else settings.database_url,
        "backup_path": str(bak) if bak else None,
        "schema_migration": schema_report,
        "preserved_before": before,
        "preserved_after": after,
        "import_stats": import_stats,
    }
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
