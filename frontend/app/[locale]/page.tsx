"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Compass,
  Mic,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { apiFetch, Artisan, Product, resolveMediaUrl } from "@/lib/api";
import { getDictionary, Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { ProductCard } from "@/components/marketplace/ProductCard";

export default function HomePage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const isAr = locale === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [products, setProducts] = useState<Product[]>([]);
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<Product[]>("/products?availability=available").catch(() => []),
      apiFetch<Artisan[]>("/artisans").catch(() => []),
    ]).then(([prods, arts]) => {
      setProducts(prods.slice(0, 6));
      setArtisans(arts.slice(0, 4));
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
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-white px-3.5 py-1.5 text-xs font-semibold tracking-wide text-palm shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span>{dict.hero.eyebrow}</span>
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

            <div className="mt-7 inline-flex items-center gap-2 rounded-xl border border-sand/80 bg-white px-3.5 py-2 text-xs text-charcoal-muted shadow-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-palm" />
              <span>{dict.hero.demoBadge}</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-sand/80 bg-white p-3 shadow-soft ring-1 ring-gold/20">
              <img
                src="/images/liwa-oasis-hero.png"
                alt="Liwa Oasis date palm groves and terracotta desert dunes"
                className="aspect-[16/11] w-full rounded-2xl object-cover"
              />
              <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-sand/60 bg-ivory px-3 py-2.5">
                  <p className="font-serif text-2xl font-bold text-palm">{artisans.length ? "10+" : "—"}</p>
                  <p className="text-[11px] font-medium text-charcoal-muted">
                    {isAr ? "ورش حرفية في ليوا" : "Liwa Craft Workshops"}
                  </p>
                </div>
                <div className="rounded-xl border border-sand/60 bg-ivory px-3 py-2.5">
                  <p className="font-serif text-2xl font-bold text-terracotta">32+</p>
                  <p className="text-[11px] font-medium text-charcoal-muted">
                    {isAr ? "منتجاً ثنائي اللغة" : "Bilingual Craft Pieces"}
                  </p>
                </div>
                <div className="rounded-xl border border-sand/60 bg-ivory px-3 py-2.5">
                  <p className="font-serif text-2xl font-bold text-charcoal">100%</p>
                  <p className="text-[11px] font-medium text-charcoal-muted">
                    {isAr ? "تأكيد بشري قبل النشر" : "Human-Confirmed AI"}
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
                {isAr ? "سوق تراث ليوا" : "LIWA CRAFT CATALOG"}
              </span>
              <h2 className="mt-1 font-serif text-3xl font-bold text-charcoal">
                {isAr ? "مختارات من حرفيي الواحة" : "Featured Handcrafted Pieces"}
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

      {/* Featured Liwa Artisans */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-palm">
              {isAr ? "ما بعد المهرجان" : "BEYOND THE FESTIVAL"}
            </span>
            <h2 className="mt-1 font-serif text-3xl font-bold text-charcoal">
              {isAr ? "تعرّف على ورش واحة ليوا" : "Persistent Digital Storefronts in Liwa"}
            </h2>
          </div>
          <Link href={`/${locale}/artisans`} className="btn-secondary">
            <Compass className="h-4 w-4 text-palm" />
            <span>{isAr ? "دليل الحرفيين" : "All Artisans"}</span>
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {artisans.map((art) => (
            <Link
              key={art.id}
              href={`/${locale}/artisans/${art.slug}`}
              className="heritage-card group flex flex-col p-5"
            >
              <div className="flex items-center gap-3">
                <img
                  src={resolveMediaUrl(art.avatar_url)}
                  alt={localizedField(locale, art.business_name_en, art.business_name_ar)}
                  className="h-14 w-14 rounded-xl border border-sand object-cover"
                />
                <div className="min-w-0">
                  <h3 className="truncate font-serif text-base font-bold text-charcoal group-hover:text-palm">
                    {localizedField(locale, art.business_name_en, art.business_name_ar)}
                  </h3>
                  <p className="text-xs text-terracotta">
                    {localizedField(locale, art.craft_specialty_en, art.craft_specialty_ar)}
                  </p>
                </div>
              </div>
              <p className="mt-3 line-clamp-3 flex-1 text-xs leading-relaxed text-charcoal-muted">
                {localizedField(locale, art.bio_en, art.bio_ar)}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-sand/60 pt-3 text-[11px] font-medium text-charcoal-muted">
                <span>{art.village}, Liwa</span>
                <span className="font-mono text-palm">{art.short_code}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
