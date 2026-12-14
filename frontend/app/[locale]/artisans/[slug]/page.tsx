"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, ExternalLink, Heart, MapPin, MessageSquare, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, Artisan, getSessionId, Product } from "@/lib/api";
import { getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { InquiryModal } from "@/components/marketplace/InquiryModal";

interface ArtisanDetailPayload {
  artisan: Artisan;
  products: Product[];
  qr: { short_code: string; code_value: string; token: string; scan_count: number };
}

export default function ArtisanStorefrontPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const { user, setOpenAuthModal } = useAuth();

  const [data, setData] = useState<ArtisanDetailPayload | null>(null);
  const [qrSvg, setQrSvg] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [savedArtisan, setSavedArtisan] = useState(false);
  const [stampMsg, setStampMsg] = useState("");
  const [inquiryProduct, setInquiryProduct] = useState<Product | null>(null);
  const [openGeneralInquiry, setOpenGeneralInquiry] = useState(false);

  useEffect(() => {
    const refParam =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ref") : null;
    const channel =
      refParam && ["passport", "memory", "favorites"].includes(refParam)
        ? "post_festival"
        : "storefront";
    apiFetch<ArtisanDetailPayload>(
      `/artisans/${params.slug}?locale=${locale}&session_id=${getSessionId()}&channel=${channel}`
    )
      .then(async (res) => {
        setData(res);
        const qrRes = await apiFetch<{ svg: string }>(`/artisans/${res.artisan.id}/qr`).catch(() => ({ svg: "" }));
        setQrSvg(qrRes.svg);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [params.slug, locale]);

  const handleSaveArtisan = async () => {
    if (!data) return;
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    try {
      await apiFetch("/favorites", {
        method: "POST",
        body: JSON.stringify({ target_type: "artisan", artisan_id: data.artisan.id }),
      });
      setSavedArtisan(true);
    } catch {
      setSavedArtisan(true);
    }
  };

  const handleCollectStamp = async () => {
    if (!data) return;
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    try {
      const res = await apiFetch<{ message_en: string; message_ar: string }>("/passport/collect", {
        method: "POST",
        body: JSON.stringify({ code: data.qr.short_code, verification_method: "qr_scan_demo" }),
      });
      setStampMsg(isAr ? res.message_ar : res.message_en);
    } catch (e: unknown) {
      setStampMsg(e instanceof Error ? e.message : "Could not collect stamp");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-3xl bg-sand-light/70" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-serif text-2xl font-bold">{isAr ? "المتجر غير موجود" : "Artisan storefront not found"}</p>
        <Link href={`/${locale}/artisans`} className="btn-primary mt-4">
          {dict.common.back}
        </Link>
      </div>
    );
  }

  const { artisan, products, qr } = data;
  const name = localizedField(locale, artisan.business_name_en, artisan.business_name_ar);
  const specialty = localizedField(locale, artisan.craft_specialty_en, artisan.craft_specialty_ar);
  const bio = localizedField(locale, artisan.bio_en, artisan.bio_ar);
  const story = localizedField(locale, artisan.heritage_story_en, artisan.heritage_story_ar);
  const isSourceVerified = artisan.listing_type === "source_verified_public";
  const canInquireDirectly = !isSourceVerified || Boolean(artisan.is_participating_seller);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Storefront Header Card */}
      <div className="grid gap-6 rounded-3xl border border-sand bg-white p-6 shadow-soft lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-palm/10 px-3 py-1 text-xs font-semibold text-palm">
              {specialty}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sand-light px-3 py-1 text-xs font-medium text-charcoal">
              <MapPin className="h-3.5 w-3.5 text-terracotta" />
              {artisan.village}, {localizedField(locale, artisan.location_en, artisan.location_ar)}
            </span>
            {isSourceVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-palm px-2.5 py-0.5 text-[11px] font-semibold text-ivory">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                {isAr ? "جهة عامة موثّقة المصدر (ليست شريكاً في أثر)" : "Source-Verified Public Seller (Not an ATHAR Partner)"}
              </span>
            ) : artisan.is_demo ? (
              <span className="rounded-full bg-charcoal px-2.5 py-0.5 text-[11px] text-ivory">
                {isAr ? "ملف تجريبي افتراضي" : "Fictional Demo Profile"}
              </span>
            ) : null}
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold text-charcoal sm:text-4xl">{name}</h1>
          <p className="mt-3 text-sm leading-relaxed text-charcoal">{bio}</p>

          {story && (
            <div className="mt-4 rounded-2xl border border-gold/40 bg-ivory p-4">
              <p className="text-xs font-bold text-palm">
                {isAr ? "حكاية الحرفة في الواحة" : "Liwa Craft Heritage Story"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">{story}</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={handleSaveArtisan} className="btn-secondary">
              <Heart className={`h-4 w-4 ${savedArtisan ? "fill-terracotta text-terracotta" : ""}`} />
              <span>{savedArtisan ? (isAr ? "تم الحفظ" : "Saved") : isAr ? "حفظ للمستقبل" : "Save Seller"}</span>
            </button>
            {!canInquireDirectly && artisan.source_url ? (
              <a
                href={artisan.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <span>{isAr ? "زيارة الموقع الرسمي للبائع" : "View Original Seller Website"}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <button onClick={() => setOpenGeneralInquiry(true)} className="btn-primary">
                <MessageSquare className="h-4 w-4" />
                <span>{isAr ? "استفسار طلب بعد المهرجان" : "Post-Festival Inquiry"}</span>
              </button>
            )}
            <button onClick={handleCollectStamp} className="btn-terracotta">
              <Award className="h-4 w-4" />
              <span>{isAr ? "جمع ختم جواز التراث" : "Collect Passport Stamp"}</span>
            </button>
          </div>

          {stampMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-palm/30 bg-palm/10 px-4 py-2.5 text-xs font-medium text-palm">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{stampMsg}</span>
              <Link href={`/${locale}/passport`} className="underline ltr:ml-auto rtl:mr-auto">
                {isAr ? "عرض الجواز" : "View Passport"}
              </Link>
            </div>
          )}
        </div>

        {/* Functional QR Code Card */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-sand bg-ivory p-5 text-center lg:col-span-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-palm">
            <QrCode className="h-4 w-4" />
            <span>{isAr ? "بطاقة QR لجواز التراث" : "Heritage Passport QR"}</span>
          </div>
          {qrSvg ? (
            <div
              className="mt-3 flex h-44 w-44 items-center justify-center rounded-2xl border border-sand bg-white p-2.5 shadow-sm [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : (
            <div className="mt-3 flex h-44 w-44 items-center justify-center rounded-2xl bg-white text-xs text-charcoal-muted">
              QR
            </div>
          )}
          <p className="mt-3 font-mono text-sm font-bold tracking-wider text-charcoal">{qr.short_code}</p>
          <p className="mt-1 text-[11px] text-charcoal-muted">
            {isAr
              ? "امسح الرمز في المهرجان أو أدخله في صفحة جواز التراث للعودة لهذا المتجر لاحقاً."
              : "Scan at the booth or enter this short code in Heritage Passport to keep this storefront."}
          </p>
        </div>
      </div>

      {/* Storefront Catalog */}
      <div className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-charcoal">
            {isAr ? `منتجات المتجر (${products.length})` : `Craft Collection (${products.length})`}
          </h2>
          <Link href={`/${locale}/discover`} className="inline-flex items-center gap-1 text-xs font-semibold text-palm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isAr ? "اكتشف المزيد بالذكاء الاصطناعي" : "Discover more with AI"}</span>
          </Link>
        </div>

        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              locale={locale}
              onInquiryClick={(prod) => setInquiryProduct(prod)}
            />
          ))}
        </div>
      </div>

      {(openGeneralInquiry || inquiryProduct) && (
        <InquiryModal
          locale={locale}
          artisanId={artisan.id}
          artisanName={name}
          product={inquiryProduct}
          defaultChannel="post_festival_storefront"
          onClose={() => {
            setOpenGeneralInquiry(false);
            setInquiryProduct(null);
          }}
        />
      )}
    </div>
  );
}
