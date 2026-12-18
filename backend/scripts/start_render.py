"""
Production startup script for Render Free Web Service (works with Neon PostgreSQL or SQLite).
Performs idempotent schema initialization (never wipes or overwrites existing records),
and starts Uvicorn bound to 0.0.0.0:$PORT with single-worker low-memory configuration (<= 250 MB RSS).
"""
from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import func, select  # noqa: E402

from app.database import SessionLocal, init_db  # noqa: E402
from app.models.entities import Product  # noqa: E402


def ensure_database_ready() -> None:
    init_db()
    with SessionLocal() as db:
        count = db.execute(select(func.count(Product.id))).scalar_one()
    if count == 0:
        print("[start_render] Empty database detected — running idempotent seed + real catalog import...", flush=True)
        subprocess.run([sys.executable, str(BACKEND_DIR / "scripts" / "seed_demo.py")], check=True)
        import_script = BACKEND_DIR / "scripts" / "import_real_catalog.py"
        if import_script.exists():
            subprocess.run([sys.executable, str(import_script)], check=True)
    else:
        print(f"[start_render] Existing database ready with {count} products — preserving all records.", flush=True)


def main() -> None:
    ensure_database_ready()
    port = os.getenv("PORT", "8000")
    cmd = [
        sys.executable,
        "-m",
        "uvicorn",
        "app.main:app",
        "--app-dir",
        str(BACKEND_DIR),
        "--host",
        "0.0.0.0",
        "--port",
        str(port),
        "--workers",
        "1",
        "--proxy-headers",
        "--forwarded-allow-ips=*",
    ]
    os.execv(sys.executable, cmd)


if __name__ == "__main__":
    main()
