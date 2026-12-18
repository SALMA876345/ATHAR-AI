"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Locale } from "@/lib/i18n";

export function BackendWakeBanner({ locale }: { locale: Locale }) {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ waking?: boolean }>).detail;
      setWaking(Boolean(detail?.waking));
    };
    window.addEventListener("athar:backend-wake", handler);
    return () => window.removeEventListener("athar:backend-wake", handler);
  }, []);

  if (!waking) return null;

  const isAr = locale === "ar";
  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-gold/40 bg-palm text-ivory"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 px-4 py-2 text-xs sm:text-sm">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-gold-light" />
        <span>
          {isAr
            ? "جارٍ تشغيل محرك أثر الذكي على الاستضافة السحابية المجانية (قد يستغرق ٣٠–٥٠ ثانية في أول زيارة بعد السكون). سيتم تحميل البيانات تلقائياً..."
            : "Waking up ATHAR AI Heritage Engine on free cloud hosting (~30–50s after inactivity). Live data will load automatically..."}
        </span>
      </div>
    </div>
  );
}
