"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Filter, Search, Sparkles } from "lucide-react";
import { apiFetch, Product } from "@/lib/api";
import { categoryLabel, getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

const CATEGORIES = [
  "palm_frond_weaving",
  "traditional_baskets",
  "sadu_textiles",
  "pottery",
  "handmade_gifts",
  "cultural_souvenirs",
  "date_craft_packaging",
  "incense_and_perfumery",
];

export default function MarketplacePage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");
  const [inquiryProduct, setInquiryProduct] = useState<Product | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (category) qs.set("category", category);
      if (maxPrice && Number(maxPrice) > 0) qs.set("max_price", maxPrice);
      qs.set("sort", sort);
      const data = await apiFetch<Product[]>(`/products?${qs.toString()}`);
      setProducts(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unable to load marketplace");
    } finally {
      setLoading(false);
    }
  }, [search, category, maxPrice, sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            {isAr ? "السوق التراثي" : "LIWA HERITAGE MARKETPLACE"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {isAr ? "اكتشف الحرف اليدوية الأصيلة" : "Browse Local Emirati Handicrafts"}
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {isAr
              ? "تصفح المنتجات حسب الفئة أو الميزانية، أو انتقل للمساعد الذكي للبحث بلغة طبيعية."
              : "Filter by craft tradition or AED budget, or ask our AI Discovery Assistant in natural Arabic or English."}
          </p>
        </div>
        <Link href={`/${locale}/discover`} className="btn-primary">
          <Sparkles className="h-4 w-4" />
          <span>{isAr ? "اسأل المساعد الذكي" : "Ask AI Assistant"}</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="mt-6 rounded-2xl border border-sand/80 bg-white p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-3 h-4 w-4 text-charcoal-muted ltr:left-3.5 rtl:right-3.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "ابحث بالعربية أو الإنجليزية (خوص، سدو، فخار...)" : "Search Arabic or English (khoos, sadu, pottery, gift...)"}
              className="input-field ltr:pl-10 rtl:pr-10"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="number"
              min={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={isAr ? "الحد الأقصى للسعر (درهم)" : "Max Budget (AED)"}
              className="input-field"
            />
          </div>
          <div className="md:col-span-2">
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
              <option value="newest">{isAr ? "الأحدث" : "Newest"}</option>
              <option value="price_asc">{isAr ? "السعر: من الأقل" : "Price: Low to High"}</option>
              <option value="price_desc">{isAr ? "السعر: من الأعلى" : "Price: High to Low"}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              onClick={() => {
                setSearch("");
                setCategory("");
                setMaxPrice("");
                setSort("newest");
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
            onClick={() => setCategory("")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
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
              onClick={() => setCategory(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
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
              ? "جرّب توسيع الميزانية أو تغيير الفئة الحرفية."
              : "Try widening your AED budget or clearing filters."}
          </p>
        </div>
      ) : (
        <>
          <p className="mt-6 text-xs font-medium text-charcoal-muted">
            {isAr ? `عرض ${products.length} منتج حرفي` : `Showing ${products.length} handcrafted listings`}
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
