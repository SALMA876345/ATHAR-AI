"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Info, MapPin, QrCode, ScanLine, ShieldCheck, Sparkles } from "lucide-react";
import { apiFetch, Artisan, HeritagePassport } from "@/lib/api";
import { Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

export default function PassportPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, loading: authLoading, setOpenAuthModal } = useAuth();

  const [passport, setPassport] = useState<HeritagePassport | null>(null);
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [codeInput, setCodeInput] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "dup" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (authLoading) return;
    const arts = await apiFetch<Artisan[]>("/artisans").catch(() => []);
    setArtisans(arts);
    if (user) {
      const p = await apiFetch<HeritagePassport>("/passport/me").catch(() => null);
      setPassport(p);
    } else {
      setPassport(null);
    }
  }, [user, authLoading]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCollect = async (code: string, method: "qr_scan_demo" | "manual_code_entry") => {
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    if (!code.trim()) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{
        already_collected: boolean;
        message_en: string;
        message_ar: string;
        passport: HeritagePassport;
      }>("/passport/collect", {
        method: "POST",
        body: JSON.stringify({ code: code.trim(), verification_method: method }),
      });
      setPassport(res.passport);
      setCodeInput("");
      setStatusMsg({
        type: res.already_collected ? "dup" : "ok",
        text: isAr ? res.message_ar : res.message_en,
      });
    } catch (e: unknown) {
      setStatusMsg({
        type: "err",
        text: e instanceof Error ? e.message : "Could not validate stamp code",
      });
    } finally {
      setBusy(false);
    }
  };

  // Auto-handle ?scan=TOKEN links if arriving from a real QR code scan
  useEffect(() => {
    if (typeof window === "undefined" || !user) return;
    const sp = new URLSearchParams(window.location.search);
    const scanParam = sp.get("scan");
    if (scanParam) {
      handleCollect(scanParam, "qr_scan_demo");
      window.history.replaceState({}, "", `/${locale}/passport`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, locale]);

  const collectedIds = new Set((passport?.stamps || []).map((s) => s.artisan_id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Passport Cover Header */}
      <div className="overflow-hidden rounded-3xl border border-gold/60 bg-palm text-ivory shadow-soft">
        <div className="liwa-pattern-strip h-2 w-full" />
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-gold-light">
              <Award className="h-3.5 w-3.5" />
              {isAr ? "جواز التراث الرقمي لواحة ليوا" : "DIGITAL HERITAGE PASSPORT"}
            </span>
            <h1 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">
              {isAr ? "جواز استكشاف حرفيي ليوا" : "Liwa Heritage Explorer Passport"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-sand-light/90">
              {isAr
                ? "امسح رموز QR لدى أجنحة الحرفيين في المهرجان لجمع أختام القرى والاحتفاظ برابط مباشر لمتاجرهم طوال العام."
                : "Scan artisan booth QR codes during the festival to collect village craft stamps and keep permanent links to their storefronts year-round."}
            </p>
          </div>

          <div className="flex flex-col justify-center rounded-2xl border border-white/20 bg-white/10 p-5 lg:col-span-4">
            {user && passport ? (
              <>
                <p className="text-xs uppercase tracking-wider text-gold-light">
                  {isAr ? "رقم الجواز" : "PASSPORT ID"}
                </p>
                <p className="mt-1 font-mono text-lg font-bold">{passport.passport_code}</p>
                <div className="mt-4">
                  <div className="flex justify-between text-xs">
                    <span>{isAr ? "تقدم الاستكشاف" : "Discovery Progress"}</span>
                    <span>
                      {passport.stamps_count} / {passport.total_artisans_available} ({passport.progress_percent}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
                    <div
                      className="h-full rounded-full bg-gold transition-all duration-500"
                      style={{ width: `${Math.max(passport.progress_percent, 4)}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center">
                <p className="text-sm font-medium text-ivory">
                  {isAr ? "سجّل الدخول لتفعيل جوازك التراثي" : "Sign in to activate your Heritage Passport"}
                </p>
                <button
                  onClick={() => setOpenAuthModal(true)}
                  className="mt-3 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-charcoal hover:bg-gold-light"
                >
                  {isAr ? "دخول سريع (حساب زائر تجريبي)" : "1-Click Demo Visitor Sign In"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status Banner */}
      {statusMsg && (
        <div
          className={`mt-6 flex items-center gap-2.5 rounded-2xl border p-4 text-sm font-medium ${
            statusMsg.type === "ok"
              ? "border-palm/40 bg-palm/10 text-palm"
              : statusMsg.type === "dup"
                ? "border-gold bg-gold/20 text-charcoal"
                : "border-terracotta/50 bg-terracotta/10 text-terracotta-dark"
          }`}
        >
          {statusMsg.type === "ok" ? <CheckCircle2 className="h-5 w-5" /> : <Info className="h-5 w-5" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Manual Code Entry & Local QR Scan Simulator */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <div className="heritage-card p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-charcoal">
              <QrCode className="h-5 w-5 text-palm" />
              <span>{isAr ? "إدخال رمز الجناح يدوياً" : "Enter Booth Short Code"}</span>
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              {isAr
                ? "أدخل رمز الحرفي (مثل LIWA-CLAY03) أو الصق رابط QR — يمنع النظام تكرار الختم تلقائياً."
                : "Enter an artisan short code (e.g. LIWA-CLAY03) or paste a scanned QR URL. Duplicate stamps are prevented automatically."}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCollect(codeInput, "manual_code_entry");
              }}
              className="mt-4 flex gap-2"
            >
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="LIWA-CLAY03"
                className="input-field min-w-0 flex-1 font-mono uppercase"
              />
              <button type="submit" disabled={busy || !codeInput.trim()} className="btn-primary shrink-0">
                {isAr ? "توثيق" : "Collect"}
              </button>
            </form>
          </div>

          {/* Local Demo QR Scan Simulator (works even without camera permissions!) */}
          <div className="heritage-card p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-charcoal">
              <ScanLine className="h-5 w-5 text-terracotta" />
              <span>{isAr ? "محاكي مسح QR للجناح (للعرض المحلي)" : "Local Booth QR Scan Simulator"}</span>
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              {isAr
                ? "انقر على أي جناح أدناه لمحاكاة مسح رمز QR الميداني دون الحاجة لإذن الكاميرا:"
                : "Click any Liwa artisan booth below to simulate scanning their physical QR plaque without needing camera access:"}
            </p>
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pe-1">
              {artisans.map((art) => {
                const already = collectedIds.has(art.id);
                return (
                  <div
                    key={art.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-sand/70 bg-ivory px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-charcoal">
                        {localizedField(locale, art.business_name_en, art.business_name_ar)}
                      </p>
                      <p className="font-mono text-[11px] text-palm">
                        {art.short_code} · {art.village}
                      </p>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => handleCollect(art.short_code || art.qr_code_token, "qr_scan_demo")}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        already
                          ? "border border-palm/30 bg-palm/10 text-palm"
                          : "bg-terracotta text-ivory hover:bg-terracotta-dark"
                      }`}
                    >
                      {already
                        ? isAr
                          ? "تم الجمع (اختبار التكرار)"
                          : "Stamped (Test Dup)"
                        : isAr
                          ? "محاكاة مسح QR"
                          : "Simulate Scan"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-sand bg-white p-4 text-xs text-charcoal-muted">
            <p className="flex items-center gap-1.5 font-semibold text-charcoal">
              <ShieldCheck className="h-4 w-4 text-palm" />
              {isAr ? "شفافية التحقق الميداني" : "Verification Transparency"}
            </p>
            <p className="mt-1 leading-relaxed">
              {passport
                ? isAr
                  ? passport.verification_disclaimer_ar
                  : passport.verification_disclaimer_en
                : isAr
                  ? "يوثق المسح تفاعلاً رقمياً مع متجر الحرفي ولا يدعي إثبات الحضور الفعلي دون رموز جناح متغيرة."
                  : "Demo scans record digital storefront engagement and do not falsely claim cryptographic proof of physical attendance."}
            </p>
          </div>
        </div>

        {/* Collected Stamps Grid */}
        <div className="min-w-0 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-charcoal">
              {isAr ? "الأختام المجمّعة وسجل الزيارات" : "Collected Village Stamps & Visit History"}
            </h2>
            <span className="text-xs font-semibold text-palm">
              {passport?.stamps_count || 0} {isAr ? "ختم" : "stamps"}
            </span>
          </div>

          {!user ? (
            <div className="mt-4 rounded-2xl border border-sand bg-white p-10 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-gold" />
              <p className="mt-3 text-sm text-charcoal-muted">
                {isAr
                  ? "قم بتسجيل الدخول لعرض أختامك المحفوظة ومتابعة الحرفيين بعد المهرجان."
                  : "Sign in to view your collected stamps and revisit discovered Liwa artisans anytime."}
              </p>
            </div>
          ) : passport && passport.stamps.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-sand bg-white p-10 text-center">
              <p className="font-serif text-lg font-bold text-charcoal">
                {isAr ? "لم تجمع أي أختام بعد" : "No stamps collected yet"}
              </p>
              <p className="mt-1 text-xs text-charcoal-muted">
                {isAr
                  ? "استخدم محاكي QR في بطاقة المحاكاة لجمع أول ختم تراثي."
                  : "Use the QR scan simulator to collect your first Liwa heritage stamp."}
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {(passport?.stamps || []).map((st) => (
                <div key={st.id} className="heritage-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold/25 px-2.5 py-0.5 text-[11px] font-bold text-charcoal">
                        <Award className="h-3.5 w-3.5 text-palm" />
                        {st.village}
                      </span>
                      <span className="text-[11px] text-charcoal-muted">
                        {new Date(st.collected_at).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="mt-3 font-serif text-lg font-bold text-charcoal">
                      {localizedField(locale, st.artisan_name_en, st.artisan_name_ar)}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-terracotta">
                      {localizedField(locale, st.craft_specialty_en, st.craft_specialty_ar)}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-charcoal-muted">
                      <MapPin className="h-3 w-3 text-palm" />
                      {localizedField(locale, st.stamp_title_en, st.stamp_title_ar)}
                    </p>
                  </div>
                  <Link
                    href={`/${locale}/artisans/${st.artisan_slug}?ref=passport`}
                    className="btn-secondary mt-4 w-full !py-2 !text-xs"
                  >
                    {isAr ? "العودة لمتجر الحرفي (بعد المهرجان)" : "Revisit Artisan Storefront"}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
