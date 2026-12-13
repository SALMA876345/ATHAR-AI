"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, ShieldCheck, Users } from "lucide-react";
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

  const ratingFields: { key: keyof typeof ratings; en: string; ar: string }[] = [
    { key: "ease_of_navigation", en: "Ease of Navigation (1–5)", ar: "سهولة التنقل في المنصة (١–٥)" },
    { key: "clarity_of_solution", en: "Clarity of Problem & Solution (1–5)", ar: "وضوح المشكلة والحل (١–٥)" },
    { key: "ease_of_onboarding", en: "Ease of Artisan Onboarding (1–5)", ar: "سهولة إضافة منتج للحرفي (١–٥)" },
    { key: "discovery_usefulness", en: "Usefulness of Personalized Discovery (1–5)", ar: "فائدة الاكتشاف الذكي المخصص (١–٥)" },
    {
      key: "post_festival_saving_usefulness",
      en: "Usefulness of Saving Artisans After a Festival (1–5)",
      ar: "فائدة حفظ الحرفيين بعد المهرجان (١–٥)",
    },
    { key: "likelihood_to_use", en: "Likelihood of Using ATHAR AI (1–5)", ar: "احتمالية استخدام المنصة مستقبلاً (١–٥)" },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-sand bg-white p-6 shadow-soft sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-palm/10 px-3 py-1 text-xs font-bold text-palm">
          <ClipboardCheck className="h-3.5 w-3.5" />
          {isAr ? "تقييم المستخدمين الحقيقيين · المرحلة الثالثة لتطوير" : "GENUINE PARTICIPANT VALIDATION · MILESTONE 3"}
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal">
          {isAr ? "استبيان تجربة منصة أثر (للمشاركين الحقيقيين)" : "ATHAR AI Real Participant Feedback"}
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          {isAr
            ? "يُحفظ هذا الاستبيان بشكل منفصل تماماً عن البيانات التجريبية الافتراضية ولا يجمع أي بيانات شخصية حساسة."
            : "Genuine participant responses are stored strictly separately from synthetic demo data and collect zero unnecessary personal information."}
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
                  ? "مكتمل لمتطلب المرحلة الثالثة (≥ ٢)"
                  : "Milestone 3 Target Met (≥ 2)"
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

          <div className="grid gap-4 sm:grid-cols-2">
            {ratingFields.map((f) => (
              <div key={f.key} className="rounded-xl border border-sand/60 bg-ivory p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-charcoal">
                  <label htmlFor={`rate-${f.key}`}>{isAr ? f.ar : f.en}</label>
                  <span className="font-serif text-base font-bold text-palm">{ratings[f.key]} / 5</span>
                </div>
                <input
                  id={`rate-${f.key}`}
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={ratings[f.key]}
                  onChange={(e) => setRatings((prev) => ({ ...prev, [f.key]: Number(e.target.value) }))}
                  className="mt-2 w-full accent-palm"
                />
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="fb-valuable" className="mb-1 block text-xs font-semibold">
                {isAr ? "ما أكثر ميزة وجدتها مفيدة؟" : "Most Valuable Feature"}
              </label>
              <textarea
                id="fb-valuable"
                rows={2}
                value={mostValuable}
                onChange={(e) => setMostValuable(e.target.value)}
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
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="fb-improve" className="mb-1 block text-xs font-semibold">
                {isAr ? "مقترحاتك لتحسين المنصة" : "Suggested Improvements"}
              </label>
              <textarea
                id="fb-improve"
                rows={2}
                value={improvements}
                onChange={(e) => setImprovements(e.target.value)}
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
