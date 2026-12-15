"use client";

import React from "react";
import { Landmark, ShieldCheck } from "lucide-react";
import { resolveMediaUrl } from "@/lib/api";
import { Locale } from "@/lib/i18n";

interface SellerEmblemProps {
  avatarUrl?: string | null;
  name: string;
  region?: string;
  isPublicVerified?: boolean;
  locale: Locale;
  size?: "banner" | "avatar";
}

function getInitials(name: string): string {
  const cleaned = name.replace(/[—–\-()]/g, " ").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AE";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function SellerEmblem({
  avatarUrl,
  name,
  region,
  isPublicVerified = false,
  locale,
  size = "banner",
}: SellerEmblemProps) {
  const isAr = locale === "ar";
  const useEmblem = !avatarUrl || avatarUrl.startsWith("placeholder://");

  if (!useEmblem) {
    return (
      <img
        src={resolveMediaUrl(avatarUrl)}
        alt={name}
        className={
          size === "avatar"
            ? "h-14 w-14 shrink-0 rounded-xl border border-sand object-cover"
            : "h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        }
      />
    );
  }

  const initials = getInitials(name);

  if (size === "avatar") {
    return (
      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-gold/50 bg-gradient-to-br from-palm to-[#16382A] text-ivory shadow-sm">
        <span className="font-serif text-base font-bold tracking-wide text-gold-light">{initials}</span>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-palm via-[#1B4232] to-[#132F23] px-5 text-center text-ivory">
      <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-gold/30" />
      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/50 bg-white/10 font-serif text-lg font-bold text-gold-light backdrop-blur-sm">
        {initials}
      </div>
      <p className="relative z-10 mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-sand-light/95">
        {isPublicVerified ? (
          <ShieldCheck className="h-3.5 w-3.5 text-gold" />
        ) : (
          <Landmark className="h-3.5 w-3.5 text-gold" />
        )}
        <span className="truncate">
          {region || (isAr ? "الإمارات العربية المتحدة" : "United Arab Emirates")}
        </span>
      </p>
    </div>
  );
}
