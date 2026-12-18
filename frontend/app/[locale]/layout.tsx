import React from "react";
import Link from "next/link";
import { getDictionary, isRTL, normalizeLocale } from "@/lib/i18n";
import { Navbar } from "@/components/ui/Navbar";
import { AuthModal } from "@/components/ui/AuthModal";
import { BackendWakeBanner } from "@/components/ui/BackendWakeBanner";
import { ScrollToTopOnRoute } from "@/components/ScrollToTopOnRoute";

export default function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const locale = normalizeLocale(params.locale);
  const dict = getDictionary(locale);
  const rtl = isRTL(locale);

  return (
    <div dir={rtl ? "rtl" : "ltr"} lang={locale} className="flex min-h-screen flex-col bg-ivory scroll-pt-24">
      <ScrollToTopOnRoute />
      <Navbar locale={locale} />
      <BackendWakeBanner locale={locale} />
      <AuthModal locale={locale} />
      <main className="flex-1 scroll-mt-20">{children}</main>
      <footer className="mt-16 border-t border-sand/80 bg-charcoal text-ivory">
        <div className="liwa-pattern-strip h-2 w-full" />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-2xl font-bold tracking-tight text-ivory">ATHAR AI</span>
                <span className="text-gold">|</span>
                <span className="font-serif text-2xl text-gold-light">أثر</span>
              </div>
              <p className="mt-2 text-sm text-sand-light/90">{dict.brand.tagline}</p>
              <p className="mt-1 text-xs text-sand/70">{dict.brand.region}</p>
            </div>
            <div className="text-sm text-sand-light/85">
              <p>{dict.footer.mission}</p>
              <Link
                href={`/${locale}/feedback`}
                className="mt-3 inline-flex items-center rounded-lg border border-gold/50 px-3 py-1.5 text-xs font-semibold text-gold-light hover:bg-white/10"
              >
                {locale === "ar" ? "شارك بتقييمك (استبيان اختبار حقيقي)" : "Real Participant Validation Feedback"}
              </Link>
            </div>
            <div className="rounded-xl border border-sand/20 bg-white/5 p-4 text-xs leading-relaxed text-sand-light/80">
              <p className="font-semibold text-gold-light">
                {locale === "ar" ? "شفافية البيانات التجريبية" : "Demo Data Transparency"}
              </p>
              <p className="mt-1">{dict.footer.disclaimer}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
