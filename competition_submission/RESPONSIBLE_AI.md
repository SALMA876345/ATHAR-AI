# ATHAR AI | أثر — Responsible AI, Security & Governance

## 1. Core Responsible AI Principles Built Into Code

1. **Human-in-the-Loop Publishing & Editing:**
   - `POST /api/v1/products` rejects `human_confirmed=False` (`HTTP 400`); `PATCH /api/v1/products/{id}` prevents clearing `human_confirmed` on published products.
   - `POST /api/v1/agent/opportunities/apply` requires `human_approved=True` (`HTTP 400`).
2. **Zero Autonomous Pricing:** Attempting to pass `price_aed` (or identity fields) to the Opportunity Agent apply endpoint is rejected server-side with `HTTP 403 Forbidden`.
3. **No Fabricated Products, Prices, Memories, or Participants:**
   - Discovery, ATHAR Journey, and ATHAR Memory return **only real SQLite rows**.
   - Onboarding never auto-fills `confirmed_facts.price_aed` from unconfirmed prose or LLM guesses.
   - ATHAR Memory explicitly distinguishes **recorded digital interactions** from **verified physical attendance** and never sends automated external marketing messages.
   - `participant_feedback` is isolated from synthetic demo seeds and contains **zero fabricated human responses**.
4. **Zero Sensitive Demographic Profiling:** Recommendations rely exclusively on query intent, craft categories, explicit budget bounds, and aggregate catalog visibility.
5. **Prompt-Injection & Untrusted Data Resistance:** Untrusted inputs are sanitized, scanned against 12 EN/AR injection families (`100%` 12/12 detection on held-out adversarial suite), stripped of override directives, and wrapped as untrusted data delimiters when calling external LLMs.

## 2. Security Controls Verified by Automated Tests
- Salted PBKDF2-HMAC-SHA256 (`150,000` iterations) + constant-time verification + HS256 JWT.
- Server-side RBAC on all artisan/organizer/AI/upload routes (`test_authentication_and_rbac_enforced_server_side`, `test_phase2_p0_security_fixes`).
- Chunked upload size enforcement (`10 MB`), strict MIME + extension allowlists, Pillow `Image.verify()`, UUID filenames, `Path.is_relative_to()` containment, and safe `image_url` scheme validation.
- Public `/analytics/event` restricted to safe browsing signals with FK validation (preventing KPI spoofing and unhandled 500s).
- Bounded agent tool allowlists (`ToolAuthorizationError`) and step limits (`AgentStepLimitError`).
- Security scope disclaimer: MVP controls are verified by unit/integration tests and do not claim formal production security certification.
