"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, MessageSquare, Send } from "lucide-react";
import { apiFetch, InquiryItem } from "@/lib/api";
import { Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

export default function InquiriesPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, loading: authLoading, setOpenAuthModal } = useAuth();

  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const loadInquiries = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      setInquiries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const data = await apiFetch<InquiryItem[]>("/inquiries").catch(() => []);
    setInquiries(data);
    setLoading(false);
  }, [user, authLoading]);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  const handleArtisanUpdate = async (id: number, status: InquiryItem["status"]) => {
    setSavingId(id);
    try {
      const updated = await apiFetch<InquiryItem>(`/inquiries/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          artisan_reply: replyText[id] || undefined,
        }),
      });
      setInquiries((prev) => prev.map((i) => (i.id === id ? updated : i)));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-palm">
            {isAr ? "نظام استفسارات الشراء المستدام" : "BEYOND THE FESTIVAL INQUIRIES"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {user?.role === "artisan"
              ? isAr
                ? "استفسارات الزوار الواردة لمتجرك"
                : "Received Visitor Inquiries"
              : isAr
                ? "استفساراتك المرسلة للحرفيين"
                : "Your Purchase Inquiries"}
          </h1>
        </div>
        <Link href={`/${locale}/marketplace`} className="btn-secondary">
          {isAr ? "استكشف السوق" : "Browse Marketplace"}
        </Link>
      </div>

      {authLoading ? (
        <div className="mt-8 h-48 animate-pulse rounded-2xl bg-sand-light/70" />
      ) : !user ? (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-10 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-palm" />
          <p className="mt-3 text-sm text-charcoal-muted">
            {isAr
              ? "سجّل الدخول كزائر لمتابعة استفساراتك أو كحرفي للرد على طلبات الزوار."
              : "Sign in as a Visitor to track inquiries or as an Artisan to reply to incoming requests."}
          </p>
          <button onClick={() => setOpenAuthModal(true)} className="btn-primary mt-4">
            {isAr ? "تسجيل الدخول" : "Sign In"}
          </button>
        </div>
      ) : loading ? (
        <div className="mt-8 h-48 animate-pulse rounded-2xl bg-sand-light/70" />
      ) : inquiries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-charcoal">
            {isAr ? "لا توجد استفسارات حتى الآن" : "No inquiries yet"}
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {inquiries.map((inq) => (
            <div key={inq.id} className="heritage-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-palm/10 px-2.5 py-0.5 text-xs font-bold uppercase text-palm">
                      {inq.status}
                    </span>
                    <span className="rounded-full bg-sand-light px-2.5 py-0.5 text-[11px] font-medium text-charcoal">
                      {inq.context_channel === "post_festival_storefront"
                        ? isAr
                          ? "ما بعد المهرجان"
                          : "Post-Festival Storefront"
                        : isAr
                          ? "أثناء المهرجان"
                          : "During Festival"}
                    </span>
                    {inq.is_demo && (
                      <span className="rounded-full bg-charcoal/80 px-2 py-0.5 text-[10px] text-ivory">
                        {isAr ? "تجريبي" : "Demo"}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-serif text-lg font-bold text-charcoal">
                    {localizedField(locale, inq.product_title_en, inq.product_title_ar) ||
                      localizedField(locale, inq.artisan_name_en, inq.artisan_name_ar)}
                  </h2>
                  <p className="text-xs text-charcoal-muted">
                    {isAr ? "الحرفي:" : "Artisan:"}{" "}
                    <strong>{localizedField(locale, inq.artisan_name_en, inq.artisan_name_ar)}</strong> ·{" "}
                    {isAr ? "الزائر:" : "Visitor:"} {inq.visitor_name} · {isAr ? "الكمية:" : "Qty:"} {inq.quantity}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-charcoal-muted">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(inq.created_at).toLocaleDateString()}
                </span>
              </div>

              <p className="mt-4 rounded-xl bg-ivory p-4 text-sm text-charcoal">{inq.message}</p>

              {inq.artisan_reply && (
                <div className="mt-3 rounded-xl border border-palm/30 bg-palm/5 p-4 text-sm text-charcoal">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-palm">
                    <CheckCircle2 className="h-4 w-4" />
                    {isAr ? "رد الحرفي" : "Artisan Reply"}
                  </p>
                  <p className="mt-1">{inq.artisan_reply}</p>
                </div>
              )}

              {(user.role === "artisan" || user.role === "organizer") && (
                <div className="mt-4 border-t border-sand/60 pt-4">
                  <label className="mb-1 block text-xs font-semibold text-charcoal">
                    {isAr ? "الرد على الزائر وتحديث الحالة" : "Reply to Visitor & Update Status"}
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={replyText[inq.id] ?? inq.artisan_reply ?? ""}
                      onChange={(e) => setReplyText((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                      placeholder={
                        isAr ? "اكتب ردك بخصوص التوفر وموعد التجهيز..." : "Write reply regarding availability & pickup..."
                      }
                      className="input-field flex-1"
                    />
                    <button
                      disabled={savingId === inq.id}
                      onClick={() => handleArtisanUpdate(inq.id, "replied")}
                      className="btn-primary shrink-0"
                    >
                      <Send className="h-4 w-4" />
                      <span>{isAr ? "إرسال الرد" : "Send Reply"}</span>
                    </button>
                    <button
                      disabled={savingId === inq.id}
                      onClick={() => handleArtisanUpdate(inq.id, "completed")}
                      className="btn-secondary shrink-0"
                    >
                      {isAr ? "تحديد كمكتمل" : "Mark Completed"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
