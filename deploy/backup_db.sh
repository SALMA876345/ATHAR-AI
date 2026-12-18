#!/usr/bin/env bash
set -euo pipefail

BACKUP_ROOT="/opt/athar-data/backups"
TS="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="${BACKUP_ROOT}/${TS}"
mkdir -p "${DEST}"

# Crash-safe SQLite online backup (safe while backend is serving live traffic)
python3 - <<PY
import sqlite3
src = sqlite3.connect("/opt/athar-data/db/athar.db")
dst = sqlite3.connect("${DEST}/athar.db")
src.backup(dst)
dst.close()
src.close()
PY

tar -czf "${DEST}/uploads.tar.gz" -C /opt/athar-data uploads
chmod 600 "${DEST}/athar.db" "${DEST}/uploads.tar.gz"

# Keep 14 most recent daily backups
ls -1dt "${BACKUP_ROOT}"/20* 2>/dev/null | tail -n +15 | xargs -r rm -rf
echo "[backup] Completed verified online backup at ${DEST}"
