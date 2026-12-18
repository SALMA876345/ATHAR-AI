# ATHAR AI | أثر — Reproducible Zero-Card Cloud Deployment Instructions

This guide reproduces the live AED 0 cloud deployment (**Vercel Hobby Free + Render Free + Neon Free PostgreSQL**) from https://github.com/SALMA876345/ATHAR-AI with **zero credit card or payment information**.

---

## 1. Neon Free PostgreSQL Setup
1. Sign in at https://console.neon.tech with GitHub (no card required) and create a Free project.
2. Link locally via Neon CLI:
   ```powershell
   npm i -g neon@latest
   neon login
   neon init -y --agent antigravity --org-id <ORG_ID> --project-id <PROJECT_ID>
   ```
3. Migrate the verified catalog & seed database idempotently (reads `DATABASE_URL_UNPOOLED` from gitignored `.env.local`):
   ```powershell
   python backend\scripts\migrate_sqlite_to_postgres.py --source backups\pre-cloud-migration\athar.db
   ```

## 2. Render Free FastAPI Backend (`render.yaml`)
1. Sign in at https://dashboard.render.com with GitHub (no card required).
2. Deploy `SALMA876345/ATHAR-AI` using `render.yaml` (`plan: free`, `region: frankfurt`, `runtime: python`):
   - **Build Command:** `pip install --no-cache-dir -r backend/requirements.txt`
   - **Start Command:** `python backend/scripts/start_render.py`
   - **Health Check:** `/api/v1/health`
   - **Required Environment Variables:**
     - `PYTHON_VERSION=3.11.11`
     - `APP_ENV=production`
     - `ATHAR_PUBLIC_TESTING_MODE=true`
     - `SECRET_KEY=<64-char random hex>`
     - `DATABASE_URL=<Neon pooled PostgreSQL URI>`
     - `FRONTEND_URL=https://<your-vercel-domain>`
     - `CORS_ORIGINS=https://<your-vercel-domain>`
   - **Optional Persistent Media Variables (Cloudinary Free):** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

## 3. Vercel Hobby Free Frontend (`frontend/`)
1. Sign in at https://vercel.com with GitHub (**Hobby Free**, no card required).
2. Deploy from `frontend/`:
   ```powershell
   cd frontend
   vercel link --yes --project athar-ai
   "https://<your-render-backend>.onrender.com" | vercel env add BACKEND_INTERNAL_URL production --force
   vercel deploy --prod --yes
   ```
   *(Leave `NEXT_PUBLIC_API_URL` unset so all browser requests stay same-origin `/api/v1` via `frontend/next.config.mjs` rewrites.)*

## 4. Production Verification
```powershell
$env:CLOUD_PROD_URL = "https://<your-vercel-domain>"
cd frontend
node tests/verify-cloud-production.mjs
```
