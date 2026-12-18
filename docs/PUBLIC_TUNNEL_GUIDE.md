# ATHAR AI | أثر — Optional Local Cloudflare Tunnel Fallback Guide

> **Note:** ATHAR AI is now deployed permanently in the cloud at **https://athar-ai-one.vercel.app/en** (Vercel Hobby Free + Render Free + Neon Free PostgreSQL — AED 0, no credit card, works when your laptop is off). Use the local Cloudflare Tunnel scripts below **only** if you ever need a temporary tunnel from your local Windows machine.

---

## Security Controls Active in Public Testing Mode (`ATHAR_PUBLIC_TESTING_MODE=true`)

1. **Same-Origin Reverse Proxy (`frontend/next.config.mjs`):**
   - Only the Next.js frontend (`127.0.0.1:3000`) is exposed through Cloudflare Tunnel.
   - All browser calls go to same-origin `/api/v1/*` and `/uploads/*`, which Next.js proxies internally to `127.0.0.1:8000`. Remote browsers never request `127.0.0.1`.
2. **Privileged Demo Accounts Locked Server-Side:**
   - `POST /api/v1/auth/login` rejects `artisan@athar-demo.ae` and `organizer@athar-demo.ae` with **`HTTP 403 Forbidden`**.
   - `GET /api/v1/auth/demo-accounts` exposes only the non-privileged `visitor@athar-demo.ae` account.
   - `POST /api/v1/auth/register` restricts remote self-registration strictly to `role="visitor"` (`HTTP 403` for `artisan`).
3. **Private Records & Admin Endpoints Protected:**
   - `/api/v1/docs`, `/api/v1/redoc`, and `/api/v1/openapi.json` are disabled in public testing mode (`404`).
   - `/api/v1/analytics/organizer` requires Organizer JWT (`401`/`403` for unauthenticated or visitor callers).
   - `GET /api/v1/feedback/summary` redacts individual free-text participant comments for non-organizer callers while preserving aggregate counts and averages.
   - No API keys, secrets, or local paths are exposed in frontend bundles or API responses.
   - A fresh cryptographic random `SECRET_KEY` is generated at runtime when starting via `scripts/start_tunnel.ps1`.

---

## How to Stop the Tunnel & Servers

Run from the repository root (`c:\Users\Acer\Downloads\ATHAR AI`):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\stop_tunnel.ps1
```

## How to Restart the Public Testing Tunnel

Run from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start_tunnel.ps1
```

`cloudflared` prints a fresh public HTTPS URL (`https://<subdomain>.trycloudflare.com`). Share:
- **English:** `https://<subdomain>.trycloudflare.com/en`
- **Arabic (RTL):** `https://<subdomain>.trycloudflare.com/ar`
- **Participant Feedback (EN):** `https://<subdomain>.trycloudflare.com/en/feedback`
- **Participant Feedback (AR):** `https://<subdomain>.trycloudflare.com/ar/feedback`

> **Note:** Cloudflare Quick Tunnels generate a new temporary `*.trycloudflare.com` hostname each time `cloudflared` restarts and remain active only while this computer and `cloudflared` remain running. `scripts/start_tunnel.ps1` uses `--protocol http2` for reliability on networks that block UDP QUIC. If Cloudflare returns a temporary `429` rate limit after repeated restarts, wait 2–5 minutes before retrying (or connect a free Cloudflare Named Tunnel for a permanent hostname). Your SQLite database (`backend/data/athar.db`) and genuine participant feedback remain saved locally across restarts.
