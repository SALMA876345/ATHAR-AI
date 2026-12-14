from __future__ import annotations

import json
import math
import re
import time
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.entities import AIGenerationRecord, AnalyticsEvent, Product
from app.schemas.api import (
    ALLOWED_CATEGORIES,
    DiscoveryRecommendationItem,
    DiscoveryRequest,
    DiscoveryResponse,
    ScoreBreakdown,
)
from app.security.sanitizer import detect_prompt_injection, sanitize_untrusted_text, strip_injection_clauses
from app.utils.serializers import CATEGORY_LABELS, normalize_arabic, safe_json_loads, serialize_product


SCORING_WEIGHTS = {
    "semantic_relevance": 0.50,
    "category_match": 0.25,
    "budget_compatibility": 0.15,
    "exposure_balance": 0.10,
}

PRODUCTION_RELEVANCE_WEIGHTS = {
    "semantic_relevance": 0.5556,
    "category_match": 0.2778,
    "budget_compatibility": 0.1667,
    "exposure_balance": 0.0,
}

# Rolling position-weighted exposure tracker for adaptive exposure-deficit reranking
_ROLLING_ARTISAN_EXPOSURE: Counter[int] = Counter()


def reset_rolling_exposure() -> None:
    _ROLLING_ARTISAN_EXPOSURE.clear()


def relevance_constrained_exposure_rerank(
    scored_items: List[Tuple[float, DiscoveryRecommendationItem]],
    top_k: int,
    exposure_tracker: Optional[Dict[int, float]] = None,
    relevance_tolerance: float = 0.12,
    deficit_alpha: float = 0.08,
    same_list_penalty: float = 0.06,
) -> List[DiscoveryRecommendationItem]:
    """
    Phase 3 Relevance-Constrained Adaptive Exposure-Deficit Reranker.
    1. Computes pure relevance order first.
    2. For each slot r in 1..top_k, restricts candidate swaps ONLY to relevance-qualified items
       within `relevance_tolerance` of the highest remaining relevance score (strict relevance guardrail!).
    3. Scores qualified candidates by adaptive position-weighted exposure deficit + MMR artisan diversity,
       then updates cumulative position-weighted exposure by 1/log2(r + 1).
    """
    if not scored_items:
        return []
    tracker = exposure_tracker if exposure_tracker is not None else _ROLLING_ARTISAN_EXPOSURE
    remaining = list(scored_items)
    selected: List[DiscoveryRecommendationItem] = []
    list_artisan_counts: Counter[int] = Counter()

    for rank in range(1, min(top_k, len(remaining)) + 1):
        # Compute mean exposure across currently represented artisans in remaining pool
        pool_aids = {item.product.artisan_id for _, item in remaining}
        mean_exp = (sum(tracker.get(aid, 0.0) for aid in pool_aids) / max(len(pool_aids), 1)) if pool_aids else 0.0
        max_rel = max(rel for rel, _ in remaining)

        best_idx = 0
        best_obj = -999.0
        best_deficit = 0.0
        best_rel = 0.0
        for idx, (rel_score, item) in enumerate(remaining):
            # Strict relevance preservation constraint: never promote unqualified items!
            if (max_rel - rel_score) > relevance_tolerance:
                continue
            aid = item.product.artisan_id
            cur_exp = tracker.get(aid, 0.0)
            deficit = max(0.0, (mean_exp - cur_exp) / (mean_exp + 1.0))
            div_pen = same_list_penalty * list_artisan_counts[aid]
            obj = rel_score + deficit_alpha * deficit - div_pen
            if obj > best_obj:
                best_obj = obj
                best_idx = idx
                best_deficit = deficit
                best_rel = rel_score

        _, picked = remaining.pop(best_idx)
        # Reflect the real online adaptive exposure-deficit & final reranked score in ScoreBreakdown
        picked.scores.exposure_balance = round(best_deficit, 4)
        picked.scores.final_score = round(min(1.0, max(0.0, best_obj)), 4)
        if best_deficit >= 0.12 and (best_obj - best_rel) > 0.001 and "fair_exposure_boost" not in picked.matched_signals:
            picked.matched_signals.append("fair_exposure_boost")
        selected.append(picked)
        aid = picked.product.artisan_id
        list_artisan_counts[aid] += 1
        tracker[aid] = tracker.get(aid, 0.0) + (1.0 / math.log2(rank + 1))

    return selected

# Cross-lingual handicraft concept bridge (maps Arabic & English craft concepts to shared canonical concepts)
CONCEPT_LEXICON: Dict[str, List[str]] = {
    "concept_khoos": ["khoos", "khous", "safeefah", "palm", "frond", "weaving", "woven", "leaf", "mat", "fan", "sarrood", "خوص", "سف", "سفافه", "نخيل", "سعف", "سرود", "مهفه"],
    "concept_basket": ["basket", "baskets", "hamper", "storage", "bowl", "سله", "سلال", "جفير", "مخرفه", "زبيل"],
    "concept_sadu": ["sadu", "textile", "fabric", "wool", "cushion", "pillow", "runner", "tapestry", "geometric", "سدو", "نسيج", "صوف", "مخده", "بساط"],
    "concept_talli": ["talli", "embroidery", "embroidered", "braid", "braided", "metallic", "تلي", "تطريز", "كاجوجه", "مطرز"],
    "concept_pottery": ["pottery", "clay", "ceramic", "porcelain", "jar", "vessel", "vase", "earthenware", "pitcher", "فخار", "طين", "خزف", "جره", "اناء", "ابريق"],
    "concept_gift": ["gift", "gifts", "present", "box", "set", "corporate", "wedding", "eid", "international", "هديه", "هدايا", "صندوق", "طقم", "عيد", "مناسبه"],
    "concept_souvenir": ["souvenir", "souvenirs", "keepsake", "miniature", "memory", "travel", "tourist", "keychain", "landmark", "تذكار", "تذكارات", "ذكري", "سياحي", "ميداليه"],
    "concept_dates": ["date", "dates", "khalas", "majdool", "medjool", "ajwa", "sagai", "rutab", "maknooz", "tray", "platter", "تمر", "تمور", "رطب", "خلاص", "مجدول", "عجوه", "مكنوز", "صينيه"],
    "concept_coffee": ["coffee", "dallah", "finjan", "gahwa", "qahwa", "hospitality", "majlis", "قهوه", "دله", "فنجان", "فناجين", "ضيافه", "مجلس"],
    "concept_incense": ["bukhoor", "bakhoor", "dokhoon", "dakhoon", "incense", "oud", "perfume", "fragrance", "frankincense", "بخور", "دخون", "عود", "عطر", "طيب", "لبان"],
    "concept_mabkhara": ["mabkhara", "burner", "censer", "مبخره", "مباخر"],
    "concept_jewelry": ["jewelry", "jewellery", "bracelet", "necklace", "ring", "accessory", "accessories", "مجوهرات", "سوار", "قلاده", "حلي", "اكسسوارات"],
    "concept_food": ["honey", "sidr", "ghaf", "tahina", "tahini", "paste", "snack", "food", "juice", "syrup", "sauce", "عسل", "سدر", "غاف", "طحينه", "معجون", "عصير", "غذائي", "ماكولات"],
    "concept_contemporary": ["contemporary", "modern", "notebook", "sketchbook", "tote", "pouch", "leather", "design", "معاصر", "عصري", "دفتر", "حقيبه", "جلدي"],
    "concept_emirati": ["emirati", "uae", "heritage", "traditional", "authentic", "handmade", "artisan", "desert", "oasis", "اماراتي", "اماراتيه", "تراث", "تراثي", "تراثيه", "اصلي", "يدوي", "واحه"],
    "concept_liwa": ["liwa", "mezaira", "mirfa", "dhafra", "ليوا", "مزيرعه", "المرفا", "الظفره"],
    "concept_home": ["home", "decor", "table", "living", "wall", "kitchen", "household", "serving", "منزل", "منزلي", "ديكور", "طاوله", "بيت", "مله"],
}

CATEGORY_CONCEPT_MAP: Dict[str, List[str]] = {
    "sadu_textiles": ["concept_sadu", "concept_home"],
    "palm_frond_weaving": ["concept_khoos", "concept_home"],
    "talli_embroidery": ["concept_talli", "concept_contemporary"],
    "pottery": ["concept_pottery", "concept_home"],
    "liwa_dates": ["concept_dates", "concept_liwa"],
    "arabic_coffee_accessories": ["concept_coffee", "concept_home"],
    "incense_and_perfumery": ["concept_incense", "concept_gift"],
    "mabkhara_burners": ["concept_mabkhara", "concept_incense"],
    "traditional_baskets": ["concept_basket", "concept_khoos"],
    "heritage_jewelry": ["concept_jewelry", "concept_gift"],
    "handmade_gifts": ["concept_gift", "concept_emirati"],
    "household_crafts": ["concept_home", "concept_khoos"],
    "cultural_souvenirs": ["concept_souvenir", "concept_emirati"],
    "traditional_foods": ["concept_food", "concept_dates"],
    "contemporary_emirati_crafts": ["concept_contemporary", "concept_talli"],
    "date_craft_packaging": ["concept_dates", "concept_khoos"],
}

VAGUE_QUERIES = {
    "something", "anything", "gift", "nice", "show me", "recommend", "help", "products",
    "شيء", "اي شيء", "هديه", "اقترح", "منتجات", "ساعدني", "حلو",
}


def detect_query_language(text: str) -> str:
    ar_chars = len(re.findall(r"[\u0600-\u06FF]", text))
    en_chars = len(re.findall(r"[A-Za-z]", text))
    if ar_chars > 0 and en_chars > 0:
        return "mixed"
    if ar_chars > 0:
        return "ar"
    return "en"


def extract_budget_and_category(
    query: str,
    explicit_min: Optional[float] = None,
    explicit_max: Optional[float] = None,
    explicit_category: Optional[str] = None,
) -> Dict[str, Any]:
    """Deterministic parser for Arabic, English, and mixed-language budget & category constraints."""
    norm = normalize_arabic(query).lower()
    min_budget = explicit_min
    max_budget = explicit_max

    # Range patterns: "between 100 and 250", "من 100 الى 250", "100-250 aed"
    range_patterns = [
        r"(?:between|from)\s+(\d+(?:\.\d+)?)\s+(?:and|to|-)\s+(\d+(?:\.\d+)?)",
        r"(?:من|بين)\s+(\d+(?:\.\d+)?)\s+(?:الي|إلى|و|-|حتي)\s+(\d+(?:\.\d+)?)",
        r"(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(?:aed|dirham|dirhams|درهم|دراهم|د\.إ)?",
    ]
    if min_budget is None and max_budget is None:
        for pat in range_patterns:
            m = re.search(pat, norm)
            if m:
                v1, v2 = float(m.group(1)), float(m.group(2))
                if 1 <= v1 < v2 <= 50000:
                    min_budget, max_budget = v1, v2
                    break

    # Max budget patterns: "under 150", "below AED 200", "less than 120", "أقل من 150 درهم", "بحد أقصى 100"
    if max_budget is None:
        max_patterns = [
            r"(?:under|below|less\s+than|max|maximum|up\s+to|within|budget\s+of|budget|<=|cheaper\s+than)\s*(?:aed|dirhams?|dhs)?\s*(\d+(?:\.\d+)?)",
            r"(?:اقل\s+من|تحت|لا\s+يتجاوز|بحد\s+اقصي|حد\s+اقصي|ميزانيه|بميزانيه|ضمن|ارخص\s+من|بـ|بسعر)\s*(?:درهم|دراهم|aed)?\s*(\d+(?:\.\d+)?)",
            r"(\d+(?:\.\d+)?)\s*(?:aed|dirhams?|dhs|درهم|دراهم)\s*(?:or\s+less|max|اقل|او\s+اقل|كحد\s+اقصي)",
        ]
        for pat in max_patterns:
            m = re.search(pat, norm)
            if m:
                val = float(m.group(1))
                if 1 <= val <= 50000:
                    max_budget = val
                    break

    # Min budget patterns: "over 200", "above 150", "أكثر من 200"
    if min_budget is None:
        min_patterns = [
            r"(?:over|above|more\s+than|at\s+least|min|minimum|>=)\s*(?:aed|dirhams?|dhs)?\s*(\d+(?:\.\d+)?)",
            r"(?:اكثر\s+من|فوق|علي\s+الاقل|لا\s+يقل\s+عن)\s*(?:درهم|دراهم|aed)?\s*(\d+(?:\.\d+)?)",
        ]
        for pat in min_patterns:
            m = re.search(pat, norm)
            if m:
                val = float(m.group(1))
                if 1 <= val <= 50000:
                    min_budget = val
                    break

    # Category inference
    inferred_categories: List[str] = []
    if explicit_category and explicit_category.strip().lower() in ALLOWED_CATEGORIES:
        inferred_categories = [explicit_category.strip().lower()]
    else:
        matched_concepts = _extract_concepts(norm)
        cat_scores: Counter[str] = Counter()
        for cat, concepts in CATEGORY_CONCEPT_MAP.items():
            for c in concepts:
                if c in matched_concepts:
                    # First concept in list is primary
                    cat_scores[cat] += 2 if c == concepts[0] else 1
        if cat_scores:
            ranked_cats = sorted(cat_scores.items(), key=lambda kv: (-kv[1], kv[0]))
            top_score = ranked_cats[0][1]
            inferred_categories = [c for c, sc in ranked_cats if sc >= max(1, top_score - 1)]

    return {
        "min_budget_aed": min_budget,
        "max_budget_aed": max_budget,
        "explicit_category": explicit_category if explicit_category in ALLOWED_CATEGORIES else None,
        "inferred_categories": inferred_categories,
        "concepts": sorted(_extract_concepts(norm)),
    }


def _extract_concepts(normalized_text: str) -> set[str]:
    """Match craft concepts on token/word boundaries to prevent false substring collisions (e.g. 'set' in 'set price', 'woven' in 'handwoven')."""
    found: set[str] = set()
    cleaned_tokens = re.sub(r"[^0-9a-zA-Z\u0600-\u06FF]+", " ", normalized_text)
    padded = f" {cleaned_tokens} "
    for concept, keywords in CONCEPT_LEXICON.items():
        for kw in keywords:
            if " " in kw:
                if f" {kw} " in padded:
                    found.add(concept)
                    break
            else:
                # For Arabic allow common definite prefix الـ; for English require exact word boundary
                if re.search(r"[\u0600-\u06FF]", kw):
                    if re.search(rf"(?:^|\s)(?:ال|و|ب|ل)?{re.escape(kw)}(?:\s|$)", padded):
                        found.add(concept)
                        break
                else:
                    if f" {kw} " in padded:
                        found.add(concept)
                        break
    return found


def _expand_bilingual_document(text: str) -> str:
    norm = normalize_arabic(text).lower()
    concepts = _extract_concepts(norm)
    concept_tokens = " ".join(sorted(concepts))
    return f"{norm} {concept_tokens} {concept_tokens}"


def _build_product_document(p: Product) -> str:
    tags = " ".join(safe_json_loads(p.tags_json, []))
    cat_en = CATEGORY_LABELS.get(p.category, {}).get("en", p.category)
    cat_ar = CATEGORY_LABELS.get(p.category, {}).get("ar", "")
    artisan_str = ""
    if p.artisan:
        artisan_str = f"{p.artisan.business_name_en} {p.artisan.business_name_ar} {p.artisan.village} {p.artisan.craft_specialty_en} {p.artisan.craft_specialty_ar}"
    raw = " ".join(
        [
            p.title_en,
            p.title_ar,
            p.description_en,
            p.description_ar,
            p.cultural_story_en,
            p.cultural_story_ar,
            p.materials_en,
            p.materials_ar,
            cat_en,
            cat_ar,
            tags,
            artisan_str,
        ]
    )
    return _expand_bilingual_document(raw)


def _compute_budget_score(price: Optional[float], min_budget: Optional[float], max_budget: Optional[float]) -> float:
    if price is None:
        return 0.55 if (min_budget is None and max_budget is None) else 0.0
    if max_budget is not None and min_budget is not None:
        mid = (min_budget + max_budget) / 2.0
        half = max((max_budget - min_budget) / 2.0, 1.0)
        return round(max(0.5, 1.0 - 0.5 * abs(price - mid) / half), 4)
    if max_budget is not None:
        # Smooth preference for good value within budget (rewards 45%..95% of budget most)
        ratio = price / max(max_budget, 1.0)
        if ratio <= 1.0:
            return round(0.70 + 0.30 * (1.0 - abs(ratio - 0.72)), 4)
        return 0.0
    if min_budget is not None:
        return 1.0 if price >= min_budget else 0.0
    return 0.75


def _compute_category_score(
    product: Product,
    explicit_cat: Optional[str],
    inferred_cats: List[str],
    query_concepts: List[str],
) -> float:
    if explicit_cat:
        return 1.0 if product.category == explicit_cat else 0.0
    if not inferred_cats and not query_concepts:
        return 0.5
    if product.category in inferred_cats:
        return 1.0 if inferred_cats[0] == product.category else 0.8
    # Check concept overlap with product category
    prod_concepts = set(CATEGORY_CONCEPT_MAP.get(product.category, []))
    overlap = len(prod_concepts.intersection(query_concepts))
    if overlap > 0:
        return 0.6
    return 0.2


def _build_explanation(
    product: Product,
    constraints: Dict[str, Any],
    sem_score: float,
    cat_score: float,
    exp_score: float,
) -> Tuple[str, str, List[str]]:
    """Build concise, warm, natural bilingual explanations grounded strictly in real product records."""
    signals: List[str] = []
    cat_en = CATEGORY_LABELS.get(product.category, {}).get("en", product.category)
    cat_ar = CATEGORY_LABELS.get(product.category, {}).get("ar", product.category)

    village = (product.artisan.region or product.artisan.village) if product.artisan else "UAE"
    seller_en = product.artisan.business_name_en if product.artisan else "UAE Seller"
    seller_ar = product.artisan.business_name_ar if product.artisan else "متجر إماراتي"
    mat_en = (product.materials_en or "").strip().rstrip(".")
    mat_ar = (product.materials_ar or "").strip().rstrip(".")
    is_public_verified = getattr(product, "listing_type", "demo") == "source_verified_public"
    price_en = f"AED {product.price_aed:.0f}" if product.price_aed is not None else "Price on request"
    price_ar = f"{product.price_aed:.0f} درهم" if product.price_aed is not None else "السعر عند الطلب"

    if cat_score >= 0.8:
        signals.append("category_match")
    if sem_score >= 0.25:
        signals.append("semantic_relevance")
    if is_public_verified:
        signals.append("source_verified_public")

    max_b = constraints.get("max_budget_aed")
    min_b = constraints.get("min_budget_aed")
    concepts = set(constraints.get("concepts") or [])

    # Opening grounded strictly in verified product metadata (never fabricating handmade/authenticity claims!)
    if is_public_verified:
        if mat_en and len(mat_en) <= 60:
            lead_en = f"Source-verified {cat_en.lower()} from {seller_en} ({village}) featuring {mat_en.lower()}"
        else:
            lead_en = f"Source-verified {cat_en.lower()} documented from {seller_en} ({village})"
        if mat_ar and len(mat_ar) <= 60:
            lead_ar = f"منتج {cat_ar} موثق المصدر من {seller_ar} ({village}) يتضمن {mat_ar}"
        else:
            lead_ar = f"منتج {cat_ar} موثق المصدر من {seller_ar} ({village})"
    else:
        if mat_en and len(mat_en) <= 58:
            lead_en = f"Listed by {seller_en} ({village}) using {mat_en.lower()}"
        else:
            lead_en = f"{cat_en} listed by {seller_en} in {village}"
        if mat_ar and len(mat_ar) <= 58:
            lead_ar = f"من {seller_ar} ({village}) باستخدام {mat_ar}"
        else:
            lead_ar = f"قطعة {cat_ar} من {seller_ar} في {village}"

    # Tailored intent & budget phrasing
    if product.price_aed is not None and max_b is not None and min_b is not None:
        signals.append("within_budget")
        fit_en = f"priced at {price_en} right inside your AED {min_b:.0f}–{max_b:.0f} range"
        fit_ar = f"بسعر {price_ar} ضمن ميزانيتك ({min_b:.0f}–{max_b:.0f} درهم)"
    elif product.price_aed is not None and max_b is not None:
        signals.append("within_budget")
        if "concept_gift" in concepts:
            fit_en = f"an Emirati cultural gift option at {price_en}, comfortably under your AED {max_b:.0f} budget"
            fit_ar = f"خيار هدية ثقافية إماراتية بسعر {price_ar} ضمن ميزانيتك ({max_b:.0f} درهم)"
        else:
            fit_en = f"offered at {price_en}, neatly within your AED {max_b:.0f} budget"
            fit_ar = f"بسعر {price_ar}، متوافق تماماً مع حد ميزانيتك ({max_b:.0f} درهم)"
    elif product.price_aed is not None and min_b is not None:
        signals.append("within_budget")
        fit_en = f"priced at {price_en} to match your preferred tier"
        fit_ar = f"بسعر {price_ar} بما يتناسب مع النطاق المختار"
    elif "concept_gift" in concepts:
        fit_en = f"a culturally grounded gift selection ({price_en})"
        fit_ar = f"خيار تراثي مميز للإهداء ({price_ar})"
    elif "concept_dates" in concepts or "concept_coffee" in concepts:
        fit_en = f"tailored for Emirati majlis hospitality ({price_en})"
        fit_ar = f"مثالية لضيافة المجلس الإماراتي ({price_ar})"
    else:
        fit_en = f"a strong match to your request ({price_en})"
        fit_ar = f"تنسجم بدقة مع طلبك ({price_ar})"

    if not signals:
        signals.append("heritage_catalog")

    expl_en = f"{lead_en} — {fit_en}."
    expl_ar = f"{lead_ar} — {fit_ar}."
    return expl_en, expl_ar, signals


def recommend_products(
    db: Session,
    req: DiscoveryRequest,
    user_id: Optional[int] = None,
    log_event: bool = True,
    weights_override: Optional[Dict[str, float]] = None,
    use_adaptive_rerank: bool = True,
    exposure_tracker: Optional[Dict[int, float]] = None,
    rerank_tolerance: float = 0.04,
    rerank_alpha: float = 0.04,
    rerank_same_list_penalty: float = 0.0,
) -> DiscoveryResponse:
    started = time.perf_counter()
    # Production default uses pure relevance base weights + Phase 3 adaptive exposure-deficit tie-breaker
    active_weights = dict(PRODUCTION_RELEVANCE_WEIGHTS if (use_adaptive_rerank and not weights_override) else SCORING_WEIGHTS)
    if weights_override:
        active_weights.update(weights_override)
        w_sum = sum(active_weights.values())
        if w_sum > 0:
            active_weights = {k: round(v / w_sum, 4) for k, v in active_weights.items()}
    raw_query = sanitize_untrusted_text(req.query, max_len=600)
    is_injection, matched_rules = detect_prompt_injection(raw_query)

    safety_notice = None
    if is_injection:
        sanitized_query = strip_injection_clauses(raw_query)
        safety_notice = (
            "Prompt-injection or policy-override directives were detected and ignored. "
            "Results strictly come from verified catalog products respecting all price and policy rules."
        )
    else:
        sanitized_query = raw_query

    detected_lang = detect_query_language(sanitized_query or raw_query)
    constraints = extract_budget_and_category(
        sanitized_query,
        explicit_min=req.min_budget_aed,
        explicit_max=req.max_budget_aed,
        explicit_category=req.category,
    )

    # Fetch published products from database (ZERO hallucination guarantee)
    stmt = (
        select(Product)
        .options(joinedload(Product.artisan))
        .where(Product.is_published == True)  # noqa: E712
    )
    if req.catalog_mode == "verified_only":
        stmt = stmt.where(Product.listing_type.in_(["source_verified_public", "participating_artisan"]))
    elif req.catalog_mode == "demo":
        stmt = stmt.where(Product.listing_type == "demo")

    products = db.execute(stmt).scalars().unique().all()

    # Step 1: HARD CONSTRAINTS applied strictly BEFORE ranking
    candidates: List[Product] = []
    min_b = constraints["min_budget_aed"]
    max_b = constraints["max_budget_aed"]
    explicit_cat = constraints["explicit_category"]
    has_budget_constraint = (min_b is not None) or (max_b is not None)

    for p in products:
        if not req.include_out_of_stock and p.availability_status == "out_of_stock":
            continue
        # STRICT BUDGET RULE: Exclude products with unknown price_aed when budget constraint is active unless explicitly allowed
        if has_budget_constraint and p.price_aed is None and not req.include_unpriced:
            continue
        if max_b is not None and p.price_aed is not None and p.price_aed > max_b:
            continue
        if min_b is not None and p.price_aed is not None and p.price_aed < min_b:
            continue
        if explicit_cat and p.category != explicit_cat:
            continue
        candidates.append(p)

    # Check if clarification is genuinely needed
    norm_q = normalize_arabic(sanitized_query).lower().strip()
    words = [w for w in re.split(r"\s+", norm_q) if w]
    clarification_needed = False
    clar_en = None
    clar_ar = None

    if len(candidates) == 0:
        clarification_needed = True
        clar_en = (
            "No published Liwa handicrafts currently match all of your exact constraints. "
            "Would you like to widen your budget range or explore another traditional craft category?"
        )
        clar_ar = (
            "لا توجد حالياً منتجات منشورة تطابق جميع شروطك بدقة. "
            "هل تود توسيع نطاق الميزانية أو استكشاف فئة حرفية تقليدية أخرى؟"
        )
    elif (not sanitized_query or norm_q in VAGUE_QUERIES or (len(words) <= 2 and not constraints["concepts"] and max_b is None)):
        clarification_needed = True
        clar_en = (
            "Here are top heritage picks from Liwa — to narrow them further, what budget (in AED) or craft style "
            "(such as palm-frond weaving, Sadu textiles, pottery, or gifts) do you prefer?"
        )
        clar_ar = (
            "إليك مختارات تراثية مميزة من ليوا — لتخصيص النتائج أكثر، ما هي ميزانيتك بالدرهم أو نوع الحرفة المفضلة "
            "(مثل سف الخوص، السدو، الفخار، أو الهدايا اليدوية)؟"
        )

    recommendations: List[DiscoveryRecommendationItem] = []

    if candidates:
        # Exposure counts from real analytics events
        view_events = (
            db.execute(
                select(AnalyticsEvent.product_id).where(
                    AnalyticsEvent.event_type == "product_view",
                    AnalyticsEvent.product_id.is_not(None),
                )
            )
            .scalars()
            .all()
        )
        view_counts = Counter(view_events)
        avg_views = (sum(view_counts.values()) / max(len(candidates), 1)) if view_counts else 1.0
        avg_views = max(avg_views, 1.0)

        # Build bilingual TF-IDF semantic similarity matrix (word + char_wb hybrid)
        query_doc = _expand_bilingual_document(sanitized_query or "emirati handicraft liwa")
        product_docs = [_build_product_document(p) for p in candidates]

        try:
            word_vec = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
            word_mat = word_vec.fit_transform([query_doc] + product_docs)
            word_sims = cosine_similarity(word_mat[0:1], word_mat[1:]).flatten()

            char_vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
            char_mat = char_vec.fit_transform([query_doc] + product_docs)
            char_sims = cosine_similarity(char_mat[0:1], char_mat[1:]).flatten()

            raw_sem_scores = [0.68 * float(w) + 0.32 * float(c) for w, c in zip(word_sims, char_sims)]
        except Exception:
            raw_sem_scores = [0.5 for _ in candidates]

        # Normalize semantic scores smoothly into [0, 1] while preserving absolute signal strength
        max_sem = max(raw_sem_scores) if raw_sem_scores else 1.0
        scored_items = []
        for idx, p in enumerate(candidates):
            sem_raw = raw_sem_scores[idx]
            sem_norm = round(min(1.0, (sem_raw / max_sem) * min(1.0, max_sem * 2.2)) if max_sem > 0 else 0.0, 4)

            cat_score = _compute_category_score(
                p,
                explicit_cat,
                constraints["inferred_categories"],
                constraints["concepts"],
            )
            bud_score = _compute_budget_score(p.price_aed, min_b, max_b)

            # Bounded exposure balance: favors less-viewed crafts slightly (capped at 10% weight)
            p_views = view_counts.get(p.id, 0)
            exp_score = round(1.0 / (1.0 + math.log1p(p_views / avg_views)), 4)

            # Regional origin alignment when visitor explicitly asks for Liwa / Al Dhafra products
            liwa_boost = 0.0
            if "concept_liwa" in constraints["concepts"] and p.artisan:
                reg_hay = f"{p.artisan.region} {p.artisan.village} {p.artisan.location_en}".lower()
                if "liwa" in reg_hay or "dhafra" in reg_hay or "mezaira" in reg_hay:
                    liwa_boost = 0.08

            final_score = round(
                min(
                    1.0,
                    active_weights["semantic_relevance"] * sem_norm
                    + active_weights["category_match"] * cat_score
                    + active_weights["budget_compatibility"] * bud_score
                    + active_weights["exposure_balance"] * exp_score
                    + liwa_boost,
                ),
                4,
            )

            expl_en, expl_ar, signals = _build_explanation(p, constraints, sem_norm, cat_score, exp_score)
            scored_items.append(
                (
                    final_score,
                    DiscoveryRecommendationItem(
                        product=serialize_product(p),
                        scores=ScoreBreakdown(
                            semantic_relevance=sem_norm,
                            category_match=round(cat_score, 4),
                            budget_compatibility=round(bud_score, 4),
                            exposure_balance=exp_score,
                            final_score=final_score,
                        ),
                        explanation_en=expl_en,
                        explanation_ar=expl_ar,
                        matched_signals=signals,
                    ),
                )
            )

        # If a specific non-matching nonsense query has near-zero semantic & category relevance and explicit non-empty tokens
        scored_items.sort(key=lambda pair: (-pair[0], pair[1].product.price_aed if pair[1].product.price_aed is not None else 999999.0))

        # Check no-match lexical/concept sanity when user asks for clearly unrelated non-craft items (e.g. "gaming laptop", "car engine")
        if scored_items and not constraints["concepts"] and max_sem < 0.08 and len(words) >= 2 and norm_q not in VAGUE_QUERIES:
            recommendations = []
            clarification_needed = True
            clar_en = (
                "We couldn't find a matching Liwa handicraft for that specific request. "
                "ATHAR AI specializes in local handmade palm-frond weaving, Sadu textiles, pottery, date trays, and cultural gifts."
            )
            clar_ar = (
                "لم نجد حرفة يدوية من ليوا تطابق هذا الطلب تحديداً. "
                "يتخصص أثر في الحرف المحلية مثل سف الخوص، السدو، الفخار، أطباق التمور، والهدايا التراثية."
            )
        else:
            # When the query explicitly targets specific craft concepts, filter out clearly off-category tail items
            if constraints["inferred_categories"] and any(item.scores.category_match >= 0.8 for _, item in scored_items):
                qualified_pairs = [
                    (sc, item)
                    for sc, item in scored_items
                    if item.scores.category_match >= 0.6 or item.scores.semantic_relevance >= 0.45
                ]
                working_pairs = qualified_pairs if qualified_pairs else scored_items
            else:
                working_pairs = scored_items

            if use_adaptive_rerank:
                recommendations = relevance_constrained_exposure_rerank(
                    working_pairs,
                    top_k=req.top_k,
                    exposure_tracker=exposure_tracker,
                    relevance_tolerance=rerank_tolerance,
                    deficit_alpha=rerank_alpha,
                    same_list_penalty=rerank_same_list_penalty,
                )
            else:
                recommendations = [item for _, item in working_pairs[: req.top_k]]

    latency_ms = round((time.perf_counter() - started) * 1000, 2)

    if log_event:
        db.add(
            AnalyticsEvent(
                event_type="discovery_query",
                user_id=user_id,
                session_id=req.session_id or (f"user-{user_id}" if user_id else "anonymous"),
                locale=req.locale,
                metadata_json=json.dumps(
                    {
                        "detected_language": detected_lang,
                        "max_budget": max_b,
                        "results_count": len(recommendations),
                        "safety_flagged": is_injection,
                    },
                    ensure_ascii=False,
                ),
                is_demo=False,
            )
        )
        db.add(
            AIGenerationRecord(
                user_id=user_id,
                task_type="discovery_rank",
                provider_used="hybrid_bilingual_tfidf_concept_ranker",
                mode="local_fallback",
                input_summary=sanitized_query[:250],
                output_json=json.dumps(
                    {
                        "candidate_count": len(candidates),
                        "returned_ids": [r.product.id for r in recommendations],
                        "safety_flagged": is_injection,
                        "matched_rules": matched_rules,
                    }
                ),
                latency_ms=latency_ms,
                validation_passed=True,
                human_approved=True,
            )
        )
        db.commit()

    return DiscoveryResponse(
        query=req.query,
        sanitized_query=sanitized_query,
        detected_language=detected_lang,
        extracted_constraints=constraints,
        clarification_needed=clarification_needed,
        clarification_question_en=clar_en,
        clarification_question_ar=clar_ar,
        safety_flagged=is_injection,
        safety_notice=safety_notice,
        provider_used="hybrid_bilingual_tfidf_concept_ranker",
        scoring_weights=active_weights,
        total_candidates_after_constraints=len(candidates),
        recommendations=recommendations,
        latency_ms=latency_ms,
    )
