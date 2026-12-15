"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink, Heart, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, Product } from "@/lib/api";
import { categoryLabel, getDictionary, Locale, localizedField } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { isOfficialPhotoPlaceholder, ProductVisual } from "@/components/marketplace/ProductVisual";

export interface ProductCardScores {
  semantic_relevance: number;
  category_match: number;
  budget_compatibility: number;
  exposure_balance: number;
  final_score: number;
}

interface ProductCardProps {
  product: Product;
  locale: Locale;
  explanation?: string;
  matchScore?: number;
  scores?: ProductCardScores;
  matchedSignals?: string[];
  initiallySaved?: boolean;
  onInquiryClick?: (product: Product) => void;
}

const SIGNAL_LABELS: Record<string, { en: string; ar: string }> = {
  category_match: { en: "Craft Tradition", ar: "توافق الحرفة" },
  semantic_relevance: { en: "Search Relevance", ar: "صلة البحث" },
  within_budget: { en: "Within Budget", ar: "ضمن الميزانية" },
  fair_exposure_boost: { en: "Fair Exposure", ar: "عدالة الظهور" },
  heritage_catalog: { en: "UAE Catalog", ar: "السجل الإماراتي" },
  source_verified_public: { en: "Source-Verified", ar: "موثق المصدر" },
};

export function ProductCard({
  product,
  locale,
  explanation,
  matchScore,
  scores,
  matchedSignals,
  initiallySaved = false,
  onInquiryClick,
}: ProductCardProps) {
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const { user, setOpenAuthModal } = useAuth();
  const [saved, setSaved] = useState(initiallySaved);
  const [saving, setSaving] = useState(false);
  const [explainOpen, setExplainOpen] = useState(false);

  const title = localizedField(locale, product.title_en, product.title_ar);
  const description = localizedField(locale, product.description_en, product.description_ar);
  const artisanName = product.artisan
    ? localizedField(locale, product.artisan.business_name_en, product.artisan.business_name_ar)
    : "";

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/favorites", {
        method: "POST",
        body: JSON.stringify({ target_type: "product", product_id: product.id }),
      });
      setSaved(true);
    } catch {
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const isSourceVerified = product.listing_type === "source_verified_public";
  const isParticipating = product.listing_type === "participating_artisan";
  const canInquireDirectly = !isSourceVerified || Boolean(product.artisan?.is_participating_seller);

  const formattedPrice =
    product.price_aed !== null && product.price_aed !== undefined
      ? `${Number.isInteger(product.price_aed) ? product.price_aed.toFixed(0) : product.price_aed.toFixed(2)} ${dict.common.aed}`
      : dict.common.priceOnRequest;

  const availabilityBadge =
    product.availability_status === "available"
      ? { label: dict.common.available, dot: "bg-palm", text: "text-palm" }
      : product.availability_status === "made_to_order"
        ? { label: dict.common.madeToOrder, dot: "bg-gold", text: "text-charcoal" }
        : product.availability_status === "check_with_seller"
          ? { label: dict.common.checkWithSeller, dot: "bg-gold", text: "text-charcoal-muted" }
          : { label: dict.common.outOfStock, dot: "bg-terracotta", text: "text-terracotta-dark" };

  return (
    <article className="heritage-card group flex h-full flex-col overflow-hidden">
      {/* Uniform 4:3 Editorial Craft Photography Frame */}
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-ivory">
        <Link href={`/${locale}/products/${product.id}`} className="block h-full w-full">
          <ProductVisual
            imageUrl={product.image_url}
            title={title}
            category={product.category}
            sellerName={artisanName}
            locale={locale}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>
        {!isOfficialPhotoPlaceholder(product.image_url) && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-charcoal/20 to-transparent" />
        )}
        <div className="absolute top-3 flex max-w-[78%] flex-wrap items-center gap-1.5 ltr:left-3 rtl:right-3">
          <span className="truncate rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-palm shadow-sm backdrop-blur-sm">
            {categoryLabel(locale, product.category)}
          </span>
          {isSourceVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-palm/90 px-2 py-0.5 text-[10px] font-semibold text-ivory backdrop-blur-sm">
              <ShieldCheck className="h-3 w-3 text-gold" />
              {dict.common.sourceVerifiedLabel}
            </span>
          ) : isParticipating ? (
            <span className="rounded-full bg-gold/95 px-2 py-0.5 text-[10px] font-semibold text-charcoal backdrop-blur-sm">
              {dict.common.participatingLabel}
            </span>
          ) : (
            <span className="rounded-full bg-charcoal/75 px-2 py-0.5 text-[10px] font-medium text-ivory backdrop-blur-sm">
              {dict.common.demoLabel}
            </span>
          )}
        </div>
        {product.image_is_representative && !isOfficialPhotoPlaceholder(product.image_url) && (
          <span className="pointer-events-none absolute bottom-2 rounded-md bg-charcoal/65 px-2 py-0.5 text-[10px] font-medium text-ivory/95 backdrop-blur-sm ltr:left-2.5 rtl:right-2.5">
            {dict.common.representativePhoto}
          </span>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          aria-label={dict.common.save}
          className={`absolute top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-all ltr:right-3 rtl:left-3 ${
            saved
              ? "bg-terracotta text-ivory"
              : "bg-white/95 text-charcoal hover:bg-white hover:text-terracotta"
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
        </button>
      </div>

      {/* Consistent Structured Content Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/${locale}/products/${product.id}`}
            className="line-clamp-2 min-h-[2.85rem] font-serif text-lg font-bold leading-snug text-charcoal transition-colors hover:text-palm"
          >
            {title}
          </Link>
          <span
            className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-bold ${
              product.price_aed !== null
                ? "border-palm/15 bg-palm/5 text-palm"
                : "border-gold/40 bg-ivory text-charcoal-muted"
            }`}
          >
            {formattedPrice}
          </span>
        </div>

        <div className="mt-1.5 min-h-[1.25rem]">
          {product.artisan && (
            <Link
              href={`/${locale}/artisans/${product.artisan.slug}`}
              className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-charcoal-muted transition-colors hover:text-palm"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
              <span className="truncate">
                {artisanName} · {product.artisan.village}
              </span>
            </Link>
          )}
        </div>

        <p className="mt-2.5 line-clamp-2 min-h-[2.35rem] text-xs leading-relaxed text-charcoal-muted">
          {description}
        </p>

        {/* Natural Personalized Recommendation + Expandable Explain AI */}
        {explanation && (
          <div className="mt-3.5 rounded-xl border border-gold/40 bg-ivory/90 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-palm">
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                <span>{isAr ? "لماذا هذا المقترح؟" : "Why recommended"}</span>
              </span>
              {scores && (
                <button
                  type="button"
                  aria-expanded={explainOpen}
                  onClick={() => setExplainOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sand-dark/60 bg-white px-2 py-0.5 text-[11px] font-semibold text-palm transition-colors hover:border-palm"
                >
                  <span>{isAr ? "تفاصيل AI" : "Explain AI"}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-200 ${explainOpen ? "rotate-180" : ""}`}
                  />
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-charcoal">{explanation}</p>

            {/* Expandable Production Scoring Breakdown (Hidden by Default for Clean Commercial UI) */}
            {scores && explainOpen && (
              <div className="mt-3 border-t border-sand/70 pt-2.5 text-[11px]">
                <div className="mb-2 flex items-center justify-between text-charcoal-muted">
                  <span>{isAr ? "درجة المطابقة النهائية" : "Production Match Score"}</span>
                  <span className="font-bold text-palm">
                    {Math.round((matchScore ?? scores.final_score) * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    {
                      label: isAr ? "صلة البحث (٥٦٪)" : "Semantic Fit (56%)",
                      val: Math.round(scores.semantic_relevance * 100),
                    },
                    {
                      label: isAr ? "توافق الحرفة (٢٨٪)" : "Craft Tradition (28%)",
                      val: Math.round(scores.category_match * 100),
                    },
                    {
                      label: isAr ? "تناسب الميزانية (١٧٪)" : "Budget Fit (17%)",
                      val: Math.round(scores.budget_compatibility * 100),
                    },
                    {
                      label: isAr ? "توازن الظهور (تكيفي)" : "Fairness Deficit",
                      val: Math.round(scores.exposure_balance * 100),
                    },
                  ].map((m) => (
                    <div key={m.label} className="rounded-lg bg-white px-2 py-1.5 ring-1 ring-sand/60">
                      <div className="flex items-center justify-between gap-1 text-[10px] text-charcoal-muted">
                        <span className="truncate">{m.label}</span>
                        <span className="font-bold text-charcoal">{m.val}%</span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-sand-light">
                        <div
                          className="h-full rounded-full bg-palm"
                          style={{ width: `${Math.min(100, Math.max(4, m.val))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {matchedSignals && matchedSignals.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {matchedSignals.map((sig) => (
                      <span
                        key={sig}
                        className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-palm ring-1 ring-palm/15"
                      >
                        {SIGNAL_LABELS[sig] ? (isAr ? SIGNAL_LABELS[sig].ar : SIGNAL_LABELS[sig].en) : sig}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Pinned Bottom Action Bar (Uniform Alignment Across Every Card) */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-sand/60 pt-4">
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${availabilityBadge.text}`}>
            <span className={`h-2 w-2 rounded-full ${availabilityBadge.dot}`} />
            <span>{availabilityBadge.label}</span>
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/${locale}/products/${product.id}`}
              className="btn-secondary !min-h-[34px] !px-3 !py-1.5 !text-xs"
            >
              {dict.common.viewDetails}
            </Link>
            {!canInquireDirectly && product.source_url ? (
              <a
                href={product.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !min-h-[34px] !px-3 !py-1.5 !text-xs"
              >
                <span>{dict.common.viewOriginalSeller}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              onInquiryClick && (
                <button
                  type="button"
                  onClick={() => onInquiryClick(product)}
                  className="btn-primary !min-h-[34px] !px-3 !py-1.5 !text-xs"
                >
                  {dict.common.inquire}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
