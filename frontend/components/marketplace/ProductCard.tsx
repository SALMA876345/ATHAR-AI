"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, MapPin, Sparkles } from "lucide-react";
import { apiFetch, Product, resolveMediaUrl } from "@/lib/api";
import { categoryLabel, getDictionary, Locale, localizedField } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

interface ProductCardProps {
  product: Product;
  locale: Locale;
  explanation?: string;
  matchScore?: number;
  initiallySaved?: boolean;
  onInquiryClick?: (product: Product) => void;
}

export function ProductCard({
  product,
  locale,
  explanation,
  matchScore,
  initiallySaved = false,
  onInquiryClick,
}: ProductCardProps) {
  const dict = getDictionary(locale);
  const { user, setOpenAuthModal } = useAuth();
  const [saved, setSaved] = useState(initiallySaved);
  const [saving, setSaving] = useState(false);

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
      // ignore duplicate
    } finally {
      setSaving(false);
    }
  };

  const availabilityBadge =
    product.availability_status === "available"
      ? { label: dict.common.available, cls: "bg-palm/10 text-palm" }
      : product.availability_status === "made_to_order"
        ? { label: dict.common.madeToOrder, cls: "bg-gold/25 text-charcoal" }
        : { label: dict.common.outOfStock, cls: "bg-terracotta/15 text-terracotta-dark" };

  return (
    <article className="heritage-card flex flex-col overflow-hidden">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand-light">
        <Link href={`/${locale}/products/${product.id}`}>
          <img
            src={resolveMediaUrl(product.image_url)}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          />
        </Link>
        <div className="absolute top-3 flex items-center gap-1.5 ltr:left-3 rtl:right-3">
          <span className="rounded-full bg-ivory/95 px-2.5 py-1 text-[11px] font-semibold text-palm shadow-sm backdrop-blur-sm">
            {categoryLabel(locale, product.category)}
          </span>
          {product.is_demo && (
            <span className="rounded-full bg-charcoal/80 px-2 py-0.5 text-[10px] font-medium text-ivory">
              {dict.common.demoLabel}
            </span>
          )}
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          aria-label={dict.common.save}
          className={`absolute top-3 rounded-full p-2 shadow-sm transition-colors ltr:right-3 rtl:left-3 ${
            saved ? "bg-terracotta text-ivory" : "bg-ivory/90 text-charcoal hover:bg-white"
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/${locale}/products/${product.id}`}
            className="font-serif text-lg font-bold leading-snug text-charcoal hover:text-palm"
          >
            {title}
          </Link>
          <span className="shrink-0 rounded-lg bg-palm/10 px-2.5 py-1 text-sm font-bold text-palm">
            {product.price_aed.toFixed(0)} {dict.common.aed}
          </span>
        </div>

        {product.artisan && (
          <Link
            href={`/${locale}/artisans/${product.artisan.slug}`}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-charcoal-muted hover:text-palm"
          >
            <MapPin className="h-3.5 w-3.5 text-terracotta" />
            <span>
              {artisanName} · {product.artisan.village}
            </span>
          </Link>
        )}

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-charcoal-muted">{description}</p>

        {explanation && (
          <div className="mt-3 rounded-xl border border-gold/40 bg-ivory px-3 py-2 text-xs text-charcoal">
            <div className="flex items-center justify-between gap-2 font-semibold text-palm">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                {locale === "ar" ? "لماذا هذا المقترح؟" : "Why recommended"}
              </span>
              {matchScore !== undefined && (
                <span className="rounded bg-palm/10 px-1.5 py-0.5 text-[11px]">
                  {Math.round(matchScore * 100)}%
                </span>
              )}
            </div>
            <p className="mt-1 leading-relaxed text-charcoal-muted">{explanation}</p>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${availabilityBadge.cls}`}>
            {availabilityBadge.label}
          </span>
          <div className="flex items-center gap-1.5">
            <Link href={`/${locale}/products/${product.id}`} className="btn-secondary !px-3 !py-1.5 !text-xs">
              {dict.common.viewDetails}
            </Link>
            {onInquiryClick && (
              <button
                onClick={() => onInquiryClick(product)}
                className="btn-primary !px-3 !py-1.5 !text-xs"
              >
                {dict.common.inquire}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
