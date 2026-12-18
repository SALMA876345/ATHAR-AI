# 10-Minute Usability Test Guide — Potential Festival Visitor
# دليل اختبار قابلية الاستخدام (١٠ دقائق) — لزائر المهرجان المحتمل

**Live Public App URL:** https://athar-ai-one.vercel.app/en (English) or https://athar-ai-one.vercel.app/ar (Arabic RTL)  
*(Local fallback URL: `http://127.0.0.1:3000/en`)*  
**No personal data required.** Please share honest impressions—including difficulties.

---

## Facilitator Checklist (Record Actual Observations Only)
- Participant Anonymous ID (from `/feedback`): `PART-______`
- Language Used: `[ ] English  [ ] Arabic`
- Start Time: `__:__` | End Time: `__:__`

## Tasks (10 Minutes Total)

1. **Task 1 — Natural-Language Discovery Under Budget (2 min):**  
   Open **AI Discovery** (`/en/discover`). Search for an Emirati handmade gift under **AED 150** (in English or Arabic). Check whether every recommended product respects AED 150 and whether the explanation makes sense.  
   - Completed? `[ ] Yes  [ ] With hint  [ ] No` | Time: `___ sec`

2. **Task 2 — Build a Cultural Journey (2.5 min):**  
   Sign in using **1-Click Demo Roles → Visitor**, open **ATHAR Journey** (`/en/journey`), set your time (e.g., 90 min) and budget (e.g., 300 AED), generate a journey, and click **Save Journey**.  
   - Completed? `[ ] Yes  [ ] With hint  [ ] No` | Time: `___ sec`

3. **Task 3 — Collect a Passport Stamp & Rediscover After the Festival (3.5 min):**  
   Open **Heritage Passport** (`/en/passport`), enter booth code `LIWA-CLAY03` (or click Simulate Scan) to collect a stamp. Then open **ATHAR Memory** (`/en/memory`), review your saved workshops & follow-up opportunities, and send a post-festival purchase inquiry.  
   - Completed? `[ ] Yes  [ ] With hint  [ ] No` | Time: `___ sec`

4. **Task 4 — Submit Genuine Anonymous Feedback (2 min):**  
   Open https://athar-ai-one.vercel.app/en/feedback (or https://athar-ai-one.vercel.app/ar/feedback), select role **Festival Visitor / Resident**, complete the 6 ratings and 3 open questions honestly, and click **Submit**.

*After session, run `python backend\scripts\export_participant_validation.py` to export genuine CSV & summary.*
