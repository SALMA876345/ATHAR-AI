"""Generate an editable 10-slide competition PowerPoint deck for ATHAR AI | أثر.

Output: competition_submission/ATHAR_AI_Final_Pitch.pptx
Also generates a clean Liwa-branded chart of the brand-new Frozen 30-Query Truly Unseen Benchmark
at competition_submission/charts/unseen_30q_benchmark.png for Slide 8.
"""

from __future__ import annotations

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parents[2]
SUB_DIR = ROOT / "competition_submission"
SHOTS_DIR = SUB_DIR / "screenshots"
CHARTS_DIR = SUB_DIR / "charts"
CHARTS_DIR.mkdir(parents=True, exist_ok=True)

# Liwa Oasis Palette
IVORY = RGBColor(0xF8, 0xF5, 0xEE)
SAND_LIGHT = RGBColor(0xF1, 0xE8, 0xD8)
SAND = RGBColor(0xD8, 0xC3, 0xA5)
PALM = RGBColor(0x21, 0x4E, 0x3B)
PALM_DARK = RGBColor(0x16, 0x38, 0x2A)
TERRACOTTA = RGBColor(0xB6, 0x6A, 0x50)
GOLD = RGBColor(0xC3, 0xA3, 0x6B)
CHARCOAL = RGBColor(0x22, 0x2B, 0x26)
MUTED = RGBColor(0x5A, 0x65, 0x5E)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def build_unseen_chart() -> Path:
    """Create a publication-clean dual-panel chart from frozen_unseen_30q_results.json."""
    res_path = ROOT / "data" / "evaluation" / "frozen_unseen_30q_results.json"
    data = json.loads(res_path.read_text(encoding="utf-8"))["results"]

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.5, 4.1), dpi=220)
    fig.patch.set_facecolor("#F8F5EE")
    for ax in (ax1, ax2):
        ax.set_facecolor("#FFFFFF")
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
        ax.spines["left"].set_color("#D8C3A5")
        ax.spines["bottom"].set_color("#D8C3A5")
        ax.tick_params(colors="#222B26", labelsize=9)

    # Panel 1: Retrieval Quality on 30 Truly Unseen Queries
    labels1 = ["Keyword\nBaseline", "Fair BM25\n(+Bounds)", "ATHAR\n(0% Bal.)", "ATHAR Prod\n(Tie-Break)"]
    keys1 = ["baseline_a_keyword", "baseline_b_fair_bm25", "athar_no_balancing_0pct", "athar_phase3_frozen_production"]
    ndcg = [data[k]["ndcg_5"] for k in keys1]
    recall = [data[k]["recall_5"] for k in keys1]
    x = np.arange(len(labels1))
    w = 0.35
    b1 = ax1.bar(x - w / 2, ndcg, w, label="nDCG@5", color="#214E3B", edgecolor="none")
    b2 = ax1.bar(x + w / 2, recall, w, label="Recall@5", color="#C3A36B", edgecolor="none")
    ax1.set_ylim(0, 1.05)
    ax1.set_xticks(x)
    ax1.set_xticklabels(labels1, fontsize=8.5)
    ax1.set_title("Frozen 30 Unseen Queries — Retrieval Quality", fontsize=10.5, fontweight="bold", color="#214E3B", pad=10)
    ax1.legend(frameon=False, fontsize=8.5, loc="upper left")
    ax1.grid(axis="y", linestyle="--", alpha=0.35, color="#D8C3A5")
    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax1.text(bar.get_x() + bar.get_width() / 2, h + 0.018, f"{h:.3f}", ha="center", va="bottom", fontsize=7.5, color="#222B26", fontweight="bold")

    # Panel 2: Artisan Exposure Gini (Lower = Fairer) on 30 Truly Unseen Queries
    labels2 = ["Keyword\nBaseline", "Fair BM25", "Phase 2\nStatic 10%", "ATHAR\n0% Bal.", "ATHAR Prod\n(Tie-Break)"]
    keys2 = [
        "baseline_a_keyword",
        "baseline_b_fair_bm25",
        "athar_phase2_static_10pct",
        "athar_no_balancing_0pct",
        "athar_phase3_frozen_production",
    ]
    pw_gini = [data[k]["position_weighted_gini"] for k in keys2]
    colors2 = ["#B66A50", "#D8C3A5", "#B66A50", "#6B8E7E", "#214E3B"]
    x2 = np.arange(len(labels2))
    bars2 = ax2.bar(x2, pw_gini, 0.52, color=colors2)
    ax2.set_ylim(0, 0.43)
    ax2.set_xticks(x2)
    ax2.set_xticklabels(labels2, fontsize=8.2)
    ax2.set_title("Position-Weighted Exposure Gini (Lower = Fairer)", fontsize=10.5, fontweight="bold", color="#214E3B", pad=10)
    ax2.grid(axis="y", linestyle="--", alpha=0.35, color="#D8C3A5")
    for bar in bars2:
        h = bar.get_height()
        ax2.text(bar.get_x() + bar.get_width() / 2, h + 0.01, f"{h:.4f}", ha="center", va="bottom", fontsize=7.8, color="#222B26", fontweight="bold")

    ax2.annotate(
        "-14.9% vs 0% Bal.\n(Single pass, 0 tuning)",
        xy=(4, pw_gini[4]),
        xytext=(2.6, 0.34),
        fontsize=8,
        fontweight="bold",
        color="#214E3B",
        arrowprops=dict(arrowstyle="->", color="#214E3B", lw=1.2),
        bbox=dict(boxstyle="round,pad=0.3", facecolor="#F8F5EE", edgecolor="#C3A36B"),
    )

    plt.tight_layout(pad=1.6)
    out = CHARTS_DIR / "unseen_30q_benchmark.png"
    fig.savefig(out, dpi=220)
    plt.close(fig)
    return out


def set_bg(slide, color: RGBColor):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, left, top, width, height, fill_color: RGBColor, line_color: RGBColor | None = None, radius: bool = True):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(left), Inches(top), Inches(width), Inches(height))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_color
    if line_color:
        shp.line.color.rgb = line_color
        shp.line.width = Pt(1.0)
    else:
        shp.line.fill.background()
    if radius and len(shp.adjustments) > 0:
        shp.adjustments[0] = 0.04
    return shp


def add_text(
    slide,
    left,
    top,
    width,
    height,
    text: str,
    font_size: int = 14,
    bold: bool = False,
    color: RGBColor = CHARCOAL,
    font_name: str = "Calibri",
    align=PP_ALIGN.LEFT,
):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Pt(2)
    tf.margin_right = Pt(2)
    tf.margin_top = Pt(2)
    tf.margin_bottom = Pt(2)
    p = tf.paragraphs[0]
    p.alignment = align
    r = p.add_run()
    r.text = text
    r.font.name = font_name
    r.font.size = Pt(font_size)
    r.font.bold = bold
    r.font.color.rgb = color
    return tb


def add_bullets(slide, left, top, width, height, items: list[tuple[str, str]], font_size: int = 12.5, text_color: RGBColor = CHARCOAL):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Pt(2)
    tf.margin_right = Pt(2)
    for idx, (lead, body) in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(7)
        r0 = p.add_run()
        r0.text = "•  "
        r0.font.name = "Calibri"
        r0.font.size = Pt(font_size)
        r0.font.bold = True
        r0.font.color.rgb = TERRACOTTA

        if lead:
            r1 = p.add_run()
            r1.text = lead + " "
            r1.font.name = "Calibri"
            r1.font.size = Pt(font_size)
            r1.font.bold = True
            r1.font.color.rgb = PALM if text_color == CHARCOAL else GOLD

        r2 = p.add_run()
        r2.text = body
        r2.font.name = "Calibri"
        r2.font.size = Pt(font_size)
        r2.font.color.rgb = text_color
    return tb


def add_header(slide, kicker: str, title: str, slide_num: int):
    # Subtle top gold rule
    add_rect(slide, 0, 0, 13.333, 0.08, PALM, radius=False)
    add_rect(slide, 0, 0.08, 3.2, 0.04, GOLD, radius=False)
    add_text(slide, 0.65, 0.28, 8.5, 0.3, kicker.upper(), font_size=10, bold=True, color=TERRACOTTA)
    add_text(slide, 0.65, 0.55, 11.4, 0.55, title, font_size=26, bold=True, color=PALM, font_name="Georgia")
    # Footer
    add_text(slide, 0.65, 7.05, 8.5, 0.3, "ATHAR AI | أثر   ·   Tatweer Hackathon Edition 2 (Community Track — Liwa, Al Dhafra)", font_size=9.5, color=MUTED)
    add_text(slide, 11.8, 7.05, 0.9, 0.3, f"{slide_num} / 10", font_size=9.5, bold=True, color=PALM, align=PP_ALIGN.RIGHT)


def add_framed_image(slide, img_path: Path, left: float, top: float, width: float, height: float, caption: str = ""):
    add_rect(slide, left - 0.06, top - 0.06, width + 0.12, height + 0.12, WHITE, line_color=SAND, radius=True)
    if img_path.exists():
        # Preserve image aspect ratio cleanly inside box
        from PIL import Image
        with Image.open(img_path) as im:
            iw, ih = im.size
        box_ratio = width / height
        img_ratio = iw / ih
        if img_ratio > box_ratio:
            draw_w = width
            draw_h = width / img_ratio
            draw_l = left
            draw_t = top + (height - draw_h) / 2
        else:
            draw_h = height
            draw_w = height * img_ratio
            draw_t = top
            draw_l = left + (width - draw_w) / 2
        slide.shapes.add_picture(str(img_path), Inches(draw_l), Inches(draw_t), width=Inches(draw_w), height=Inches(draw_h))
    if caption:
        add_text(slide, left, top + height + 0.09, width, 0.28, caption, font_size=9.5, color=MUTED, align=PP_ALIGN.CENTER)


def add_kpi_card(slide, left, top, width, height, value: str, label: str, sub: str = "", accent: RGBColor = PALM):
    add_rect(slide, left, top, width, height, WHITE, line_color=SAND, radius=True)
    add_rect(slide, left, top, 0.08, height, accent, radius=False)
    add_text(slide, left + 0.2, top + 0.14, width - 0.3, 0.45, value, font_size=24, bold=True, color=accent, font_name="Georgia")
    add_text(slide, left + 0.2, top + 0.62, width - 0.3, 0.3, label, font_size=11.5, bold=True, color=CHARCOAL)
    if sub:
        add_text(slide, left + 0.2, top + 0.90, width - 0.3, 0.35, sub, font_size=9.5, color=MUTED)


def main():
    unseen_chart = build_unseen_chart()
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # =========================================================================
    # SLIDE 1: ATHAR AI — One visit. A lasting impact.
    # =========================================================================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, PALM)
    add_rect(s1, 0, 0, 13.333, 0.12, GOLD, radius=False)
    add_rect(s1, 7.25, 0.7, 5.45, 5.95, IVORY, line_color=GOLD, radius=True)
    add_framed_image(
        s1,
        SHOTS_DIR / "01-landing-en-desktop.png",
        7.45,
        0.92,
        5.05,
        3.25,
        "Live ATHAR AI Bilingual Platform (English LTR & Arabic RTL)",
    )
    add_framed_image(
        s1,
        SHOTS_DIR / "02-landing-ar-rtl-desktop.png",
        7.45,
        4.55,
        5.05,
        1.85,
        "Native Arabic RTL Storefront Experience",
    )

    add_rect(s1, 0.75, 0.85, 3.65, 0.38, PALM_DARK, line_color=GOLD, radius=True)
    add_text(s1, 0.85, 0.90, 3.45, 0.3, "TATWEER HACKATHON · COMMUNITY TRACK", font_size=9.5, bold=True, color=GOLD)

    add_text(s1, 0.75, 1.55, 6.2, 0.85, "ATHAR AI  |  أثر", font_size=44, bold=True, color=IVORY, font_name="Georgia")
    add_text(s1, 0.75, 2.48, 6.1, 0.85, "One visit. A lasting impact.", font_size=26, bold=True, color=GOLD, font_name="Georgia")
    add_text(
        s1,
        0.75,
        3.40,
        6.0,
        1.25,
        "Transforming seasonal cultural tourism in Liwa, Al Dhafra into persistent digital storefronts, explainable bilingual discovery, and year-round artisan relationships.",
        font_size=15,
        color=SAND_LIGHT,
    )

    # Bottom pills on Slide 1
    pills = ["100% Local-First MVP", "EN LTR + AR RTL", "Zero Hallucinations", "Human-Approved AI"]
    for i, label in enumerate(pills):
        px = 0.75 + (i % 2) * 3.0
        py = 5.05 + (i // 2) * 0.6
        add_rect(s1, px, py, 2.8, 0.44, PALM_DARK, line_color=GOLD, radius=True)
        add_text(s1, px + 0.1, py + 0.09, 2.6, 0.3, label, font_size=11, bold=True, color=IVORY, align=PP_ALIGN.CENTER)

    add_text(s1, 0.75, 6.65, 6.1, 0.35, "Liwa Oasis · Al Dhafra, Abu Dhabi, UAE", font_size=11, color=SAND)

    # =========================================================================
    # SLIDE 2: The seasonal tourism economic continuity problem
    # =========================================================================
    s2 = prs.slides.add_slide(blank)
    set_bg(s2, IVORY)
    add_header(s2, "The Core Challenge", "The Seasonal Tourism Economic Continuity Problem", 2)

    add_rect(s2, 0.65, 1.35, 12.0, 1.05, SAND_LIGHT, line_color=SAND, radius=True)
    add_text(
        s2,
        0.9,
        1.52,
        11.5,
        0.75,
        "How can seasonal festival visits be transformed into lasting economic opportunities for local communities—without excluding traditional artisans who lack technical or e-commerce infrastructure?",
        font_size=15,
        bold=True,
        color=PALM,
        font_name="Georgia",
    )

    cols = [
        (
            "1. The Post-Festival Cliff",
            TERRACOTTA,
            [
                ("Peak-Only Visibility:", "Cultural festivals concentrate footfall into a few winter weeks."),
                ("Broken Relationship Loop:", "Once booths close, visitors rarely remember artisan names or how to reorder."),
                ("Zero Re-Engagement:", "Seasonal discovery does not convert into Eid, corporate, or repeat gifting."),
            ],
        ),
        (
            "2. Artisan Digital Barrier",
            PALM,
            [
                ("High Onboarding Friction:", "Conventional e-commerce requires bilingual copywriting, SEO, and catalog management."),
                ("Language & Literacy Gap:", "Many heritage craft producers prefer spoken Arabic over complex English web forms."),
                ("Unequal Exposure:", "Quieter villages get overshadowed by prime main-stage booths."),
            ],
        ),
        (
            "3. Organizer Blind Spot",
            GOLD,
            [
                ("Activity vs. Continuity:", "Event apps count attendance, not lasting buyer-artisan connections."),
                ("No Fairness Visibility:", "Organizers cannot see which workshops receive discovery exposure."),
                ("Unmodeled Policy Impact:", "Hard to test how post-festival retention levers affect local opportunity."),
            ],
        ),
    ]
    for idx, (heading, accent, bullets) in enumerate(cols):
        cx = 0.65 + idx * 4.1
        add_rect(s2, cx, 2.7, 3.85, 4.05, WHITE, line_color=SAND, radius=True)
        add_rect(s2, cx, 2.7, 3.85, 0.55, accent, radius=True)
        add_text(s2, cx + 0.18, 2.82, 3.5, 0.35, heading, font_size=14, bold=True, color=WHITE if accent != GOLD else CHARCOAL)
        add_bullets(s2, cx + 0.18, 3.42, 3.5, 3.2, bullets, font_size=12)

    # =========================================================================
    # SLIDE 3: Target community — Liwa artisans
    # =========================================================================
    s3 = prs.slides.add_slide(blank)
    set_bg(s3, IVORY)
    add_header(s3, "Target Community", "Liwa Artisans — Al Dhafra Heritage Handicraft Producers", 3)

    add_bullets(
        s3,
        0.65,
        1.35,
        5.8,
        3.6,
        [
            ("Living Heritage Crafts:", "Palm-frond Khoos weaving, Al Sadu textiles, desert pottery, traditional baskets, Liwa date crafts, and Bukhoor incense."),
            ("Accessible First Design:", "Minimal-typing Arabic RTL onboarding where artisans confirm their own prices and approve every word."),
            ("Direct Inquiry Continuity:", "No forced payment-gateway KYC barrier in MVP—buyers submit structured inquiries directly to the workshop."),
            ("Fair Multi-Village Exposure:", "Designed to surface artisans across Mezaira'a, Hameem, Qutuf, Arada, Kayyah, and Wazeel."),
        ],
        font_size=13,
    )

    add_rect(s3, 0.65, 5.15, 5.8, 1.55, SAND_LIGHT, line_color=TERRACOTTA, radius=True)
    add_text(s3, 0.85, 5.3, 5.4, 0.3, "SYNTHETIC DEMO TRANSPARENCY", font_size=10, bold=True, color=TERRACOTTA)
    add_text(
        s3,
        0.85,
        5.62,
        5.4,
        0.95,
        "Our current prototype includes 10 fictional Liwa artisan profiles and 32 bilingual products clearly labeled 'Demo Data'. Zero fictional personas are presented as real residents.",
        font_size=11.5,
        color=CHARCOAL,
    )

    add_framed_image(
        s3,
        SHOTS_DIR / "03b-marketplace-desktop.png",
        6.75,
        1.35,
        5.9,
        3.65,
        "Liwa Heritage Marketplace — Bilingual Catalog with Clear Demo Labeling",
    )
    add_kpi_card(s3, 6.75, 5.35, 1.85, 1.35, "10", "Demo Workshops", "Across Liwa villages", PALM)
    add_kpi_card(s3, 8.78, 5.35, 1.85, 1.35, "32", "Bilingual Items", "8 craft traditions", TERRACOTTA)
    add_kpi_card(s3, 10.80, 5.35, 1.85, 1.35, "100%", "Human-Confirmed", "Zero invented prices", GOLD)

    # =========================================================================
    # SLIDE 4: The ATHAR ecosystem
    # =========================================================================
    s4 = prs.slides.add_slide(blank)
    set_bg(s4, IVORY)
    add_header(s4, "Integrated Platform", "The ATHAR Ecosystem — Six Connected Workflows", 4)

    modules = [
        ("A. Multimodal Onboarding", "Photo + Arabic notes/voice → bilingual draft, Confirmed Facts vs. AI Suggestions, mandatory human approval.", PALM),
        ("B. Bilingual AI Discovery", "Natural EN/AR search with hard pre-rank budget filters, 4-factor score explanations & fairness tie-breaking.", PALM),
        ("C. ATHAR Journey Planner", "Constrained greedy optimizer creating personalized booth itineraries by budget, time, stops & accessibility.", TERRACOTTA),
        ("D. Digital Heritage Passport", "Functional SVG booth QR codes + offline code entry, village progress & automatic duplicate stamp prevention.", TERRACOTTA),
        ("E. ATHAR Memory & Opportunity Agents", "Bounded tool-selecting agents connecting post-festival visitors to live stock & guiding human-approved artisan edits.", GOLD),
        ("F. Organizer Analytics & ATHAR Impact", "Real database telemetry & Gini fairness separated strictly from hypothetical Scenario A vs. B economic modeling.", GOLD),
    ]
    for i, (mtitle, mdesc, acc) in enumerate(modules):
        col = i % 3
        row = i // 3
        mx = 0.65 + col * 4.1
        my = 1.4 + row * 2.7
        add_rect(s4, mx, my, 3.85, 2.45, WHITE, line_color=SAND, radius=True)
        add_rect(s4, mx, my, 3.85, 0.1, acc, radius=False)
        add_text(s4, mx + 0.2, my + 0.25, 3.45, 0.45, mtitle, font_size=14, bold=True, color=PALM, font_name="Georgia")
        add_text(s4, mx + 0.2, my + 0.80, 3.45, 1.45, mdesc, font_size=12, color=CHARCOAL)

    # =========================================================================
    # SLIDE 5: End-to-end user journey
    # =========================================================================
    s5 = prs.slides.add_slide(blank)
    set_bg(s5, IVORY)
    add_header(s5, "Beyond the Festival", "End-to-End User Journey — From Booth Visit to Repeat Inquiry", 5)

    steps = [
        ("1. Onboard", "Artisan publishes bilingual craft with human confirmation"),
        ("2. Discover", "Visitor plans ATHAR Journey & searches under AED 150"),
        ("3. Collect", "Scans booth QR code into Digital Heritage Passport"),
        ("4. Remember", "Weeks later, ATHAR Memory checks live availability"),
        ("5. Re-Engage", "Visitor sends inquiry; artisan replies & reviews agent tips"),
        ("6. Measure", "Organizer inspects live funnel & Gini fairness"),
    ]
    for i, (st_t, st_d) in enumerate(steps):
        sx = 0.65 + i * 2.02
        add_rect(s5, sx, 1.32, 1.9, 1.32, PALM if i % 2 == 0 else TERRACOTTA, radius=True)
        add_text(s5, sx + 0.1, 1.42, 1.7, 0.32, st_t, font_size=12.5, bold=True, color=GOLD if i % 2 == 0 else IVORY)
        add_text(s5, sx + 0.1, 1.78, 1.7, 0.8, st_d, font_size=10, color=IVORY)

    add_framed_image(s5, SHOTS_DIR / "marketplace_en_real_catalog.png", 0.65, 2.95, 3.8, 3.45, "Verified UAE Catalog (71 Source-Backed Products)")
    add_framed_image(s5, SHOTS_DIR / "product_verified_priced_en_real_catalog.png", 4.75, 2.95, 3.8, 3.45, "Provenance, Price & View Original Seller")
    add_framed_image(s5, SHOTS_DIR / "discover_ar_real_catalog.png", 8.85, 2.95, 3.8, 3.45, "Arabic Gulf Discovery (٢٠٠ AED Strict Cap)")

    # =========================================================================
    # SLIDE 6: AI architecture and agent capabilities
    # =========================================================================
    s6 = prs.slides.add_slide(blank)
    set_bg(s6, IVORY)
    add_header(s6, "Engineering Transparency", "AI Architecture & Bounded Agent Capabilities", 6)

    # Clear separation table built as clean layered cards
    layers = [
        ("Deterministic NLP & Guardrails", "100% Local Active", "Bilingual EN/AR budget & category parsing, typo normalization, prompt-injection defense (100%), claim scrubbing.", PALM),
        ("Classical IR + Exposure Reranker", "100% Local Active", "Multilingual word + char_wb TF-IDF cosine retrieval + hard pre-rank constraints + online exposure-deficit tie-breaker.", PALM),
        ("Constrained Itinerary Optimizer", "100% Local Active", "ATHAR Journey greedy solver respecting budget, time, stop count, accessibility & stock availability.", TERRACOTTA),
        ("Bounded Tool-Selecting Agents", "100% Local + Optional LLM", "Opportunity & Memory Agents with allowlisted typed tool registry, 4-step cap, evidence traces & HTTP 403 price-edit block.", TERRACOTTA),
        ("Live Multimodal Vision & Audio", "Ready · Key Unset Locally", "Gemini 2.5 Flash vision/audio + Ollama + Whisper implemented & mock-tested; local demo runs explicit deterministic fallback.", GOLD),
    ]
    for i, (lname, badge, ldesc, acc) in enumerate(layers):
        ly = 1.32 + i * 1.07
        add_rect(s6, 0.65, ly, 7.65, 0.94, WHITE, line_color=SAND, radius=True)
        add_rect(s6, 0.65, ly, 0.1, 0.94, acc, radius=False)
        add_text(s6, 0.88, ly + 0.08, 4.6, 0.3, lname, font_size=13, bold=True, color=PALM)
        add_rect(s6, 5.65, ly + 0.08, 2.5, 0.28, SAND_LIGHT, line_color=acc, radius=True)
        add_text(s6, 5.7, ly + 0.10, 2.4, 0.24, badge, font_size=9.5, bold=True, color=CHARCOAL, align=PP_ALIGN.CENTER)
        add_text(s6, 0.88, ly + 0.42, 7.25, 0.45, ldesc, font_size=10.5, color=MUTED)

    add_framed_image(
        s6,
        SHOTS_DIR / "09-artisan-dashboard-agent-desktop.png",
        8.55,
        1.32,
        4.12,
        2.7,
        "Context-Selective Opportunity Agent Trace",
    )
    add_framed_image(
        s6,
        SHOTS_DIR / "04-discover-ai-desktop.png",
        8.55,
        4.32,
        4.12,
        2.3,
        "Explainable 4-Factor Bilingual Discovery",
    )

    # =========================================================================
    # SLIDE 7: Innovation and differentiation
    # =========================================================================
    s7 = prs.slides.add_slide(blank)
    set_bg(s7, IVORY)
    add_header(s7, "Competitive Edge", "Innovation & Differentiation vs. Existing Solutions", 7)

    # Comparison table
    rows, cols_n = 6, 5
    tbl_shape = s7.shapes.add_table(rows, cols_n, Inches(0.65), Inches(1.35), Inches(7.7), Inches(4.25))
    tbl = tbl_shape.table
    col_widths = [2.3, 1.35, 1.35, 1.35, 1.35]
    for idx, cw in enumerate(col_widths):
        tbl.columns[idx].width = Inches(cw)

    headers = ["Capability", "ATHAR AI", "Event Apps", "Instagram", "Etsy"]
    matrix = [
        ["Festival QR → Year-Round Bridge", "Yes (Core)", "Event-only", "Manual", "No"],
        ["Minimal-Typing AR/EN Onboarding", "Yes (Guided)", "No", "Manual", "English-heavy"],
        ["Hard Budget & Zero Hallucination", "0% Viol.", "N/A", "No", "Keyword only"],
        ["Fair Multi-Artisan Exposure", "Audited Gini", "No", "Algo bias", "Ad-driven"],
        ["Organizer Continuity Intelligence", "Live + Sim", "Attendance", "None", "None"],
    ]
    for c, h in enumerate(headers):
        cell = tbl.cell(0, c)
        cell.fill.solid()
        cell.fill.fore_color.rgb = PALM if c != 1 else TERRACOTTA
        p = cell.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER if c > 0 else PP_ALIGN.LEFT
        r = p.add_run()
        r.text = h
        r.font.bold = True
        r.font.size = Pt(11)
        r.font.color.rgb = WHITE

    for r_i, row_vals in enumerate(matrix, start=1):
        for c_i, val in enumerate(row_vals):
            cell = tbl.cell(r_i, c_i)
            cell.fill.solid()
            cell.fill.fore_color.rgb = SAND_LIGHT if c_i == 1 else (WHITE if r_i % 2 == 1 else IVORY)
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER if c_i > 0 else PP_ALIGN.LEFT
            r = p.add_run()
            r.text = val
            r.font.bold = (c_i <= 1)
            r.font.size = Pt(10.5)
            r.font.color.rgb = PALM if c_i == 1 else CHARCOAL

    add_framed_image(
        s7,
        SHOTS_DIR / "05-journey-planner-desktop.png",
        8.6,
        1.35,
        4.08,
        4.25,
        "ATHAR Journey — Constrained Cultural Trail Planner",
    )

    add_rect(s7, 0.65, 5.82, 12.03, 0.95, PALM, radius=True)
    add_text(
        s7,
        0.9,
        5.96,
        11.5,
        0.65,
        "Signature Differentiator: Most tourism tools optimize for attending the festival. ATHAR AI is built specifically for economic continuity AFTER the festival ends—with transparent guardrails and fairness auditing.",
        font_size=13,
        bold=True,
        color=IVORY,
    )

    # =========================================================================
    # SLIDE 8: Actual technical evaluation and benchmark results
    # =========================================================================
    s8 = prs.slides.add_slide(blank)
    set_bg(s8, IVORY)
    add_header(s8, "Scientific Verification", "Actual Evaluation Results — Brand-New Frozen 30-Query Unseen Test", 8)

    add_framed_image(
        s8,
        unseen_chart,
        0.65,
        1.28,
        12.0,
        4.05,
        "Single-Pass Frozen 30-Query Truly Unseen Benchmark (ZERO parameter tuning after creation) · data/evaluation/frozen_unseen_30q_results.json",
    )

    add_kpi_card(s8, 0.65, 5.60, 2.85, 1.25, "71 / 12", "Verified UAE Catalog", "36 Liwa/Al Dhafra · 15 cats", PALM)
    add_kpi_card(s8, 3.70, 5.60, 2.85, 1.25, "0.980 / 100%", "Real nDCG@5 & Budget", "0% viol. · 0 unpriced leaks", PALM)
    add_kpi_card(s8, 6.75, 5.60, 2.85, 1.25, "100% / 0%", "Traceable / Halluc.", "100% source_url + 0% fake", TERRACOTTA)
    add_kpi_card(s8, 9.80, 5.60, 2.85, 1.25, "15/15 & 23/23", "Pytest & Chrome QA", "Real Gini 0.5275 (catalog skew)", GOLD)

    # =========================================================================
    # SLIDE 9: Genuine participant feedback and economic impact framework
    # =========================================================================
    s9 = prs.slides.add_slide(blank)
    set_bg(s9, IVORY)
    add_header(s9, "Validation & Impact Honesty", "Genuine Participant Validation & Hypothetical Impact Simulator", 9)

    add_framed_image(
        s9,
        SHOTS_DIR / "12-participant-validation-desktop.png",
        0.65,
        1.32,
        5.8,
        3.55,
        "Live Zero-PII Bilingual Participant Feedback Portal (Preserved on Demo Reset)",
    )
    add_framed_image(
        s9,
        SHOTS_DIR / "11-impact-simulator-desktop.png",
        6.85,
        1.32,
        5.8,
        3.55,
        "ATHAR Impact — Strictly Hypothetical Scenario A vs. B Simulator",
    )

    add_rect(s9, 0.65, 5.18, 5.8, 1.65, WHITE, line_color=TERRACOTTA, radius=True)
    add_text(s9, 0.85, 5.30, 5.4, 0.3, "GENUINE PARTICIPANT STATUS: 0 RESPONSES (UNFABRICATED)", font_size=10.5, bold=True, color=TERRACOTTA)
    add_bullets(
        s9,
        0.85,
        5.62,
        5.4,
        1.15,
        [
            ("Ready for Milestone 3:", "10-min bilingual Artisan & Visitor testing guides + CSV exporter ready."),
            ("Honest Disclosure:", "Zero synthetic responses inserted; awaiting ≥ 2 real participant sessions."),
        ],
        font_size=11,
    )

    add_rect(s9, 6.85, 5.18, 5.8, 1.65, WHITE, line_color=PALM, radius=True)
    add_text(s9, 7.05, 5.30, 5.4, 0.3, "HYPOTHETICAL MODELING — NOT PROVEN REVENUE", font_size=10.5, bold=True, color=PALM)
    add_bullets(
        s9,
        7.05,
        5.62,
        5.4,
        1.15,
        [
            ("Zero Double-Counting:", "Post-festival retention applies only to non-converting visitors (D − I_on)."),
            ("Strictly Separated:", "Real recorded telemetry lives on Organizer Dashboard; Simulator is sensitivity planning only."),
        ],
        font_size=11,
    )

    # =========================================================================
    # SLIDE 10: Scalability, future vision, and closing statement
    # =========================================================================
    s10 = prs.slides.add_slide(blank)
    set_bg(s10, PALM)
    add_rect(s10, 0, 0, 13.333, 0.12, GOLD, radius=False)
    add_text(s10, 0.65, 0.35, 11.5, 0.35, "ROADMAP & CLOSING", font_size=10.5, bold=True, color=GOLD)
    add_text(s10, 0.65, 0.68, 12.0, 0.65, "Scalability Beyond Liwa — Future Vision", font_size=30, bold=True, color=IVORY, font_name="Georgia")

    phases = [
        ("Days 1–14 · Community Validation", "Complete live bilingual usability tests with Al Dhafra artisans & visitors; refine Arabic voice ergonomics & no-match thresholds."),
        ("Days 15–45 · Cloud Staging", "Activate live Gemini 2.5 Flash + Arabic Whisper, PostgreSQL + S3/R2 storage, cached TF-IDF indices & rotating booth QR tokens."),
        ("Days 46–90 · Regional Pilot", "Deploy across 15–20 workshops at a seasonal Al Dhafra heritage event sponsored by festival organizers—zero commission on artisans."),
        ("Year 1+ · UAE Cultural Network", "Scale cleanly to Qasr Al Hosn, Sheikh Zayed Festival & Al Ain Oasis with optional logistics/payment integrations."),
    ]
    for i, (pt, pd) in enumerate(phases):
        px = 0.65 + (i % 2) * 6.15
        py = 1.65 + (i // 2) * 1.8
        add_rect(s10, px, py, 5.85, 1.52, PALM_DARK, line_color=GOLD, radius=True)
        add_text(s10, px + 0.22, py + 0.18, 5.4, 0.35, pt, font_size=14, bold=True, color=GOLD)
        add_text(s10, px + 0.22, py + 0.58, 5.4, 0.85, pd, font_size=12, color=IVORY)

    add_rect(s10, 0.65, 5.45, 12.0, 1.35, IVORY, line_color=GOLD, radius=True)
    add_text(
        s10,
        0.9,
        5.62,
        11.5,
        0.5,
        "ATHAR AI | أثر — One visit. A lasting impact.",
        font_size=24,
        bold=True,
        color=PALM,
        font_name="Georgia",
        align=PP_ALIGN.CENTER,
    )
    add_text(
        s10,
        0.9,
        6.18,
        11.5,
        0.4,
        "Empowering Liwa's local handicraft communities with accessible, bilingual, scientifically honest AI.",
        font_size=13,
        color=TERRACOTTA,
        align=PP_ALIGN.CENTER,
    )
    add_text(s10, 11.8, 7.05, 0.9, 0.3, "10 / 10", font_size=9.5, bold=True, color=GOLD, align=PP_ALIGN.RIGHT)

    out_pptx = SUB_DIR / "ATHAR_AI_Final_Pitch.pptx"
    prs.save(str(out_pptx))
    print(json.dumps({"pptx": str(out_pptx), "chart": str(unseen_chart), "slides": len(prs.slides)}, indent=2))


if __name__ == "__main__":
    main()
