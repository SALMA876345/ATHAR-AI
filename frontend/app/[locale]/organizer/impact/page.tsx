"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, BarChart3, Calculator, Eye, HeartHandshake, Info, Landmark, MessageSquare, Repeat, Sliders, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Locale, normalizeLocale } from "@/lib/i18n";

interface SimParams {
  festival_visitors: number;
  artisan_discovery_rate: number;
  artisan_save_rate: number;
  post_festival_return_rate: number;
  purchase_inquiry_rate: number;
  inquiry_to_purchase_conversion: number;
  avg_order_value_aed: number;
  participating_artisans: number;
}

interface SimResponse {
  is_hypothetical_projection: boolean;
  simulation_disclaimer_en: string;
  simulation_disclaimer_ar: string;
  scenario_a_festival_only: {
    discoveries: number;
    saved_relationships: number;
    repeat_engagement: number;
    purchase_inquiries: number;
    hypothetical_purchases: number;
    hypothetical_economic_value_aed: number;
    per_artisan_hypothetical_value_aed: number;
  };
  scenario_b_athar_continuity: {
    discoveries: number;
    saved_relationships: number;
    repeat_engagement: number;
    purchase_inquiries: number;
    hypothetical_purchases: number;
    hypothetical_economic_value_aed: number;
    per_artisan_hypothetical_value_aed: number;
  };
  incremental_opportunity: {
    additional_saved_relationships: number;
    additional_repeat_visits: number;
    additional_purchase_inquiries: number;
    additional_hypothetical_purchases: number;
    additional_hypothetical_value_aed: number;
    per_artisan_incremental_value_aed: number;
    hypothetical_uplift_percent: number;
  };
  sensitivity_analysis: {
    parameter: string;
    label_en: string;
    label_ar: string;
    low_incremental_aed: number;
    base_incremental_aed: number;
    high_incremental_aed: number;
    swing_aed: number;
  }[];
  presets: Record<
    string,
    { label_en: string; label_ar: string; description_en: string; description_ar: string; params: SimParams }
  >;
}

const DEFAULT_PARAMS: SimParams = {
  festival_visitors: 40000,
  artisan_discovery_rate: 0.28,
  artisan_save_rate: 0.22,
  post_festival_return_rate: 0.25,
  purchase_inquiry_rate: 0.18,
  inquiry_to_purchase_conversion: 0.35,
  avg_order_value_aed: 165,
  participating_artisans: 35,
};

export default function AtharImpactSimulatorPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";

  const [inputs, setInputs] = useState<SimParams>(DEFAULT_PARAMS);
  const [activePreset, setActivePreset] = useState<string>("moderate");
  const [sim, setSim] = useState<SimResponse | null>(null);
  const [error, setError] = useState("");

  const runSim = useCallback(async (p: SimParams) => {
    setError("");
    try {
      const res = await apiFetch<SimResponse>("/impact/simulate", {
        method: "POST",
        body: JSON.stringify(p),
      });
      setSim(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Simulation error");
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      runSim(inputs);
    }, 120);
    return () => clearTimeout(timer);
  }, [inputs, runSim]);

  const applyPreset = (key: string) => {
    if (!sim?.presets?.[key]) return;
    setActivePreset(key);
    setInputs(sim.presets[key].params);
  };

  const updateParam = (key: keyof SimParams, val: number) => {
    setActivePreset("custom");
    setInputs((prev) => ({ ...prev, [key]: val }));
  };

  const fmtAed = (n: number) =>
    `${Math.round(n).toLocaleString("en-US")} ${isAr ? "درهم" : "AED"}`;

  const comparisonChartData = sim
    ? [
        {
          metric: isAr ? "استفسارات الشراء" : "Purchase Inquiries",
          ScenarioA: Math.round(sim.scenario_a_festival_only.purchase_inquiries),
          ScenarioB: Math.round(sim.scenario_b_athar_continuity.purchase_inquiries),
        },
        {
          metric: isAr ? "مشتريات افتراضية" : "Hypothetical Orders",
          ScenarioA: Math.round(sim.scenario_a_festival_only.hypothetical_purchases),
          ScenarioB: Math.round(sim.scenario_b_athar_continuity.hypothetical_purchases),
        },
      ]
    : [];

  const valueChartData = sim
    ? [
        {
          scenario: isAr ? "أ: المهرجان فقط" : "A: Festival-Only",
          value: Math.round(sim.scenario_a_festival_only.hypothetical_economic_value_aed),
        },
        {
          scenario: isAr ? "ب: مع استمرارية أثر" : "B: With ATHAR Continuity",
          value: Math.round(sim.scenario_b_athar_continuity.hypothetical_economic_value_aed),
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta">
            <TrendingUp className="h-4 w-4" />
            {isAr ? "محاكي الاستمرارية الاقتصادية · أثر" : "ATHAR IMPACT · ECONOMIC CONTINUITY SIMULATOR"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {isAr
              ? "مقارنة المهرجان الموسمي مقابل الاستمرارية الرقمية"
              : "Scenario Modeling: Festival-Only vs. ATHAR Continuity"}
          </h1>
        </div>
        <Link href={`/${locale}/organizer/dashboard`} className="btn-secondary">
          <BarChart3 className="h-4 w-4 text-palm" />
          <span>{isAr ? "الانتقال للبيانات الفعلية المسجلة" : "View Real Recorded Analytics"}</span>
        </Link>
      </div>

      {/* Prominent Scientific Honesty Banner */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border-2 border-terracotta/50 bg-terracotta/10 p-4 text-xs text-charcoal">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-terracotta" />
        <div>
          <p className="font-bold text-terracotta-dark">
            {isAr
              ? "تنبيه شفافية علمية: محاكاة سيناريو افتراضي (منفصلة تماماً عن الأحداث المسجلة)"
              : "Scientific Transparency Notice: Hypothetical Scenario Projection (Separate from Recorded Analytics)"}
          </p>
          <p className="mt-1 leading-relaxed text-charcoal-muted">
            {sim
              ? isAr
                ? sim.simulation_disclaimer_ar
                : sim.simulation_disclaimer_en
              : isAr
                ? "تمثل هذه الأرقام إسقاطات رياضية افتراضية ولا تمثل مبيعات فعلية."
                : "Outputs represent transparent mathematical projections under explicit assumptions — not proven commercial revenue."}
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-terracotta bg-terracotta/10 p-3 text-xs text-terracotta-dark">
          {error}
        </div>
      )}

      {/* Non-Technical Judge Executive Summary: 5 Community Continuity Pillars */}
      <section className="mt-6 rounded-3xl border border-gold/50 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-palm">
            {isAr
              ? "كيف تحوّل الاستمرارية الرقمية الزيارات الموسمية إلى قيمة مجتمعية؟"
              : "HOW DIGITAL CONTINUITY SUPPORTS LOCAL COMMUNITIES (ILLUSTRATIVE MODEL)"}
          </p>
          <span className="rounded-full bg-ivory px-3 py-0.5 text-[11px] font-semibold text-charcoal-muted ring-1 ring-sand">
            {isAr ? "توقعات افتراضية — ليست إيرادات فعلية" : "Hypothetical Model — Not Actual Revenue"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              icon: Eye,
              title: isAr ? "ظهور مستدام للحرفيين" : "Sustained Artisan Visibility",
              value: sim ? Math.round(sim.scenario_b_athar_continuity.discoveries).toLocaleString("en-US") : "—",
              desc: isAr
                ? "اكتشافات رقمية تستمر بعد إغلاق المهرجان"
                : "Digital discoveries extending beyond festival week",
            },
            {
              icon: Repeat,
              title: isAr ? "الزوار العائدون" : "Returning Visitors",
              value: sim ? `+${Math.round(sim.incremental_opportunity.additional_repeat_visits).toLocaleString("en-US")}` : "—",
              desc: isAr
                ? "عودة المتسوقين عبر جواز التراث والمحفوظات"
                : "Re-engaged visitors returning via Heritage Passport",
            },
            {
              icon: MessageSquare,
              title: isAr ? "استفسارات ما بعد المهرجان" : "Post-Festival Inquiries",
              value: sim ? `+${Math.round(sim.incremental_opportunity.additional_purchase_inquiries).toLocaleString("en-US")}` : "—",
              desc: isAr
                ? "طلبات تواصل مباشرة بين الزائر والحرفي"
                : "Direct buyer-to-artisan product inquiries year-round",
            },
            {
              icon: Landmark,
              title: isAr ? "صون التراث الحي" : "Cultural Preservation",
              value: isAr ? "١٥ فئة" : "15 Crafts",
              desc: isAr
                ? "توثيق ثنائي اللغة للسدو والخوص والتلي والتمور"
                : "Bilingual documentation of Sadu, Khoos, Talli & dates",
            },
            {
              icon: HeartHandshake,
              title: isAr ? "فرص اقتصادية محتملة" : "Potential Opportunities",
              value: sim ? fmtAed(sim.incremental_opportunity.additional_hypothetical_value_aed) : "—",
              desc: isAr
                ? "قيمة اقتصادية افتراضية إضافية (ليست مبيعات فعلية)"
                : "Illustrative incremental value (hypothetical only)",
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="flex min-w-0 flex-col rounded-2xl border border-sand/70 bg-ivory p-4">
                <div className="flex items-center gap-2 text-palm">
                  <Icon className="h-4 w-4 shrink-0 text-gold" />
                  <span className="truncate text-[11px] font-bold">{pillar.title}</span>
                </div>
                <p className="mt-2 font-serif text-xl font-bold text-charcoal">{pillar.value}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-charcoal-muted">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Presets Row */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {(["conservative", "moderate", "optimistic"] as const).map((key) => {
          const p = sim?.presets?.[key];
          const active = activePreset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className={`rounded-2xl border p-4 text-start transition-all ${
                active
                  ? "border-palm bg-palm text-ivory shadow-soft"
                  : "border-sand bg-white text-charcoal hover:border-palm"
              }`}
            >
              <p className="font-serif text-base font-bold">
                {p ? (isAr ? p.label_ar : p.label_en) : key.toUpperCase()}
              </p>
              <p className={`mt-1 text-xs ${active ? "text-sand-light/90" : "text-charcoal-muted"}`}>
                {p ? (isAr ? p.description_ar : p.description_en) : ""}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left 5 Cols: Interactive Parameter Controls */}
        <section className="heritage-card space-y-5 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-charcoal">
            <Sliders className="h-5 w-5 text-palm" />
            <span>{isAr ? "افتراضات السيناريو القابلة للتعديل" : "Adjustable Model Assumptions"}</span>
          </h2>

          {[
            {
              key: "festival_visitors" as const,
              label: isAr ? "عدد زوار المهرجان" : "Festival Visitors",
              min: 5000,
              max: 150000,
              step: 5000,
              fmt: (v: number) => v.toLocaleString("en-US"),
            },
            {
              key: "participating_artisans" as const,
              label: isAr ? "عدد الحرفيين المشاركين" : "Participating Artisans",
              min: 5,
              max: 150,
              step: 5,
              fmt: (v: number) => `${v}`,
            },
            {
              key: "artisan_discovery_rate" as const,
              label: isAr ? "معدل اكتشاف الحرفيين" : "Artisan Discovery Rate",
              min: 0.05,
              max: 0.7,
              step: 0.01,
              fmt: (v: number) => `${Math.round(v * 100)}%`,
            },
            {
              key: "artisan_save_rate" as const,
              label: isAr ? "معدل حفظ الحرفي عبر QR/المتجر" : "Artisan Save Rate (QR / Passport)",
              min: 0.02,
              max: 0.6,
              step: 0.01,
              fmt: (v: number) => `${Math.round(v * 100)}%`,
            },
            {
              key: "post_festival_return_rate" as const,
              label: isAr ? "معدل العودة بعد المهرجان" : "Post-Festival Return Rate",
              min: 0.02,
              max: 0.6,
              step: 0.01,
              fmt: (v: number) => `${Math.round(v * 100)}%`,
            },
            {
              key: "purchase_inquiry_rate" as const,
              label: isAr ? "معدل استفسار الشراء" : "Purchase Inquiry Rate",
              min: 0.02,
              max: 0.5,
              step: 0.01,
              fmt: (v: number) => `${Math.round(v * 100)}%`,
            },
            {
              key: "inquiry_to_purchase_conversion" as const,
              label: isAr ? "تحول الاستفسار إلى شراء (افتراضي)" : "Assumed Inquiry-to-Order Conversion",
              min: 0.05,
              max: 0.7,
              step: 0.01,
              fmt: (v: number) => `${Math.round(v * 100)}%`,
            },
            {
              key: "avg_order_value_aed" as const,
              label: isAr ? "متوسط قيمة الطلب الافتراضي (درهم)" : "Hypothetical Avg Order Value (AED)",
              min: 50,
              max: 500,
              step: 5,
              fmt: (v: number) => `${v} ${isAr ? "درهم" : "AED"}`,
            },
          ].map((ctrl) => (
            <div key={ctrl.key}>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={`sim-${ctrl.key}`} className="font-semibold text-charcoal">
                  {ctrl.label}
                </label>
                <span className="font-mono font-bold text-palm">{ctrl.fmt(inputs[ctrl.key])}</span>
              </div>
              <input
                id={`sim-${ctrl.key}`}
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={inputs[ctrl.key]}
                onChange={(e) => updateParam(ctrl.key, Number(e.target.value))}
                className="mt-1.5 w-full accent-palm"
              />
            </div>
          ))}
        </section>

        {/* Right 7 Cols: Comparison Outputs & Sensitivity Analysis */}
        <div className="space-y-6 lg:col-span-7">
          {sim && (
            <>
              {/* Incremental Highlight Cards */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-palm/30 bg-palm p-4 text-ivory">
                  <p className="text-[11px] text-sand-light/85">
                    {isAr ? "علاقات محفوظة إضافية" : "Saved Relationships"}
                  </p>
                  <p className="mt-1 font-serif text-2xl font-bold">
                    {Math.round(sim.incremental_opportunity.additional_saved_relationships).toLocaleString("en-US")}
                  </p>
                </div>
                <div className="rounded-2xl border border-sand bg-white p-4">
                  <p className="text-[11px] text-charcoal-muted">
                    {isAr ? "استفسارات إضافية (ما بعد المهرجان)" : "Incremental Inquiries"}
                  </p>
                  <p className="mt-1 font-serif text-2xl font-bold text-palm">
                    +{Math.round(sim.incremental_opportunity.additional_purchase_inquiries).toLocaleString("en-US")}
                  </p>
                </div>
                <div className="rounded-2xl border border-sand bg-white p-4">
                  <p className="text-[11px] text-charcoal-muted">
                    {isAr ? "قيمة اقتصادية افتراضية إضافية" : "Incremental Hypothetical Value"}
                  </p>
                  <p className="mt-1 font-serif text-xl font-bold text-terracotta">
                    +{fmtAed(sim.incremental_opportunity.additional_hypothetical_value_aed)}
                  </p>
                </div>
                <div className="rounded-2xl border border-sand bg-white p-4">
                  <p className="text-[11px] text-charcoal-muted">
                    {isAr ? "متوسط الأثر الافتراضي لكل حرفي" : "Per-Artisan Incremental (Hyp.)"}
                  </p>
                  <p className="mt-1 font-serif text-xl font-bold text-charcoal">
                    +{fmtAed(sim.incremental_opportunity.per_artisan_incremental_value_aed)}
                  </p>
                </div>
              </div>

              {/* Charts: Scenario A vs Scenario B */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="heritage-card p-5">
                  <h3 className="font-serif text-base font-bold text-charcoal">
                    {isAr ? "القيمة الاقتصادية الافتراضية (درهم)" : "Hypothetical Economic Value (AED)"}
                  </h3>
                  <div className="mt-4 h-56 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={valueChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC6" />
                        <XAxis dataKey="scenario" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="value" name={isAr ? "قيمة افتراضية (درهم)" : "Hypothetical AED"} fill="#214E3B" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="heritage-card p-5">
                  <h3 className="font-serif text-base font-bold text-charcoal">
                    {isAr ? "مقارنة حجم الاستفسارات والطلبات الافتراضية" : "Inquiries & Hypothetical Orders"}
                  </h3>
                  <div className="mt-4 h-56 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={comparisonChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC6" />
                        <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="ScenarioA" name={isAr ? "المهرجان فقط" : "Festival-Only"} fill="#D8C3A5" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="ScenarioB" name={isAr ? "مع أثر" : "With ATHAR"} fill="#B66A50" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Sensitivity Analysis */}
              <div className="heritage-card p-6">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-charcoal">
                  <Calculator className="h-5 w-5 text-palm" />
                  <span>
                    {isAr
                      ? "تحليل الحساسية (±٢٠٪ لكل معامل على القيمة الإضافية)"
                      : "One-at-a-Time Sensitivity Analysis (±20% Parameter Swing)"}
                  </span>
                </h3>
                <p className="mt-1 text-xs text-charcoal-muted">
                  {isAr
                    ? "يوضح أي المعاملات تؤثر بأكبر قدر على الفرصة الاقتصادية الإضافية عند تغيرها بنسبة ±٢٠٪."
                    : "Ranks which behavioral or economic assumptions have the strongest impact on incremental hypothetical value."}
                </p>
                <div className="mt-4 h-64 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={sim.sensitivity_analysis.map((s) => ({
                        name: isAr ? s.label_ar : s.label_en,
                        swing: Math.round(s.swing_aed),
                      }))}
                      margin={{ left: 10, right: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC6" />
                      <XAxis type="number" tick={{ fontSize: 10 }} />
                      <YAxis dataKey="name" type="category" width={175} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="swing" name={isAr ? "مدى التأثير (درهم)" : "Incremental Swing (AED)"} fill="#C3A36B" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Formula Transparency Card */}
              <div className="rounded-2xl border border-sand bg-white p-5 text-xs text-charcoal-muted">
                <p className="flex items-center gap-1.5 font-bold text-charcoal">
                  <Info className="h-4 w-4 text-palm" />
                  {isAr ? "شفافية المعادلات ومنع الاحتساب المزدوج" : "Non-Double-Counting Mathematical Specification"}
                </p>
                <p className="mt-1.5 leading-relaxed">
                  {isAr
                    ? "يُحسب السيناريو ب على الشريحة المنفصلة فقط من الزوار الذين اكتشفوا الحرفي ولم يستفسروا في الجناح (Remaining = Discoveries − OnSiteInquiries)، مما يمنع أي احتساب مزدوج، مع حصر جميع المعدلات رياضياً بين ٠ و١."
                    : "Scenario B models post-festival saves strictly on the disjoint cohort of discoverers who did NOT already inquire on-site (Remaining = Discoveries − OnSiteInquiries), preventing double-counting. All probabilities are validated in [0, 1]. Full formulas documented in docs/IMPACT_SIMULATION.md."}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
