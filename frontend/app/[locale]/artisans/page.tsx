"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, QrCode, Search } from "lucide-react";
import { apiFetch, Artisan, resolveMediaUrl } from "@/lib/api";
import { getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";

export default function ArtisansDirectoryPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";

  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
    apiFetch<Artisan[]>(`/artisans${qs}`)
      .then(setArtisans)
      .catch(() => setArtisans([]))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-palm">
            {isAr ? "قرى واحة ليوا · الظفرة" : "LIWA OASIS VILLAGES · AL DHAFRA"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {isAr ? "دليل الحرفيين والمتاجر الرقمية" : "Local Artisans & Digital Storefronts"}
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {isAr
              ? "لكل حرفي رمز QR فريد يربط جناحه في المهرجان بمتجره الدائم على مدار العام."
              : "Every artisan receives a persistent digital storefront and functional Heritage Passport QR code."}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-3 h-4 w-4 text-charcoal-muted ltr:left-3.5 rtl:right-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? "ابحث عن حرفي أو قرية..." : "Search artisan or village..."}
            className="input-field ltr:pl-10 rtl:pr-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-sand-light/70" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {artisans.map((art) => (
            <Link
              key={art.id}
              href={`/${locale}/artisans/${art.slug}`}
              className="heritage-card group flex flex-col overflow-hidden"
            >
              <div className="relative h-36 bg-sand-light">
                <img
                  src={resolveMediaUrl(art.avatar_url)}
                  alt={localizedField(locale, art.business_name_en, art.business_name_ar)}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {art.is_demo && (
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
                <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3 text-xs text-charcoal-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-palm" />
                    {art.village}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-palm">
                    <QrCode className="h-3.5 w-3.5" />
                    {art.short_code}
                  </span>
                  <span>
                    {art.product_count} {isAr ? "منتج" : "crafts"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
