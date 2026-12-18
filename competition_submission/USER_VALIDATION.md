# ATHAR AI | أثر — Real Participant User Validation Report

> **STATUS: INCOMPLETE — AWAITING GENUINE HUMAN PARTICIPANTS (ZERO FABRICATED RESPONSES)**  
> Per scientific integrity and Tatweer Hackathon Milestone 3 rules, no synthetic or AI-generated user responses have been created. All fields below remain intentionally blank until real participants complete the live testing flow.

---

## 1. Built-In Bilingual Feedback Collection Mechanism

ATHAR AI includes a live, zero-PII bilingual validation interface hosted publicly in the cloud at:
- **English:** https://athar-ai-one.vercel.app/en/feedback
- **Arabic RTL:** https://athar-ai-one.vercel.app/ar/feedback
- **API Summary:** `GET https://athar-ai-one.vercel.app/api/v1/feedback/summary` (backed by isolated `participant_feedback` table in Neon Free PostgreSQL; individual comments are redacted publicly).

Collects only:
- Anonymous auto-generated Participant ID (`PART-XXXX`), Role (`Visitor` / `Artisan` / `Organizer`), and Optional Consent checkbox.
- Six 1–5 Likert ratings (Ease of Navigation, Clarity of Problem & Solution, Ease of Artisan Onboarding, Usefulness of Personalized Discovery, Usefulness of Saving Artisans After Festival, Likelihood to Use).
- Three qualitative prompts (Most Valuable Feature, Main Difficulty Encountered, Suggested Improvements).

---

## 2. Actual Recorded Responses Summary

- **Genuine Participants Tested to Date:** `0` *(Target for Tatweer Milestone 3: ≥ 2 real people)*
- **Milestone 3 Field Test Status:** `PENDING REAL PARTICIPANT SESSIONS`

| Participant ID | Role | Locale | Navigation (1-5) | Clarity (1-5) | Onboarding (1-5) | Discovery (1-5) | Post-Festival Saving (1-5) | Likelihood (1-5) | Key Qualitative Takeaway |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| *Pending Participant 1* | *TBD* | *TBD* | — | — | — | — | — | — | *To be completed after real test session* |
| *Pending Participant 2* | *TBD* | *TBD* | — | — | — | — | — | — | *To be completed after real test session* |

## 3. Ready-to-Run 10-Minute Field Testing Protocol
1. Reset demo database (`.\scripts\reset-demo.ps1`) and start servers (`.\scripts\start.ps1`).
2. Guide Participant 1 through `/ar/artisan/onboarding` (publish 1 craft) and `/ar/artisan/dashboard` (run Opportunity Agent). Record actual stopwatch completion time and number of manual edits.
3. Guide Participant 2 through `/en/journey`, `/en/discover`, `/en/passport` (scan/enter `LIWA-CLAY03`), and `/en/memory` (send inquiry).
4. Have both participants submit their genuine ratings at `/en/feedback` or `/ar/feedback` and export `GET /api/v1/feedback/summary` into this table.
