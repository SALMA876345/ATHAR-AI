"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Heart, MapPin, MessageSquare, Package, ShieldCheck } from "lucide-react";
import { apiFetch, getSessionId, Product, resolveMediaUrl } from "@/lib/api";
import { categoryLabel, getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [showInquiry, setShowInquiry] = useState(false);

  useEffect(() => {
    apiFetch<Product>(`/products/${params.id}?locale=${locale}&session_id=${getSessionId()}`)
      .then((data) => setProduct(data))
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
            <img
              src={resolveMediaUrl(product.image_url)}
              alt={title}
              className="aspect-[4/3] w-full rounded-2xl object-cover"
            />
          </div>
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
            {product.is_demo && (
              <span className="rounded-full bg-charcoal/85 px-2.5 py-1 text-[11px] font-medium text-ivory">
                {dict.common.demoLabel}
              </span>
            )}
            {product.human_confirmed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2.5 py-1 text-[11px] font-semibold text-charcoal">
                <CheckCircle2 className="h-3.5 w-3.5 text-palm" />
                {isAr ? "مؤكد من الحرفي" : "Artisan-Confirmed"}
              </span>
            )}
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal sm:text-4xl">{title}</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {locale === "ar" ? product.title_en : product.title_ar}
          </p>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-serif text-3xl font-bold text-palm">
              {product.price_aed.toFixed(0)} {dict.common.aed}
            </span>
            <span className="text-xs font-medium text-charcoal-muted">
              ({product.availability_status === "available"
                ? dict.common.available
                : product.availability_status === "made_to_order"
                  ? dict.common.madeToOrder
                  : dict.common.outOfStock}
              {product.stock_quantity > 0 ? ` · ${product.stock_quantity} ${isAr ? "متاحة" : "in stock"}` : ""})
            </span>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-charcoal">{description}</p>

          {story && (
            <div className="mt-5 rounded-2xl border border-gold/50 bg-white p-4">
              <h2 className="font-serif text-sm font-bold text-palm">
                {isAr ? "القصة التراثية والثقافية" : "Cultural Heritage Story"}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">{story}</p>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            {materials && (
              <div className="rounded-xl border border-sand/70 bg-white p-3">
                <span className="font-semibold text-charcoal">{isAr ? "المواد" : "Materials"}</span>
                <p className="mt-1 text-charcoal-muted">{materials}</p>
              </div>
            )}
            {product.dimensions_note && (
              <div className="rounded-xl border border-sand/70 bg-white p-3">
                <span className="inline-flex items-center gap-1 font-semibold text-charcoal">
                  <Package className="h-3.5 w-3.5 text-terracotta" />
                  {isAr ? "الأبعاد / الملاحظة" : "Dimensions"}
                </span>
                <p className="mt-1 text-charcoal-muted">{product.dimensions_note}</p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => setShowInquiry(true)} className="btn-primary flex-1 !py-3">
              <MessageSquare className="h-4 w-4" />
              <span>{isAr ? "إرسال استفسار شراء للحرفي" : "Send Purchase Inquiry"}</span>
            </button>
            <button onClick={handleSave} className="btn-secondary !py-3">
              <Heart className={`h-4 w-4 ${saved ? "fill-terracotta text-terracotta" : ""}`} />
              <span>{saved ? dict.common.saved : dict.common.save}</span>
            </button>
          </div>

          {product.artisan && (
            <Link
              href={`/${locale}/artisans/${product.artisan.slug}`}
              className="mt-6 flex items-center justify-between rounded-2xl border border-sand bg-white p-4 hover:border-palm"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta">
                  {isAr ? "متجر الحرفي" : "ARTISAN STOREFRONT"}
                </p>
                <p className="font-serif text-lg font-bold text-charcoal">{artisanName}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-charcoal-muted">
                  <MapPin className="h-3.5 w-3.5 text-palm" />
                  {product.artisan.village} · {localizedField(locale, product.artisan.location_en, product.artisan.location_ar)}
                </p>
              </div>
              <span className="btn-secondary !px-3.5 !py-2 !text-xs">{dict.common.visitStorefront}</span>
            </Link>
          )}

          <p className="mt-4 flex items-center gap-1.5 text-[11px] text-charcoal-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-palm" />
            {isAr
              ? "يتم إرسال الاستفسار مباشرة إلى الحرفي دون معاملات دفع إلكترونية في النسخة الحالية."
              : "Inquiries connect directly to the artisan's ATHAR dashboard; no online payments are charged in this MVP."}
          </p>
        </div>
      </div>

      {showInquiry && product.artisan && (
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
