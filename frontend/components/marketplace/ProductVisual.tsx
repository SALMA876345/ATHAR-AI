"use client";

import React from "react";
import {
  Coffee,
  Flame,
  Gem,
  Gift,
  ImageOff,
  Landmark,
  Palette,
  ShoppingBag,
  Sparkles,
  Utensils,
} from "lucide-react";
import { resolveMediaUrl } from "@/lib/api";
import { categoryLabel, Locale } from "@/lib/i18n";

interface ProductVisualProps {
  imageUrl?: string | null;
  title: string;
  category: string;
  sellerName?: string;
  locale: Locale;
  className?: string;
  variant?: "card" | "detail";
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "heritage_jewelry":
      return Gem;
    case "arabic_coffee_accessories":
      return Coffee;
    case "incense_and_perfumery":
    case "mabkhara_burners":
      return Flame;
    case "traditional_foods":
    case "liwa_dates":
      return Utensils;
    case "handmade_gifts":
      return Gift;
    case "cultural_souvenirs":
      return Landmark;
    case "contemporary_emirati_crafts":
    case "talli_embroidery":
      return Palette;
    case "traditional_baskets":
    case "palm_frond_weaving":
      return ShoppingBag;
    default:
      return Sparkles;
  }
}

export function isOfficialPhotoPlaceholder(imageUrl?: string | null): boolean {
  return !imageUrl || imageUrl.startsWith("placeholder://");
}

export function ProductVisual({
  imageUrl,
  title,
  category,
  sellerName,
  locale,
  className = "h-full w-full object-cover",
  variant = "card",
}: ProductVisualProps) {
  const isAr = locale === "ar";

  if (isOfficialPhotoPlaceholder(imageUrl)) {
    const Icon = getCategoryIcon(category);
    return (
      <div
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#FBF8F2] via-[#F4ECE0] to-[#EAE0CE] px-6 text-center ${
          variant === "detail" ? "py-12" : "py-6"
        }`}
      >
        {/* Subtle Emirati geometric corner frames */}
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-gold/35" />
        <div className="pointer-events-none absolute inset-4 rounded-lg border border-palm/10" />

        <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/40 bg-white/90 text-palm shadow-sm">
          <Icon className="h-5 w-5" />
        </div>
        <p className="relative z-10 mt-3 max-w-[85%] font-serif text-sm font-bold text-charcoal line-clamp-1">
          {sellerName || categoryLabel(locale, category)}
        </p>
        <p className="relative z-10 mt-1 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-palm ring-1 ring-palm/15">
          <ImageOff className="h-3 w-3 text-gold" />
          <span>
            {isAr ? "صورة المنتج الرسمية لدى المتجر" : "Official photo on seller website"}
          </span>
        </p>
        {variant === "detail" && (
          <p className="relative z-10 mt-2 max-w-xs text-[11px] leading-relaxed text-charcoal-muted">
            {isAr
              ? "حفاظاً على حقوق الملكية، لا يعرض أثر الصور التجارية المحمية دون إذن. استخدم زر «عرض المنتج لدى البائع الأصلي»."
              : "To respect seller copyright, third-party commercial photos are not mirrored. Open 'View Original Seller' to inspect official photography."}
          </p>
        )}
      </div>
    );
  }

  return <img src={resolveMediaUrl(imageUrl)} alt={title} className={className} />;
}
