# ATHAR AI | أثر — Technical Architecture

## 1. Local-First, Zero-Mandatory-Paid-API Architecture

ATHAR AI runs cleanly on standard Windows/Linux laptops (`127.0.0.1:8000` backend + `127.0.0.1:3000` frontend) without requiring Docker, Kubernetes, external vector clusters, or paid cloud keys, while maintaining clean interfaces for PostgreSQL, Gemini 2.5 Flash, Ollama, and Whisper.

```mermaid
flowchart TB
    subgraph Client["Next.js 14 Bilingual Web App (EN LTR / AR RTL — 127.0.0.1:3000)"]
        PUB["Landing · Marketplace · Artisans · Product Detail · Participant Validation"]
        AIUI["AI Discovery · ATHAR Journey · Digital Heritage Passport · ATHAR Memory"]
        STUDIO["Artisan Onboarding · Artisan Studio + Opportunity Agent"]
        ORG["Organizer Analytics (Live DB) · ATHAR Impact Simulator (Hypothetical)"]
    end

    subgraph API["FastAPI REST API + Server-Side RBAC (127.0.0.1:8000/api/v1)"]
        SEC["PBKDF2-SHA256 · HS256 JWT · RBAC · Rate Limiter · Upload & Injection Guard"]
        DOM["Artisans · Products · QR SVG · Passport · Favorites · Inquiries · Feedback"]
        ENG["Hybrid Discovery · Constrained Journey Optimizer · Bounded Agent Runtime"]
        ANA["Real DB Event Aggregation (Gini + Shannon) · Economic Continuity Simulator"]
    end

    subgraph Data["Persistence & Pluggable Providers"]
        SQL["SQLite (athar.db, WAL + busy_timeout=5000) — PostgreSQL-Ready ORM"]
        UPL["Sanitized Local Media (/uploads/images, /uploads/audio)"]
        PRV["AI Providers: Gemini 2.5 Flash / Ollama / Whisper / Local Deterministic NLP"]
    end

    Client <-->|JSON / Multipart REST + Bearer JWT| API
    API --> Data
```

## 2. Database Schema (15 SQLAlchemy ORM Tables)
`users`, `artisans`, `products`, `product_media`, `visitor_preferences`, `favorites`, `heritage_passports`, `qr_codes`, `passport_stamps`, `inquiries`, `analytics_events`, `ai_generation_records`, `audit_logs`, `saved_journeys`, and `participant_feedback` (isolated from demo resets so genuine participant feedback is never overwritten).

## 3. Key Engineering Guarantees
- **Server-Side Authorization:** RBAC enforced on every privileged route (`/products`, `/media/upload`, `/ai/onboarding/analyze`, `/ai/transcribe`, `/agent/opportunities`, `/analytics/organizer`).
- **Upload Security:** Chunked size-bounded reads (`10 MB`), extension + MIME allowlists, image magic-byte + Pillow `Image.verify()`, UUID filename sanitization, `Path.is_relative_to()` containment, and safe `image_url` scheme checks.
- **SQLite Concurrency:** `PRAGMA foreign_keys=ON`, `PRAGMA busy_timeout=5000`, and one-time `PRAGMA journal_mode=WAL` initialization.
