"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  PlusCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { apiFetch, InquiryItem, Product } from "@/lib/api";
import { Locale, localizedField, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

interface OpportunityItem {
  id: string;
  priority: "high" | "medium" | "low";
  type: string;
  product_id?: number | null;
  title_en: string;
  title_ar: string;
  evidence_en: string;
  evidence_ar: string;
  requires_human_approval: boolean;
  can_auto_apply_draft: boolean;
  draft_updates?: Record<string, unknown> | null;
}

interface AgentResponse {
  artisan_id: number;
  artisan_name_en: string;
  artisan_name_ar: string;
  focus?: string;
  planner_mode?: string;
  planner_rationale_en?: string;
  planner_rationale_ar?: string;
  max_steps?: number;
  executed_tools?: string[];
  skipped_tools?: string[];
  policy_guardrail: string;
  action_log: { tool: string; status: string; summary: string; latency_ms?: number }[];
  opportunities: OpportunityItem[];
  latency_ms: number;
}

export default function ArtisanDashboardPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, loading: authLoading, setOpenAuthModal } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [agentData, setAgentData] = useState<AgentResponse | null>(null);
  const [qrData, setQrData] = useState<{ svg: string; short_code: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentFocus, setAgentFocus] = useState<"auto" | "inquiries" | "bilingual_copy" | "visibility">("auto");
  const [appliedMsg, setAppliedMsg] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const loadAll = useCallback(async () => {
    if (!user || (user.role !== "artisan" && user.role !== "organizer")) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const [prods, inqs] = await Promise.all([
      apiFetch<Product[]>("/products/mine").catch(() => []),
      apiFetch<InquiryItem[]>("/inquiries?scope=received").catch(() => []),
    ]);
    setProducts(prods);
    setInquiries(inqs);
    if (user.artisan_id) {
      const qr = await apiFetch<{ svg: string; short_code: string }>(`/artisans/${user.artisan_id}/qr`).catch(() => null);
      setQrData(qr);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!authLoading) loadAll();
  }, [authLoading, loadAll]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-3xl bg-sand-light/70" />
      </div>
    );
  }

  const runOpportunityAgent = async (customFocus?: "auto" | "inquiries" | "bilingual_copy" | "visibility") => {
    const f = customFocus || agentFocus;
    setAgentBusy(true);
    setAppliedMsg("");
    try {
      const res = await apiFetch<AgentResponse>(`/agent/opportunities?focus=${f}`);
      setAgentData(res);
    } finally {
      setAgentBusy(false);
    }
  };

  const applyOpportunityDraft = async (opp: OpportunityItem) => {
    if (!opp.product_id || !opp.draft_updates) return;
    await apiFetch("/agent/opportunities/apply", {
      method: "POST",
      body: JSON.stringify({
        opportunity_id: opp.id,
        product_id: opp.product_id,
        field_updates: opp.draft_updates,
        human_approved: true,
      }),
    });
    setAppliedMsg(
      isAr
        ? `تم تطبيق المسودة المعتمدة على المنتج بنجاح (لم يتم تغيير أي سعر).`
        : `Approved draft improvement applied cleanly to product #${opp.product_id} (prices untouched).`
    );
    await loadAll();
    await runOpportunityAgent();
  };

  const toggleAvailability = async (p: Product, nextStatus: Product["availability_status"]) => {
    const updated = await apiFetch<Product>(`/products/${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({ availability_status: nextStatus }),
    });
    setProducts((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
  };

  const replyInquiry = async (inq: InquiryItem) => {
    const updated = await apiFetch<InquiryItem>(`/inquiries/${inq.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "replied",
        artisan_reply: replyDrafts[inq.id] || "Thank you for your inquiry! We would be happy to prepare this piece for you.",
      }),
    });
    setInquiries((prev) => prev.map((x) => (x.id === inq.id ? updated : x)));
  };

  if (!user || (user.role !== "artisan" && user.role !== "organizer")) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="heritage-card p-8">
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            {isAr ? "بوابة الحرفي تتطلب حساب حرفي" : "Artisan Studio Requires an Artisan Account"}
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            {isAr
              ? "استخدم حساب الحرفي التجريبي (ورشة أم راشد للخوص) لاستكشاف إدارة المنتجات والرد على الاستفسارات ووكيل الفرص."
              : "Switch to the Demo Artisan account (Umm Rashid Khoos Workshop) in 1 click to manage listings, inquiries, and the Opportunity Agent."}
          </p>
          <button onClick={() => setOpenAuthModal(true)} className="btn-primary mt-5">
            {isAr ? "الدخول بحساب الحرفي التجريبي" : "Switch to Demo Artisan"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-palm">
            {isAr ? "بوابة إدارة متجر الحرفي" : "ARTISAN STUDIO & OPPORTUNITY AGENT"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {user.full_name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/${locale}/artisan/onboarding`} className="btn-primary">
            <PlusCircle className="h-4 w-4" />
            <span>{isAr ? "إضافة منتج جديد" : "Add New Craft"}</span>
          </Link>
          {user.artisan_slug && (
            <Link href={`/${locale}/artisans/${user.artisan_slug}`} className="btn-secondary">
              <ExternalLink className="h-4 w-4" />
              <span>{isAr ? "عرض متجري العام" : "View Public Storefront"}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Artisan Opportunity Agent Panel (Core Feature F) */}
      <section className="mt-8 rounded-3xl border border-gold/70 bg-white p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-gold/25 px-3 py-1 text-xs font-bold text-charcoal">
              <Bot className="h-3.5 w-3.5 text-palm" />
              <span>{isAr ? "وكيل فرص الحرفي (بموافقة بشرية)" : "ARTISAN OPPORTUNITY AGENT (HUMAN-IN-THE-LOOP)"}</span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-bold text-charcoal">
              {isAr ? "فحص متجرك واقتراح فرص النمو المدعومة بالأدلة" : "Evidence-Backed Storefront & Engagement Audit"}
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              {isAr
                ? "يفحص الوكيل اكتمال النصوص العربية والإنجليزية، القصص التراثية، المشاهدات، والاستفسارات غير المجابة. يتطلب موافقتك قبل أي تعديل ولا يغير الأسعار تلقائياً أبداً."
                : "Inspects bilingual completeness, heritage stories, low-visibility crafts, and unanswered inquiries. Prepares editable drafts requiring your approval — autonomous price changes are strictly prohibited."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Agent Focus Mode"
              value={agentFocus}
              onChange={(e) => {
                const next = e.target.value as "auto" | "inquiries" | "bilingual_copy" | "visibility";
                setAgentFocus(next);
              }}
              className="input-field !w-auto !py-2 !text-xs"
            >
              <option value="auto">{isAr ? "نطاق شامل (تلقائي)" : "Focus: Full Auto Audit"}</option>
              <option value="inquiries">{isAr ? "الاستفسارات العاجلة فقط" : "Focus: Urgent Inquiries Only"}</option>
              <option value="bilingual_copy">{isAr ? "اكتمال النصوص ثنائية اللغة" : "Focus: Bilingual Copy & Stories"}</option>
              <option value="visibility">{isAr ? "الظهور وطلب الزوار" : "Focus: Visibility & Demand"}</option>
            </select>
            <button onClick={() => runOpportunityAgent()} disabled={agentBusy} className="btn-primary shrink-0">
              <Sparkles className="h-4 w-4" />
              <span>
                {agentBusy
                  ? isAr
                    ? "جارٍ تشغيل الوكيل..."
                    : "Running Agent Tools..."
                  : isAr
                    ? "تشغيل وكيل الفرص الآن"
                    : "Run Opportunity Agent"}
              </span>
            </button>
          </div>
        </div>

        {appliedMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-palm/40 bg-palm/10 px-4 py-2.5 text-xs font-semibold text-palm">
            <CheckCircle2 className="h-4 w-4" />
            <span>{appliedMsg}</span>
          </div>
        )}

        {agentData && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Tool Action Log */}
            <div className="rounded-2xl border border-sand bg-ivory p-4 lg:col-span-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-palm">
                <Wrench className="h-4 w-4" />
                {isAr ? "سجل نشاط الوكيل والأدوات المختارة" : "Agent Activity & Tool Selection Trace"}
              </p>
              {agentData.planner_mode && (
                <p className="mt-1.5 text-[11px] text-charcoal-muted">
                  <strong>{isAr ? "وضع المخطط:" : "Planner:"}</strong> {agentData.planner_mode} ·{" "}
                  {agentData.executed_tools?.length || agentData.action_log.length}/{agentData.max_steps || 5}{" "}
                  {isAr ? "خطوات" : "steps"}
                </p>
              )}
              {agentData.planner_rationale_en && (
                <p className="mt-1 text-[11px] italic text-charcoal">
                  {isAr ? agentData.planner_rationale_ar : agentData.planner_rationale_en}
                </p>
              )}
              <div className="mt-3 space-y-2.5">
                {agentData.action_log.map((step, i) => (
                  <div key={i} className="rounded-xl border border-sand/60 bg-white p-3 text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-mono font-bold text-charcoal">{step.tool}()</p>
                      {step.latency_ms !== undefined && (
                        <span className="text-[10px] text-charcoal-muted">{step.latency_ms} ms</span>
                      )}
                    </div>
                    <p className="mt-1 text-charcoal-muted">{step.summary}</p>
                  </div>
                ))}
              </div>
              {agentData.skipped_tools && agentData.skipped_tools.length > 0 && (
                <p className="mt-2.5 text-[10px] text-charcoal-muted">
                  <strong>{isAr ? "أدوات تم تجاوزها للسياق:" : "Context-skipped tools:"}</strong>{" "}
                  {agentData.skipped_tools.join(", ")}
                </p>
              )}
              <p className="mt-3 flex items-start gap-1.5 text-[11px] text-charcoal-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-palm" />
                <span>{agentData.policy_guardrail}</span>
              </p>
            </div>

            {/* Opportunities List */}
            <div className="space-y-3 lg:col-span-8">
              {agentData.opportunities.map((opp) => (
                <div key={opp.id} className="rounded-2xl border border-sand bg-ivory p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        opp.priority === "high"
                          ? "bg-terracotta/15 text-terracotta-dark"
                          : "bg-palm/10 text-palm"
                      }`}
                    >
                      {opp.priority} priority · {opp.type.replace(/_/g, " ")}
                    </span>
                    {opp.can_auto_apply_draft && opp.draft_updates && (
                      <button
                        onClick={() => applyOpportunityDraft(opp)}
                        className="btn-primary !px-3.5 !py-1.5 !text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isAr ? "اعتماد وتطبيق المسودة" : "Approve & Apply Draft"}</span>
                      </button>
                    )}
                  </div>
                  <h3 className="mt-2 font-serif text-base font-bold text-charcoal">
                    {isAr ? opp.title_ar : opp.title_en}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                    {isAr ? opp.evidence_ar : opp.evidence_en}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Main Studio Grid: Products + Inquiries + QR */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {/* Storefront Products */}
          <section>
            <h2 className="font-serif text-2xl font-bold text-charcoal">
              {isAr ? `منتجات متجرك (${products.length})` : `Your Storefront Products (${products.length})`}
            </h2>
            {loading ? (
              <div className="mt-4 h-36 animate-pulse rounded-2xl bg-sand-light" />
            ) : (
              <div className="mt-4 space-y-3">
                {products.map((p) => (
                  <div key={p.id} className="heritage-card flex flex-wrap items-center justify-between gap-4 p-4">
                    <div>
                      <Link href={`/${locale}/products/${p.id}`} className="font-serif text-base font-bold text-charcoal hover:text-palm">
                        {localizedField(locale, p.title_en, p.title_ar)}
                      </Link>
                      <p className="text-xs text-charcoal-muted">
                        {p.price_aed} AED · {p.stock_quantity} {isAr ? "قطعة" : "in stock"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={p.availability_status}
                        onChange={(e) => toggleAvailability(p, e.target.value as Product["availability_status"])}
                        className="input-field !w-auto !py-1.5 !text-xs"
                      >
                        <option value="available">{isAr ? "متوفر" : "Available"}</option>
                        <option value="made_to_order">{isAr ? "حسب الطلب" : "Made to Order"}</option>
                        <option value="out_of_stock">{isAr ? "نفد المخزون" : "Out of Stock"}</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Received Inquiries */}
          <section>
            <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-charcoal">
              <MessageSquare className="h-5 w-5 text-terracotta" />
              <span>{isAr ? `استفسارات الزوار الواردة (${inquiries.length})` : `Incoming Visitor Inquiries (${inquiries.length})`}</span>
            </h2>
            <div className="mt-4 space-y-3">
              {inquiries.length === 0 ? (
                <div className="rounded-2xl border border-sand bg-white p-6 text-sm text-charcoal-muted">
                  {isAr ? "لا توجد استفسارات حالياً." : "No incoming inquiries yet."}
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div key={inq.id} className="heritage-card p-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-charcoal">
                        {inq.visitor_name} ({inq.quantity}x)
                      </span>
                      <span className="rounded-full bg-palm/10 px-2.5 py-0.5 font-bold uppercase text-palm">
                        {inq.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-charcoal">{inq.message}</p>
                    {inq.artisan_reply && (
                      <p className="mt-2 rounded-lg bg-palm/5 p-2.5 text-xs text-palm">
                        <strong>{isAr ? "ردك:" : "Your reply:"}</strong> {inq.artisan_reply}
                      </p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <input
                        value={replyDrafts[inq.id] ?? ""}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                        placeholder={isAr ? "اكتب رداً سريعاً للزائر..." : "Write a reply to this visitor..."}
                        className="input-field flex-1 !py-2 !text-xs"
                      />
                      <button onClick={() => replyInquiry(inq)} className="btn-primary !py-2 !text-xs">
                        {isAr ? "رد" : "Reply"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Booth QR Card */}
        <aside className="lg:col-span-4">
          <div className="heritage-card p-6 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-palm">
              <QrCode className="h-4 w-4" />
              <span>{isAr ? "بطاقة QR لجناحك في المهرجان" : "Your Festival Booth QR Card"}</span>
            </div>
            {qrData?.svg ? (
              <div
                className="mx-auto mt-4 flex h-48 w-48 items-center justify-center rounded-2xl border border-sand bg-ivory p-3 [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrData.svg }}
              />
            ) : null}
            <p className="mt-3 font-mono text-base font-bold text-charcoal">{qrData?.short_code}</p>
            <p className="mt-1 text-xs text-charcoal-muted">
              {isAr
                ? "اطبع هذه البطاقة واعرضها في جناحك ليجمع الزوار ختمك التراثي ويحتفظوا بمتجرك بعد المهرجان."
                : "Display this QR card at your festival booth so visitors collect your stamp and return year-round."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
