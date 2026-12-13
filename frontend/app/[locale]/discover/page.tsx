"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Search, ShieldAlert, Sparkles } from "lucide-react";
import { apiFetch, DiscoveryResponse, getSessionId, Product } from "@/lib/api";
import { Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

const SAMPLE_QUERIES_EN = [
  "I want an authentic handmade gift under AED 150 that represents Emirati culture",
  "Handwoven Sadu cushion or table runner under 200 AED",
  "Traditional palm-frond basket for serving Liwa dates under 130 AED",
  "Affordable Emirati cultural souvenir under 70 AED",
];

const SAMPLE_QUERIES_AR = [
  "أريد هدية إماراتية يدوية أصيلة أقل من 150 درهم",
  "أبحث عن سلة خوص تراثية أقل من 130 درهم",
  "مبخرة فخارية للبخور بحد أقصى 120 درهم",
  "مفرش طاولة سدو أو وسادة مجلس منسوجة يدوياً",
];

export default function DiscoverPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";

  const [query, setQuery] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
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
      {/* Header */}
      <div className="rounded-3xl border border-sand bg-white p-6 shadow-soft sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-palm/10 px-3 py-1 text-xs font-semibold text-palm">
          <Sparkles className="h-3.5 w-3.5 text-gold" />
          <span>{isAr ? "مساعد الاكتشاف الهجين القابل للتفسير" : "EXPLAINABLE HYBRID AI DISCOVERY"}</span>
        </div>
        <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
          {isAr ? "صف ما تبحث عنه بالعربية أو الإنجليزية" : "Describe What You’re Looking For"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-charcoal-muted">
          {isAr
            ? "يستخرج النظام قيود الميزانية والفئة تلقائياً، يطبقها بصرامة قبل الترتيب، ويعرض منتجات حقيقية فقط من قاعدة البيانات مع شرح شفاف لكل نتيجة."
            : "Extracts budget and craft preferences automatically, enforces hard price constraints before ranking, and returns only real catalog products with transparent score breakdowns."}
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
              placeholder={isAr ? "ميزانية إضافية (درهم)" : "Budget Cap (AED)"}
              className="input-field !py-3"
            />
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={loading || !query.trim()} className="btn-primary w-full !py-3">
              <Sparkles className="h-4 w-4" />
              <span>{loading ? (isAr ? "جارٍ البحث..." : "Ranking...") : isAr ? "اكتشف" : "Discover"}</span>
            </button>
          </div>
        </form>

        {/* Example Prompts */}
        <div className="mt-4 flex flex-wrap gap-2">
          {samples.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => runSearch(s)}
              className="rounded-full border border-sand-dark/60 bg-ivory px-3.5 py-1.5 text-xs text-charcoal transition-colors hover:border-palm hover:bg-palm/5"
            >
              “{s}”
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          {error}
        </div>
      )}

      {/* Results Section */}
      {result && (
        <div className="mt-8 space-y-6">
          {/* Safety & Transparency Bar */}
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

          <div className="grid gap-4 rounded-2xl border border-sand bg-white p-4 text-xs md:grid-cols-3">
            <div>
              <p className="font-bold text-charcoal">
                {isAr ? "القيود المستخرجة (مطبّقة بصرامة)" : "Extracted Hard Constraints"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-md bg-ivory px-2 py-1 font-medium text-charcoal">
                  {isAr ? "اللغة:" : "Lang:"} {result.detected_language.toUpperCase()}
                </span>
                {result.extracted_constraints.max_budget_aed !== null &&
                  result.extracted_constraints.max_budget_aed !== undefined && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-palm/10 px-2 py-1 font-semibold text-palm">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      ≤ {result.extracted_constraints.max_budget_aed} AED
                    </span>
                  )}
                {result.extracted_constraints.inferred_categories.map((cat) => (
                  <span key={cat} className="rounded-md bg-gold/20 px-2 py-1 font-medium text-charcoal">
                    {cat.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="font-bold text-charcoal">
                {isAr ? "أوزان الترتيب الهجين الشفافة" : "Transparent Hybrid Weights"}
              </p>
              <p className="mt-2 leading-relaxed text-charcoal-muted">
                {isAr
                  ? `الدلالي ${Math.round(result.scoring_weights.semantic_relevance * 100)}٪ · الفئة ${Math.round(result.scoring_weights.category_match * 100)}٪ · الميزانية ${Math.round(result.scoring_weights.budget_compatibility * 100)}٪ · عدالة الظهور ${Math.round(result.scoring_weights.exposure_balance * 100)}٪`
                  : `Semantic ${Math.round(result.scoring_weights.semantic_relevance * 100)}% · Category ${Math.round(result.scoring_weights.category_match * 100)}% · Budget ${Math.round(result.scoring_weights.budget_compatibility * 100)}% · Exposure Equity ${Math.round(result.scoring_weights.exposure_balance * 100)}%`}
              </p>
            </div>

            <div>
              <p className="font-bold text-charcoal">
                {isAr ? "المرشحون وزمن الاستجابة" : "Candidates & Latency"}
              </p>
              <p className="mt-2 text-charcoal-muted">
                {result.total_candidates_after_constraints}{" "}
                {isAr ? "منتجاً مطابقاً للقيود الصارمة" : "catalog products passed hard constraints"} ·{" "}
                <strong className="text-palm">{result.latency_ms} ms</strong>
              </p>
            </div>
          </div>

          {result.clarification_needed && (
            <div className="flex items-start gap-3 rounded-2xl border border-gold bg-gold/15 p-4 text-sm text-charcoal">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-palm" />
              <p>{isAr ? result.clarification_question_ar : result.clarification_question_en}</p>
            </div>
          )}

          {result.recommendations.length === 0 ? (
            <div className="rounded-2xl border border-sand bg-white p-10 text-center">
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
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {result.recommendations.map((rec) => (
                <div key={rec.product.id} className="flex flex-col">
                  <ProductCard
                    product={rec.product}
                    locale={locale}
                    explanation={isAr ? rec.explanation_ar : rec.explanation_en}
                    matchScore={rec.scores.final_score}
                    onInquiryClick={(p) => setInquiryProduct(p)}
                  />
                  {/* Transparent normalized score pill bar */}
                  <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl border border-sand/60 bg-white px-2.5 py-2 text-center text-[10px] text-charcoal-muted">
                    <div>
                      <span className="block font-bold text-palm">{Math.round(rec.scores.semantic_relevance * 100)}%</span>
                      <span>{isAr ? "دلالي" : "Sem"}</span>
                    </div>
                    <div>
                      <span className="block font-bold text-palm">{Math.round(rec.scores.category_match * 100)}%</span>
                      <span>{isAr ? "فئة" : "Cat"}</span>
                    </div>
                    <div>
                      <span className="block font-bold text-palm">{Math.round(rec.scores.budget_compatibility * 100)}%</span>
                      <span>{isAr ? "ميزانية" : "Bud"}</span>
                    </div>
                    <div>
                      <span className="block font-bold text-terracotta">{Math.round(rec.scores.exposure_balance * 100)}%</span>
                      <span>{isAr ? "توازن" : "Eq"}</span>
                    </div>
                  </div>
                </div>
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
