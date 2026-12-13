"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookHeart,
  Compass,
  Globe,
  Heart,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  QrCode,
  Sparkles,
  Store,
  TrendingUp,
  UserCircle,
  X,
} from "lucide-react";
import { getDictionary, Locale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

export function Navbar({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const pathname = usePathname() || `/${locale}`;
  const { user, logout, setOpenAuthModal } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAr = locale === "ar";

  const otherLocale: Locale = isAr ? "en" : "ar";
  const switchedPath = pathname.replace(/^\/(en|ar)/, `/${otherLocale}`);

  const navLinks = [
    { href: `/${locale}/discover`, label: isAr ? "الاكتشاف" : "Discover", icon: Sparkles },
    { href: `/${locale}/journey`, label: isAr ? "رحلة أثر" : "Journey", icon: Map },
    { href: `/${locale}/marketplace`, label: isAr ? "السوق" : "Marketplace", icon: Store },
    { href: `/${locale}/artisans`, label: dict.nav.artisans, icon: Compass },
    { href: `/${locale}/passport`, label: isAr ? "الجواز" : "Passport", icon: QrCode },
    { href: `/${locale}/memory`, label: isAr ? "الذاكرة" : "Memory", icon: BookHeart },
    { href: `/${locale}/favorites`, label: dict.nav.favorites, icon: Heart },
    { href: `/${locale}/inquiries`, label: dict.nav.inquiries, icon: MessageSquare },
  ];

  const roleLinks = [
    ...(user?.role === "artisan" || !user
      ? [
          { href: `/${locale}/artisan/onboarding`, label: isAr ? "أضف حرفة" : "List Craft" },
          { href: `/${locale}/artisan/dashboard`, label: isAr ? "بوابة الحرفي" : "Studio" },
        ]
      : []),
    ...(user?.role === "organizer" || !user
      ? [
          { href: `/${locale}/organizer/dashboard`, label: isAr ? "المنظمون" : "Organizer" },
        ]
      : []),
    { href: `/${locale}/organizer/impact`, label: isAr ? "محاكي الأثر" : "Impact" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-sand/80 bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 px-2.5 py-2.5 sm:gap-2 sm:px-5 lg:px-6">
        <Link href={`/${locale}`} className="group flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-palm text-ivory shadow-sm transition-transform group-hover:scale-105 sm:h-9 sm:w-9">
            <span className="font-serif text-base font-bold sm:text-lg">أ</span>
          </div>
          <div className="leading-tight whitespace-nowrap">
            <div className="flex items-center gap-1">
              <span className="font-serif text-sm font-bold text-charcoal sm:text-lg">ATHAR AI</span>
              <span className="text-gold">|</span>
              <span className="font-serif text-sm font-bold text-palm sm:text-lg">أثر</span>
            </div>
            <p className="hidden text-[11px] text-charcoal-muted sm:block">
              {isAr ? "واحة ليوا · الظفرة" : "Liwa Oasis · Al Dhafra"}
            </p>
          </div>
        </Link>

        {/* Desktop Nav (1280px+ single-line) */}
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Primary Navigation">
          {navLinks.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-palm text-ivory"
                    : "text-charcoal hover:bg-sand-light/80 hover:text-palm"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden items-center gap-1 lg:flex">
            {roleLinks.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? "border-terracotta bg-terracotta text-ivory"
                      : "border-sand-dark/60 bg-white text-charcoal hover:border-palm hover:text-palm"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <Link
            href={switchedPath}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-sand-dark/70 bg-white px-2.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:bg-sand-light"
          >
            <Globe className="h-3.5 w-3.5 shrink-0 text-palm" />
            <span>{dict.nav.switchLang}</span>
          </Link>

          {user ? (
            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <button
                onClick={() => setOpenAuthModal(true)}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-palm/25 bg-palm/10 px-2 py-1.5 text-xs font-medium text-palm sm:px-2.5"
                title={user.email}
                aria-label={isAr ? "تبديل الحساب" : "Switch Account"}
              >
                <UserCircle className="h-4 w-4 shrink-0" />
                <span className="hidden max-w-[92px] truncate sm:inline">{user.full_name.split(" (")[0]}</span>
                <span className="hidden rounded bg-palm px-1.5 py-0.5 text-[10px] uppercase text-ivory sm:inline">
                  {user.role}
                </span>
              </button>
              <button
                onClick={logout}
                className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-sand-dark/60 bg-white p-1.5 text-charcoal hover:bg-sand-light sm:p-2"
                title={dict.nav.signOut}
                aria-label={dict.nav.signOut}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setOpenAuthModal(true)}
              className="btn-primary !min-h-[36px] shrink-0 whitespace-nowrap !px-3 !py-1.5 !text-xs"
            >
              <UserCircle className="h-4 w-4 shrink-0" />
              <span>{dict.nav.signIn}</span>
            </button>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-sand-dark/60 bg-white p-2 text-charcoal lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Laptop Secondary Nav Bar (1024px–1279px so 150%-scaled Windows laptops never lose primary nav) */}
      <nav
        className="hidden border-t border-sand/60 bg-sand-light/35 px-4 py-1.5 lg:flex xl:hidden"
        aria-label="Laptop Primary Navigation"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-1">
          {navLinks.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-palm text-ivory"
                    : "text-charcoal hover:bg-white/80 hover:text-palm"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-sand/60 bg-ivory px-4 pb-5 pt-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-sand/60 bg-white px-3 py-2.5 text-sm font-medium text-charcoal"
                >
                  <Icon className="h-4 w-4 text-palm" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
          {roleLinks.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-sand/60 pt-3">
              {roleLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary !min-h-[40px] !py-2 !text-xs"
                >
                  {item.href.includes("impact") ? (
                    <TrendingUp className="h-3.5 w-3.5 text-terracotta" />
                  ) : item.href.includes("organizer") ? (
                    <BarChart3 className="h-3.5 w-3.5 text-palm" />
                  ) : null}
                  <span>{item.label}</span>
                </Link>
              ))}
              <Link
                href={`/${locale}/feedback`}
                onClick={() => setMobileOpen(false)}
                className="btn-secondary !min-h-[40px] !py-2 !text-xs"
              >
                <span>{isAr ? "تقييم المستخدمين" : "Feedback"}</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
