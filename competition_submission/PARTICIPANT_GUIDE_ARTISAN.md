# 10-Minute Usability Test Guide — Local Artisan / Small Business Owner
# دليل اختبار قابلية الاستخدام (١٠ دقائق) — للحرفي أو صاحب المشروع الصغير

**App URL:** `http://127.0.0.1:3000/ar` (Arabic RTL) or `http://127.0.0.1:3000/en` (English)  
**No personal data required.** Please speak aloud about anything confusing.

---

## Facilitator Checklist (Record Actual Observations Only)
- Participant Anonymous ID (from `/feedback`): `PART-______`
- Language Used: `[ ] Arabic  [ ] English`
- Start Time: `__:__` | End Time: `__:__`

## Tasks (10 Minutes Total)

1. **Task 1 — First Impression (1 min):**  
   Open the homepage. In one sentence, what do you think ATHAR AI does?  
   *افتح الصفحة الرئيسية: بجملة واحدة، ما هي الفكرة التي تقدمها منصة أثر؟*
   - Understood clearly? `[ ] Yes  [ ] Partial  [ ] No`

2. **Task 2 — List One Handmade Craft (4 min):**  
   Sign in using **1-Click Demo Roles → Artisan**, open **List a Craft** (`إضافة حرفة`), upload or pick a craft photo, dictate in Arabic or type a short note, enter a price, click **Draft Bilingual Listing with AI**, review **Confirmed Facts vs. AI Suggestions**, edit anything inaccurate, check confirmation, and publish.  
   - Completed without help? `[ ] Yes  [ ] With hint  [ ] No`  
   - Actual time taken: `___ sec` | Number of fields manually edited: `___`

3. **Task 3 — Check Inquiries & Opportunity Agent (3 min):**  
   Open **Artisan Studio** (`بوابة الحرفي`), read a visitor inquiry, write a short reply, select a focus mode, and click **Run Opportunity Agent**.  
   - Completed without help? `[ ] Yes  [ ] With hint  [ ] No`  
   - Did the human-approval rule & no-autonomous-price policy build trust? `[ ] Yes  [ ] Unsure`

4. **Task 4 — Submit Genuine Anonymous Feedback (2 min):**  
   Open `http://127.0.0.1:3000/ar/feedback` (or `/en/feedback`), select role **Local Artisan / Maker**, enter your honest 1–5 ratings and main difficulty/suggestions, and click **Submit**.

*After session, run `python backend\scripts\export_participant_validation.py` to export genuine CSV & summary.*
