"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, ShieldCheck, Sparkles, Users } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Locale, normalizeLocale } from "@/lib/i18n";

interface FeedbackSummary {
  genuine_responses_count: number;
  validation_complete_for_milestone_3: boolean;
  notice: string;
  averages: Record<string, number | null>;
}

function generateAnonCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "PART-";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

const VALUABLE_CHIPS = [
  { en: "AI Discovery & Budget Filter", ar: "الاكتشاف الذكي وفلتر الميزانية" },
  { en: "Verified UAE Marketplace", ar: "السوق الإماراتي الموثق" },
  { en: "Smooth Arabic RTL Navigation", ar: "سلاسة التصفح باللغة العربية" },
  { en: "Digital Heritage Passport", ar: "جواز التراث الرقمي" },
  { en: "Cultural Journey Planner", ar: "مخطط الرحلة الثقافية" },
];

const IMPROVEMENT_CHIPS = [
  { en: "Faster first-visit loading", ar: "تسريع التحميل في أول زيارة" },
  { en: "More local Liwa artisans", ar: "إضافة المزيد من حرفيي ليوا" },
  { en: "More official product photos", ar: "المزيد من صور المنتجات الرسمية" },
  { en: "Direct artisan contact options", ar: "خيارات تواصل مباشر مع الحرفي" },
  { en: "Everything works well", ar: "كل شيء ممتاز وسلس" },
];

export default function ParticipantFeedbackPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";

  const [participantCode, setParticipantCode] = useState("PART-USER");
  const [role, setRole] = useState("visitor");
  const [consent, setConsent] = useState(true);
  const [ratings, setRatings] = useState({
    ease_of_navigation: 4,
    clarity_of_solution: 4,
    ease_of_onboarding: 4,
    discovery_usefulness: 4,
    post_festival_saving_usefulness: 4,
    likelihood_to_use: 4,
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [mostValuable, setMostValuable] = useState("");
  const [mainDifficulty, setMainDifficulty] = useState("");
  const [improvements, setImprovements] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<FeedbackSummary | null>(null);

  const loadSummary = useCallback(async () => {
    const res = await apiFetch<FeedbackSummary>("/feedback/summary").catch(() => null);
    setSummary(res);
  }, []);

  useEffect(() => {
    setParticipantCode(generateAnonCode());
    loadSummary();
  }, [loadSummary]);

  const appendChip = (current: string, setter: (v: string) => void, label: string) => {
    const clean = current.trim();
    if (!clean) {
      setter(label);
    } else if (!clean.includes(label)) {
      setter(`${clean} · ${label}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await apiFetch("/feedback", {
        method: "POST",
        body: JSON.stringify({
          participant_code: participantCode,
          participant_role: role,
          locale,
          consent_given: consent,
          ...ratings,
          most_valuable_feature: mostValuable,
          main_difficulty: mainDifficulty,
          suggested_improvements: improvements,
        }),
      });
      setSubmitted(true);
      await loadSummary();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save participant feedback");
    } finally {
      setSubmitting(false);
    }
  };

  const ratingFields: { key: keyof typeof ratings; en: string; ar: string; hintEn?: string; hintAr?: string }[] = [
    { key: "ease_of_navigation", en: "Ease of Navigation", ar: "سهولة التنقل في المنصة" },
    { key: "clarity_of_solution", en: "Clarity of Problem & Solution", ar: "وضوح المشكلة والحل" },
    {
      key: "ease_of_onboarding",
      en: "Artisan Onboarding Concept & Flow",
      ar: "وضوح وسهولة تجربة إضافة منتج للحرفي",
      hintEn: "Public mode previews the flow; full publishing is enabled in local judge mode.",
      hintAr: "الوضع العام يعرض الواجهة؛ النشر الكامل مفعّل في الوضع المحلي للتحكيم.",
    },
    { key: "discovery_usefulness", en: "Usefulness of AI Discovery & Filters", ar: "فائدة الاكتشاف الذكي وفلتر الميزانية" },
    {
      key: "post_festival_saving_usefulness",
      en: "Usefulness of Saving Artisans After a Festival",
      ar: "فائدة حفظ الحرفيين بعد المهرجان",
    },
    { key: "likelihood_to_use", en: "Likelihood of Using ATHAR AI", ar: "احتمالية استخدام المنصة مستقبلاً" },
  ];

  const scaleLabels = isAr
    ? ["١ ضعيف", "٢ مقبول", "٣ جيد", "٤ جيد جداً", "٥ ممتاز"]
    : ["1 Poor", "2 Fair", "3 Good", "4 Very Good", "5 Excellent"];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-sand bg-white p-6 shadow-soft sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-palm/10 px-3 py-1 text-xs font-bold text-palm">
          <ClipboardCheck className="h-3.5 w-3.5" />
          {isAr ? "تقييم المستخدمين الحقيقيين · منصة أثر" : "GENUINE PARTICIPANT VALIDATION · ATHAR AI"}
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal">
          {isAr ? "استبيان تجربة منصة أثر (للمشاركين الحقيقيين)" : "ATHAR AI Real Participant Feedback"}
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          {isAr
            ? "يُحفظ هذا الاستبيان بشكل منفصل تماماً عن البيانات التجريبية ولا يجمع أي بيانات شخصية حساسة. تساعدنا ملاحظاتك الصادقة في تحسين المنصة."
            : "Genuine participant responses are stored strictly separately from demo data with zero personal information collected. Honest feedback directly improves ATHAR AI."}
        </p>

        {summary && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-ivory px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-charcoal">
              <Users className="h-4 w-4 text-palm" />
              {isAr
                ? `عدد الاستجابات الحقيقية المسجلة حالياً: ${summary.genuine_responses_count}`
                : `Genuine participant responses recorded: ${summary.genuine_responses_count}`}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-bold ${
                summary.validation_complete_for_milestone_3
                  ? "bg-palm/15 text-palm"
                  : "bg-terracotta/15 text-terracotta-dark"
              }`}
            >
              {summary.validation_complete_for_milestone_3
                ? isAr
                  ? `تم جمع ${summary.genuine_responses_count} تقييمات حقيقية (≥ ٢)`
                  : `${summary.genuine_responses_count} Genuine Testers Recorded (≥ 2)`
                : isAr
                  ? "بانتظار مشاركين حقيقيين (الهدف ≥ ٢)"
                  : "Awaiting Real Testers (Target ≥ 2)"}
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-5 rounded-2xl border border-terracotta bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          {error}
        </div>
      )}

      {submitted ? (
        <div className="heritage-card mt-8 p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-palm" />
          <h2 className="mt-3 font-serif text-2xl font-bold text-charcoal">
            {isAr ? "شكراً لمشاركتك الصادقة!" : "Thank You for Your Real Feedback!"}
          </h2>
          <p className="mt-2 text-sm text-charcoal-muted">
            {isAr
              ? `تم تسجيل تقييمك بشكل مجهول تحت الرمز ${participantCode} بمعزل عن بيانات العرض التجريبي.`
              : `Your anonymous evaluation was saved under code ${participantCode}, isolated from synthetic demo data.`}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="heritage-card mt-8 space-y-6 p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="part-code" className="mb-1 block text-xs font-semibold">
                {isAr ? "معرّف المشارك المجهول" : "Anonymous Participant ID"}
              </label>
              <input
                id="part-code"
                required
                value={participantCode}
                onChange={(e) => setParticipantCode(e.target.value)}
                className="input-field font-mono"
              />
            </div>
            <div>
              <label htmlFor="part-role" className="mb-1 block text-xs font-semibold">
                {isAr ? "دورك أثناء الاختبار" : "Your Role During Testing"}
              </label>
              <select id="part-role" value={role} onChange={(e) => setRole(e.target.value)} className="input-field">
                <option value="visitor">{isAr ? "زائر مهرجان / مقيم" : "Festival Visitor / Resident"}</option>
                <option value="artisan">{isAr ? "حرفي محلي / منتج أسري" : "Local Artisan / Maker"}</option>
                <option value="organizer">{isAr ? "منظم فعاليات / محكّم" : "Event Organizer / Evaluator"}</option>
              </select>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-medium text-charcoal-muted">
              {isAr
                ? "يرجى اختيار التقييم الأنسب لكل محور من ١ (ضعيف) إلى ٥ (ممتاز):"
                : "Tap a rating from 1 (Poor) to 5 (Excellent) for each area:"}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {ratingFields.map((f) => (
                <div key={f.key} className="rounded-xl border border-sand/70 bg-ivory p-4">
                  <div className="flex items-start justify-between gap-2 text-xs font-semibold text-charcoal">
                    <span>{isAr ? f.ar : f.en}</span>
                    <span className="shrink-0 font-serif text-base font-bold text-palm">
                      {ratings[f.key]} / 5
                    </span>
                  </div>
                  {(f.hintEn || f.hintAr) && (
                    <p className="mt-1 text-[11px] text-charcoal-muted">{isAr ? f.hintAr : f.hintEn}</p>
                  )}
                  <div className="mt-3 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={isAr ? f.ar : f.en}>
                    {[1, 2, 3, 4, 5].map((score) => {
                      const active = ratings[f.key] === score;
                      return (
                        <button
                          key={score}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          title={scaleLabels[score - 1]}
                          onClick={() => {
                            setRatings((prev) => ({ ...prev, [f.key]: score }));
                            setTouched((prev) => ({ ...prev, [f.key]: true }));
                          }}
                          className={`rounded-lg py-2 text-xs font-bold transition-all ${
                            active
                              ? "bg-palm text-ivory shadow-sm"
                              : "border border-sand bg-white text-charcoal hover:border-palm/50"
                          }`}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-charcoal-muted">
                    <span>{scaleLabels[0]}</span>
                    <span>
                      {touched[f.key]
                        ? scaleLabels[ratings[f.key] - 1]
                        : isAr
                          ? "الافتراضي ٤ (يمكنك التعديل)"
                          : "Default 4 (tap to adjust)"}
                    </span>
                    <span>{scaleLabels[4]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="fb-valuable" className="mb-1 block text-xs font-semibold">
                {isAr ? "ما أكثر ميزة وجدتها مفيدة؟" : "Most Valuable Feature"}
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {VALUABLE_CHIPS.map((chip) => {
                  const label = isAr ? chip.ar : chip.en;
                  return (
                    <button
                      key={chip.en}
                      type="button"
                      onClick={() => appendChip(mostValuable, setMostValuable, label)}
                      className="inline-flex items-center gap-1 rounded-full border border-sand bg-ivory px-2.5 py-1 text-[11px] font-medium text-charcoal hover:border-palm hover:text-palm"
                    >
                      <Sparkles className="h-3 w-3 text-gold" />
                      {label}
                    </button>
                  );
                })}
              </div>
              <textarea
                id="fb-valuable"
                rows={2}
                value={mostValuable}
                onChange={(e) => setMostValuable(e.target.value)}
                placeholder={
                  isAr
                    ? "اختر من الأعلى أو اكتب رأيك بكلماتك..."
                    : "Tap a quick tag above or describe what stood out most..."
                }
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="fb-difficulty" className="mb-1 block text-xs font-semibold">
                {isAr ? "ما أكبر صعوبة واجهتها؟" : "Main Difficulty Encountered"}
              </label>
              <textarea
                id="fb-difficulty"
                rows={2}
                value={mainDifficulty}
                onChange={(e) => setMainDifficulty(e.target.value)}
                placeholder={
                  isAr
                    ? "مثال: سرعة التحميل، وضوح الأزرار، أو اكتب (لا شيء) إن كان كل شيء واضحاً..."
                    : "e.g., Loading delay, confusing label, or write 'None' if everything was smooth..."
                }
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="fb-improve" className="mb-1 block text-xs font-semibold">
                {isAr ? "مقترحاتك لتحسين المنصة" : "Suggested Improvements"}
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {IMPROVEMENT_CHIPS.map((chip) => {
                  const label = isAr ? chip.ar : chip.en;
                  return (
                    <button
                      key={chip.en}
                      type="button"
                      onClick={() => appendChip(improvements, setImprovements, label)}
                      className="rounded-full border border-sand bg-ivory px-2.5 py-1 text-[11px] font-medium text-charcoal hover:border-palm hover:text-palm"
                    >
                      + {label}
                    </button>
                  );
                })}
              </div>
              <textarea
                id="fb-improve"
                rows={2}
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
                placeholder={
                  isAr
                    ? "اختر مقترحاً أو أضف فكرتك لتحسين منصة أثر..."
                    : "Tap a suggestion above or share an improvement idea..."
                }
                className="input-field"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-sand bg-ivory p-3.5 text-xs text-charcoal">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-palm"
            />
            <span>
              <ShieldCheck className="me-1 inline h-4 w-4 text-palm" />
              {isAr
                ? "موافقة اختيارية: أوافق على استخدام هذه الملاحظات المجهولة لتقييم وتطوير مشروع أثر في هاكاثون تطوير."
                : "Optional consent: I consent to this anonymous feedback being used to evaluate ATHAR AI for the Tatweer Hackathon."}
            </span>
          </label>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
            {submitting
              ? isAr
                ? "جارٍ الحفظ..."
                : "Saving..."
              : isAr
                ? "إرسال التقييم الحقيقي"
                : "Submit Anonymous Validation Feedback"}
          </button>
        </form>
      )}
    </div>
  );
}
