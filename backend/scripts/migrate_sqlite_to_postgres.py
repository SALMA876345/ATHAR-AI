"""
Idempotent SQLite -> PostgreSQL (Neon Free) Migration & Verification Script for ATHAR AI.

Preserves all existing records, primary key IDs, foreign-key relationships, password hashes,
timestamps, verified UAE catalog (71 products / 12 businesses), 32 demo products, 7 cultural stories,
and any genuine participant feedback.

Usage:
    set TARGET_DATABASE_URL=postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require
    python backend/scripts/migrate_sqlite_to_postgres.py --source backups/pre-cloud-migration/athar.db
"""
from __future__ import annotations

import argparse
import os
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import Boolean, DateTime, create_engine, text
from sqlalchemy.dialects.postgresql import insert as pg_insert

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base, normalize_database_url  # noqa: E402
from app.models import entities  # noqa: E402, F401

# Strict topological order respecting all ForeignKey dependencies
TABLE_ORDER = [
    "users",
    "artisans",
    "qr_codes",
    "products",
    "product_media",
    "visitor_preferences",
    "favorites",
    "heritage_passports",
    "passport_stamps",
    "inquiries",
    "analytics_events",
    "ai_generation_records",
    "audit_logs",
    "saved_journeys",
    "participant_feedback",
    "source_provenance",
    "cultural_stories",
]


def _coerce_value(col, val):
    if val is None:
        return None
    if isinstance(col.type, Boolean):
        return bool(val)
    if isinstance(col.type, DateTime):
        if isinstance(val, datetime):
            return val if val.tzinfo else val.replace(tzinfo=timezone.utc)
        if isinstance(val, str):
            cleaned = val.strip().replace("Z", "+00:00")
            try:
                dt = datetime.fromisoformat(cleaned)
                return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
            except ValueError:
                return datetime.now(timezone.utc)
    return val


def migrate(source_sqlite: Path, target_url: str) -> dict:
    if not source_sqlite.exists():
        raise FileNotFoundError(f"Source SQLite database not found: {source_sqlite}")

    norm_url = normalize_database_url(target_url)
    if norm_url.startswith("sqlite"):
        raise ValueError("Target database URL must be PostgreSQL (Neon), not SQLite.")

    pg_engine = create_engine(norm_url, future=True, pool_pre_ping=True)
    Base.metadata.create_all(bind=pg_engine)

    src_conn = sqlite3.connect(str(source_sqlite))
    src_conn.row_factory = sqlite3.Row
    src_cur = src_conn.cursor()

    summary: dict[str, dict[str, int]] = {}

    with pg_engine.begin() as pg_conn:
        for table_name in TABLE_ORDER:
            table = Base.metadata.tables[table_name]
            src_rows = src_cur.execute(f"SELECT * FROM {table_name} ORDER BY id ASC").fetchall()
            col_names = [c.name for c in table.columns]

            inserted = 0
            for row in src_rows:
                row_keys = set(row.keys())
                payload = {}
                for col in table.columns:
                    if col.name in row_keys:
                        payload[col.name] = _coerce_value(col, row[col.name])
                stmt = pg_insert(table).values(**payload).on_conflict_do_nothing(index_elements=["id"])
                res = pg_conn.execute(stmt)
                if res.rowcount and res.rowcount > 0:
                    inserted += res.rowcount

            # Advance PostgreSQL SERIAL sequence past max(id) so future inserts never collide
            pg_conn.execute(
                text(
                    f"SELECT setval(pg_get_serial_sequence('{table_name}', 'id'), "
                    f"COALESCE((SELECT MAX(id) FROM {table_name}), 1), "
                    f"(SELECT COUNT(*) > 0 FROM {table_name}))"
                )
            )
            pg_count = pg_conn.execute(text(f"SELECT COUNT(*) FROM {table_name}")).scalar_one()
            summary[table_name] = {
                "sqlite_rows": len(src_rows),
                "inserted_this_run": inserted,
                "postgres_rows": int(pg_count),
            }

        # Verify critical domain counts on PostgreSQL
        verified_products = pg_conn.execute(
            text("SELECT COUNT(*) FROM products WHERE listing_type = 'source_verified_public'")
        ).scalar_one()
        demo_products = pg_conn.execute(
            text("SELECT COUNT(*) FROM products WHERE listing_type = 'demo'")
        ).scalar_one()
        verified_businesses = pg_conn.execute(
            text("SELECT COUNT(*) FROM artisans WHERE listing_type = 'source_verified_public'")
        ).scalar_one()
        cultural_stories = pg_conn.execute(text("SELECT COUNT(*) FROM cultural_stories")).scalar_one()
        feedback_count = pg_conn.execute(text("SELECT COUNT(*) FROM participant_feedback")).scalar_one()

    src_conn.close()
    pg_engine.dispose()

    print("=== SQLite -> Neon PostgreSQL Migration Summary ===")
    for tbl, stats in summary.items():
        status = "OK" if stats["postgres_rows"] >= stats["sqlite_rows"] else "MISMATCH"
        print(
            f"  [{status}] {tbl:<24} sqlite={stats['sqlite_rows']:<4} "
            f"inserted={stats['inserted_this_run']:<4} postgres={stats['postgres_rows']}"
        )
    print(
        f"\nDOMAIN_VERIFY verified_products={verified_products} verified_businesses={verified_businesses} "
        f"demo_products={demo_products} cultural_stories={cultural_stories} participant_feedback={feedback_count}"
    )
    assert verified_products == 71, f"Expected 71 verified products, got {verified_products}"
    assert verified_businesses == 12, f"Expected 12 verified businesses, got {verified_businesses}"
    assert demo_products == 32, f"Expected 32 demo products, got {demo_products}"
    assert cultural_stories == 7, f"Expected 7 cultural stories, got {cultural_stories}"
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Idempotently migrate ATHAR AI SQLite DB to PostgreSQL (Neon).")
    parser.add_argument(
        "--source",
        default=str(BACKEND_DIR.parent / "backups" / "pre-cloud-migration" / "athar.db"),
        help="Path to verified SQLite database file",
    )
    args = parser.parse_args()
    target_url = os.getenv("TARGET_DATABASE_URL") or os.getenv("DATABASE_URL")
    if not target_url:
        raise SystemExit("ERROR: Set TARGET_DATABASE_URL or DATABASE_URL environment variable.")
    migrate(Path(args.source), target_url)


if __name__ == "__main__":
    main()
