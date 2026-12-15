"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BookOpen, CheckCircle2, ExternalLink, Heart, MapPin, MessageSquare, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, Artisan, CulturalStory, getSessionId, Product } from "@/lib/api";
import { getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { InquiryModal } from "@/components/marketplace/InquiryModal";
import { SellerEmblem } from "@/components/marketplace/SellerEmblem";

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
  const [stories, setStories] = useState<CulturalStory[]>([]);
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
        if (res.artisan.listing_type !== "source_verified_public" || res.artisan.is_participating_seller) {
          const qrRes = await apiFetch<{ svg: string }>(`/artisans/${res.artisan.id}/qr`).catch(() => ({ svg: "" }));
          setQrSvg(qrRes.svg);
        }
        const firstCat = res.products?.[0]?.category;
        if (firstCat) {
          apiFetch<CulturalStory[]>(`/cultural-stories?craft_key=${encodeURIComponent(firstCat)}`)
            .then(setStories)
            .catch(() => setStories([]));
        }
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

          <div className="mt-4 flex items-center gap-4">
            <SellerEmblem
              avatarUrl={artisan.avatar_url}
              name={name}
              region={artisan.region || artisan.village}
              isPublicVerified={isSourceVerified}
              locale={locale}
              size="avatar"
            />
            <div className="min-w-0">
              <h1 className="font-serif text-3xl font-bold text-charcoal sm:text-4xl">{name}</h1>
              <p className="mt-0.5 text-xs font-medium text-charcoal-muted">
                {locale === "ar" ? artisan.business_name_en : artisan.business_name_ar}
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-charcoal">{bio}</p>

          {story && (
            <div className="mt-4 rounded-2xl border border-gold/40 bg-ivory p-4">
              <p className="text-xs font-bold text-palm">
                {isSourceVerified
                  ? isAr
                    ? "نبذة ثقافية ومؤسسية موثقة"
                    : "Documented Heritage Background"
                  : isAr
                    ? "حكاية الحرفة في الواحة"
                    : "Liwa Craft Heritage Story"}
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
            {canInquireDirectly && (
              <button onClick={handleCollectStamp} className="btn-terracotta">
                <Award className="h-4 w-4" />
                <span>{isAr ? "جمع ختم جواز التراث" : "Collect Passport Stamp"}</span>
              </button>
            )}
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

        {/* Source Provenance Card (Public Verified) OR Functional Booth QR Card (Participating / Demo) */}
        {!canInquireDirectly ? (
          <div className="flex flex-col justify-between rounded-2xl border border-gold/50 bg-ivory p-5 lg:col-span-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-palm">
                <ShieldCheck className="h-4 w-4 text-gold" />
                <span>{isAr ? "بطاقة توثيق المصدر العام" : "Public Source Verification"}</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-charcoal">
                {isAr
                  ? "تم توثيق هذه الجهة من موقعها العام المتاح لدعم الاكتشاف الثقافي في الإمارات. لا تدّعي منصة أثر وجود شراكة تجارية معها ولا تستقبل طلبات شراء نيابة عنها."
                  : "Documented from public UAE business records to support authentic cultural discovery. ATHAR AI does not claim a commercial partnership and routes all inquiries directly to the official seller."}
              </p>
              <dl className="mt-4 space-y-2 border-t border-sand/70 pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-charcoal-muted">{isAr ? "الحالة" : "Status"}</dt>
                  <dd className="font-semibold text-palm">{isAr ? "موثق من مصدر عام" : "Source-Verified Public"}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-charcoal-muted">{isAr ? "المنطقة" : "Region"}</dt>
                  <dd className="font-semibold text-charcoal">{artisan.region || artisan.village}</dd>
                </div>
                {artisan.verified_at && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-charcoal-muted">{isAr ? "تاريخ التحقق" : "Verified Date"}</dt>
                    <dd className="font-mono font-semibold text-charcoal">{artisan.verified_at}</dd>
                  </div>
                )}
              </dl>
            </div>
            {artisan.source_url && (
              <a
                href={artisan.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-5 w-full !py-2.5 !text-xs"
              >
                <span>{isAr ? "فتح الموقع الرسمي" : "Visit Official Website"}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ) : (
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
                : "Scan at the demo booth or enter this short code in Heritage Passport to keep this storefront."}
            </p>
          </div>
        )}
      </div>

      {/* Cultural Craft Context (Strictly Separated from Business Claims) */}
      {stories.length > 0 && (
        <section className="mt-8 rounded-3xl border border-gold/40 bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-palm">
              <BookOpen className="h-4 w-4 text-gold" />
              <span>{isAr ? "السياق الثقافي للحرفة الإماراتية" : "EMIRATI CRAFT TRADITION CONTEXT"}</span>
            </span>
            {stories[0].source_url && (
              <a
                href={stories[0].source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-palm hover:underline"
              >
                <span>{stories[0].source_name}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <h2 className="mt-2 font-serif text-xl font-bold text-charcoal">
            {localizedField(locale, stories[0].title_en, stories[0].title_ar)}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-charcoal-muted">
            {localizedField(locale, stories[0].story_en, stories[0].story_ar)}
          </p>
          <p className="mt-2 text-[11px] text-charcoal-muted">
            {localizedField(locale, stories[0].heritage_context_en, stories[0].heritage_context_ar)}
          </p>
        </section>
      )}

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
