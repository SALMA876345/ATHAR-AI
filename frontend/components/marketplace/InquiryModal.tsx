"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Send, X } from "lucide-react";
import { apiFetch, Product } from "@/lib/api";
import { Locale, localizedField } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

interface InquiryModalProps {
  locale: Locale;
  artisanId: number;
  artisanName: string;
  product?: Product | null;
  defaultChannel?: "during_festival" | "post_festival_storefront";
  onClose: () => void;
}

export function InquiryModal({
  locale,
  artisanId,
  artisanName,
  product,
  defaultChannel = "post_festival_storefront",
  onClose,
}: InquiryModalProps) {
  const isAr = locale === "ar";
  const { user, setOpenAuthModal } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [channel, setChannel] = useState<"during_festival" | "post_festival_storefront">(defaultChannel);
  const [contact, setContact] = useState(user?.email || "");
  const [message, setMessage] = useState(
    isAr
      ? "مرحباً، أعجبت بهذه القطعة الحرفية وأود الاستفسار عن توفرها وإمكانية الطلب بعد المهرجان."
      : "Hello! I discovered your craft on ATHAR AI and would like to inquire about availability and ordering."
  );
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.email && !contact) {
      setContact(user.email);
    }
  }, [user?.email, contact]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    setError("");
    setBusy(true);
    try {
      await apiFetch("/inquiries", {
        method: "POST",
        body: JSON.stringify({
          artisan_id: artisanId,
          product_id: product?.id || null,
          visitor_name: user.full_name,
          visitor_contact: contact || user.email,
          message,
          quantity,
          context_channel: channel,
        }),
      });
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit inquiry");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-sand bg-ivory p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 rounded-lg p-2 text-charcoal-muted hover:bg-sand-light ltr:right-4 rtl:left-4"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-palm" />
            <h3 id="inquiry-modal-title" className="mt-3 font-serif text-xl font-bold text-charcoal">
              {isAr ? "تم إرسال الاستفسار بنجاح" : "Purchase Inquiry Sent"}
            </h3>
            <p className="mt-2 text-sm text-charcoal-muted">
              {isAr
                ? "تم حفظ استفسارك في النظام ويمكن للحرفي الرد عليه مباشرة من بوابة الحرفي (لا يتم خصم أي مبالغ مالية في هذه المرحلة)."
                : "Your inquiry is saved in ATHAR AI and is now visible in the artisan's dashboard. No financial transaction is charged in this MVP."}
            </p>
            <button onClick={onClose} className="btn-primary mt-5">
              {isAr ? "إغلاق" : "Done"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                {isAr ? "التواصل المستمر بعد المهرجان" : "Beyond the Festival Inquiry"}
              </span>
              <h3 id="inquiry-modal-title" className="mt-1 font-serif text-xl font-bold text-charcoal">
                {artisanName}
              </h3>
              {product && (
                <p className="text-xs text-charcoal-muted">
                  {localizedField(locale, product.title_en, product.title_ar)} ·{" "}
                  {product.price_aed !== null
                    ? `${product.price_aed} ${isAr ? "درهم" : "AED"}`
                    : isAr
                      ? "السعر عند الطلب"
                      : "Price on request"}
                </p>
              )}
            </div>

            {!user && (
              <div className="rounded-xl border border-gold bg-gold/15 p-3 text-xs text-charcoal">
                {isAr
                  ? "يرجى تسجيل الدخول لإرسال الاستفسار ومتابعة رد الحرفي."
                  : "Sign in (or pick a 1-click Demo Visitor account) to send and track your inquiry."}{" "}
                <button
                  type="button"
                  onClick={() => setOpenAuthModal(true)}
                  className="font-bold text-palm underline"
                >
                  {isAr ? "تسجيل الدخول" : "Sign In"}
                </button>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-terracotta/40 bg-terracotta/10 p-3 text-xs text-terracotta-dark">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="inq-qty" className="mb-1 block text-xs font-semibold">
                  {isAr ? "الكمية" : "Quantity"}
                </label>
                <input
                  id="inq-qty"
                  type="number"
                  min={1}
                  max={200}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="inq-channel" className="mb-1 block text-xs font-semibold">
                  {isAr ? "سياق التواصل" : "Interaction Stage"}
                </label>
                <select
                  id="inq-channel"
                  value={channel}
                  onChange={(e) =>
                    setChannel(e.target.value as "during_festival" | "post_festival_storefront")
                  }
                  className="input-field"
                >
                  <option value="post_festival_storefront">
                    {isAr ? "زيارة المتجر بعد المهرجان" : "Post-Festival Storefront"}
                  </option>
                  <option value="during_festival">
                    {isAr ? "أثناء المهرجان" : "During Festival Booth"}
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="inq-contact" className="mb-1 block text-xs font-semibold">
                {isAr ? "وسيلة التواصل المفضلة" : "Preferred Contact (Email / Note)"}
              </label>
              <input
                id="inq-contact"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="input-field"
                placeholder="visitor@example.com"
              />
            </div>

            <div>
              <label htmlFor="inq-message" className="mb-1 block text-xs font-semibold">
                {isAr ? "رسالتك للحرفي" : "Your Message to the Artisan"}
              </label>
              <textarea
                id="inq-message"
                rows={4}
                required
                minLength={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-secondary">
                {isAr ? "إلغاء" : "Cancel"}
              </button>
              <button type="submit" disabled={busy} className="btn-primary">
                <Send className="h-4 w-4" />
                <span>
                  {busy ? (isAr ? "جارٍ الإرسال..." : "Sending...") : isAr ? "إرسال الاستفسار" : "Send Inquiry"}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
