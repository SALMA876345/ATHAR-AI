"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  MicOff,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { apiFetch, Product, resolveMediaUrl } from "@/lib/api";
import { categoryLabel, Locale, normalizeLocale } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

const CATEGORIES = [
  "palm_frond_weaving",
  "traditional_baskets",
  "sadu_textiles",
  "pottery",
  "handmade_gifts",
  "cultural_souvenirs",
  "date_craft_packaging",
  "incense_and_perfumery",
];

const DEMO_SAMPLE_IMAGES = [
  { label: "Palm Weaving", url: "/images/crafts/palm-weaving.png" },
  { label: "Traditional Basket", url: "/images/crafts/baskets.png" },
  { label: "Sadu Textile", url: "/images/crafts/sadu-textiles.png" },
  { label: "Desert Pottery", url: "/images/crafts/pottery.png" },
  { label: "Date Tray", url: "/images/crafts/date-trays.png" },
  { label: "Mabkhara / Bukhoor", url: "/images/crafts/incense.png" },
];

interface AnalysisPayload {
  processing_mode: "ai_live" | "local_fallback" | "manual";
  execution_mode?: string;
  provider_used: string;
  requires_human_confirmation: boolean;
  confirmed_facts: Record<string, unknown>;
  confidence_indicators?: Record<string, number>;
  evidence_indicators?: Record<string, string>;
  unsupported_claims_flagged?: string[];
  ai_suggestions: {
    title_en: string;
    title_ar: string;
    description_en: string;
    description_ar: string;
    cultural_story_en: string;
    cultural_story_ar: string;
    category: string;
    tags: string[];
    materials_en: string;
    materials_ar: string;
    detected_price_mention_aed?: number | null;
  };
  missing_fields: string[];
  safety_notices: string[];
  latency_ms: number;
}

export default function ArtisanOnboardingPage({ params }: { params: { locale: string } }) {
  const locale: Locale = normalizeLocale(params.locale);
  const isAr = locale === "ar";
  const { user, setOpenAuthModal } = useAuth();

  // Step 1 Inputs
  const [artisanName, setArtisanName] = useState("Umm Rashid Khoos Workshop");
  const [rawDescription, setRawDescription] = useState("");
  const [priceAed, setPriceAed] = useState("");
  const [imageUrl, setImageUrl] = useState("/images/crafts/palm-weaving.png");
  const [uploading, setUploading] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNoteStatus, setVoiceNoteStatus] = useState("");
  const [categoryOverride, setCategoryOverride] = useState<string>("");

  useEffect(() => {
    if (user?.full_name) {
      setArtisanName(user.full_name.split(" (")[0]);
    }
  }, [user]);

  // Step 2 AI Review & Human Editable Draft
  const [analysis, setAnalysis] = useState<AnalysisPayload | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [titleEn, setTitleEn] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [storyEn, setStoryEn] = useState("");
  const [storyAr, setStoryAr] = useState("");
  const [category, setCategory] = useState("palm_frond_weaving");
  const [materialsEn, setMaterialsEn] = useState("");
  const [materialsAr, setMaterialsAr] = useState("");
  const [tagsCsv, setTagsCsv] = useState("");
  const [stockQty, setStockQty] = useState(5);
  const [availability, setAvailability] = useState<"available" | "made_to_order">("available");
  const [humanConfirmed, setHumanConfirmed] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [publishedProduct, setPublishedProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user || user.role === "visitor") {
      setError(
        isAr
          ? "رفع صور المنتجات متاح لحساب الحرفي فقط. يرجى التبديل لحساب الحرفي التجريبي."
          : "Uploading craft photos requires an Artisan account. Switch to the Demo Artisan role in 1 click."
      );
      setOpenAuthModal(true);
      return;
    }
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("media_kind", "image");
      const res = await apiFetch<{ file_url: string }>("/media/upload", {
        method: "POST",
        body: form,
      });
      setImageUrl(res.file_url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user || user.role === "visitor") {
      setError(
        isAr
          ? "رفع التسجيلات الصوتية متاح لحساب الحرفي فقط. يرجى التبديل لحساب الحرفي التجريبي."
          : "Uploading voice notes requires an Artisan account. Switch to the Demo Artisan role in 1 click."
      );
      setOpenAuthModal(true);
      return;
    }
    setUploadingAudio(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("language_hint", locale);
      const res = await apiFetch<{ transcript: string; provider_used: string; notice: string }>("/ai/transcribe", {
        method: "POST",
        body: form,
      });
      if (res.transcript) {
        setRawDescription((prev) => (prev ? `${prev} ${res.transcript}` : res.transcript));
      }
      setVoiceNoteStatus(`${res.notice} (${res.provider_used})`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Audio transcription upload failed");
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleBrowserArabicDictation = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNoteStatus(
        isAr
          ? "متصفحك لا يدعم الإملاء الصوتي المباشر — يمكنك كتابة الوصف أو استخدام زر المثال العربي الجاهز."
          : "Live browser speech recognition is unavailable here — you can type notes or load an Arabic voice transcript sample."
      );
      return;
    }

    interface BrowserSpeechRec {
      lang: string;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onerror: () => void;
      onresult: (event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void;
      start: () => void;
    }
    const rec = new SpeechRec() as BrowserSpeechRec;
    rec.lang = "ar-AE";
    rec.interimResults = false;
    rec.onstart = () => {
      setListening(true);
      setVoiceNoteStatus(isAr ? "جارٍ الاستماع باللغة العربية..." : "Listening in Arabic (ar-AE)...");
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setVoiceNoteStatus(
        isAr ? "تعذر الوصول للميكروفون — يمكنك الكتابة مباشرة." : "Microphone unavailable — manual text entry is always ready."
      );
    };
    rec.onresult = (event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => {
      const text = event.results?.[0]?.[0]?.transcript || "";
      if (text) {
        setRawDescription((prev) => (prev ? `${prev} ${text}` : text));
        setVoiceNoteStatus(isAr ? "تم تحويل الصوت إلى نص — يرجى المراجعة." : "Voice captured — please review before analyzing.");
      }
    };
    rec.start();
  };

  const handleAnalyze = async (forceManual: boolean = false) => {
    if (!user || user.role === "visitor") {
      setError(
        isAr
          ? "إعداد مسودة المنتج يتطلب حساب حرفي. انقر على التبديل لحساب الحرفي التجريبي (ورشة أم راشد للخوص)."
          : "Drafting a craft listing requires an Artisan account (server-enforced RBAC). Pick the 1-click Demo Artisan role to continue."
      );
      setOpenAuthModal(true);
      return;
    }
    setAnalyzing(true);
    setError("");
    setHumanConfirmed(false);
    try {
      const res = await apiFetch<AnalysisPayload>("/ai/onboarding/analyze", {
        method: "POST",
        body: JSON.stringify({
          artisan_name: artisanName || user.full_name,
          raw_description: rawDescription,
          price_aed: priceAed && Number(priceAed) > 0 ? Number(priceAed) : null,
          image_url: imageUrl,
          category_hint: categoryOverride || null,
          locale,
          force_manual: forceManual,
        }),
      });
      setAnalysis(res);
      setTitleEn(res.ai_suggestions.title_en || "");
      setTitleAr(res.ai_suggestions.title_ar || "");
      setDescEn(res.ai_suggestions.description_en || "");
      setDescAr(res.ai_suggestions.description_ar || "");
      setStoryEn(res.ai_suggestions.cultural_story_en || "");
      setStoryAr(res.ai_suggestions.cultural_story_ar || "");
      setCategory(res.ai_suggestions.category || "handmade_gifts");
      setMaterialsEn(res.ai_suggestions.materials_en || "");
      setMaterialsAr(res.ai_suggestions.materials_ar || "");
      setTagsCsv((res.ai_suggestions.tags || []).join(", "));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setOpenAuthModal(true);
      return;
    }
    if (user.role === "visitor") {
      setError(
        isAr
          ? "حسابك الحالي من نوع زائر. انقر على تسجيل الدخول واختر حساب الحرفي التجريبي أو أنشئ حساب حرفي."
          : "Your current session is a Visitor role. Switch to the Demo Artisan account (or register as an Artisan) to publish listings."
      );
      setOpenAuthModal(true);
      return;
    }
    if (!humanConfirmed) {
      setError(isAr ? "يرجى تأكيد مراجعة جميع المعلومات قبل النشر." : "Please confirm you reviewed all details before publishing.");
      return;
    }
    setPublishing(true);
    setError("");
    try {
      const created = await apiFetch<Product>("/products", {
        method: "POST",
        body: JSON.stringify({
          title_en: titleEn,
          title_ar: titleAr,
          description_en: descEn,
          description_ar: descAr,
          cultural_story_en: storyEn,
          cultural_story_ar: storyAr,
          category,
          tags: tagsCsv
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          materials_en: materialsEn,
          materials_ar: materialsAr,
          price_aed: Number(priceAed),
          availability_status: availability,
          stock_quantity: stockQty,
          image_url: imageUrl,
          is_published: true,
          human_confirmed: true,
          ai_generated_metadata: {
            processing_mode: analysis?.processing_mode || "manual",
            provider_used: analysis?.provider_used || "manual_entry",
          },
        }),
      });
      setPublishedProduct(created);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish listing");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            {isAr ? "إدراج حرفي متعدد الوسائط" : "MULTIMODAL ARTISAN ONBOARDING STUDIO"}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
            {isAr ? "أضف حرفتك إلى سوق ليوا في دقائق" : "Publish Your Craft in Minutes"}
          </h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            {isAr
              ? "مصمم للحرفيين بأسلوب مبسط: ارفع صورة، تحدث بالعربية أو اكتب ملاحظة، راجع المسودة ثنائية اللغة، ثم أكّد النشر."
              : "Designed for artisans with minimal digital barriers: upload a photo, dictate in Arabic or type notes, review the bilingual draft, and confirm before publishing."}
          </p>
        </div>
        {(!user || user.role === "visitor") && (
          <button onClick={() => setOpenAuthModal(true)} className="btn-terracotta">
            {isAr ? "التبديل لحساب الحرفي التجريبي" : "Switch to Demo Artisan Account"}
          </button>
        )}
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-terracotta bg-terracotta/10 p-4 text-sm text-terracotta-dark">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {publishedProduct ? (
        <div className="mt-8 rounded-3xl border border-palm/40 bg-white p-8 text-center shadow-soft">
          <CheckCircle2 className="mx-auto h-14 w-14 text-palm" />
          <h2 className="mt-4 font-serif text-2xl font-bold text-charcoal">
            {isAr ? "تم نشر منتجك ثنائي اللغة بنجاح!" : "Your Bilingual Craft Listing Is Live!"}
          </h2>
          <p className="mt-2 text-sm text-charcoal-muted">
            {publishedProduct.title_en} · {publishedProduct.title_ar} —{" "}
            <strong className="text-palm">{publishedProduct.price_aed} AED</strong>
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/${locale}/products/${publishedProduct.id}`} className="btn-primary">
              {isAr ? "عرض صفحة المنتج" : "View Live Listing"}
            </Link>
            <Link href={`/${locale}/artisan/dashboard`} className="btn-secondary">
              {isAr ? "الذهاب إلى بوابة الحرفي" : "Go to Artisan Dashboard"}
            </Link>
            <button
              onClick={() => {
                setPublishedProduct(null);
                setAnalysis(null);
                setRawDescription("");
                setPriceAed("");
              }}
              className="btn-secondary"
            >
              {isAr ? "إضافة منتج آخر" : "List Another Craft"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Step 1: Capture Artisan Input */}
          <section className="heritage-card p-6 sm:p-8">
            <h2 className="font-serif text-xl font-bold text-charcoal">
              {isAr ? "الخطوة ١: الصورة والوصف الصوتي أو النصي" : "Step 1: Photo, Arabic Voice or Notes, & Confirmed Price"}
            </h2>

            <div className="mt-5 grid gap-6 md:grid-cols-12">
              <div className="space-y-4 md:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-sand bg-ivory">
                  <img
                    src={resolveMediaUrl(imageUrl)}
                    alt="Product preview"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <label className="btn-secondary w-full cursor-pointer">
                  <Upload className="h-4 w-4 text-palm" />
                  <span>{uploading ? (isAr ? "جارٍ الرفع..." : "Uploading...") : isAr ? "رفع صورة المنتج" : "Upload Product Photo"}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="hidden" />
                </label>
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-charcoal-muted">
                    {isAr ? "أو اختر صورة توضيحية تجريبية:" : "Or choose a local demo illustration:"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {DEMO_SAMPLE_IMAGES.map((s) => (
                      <button
                        key={s.url}
                        type="button"
                        onClick={() => setImageUrl(s.url)}
                        className={`rounded-lg border px-2 py-1 text-[11px] ${
                          imageUrl === s.url ? "border-palm bg-palm text-ivory" : "border-sand bg-ivory text-charcoal"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4 md:col-span-7">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {isAr ? "اسم الحرفي أو الورشة *" : "Artisan / Workshop Name *"}
                    </label>
                    <input
                      value={artisanName}
                      onChange={(e) => setArtisanName(e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {isAr ? "السعر المؤكد (بالدرهم الإماراتي) *" : "Confirmed Price (AED) *"}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      value={priceAed}
                      onChange={(e) => setPriceAed(e.target.value)}
                      placeholder="135"
                      className="input-field"
                    />
                    <p className="mt-1 text-[11px] text-charcoal-muted">
                      {isAr ? "لا يقوم الذكاء الاصطناعي باختلاق الأسعار أبداً." : "AI never invents prices — you always set it."}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold">
                      {isAr ? "صف المنتج بصوتك العربي أو بالكتابة" : "Describe Craft (Arabic Voice Dictation or Text)"}
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={handleBrowserArabicDictation}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          listening ? "bg-terracotta text-ivory" : "bg-palm/10 text-palm hover:bg-palm/20"
                        }`}
                      >
                        {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        <span>{listening ? (isAr ? "يستمع..." : "Listening...") : isAr ? "إملاء صوتي عربي" : "Arabic Voice"}</span>
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sand bg-white px-2.5 py-1 text-[11px] font-medium text-charcoal hover:bg-sand-light">
                        <Upload className="h-3 w-3 text-palm" />
                        <span>{uploadingAudio ? "..." : isAr ? "رفع تسجيل صوتي" : "Audio File"}</span>
                        <input type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryOverride("");
                          setRawDescription(
                            "سلة خوص يدوية مصنوعة من سعف نخيل واحة ليوا لتقديم التمور والضيافة الإماراتية، بحجم متوسط ومقبضين مجدولين."
                          );
                          if (!priceAed) setPriceAed("125");
                        }}
                        className="rounded-lg border border-sand bg-ivory px-2.5 py-1 text-[11px] font-medium text-charcoal hover:bg-sand-light"
                      >
                        {isAr ? "مثال خوص سريع" : "Quick Khoos Sample"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryOverride("");
                          setImageUrl("/images/crafts/sadu-textiles.png");
                          setRawDescription("وسادة مجلس منسوجة يدوياً بنقش السدو التراثي من صوف طبيعي بألوان الصحراء.");
                          if (!priceAed) setPriceAed("145");
                        }}
                        className="rounded-lg border border-sand bg-ivory px-2.5 py-1 text-[11px] font-medium text-charcoal hover:bg-sand-light"
                      >
                        {isAr ? "مثال سدو سريع" : "Quick Sadu Sample"}
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    value={rawDescription}
                    onChange={(e) => setRawDescription(e.target.value)}
                    placeholder={
                      isAr
                        ? "مثال: سلة خوص منسوجة يدوياً من سعف نخيل ليوا لتقديم الرطب والقهوة..."
                        : "Type in Arabic or English, or click Arabic Voice to dictate..."
                    }
                    className="input-field"
                  />
                  {voiceNoteStatus && <p className="mt-1 text-xs text-palm">{voiceNoteStatus}</p>}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => handleAnalyze(false)}
                    className="btn-primary"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {analyzing
                        ? isAr
                          ? "جارٍ إعداد المسودة..."
                          : "Structuring Bilingual Draft..."
                        : isAr
                          ? "إنشاء مسودة ثنائية اللغة بالذكاء الاصطناعي"
                          : "Draft Bilingual Listing with AI"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => handleAnalyze(true)}
                    className="btn-secondary"
                  >
                    {isAr ? "الوضع اليدوي بدون ذكاء اصطناعي" : "Manual Entry Mode"}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Step 2: Review Confirmed Facts vs AI Suggestions & Publish */}
          {analysis && (
            <form onSubmit={handlePublish} className="heritage-card space-y-6 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/70 pb-4">
                <div>
                  <h2 className="font-serif text-xl font-bold text-charcoal">
                    {isAr ? "الخطوة ٢: مراجعة وتأكيد المسودة قبل النشر" : "Step 2: Review, Edit & Confirm Before Publishing"}
                  </h2>
                  <p className="mt-1 text-xs text-charcoal-muted">
                    {isAr
                      ? "يمكنك تعديل كل حقل أدناه. يميز النظام بوضوح بين الحقائق المؤكدة منك وبين اقتراحات الذكاء الاصطناعي."
                      : "Every field is fully editable. ATHAR strictly separates your confirmed facts from AI-drafted suggestions."}
                  </p>
                </div>
                <span className="rounded-full bg-palm/10 px-3 py-1 text-xs font-bold text-palm">
                  {analysis.execution_mode === "gemini_multimodal_live"
                    ? `Live Gemini Multimodal (${analysis.provider_used})`
                    : analysis.execution_mode === "ollama_local_live"
                      ? `Live Ollama (${analysis.provider_used})`
                      : analysis.processing_mode === "manual"
                        ? "Manual Entry Mode"
                        : "Local Deterministic Fallback"}{" "}
                  · {analysis.latency_ms} ms
                  {analysis.confidence_indicators?.overall !== undefined
                    ? ` · ${Math.round(analysis.confidence_indicators.overall * 100)}% conf`
                    : ""}
                </span>
              </div>

              {/* Transparency Split: Confirmed Facts vs Missing Fields vs Notices */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-palm/30 bg-palm/5 p-4 text-xs">
                  <p className="font-bold text-palm">
                    {isAr ? "الحقائق المؤكدة من الحرفي" : "Confirmed Artisan Facts"}
                  </p>
                  <ul className="mt-2 space-y-1 text-charcoal">
                    <li>
                      {isAr ? "اسم الحرفي:" : "Artisan:"} <strong>{String(analysis.confirmed_facts.artisan_name)}</strong>
                    </li>
                    <li>
                      {isAr ? "السعر المؤكد:" : "Confirmed Price:"}{" "}
                      <strong>
                        {analysis.confirmed_facts.price_aed ? `${analysis.confirmed_facts.price_aed} AED` : isAr ? "غير محدد بعد" : "Not confirmed yet"}
                      </strong>
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-gold/60 bg-gold/10 p-4 text-xs">
                  <p className="font-bold text-charcoal">
                    {isAr ? "الحقول الناقصة وملاحظات الشفافية" : "Missing Fields & AI Transparency"}
                  </p>
                  {analysis.missing_fields.length > 0 && (
                    <p className="mt-1.5 font-semibold text-terracotta-dark">
                      {isAr ? "مطلوب استكماله:" : "Missing:"} {analysis.missing_fields.join(", ")}
                    </p>
                  )}
                  <ul className="mt-1.5 list-disc space-y-1 ltr:pl-4 rtl:pr-4 text-charcoal-muted">
                    {analysis.safety_notices.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Editable Bilingual Fields */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">English Title (AI Draft — Editable) *</label>
                  <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">العنوان بالعربية (مسودة قابلة للتعديل) *</label>
                  <input required dir="rtl" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">English Description *</label>
                  <textarea rows={3} required value={descEn} onChange={(e) => setDescEn(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">الوصف بالعربية *</label>
                  <textarea rows={3} required dir="rtl" value={descAr} onChange={(e) => setDescAr(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Cultural Heritage Story (EN)</label>
                  <textarea rows={2} value={storyEn} onChange={(e) => setStoryEn(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">القصة التراثية (عربي)</label>
                  <textarea rows={2} dir="rtl" value={storyAr} onChange={(e) => setStoryAr(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Materials (EN)</label>
                  <input value={materialsEn} onChange={(e) => setMaterialsEn(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">المواد (عربي)</label>
                  <input dir="rtl" value={materialsAr} onChange={(e) => setMaterialsAr(e.target.value)} className="input-field" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold">{isAr ? "الفئة *" : "Category *"}</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {categoryLabel(locale, c)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">{isAr ? "السعر المؤكد (درهم) *" : "Final Price (AED) *"}</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={priceAed}
                    onChange={(e) => setPriceAed(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">{isAr ? "التوفر" : "Availability"}</label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as "available" | "made_to_order")}
                    className="input-field"
                  >
                    <option value="available">{isAr ? "متوفر الآن" : "Available Now"}</option>
                    <option value="made_to_order">{isAr ? "يصنع حسب الطلب" : "Made to Order"}</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">{isAr ? "الكمية" : "Quantity"}</label>
                  <input
                    type="number"
                    min={1}
                    value={stockQty}
                    onChange={(e) => setStockQty(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">{isAr ? "وسوم البحث (مفصولة بفاصلة)" : "Discovery Tags (comma-separated)"}</label>
                <input value={tagsCsv} onChange={(e) => setTagsCsv(e.target.value)} className="input-field" />
              </div>

              {/* Mandatory Human Confirmation */}
              <label className="flex items-start gap-3 rounded-2xl border border-palm/40 bg-ivory p-4 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanConfirmed}
                  onChange={(e) => setHumanConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-palm"
                />
                <span className="leading-relaxed text-charcoal">
                  <strong className="text-palm">
                    <ShieldCheck className="me-1 inline h-4 w-4" />
                    {isAr ? "تأكيد الحرفي الإلزامي:" : "Mandatory Artisan Confirmation:"}
                  </strong>{" "}
                  {isAr
                    ? "أقر بأنني راجعت السعر والوصف العربي والإنجليزي والمواد، وأن جميع المعلومات دقيقة وجاهزة للنشر."
                    : "I have reviewed and confirmed the price, bilingual descriptions, materials, and heritage claims before publishing."}
                </span>
              </label>

              <div className="flex justify-end gap-3">
                <button type="submit" disabled={publishing || !humanConfirmed} className="btn-primary !px-7 !py-3">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{publishing ? (isAr ? "جارٍ النشر..." : "Publishing...") : isAr ? "نشر المنتج في السوق" : "Confirm & Publish Listing"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
