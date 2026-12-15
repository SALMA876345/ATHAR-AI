"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, MapPin, QrCode, Search, ShieldCheck } from "lucide-react";
import { apiFetch, Artisan } from "@/lib/api";
import { getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { SellerEmblem } from "@/components/marketplace/SellerEmblem";

export default function ArtisansDirectoryPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";

  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [catalogMode, setCatalogMode] = useState<"verified_only" | "all" | "demo">("verified_only");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ catalog_mode: catalogMode });
    if (search.trim()) qs.set("search", search.trim());
    apiFetch<Artisan[]>(`/artisans?${qs.toString()}`)
      .then(setArtisans)
      .catch(() => setArtisans([]))
      .finally(() => setLoading(false));
  }, [search, catalogMode]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-palm">
            {isAr ? "ليوا · الظفرة · أبوظبي · الإمارات" : "LIWA · AL DHAFRA · ABU DHABI · UAE"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {isAr ? "دليل الجهات التراثية والحرفيين" : "Verified UAE Heritage Sellers & Artisans"}
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {isAr
              ? "يعرض الدليل المؤسسات والمتاجر الإماراتية الموثّقة المصدر (ليست شركاء في أثر) منفصلة عن الورش التجريبية."
              : "Publicly verified UAE heritage businesses and cultural institutions (not ATHAR partners), cleanly separated from labeled demo workshops."}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-3 h-4 w-4 text-charcoal-muted ltr:left-3.5 rtl:right-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? "ابحث عن متجر أو منطقة..." : "Search business or region..."}
            className="input-field ltr:pl-10 rtl:pr-10"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {(
          [
            { key: "verified_only", en: "Verified UAE Sellers (12)", ar: "المتاجر الإماراتية الموثقة (12)" },
            { key: "all", en: "All Directory Profiles (22)", ar: "جميع الملفات (22)" },
            { key: "demo", en: "Demo Liwa Workshops (10)", ar: "ورش ليوا التجريبية (10)" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setCatalogMode(t.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              catalogMode === t.key
                ? "bg-palm text-ivory shadow-sm"
                : "border border-sand bg-white text-charcoal hover:border-palm/50 hover:text-palm"
            }`}
          >
            {isAr ? t.ar : t.en}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-sand-light/70" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {artisans.map((art) => {
            const isPub = art.listing_type === "source_verified_public";
            return (
              <Link
                key={art.id}
                href={`/${locale}/artisans/${art.slug}`}
                className="heritage-card group flex h-full flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-ivory">
                  <SellerEmblem
                    avatarUrl={art.avatar_url}
                    name={localizedField(locale, art.business_name_en, art.business_name_ar)}
                    region={art.region || art.village}
                    isPublicVerified={isPub}
                    locale={locale}
                    size="banner"
                  />
                  {isPub ? (
                    <span className="absolute top-3 inline-flex items-center gap-1 rounded-full bg-palm/90 px-2.5 py-0.5 text-[10px] font-semibold text-ivory backdrop-blur-sm ltr:right-3 rtl:left-3">
                      <ShieldCheck className="h-3 w-3 text-gold" />
                      {dict.common.sourceVerifiedLabel}
                    </span>
                  ) : (
                    <span className="absolute top-3 rounded-full bg-charcoal/80 px-2.5 py-0.5 text-[10px] font-medium text-ivory ltr:right-3 rtl:left-3">
                      {dict.common.demoLabel}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="font-serif text-xl font-bold text-charcoal group-hover:text-palm">
                    {localizedField(locale, art.business_name_en, art.business_name_ar)}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-terracotta">
                    {localizedField(locale, art.craft_specialty_en, art.craft_specialty_ar)}
                  </p>
                  <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-charcoal-muted">
                    {localizedField(locale, art.bio_en, art.bio_ar)}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-sand/60 pt-3 text-xs text-charcoal-muted">
                    <span className="inline-flex min-w-0 items-center gap-1 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-palm" />
                      <span className="truncate">{art.region || art.village}</span>
                    </span>
                    {isPub && art.source_url ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-palm">
                        <span>{isAr ? "موقع رسمي" : "Official site"}</span>
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-palm">
                        <QrCode className="h-3.5 w-3.5" />
                        {art.short_code}
                      </span>
                    )}
                    <span className="shrink-0 font-semibold text-charcoal">
                      {art.product_count} {isAr ? "منتج" : "items"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
