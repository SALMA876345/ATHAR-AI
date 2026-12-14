"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { apiFetch, DiscoveryResponse, getSessionId, Product } from "@/lib/api";
import { Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

const SAMPLE_QUERIES_EN = [
  "Find me a traditional Emirati gift under AED 150",
  "Show me handmade Al Sadu products",
  "I want a meaningful gift from Liwa",
  "Find palm-frond baskets under AED 100",
  "Recommend traditional Emirati products for an international visitor",
];

const SAMPLE_QUERIES_AR = [
  "أبغي هدية إماراتية تراثية بميزانية ٢٠٠ درهم",
  "أبغي منتجات من ليوا",
  "دخون وبخور إماراتي أقل من 100 درهم",
  "عسل سدر أو غاف إماراتي طبيعي أقل من 150 درهم",
];

export default function DiscoverPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";

  const [query, setQuery] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [catalogMode, setCatalogMode] = useState<"all" | "verified_only" | "demo">("all");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [showAlgorithm, setShowAlgorithm] = useState(false);
  const [error, setError] = useState("");
  const [inquiryProduct, setInquiryProduct] = useState<Product | null>(null);

  const runSearch = async (customQuery?: string) => {
    const q = (customQuery !== undefined ? customQuery : query).trim();
    if (!q) return;
    if (customQuery !== undefined) setQuery(customQuery);
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch<DiscoveryResponse>("/discovery/recommend", {
        method: "POST",
        body: JSON.stringify({
          query: q,
          locale,
          max_budget_aed: maxBudget && Number(maxBudget) > 0 ? Number(maxBudget) : null,
          catalog_mode: catalogMode,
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
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-ivory px-3.5 py-1 text-xs font-semibold tracking-wide text-palm">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span>{isAr ? "مساعد الاكتشاف الذكي لتراث ليوا" : "CURATED EMIRATI CRAFT CONCIERGE"}</span>
          </div>
          <h1 className="mt-3.5 font-serif text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
            {isAr ? "صف ما تبحث عنه بالعربية أو الإنجليزية" : "Describe What You’re Looking For"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-charcoal-muted">
            {isAr
              ? "يقرأ النظام ميزانيتك وذوقك الثقافي، يطبق حدود السعر بصرامة قبل الترتيب، ويعرض قطعاً حقيقية من ورش ليوا فقط."
              : "Share your occasion, craft style, or AED budget in natural Arabic or English. Every match comes strictly from verified Liwa artisan listings."}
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
                    ? "مثال: أريد هدية إماراتية يدوية أصيلة أقل من 150 درهم..."
                    : "e.g., I want an authentic handmade gift under AED 150 that represents Emirati culture"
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
                <span>{loading ? (isAr ? "جارٍ البحث..." : "Curating...") : isAr ? "اكتشف" : "Discover"}</span>
              </button>
            </div>
          </form>

          {/* Catalog Tier Toggle */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {(
              [
                { key: "all", en: "All Catalog (Verified + Demo)", ar: "الكل (الموثق + التجريبي)" },
                { key: "verified_only", en: "Source-Verified UAE Only", ar: "المنتجات الإماراتية الموثقة فقط" },
                { key: "demo", en: "Demo Workshops Only", ar: "الوضع التجريبي فقط" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCatalogMode(opt.key)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                  catalogMode === opt.key
                    ? "bg-palm text-ivory"
                    : "border border-sand bg-ivory text-charcoal hover:border-palm/50"
                }`}
              >
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>

          {/* Clean Suggestion Chips */}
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

      {/* Results Section */}
      {result && (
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

          {/* Compact Filter Summary Bar + Expandable Explain AI Details */}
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
                    {cat.replace(/_/g, " ")}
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
                      ? "موازن تكيفي ضمن هامش ملاءمة صارم (tol=0.04, α=0.04) يبرز الورش الأقل ظهوراً دون التضحية بالدقة."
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
            <div className="rounded-2xl border border-sand bg-white p-10 text-center shadow-card">
              <AlertTriangle className="mx-auto h-10 w-10 text-terracotta" />
              <h2 className="mt-3 font-serif text-xl font-bold text-charcoal">
                {isAr ? "لا توجد منتجات مطابقة دون اختلاق" : "No Matching Products (Zero Hallucination)"}
              </h2>
              <p className="mt-2 text-sm text-charcoal-muted">
                {isAr
                  ? "لا نقترح منتجات وهمية أو تتجاوز ميزانيتك. جرّب تعديل الميزانية أو البحث عن حرفة من ليوا."
                  : "ATHAR AI never invents listings or violates your price limit. Try widening your budget or asking for Liwa handicrafts."}
              </p>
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
