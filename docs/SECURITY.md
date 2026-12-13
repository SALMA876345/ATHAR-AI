# ATHAR AI | أثر — Security & Responsible AI Architecture

> **Scope Disclaimer:** ATHAR AI implements practical defense-in-depth engineering controls suitable for a competition MVP and local evaluation. It does **not** claim formal production security certification, penetration-test accreditation, or PCI-DSS compliance (no payment card data is processed or stored).

---

## 1. Implemented Security Controls

| Control Area | Implementation Details | Verified By |
|---|---|---|
| **Password Security** | Salted PBKDF2-HMAC-SHA256 (`150,000` iterations, 16-byte cryptographic salt, constant-time `hmac.compare_digest`). | `backend/app/security/auth.py` |
| **Session & Token Auth** | Signed HS256 JWT tokens with expiration (`ACCESS_TOKEN_EXPIRE_MINUTES`), bearer authentication via FastAPI dependencies. | `test_authentication_and_rbac_enforced_server_side` |
| **Server-Side RBAC** | Role guards (`visitor`, `artisan`, `organizer`) and resource ownership checks enforced strictly on FastAPI routes — never relying solely on frontend hiding. | `test_authentication_and_rbac_enforced_server_side` |
| **Input Validation** | Strict Pydantic v2 schemas for prices (`> 0`, `<= 50,000`), categories allowlist, string lengths, quantities, and HTML/script tag stripping. | `test_input_validation_and_upload_security` |
| **Upload Hardening & Path Traversal Defense** | Extension + MIME allowlists (`JPG/PNG/WEBP` for images, `WAV/MP3/WEBM/OGG/M4A` for audio), magic-byte signature verification for images, `10 MB` limit, user directory paths discarded, UUID-renamed filenames, resolved path containment check. | `test_input_validation_and_upload_security` |
| **Prompt-Injection Resistance** | Untrusted user text (queries & onboarding notes) is scanned for EN/AR instruction-override patterns, stripped of directive clauses, wrapped as untrusted data delimiters when calling external LLMs, and logged with `safety_flagged=True`. | `test_discovery_budget_constraints_arabic_and_prompt_injection`, `run_evaluation.py` (100% 4/4) |
| **Rate Limiting & Headers** | Sliding-window IP rate limiter (`180 req/min` default) + `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`. | `backend/app/main.py` |
| **Secret Management** | All optional API keys (`GEMINI_API_KEY`, `SECRET_KEY`) loaded from `.env` (gitignored); `.env.example` contains placeholders only. | `.gitignore`, `.env.example` |
| **Audit Logging** | Critical mutations (registration, login, product create/update/delete, inquiry creation/reply, opportunity agent applies) written to `audit_logs`. | `backend/app/models/entities.py` |

---

## 2. Responsible AI Safeguards

1. **Human Approval Gate:** Products require `human_confirmed=true` before publication; Opportunity Agent drafts require `human_approved=true` before applying.
2. **Prohibition of Autonomous Pricing:** The Artisan Opportunity Agent explicitly rejects `price_aed` mutations at the API layer (`HTTP 403 Forbidden`), verified in automated tests.
3. **Zero Demographic Profiling:** Discovery recommendations use only query intent, craft categories, explicit budget bounds, and aggregate view equity—never user demographics or sensitive attributes.
4. **Data Minimization:** Visitors only provide name and email (or optional contact note when sending an inquiry); browsing and AI discovery require zero personal data.
5. **Honest QR Verification:** Heritage Passport UI and API explicitly state that demo QR scans record digital storefront engagement and do not falsely claim cryptographic proof of physical attendance without rotating booth hardware.
6. **Transparent Demo Labeling:** All seeded artisan profiles, products, inquiries, and analytics events carry `is_demo=True` and visible UI badges.
