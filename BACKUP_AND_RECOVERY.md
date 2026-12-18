# ATHAR AI | أثر — Backup, Recovery & Operations Guide

## 1. Verified Pre-Cloud Local Backup

- **Location (Gitignored, Local Machine Only):** `backups/pre-cloud-migration/`
  - `athar.db` (`708,608` bytes, SHA-256 `5165a88bfcfb163cd17740c66d35fbb53e07c4439c75d5bddc0f27cee97ab515`, created via Python `sqlite3.backup()` online API)
  - `uploads/` (all `29` local upload files preserved)

## 2. Cloud Database Backup & Point-in-Time Recovery (Neon PostgreSQL)

- **Neon Project:** `ATHAR AI` (`frosty-dawn-83702030`) · Branch `production`
- **Neon Console:** https://console.neon.tech/app/projects/frosty-dawn-83702030/
- Neon Free automatically retains point-in-time history (instant branching/restore in Neon Console).
- **Manual Export of Genuine Participant Feedback (Local Only — Never Commit):**
  ```powershell
  # Set DATABASE_URL from .env.local, then export anonymous CSV locally
  python backend\scripts\export_participant_feedback.py
  ```

## 3. Recovery Procedures

### A. Backend Unresponsive or Stale on Render
1. Check health: `https://athar-ai-one.vercel.app/api/v1/health` (allow up to 50 seconds if Render Free was asleep after 15 minutes of inactivity).
2. Restart backend via Render CLI or Dashboard (`https://dashboard.render.com`):
   ```powershell
   render restart srv-dcihgq29lscs73dpdttg --confirm
   ```
3. Inspect logs:
   ```powershell
   render logs -r srv-dcihgq29lscs73dpdttg --limit 100 -o text
   ```

### B. Re-Sync Database from Verified SQLite Backup (Idempotent)
Safe to re-run at any time (`ON CONFLICT (id) DO NOTHING` preserves all live registrations and genuine participant feedback):
```powershell
python backend\scripts\migrate_sqlite_to_postgres.py --source backups\pre-cloud-migration\athar.db
```

### C. Redeploy Frontend to Vercel
```powershell
cd frontend
vercel deploy --prod --yes
```

### D. Free Uptime Monitoring (Legitimate, No Artificial Keep-Alive)
- Use Render Dashboard Events/Logs + Neon Console Monitoring (built-in, zero cost) to track errors, memory, and monthly 100 CU-hour consumption.
- Do **not** configure 5-minute external pingers intended to defeat Render Free's 15-minute idle sleep policy.
