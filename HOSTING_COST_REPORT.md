# ATHAR AI | أثر — Zero-Cost Hosting & Resource Budget Report

**Actual Monthly Hosting Cost:** **AED 0.00 / month ($0.00)**  
**Payment Methods / Cards Attached:** **None (0 credit cards, 0 debit cards, 0 billing accounts)**  
**Free Hosting Expiration Date:** **None (Permanent free plans across all 3 active providers)**

---

## 1. Selected Zero-Card Production Stack Cost Breakdown

| Component | Provider & Plan | Card Required? | Monthly Cost | Free Quota | Measured Usage | Over-Quota Behavior |
|---|---|---:|---:|---|---|---|
| **Frontend (Next.js 14)** | Vercel **Hobby (Free)** | No | **AED 0** | 100 GB bandwidth / mo, permanent free tier | < 1 GB / mo expected for judges & testers | Throttled / paused — zero charges |
| **Backend (FastAPI + AI)** | Render **Free Web Service** (`frankfurt`) | No | **AED 0** | 750 shared instance hrs / mo (covers 1 service for full 31-day month = 744 hrs), 512 MB RAM | **215.2 MB RSS** measured (~297 MB free headroom) | Suspended until next month — zero charges |
| **Database (PostgreSQL)** | Neon **Free Tier** (`frosty-dawn-83702030`) | No | **AED 0** | 1 GB storage (never expires), 100 CU-hrs / mo (scales to zero after 5m idle) | ~2 MB used (< 0.2% of 1 GB quota) | Compute pauses until reset — zero charges |
| **Static Product Images** | GitHub + Vercel Edge CDN | No | **AED 0** | Included in Vercel Hobby | 100% of 103 catalog items served statically (`0` broken images) | — |
| **Dynamic Uploads (Optional)** | Cloudinary **Free** (optional env vars) | No | **AED 0** | 25 monthly credits, permanent free plan | Not yet required (`0` active DB records reference `/uploads/`) | Throttled — zero charges |

---

## 2. Rejected Paid / Card-Required Alternatives

- **Google Cloud Free Trial ($300 / 90 days):** Rejected because identity verification requires entering a debit/credit card.
- **Oracle Cloud Always Free:** Rejected because account verification requires a credit/debit card and suffers regional ARM capacity shortages.
- **Render Managed PostgreSQL Free:** Rejected because Render Free Postgres databases expire and are deleted after 30 days; replaced with **Neon Free PostgreSQL** (permanent, never expires).
- **Two Separate Render Free Web Services (Frontend + Backend):** Rejected because running 2 services splits 750 hours (~375 hrs each) and creates double 50-second cold starts; placing Next.js on **Vercel Hobby Free** keeps the homepage instant and dedicates 100% of Render's 750 hours to FastAPI.
