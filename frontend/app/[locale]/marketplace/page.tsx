"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Filter, Search, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, CatalogSummary, Product } from "@/lib/api";
import { categoryLabel, getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

const CATEGORIES = [
  "liwa_dates",
  "handmade_gifts",
  "sadu_textiles",
  "palm_frond_weaving",
  "talli_embroidery",
  "traditional_baskets",
  "pottery",
  "arabic_coffee_accessories",
  "incense_and_perfumery",
  "mabkhara_burners",
  "heritage_jewelry",
  "household_crafts",
  "cultural_souvenirs",
  "traditional_foods",
  "contemporary_emirati_crafts",
  "date_craft_packaging",
];

type CatalogMode = "verified_only" | "all" | "demo";

export default function MarketplacePage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";

  const [products, setProducts] = useState<Product[]>([]);
  const [summary, setSummary] = useState<CatalogSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [catalogMode, setCatalogMode] = useState<CatalogMode>("verified_only");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("featured");
  const [inquiryProduct, setInquiryProduct] = useState<Product | null>(null);

  useEffect(() => {
    apiFetch<CatalogSummary>("/catalog/summary").then(setSummary).catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      qs.set("catalog_mode", catalogMode);
      if (search.trim()) qs.set("search", search.trim());
      if (category) qs.set("category", category);
      if (region) qs.set("region", region);
      if (maxPrice && Number(maxPrice) > 0) qs.set("max_price", maxPrice);
      qs.set("sort", sort);
      const data = await apiFetch<Product[]>(`/products?${qs.toString()}`);
      setProducts(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unable to load marketplace");
    } finally {
      setLoading(false);
    }
  }, [catalogMode, search, category, region, maxPrice, sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            {isAr ? "السوق الثقافي الإماراتي الموثق" : "EMIRATI CULTURAL COMMERCE MARKETPLACE"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {isAr ? "استكشف المنتجات التراثية الإماراتية" : "Explore Verified Emirati Crafts & Heritage Goods"}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-charcoal-muted">
            {isAr
              ? "كتالوج موثّق المصدر من شركات ومؤسسات تراثية إماراتية حقيقية في ليوا والظفرة وأبوظبي، مفصول بوضوح عن الوضع التجريبي."
              : "Source-verified listings from real UAE heritage businesses and cultural institutions across Liwa, Al Dhafra, and Abu Dhabi — strictly separated from labeled demo workshops."}
          </p>
        </div>
        <Link href={`/${locale}/discover`} className="btn-primary">
          <Sparkles className="h-4 w-4" />
          <span>{isAr ? "اسأل المساعد الذكي" : "Ask AI Assistant"}</span>
        </Link>
      </div>

      {/* Catalog Tier Mode Switcher */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                key: "verified_only",
                en: `Source-Verified UAE Catalog (${summary?.verified_products ?? 71})`,
                ar: `الكتالوج الإماراتي الموثق (${summary?.verified_products ?? 71})`,
              },
              {
                key: "all",
                en: `All Listings (${summary?.total_published_products ?? 103})`,
                ar: `جميع القوائم (${summary?.total_published_products ?? 103})`,
              },
              {
                key: "demo",
                en: `Demo Workshops (${summary?.demo_products ?? 32})`,
                ar: `الوضع التجريبي (${summary?.demo_products ?? 32})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCatalogMode(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                catalogMode === tab.key
                  ? "bg-palm text-ivory shadow-sm"
                  : "border border-sand bg-ivory text-charcoal hover:border-palm/50 hover:text-palm"
              }`}
            >
              {isAr ? tab.ar : tab.en}
            </button>
          ))}
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] text-charcoal-muted">
          <ShieldCheck className="h-4 w-4 shrink-0 text-palm" />
          <span>
            {isAr
              ? "المنتجات الموثقة ترتبط مباشرة بالمتجر الأصلي دون ادعاء شراكة."
              : "Source-verified listings link to original sellers (not ATHAR partners)."}
          </span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="mt-4 rounded-2xl border border-sand/80 bg-white p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-3 h-4 w-4 text-charcoal-muted ltr:left-3.5 rtl:right-3.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "ابحث بالعربية أو الإنجليزية (ليوا، سدو، دخون، عسل...)" : "Search Arabic or English (Liwa, Sadu, dates, dokhoon...)"}
              className="input-field ltr:pl-10 rtl:pr-10"
            />
          </div>
          <div className="md:col-span-2">
            <select value={region} onChange={(e) => setRegion(e.target.value)} className="input-field">
              <option value="">{isAr ? "جميع المناطق" : "All UAE Regions"}</option>
              <option value="liwa">{isAr ? "ليوا والظفرة" : "Liwa & Al Dhafra"}</option>
              <option value="abu dhabi">{isAr ? "أبوظبي" : "Abu Dhabi"}</option>
              <option value="sharjah">{isAr ? "الشارقة" : "Sharjah"}</option>
              <option value="dubai">{isAr ? "دبي وحتا" : "Dubai & Hatta"}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <input
              type="number"
              min={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={isAr ? "حد السعر (درهم)" : "Max Budget (AED)"}
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
              <option value="featured">{isAr ? "المميزة أولاً" : "Featured"}</option>
              <option value="price_asc">{isAr ? "السعر: من الأقل" : "Price: Low to High"}</option>
              <option value="price_desc">{isAr ? "السعر: من الأعلى" : "Price: High to Low"}</option>
              <option value="newest">{isAr ? "الأحدث" : "Newest"}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("");
                setRegion("");
                setMaxPrice("");
                setSort("featured");
              }}
              className="btn-secondary w-full"
            >
              <Filter className="h-4 w-4" />
              <span>{isAr ? "مسح الفلاتر" : "Reset"}</span>
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
              category === ""
                ? "bg-palm text-ivory shadow-sm"
                : "border border-sand bg-white text-charcoal hover:border-palm/50 hover:text-palm"
            }`}
          >
            {dict.common.allCategories}
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                category === c
                  ? "bg-palm text-ivory shadow-sm"
                  : "border border-sand bg-white text-charcoal hover:border-palm/50 hover:text-palm"
              }`}
            >
              {categoryLabel(locale, c)}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {error && (
        <div className="mt-6 rounded-2xl border border-terracotta/40 bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-sand-light/70" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-sand bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-charcoal">
            {isAr ? "لم يتم العثور على منتجات مطابقة" : "No matching crafts found"}
          </p>
          <p className="mt-2 text-sm text-charcoal-muted">
            {isAr
              ? "جرّب توسيع الميزانية أو التبديل إلى «جميع القوائم» أو تغيير الفئة الحرفية."
              : "Try widening your AED budget, switching to 'All Listings', or clearing category filters."}
          </p>
        </div>
      ) : (
        <>
          <p className="mt-6 text-xs font-medium text-charcoal-muted">
            {isAr ? `عرض ${products.length} منتجاً` : `Showing ${products.length} listings`}
          </p>
          <div className="mt-5 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                locale={locale}
                onInquiryClick={(p) => setInquiryProduct(p)}
              />
            ))}
          </div>
        </>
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
