const SERVER_BACKEND_ORIGIN = (process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" ? "/api/v1" : `${SERVER_BACKEND_ORIGIN}/api/v1`);

export const BACKEND_ORIGIN = API_BASE_URL.startsWith("http")
  ? API_BASE_URL.replace(/\/api\/v1\/?$/, "")
  : "";

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return "/images/crafts/palm-weaving.png";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) return BACKEND_ORIGIN ? `${BACKEND_ORIGIN}${url}` : url;
  return url;
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "ssr-session";
  let sid = window.localStorage.getItem("athar_session_id");
  if (!sid) {
    sid = `athar-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem("athar_session_id", sid);
  }
  return sid;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("athar_token");
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem("athar_token", token);
  } else {
    window.localStorage.removeItem("athar_token");
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function emitBackendWakeState(waking: boolean): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("athar:backend-wake", { detail: { waking } }));
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const token = options.token !== undefined ? options.token : getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const method = (options.method || "GET").toUpperCase();
  const maxAttempts = method === "GET" ? 4 : 2;
  const retryDelaysMs = [3000, 6000, 10000];
  let wokeBannerShown = false;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let slowTimer: ReturnType<typeof setTimeout> | null = null;
    if (typeof window !== "undefined") {
      slowTimer = setTimeout(() => {
        wokeBannerShown = true;
        emitBackendWakeState(true);
      }, 3500);
    }

    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        cache: "no-store",
      });
      if (slowTimer) clearTimeout(slowTimer);

      // Render Free cold starts can briefly return 502/503/504 while waking up (~30-50s)
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts - 1) {
        wokeBannerShown = true;
        emitBackendWakeState(true);
        await new Promise((r) => setTimeout(r, retryDelaysMs[attempt] ?? 8000));
        continue;
      }

      if (wokeBannerShown) {
        emitBackendWakeState(false);
      }

      if (res.status === 204) {
        return undefined as T;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : Array.isArray(data?.detail)
              ? data.detail.map((d: { msg?: string }) => d.msg).join(", ")
              : `Request failed (${res.status})`;
        throw new ApiError(detail, res.status);
      }
      return data as T;
    } catch (err) {
      if (slowTimer) clearTimeout(slowTimer);
      if (err instanceof ApiError) {
        if (wokeBannerShown) emitBackendWakeState(false);
        throw err;
      }
      if (attempt < maxAttempts - 1) {
        wokeBannerShown = true;
        emitBackendWakeState(true);
        await new Promise((r) => setTimeout(r, retryDelaysMs[attempt] ?? 8000));
        continue;
      }
      if (wokeBannerShown) emitBackendWakeState(false);
      throw err;
    }
  }

  throw new ApiError("Service temporarily waking up. Please retry in a moment.", 503);
}

// --- Shared TypeScript Domain Types ---

export interface UserSummary {
  id: number;
  email: string;
  full_name: string;
  full_name_ar?: string | null;
  role: "visitor" | "artisan" | "organizer";
  preferred_locale: "en" | "ar";
  is_demo: boolean;
  artisan_id?: number | null;
  artisan_slug?: string | null;
}

export interface Artisan {
  id: number;
  user_id: number;
  slug: string;
  business_name_en: string;
  business_name_ar: string;
  craft_specialty_en: string;
  craft_specialty_ar: string;
  bio_en: string;
  bio_ar: string;
  heritage_story_en: string;
  heritage_story_ar: string;
  location_en: string;
  location_ar: string;
  village: string;
  avatar_url: string;
  cover_url: string;
  years_active: number;
  qr_code_token: string;
  short_code?: string | null;
  product_count: number;
  listing_type: "source_verified_public" | "participating_artisan" | "demo";
  source_url: string;
  region: string;
  verified_at: string;
  is_participating_seller: boolean;
  is_demo: boolean;
  created_at: string;
}

export interface ProductArtisanBrief {
  id: number;
  slug: string;
  business_name_en: string;
  business_name_ar: string;
  craft_specialty_en: string;
  craft_specialty_ar: string;
  village: string;
  location_en: string;
  location_ar: string;
  region?: string;
  listing_type: "source_verified_public" | "participating_artisan" | "demo";
  source_url?: string;
  is_participating_seller?: boolean;
  is_demo: boolean;
}

export interface Product {
  id: number;
  artisan_id: number;
  slug: string;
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
  price_aed: number | null;
  availability_status: "available" | "made_to_order" | "out_of_stock" | "check_with_seller";
  stock_quantity: number;
  dimensions_note: string;
  image_url: string;
  listing_type: "source_verified_public" | "participating_artisan" | "demo";
  source_url: string;
  image_source_url: string;
  image_license: string;
  image_is_representative: boolean;
  verified_at: string;
  verification_status: string;
  external_product_code?: string | null;
  is_published: boolean;
  human_confirmed: boolean;
  ai_generated_metadata: Record<string, unknown>;
  is_demo: boolean;
  created_at: string;
  artisan?: ProductArtisanBrief | null;
}

export interface CulturalStory {
  id: number;
  slug: string;
  craft_key: string;
  title_en: string;
  title_ar: string;
  subtitle_en: string;
  subtitle_ar: string;
  story_en: string;
  story_ar: string;
  heritage_context_en: string;
  heritage_context_ar: string;
  source_name: string;
  source_url: string;
  image_url: string;
}

export interface CatalogSummary {
  researched_businesses: number;
  consenting_participating_sellers: number;
  demo_workshops: number;
  verified_products: number;
  verified_liwa_al_dhafra_products: number;
  verified_products_with_published_price: number;
  verified_products_price_on_request: number;
  participating_products: number;
  demo_products: number;
  total_published_products: number;
  cultural_stories_count: number;
}

export interface DiscoveryRecommendation {
  product: Product;
  scores: {
    semantic_relevance: number;
    category_match: number;
    budget_compatibility: number;
    exposure_balance: number;
    final_score: number;
  };
  explanation_en: string;
  explanation_ar: string;
  matched_signals: string[];
}

export interface DiscoveryResponse {
  query: string;
  sanitized_query: string;
  detected_language: string;
  extracted_constraints: {
    min_budget_aed?: number | null;
    max_budget_aed?: number | null;
    explicit_category?: string | null;
    inferred_categories: string[];
    concepts: string[];
  };
  clarification_needed: boolean;
  clarification_question_en?: string | null;
  clarification_question_ar?: string | null;
  safety_flagged: boolean;
  safety_notice?: string | null;
  provider_used: string;
  scoring_weights: Record<string, number>;
  total_candidates_after_constraints: number;
  recommendations: DiscoveryRecommendation[];
  latency_ms: number;
}

export interface FavoriteItem {
  id: number;
  target_type: "product" | "artisan";
  product_id?: number | null;
  artisan_id?: number | null;
  created_at: string;
  product?: Product | null;
  artisan?: Artisan | null;
}

export interface PassportStamp {
  id: number;
  artisan_id: number;
  artisan_slug: string;
  artisan_name_en: string;
  artisan_name_ar: string;
  craft_specialty_en: string;
  craft_specialty_ar: string;
  village: string;
  stamp_title_en: string;
  stamp_title_ar: string;
  verification_method: string;
  collected_at: string;
}

export interface HeritagePassport {
  passport_code: string;
  title_en: string;
  title_ar: string;
  stamps_count: number;
  total_artisans_available: number;
  progress_percent: number;
  stamps: PassportStamp[];
  verification_disclaimer_en: string;
  verification_disclaimer_ar: string;
}

export interface InquiryItem {
  id: number;
  visitor_id: number;
  artisan_id: number;
  product_id?: number | null;
  visitor_name: string;
  visitor_contact: string;
  message: string;
  quantity: number;
  context_channel: "during_festival" | "post_festival_storefront";
  status: "new" | "reviewed" | "replied" | "completed" | "archived";
  artisan_reply?: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  artisan_name_en?: string | null;
  artisan_name_ar?: string | null;
  product_title_en?: string | null;
  product_title_ar?: string | null;
  product_price_aed?: number | null;
}
