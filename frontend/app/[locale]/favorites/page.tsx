"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, MapPin, Trash2 } from "lucide-react";
import { apiFetch, FavoriteItem } from "@/lib/api";
import { Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { ProductCard } from "@/components/marketplace/ProductCard";

export default function FavoritesPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, loading: authLoading, setOpenAuthModal } = useAuth();

  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      setFavorites([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const data = await apiFetch<FavoriteItem[]>("/favorites").catch(() => []);
    setFavorites(data);
    setLoading(false);
  }, [user, authLoading]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const removeFav = async (id: number) => {
    await apiFetch(`/favorites/${id}`, { method: "DELETE" });
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  const savedArtisans = favorites.filter((f) => f.target_type === "artisan" && f.artisan);
  const savedProducts = favorites.filter((f) => f.target_type === "product" && f.product);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2 text-terracotta">
        <Heart className="h-5 w-5 fill-current" />
        <span className="text-xs font-semibold uppercase tracking-wider">
          {isAr ? "علاقات دائمة بعد المهرجان" : "PERSISTENT BEYOND-THE-FESTIVAL SAVES"}
        </span>
      </div>
      <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
        {isAr ? "الحرفيون والمنتجات المحفوظة" : "Saved Artisans & Handcrafted Pieces"}
      </h1>

      {authLoading ? (
        <div className="mt-8 h-48 animate-pulse rounded-2xl bg-sand-light/70" />
      ) : !user ? (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-10 text-center">
          <p className="text-sm text-charcoal-muted">
            {isAr
              ? "سجّل الدخول لعرض الحرفيين والمنتجات التي حفظتها أثناء زيارتك."
              : "Sign in to access your saved Liwa artisans and crafts across visits."}
          </p>
          <button onClick={() => setOpenAuthModal(true)} className="btn-primary mt-4">
            {isAr ? "تسجيل الدخول" : "Sign In"}
          </button>
        </div>
      ) : loading ? (
        <div className="mt-8 h-48 animate-pulse rounded-2xl bg-sand-light/70" />
      ) : favorites.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-charcoal">
            {isAr ? "قائمة المحفوظات فارغة حالياً" : "No saved crafts or artisans yet"}
          </p>
          <Link href={`/${locale}/marketplace`} className="btn-primary mt-4">
            {isAr ? "استكشف السوق" : "Explore Marketplace"}
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {savedArtisans.length > 0 && (
            <section>
              <h2 className="font-serif text-2xl font-bold text-charcoal">
                {isAr ? "الحرفيون المحفوظون" : "Saved Artisan Storefronts"} ({savedArtisans.length})
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedArtisans.map((fav) => (
                  <div key={fav.id} className="heritage-card flex items-start justify-between gap-3 p-5">
                    <div>
                      <Link
                        href={`/${locale}/artisans/${fav.artisan!.slug}`}
                        className="font-serif text-lg font-bold text-charcoal hover:text-palm"
                      >
                        {localizedField(locale, fav.artisan!.business_name_en, fav.artisan!.business_name_ar)}
                      </Link>
                      <p className="mt-1 text-xs text-terracotta">
                        {localizedField(locale, fav.artisan!.craft_specialty_en, fav.artisan!.craft_specialty_ar)}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1 text-xs text-charcoal-muted">
                        <MapPin className="h-3.5 w-3.5 text-palm" />
                        {fav.artisan!.village}
                      </p>
                      <div className="mt-3">
                        <Link href={`/${locale}/artisans/${fav.artisan!.slug}`} className="btn-secondary !px-3 !py-1.5 !text-xs">
                          {isAr ? "العودة للمتجر" : "Revisit Storefront"}
                        </Link>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFav(fav.id)}
                      className="rounded-lg p-1.5 text-charcoal-muted hover:bg-terracotta/10 hover:text-terracotta"
                      aria-label="Remove favorite"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {savedProducts.length > 0 && (
            <section>
              <h2 className="font-serif text-2xl font-bold text-charcoal">
                {isAr ? "المنتجات المحفوظة" : "Saved Handicrafts"} ({savedProducts.length})
              </h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {savedProducts.map((fav) => (
                  <div key={fav.id} className="relative">
                    <ProductCard product={fav.product!} locale={locale} initiallySaved />
                    <button
                      onClick={() => removeFav(fav.id)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-charcoal-muted hover:text-terracotta"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isAr ? "إزالة من المحفوظات" : "Remove"}</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
