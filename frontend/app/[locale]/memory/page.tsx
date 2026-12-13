"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookHeart,
  Bot,
  Heart,
  Map,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { apiFetch, Artisan, Product } from "@/lib/api";
import { Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

interface MemoryResponse {
  visitor_name: string;
  summary_en: string;
  summary_ar: string;
  digital_interaction_disclaimer_en: string;
  digital_interaction_disclaimer_ar: string;
  stats: {
    passport_stamps: number;
    saved_artisans: number;
    favorite_products: number;
    saved_journeys: number;
    inquiries_sent: number;
    villages_explored: number;
  };
  passport_stamps: {
    id: number;
    artisan_slug: string;
    artisan_name_en: string;
    artisan_name_ar: string;
    village: string;
    stamp_title_en: string;
    stamp_title_ar: string;
    collected_at: string;
  }[];
  saved_artisans: Artisan[];
  favorite_products: Product[];
  explored_categories: { category: string; label_en: string; label_ar: string; signal_strength: number }[];
  saved_journeys: {
    id: number;
    title_en: string;
    title_ar: string;
    estimated_minutes: number;
    estimated_budget_aed: number;
    stops_count: number;
    created_at: string;
  }[];
  follow_up_opportunities: {
    id: string;
    action_type: string;
    artisan: Artisan;
    product?: Product | null;
    title_en: string;
    title_ar: string;
    recommendation_en: string;
    recommendation_ar: string;
    evidence_en: string;
    evidence_ar: string;
  }[];
  agent_workflow_log: { tool: string; status: string; summary: string }[];
  latency_ms: number;
}

export default function AtharMemoryPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, loading: authLoading, setOpenAuthModal } = useAuth();

  const [memory, setMemory] = useState<MemoryResponse | null>(null);
  const [focus, setFocus] = useState<"auto" | "reconnect" | "availability" | "discoveries">("auto");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inquiryTarget, setInquiryTarget] = useState<{ artisan: Artisan; product?: Product | null } | null>(null);

  const loadMemory = useCallback(async () => {
    if (!user) {
      setMemory(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<MemoryResponse>(`/memory/me?focus=${focus}`);
      setMemory(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not load ATHAR Memory");
    } finally {
      setLoading(false);
    }
  }, [user, focus]);

  useEffect(() => {
    if (!authLoading) loadMemory();
  }, [authLoading, loadMemory]);

  const clearHistory = async (clearJourneys: boolean) => {
    try {
      const res = await apiFetch<{ deleted_browsing_events: number; deleted_saved_journeys: number }>("/memory/clear", {
        method: "POST",
        body: JSON.stringify({ clear_browsing_events: true, clear_saved_journeys: clearJourneys }),
      });
      setNotice(
        isAr
          ? `تم تحديث سجلك: مسح ${res.deleted_browsing_events} حدث تصفح و${res.deleted_saved_journeys} رحلة محفوظة.`
          : `Privacy control applied: cleared ${res.deleted_browsing_events} browsing event(s) and ${res.deleted_saved_journeys} saved journey(s).`
      );
      await loadMemory();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not clear history");
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-3xl bg-sand-light/70" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="heritage-card p-8">
          <BookHeart className="mx-auto h-12 w-12 text-terracotta" />
          <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal">
            {isAr ? "ذاكرة أثر الثقافية لما بعد المهرجان" : "ATHAR Memory — Your Post-Festival Keepsake"}
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            {isAr
              ? "سجّل الدخول بحساب الزائر التجريبي لاستعراض أختامك، الحرفيين المحفوظين، والفرص الذكية المقترحة بعد المهرجان."
              : "Sign in (or pick the 1-click Demo Visitor account) to revisit your Heritage Passport stamps, saved artisans, and evidence-backed follow-up opportunities."}
          </p>
          <button onClick={() => setOpenAuthModal(true)} className="btn-primary mt-5">
            {isAr ? "الدخول بحساب الزائر التجريبي" : "Sign In as Demo Visitor"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Keepsake Header */}
      <section className="overflow-hidden rounded-3xl border border-gold/60 bg-white shadow-soft">
        <div className="liwa-pattern-strip h-2.5 w-full bg-palm" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta/10 px-3 py-1 text-xs font-bold text-terracotta">
                <BookHeart className="h-3.5 w-3.5" />
                {isAr ? "وكيل الذاكرة الثقافية · ما بعد المهرجان" : "ATHAR MEMORY · CULTURAL MEMORY AGENT"}
              </span>
              <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
                {isAr ? "ألبوم اكتشافك في واحة ليوا" : "Your Liwa Cultural Memory Album"}
              </h1>
              {memory && (
                <p className="mt-3 text-base leading-relaxed text-charcoal">
                  {isAr ? memory.summary_ar : memory.summary_en}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Memory Agent Focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value as "auto" | "reconnect" | "availability" | "discoveries")}
                className="input-field !w-auto !py-2 !text-xs"
              >
                <option value="auto">{isAr ? "الوكيل: تحليل شامل" : "Agent Focus: Full Memory"}</option>
                <option value="reconnect">{isAr ? "الوكيل: إعادة التواصل فقط" : "Agent Focus: Reconnect Only"}</option>
                <option value="availability">{isAr ? "الوكيل: فحص التوفر فقط" : "Agent Focus: Check Availability"}</option>
                <option value="discoveries">{isAr ? "الوكيل: اكتشافات مشابهة" : "Agent Focus: Related Crafts"}</option>
              </select>
              <Link href={`/${locale}/journey`} className="btn-secondary !py-2 !text-xs">
                <Map className="h-3.5 w-3.5 text-palm" />
                <span>{isAr ? "تخطيط رحلة جديدة" : "Plan New Journey"}</span>
              </Link>
              <button
                onClick={() => clearHistory(false)}
                className="btn-secondary !py-2 !text-xs text-charcoal-muted hover:text-terracotta"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isAr ? "مسح سجل التصفح" : "Clear Browsing History"}</span>
              </button>
            </div>
          </div>

          {memory && (
            <>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: isAr ? "أختام الجواز" : "Passport Stamps", val: memory.stats.passport_stamps },
                  { label: isAr ? "حرفيون محفوظون" : "Saved Artisans", val: memory.stats.saved_artisans },
                  { label: isAr ? "منتجات مفضلة" : "Favorite Crafts", val: memory.stats.favorite_products },
                  { label: isAr ? "قرى مستكشفة" : "Liwa Villages", val: memory.stats.villages_explored },
                  { label: isAr ? "رحلات محفوظة" : "Saved Journeys", val: memory.stats.saved_journeys },
                  { label: isAr ? "استفساراتك" : "Inquiries Sent", val: memory.stats.inquiries_sent },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-sand/60 bg-ivory p-3.5 text-center">
                    <p className="font-serif text-2xl font-bold text-palm">{s.val}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-charcoal-muted">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-sand bg-ivory p-3.5 text-xs text-charcoal-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-palm" />
                <p>{isAr ? memory.digital_interaction_disclaimer_ar : memory.digital_interaction_disclaimer_en}</p>
              </div>
            </>
          )}
        </div>
      </section>

      {notice && (
        <div className="mt-5 rounded-2xl border border-palm/40 bg-palm/10 p-4 text-xs font-semibold text-palm">
          {notice}
        </div>
      )}
      {error && (
        <div className="mt-5 rounded-2xl border border-terracotta bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          {error}
        </div>
      )}

      {loading || !memory ? (
        <div className="mt-8 h-64 animate-pulse rounded-3xl bg-sand-light/70" />
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Left 8 Cols: Evidence-Backed Follow-up Opportunities & Saved Collections */}
          <div className="space-y-8 lg:col-span-8">
            <section>
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-palm" />
                <h2 className="font-serif text-2xl font-bold text-charcoal">
                  {isAr ? "توصيات المتابعة المدعومة بسجلك" : "Evidence-Backed Post-Festival Follow-Ups"}
                </h2>
              </div>

              <div className="mt-4 space-y-4">
                {memory.follow_up_opportunities.length === 0 ? (
                  <div className="heritage-card p-6 text-sm text-charcoal-muted">
                    {isAr
                      ? "اجمع أختاماً أو احفظ حرفيين لتظهر لك فرص المتابعة هنا."
                      : "Collect passport stamps or save artisans to unlock personalized follow-up suggestions."}
                  </div>
                ) : (
                  memory.follow_up_opportunities.map((f) => (
                    <div key={f.id} className="heritage-card p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-palm/10 px-3 py-0.5 text-[11px] font-bold text-palm">
                          <Sparkles className="h-3 w-3" />
                          {f.action_type.replace(/_/g, " ")}
                        </span>
                        <span className="text-[11px] text-charcoal-muted">{f.artisan.village}, Liwa</span>
                      </div>
                      <h3 className="mt-2 font-serif text-xl font-bold text-charcoal">
                        {isAr ? f.title_ar : f.title_en}
                      </h3>
                      <p className="mt-1.5 text-sm text-charcoal">
                        {isAr ? f.recommendation_ar : f.recommendation_en}
                      </p>
                      <p className="mt-2 rounded-xl bg-ivory px-3 py-2 text-xs text-charcoal-muted">
                        <strong>{isAr ? "الدليل من سجلك:" : "Database Evidence:"}</strong>{" "}
                        {isAr ? f.evidence_ar : f.evidence_en}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link
                          href={`/${locale}/artisans/${f.artisan.slug}?ref=memory`}
                          className="btn-secondary !px-4 !py-2 !text-xs"
                        >
                          {isAr ? "العودة لمتجر الحرفي" : "Revisit Storefront"}
                        </Link>
                        <button
                          onClick={() => setInquiryTarget({ artisan: f.artisan, product: f.product })}
                          className="btn-primary !px-4 !py-2 !text-xs"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>{isAr ? "إرسال استفسار الآن" : "Send Post-Festival Inquiry"}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Collected Stamps & Saved Journeys */}
            <section className="grid gap-6 md:grid-cols-2">
              <div className="heritage-card p-5">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-charcoal">
                  <Award className="h-5 w-5 text-gold" />
                  <span>{isAr ? "أختام جواز التراث" : "Passport Stamps"}</span>
                </h3>
                <div className="mt-3 space-y-2.5">
                  {memory.passport_stamps.map((st) => (
                    <Link
                      key={st.id}
                      href={`/${locale}/artisans/${st.artisan_slug}?ref=memory`}
                      className="block rounded-xl border border-sand/60 bg-ivory p-3 hover:border-palm"
                    >
                      <p className="text-xs font-bold text-charcoal">
                        {localizedField(locale, st.artisan_name_en, st.artisan_name_ar)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-palm">{st.village}</p>
                    </Link>
                  ))}
                  {memory.passport_stamps.length === 0 && (
                    <p className="text-xs text-charcoal-muted">{isAr ? "لا توجد أختام بعد." : "No stamps yet."}</p>
                  )}
                </div>
              </div>

              <div className="heritage-card p-5">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-charcoal">
                  <Heart className="h-5 w-5 text-terracotta" />
                  <span>{isAr ? "الحرفيون المحفوظون والرحلات" : "Saved Artisans & Journeys"}</span>
                </h3>
                <div className="mt-3 space-y-2.5">
                  {memory.saved_artisans.map((art) => (
                    <Link
                      key={art.id}
                      href={`/${locale}/artisans/${art.slug}?ref=memory`}
                      className="block rounded-xl border border-sand/60 bg-ivory p-3 hover:border-palm"
                    >
                      <p className="text-xs font-bold text-charcoal">
                        {localizedField(locale, art.business_name_en, art.business_name_ar)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-terracotta">
                        {localizedField(locale, art.craft_specialty_en, art.craft_specialty_ar)}
                      </p>
                    </Link>
                  ))}
                  {memory.saved_journeys.map((j) => (
                    <div key={j.id} className="rounded-xl border border-gold/50 bg-gold/10 p-3">
                      <p className="text-xs font-bold text-charcoal">{isAr ? j.title_ar : j.title_en}</p>
                      <p className="mt-0.5 text-[11px] text-charcoal-muted">
                        {j.stops_count} {isAr ? "محطات" : "stops"} · {j.estimated_budget_aed} {isAr ? "درهم" : "AED"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right 4 Cols: Explored Categories & 5-Step Agent Transparency Log */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="heritage-card p-5">
              <h3 className="font-serif text-lg font-bold text-charcoal">
                {isAr ? "الفئات التراثية التي استكشفتها" : "Explored Craft Categories"}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {memory.explored_categories.map((c) => (
                  <span key={c.category} className="rounded-full bg-palm/10 px-3 py-1 text-xs font-semibold text-palm">
                    {isAr ? c.label_ar : c.label_en}
                  </span>
                ))}
                {memory.explored_categories.length === 0 && (
                  <p className="text-xs text-charcoal-muted">{isAr ? "لم يتم تسجيل فئات بعد." : "No categories recorded yet."}</p>
                )}
              </div>
            </div>

            <div className="heritage-card p-5">
              <h3 className="flex items-center gap-2 font-serif text-base font-bold text-charcoal">
                <Wrench className="h-4 w-4 text-palm" />
                <span>{isAr ? "سجل خطوات وكيل الذاكرة" : "Memory Agent Execution Log"}</span>
              </h3>
              <div className="mt-3 space-y-2">
                {memory.agent_workflow_log.map((step, idx) => (
                  <div key={idx} className="rounded-xl border border-sand/60 bg-ivory p-3 text-xs">
                    <p className="font-mono font-bold text-palm">{step.tool}()</p>
                    <p className="mt-1 text-charcoal-muted">{step.summary}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-charcoal-muted">
                {isAr ? "زمن المعالجة:" : "Grounded query latency:"} {memory.latency_ms} ms
              </p>
            </div>
          </aside>
        </div>
      )}

      {inquiryTarget && (
        <InquiryModal
          locale={locale}
          artisanId={inquiryTarget.artisan.id}
          artisanName={localizedField(locale, inquiryTarget.artisan.business_name_en, inquiryTarget.artisan.business_name_ar)}
          product={inquiryTarget.product}
          defaultChannel="post_festival_storefront"
          onClose={() => setInquiryTarget(null)}
        />
      )}
    </div>
  );
}
