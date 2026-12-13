"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookHeart,
  ChevronDown,
  Compass,
  Globe,
  Heart,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  PlusCircle,
  QrCode,
  Sparkles,
  Store,
  TrendingUp,
  UserCircle,
  Wrench,
  X,
} from "lucide-react";
import { getDictionary, Locale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

interface DropdownItem {
  href: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  id: string;
  label: string;
  items: DropdownItem[];
}

export function Navbar({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const pathname = usePathname() || `/${locale}`;
  const { user, logout, setOpenAuthModal } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const isAr = locale === "ar";

  const otherLocale: Locale = isAr ? "en" : "ar";
  const switchedPath = pathname.replace(/^\/(en|ar)/, `/${otherLocale}`);

  // Close dropdowns on route change, outside click, or Escape
  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const exploreItems: DropdownItem[] = [
    {
      href: `/${locale}/discover`,
      label: isAr ? "الاكتشاف الذكي" : "AI Discovery",
      desc: isAr ? "بحث طبيعي بالعربية والإنجليزية مع قيود ميزانية صارمة" : "Natural bilingual search with hard AED budget guardrails",
      icon: Sparkles,
    },
    {
      href: `/${locale}/journey`,
      label: isAr ? "رحلة أثر الثقافية" : "Cultural Journey Planner",
      desc: isAr ? "مسار مخصص لورش ليوا وفق وقتك وميزانيتك" : "Personalized Liwa craft trail optimized for time & budget",
      icon: Map,
    },
    {
      href: `/${locale}/marketplace`,
      label: isAr ? "السوق التراثي" : "Heritage Marketplace",
      desc: isAr ? "تصفح الحرف اليدوية الإماراتية الأصيلة" : "Browse authentic Emirati handicrafts from Liwa",
      icon: Store,
    },
    {
      href: `/${locale}/artisans`,
      label: isAr ? "دليل الحرفيين" : "Liwa Artisans",
      desc: isAr ? "متاجر رقمية دائمة لورش واحة ليوا" : "Persistent digital storefronts across Al Dhafra villages",
      icon: Compass,
    },
  ];

  const heritageItems: DropdownItem[] = [
    {
      href: `/${locale}/passport`,
      label: isAr ? "جواز التراث الرقمي" : "Heritage Passport",
      desc: isAr ? "اجمع أختام القرى عبر رموز QR للأجنحة" : "Collect village craft stamps via booth QR codes",
      icon: QrCode,
    },
    {
      href: `/${locale}/memory`,
      label: isAr ? "ذاكرة أثر" : "ATHAR Memory",
      desc: isAr ? "ألبوم اكتشافك وتوصيات المتابعة بعد المهرجان" : "Post-festival keepsake album & availability follow-ups",
      icon: BookHeart,
    },
    {
      href: `/${locale}/favorites`,
      label: isAr ? "المحفوظات" : "Saved Crafts & Artisans",
      desc: isAr ? "عد إلى الحرفيين والقطع التي حفظتها" : "Revisit your saved Liwa artisans and pieces",
      icon: Heart,
    },
    {
      href: `/${locale}/inquiries`,
      label: isAr ? "الاستفسارات" : "Purchase Inquiries",
      desc: isAr ? "تتبع استفساراتك وردود الحرفيين" : "Track direct purchase inquiries and replies",
      icon: MessageSquare,
    },
  ];

  const artisanItems: DropdownItem[] = [
    {
      href: `/${locale}/artisan/onboarding`,
      label: isAr ? "أضف حرفة جديدة" : "Onboard a Craft",
      desc: isAr ? "إنشاء مسودة ثنائية اللغة بتأكيد الحرفي" : "Guided bilingual listing with human confirmation",
      icon: PlusCircle,
    },
    {
      href: `/${locale}/artisan/dashboard`,
      label: isAr ? "بوابة الحرفي ووكيل الفرص" : "Artisan Studio & Agent",
      desc: isAr ? "إدارة المتجر والردود ووكيل الفرص الذكي" : "Manage catalog, inquiries & Opportunity Agent",
      icon: Wrench,
    },
  ];

  const organizerItems: DropdownItem[] = [
    ...(user?.role === "organizer" || !user
      ? [
          {
            href: `/${locale}/organizer/dashboard`,
            label: isAr ? "لوحة تحليلات المنظمين" : "Organizer Analytics",
            desc: isAr ? "الأحداث الحية المسجلة وعدالة الظهور (Gini)" : "Real recorded telemetry & artisan exposure Gini",
            icon: BarChart3,
          },
        ]
      : []),
    {
      href: `/${locale}/organizer/impact`,
      label: isAr ? "محاكي الأثر الاقتصادي" : "Impact Simulator",
      desc: isAr ? "نمذجة سيناريوهات افتراضية وتحليل الحساسية" : "Hypothetical Scenario A vs. B economic modeling",
      icon: TrendingUp,
    },
  ];

  const navGroups: NavGroup[] = [
    { id: "explore", label: isAr ? "استكشف" : "Explore", items: exploreItems },
    { id: "heritage", label: isAr ? "تراثي" : "My Heritage", items: heritageItems },
    ...(user?.role !== "visitor"
      ? [{ id: "artisan", label: isAr ? "للحرفيين" : "Artisan Hub", items: artisanItems }]
      : []),
    ...(user?.role === "organizer" || !user
      ? [{ id: "organizer", label: isAr ? "للمنظمين" : "Organizer", items: organizerItems }]
      : []),
  ];

  const isGroupActive = (items: DropdownItem[]) =>
    items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-sand/80 bg-white/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-3 sm:gap-3 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link href={`/${locale}`} className="group flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-palm text-ivory shadow-sm ring-1 ring-gold/40 transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-9">
            <span className="font-serif text-base font-bold sm:text-lg">أ</span>
          </div>
          <div className="whitespace-nowrap leading-tight">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="font-serif text-sm font-bold tracking-tight text-charcoal sm:text-lg">
                ATHAR AI
              </span>
              <span className="text-gold">|</span>
              <span className="font-serif text-sm font-bold text-palm sm:text-lg">أثر</span>
            </div>
            <p className="hidden text-[11px] font-medium tracking-wide text-charcoal-muted sm:block">
              {isAr ? "واحة ليوا · الظفرة" : "Liwa Oasis · Al Dhafra"}
            </p>
          </div>
        </Link>

        {/* Clean Desktop Navigation with Logical Dropdowns (lg: 1024px+) */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
          {navGroups.map((group) => {
            const open = openMenu === group.id;
            const active = isGroupActive(group.items);
            return (
              <div key={group.id} className="relative">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={() => setOpenMenu(open ? null : group.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active || open
                      ? "bg-palm/10 text-palm"
                      : "text-charcoal hover:bg-ivory hover:text-palm"
                  }`}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                  />
                </button>

                {open && (
                  <div
                    role="menu"
                    className="absolute top-full z-50 mt-2 w-80 rounded-2xl border border-sand bg-white p-2 shadow-xl ring-1 ring-charcoal/5 ltr:left-0 rtl:right-0"
                  >
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const itemActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            onClick={() => setOpenMenu(null)}
                            className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                              itemActive
                                ? "bg-palm/10 text-palm"
                                : "text-charcoal hover:bg-ivory"
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                itemActive ? "bg-palm text-ivory" : "bg-ivory text-palm"
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold leading-snug">{item.label}</span>
                              <span className="mt-0.5 block text-xs leading-snug text-charcoal-muted">
                                {item.desc}
                              </span>
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* When signed in as Visitor, keep Impact Simulator directly reachable */}
          {user?.role === "visitor" && (
            <Link
              href={`/${locale}/organizer/impact`}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                pathname.startsWith(`/${locale}/organizer/impact`)
                  ? "bg-palm/10 text-palm"
                  : "text-charcoal hover:bg-ivory hover:text-palm"
              }`}
            >
              <TrendingUp className="h-4 w-4 text-terracotta" />
              <span>{isAr ? "محاكي الأثر" : "Impact"}</span>
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href={switchedPath}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-sand-dark/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:border-palm/50 hover:bg-ivory hover:text-palm sm:min-h-[38px] sm:gap-1.5 sm:px-3"
          >
            <Globe className="h-3.5 w-3.5 shrink-0 text-palm" />
            <span>{dict.nav.switchLang}</span>
          </Link>

          {user ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOpenAuthModal(true)}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-palm/25 bg-palm/5 px-2.5 py-1.5 text-xs font-semibold text-palm transition-colors hover:bg-palm/10 sm:px-3"
                title={user.email}
                aria-label={isAr ? "تبديل الحساب" : "Switch Account"}
              >
                <UserCircle className="h-4 w-4 shrink-0" />
                <span className="hidden max-w-[105px] truncate sm:inline">
                  {user.full_name.split(" (")[0]}
                </span>
                <span className="hidden rounded-md bg-palm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ivory sm:inline">
                  {user.role}
                </span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-sand-dark/70 bg-white p-2 text-charcoal transition-colors hover:bg-ivory hover:text-terracotta"
                title={dict.nav.signOut}
                aria-label={dict.nav.signOut}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpenAuthModal(true)}
              className="btn-primary !min-h-[36px] shrink-0 whitespace-nowrap !px-2.5 !py-1.5 !text-xs sm:!min-h-[38px] sm:!px-4"
            >
              <UserCircle className="h-4 w-4 shrink-0" />
              <span>{dict.nav.signIn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-sand-dark/70 bg-white p-2 text-charcoal lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (< 1024px) */}
      {mobileOpen && (
        <div className="max-h-[82vh] overflow-y-auto border-t border-sand/70 bg-ivory px-4 pb-6 pt-4 shadow-lg lg:hidden">
          <div className="space-y-5">
            {navGroups.map((group) => (
              <div key={group.id}>
                <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-palm">
                  {group.label}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-[46px] items-center gap-3 rounded-xl border border-sand/80 bg-white px-3.5 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:border-palm"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-palm" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex flex-wrap gap-2 border-t border-sand/70 pt-3">
              {user?.role === "visitor" && (
                <Link
                  href={`/${locale}/organizer/impact`}
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary !min-h-[40px] !py-2 !text-xs"
                >
                  <TrendingUp className="h-3.5 w-3.5 text-terracotta" />
                  <span>{isAr ? "محاكي الأثر" : "Impact Simulator"}</span>
                </Link>
              )}
              <Link
                href={`/${locale}/feedback`}
                onClick={() => setMobileOpen(false)}
                className="btn-secondary !min-h-[40px] !py-2 !text-xs"
              >
                <span>{isAr ? "تقييم المستخدمين" : "Participant Feedback"}</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
