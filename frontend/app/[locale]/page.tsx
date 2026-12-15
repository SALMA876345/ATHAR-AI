"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  ExternalLink,
  Mic,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { apiFetch, Artisan, CatalogSummary, CulturalStory, Product, resolveMediaUrl } from "@/lib/api";
import { getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { SellerEmblem } from "@/components/marketplace/SellerEmblem";

export default function HomePage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [products, setProducts] = useState<Product[]>([]);
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [stories, setStories] = useState<CulturalStory[]>([]);
  const [summary, setSummary] = useState<CatalogSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<Product[]>("/products?catalog_mode=verified_only&sort=featured").catch(() => []),
      apiFetch<Artisan[]>("/artisans?catalog_mode=verified_only").catch(() => []),
      apiFetch<CulturalStory[]>("/cultural-stories").catch(() => []),
      apiFetch<CatalogSummary>("/catalog/summary").catch(() => null),
    ]).then(([prods, arts, st, sum]) => {
      setProducts(prods.slice(0, 6));
      setArtisans(arts.slice(0, 4));
      setStories(st.slice(0, 4));
      setSummary(sum);
      setLoading(false);
    });
  }, []);

  const pillars = [
    {
      icon: Mic,
      title: dict.pillars.p1Title,
      desc: dict.pillars.p1Desc,
      href: `/${locale}/artisan/onboarding`,
      cta: isAr ? "جرّب التسجيل" : "Try Onboarding",
    },
    {
      icon: Sparkles,
      title: dict.pillars.p2Title,
      desc: dict.pillars.p2Desc,
      href: `/${locale}/discover`,
      cta: isAr ? "اسأل المساعد" : "Try AI Discovery",
    },
    {
      icon: QrCode,
      title: dict.pillars.p3Title,
      desc: dict.pillars.p3Desc,
      href: `/${locale}/passport`,
      cta: isAr ? "افتح جواز التراث" : "Open Passport",
    },
    {
      icon: BarChart3,
      title: dict.pillars.p4Title,
      desc: dict.pillars.p4Desc,
      href: `/${locale}/organizer/dashboard`,
      cta: isAr ? "لوحة المنظمين" : "View Analytics",
    },
  ];

  return (
    <div>
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-sand/70 bg-gradient-to-b from-white via-ivory to-ivory">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="min-w-0 lg:col-span-6">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-gold/50 bg-white px-3.5 py-1.5 text-xs font-semibold tracking-wide text-palm shadow-sm">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" />
              <span className="truncate">{dict.hero.eyebrow}</span>
            </div>

            <h1 className="mt-5 font-serif text-4xl font-bold leading-[1.12] tracking-tight text-charcoal sm:text-5xl">
              {dict.hero.title}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-charcoal-muted sm:text-lg">
              {dict.hero.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/discover`} className="btn-primary !px-6 !py-3">
                <Sparkles className="h-4 w-4" />
                <span>{dict.hero.ctaDiscover}</span>
              </Link>
              <Link href={`/${locale}/journey`} className="btn-terracotta !px-6 !py-3">
                <Compass className="h-4 w-4" />
                <span>{isAr ? "خطّط رحلتك الثقافية (رحلة أثر)" : "Plan Cultural Journey"}</span>
              </Link>
              <Link href={`/${locale}/marketplace`} className="btn-secondary !px-5 !py-3">
                <Store className="h-4 w-4 text-palm" />
                <span>{dict.hero.ctaMarketplace}</span>
              </Link>
            </div>

            <div className="mt-7 inline-flex max-w-full items-center gap-2 rounded-xl border border-sand/80 bg-white px-3.5 py-2 text-xs text-charcoal-muted shadow-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-palm" />
              <span className="break-words">{dict.hero.demoBadge}</span>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-sand/80 bg-white p-3 shadow-soft ring-1 ring-gold/20">
              <img
                src="/images/liwa-oasis-hero.png"
                alt="Liwa Oasis date palm groves and terracotta desert dunes"
                className="aspect-[16/11] w-full rounded-2xl object-cover"
              />
              <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-sand/60 bg-ivory px-3 py-2.5">
                  <p className="font-serif text-2xl font-bold text-palm">{summary ? summary.researched_businesses : "12"}</p>
                  <p className="text-[11px] font-medium text-charcoal-muted">
                    {isAr ? "جهة إماراتية موثّقة" : "Verified UAE Sellers"}
                  </p>
                </div>
                <div className="rounded-xl border border-sand/60 bg-ivory px-3 py-2.5">
                  <p className="font-serif text-2xl font-bold text-terracotta">{summary ? summary.verified_products : "71"}</p>
                  <p className="text-[11px] font-medium text-charcoal-muted">
                    {isAr ? "منتجاً موثّق المصدر" : "Source-Verified Listings"}
                  </p>
                </div>
                <div className="rounded-xl border border-sand/60 bg-ivory px-3 py-2.5">
                  <p className="font-serif text-2xl font-bold text-charcoal">{summary ? summary.cultural_stories_count : "7"}</p>
                  <p className="text-[11px] font-medium text-charcoal-muted">
                    {isAr ? "حكايات تراثية موثقة" : "Emirati Craft Stories"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Core Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Phase 2 Flagship Innovations Banner */}
        <div className="mb-14 rounded-3xl border border-gold/60 bg-white p-6 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-terracotta">
                {isAr ? "ابتكارات أثر المتكاملة" : "INTEGRATED COMMUNITY CONTINUITY SUITE"}
              </span>
              <h2 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl">
                {isAr
                  ? "رحلة أثر · ذاكرة أثر · محاكي الأثر الاقتصادي"
                  : "ATHAR Journey · ATHAR Memory · ATHAR Impact"}
              </h2>
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Link
              href={`/${locale}/journey`}
              className="group rounded-2xl border border-sand bg-ivory p-5 transition-all hover:border-palm hover:shadow-card"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-palm">
                {isAr ? "الابتكار الأول" : "INNOVATION A"}
              </span>
              <h3 className="mt-1 font-serif text-xl font-bold text-charcoal group-hover:text-palm">
                {isAr ? "رحلة أثر — مخطط المسار الثقافي" : "ATHAR Journey Planner"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
                {isAr
                  ? "مسار مخصص بالذكاء الاصطناعي يحترم وقتك وميزانيتك ويوازن الظهور بين قرى ليوا ويرتبط بجواز التراث."
                  : "Constrained cultural itinerary optimizer respecting time, AED budget, and village fairness — synced with Heritage Passport."}
              </p>
            </Link>
            <Link
              href={`/${locale}/memory`}
              className="group rounded-2xl border border-sand bg-ivory p-5 transition-all hover:border-terracotta hover:shadow-card"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
                {isAr ? "الابتكار الثاني" : "INNOVATION B"}
              </span>
              <h3 className="mt-1 font-serif text-xl font-bold text-charcoal group-hover:text-terracotta">
                {isAr ? "ذاكرة أثر — وكيل الذاكرة الثقافية" : "ATHAR Memory Agent"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
                {isAr
                  ? "ألبوم رقمي لما بعد المهرجان يقرأ أختامك وحرفييك المحفوظين ويتحقق من التوفر الحالي ليقترح خطوات تواصل حقيقية."
                  : "Post-festival cultural keepsake agent grounded in real DB records, verifying live availability and follow-up opportunities."}
              </p>
            </Link>
            <Link
              href={`/${locale}/organizer/impact`}
              className="group rounded-2xl border border-sand bg-ivory p-5 transition-all hover:border-palm hover:shadow-card"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-palm">
                {isAr ? "الابتكار الثالث" : "INNOVATION C"}
              </span>
              <h3 className="mt-1 font-serif text-xl font-bold text-charcoal group-hover:text-palm">
                {isAr ? "محاكي الأثر الاقتصادي (أثر)" : "ATHAR Impact Simulator"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
                {isAr
                  ? "نموذج شفاف بلا احتساب مزدوج يقارن المهرجان الموسمي بالاستمرارية الرقمية مع تحليل الحساسية."
                  : "Transparent, zero-double-counting scenario simulator comparing festival-only vs. digital continuity with sensitivity analysis."}
              </p>
            </Link>
          </div>
        </div>

        <div className="max-w-3xl">
          <h2 className="font-serif text-3xl font-bold text-charcoal">{dict.pillars.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            {dict.pillars.subtitle}
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.href} className="heritage-card flex flex-col p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-palm/10 text-palm">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-lg font-bold text-charcoal">{p.title}</h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">{p.desc}</p>
                <Link
                  href={p.href}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-palm hover:text-terracotta"
                >
                  <span>{p.cta}</span>
                  <ArrowIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Crafts */}
      <section className="border-y border-sand/70 bg-white/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                {isAr ? "الكتالوج الإماراتي الموثق" : "SOURCE-VERIFIED UAE HERITAGE CATALOG"}
              </span>
              <h2 className="mt-1 font-serif text-3xl font-bold text-charcoal">
                {isAr ? "مختارات موثقة من ليوا وأبوظبي" : "Featured Verified Emirati Listings"}
              </h2>
            </div>
            <Link href={`/${locale}/marketplace`} className="btn-secondary">
              <span>{isAr ? "عرض جميع المنتجات" : "Explore Full Marketplace"}</span>
              <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-sand-light/70" />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((prod) => (
                <ProductCard key={prod.id} product={prod} locale={locale} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Verified UAE Heritage Sellers */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-palm">
              {isAr ? "الدليل الإماراتي الموثق" : "VERIFIED UAE CULTURAL DIRECTORY"}
            </span>
            <h2 className="mt-1 font-serif text-3xl font-bold text-charcoal">
              {isAr ? "مؤسسات ومتاجر تراثية إماراتية موثّقة" : "Documented UAE Heritage Sellers & Institutions"}
            </h2>
          </div>
          <Link href={`/${locale}/artisans`} className="btn-secondary">
            <Compass className="h-4 w-4 text-palm" />
            <span>{isAr ? "عرض الدليل الكامل" : "All Sellers & Artisans"}</span>
          </Link>
        </div>

        <div className="mt-8 grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {artisans.map((art) => (
            <Link
              key={art.id}
              href={`/${locale}/artisans/${art.slug}`}
              className="heritage-card group flex min-w-0 flex-col p-5"
            >
              <div className="flex items-center gap-3">
                <SellerEmblem
                  avatarUrl={art.avatar_url}
                  name={localizedField(locale, art.business_name_en, art.business_name_ar)}
                  region={art.region || art.village}
                  isPublicVerified={art.listing_type === "source_verified_public"}
                  locale={locale}
                  size="avatar"
                />
                <div className="min-w-0">
                  <h3 className="truncate font-serif text-base font-bold text-charcoal group-hover:text-palm">
                    {localizedField(locale, art.business_name_en, art.business_name_ar)}
                  </h3>
                  <p className="truncate text-xs text-terracotta">
                    {localizedField(locale, art.craft_specialty_en, art.craft_specialty_ar)}
                  </p>
                </div>
              </div>
              <p className="mt-3 line-clamp-3 flex-1 text-xs leading-relaxed text-charcoal-muted">
                {localizedField(locale, art.bio_en, art.bio_ar)}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3 text-[11px] font-medium text-charcoal-muted">
                <span className="truncate">{art.region || art.village}</span>
                <span className="shrink-0 font-semibold text-palm">
                  {art.product_count} {isAr ? "منتج" : "items"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Emirati Cultural Heritage Storytelling (Strictly Separated from Individual Product Claims) */}
      {stories.length > 0 && (
        <section className="border-t border-sand/70 bg-white/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-palm">
                  <BookOpen className="h-3.5 w-3.5 text-gold" />
                  <span>{isAr ? "حكايات الحرف الإماراتية" : "EMIRATI HERITAGE STORYTELLING"}</span>
                </span>
                <h2 className="mt-1 font-serif text-3xl font-bold text-charcoal">
                  {isAr ? "تقاليد الحرف من ليوا إلى أبوظبي" : "Living Craft Traditions of the UAE"}
                </h2>
                <p className="mt-1 max-w-2xl text-xs text-charcoal-muted">
                  {isAr
                    ? "قصص ثقافية عامة مستندة إلى مصادر اليونسكو ودائرة الثقافة والسياحة بأبوظبي، ومفصولة عن مواصفات كل منتج."
                    : "Researched cultural context sourced from UNESCO Intangible Cultural Heritage and DCT Abu Dhabi — kept distinct from individual product claims."}
                </p>
              </div>
            </div>

            <div className="mt-8 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {stories.map((st) => (
                <article key={st.id} className="heritage-card flex min-w-0 flex-col overflow-hidden">
                  <div className="aspect-[16/10] w-full shrink-0 overflow-hidden bg-ivory">
                    <img
                      src={resolveMediaUrl(st.image_url)}
                      alt={localizedField(locale, st.title_en, st.title_ar)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-terracotta">
                      {localizedField(locale, st.subtitle_en, st.subtitle_ar)}
                    </p>
                    <h3 className="mt-1 font-serif text-base font-bold text-charcoal">
                      {localizedField(locale, st.title_en, st.title_ar)}
                    </h3>
                    <p className="mt-2 line-clamp-4 flex-1 text-xs leading-relaxed text-charcoal-muted">
                      {localizedField(locale, st.story_en, st.story_ar)}
                    </p>
                    {st.source_url && (
                      <a
                        href={st.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex max-w-full items-center gap-1 text-[11px] font-semibold text-palm hover:underline"
                      >
                        <span className="min-w-0 truncate">{st.source_name}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
