"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Flame,
  Gift,
  Info,
  Landmark,
  Palette,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { apiFetch, DiscoveryResponse, getSessionId, Product } from "@/lib/api";
import { categoryLabel, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

const SAMPLE_QUERIES_EN = [
  "Find me a traditional Emirati gift under AED 150",
  "Show me handmade Al Sadu products",
  "I want a meaningful gift from Liwa",
  "Emirati bakhoor or dokhoon under AED 100",
  "UAE Sidr or Ghaf honey under AED 160",
];

const SAMPLE_QUERIES_AR = [
  "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم",
  "أبغي منتجات من ليوا",
  "دخون وبخور إماراتي أقل من ١٠٠ درهم",
  "عسل سدر أو غاف إماراتي طبيعي أقل من ١٦٠ درهم",
];

const CURATED_COLLECTIONS = [
  {
    key: "gifts_150",
    icon: Gift,
    title_en: "Emirati Gifts Under AED 150",
    title_ar: "هدايا إماراتية أقل من 150 درهم",
    desc_en: "Verified Liwa date boxes, honey, dakhoon & contemporary craft keepsakes.",
    desc_ar: "صناديق تمور ليوا، عسل طبيعي، دخون وهدايا تراثية موثقة.",
    query_en: "Find me a traditional Emirati gift under AED 150",
    query_ar: "أبغي هدية إماراتية تراثية أقل من ١٥٠ درهم",
    accent: "text-palm bg-palm/10",
  },
  {
    key: "liwa_oasis",
    icon: Landmark,
    title_en: "From Liwa Oasis & Al Dhafra",
    title_ar: "مختارات من واحة ليوا والظفرة",
    desc_en: "Mezaira'a & Mirfa date gift boxes, Khalas harvests, and Al Dhafra crafts.",
    desc_ar: "صناديق مزيرعة والمرفأ وتمور الخلاص وحرف منطقة الظفرة.",
    query_en: "I want a meaningful gift from Liwa",
    query_ar: "أبغي منتجات من ليوا",
    accent: "text-terracotta bg-terracotta/10",
  },
  {
    key: "unesco_crafts",
    icon: Palette,
    title_en: "UNESCO Heritage — Al Sadu & Al Talli",
    title_ar: "تراث اليونسكو — السدو والتلي",
    desc_en: "Documented craft lines from Al Ghadeer, House of Artisans, Sougha & Irthi.",
    desc_ar: "منتجات موثقة من الغدير وبيت الحرفيين وصوغة ومجلس إرثي.",
    query_en: "Show me Al Sadu and Al Talli Emirati heritage crafts",
    query_ar: "أريد منتجات السدو والتلي الإماراتي التراثي",
    accent: "text-charcoal bg-gold/25",
  },
  {
    key: "majlis_aromas",
    icon: Flame,
    title_en: "Majlis Hospitality & Emirati Dokhoon",
    title_ar: "ضيافة المجلس والدخون الإماراتي",
    desc_en: "Arabic coffee dallahs, date-seed coffee, and royal UAE dokhoon houses.",
    desc_ar: "دلال وفناجين القهوة العربية وقهوة نوى التمر وبيوت الدخون الإماراتية.",
    query_en: "Emirati dokhoon incense and Arabic coffee hospitality",
    query_ar: "دخون وبخور إماراتي وأدوات القهوة العربية للضيافة",
    accent: "text-palm bg-palm/10",
  },
];

const GIFT_OCCASIONS = [
  {
    en: "International Visitor Gift",
    ar: "هدية لزائر دولي",
    q_en: "Recommend traditional Emirati products for an international visitor",
    q_ar: "اقترح هدية إماراتية تراثية مميزة لزائر دولي",
  },
  {
    en: "Under AED 100",
    ar: "أقل من ١٠٠ درهم",
    q_en: "Traditional Emirati gift under AED 100",
    q_ar: "هدية إماراتية تراثية أقل من ١٠٠ درهم",
  },
  {
    en: "Budget AED 200",
    ar: "بميزانية ٢٠٠ درهم",
    q_en: "Traditional Emirati heritage gift with budget 200 AED",
    q_ar: "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم",
  },
  {
    en: "UAE Natural Honey & Dates",
    ar: "عسل وتمور إماراتية",
    q_en: "UAE Sidr honey or Liwa dates gift under AED 160",
    q_ar: "عسل سدر إماراتي أو تمور ليوا أقل من ١٦٠ درهم",
  },
];

export default function DiscoverPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [query, setQuery] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [catalogMode, setCatalogMode] = useState<"verified_only" | "all" | "demo">("verified_only");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);
  const [suggestedLoading, setSuggestedLoading] = useState(true);
  const [showAlgorithm, setShowAlgorithm] = useState(false);
  const [error, setError] = useState("");
  const [inquiryProduct, setInquiryProduct] = useState<Product | null>(null);

  useEffect(() => {
    setSuggestedLoading(true);
    apiFetch<Product[]>(`/products?catalog_mode=${catalogMode}&sort=featured`)
      .then((items) => {
        // Pick a balanced spread across sellers & categories for immediate discovery
        const seenSellers = new Set<number>();
        const diverse: Product[] = [];
        for (const p of items) {
          if (!seenSellers.has(p.artisan_id)) {
            diverse.push(p);
            seenSellers.add(p.artisan_id);
          }
          if (diverse.length >= 6) break;
        }
        if (diverse.length < 6) {
          for (const p of items) {
            if (!diverse.some((d) => d.id === p.id)) diverse.push(p);
            if (diverse.length >= 6) break;
          }
        }
        setSuggestedProducts(diverse);
      })
      .catch(() => setSuggestedProducts([]))
      .finally(() => setSuggestedLoading(false));
  }, [catalogMode]);

  const runSearch = async (customQuery?: string, modeOverride?: "verified_only" | "all" | "demo") => {
    const q = (customQuery !== undefined ? customQuery : query).trim();
    if (!q) return;
    const activeMode = modeOverride ?? catalogMode;
    if (customQuery !== undefined) setQuery(customQuery);
    if (modeOverride !== undefined) setCatalogMode(modeOverride);
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<DiscoveryResponse>("/discovery/recommend", {
        method: "POST",
        body: JSON.stringify({
          query: q,
          locale,
          max_budget_aed: maxBudget && Number(maxBudget) > 0 ? Number(maxBudget) : null,
          catalog_mode: activeMode,
          top_k: 6,
          session_id: getSessionId(),
        }),
      });
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Discovery search failed");
    } finally {
      setLoading(false);
    }
  };

  const samples = isAr ? SAMPLE_QUERIES_AR : SAMPLE_QUERIES_EN;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Search Hero */}
      <section className="overflow-hidden rounded-3xl border border-sand/80 bg-white shadow-soft">
        <div className="h-1.5 w-full bg-gradient-to-r from-palm via-gold to-palm" />
        <div className="p-6 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-ivory px-3.5 py-1 text-xs font-semibold tracking-wide text-palm">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span>{isAr ? "مساعد الاكتشاف الذكي للتراث الإماراتي" : "CURATED EMIRATI CULTURAL CONCIERGE"}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-charcoal-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-palm" />
              {isAr
                ? "الوضع الافتراضي: الكتالوج الإماراتي الموثق"
                : "Default mode: Source-Verified UAE Catalog"}
            </span>
          </div>

          <h1 className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
            {isAr ? "صف الهدية أو الحرفة التي تبحث عنها" : "Find Meaningful Emirati Gifts & Crafts"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-charcoal-muted">
            {isAr
              ? "اكتب طلبك وميزانيتك بالعربية أو الإنجليزية. يلتزم أثر بحد السعر بصرامة، يستبعد المنتجات غير المسعّرة عند وجود ميزانية محددة، ولا يختلق أي منتج."
              : "Describe your occasion, craft interest, or AED budget naturally in Arabic or English. Hard budget rules exclude unpriced listings automatically — zero hallucinated items."}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
            className="mt-6 grid gap-3 md:grid-cols-12"
          >
            <div className="relative md:col-span-8">
              <Search className="pointer-events-none absolute top-3.5 h-4 w-4 text-charcoal-muted ltr:left-4 rtl:right-4" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isAr
                    ? "مثال: أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم..."
                    : "e.g., Find me a traditional Emirati gift under AED 150..."
                }
                className="input-field !py-3 ltr:pl-11 rtl:pr-11"
              />
            </div>
            <div className="md:col-span-2">
              <input
                type="number"
                min={10}
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                placeholder={isAr ? "حد السعر (درهم)" : "Budget Cap (AED)"}
                className="input-field !py-3"
              />
            </div>
            <div className="md:col-span-2">
              <button type="submit" disabled={loading || !query.trim()} className="btn-primary w-full !py-3">
                <Sparkles className="h-4 w-4" />
                <span>{loading ? (isAr ? "جارٍ التنسيق..." : "Curating...") : isAr ? "اكتشف" : "Discover"}</span>
              </button>
            </div>
          </form>

          {/* Catalog Tier Toggle */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "verified_only", en: "Source-Verified UAE (71)", ar: "الكتالوج الإماراتي الموثق (71)" },
                  { key: "all", en: "All Listings (103)", ar: "الكل (الموثق + التجريبي)" },
                  { key: "demo", en: "Demo Workshops (32)", ar: "الورش التجريبية فقط (32)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setCatalogMode(opt.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    catalogMode === opt.key
                      ? "bg-palm text-ivory shadow-sm"
                      : "border border-sand bg-ivory text-charcoal hover:border-palm/50"
                  }`}
                >
                  {isAr ? opt.ar : opt.en}
                </button>
              ))}
            </div>
            {result && (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setQuery("");
                  setMaxBudget("");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-muted hover:text-palm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isAr ? "العودة للمجموعات المقترحة" : "Back to Curated Collections"}</span>
              </button>
            )}
          </div>

          {/* Conversational Prompt Chips */}
          <div className="mt-4 flex flex-wrap gap-2">
            {samples.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => runSearch(s)}
                className="rounded-full border border-sand-dark/60 bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal transition-all hover:border-palm hover:bg-palm/5 hover:text-palm"
              >
                “{s}”
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="mt-6 rounded-2xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          {error}
        </div>
      )}

      {/* Elegant Loading State */}
      {loading && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-white px-5 py-4 shadow-sm">
            <Sparkles className="h-5 w-5 animate-pulse text-gold" />
            <div>
              <p className="text-sm font-semibold text-palm">
                {isAr ? "جارٍ تحليل طلبك وتطبيق ضوابط الميزانية..." : "Curating verified matches & checking budget constraints..."}
              </p>
              <p className="text-xs text-charcoal-muted">
                {isAr ? "تُسترجع النتائج حصرياً من قاعدة البيانات الموثقة." : "Retrieving exclusively from real database records."}
              </p>
            </div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 animate-pulse rounded-2xl border border-sand/60 bg-white/80 p-4">
                <div className="aspect-[4/3] w-full rounded-xl bg-sand-light/70" />
                <div className="mt-4 h-5 w-3/4 rounded bg-sand-light/70" />
                <div className="mt-2 h-4 w-1/2 rounded bg-sand-light/60" />
                <div className="mt-4 h-12 w-full rounded-xl bg-ivory" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Search Results */}
      {!loading && result && (
        <div className="mt-8 space-y-6">
          {result.safety_flagged && result.safety_notice && (
            <div className="flex items-start gap-3 rounded-2xl border border-terracotta bg-terracotta/10 p-4 text-xs text-terracotta-dark">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">
                  {isAr ? "تم تفعيل حماية مقاومة حقن الأوامر" : "Prompt-Injection Guardrail Activated"}
                </p>
                <p className="mt-1">{result.safety_notice}</p>
              </div>
            </div>
          )}

          {/* Compact Filter Summary Bar + Expandable Explain AI */}
          <div className="rounded-2xl border border-sand/80 bg-white px-5 py-3.5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-charcoal">
                  {result.total_candidates_after_constraints}{" "}
                  {isAr ? "منتجاً مطابقاً للقيود الصارمة" : "catalog products passed hard constraints"}
                </span>
                {result.extracted_constraints.max_budget_aed !== null &&
                  result.extracted_constraints.max_budget_aed !== undefined && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-palm/10 px-2.5 py-0.5 font-semibold text-palm">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      ≤ {result.extracted_constraints.max_budget_aed} AED
                    </span>
                  )}
                {result.extracted_constraints.min_budget_aed !== null &&
                  result.extracted_constraints.min_budget_aed !== undefined && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-palm/10 px-2.5 py-0.5 font-semibold text-palm">
                      ≥ {result.extracted_constraints.min_budget_aed} AED
                    </span>
                  )}
                {result.extracted_constraints.inferred_categories.map((cat) => (
                  <span
                    key={cat}
                    className="rounded-full border border-gold/50 bg-ivory px-2.5 py-0.5 font-medium text-charcoal"
                  >
                    {categoryLabel(locale, cat)}
                  </span>
                ))}
              </div>

              <button
                type="button"
                aria-expanded={showAlgorithm}
                onClick={() => setShowAlgorithm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sand-dark/70 bg-ivory px-3 py-1.5 text-xs font-semibold text-palm transition-colors hover:border-palm"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{isAr ? "كيف رتب الذكاء الاصطناعي النتائج؟" : "Explain AI Ranking"}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${showAlgorithm ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            {showAlgorithm && (
              <div className="mt-3.5 grid gap-4 border-t border-sand/70 pt-3.5 text-xs md:grid-cols-3">
                <div>
                  <p className="font-bold text-charcoal">
                    {isAr ? "أوزان الملاءمة الفعلية (الإنتاج)" : "Verified Production Base Weights"}
                  </p>
                  <p className="mt-1 leading-relaxed text-charcoal-muted">
                    {isAr
                      ? `الدلالي ${Math.round(result.scoring_weights.semantic_relevance * 100)}٪ · الحرفة ${Math.round(result.scoring_weights.category_match * 100)}٪ · الميزانية ${Math.round(result.scoring_weights.budget_compatibility * 100)}٪`
                      : `Semantic ${Math.round(result.scoring_weights.semantic_relevance * 100)}% · Craft Tradition ${Math.round(result.scoring_weights.category_match * 100)}% · Budget Fit ${Math.round(result.scoring_weights.budget_compatibility * 100)}%`}
                  </p>
                </div>
                <div>
                  <p className="font-bold text-charcoal">
                    {isAr ? "موازن عدالة الظهور التكيفي" : "Phase 3 Fairness Tie-Breaker"}
                  </p>
                  <p className="mt-1 leading-relaxed text-charcoal-muted">
                    {isAr
                      ? "موازن تكيفي ضمن هامش ملاءمة صارم (tol=0.04, α=0.04) يبرز المتاجر الأقل ظهوراً دون التضحية بالدقة."
                      : "Online exposure-deficit reranking constrained strictly within a 0.04 relevance band (α=0.04) — zero irrelevant promotions."}
                  </p>
                </div>
                <div>
                  <p className="font-bold text-charcoal">
                    {isAr ? "اللغة وزمن الاستجابة" : "Language & Runtime Latency"}
                  </p>
                  <p className="mt-1 text-charcoal-muted">
                    {result.detected_language.toUpperCase()} ·{" "}
                    <strong className="text-palm">{result.latency_ms} ms</strong> ·{" "}
                    {isAr ? "بدون اختلاق منتجات (٠٪)" : "0% product hallucination"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {result.clarification_needed && (
            <div className="flex items-start gap-3 rounded-2xl border border-gold/60 bg-white p-4 text-sm text-charcoal shadow-card">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-palm" />
              <p>{isAr ? result.clarification_question_ar : result.clarification_question_en}</p>
            </div>
          )}

          {result.recommendations.length === 0 ? (
            <div className="rounded-3xl border border-sand bg-white p-8 text-center shadow-card sm:p-10">
              <AlertTriangle className="mx-auto h-10 w-10 text-terracotta" />
              <h2 className="mt-3 font-serif text-xl font-bold text-charcoal">
                {isAr ? "لا توجد منتجات مطابقة ضمن القيود الحالية" : "No Exact Matches Within These Constraints"}
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-charcoal-muted">
                {isAr
                  ? "لا يختلق أثر منتجات وهمية ولا يعرض منتجات غير مسعّرة عند تحديد ميزانية صارمة. جرّب أحد الخيارات المقترحة أدناه:"
                  : "ATHAR AI never invents listings or leaks unpriced items under strict budgets. Try one of these verified discovery starting points:"}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {catalogMode === "verified_only" && (
                  <button
                    type="button"
                    onClick={() => runSearch(query, "all")}
                    className="btn-primary !px-4 !py-2 !text-xs"
                  >
                    {isAr ? "أعد البحث في جميع القوائم (الموثقة + التجريبية)" : "Retry Across All Listings (Verified + Demo)"}
                  </button>
                )}
                {GIFT_OCCASIONS.slice(0, 3).map((g) => (
                  <button
                    key={g.en}
                    type="button"
                    onClick={() => runSearch(isAr ? g.q_ar : g.q_en)}
                    className="rounded-full border border-sand-dark bg-ivory px-3.5 py-2 text-xs font-semibold text-palm hover:border-palm"
                  >
                    {isAr ? g.ar : g.en}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {result.recommendations.map((rec) => (
                <ProductCard
                  key={rec.product.id}
                  product={rec.product}
                  locale={locale}
                  explanation={isAr ? rec.explanation_ar : rec.explanation_en}
                  matchScore={rec.scores.final_score}
                  scores={rec.scores}
                  matchedSignals={rec.matched_signals}
                  onInquiryClick={(p) => setInquiryProduct(p)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Rich Pre-Search Discovery Canvas (Never Empty!) */}
      {!loading && !result && (
        <div className="mt-10 space-y-12">
          {/* Curated Heritage Collections */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                  {isAr ? "مجموعات مختارة للبدء السريع" : "CURATED HERITAGE COLLECTIONS"}
                </span>
                <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
                  {isAr ? "اختر مجموعة لاكتشافها فوراً" : "Start With a Curated Emirati Collection"}
                </h2>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CURATED_COLLECTIONS.map((col) => {
                const Icon = col.icon;
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => runSearch(isAr ? col.query_ar : col.query_en)}
                    className="heritage-card group flex min-w-0 flex-col p-5 text-start transition-all hover:border-palm"
                  >
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${col.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3.5 font-serif text-base font-bold text-charcoal group-hover:text-palm">
                      {isAr ? col.title_ar : col.title_en}
                    </h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-charcoal-muted">
                      {isAr ? col.desc_ar : col.desc_en}
                    </p>
                    <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-palm">
                      <span>{isAr ? "استكشف الآن" : "Explore collection"}</span>
                      <ArrowIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Personalized Gift Finder Bar */}
          <section className="rounded-3xl border border-gold/50 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-palm">
                  <Gift className="h-3.5 w-3.5 text-gold" />
                  <span>{isAr ? "اكتشاف الهدايا المخصص" : "PERSONALIZED GIFT DISCOVERY"}</span>
                </span>
                <p className="mt-1 text-sm text-charcoal-muted">
                  {isAr
                    ? "اختر المناسبة أو الفئة السعرية للحصول على توصيات فورية موثّقة:"
                    : "Choose an occasion or budget tier for instant verified UAE gift recommendations:"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {GIFT_OCCASIONS.map((g) => (
                  <button
                    key={g.en}
                    type="button"
                    onClick={() => runSearch(isAr ? g.q_ar : g.q_en)}
                    className="rounded-xl border border-palm/25 bg-ivory px-3.5 py-2 text-xs font-semibold text-palm transition-colors hover:bg-palm hover:text-ivory"
                  >
                    {isAr ? g.ar : g.en}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Suggested Verified Products Grid */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-palm">
                  {catalogMode === "demo"
                    ? isAr
                      ? "مختارات الوضع التجريبي"
                      : "DEMO WORKSHOP HIGHLIGHTS"
                    : isAr
                      ? "مختارات من الكتالوج الإماراتي الموثق"
                      : "SUGGESTED FROM THE VERIFIED UAE CATALOG"}
                </span>
                <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
                  {isAr ? "اكتشف منتجات موثّقة من مختلف الإمارات" : "Highlights Across Verified UAE Sellers"}
                </h2>
              </div>
              <Link href={`/${locale}/marketplace`} className="btn-secondary !text-xs">
                <span>{isAr ? "تصفح السوق بالكامل" : "Browse Full Marketplace"}</span>
                <ArrowIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {suggestedLoading ? (
              <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-80 animate-pulse rounded-2xl bg-sand-light/70" />
                ))}
              </div>
            ) : (
              <div className="mt-5 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {suggestedProducts.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    locale={locale}
                    onInquiryClick={(p) => setInquiryProduct(p)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {inquiryProduct && inquiryProduct.artisan && (
        <InquiryModal
          locale={locale}
          artisanId={inquiryProduct.artisan.id}
          artisanName={localizedField(
            locale,
            inquiryProduct.artisan.business_name_en,
            inquiryProduct.artisan.business_name_ar
          )}
          product={inquiryProduct}
          onClose={() => setInquiryProduct(null)}
        />
      )}
    </div>
  );
}
