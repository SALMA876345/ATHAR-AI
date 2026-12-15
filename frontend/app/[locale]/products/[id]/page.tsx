"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Heart,
  Info,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
} from "lucide-react";
import { apiFetch, CulturalStory, getSessionId, Product } from "@/lib/api";
import { categoryLabel, getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { InquiryModal } from "@/components/marketplace/InquiryModal";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { isOfficialPhotoPlaceholder, ProductVisual } from "@/components/marketplace/ProductVisual";

export default function ProductDetailPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const { user, setOpenAuthModal } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [culturalStory, setCulturalStory] = useState<CulturalStory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [showInquiry, setShowInquiry] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiFetch<Product>(`/products/${params.id}?locale=${locale}&session_id=${getSessionId()}`)
      .then((data) => {
        setProduct(data);
        apiFetch<Product[]>(`/products/${params.id}/related?limit=3`).then(setRelated).catch(() => setRelated([]));
        apiFetch<CulturalStory[]>(`/cultural-stories?craft_key=${encodeURIComponent(data.category)}`)
          .then((stories) => setCulturalStory(stories[0] || null))
          .catch(() => setCulturalStory(null));
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Product not found"))
      .finally(() => setLoading(false));
  }, [params.id, locale]);

  const handleSave = async () => {
    if (!product) return;
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    try {
      await apiFetch("/favorites", {
        method: "POST",
        body: JSON.stringify({ target_type: "product", product_id: product.id }),
      });
      setSaved(true);
    } catch {
      setSaved(true);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-3xl bg-sand-light/80" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-serif text-2xl font-bold text-charcoal">{error || "Product not found"}</p>
        <Link href={`/${locale}/marketplace`} className="btn-primary mt-4">
          {dict.common.back}
        </Link>
      </div>
    );
  }

  const title = localizedField(locale, product.title_en, product.title_ar);
  const description = localizedField(locale, product.description_en, product.description_ar);
  const story = localizedField(locale, product.cultural_story_en, product.cultural_story_ar);
  const materials = localizedField(locale, product.materials_en, product.materials_ar);
  const artisanName = product.artisan
    ? localizedField(locale, product.artisan.business_name_en, product.artisan.business_name_ar)
    : "";
  const isSourceVerified = product.listing_type === "source_verified_public";
  const isParticipating = product.listing_type === "participating_artisan";
  const canInquireDirectly = !isSourceVerified || Boolean(product.artisan?.is_participating_seller);

  const priceDisplay =
    product.price_aed !== null && product.price_aed !== undefined
      ? `${Number.isInteger(product.price_aed) ? product.price_aed.toFixed(0) : product.price_aed.toFixed(2)} ${dict.common.aed}`
      : dict.common.priceOnRequest;

  const availabilityLabel =
    product.availability_status === "available"
      ? dict.common.available
      : product.availability_status === "made_to_order"
        ? dict.common.madeToOrder
        : product.availability_status === "check_with_seller"
          ? dict.common.checkWithSeller
          : dict.common.outOfStock;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/${locale}/marketplace`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-muted hover:text-palm"
      >
        <BackArrow className="h-4 w-4" />
        <span>{isAr ? "العودة إلى السوق" : "Back to Marketplace"}</span>
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-sand bg-white p-2 shadow-soft">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl">
              <ProductVisual
                imageUrl={product.image_url}
                title={title}
                category={product.category}
                sellerName={artisanName}
                locale={locale}
                variant="detail"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          {product.image_is_representative && !isOfficialPhotoPlaceholder(product.image_url) && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-sand/80 bg-white px-3.5 py-2.5 text-[11px] text-charcoal-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-palm" />
              <span>
                {isAr
                  ? "صورة تمثيلية مرخّصة ومفتوحة المصدر للحرفة. لمشاهدة الصورة التجارية الأصلية للبائع، افتح رابط المتجر الأصلي."
                  : "Representative open-licensed craft photograph (copyrighted third-party commercial photos are not mirrored). View the seller's original product photo via the seller link."}
              </span>
            </div>
          )}
          {product.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {product.tags.map((t) => (
                <span key={t} className="rounded-full border border-sand bg-white px-3 py-1 text-xs text-charcoal-muted">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-palm/10 px-3 py-1 text-xs font-semibold text-palm">
              {categoryLabel(locale, product.category)}
            </span>
            {isSourceVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-palm px-2.5 py-1 text-[11px] font-semibold text-ivory">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                {isAr ? "منتج عام موثّق المصدر" : "Source-Verified Public Listing"}
              </span>
            ) : isParticipating ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/25 px-2.5 py-1 text-[11px] font-semibold text-charcoal">
                <CheckCircle2 className="h-3.5 w-3.5 text-palm" />
                {isAr ? "حرفي مشارك في أثر" : "Participating Artisan Listing"}
              </span>
            ) : (
              <span className="rounded-full bg-charcoal/85 px-2.5 py-1 text-[11px] font-medium text-ivory">
                {dict.common.demoLabel}
              </span>
            )}
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal sm:text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {locale === "ar" ? product.title_en : product.title_ar}
          </p>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="font-serif text-3xl font-bold text-palm">{priceDisplay}</span>
            <span className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-xs font-medium text-charcoal-muted">
              {availabilityLabel}
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-charcoal">{description}</p>

          {story && (
            <div className="mt-5 rounded-2xl border border-gold/50 bg-white p-4">
              <h2 className="font-serif text-sm font-bold text-palm">
                {isAr ? "ملاحظات المصدر والمنتج" : "Listing & Provenance Notes"}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">{story}</p>
              {product.verified_at && (
                <p className="mt-2 text-[11px] font-medium text-palm">
                  {isAr ? `تاريخ التوثيق: ${product.verified_at}` : `Verified on: ${product.verified_at}`}
                  {product.external_product_code ? ` · Ref: ${product.external_product_code}` : ""}
                </p>
              )}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            {materials && (
              <div className="rounded-xl border border-sand/70 bg-white p-3">
                <span className="font-semibold text-charcoal">{isAr ? "المواد المؤكدة" : "Confirmed Materials"}</span>
                <p className="mt-1 text-charcoal-muted">{materials}</p>
              </div>
            )}
            {product.dimensions_note && (
              <div className="rounded-xl border border-sand/70 bg-white p-3">
                <span className="inline-flex items-center gap-1 font-semibold text-charcoal">
                  <Package className="h-3.5 w-3.5 text-terracotta" />
                  {isAr ? "الأبعاد / الوزن الموثق" : "Verified Dimensions / Weight"}
                </span>
                <p className="mt-1 text-charcoal-muted">{product.dimensions_note}</p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {!canInquireDirectly && product.source_url ? (
              <a
                href={product.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary flex-1 !py-3"
              >
                <span>{isAr ? "عرض المنتج لدى البائع الأصلي" : "View Original Seller"}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <button onClick={() => setShowInquiry(true)} className="btn-primary flex-1 !py-3">
                <MessageSquare className="h-4 w-4" />
                <span>{isAr ? "إرسال استفسار شراء للحرفي" : "Send Purchase Inquiry"}</span>
              </button>
            )}
            <button onClick={handleSave} className="btn-secondary !py-3">
              <Heart className={`h-4 w-4 ${saved ? "fill-terracotta text-terracotta" : ""}`} />
              <span>{saved ? dict.common.saved : dict.common.save}</span>
            </button>
          </div>

          {product.artisan && (
            <Link
              href={`/${locale}/artisans/${product.artisan.slug}`}
              className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-sand bg-white p-4 hover:border-palm"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta">
                  {isSourceVerified
                    ? isAr
                      ? "جهة إماراتية موثقة (ليست شريكاً في أثر)"
                      : "DOCUMENTED UAE SELLER (NOT AN ATHAR PARTNER)"
                    : isAr
                      ? "متجر الحرفي"
                      : "ARTISAN STOREFRONT"}
                </p>
                <p className="font-serif text-lg font-bold text-charcoal">{artisanName}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-charcoal-muted">
                  <MapPin className="h-3.5 w-3.5 text-palm" />
                  {localizedField(locale, product.artisan.location_en, product.artisan.location_ar)}
                </p>
              </div>
              <span className="btn-secondary shrink-0 !px-3.5 !py-2 !text-xs">{dict.common.visitStorefront}</span>
            </Link>
          )}

          <p className="mt-4 flex items-center gap-1.5 text-[11px] text-charcoal-muted">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-palm" />
            {!canInquireDirectly
              ? isAr
                ? "هذا المنتج مُفهرس من مصدر عام متاح؛ يتم الشراء أو التواصل مباشرة عبر موقع البائع الأصلي."
                : "This product is indexed from a public source. Direct purchases and inquiries occur on the seller's own official website."
              : isAr
                ? "يتم إرسال الاستفسار مباشرة إلى الحرفي دون معاملات دفع إلكترونية في النسخة الحالية."
                : "Inquiries connect directly to the artisan's ATHAR dashboard; no online payments are charged in this MVP."}
          </p>
        </div>
      </div>

      {/* General Cultural Heritage Story Card (Strictly Separated from Individual Product Claims) */}
      {culturalStory && (
        <section className="mt-12 rounded-3xl border border-gold/50 bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-palm">
              <BookOpen className="h-4 w-4 text-gold" />
              <span>{isAr ? "السياق الثقافي العام للحرفة الإماراتية" : "GENERAL EMIRATI CULTURAL HERITAGE CONTEXT"}</span>
            </div>
            {culturalStory.source_url && (
              <a
                href={culturalStory.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-palm hover:underline"
              >
                <span>{culturalStory.source_name}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <h2 className="mt-2 font-serif text-2xl font-bold text-charcoal">
            {localizedField(locale, culturalStory.title_en, culturalStory.title_ar)}
          </h2>
          <p className="mt-1 text-xs font-medium text-terracotta">
            {localizedField(locale, culturalStory.subtitle_en, culturalStory.subtitle_ar)}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-charcoal">
            {localizedField(locale, culturalStory.story_en, culturalStory.story_ar)}
          </p>
          <p className="mt-3 rounded-xl bg-ivory px-3.5 py-2 text-[11px] text-charcoal-muted">
            {localizedField(locale, culturalStory.heritage_context_en, culturalStory.heritage_context_ar)}
          </p>
        </section>
      )}

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl font-bold text-charcoal">
            {isAr ? "منتجات ذات صلة" : "Related Heritage Listings"}
          </h2>
          <div className="mt-5 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} locale={locale} />
            ))}
          </div>
        </section>
      )}

      {showInquiry && product.artisan && canInquireDirectly && (
        <InquiryModal
          locale={locale}
          artisanId={product.artisan.id}
          artisanName={artisanName}
          product={product}
          onClose={() => setShowInquiry(false)}
        />
      )}
    </div>
  );
}
