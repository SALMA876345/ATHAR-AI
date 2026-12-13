"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Link from "next/link";
import { BarChart3, Info, RefreshCw, ShieldCheck, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Locale, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

interface OrganizerAnalyticsPayload {
  data_transparency: {
    include_demo_data: boolean;
    seeded_demo_events: number;
    live_session_events: number;
    seeded_artisans: number;
    live_artisans: number;
    notice_en: string;
    notice_ar: string;
  };
  kpis: {
    registered_artisans: number;
    published_products: number;
    unique_visitors: number;
    product_views: number;
    artisan_profile_views: number;
    qr_interactions: number;
    passport_stamps: number;
    favorites: number;
    purchase_inquiries: number;
    repeat_visits: number;
    post_festival_engagement: number;
    during_festival_inquiries: number;
    post_festival_inquiries: number;
    exposure_equity_index: number;
    gini_exposure_concentration?: number;
    artisan_exposure_coverage?: number;
  };
  funnel: { stage: string; label_en: string; label_ar: string; count: number }[];
  exposure_distribution: {
    artisan_id: number;
    name_en: string;
    name_ar: string;
    village: string;
    views: number;
    qr_interactions: number;
    inquiries: number;
    product_count: number;
    is_demo: boolean;
  }[];
  timeline: { date: string; views: number; qr: number; inquiries: number }[];
  impact_methodology: {
    metric_tiers: { tier: string; tier_ar: string; description_en: string; description_ar: string }[];
  };
}

export default function OrganizerDashboardPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, loading: authLoading, setOpenAuthModal } = useAuth();

  const [includeDemo, setIncludeDemo] = useState(true);
  const [data, setData] = useState<OrganizerAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    if (!user || user.role !== "organizer") {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<OrganizerAnalyticsPayload>(
        `/analytics/organizer?include_demo=${includeDemo ? "true" : "false"}`
      );
      setData(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load organizer analytics");
    } finally {
      setLoading(false);
    }
  }, [user, includeDemo]);

  useEffect(() => {
    if (!authLoading) loadAnalytics();
  }, [authLoading, loadAnalytics]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-3xl bg-sand-light/70" />
      </div>
    );
  }

  if (!user || user.role !== "organizer") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="heritage-card p-8">
          <BarChart3 className="mx-auto h-12 w-12 text-palm" />
          <h1 className="mt-3 font-serif text-2xl font-bold text-charcoal">
            {isAr ? "لوحة الذكاء الاقتصادي للمنظمين فقط" : "Organizer Role Required (Server-Side RBAC)"}
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            {isAr
              ? "حماية الصلاحيات مفعّلة على الخادم. اختر حساب المنظم التجريبي (منسق تراث الظفرة) لاستعراض التحليلات الحقيقية."
              : "Role authorization is enforced server-side. Switch to the Demo Organizer account (Al Dhafra Heritage Coordinator) to inspect real database analytics."}
          </p>
          <button onClick={() => setOpenAuthModal(true)} className="btn-primary mt-5">
            {isAr ? "الدخول بحساب المنظم التجريبي" : "Switch to Demo Organizer"}
          </button>
        </div>
      </div>
    );
  }

  const kpis = data?.kpis;

  const kpiCards = kpis
    ? [
        { label: isAr ? "الحرفيون المسجلون" : "Registered Artisans", value: kpis.registered_artisans },
        { label: isAr ? "المنتجات المنشورة" : "Published Products", value: kpis.published_products },
        { label: isAr ? "الزوار الفريدون" : "Unique Visitors", value: kpis.unique_visitors },
        { label: isAr ? "مشاهدات المنتجات" : "Product Views", value: kpis.product_views },
        { label: isAr ? "مشاهدات الحرفيين" : "Artisan Views", value: kpis.artisan_profile_views },
        { label: isAr ? "تفاعلات QR والجواز" : "QR & Passport Events", value: kpis.qr_interactions },
        { label: isAr ? "المحفوظات" : "Saved Favorites", value: kpis.favorites },
        { label: isAr ? "استفسارات الشراء (نية)" : "Purchase Inquiries", value: kpis.purchase_inquiries },
        { label: isAr ? "الزيارات المتكررة" : "Repeat Visits", value: kpis.repeat_visits },
        { label: isAr ? "تفاعل ما بعد المهرجان" : "Post-Festival Engagement", value: kpis.post_festival_engagement },
        { label: isAr ? "مؤشر عدالة الظهور (Shannon)" : "Exposure Equity (Shannon)", value: kpis.exposure_equity_index },
        { label: isAr ? "تركّز الظهور (Gini ↓ أعدل)" : "Exposure Gini (Lower = Fairer)", value: kpis.gini_exposure_concentration ?? 0 },
        { label: isAr ? "تغطية الحرفيين بالمشاهدات" : "Artisan Exposure Coverage", value: `${Math.round((kpis.artisan_exposure_coverage ?? 1) * 100)}%` },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-palm">
            {isAr ? "الذكاء الاقتصادي المجتمعي · الظفرة" : "COMMUNITY ECONOMIC INTELLIGENCE"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {isAr ? "لوحة تحليلات منظمي المهرجان" : "Organizer Economic Intelligence Dashboard"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-charcoal">
            <input
              type="checkbox"
              checked={includeDemo}
              onChange={(e) => setIncludeDemo(e.target.checked)}
              className="h-4 w-4 accent-palm"
            />
            <span>{isAr ? "تضمين البيانات التجريبية المبدئية" : "Include Seeded Demo Data"}</span>
          </label>
          <Link href={`/${locale}/organizer/impact`} className="btn-terracotta !py-2 !text-xs">
            <TrendingUp className="h-4 w-4" />
            <span>{isAr ? "محاكي الأثر الاقتصادي (أثر)" : "Open ATHAR Impact Simulator"}</span>
          </Link>
          <button onClick={loadAnalytics} className="btn-secondary !py-2">
            <RefreshCw className="h-4 w-4" />
            <span>{isAr ? "تحديث" : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Data Transparency Banner */}
      {data && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-gold/60 bg-gold/15 p-4 text-xs text-charcoal">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-palm" />
          <div>
            <p className="font-bold">
              {isAr ? "شفافية البيانات:" : "Database Provenance:"}{" "}
              <span className="text-palm">
                {data.data_transparency.live_session_events}{" "}
                {isAr ? "حدث حي جديد" : "live runtime events"}
              </span>{" "}
              · {data.data_transparency.seeded_demo_events}{" "}
              {isAr ? "حدث تجريبي مبدئي (موسوم)" : "labeled seeded demo events"}
            </p>
            <p className="mt-1 leading-relaxed text-charcoal-muted">
              {isAr ? data.data_transparency.notice_ar : data.data_transparency.notice_en}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-2xl border border-terracotta bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          {error}
        </div>
      )}

      {loading || !data ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-sand-light/70" />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {kpiCards.map((c) => (
              <div key={c.label} className="heritage-card p-4">
                <p className="text-xs font-medium text-charcoal-muted">{c.label}</p>
                <p className="mt-1 font-serif text-3xl font-bold text-palm">{c.value}</p>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* Conversion Funnel */}
            <div className="heritage-card p-6">
              <h2 className="font-serif text-lg font-bold text-charcoal">
                {isAr ? "مسار التحويل من الاكتشاف إلى نية الشراء" : "Discovery-to-Inquiry Conversion Funnel"}
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                {isAr
                  ? "تجميع مباشر لأحداث قاعدة البيانات (نية الشراء ≠ معاملات مالية)."
                  : "Real SQLite event counts tracking funnel stages (inquiries = purchase intent, not completed transactions)."}
              </p>
              <div className="mt-4 h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.funnel.map((f) => ({
                      name: isAr ? f.label_ar : f.label_en,
                      count: f.count,
                    }))}
                    layout="vertical"
                    margin={{ left: 20, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC6" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#214E3B" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daily Engagement Timeline */}
            <div className="heritage-card p-6">
              <h2 className="font-serif text-lg font-bold text-charcoal">
                {isAr ? "تطور التفاعل اليومي (المشاهدات وQR والاستفسارات)" : "Daily Engagement Timeline"}
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                {isAr ? "آخر الأيام المسجلة في قاعدة البيانات." : "Recent recorded application events aggregated by date."}
              </p>
              <div className="mt-4 h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.timeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC6" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="views" stroke="#214E3B" strokeWidth={2.5} name="Views" />
                    <Line type="monotone" dataKey="qr" stroke="#C3A36B" strokeWidth={2.5} name="QR Scans" />
                    <Line type="monotone" dataKey="inquiries" stroke="#B66A50" strokeWidth={2.5} name="Inquiries" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Artisan Exposure Distribution */}
          <div className="heritage-card mt-6 p-6">
            <h2 className="font-serif text-lg font-bold text-charcoal">
              {isAr ? "توزيع الظهور بين حرفيي ليوا" : "Artisan Exposure Distribution Across Liwa Villages"}
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              {isAr
                ? `مؤشر عدالة الظهور (إنتروبي شانون المعياري): ${data.kpis.exposure_equity_index} — يدعم خوارزمية التوصية الهجينة لرفع ظهور الحرفيين الأقل مشاهدة.`
                : `Normalized Shannon Exposure Equity Index: ${data.kpis.exposure_equity_index} — monitors whether discovery reaches smaller villages fairly.`}
            </p>
            <div className="mt-4 h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.exposure_distribution.map((a) => ({
                    name: a.village,
                    views: a.views,
                    qr: a.qr_interactions,
                    inquiries: a.inquiries,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC6" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="views" fill="#214E3B" name="Views" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="qr" fill="#C3A36B" name="QR / Stamps" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="inquiries" fill="#B66A50" name="Inquiries" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Scientific Impact Measurement Framework */}
          <section className="mt-8 rounded-3xl border border-sand bg-white p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-charcoal">
              <Info className="h-5 w-5 text-palm" />
              <span>
                {isAr
                  ? "منهجية قياس الأثر الاقتصادي (الشفافية العلمية)"
                  : "Sustainable Income Impact Measurement Framework"}
              </span>
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {data.impact_methodology.metric_tiers.map((tier) => (
                <div key={tier.tier} className="rounded-2xl border border-sand/70 bg-ivory p-4">
                  <p className="text-xs font-bold text-palm">{isAr ? tier.tier_ar : tier.tier}</p>
                  <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
                    {isAr ? tier.description_ar : tier.description_en}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
