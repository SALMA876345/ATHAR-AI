#!/bin/sh
set -e

mkdir -p /app/data /app/uploads

# Idempotent first-boot initialization ONLY when database does not yet exist or is empty.
# Preserves migrated production database, verified catalog, and genuine participant feedback across restarts & reboots.
python - <<'PY'
import os, sqlite3, subprocess, sys
from pathlib import Path

db_path = Path("/app/data/athar.db")
needs_seed = not db_path.exists() or db_path.stat().st_size == 0
if not needs_seed:
    try:
        conn = sqlite3.connect(str(db_path))
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
        if "products" not in tables:
            needs_seed = True
        else:
            count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
            needs_seed = count == 0
        conn.close()
    except Exception:
        needs_seed = True

if needs_seed:
    print("[entrypoint] Empty database detected — initializing demo seed + verified UAE catalog...", flush=True)
    subprocess.run([sys.executable, "scripts/seed_demo.py"], check=True)
    if Path("scripts/import_real_catalog.py").exists():
        subprocess.run([sys.executable, "scripts/import_real_catalog.py"], check=True)
else:
    print("[entrypoint] Existing database detected — preserving all records and participant feedback.", flush=True)
PY

exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers --forwarded-allow-ips='*'
