"use client";

import React, { useEffect, useState } from "react";
import { Lock, ShieldCheck, Sparkles, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Locale } from "@/lib/i18n";

const DEMO_USERS = [
  {
    role: "visitor",
    email: "visitor@athar-demo.ae",
    password: "DemoPassword123!",
    titleEn: "Visitor — Layla Al Mansoori",
    titleAr: "زائر — ليلى المنصوري",
    descEn: "Plan ATHAR Journey, collect QR passport stamps, view ATHAR Memory & send inquiries",
    descAr: "خطط رحلة أثر، اجمع أختام جواز التراث، استعرض ذاكرة أثر وأرسل الاستفسارات",
  },
  {
    role: "artisan",
    email: "artisan@athar-demo.ae",
    password: "DemoPassword123!",
    titleEn: "Artisan — Umm Rashid Khoos Workshop",
    titleAr: "حرفي — ورشة أم راشد للخوص",
    descEn: "Onboard new crafts, manage storefront, reply to inquiries & use Opportunity Agent",
    descAr: "أضف حرفاً جديدة، أدر متجرك، رد على الاستفسارات واستخدم وكيل الفرص",
  },
  {
    role: "organizer",
    email: "organizer@athar-demo.ae",
    password: "DemoPassword123!",
    titleEn: "Organizer — Al Dhafra Heritage Coordinator",
    titleAr: "منظم — منسق تراث الظفرة",
    descEn: "Inspect live database analytics, fairness Gini metrics & ATHAR Impact simulator",
    descAr: "استعرض التحليلات الحية ومؤشرات العدالة ومحاكي الأثر الاقتصادي",
  },
];

export function AuthModal({ locale }: { locale: Locale }) {
  const { openAuthModal, setOpenAuthModal, login, register, user, logout } = useAuth();
  const [tab, setTab] = useState<"demo" | "login" | "register">("demo");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"visitor" | "artisan">("visitor");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [publicTestingMode, setPublicTestingMode] = useState(true);

  useEffect(() => {
    apiFetch<{ public_testing_mode?: boolean }>("/health")
      .then((h) => setPublicTestingMode(h?.public_testing_mode !== false))
      .catch(() => setPublicTestingMode(true));
  }, []);

  useEffect(() => {
    if (!openAuthModal) return;
    apiFetch<{ public_testing_mode?: boolean }>("/health")
      .then((h) => setPublicTestingMode(h?.public_testing_mode !== false))
      .catch(() => setPublicTestingMode(true));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenAuthModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openAuthModal, setOpenAuthModal]);

  if (!openAuthModal) return null;

  const isAr = locale === "ar";

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setError("");
    setBusy(true);
    try {
      await login(demoEmail, demoPassword);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({
        email,
        password,
        full_name: fullName,
        full_name_ar: fullName,
        role,
        preferred_locale: locale,
        business_name_en: role === "artisan" ? businessName || `${fullName} Crafts` : undefined,
        business_name_ar: role === "artisan" ? businessName || `حرف ${fullName}` : undefined,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpenAuthModal(false);
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-sand bg-ivory p-6 shadow-2xl">
        <button
          onClick={() => setOpenAuthModal(false)}
          className="absolute top-4 rounded-lg p-2 text-charcoal-muted hover:bg-sand-light ltr:right-4 rtl:left-4"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 id="auth-modal-title" className="font-serif text-2xl font-bold text-charcoal">
          {isAr ? "الدخول إلى منصة أثر" : "Access ATHAR AI"}
        </h2>
        <p className="mt-1 text-sm text-charcoal-muted">
          {isAr
            ? "اختر حساباً تجريبياً فورياً أو سجّل حساباً جديداً (التحقق من الصلاحيات يتم على الخادم)."
            : "Switch between seeded demo roles instantly or create a real account (server-enforced RBAC)."}
        </p>

        {user && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-palm/30 bg-palm/10 px-4 py-2.5 text-xs">
            <span>
              {isAr ? "مسجل حالياً:" : "Signed in as:"}{" "}
              <strong className="text-palm">{user.email}</strong> ({user.role})
            </span>
            <button onClick={logout} className="font-semibold text-terracotta underline">
              {isAr ? "خروج" : "Sign out"}
            </button>
          </div>
        )}

        <div className="mt-4 flex gap-2 rounded-xl bg-sand-light/80 p-1 text-xs font-semibold">
          {(["demo", "login", "register"] as const).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 transition-colors ${
                tab === t ? "bg-palm text-ivory shadow-sm" : "text-charcoal hover:bg-white/60"
              }`}
            >
              {t === "demo"
                ? isAr
                  ? "حسابات تجريبية"
                  : "1-Click Demo Roles"
                : t === "login"
                  ? isAr
                    ? "تسجيل الدخول"
                    : "Sign In"
                  : isAr
                    ? "حساب جديد"
                    : "Register"}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-terracotta/40 bg-terracotta/10 px-3.5 py-2.5 text-xs text-terracotta-dark">
            {error}
          </div>
        )}

        {tab === "demo" && (
          <div className="mt-4 space-y-2.5">
            {DEMO_USERS.filter((d) => !publicTestingMode || d.role === "visitor").map((d) => (
              <button
                key={d.email}
                data-testid={`demo-login-${d.role}`}
                disabled={busy}
                onClick={() => handleDemoLogin(d.email, d.password)}
                className="flex w-full items-start justify-between gap-3 rounded-xl border border-sand-dark/60 bg-white p-3.5 text-start transition-all hover:border-palm hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-gold" />
                    <span className="text-sm font-semibold text-charcoal">
                      {isAr ? d.titleAr : d.titleEn}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-charcoal-muted">{isAr ? d.descAr : d.descEn}</p>
                  <p className="mt-1 font-mono text-[11px] text-palm">{d.email}</p>
                </div>
                <span className="rounded-lg bg-palm/10 px-2.5 py-1 text-[11px] font-semibold uppercase text-palm">
                  {d.role}
                </span>
              </button>
            ))}
            {publicTestingMode ? (
              <div className="flex items-start gap-2 rounded-xl border border-gold/50 bg-white p-3 text-[11px] text-charcoal-muted">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-palm" />
                <span>
                  {isAr
                    ? "وضع الاختبار العام نشط: تم تعطيل حسابات الحرفي والمنظم التجريبية على الخادم لحماية البيانات. يمكنك الدخول بحساب الزائر أو إنشاء حساب زائر."
                    : "Public Testing Mode active: privileged demo Artisan & Organizer accounts are locked server-side for security. Sign in as Demo Visitor or register a Visitor account."}
                </span>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 pt-1 text-[11px] text-charcoal-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-palm" />
                {isAr
                  ? "حسابات افتراضية للتقييم — كلمة المرور لجميعها: DemoPassword123!"
                  : "Fictional evaluation accounts — shared demo password: DemoPassword123!"}
              </p>
            )}
          </div>
        )}

        {tab === "login" && (
          <form onSubmit={handleLogin} className="mt-4 space-y-3">
            <div>
              <label htmlFor="auth-login-email" className="mb-1 block text-xs font-semibold text-charcoal">
                {isAr ? "البريد الإلكتروني" : "Email"}
              </label>
              <input
                id="auth-login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="name@example.com"
              />
            </div>
            <div>
              <label htmlFor="auth-login-password" className="mb-1 block text-xs font-semibold text-charcoal">
                {isAr ? "كلمة المرور" : "Password"}
              </label>
              <input
                id="auth-login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? (isAr ? "جارٍ الدخول..." : "Signing in...") : isAr ? "تسجيل الدخول" : "Sign In"}
            </button>
          </form>
        )}

        {tab === "register" && (
          <form onSubmit={handleRegister} className="mt-4 space-y-3">
            {!publicTestingMode && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole("visitor")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                    role === "visitor" ? "border-palm bg-palm text-ivory" : "border-sand-dark bg-white text-charcoal"
                  }`}
                >
                  {isAr ? "زائر / مشتري" : "Visitor Account"}
                </button>
                <button
                  type="button"
                  onClick={() => setRole("artisan")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                    role === "artisan" ? "border-palm bg-palm text-ivory" : "border-sand-dark bg-white text-charcoal"
                  }`}
                >
                  {isAr ? "حرفي محلي" : "Local Artisan Account"}
                </button>
              </div>
            )}
            <div>
              <label htmlFor="auth-reg-name" className="mb-1 block text-xs font-semibold text-charcoal">
                {isAr ? "الاسم الكامل" : "Full Name"}
              </label>
              <input
                id="auth-reg-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field"
                placeholder={isAr ? "مثال: فاطمة الظاهري" : "e.g., Fatima Al Dhaheri"}
              />
            </div>
            {role === "artisan" && (
              <div>
                <label htmlFor="auth-reg-workshop" className="mb-1 block text-xs font-semibold text-charcoal">
                  {isAr ? "اسم الورشة أو المتجر" : "Workshop / Storefront Name"}
                </label>
                <input
                  id="auth-reg-workshop"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="input-field"
                  placeholder={isAr ? "مثال: ورشة النخيل للحرف" : "e.g., Oasis Palm Crafts"}
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-reg-email" className="mb-1 block text-xs font-semibold text-charcoal">
                {isAr ? "البريد الإلكتروني" : "Email"}
              </label>
              <input
                id="auth-reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="auth-reg-password" className="mb-1 block text-xs font-semibold text-charcoal">
                {isAr ? "كلمة المرور (٨ أحرف على الأقل)" : "Password (min 8 chars)"}
              </label>
              <input
                id="auth-reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? (isAr ? "جارٍ الإنشاء..." : "Creating...") : isAr ? "إنشاء الحساب" : "Create Account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
