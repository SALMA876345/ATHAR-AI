# ATHAR AI | أثر — Real-World Validation Plan & Field Questionnaires

> **Honesty Disclosure:** As of this submission, ATHAR AI has been verified through automated unit/integration tests, synthetic held-out benchmarks, and real browser Playwright E2E tests — **zero real artisan or visitor interviews have been conducted or fabricated**. This document provides the ready-to-execute field validation protocol required for **Tatweer Hackathon Milestone 3** (testing the working core with ≥ 2 real people) and a subsequent Al Dhafra pilot.

---

## 1. Controlled Usability Test Protocol (Milestone 3 — ≥ 2 Real Participants)

### Target Participants
- **Participant 1 (Local Artisan / Home-Based Producer in UAE/Al Dhafra):** Tests Multimodal Artisan Onboarding (`/ar/artisan/onboarding`), storefront review, and Artisan Opportunity Agent.
- **Participant 2 (Festival Visitor / Resident):** Tests Bilingual Discovery (`/en/discover` or `/ar/discover`), ATHAR Journey (`/journey`), Heritage Passport QR scan (`/passport`), ATHAR Memory (`/memory`), and sending a post-festival inquiry.

### Controlled Demo Metrics to Record (Actual Stopwatch Observations)
1. **Onboarding Time-to-Draft & Time-to-Publish (seconds):** Time from opening `/ar/artisan/onboarding` to reviewing AI draft and clicking *Confirm & Publish*.
2. **Edit Rate:** Number of AI-drafted fields the artisan modified before confirming.
3. **Task Completion Without Assistance:** Binary pass/fail for creating a listing, collecting a QR stamp, and submitting an inquiry.
4. **Trust & Clarity Rating (1–5 Likert):** Whether the participant clearly understood what was AI-suggested vs. human-confirmed and felt comfortable with the inquiry workflow.

---

## 2. Artisan Field Interview Questionnaire (Bilingual AR/EN — Unfilled Template)

1. **Craft & Seasonal Rhythm / الحرفة والموسمية:**  
   *EN:* Which handicrafts do you produce, and what share of your yearly customer inquiries happens during Liwa/Al Dhafra festivals vs. outside festival weeks?  
   *AR:* ما هي الحرف اليدوية التي تنتجها، وما نسبة استفسارات العملاء خلال مهرجانات ليوا والظفرة مقارنة ببقية العام؟
2. **Current Digital Barriers / التحديات الرقمية الحالية:**  
   *EN:* How do festival visitors currently stay in touch with you after leaving your booth (WhatsApp, Instagram, business card, or none)? What makes listing products online difficult?  
   *AR:* كيف يتواصل معك الزوار حالياً بعد مغادرة جناحك؟ وما أكبر صعوبة تواجهك في عرض منتجاتك رقمياً باللغتين العربية والإنجليزية؟
3. **Onboarding Test Feedback / تقييم تجربة الإدراج:**  
   *EN:* After trying ATHAR's photo + Arabic voice/text onboarding, was the review screen clear? Did the draft accurately reflect your craft without inventing details?  
   *AR:* بعد تجربة إضافة منتج عبر أثر بالصورة والوصف العربي، هل كانت شاشة المراجعة واضحة ودقيقة دون إضافة معلومات غير صحيحة؟
4. **Control & Trust / الثقة والتحكم:**  
   *EN:* How important is it that you approve every edit and set your own prices manually? Would you use an inquiry-first storefront before enabling online payments?  
   *AR:* ما مدى أهمية أن تعتمد كل تعديل وتحدد أسعارك بنفسك؟ وهل تفضل البدء بنظام الاستفسارات قبل الدفع الإلكتروني؟

---

## 3. Visitor Feedback Questionnaire (Bilingual AR/EN — Unfilled Template)

1. **Discovery Experience / تجربة الاكتشاف:**  
   *EN:* When searching for an authentic gift within a budget on ATHAR Discovery, did the explanations help you trust why each craft was recommended?  
   *AR:* عند البحث عن هدية تراثية ضمن ميزانية محددة في أثر، هل ساعدك شرح سبب التوصية على الثقة بالنتائج؟
2. **ATHAR Journey & Heritage Passport / رحلة أثر وجواز التراث:**  
   *EN:* Would a personalized 60–90 minute craft journey and scannable booth QR passport motivate you to visit smaller artisan booths you might otherwise miss?  
   *AR:* هل يشجعك مخطط الرحلة الثقافية وجواز التراث عبر QR على زيارة أجنحة حرفيين صغار قد لا تنتبه لهم عادةً؟
3. **Post-Festival Return / العودة بعد المهرجان:**  
   *EN:* Looking at ATHAR Memory, how likely (1–5) would you be to revisit a saved Liwa artisan weeks later for Eid, family, or corporate gifts?  
   *AR:* بعد الاطلاع على «ذاكرة أثر»، ما مدى احتمالية عودتك (من ١ إلى ٥) لمتجر حرفي محفوظ بعد أسابيع لطلب هدايا العيد أو المناسبات؟
4. **Missing Features / مقترحات التحسين:**  
   *EN:* What single improvement would make you more confident completing a post-festival order from a Liwa artisan (e.g., delivery estimates, pickup points in Abu Dhabi, workshop videos)?  
   *AR:* ما التحسين الأهم الذي يمنحك ثقة أكبر لإتمام طلب بعد المهرجان من حرفي في ليوا؟
