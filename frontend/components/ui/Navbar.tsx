"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Compass,
  Globe,
  Heart,
  LogOut,
  Menu,
  MessageSquare,
  QrCode,
  Sparkles,
  Store,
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

  const otherLocale: Locale = locale === "ar" ? "en" : "ar";
  const switchedPath = pathname.replace(/^\/(en|ar)/, `/${otherLocale}`);

  const navLinks = [
    { href: `/${locale}/discover`, label: dict.nav.discover, icon: Sparkles },
    { href: `/${locale}/marketplace`, label: dict.nav.marketplace, icon: Store },
    { href: `/${locale}/artisans`, label: dict.nav.artisans, icon: Compass },
    { href: `/${locale}/passport`, label: dict.nav.passport, icon: QrCode },
    { href: `/${locale}/favorites`, label: dict.nav.favorites, icon: Heart },
    { href: `/${locale}/inquiries`, label: dict.nav.inquiries, icon: MessageSquare },
  ];

  const roleLinks = [
    ...(user?.role === "artisan" || !user
      ? [
          { href: `/${locale}/artisan/onboarding`, label: dict.nav.onboarding },
          { href: `/${locale}/artisan/dashboard`, label: dict.nav.artisanPortal },
        ]
      : []),
    ...(user?.role === "organizer" || !user
      ? [{ href: `/${locale}/organizer/dashboard`, label: dict.nav.organizer }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-sand/70 bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href={`/${locale}`} className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-palm text-ivory shadow-sm transition-transform group-hover:scale-105">
            <span className="font-serif text-lg font-bold">أ</span>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-lg font-bold text-charcoal">ATHAR AI</span>
              <span className="text-gold">|</span>
              <span className="font-serif text-lg font-bold text-palm">أثر</span>
            </div>
            <p className="hidden text-[11px] text-charcoal-muted sm:block">
              {locale === "ar" ? "واحة ليوا · الظفرة" : "Liwa Oasis · Al Dhafra"}
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Primary Navigation">
          {navLinks.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-palm text-ivory"
                    : "text-charcoal hover:bg-sand-light/80 hover:text-palm"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 lg:flex">
            {roleLinks.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-dark/70 bg-white px-2.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:bg-sand-light"
            aria-label="Switch Language"
          >
            <Globe className="h-3.5 w-3.5 text-palm" />
            <span>{dict.nav.switchLang}</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setOpenAuthModal(true)}
                className="hidden items-center gap-1.5 rounded-lg border border-palm/25 bg-palm/10 px-2.5 py-1.5 text-xs font-medium text-palm sm:inline-flex"
                title={user.email}
              >
                <UserCircle className="h-4 w-4" />
                <span className="max-w-[110px] truncate">{user.full_name.split(" (")[0]}</span>
                <span className="rounded bg-palm px-1.5 py-0.5 text-[10px] uppercase text-ivory">
                  {user.role}
                </span>
              </button>
              <button
                onClick={logout}
                className="inline-flex items-center justify-center rounded-lg border border-sand-dark/60 bg-white p-1.5 text-charcoal hover:bg-sand-light"
                title={dict.nav.signOut}
                aria-label={dict.nav.signOut}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setOpenAuthModal(true)}
              className="btn-primary !px-3.5 !py-1.5 !text-xs"
            >
              <UserCircle className="h-4 w-4" />
              <span>{dict.nav.signIn}</span>
            </button>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex items-center justify-center rounded-lg border border-sand-dark/60 bg-white p-2 text-charcoal xl:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-sand/60 bg-ivory px-4 pb-5 pt-3 xl:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl border border-sand/60 bg-white px-3 py-2.5 text-sm font-medium text-charcoal"
                >
                  <Icon className="h-4 w-4 text-palm" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-sand/60 pt-3">
            <Link
              href={`/${locale}/artisan/onboarding`}
              onClick={() => setMobileOpen(false)}
              className="btn-secondary !py-2 !text-xs"
            >
              {dict.nav.onboarding}
            </Link>
            <Link
              href={`/${locale}/artisan/dashboard`}
              onClick={() => setMobileOpen(false)}
              className="btn-secondary !py-2 !text-xs"
            >
              {dict.nav.artisanPortal}
            </Link>
            <Link
              href={`/${locale}/organizer/dashboard`}
              onClick={() => setMobileOpen(false)}
              className="btn-secondary !py-2 !text-xs"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>{dict.nav.organizer}</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
