"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Info,
  Landmark,
  Map,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { apiFetch, Artisan, Product, resolveMediaUrl } from "@/lib/api";
import { categoryLabel, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

const CRAFT_INTERESTS = [
  "palm_frond_weaving",
  "traditional_baskets",
  "sadu_textiles",
  "pottery",
  "handmade_gifts",
  "cultural_souvenirs",
  "date_craft_packaging",
  "incense_and_perfumery",
];

const CULTURAL_THEMES = [
  { key: "oasis_palm_heritage", en: "Oasis Palm Heritage", ar: "تراث نخيل الواحة" },
  { key: "bedouin_weaving", en: "Bedouin Sadu Weaving", ar: "نسج السدو البدوي" },
  { key: "desert_craftsmanship", en: "Desert Clay & Craft", ar: "فخار وحرف الصحراء" },
  { key: "emirati_hospitality", en: "Emirati Majlis Hospitality", ar: "ضيافة المجلس الإماراتي" },
  { key: "family_gifting", en: "Cultural Gifting", ar: "هدايا تراثية" },
];

interface JourneyStop {
  stop_number: number;
  artisan: Artisan;
  featured_product: Product;
  demo_festival_zone: { zone_id: string; zone_en: string; zone_ar: string; booth_code: string };
  estimated_stop_minutes: number;
  estimated_transition_minutes: number;
  scores: { interest_match: number; cultural_fit: number; budget_efficiency: number; exposure_fairness: number; utility: number };
  already_stamped: boolean;
  explanation_en: string;
  explanation_ar: string;
  cultural_highlight_en: string;
  cultural_highlight_ar: string;
}

interface JourneyPlanResponse {
  title_en: string;
  title_ar: string;
  summary: {
    stops_planned: number;
    total_estimated_minutes: number;
    remaining_minutes: number;
    estimated_craft_budget_aed: number;
    remaining_budget_aed: number;
    new_passport_stamps_available: number;
  };
  demo_layout_disclaimer_en: string;
  demo_layout_disclaimer_ar: string;
  stops: JourneyStop[];
  alternatives: {
    artisan: Artisan;
    featured_product: Product;
    demo_festival_zone: { zone_en: string; zone_ar: string; booth_code: string };
    already_stamped: boolean;
  }[];
  latency_ms: number;
}

export default function AtharJourneyPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, setOpenAuthModal } = useAuth();

  const [minutes, setMinutes] = useState(90);
  const [budget, setBudget] = useState(350);
  const [stopsCount, setStopsCount] = useState(3);
  const [selectedCrafts, setSelectedCrafts] = useState<string[]>(["palm_frond_weaving", "sadu_textiles"]);
  const [selectedThemes, setSelectedThemes] = useState<string[]>(["oasis_palm_heritage", "emirati_hospitality"]);
  const [relaxedPace, setRelaxedPace] = useState(false);

  const [plan, setPlan] = useState<JourneyPlanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [error, setError] = useState("");
  const [excludedIds, setExcludedIds] = useState<number[]>([]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const generateJourney = async (excludeList: number[] = []) => {
    setLoading(true);
    setError("");
    setSavedOk(false);
    try {
      const res = await apiFetch<JourneyPlanResponse>("/journey/plan", {
        method: "POST",
        body: JSON.stringify({
          available_minutes: minutes,
          budget_aed: budget,
          product_interests: selectedCrafts,
          cultural_interests: selectedThemes,
          preferred_stops: stopsCount,
          accessibility_step_free: false,
          relaxed_pace: relaxedPace,
          exclude_artisan_ids: excludeList,
          locale,
        }),
      });
      setPlan(res);
      setExcludedIds(excludeList);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not generate cultural journey");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveJourney = async () => {
    if (!plan) return;
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiFetch("/journey/saved", {
        method: "POST",
        body: JSON.stringify({ journey: plan }),
      });
      setSavedOk(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not save journey");
    } finally {
      setSaving(false);
    }
  };

  const handleSwapArtisan = (artisanId: number) => {
    const nextExcludes = Array.from(new Set([...excludedIds, artisanId]));
    generateJourney(nextExcludes);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Travel-Planner Header */}
      <section className="overflow-hidden rounded-3xl border border-sand bg-palm text-ivory shadow-soft">
        <div className="liwa-pattern-strip h-2 w-full" />
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-gold-light">
                <Map className="h-3.5 w-3.5" />
                {isAr ? "رحلة أثر الثقافية" : "ATHAR CULTURAL JOURNEY"}
              </span>
              <span className="rounded-full bg-charcoal/55 px-3 py-1 text-[11px] font-medium text-sand-light">
                {isAr ? "محاكاة تخطيط المهرجان (ورش تجريبية)" : "Simulated Festival Trail Planner"}
              </span>
            </div>
            <h1 className="mt-3 font-serif text-3xl font-bold leading-tight sm:text-4xl">
              {isAr ? "خطّط رحلتك الثقافية في واحة ليوا" : "Plan Your Emirati Craft Discovery Trail"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-sand-light/90">
              {isAr
                ? "حدد وقتك المتاح وميزانيتك والحرف التي تحبها ليقترح عليك أثر مساراً منظماً عبر أجنحة المهرجان التجريبية، مع عرض أبرز الوجهات التراثية الحقيقية الموثقة في الإمارات."
                : "Share your time, budget, and favorite traditions to build an inviting, step-by-step festival craft itinerary — paired with verified real-world UAE cultural destinations."}
            </p>
          </div>
          <div className="flex flex-col justify-center rounded-2xl border border-white/20 bg-white/10 p-5 text-xs lg:col-span-4">
            <p className="font-bold text-gold-light">
              {isAr ? "مصمّم خصيصاً للزوار" : "Designed Around Your Visit"}
            </p>
            <ul className="mt-2 space-y-1.5 text-sand-light/90">
              <li>• {isAr ? "يلتزم بوقتك وميزانيتك بالدرهم" : "Stays comfortably within your time & AED budget"}</li>
              <li>• {isAr ? "يدعم عدالة ظهور الحرفيين الصغار" : "Surfaces smaller workshops alongside popular booths"}</li>
              <li>• {isAr ? "يرتبط مباشرة بأختام جواز التراث" : "Connects directly to your Heritage Passport"}</li>
              <li>• {isAr ? "يفصل بين المحطات التجريبية والوجهات الحقيقية" : "Separates simulated festival stops from verified venues"}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Verified Real-World UAE Heritage Destinations Strip (Zero Invented Hours/Coordinates) */}
      <section className="mt-6 rounded-3xl border border-gold/50 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-palm">
            <ShieldCheck className="h-4 w-4 text-gold" />
            <span>
              {isAr ? "وجهات تراثية إماراتية حقيقية موثّقة" : "VERIFIED REAL-WORLD UAE CULTURAL DESTINATIONS"}
            </span>
          </div>
          <span className="text-[11px] text-charcoal-muted">
            {isAr
              ? "مواقع حقيقية موثقة — تحقق من أوقات الزيارة على مواقعها الرسمية"
              : "Documented public venues — verify visiting hours on official sites"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              slug: "house-of-artisans-qasr-al-hosn",
              en: "House of Artisans — Qasr Al Hosn",
              ar: "بيت الحرفيين — قصر الحصن",
              loc_en: "Abu Dhabi · Al Sadu, Khoos & Talli",
              loc_ar: "أبوظبي · السدو والخوص والتلي",
            },
            {
              slug: "liwa-dates-factory-al-dhafra",
              en: "Liwa Dates",
              ar: "تمور ليوا",
              loc_en: "Liwa / Al Dhafra · Oasis Date Heritage",
              loc_ar: "ليوا والظفرة · تراث نخيل الواحة",
            },
            {
              slug: "al-ghadeer-uae-crafts-abu-dhabi",
              en: "Al Ghadeer UAE Crafts",
              ar: "الغدير للحرف الإماراتية",
              loc_en: "Abu Dhabi · Women's Heritage Crafts",
              loc_ar: "أبوظبي · حرف التراث الإماراتي",
            },
            {
              slug: "irthi-contemporary-crafts-council",
              en: "Irthi Contemporary Crafts Council",
              ar: "مجلس إرثي للحرف المعاصرة",
              loc_en: "Sharjah / UAE · Contemporary Talli & Safeefah",
              loc_ar: "الشارقة · التلي والسفافة المعاصرة",
            },
          ].map((dest) => (
            <Link
              key={dest.slug}
              href={`/${locale}/artisans/${dest.slug}`}
              className="group flex min-w-0 flex-col justify-between rounded-2xl border border-sand/80 bg-ivory p-4 transition-colors hover:border-palm"
            >
              <div>
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-palm">
                  <Landmark className="h-3 w-3 text-gold" />
                  <span>{isAr ? "وجهة موثقة" : "Verified Venue"}</span>
                </p>
                <h2 className="mt-1 font-serif text-sm font-bold text-charcoal group-hover:text-palm">
                  {isAr ? dest.ar : dest.en}
                </h2>
                <p className="mt-0.5 text-[11px] text-charcoal-muted">{isAr ? dest.loc_ar : dest.loc_en}</p>
              </div>
              <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-palm">
                <span>{isAr ? "عرض الملف والمنتجات" : "View profile & catalog"}</span>
                <ExternalLink className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Preference Builder Card */}
      <section className="heritage-card mt-8 p-6 sm:p-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <label htmlFor="journey-minutes" className="flex items-center justify-between text-xs font-bold text-charcoal">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-palm" />
                {isAr ? "الوقت المتاح" : "Available Time"}
              </span>
              <span className="font-serif text-base text-palm">
                {minutes} {isAr ? "دقيقة" : "min"}
              </span>
            </label>
            <input
              id="journey-minutes"
              type="range"
              min={30}
              max={240}
              step={15}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="mt-3 w-full accent-palm"
            />
          </div>

          <div>
            <label htmlFor="journey-budget" className="flex items-center justify-between text-xs font-bold text-charcoal">
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-terracotta" />
                {isAr ? "الميزانية القصوى" : "Craft Budget Cap"}
              </span>
              <span className="font-serif text-base text-terracotta">
                {budget} {isAr ? "درهم" : "AED"}
              </span>
            </label>
            <input
              id="journey-budget"
              type="range"
              min={80}
              max={1200}
              step={20}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-3 w-full accent-terracotta"
            />
          </div>

          <div>
            <label htmlFor="journey-stops" className="flex items-center justify-between text-xs font-bold text-charcoal">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-gold" />
                {isAr ? "عدد الورش المفضّل" : "Preferred Artisan Stops"}
              </span>
              <span className="font-serif text-base text-charcoal">{stopsCount}</span>
            </label>
            <input
              id="journey-stops"
              type="range"
              min={1}
              max={6}
              step={1}
              value={stopsCount}
              onChange={(e) => setStopsCount(Number(e.target.value))}
              className="mt-3 w-full accent-palm"
            />
          </div>
        </div>

        {/* Craft Interests */}
        <div className="mt-6">
          <p className="text-xs font-bold text-charcoal">
            {isAr ? "اهتماماتك الحرفية" : "Craft Interests"}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CRAFT_INTERESTS.map((cat) => {
              const active = selectedCrafts.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleItem(selectedCrafts, cat, setSelectedCrafts)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? "bg-palm text-ivory" : "border border-sand bg-ivory text-charcoal hover:bg-sand-light"
                  }`}
                >
                  {categoryLabel(locale, cat)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cultural Themes */}
        <div className="mt-5">
          <p className="text-xs font-bold text-charcoal">
            {isAr ? "المحاور الثقافية" : "Cultural Themes"}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CULTURAL_THEMES.map((t) => {
              const active = selectedThemes.includes(t.key);
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => toggleItem(selectedThemes, t.key, setSelectedThemes)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? "bg-terracotta text-ivory" : "border border-sand bg-ivory text-charcoal hover:bg-sand-light"
                  }`}
                >
                  {isAr ? t.ar : t.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pace & Demo Planning Preferences */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-sand/60 pt-5">
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-charcoal">
              <input
                type="checkbox"
                checked={relaxedPace}
                onChange={(e) => setRelaxedPace(e.target.checked)}
                className="h-4 w-4 accent-palm"
              />
              <span>
                {isAr
                  ? "وتيرة استكشاف مريحة (افتراضية: ٢٢ دقيقة لكل جناح تجريبي)"
                  : "Relaxed exploration pace (demo assumption: 22 min/stop)"}
              </span>
            </label>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => generateJourney([])}
            className="btn-primary !px-7 !py-3"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {loading
                ? isAr
                  ? "جارٍ إعداد مسارك..."
                  : "Building Your Trail..."
                : isAr
                  ? "إنشاء رحلتي التجريبية"
                  : "Build Simulated Festival Trail"}
            </span>
          </button>
        </div>
      </section>

      {error && (
        <div className="mt-6 rounded-2xl border border-terracotta bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          {error}
        </div>
      )}

      {/* Generated Itinerary */}
      {plan && (
        <div className="mt-10 space-y-8">
          {/* Summary Strip */}
          <div className="rounded-3xl border border-gold/60 bg-white p-6 shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-charcoal">
                  {isAr ? plan.title_ar : plan.title_en}
                </h2>
                <p className="mt-1 text-xs text-charcoal-muted">
                  {isAr ? plan.demo_layout_disclaimer_ar : plan.demo_layout_disclaimer_en}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => generateJourney([])}
                  className="btn-secondary !py-2 !text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{isAr ? "إعادة التوليد" : "Reset & Regenerate"}</span>
                </button>
                <button
                  disabled={saving || savedOk}
                  onClick={handleSaveJourney}
                  className="btn-primary !py-2 !text-xs"
                >
                  {savedOk ? <CheckCircle2 className="h-4 w-4" /> : <BookmarkCheck className="h-4 w-4" />}
                  <span>
                    {savedOk
                      ? isAr
                        ? "تم الحفظ في ذاكرة أثر"
                        : "Saved to ATHAR Memory"
                      : isAr
                        ? "حفظ الرحلة"
                        : "Save Journey"}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-ivory p-4">
                <p className="text-[11px] text-charcoal-muted">{isAr ? "المحطات المخططة" : "Artisan Stops"}</p>
                <p className="mt-1 font-serif text-2xl font-bold text-palm">{plan.summary.stops_planned}</p>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <p className="text-[11px] text-charcoal-muted">{isAr ? "الوقت التقديري (افتراضي)" : "Est. Duration (Demo)"}</p>
                <p className="mt-1 font-serif text-2xl font-bold text-charcoal">
                  {plan.summary.total_estimated_minutes} {isAr ? "د" : "min"}
                </p>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <p className="text-[11px] text-charcoal-muted">{isAr ? "ميزانية الحرف المقترحة" : "Craft Budget Used"}</p>
                <p className="mt-1 font-serif text-2xl font-bold text-terracotta">
                  {plan.summary.estimated_craft_budget_aed} {isAr ? "درهم" : "AED"}
                </p>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <p className="text-[11px] text-charcoal-muted">{isAr ? "أختام جديدة متاحة" : "New Passport Stamps"}</p>
                <p className="mt-1 font-serif text-2xl font-bold text-palm">
                  +{plan.summary.new_passport_stamps_available}
                </p>
              </div>
            </div>
          </div>

          {/* Stops Timeline */}
          {plan.stops.length === 0 ? (
            <div className="rounded-2xl border border-sand bg-white p-8 text-center">
              <Info className="mx-auto h-10 w-10 text-terracotta" />
              <p className="mt-3 font-serif text-xl font-bold text-charcoal">
                {isAr ? "لا تكفي الميزانية أو الوقت لمحطة واحدة" : "Increase Time or Budget to Fit Stops"}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {plan.stops.map((stop) => (
                <article key={stop.artisan.id} className="heritage-card overflow-hidden p-5 sm:p-6">
                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-3">
                      <img
                        src={resolveMediaUrl(stop.featured_product.image_url)}
                        alt={localizedField(locale, stop.featured_product.title_en, stop.featured_product.title_ar)}
                        className="aspect-[4/3] w-full rounded-2xl border border-sand object-cover"
                      />
                    </div>
                    <div className="lg:col-span-9">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-palm font-serif text-sm font-bold text-ivory">
                            {stop.stop_number}
                          </span>
                          <span className="rounded-full bg-sand-light px-3 py-1 text-xs font-semibold text-charcoal">
                            {isAr ? stop.demo_festival_zone.zone_ar : stop.demo_festival_zone.zone_en} ·{" "}
                            <span className="font-mono">{stop.demo_festival_zone.booth_code}</span>
                          </span>
                          <span className="rounded-full bg-ivory px-2.5 py-1 text-[11px] font-medium text-charcoal-muted">
                            {stop.estimated_stop_minutes} {isAr ? "د توقف" : "min visit"}
                            {stop.estimated_transition_minutes > 0
                              ? ` · +${stop.estimated_transition_minutes} ${isAr ? "د مشي افتراضي" : "min demo walk"}`
                              : ""}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            stop.already_stamped ? "bg-palm/10 text-palm" : "bg-gold/25 text-charcoal"
                          }`}
                        >
                          <Award className="h-3.5 w-3.5 text-palm" />
                          {stop.already_stamped
                            ? isAr
                              ? "الختم مجمّع مسبقاً"
                              : "Stamp Collected"
                            : isAr
                              ? "ختم جديد في جواز التراث"
                              : "Uncollected Passport Stamp"}
                        </span>
                      </div>

                      <h3 className="mt-3 font-serif text-2xl font-bold text-charcoal">
                        {localizedField(locale, stop.artisan.business_name_en, stop.artisan.business_name_ar)}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-terracotta">
                        {localizedField(locale, stop.featured_product.title_en, stop.featured_product.title_ar)} —{" "}
                        {stop.featured_product.price_aed} {isAr ? "درهم" : "AED"}
                      </p>

                      <p className="mt-2.5 text-xs leading-relaxed text-charcoal">
                        {isAr ? stop.explanation_ar : stop.explanation_en}
                      </p>
                      <p className="mt-2 rounded-xl bg-ivory p-3 text-xs italic text-charcoal-muted">
                        “{isAr ? stop.cultural_highlight_ar : stop.cultural_highlight_en}”
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/${locale}/artisans/${stop.artisan.slug}?ref=journey`}
                            className="btn-primary !px-4 !py-2 !text-xs"
                          >
                            {isAr ? "زيارة متجر الحرفي" : "Explore Storefront"}
                          </Link>
                          <Link
                            href={`/${locale}/passport?scan=${stop.artisan.qr_code_token}`}
                            className="btn-secondary !px-4 !py-2 !text-xs"
                          >
                            <Award className="h-3.5 w-3.5 text-palm" />
                            <span>{isAr ? "جمع ختم الجواز" : "Collect Stamp"}</span>
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSwapArtisan(stop.artisan.id)}
                          className="text-xs font-semibold text-charcoal-muted underline hover:text-terracotta"
                        >
                          {isAr ? "استبدال هذه المحطة" : "Swap this stop"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Alternative Workshops */}
          {plan.alternatives.length > 0 && (
            <section className="rounded-3xl border border-sand bg-white p-6">
              <h3 className="font-serif text-xl font-bold text-charcoal">
                {isAr ? "بدائل مقترحة ضمن ميزانيتك" : "Alternative Workshops Within Your Budget"}
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {plan.alternatives.map((alt) => (
                  <Link
                    key={alt.artisan.id}
                    href={`/${locale}/artisans/${alt.artisan.slug}?ref=journey`}
                    className="rounded-2xl border border-sand/70 bg-ivory p-4 hover:border-palm"
                  >
                    <p className="font-serif text-base font-bold text-charcoal">
                      {localizedField(locale, alt.artisan.business_name_en, alt.artisan.business_name_ar)}
                    </p>
                    <p className="mt-1 text-xs text-terracotta">
                      {localizedField(locale, alt.featured_product.title_en, alt.featured_product.title_ar)} ·{" "}
                      {alt.featured_product.price_aed} {isAr ? "درهم" : "AED"}
                    </p>
                    <p className="mt-1 text-[11px] text-charcoal-muted">
                      {isAr ? alt.demo_festival_zone.zone_ar : alt.demo_festival_zone.zone_en}
                    </p>
                  </Link>
                ))}
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-charcoal-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-palm" />
                {isAr
                  ? "جميع التوصيات مأخوذة مباشرة من قاعدة البيانات دون أي مواقع أو أوقات حقيقية مختلقة."
                  : "All stops use real database records and explicitly fictional festival zone durations."}
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
