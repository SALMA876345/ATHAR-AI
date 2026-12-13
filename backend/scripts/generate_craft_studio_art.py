"""Generate 6 cohesive, high-resolution (1200x900) studio-lit textured Emirati craft plates
matching the warm sunlit linen aesthetic of palm-weaving.png and baskets.png.

Clearly documented as local procedural studio craft illustrations (generated locally
with Pillow/NumPy when external image-generation quota is unavailable).
"""

from __future__ import annotations

from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = Path(__file__).resolve().parents[2] / "frontend" / "public" / "images" / "crafts"
W, H = 1200, 900


def make_sunlit_linen_studio(seed: int, warm_tint=(246, 241, 232), table_tint=(232, 222, 206)) -> Image.Image:
    """Create a realistic sunlit warm plaster wall + woven natural linen tabletop studio backdrop."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = xx / W
    ny = yy / H

    # Soft directional warm window sunlight from top-left
    sun = np.exp(-((nx - 0.18) ** 2 / 0.55 + (ny - 0.15) ** 2 / 0.55))
    vignette = 1.0 - 0.14 * ((nx - 0.5) ** 2 + (ny - 0.5) ** 2)

    horizon = int(H * 0.58)
    img = np.zeros((H, W, 3), dtype=np.float32)

    for c in range(3):
        wall = warm_tint[c] * (0.94 + 0.08 * sun) * vignette
        table = table_tint[c] * (0.92 + 0.11 * sun) * vignette
        # Subtle woven linen cross-hatch texture on tabletop
        linen_h = np.sin(yy * 1.45) * 2.2
        linen_v = np.sin(xx * 1.35) * 1.8
        grain = rng.normal(0, 1.9, (H, W)).astype(np.float32)
        plane = np.where(yy < horizon, wall + grain * 0.7, table + linen_h + linen_v + grain)
        # Soft contact horizon transition
        band = np.exp(-((yy - horizon) / 14.0) ** 2)
        plane = plane - band * 9.0
        img[:, :, c] = np.clip(plane, 0, 255)

    return Image.fromarray(img.astype(np.uint8), mode="RGB")


def add_soft_shadow(base: Image.Image, bbox: tuple[int, int, int, int], alpha: int = 75, blur: int = 24) -> Image.Image:
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(bbox, fill=(48, 38, 28, alpha))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    out = base.convert("RGBA")
    out.alpha_composite(layer)
    return out.convert("RGB")


def shade_sphere_or_cylinder(mask_img: Image.Image, base_rgb: tuple[int, int, int], light_dir=(-0.45, -0.35)) -> Image.Image:
    """Apply smooth 3D directional lighting + warm rim highlight inside an RGBA mask."""
    arr = np.array(mask_img, dtype=np.float32)
    alpha = arr[:, :, 3] / 255.0
    ys, xs = np.where(alpha > 0.05)
    if len(xs) == 0:
        return mask_img
    x0, x1 = xs.min(), xs.max()
    y0, y1 = ys.min(), ys.max()
    cx, cy = (x0 + x1) / 2.0, (y0 + y1) / 2.0
    rx, ry = max((x1 - x0) / 2.0, 1.0), max((y1 - y0) / 2.0, 1.0)

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = (xx - cx) / rx
    dy = (yy - cy) / ry
    r2 = np.clip(dx * dx + dy * dy, 0.0, 1.0)
    nz = np.sqrt(np.clip(1.0 - r2 * 0.72, 0.05, 1.0))

    lx, ly, lz = light_dir[0], light_dir[1], 0.82
    lnorm = math.sqrt(lx * lx + ly * ly + lz * lz)
    ndotl = np.clip((dx * lx + dy * ly + nz * lz) / lnorm, 0.0, 1.0)
    spec = np.power(np.clip(ndotl, 0.0, 1.0), 10) * 34.0
    shade = 0.62 + 0.46 * ndotl

    out = arr.copy()
    for c in range(3):
        out[:, :, c] = np.clip(base_rgb[c] * shade + spec, 0, 255)
    return Image.fromarray(out.astype(np.uint8), mode="RGBA")


def draw_sadu_textiles() -> Image.Image:
    base = make_sunlit_linen_studio(101)
    base = add_soft_shadow(base, (220, 620, 990, 770), alpha=85, blur=28)

    # Woven Al Sadu cushion + folded table runner
    cushion = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dc = ImageDraw.Draw(cushion)
    # Cushion body
    x0, y0, x1, y1 = 295, 220, 905, 680
    dc.rounded_rectangle((x0, y0, x1, y1), radius=52, fill=(244, 237, 224, 255))

    # Authentic Emirati Al Sadu horizontal bands: terracotta crimson, deep palm green, charcoal, warm ivory
    bands = [
        (250, 305, (158, 66, 48, 255)),
        (305, 330, (244, 237, 224, 255)),
        (330, 365, (33, 78, 59, 255)),
        (365, 535, (146, 56, 40, 255)),
        (535, 570, (33, 78, 59, 255)),
        (570, 595, (244, 237, 224, 255)),
        (595, 650, (44, 52, 47, 255)),
    ]
    pattern = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dp = ImageDraw.Draw(pattern)
    for by0, by1, col in bands:
        dp.rectangle((x0, by0, x1, by1), fill=col)

    # Central geometric Al Sadu Shajarah / diamond weave motifs
    cy = 450
    for cx in range(365, 860, 88):
        # Outer ivory diamond
        dp.polygon([(cx, cy - 56), (cx + 38, cy), (cx, cy + 56), (cx - 38, cy)], fill=(247, 241, 229, 255))
        # Mid charcoal diamond
        dp.polygon([(cx, cy - 38), (cx + 25, cy), (cx, cy + 38), (cx - 25, cy)], fill=(36, 44, 39, 255))
        # Inner gold/sand diamond
        dp.polygon([(cx, cy - 20), (cx + 13, cy), (cx, cy + 20), (cx - 13, cy)], fill=(201, 168, 108, 255))
        # Center palm dot
        dp.polygon([(cx, cy - 8), (cx + 6, cy), (cx, cy + 8), (cx - 6, cy)], fill=(33, 78, 59, 255))

    # Small sawtooth accents on top/bottom bands
    for cx in range(320, 890, 28):
        dp.polygon([(cx, 277), (cx + 11, 266), (cx + 22, 277), (cx + 11, 288)], fill=(244, 237, 224, 255))
        dp.polygon([(cx, 622), (cx + 11, 611), (cx + 22, 622), (cx + 11, 633)], fill=(195, 163, 107, 255))

    # Clip pattern to rounded cushion shape + apply soft 3D cushion pillow shading + woven thread texture
    p_arr = np.array(pattern, dtype=np.float32)
    c_arr = np.array(cushion, dtype=np.float32)
    mask = c_arr[:, :, 3] / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = (xx - 600.0) / 310.0
    dy = (yy - 450.0) / 240.0
    pillow = np.clip(1.04 - 0.24 * (dx * dx + dy * dy) - 0.08 * dx - 0.08 * dy, 0.65, 1.08)
    weave = (np.sin(xx * 2.2) * np.cos(yy * 2.2)) * 5.5

    merged = c_arr.copy()
    has_p = p_arr[:, :, 3] > 0
    for ch in range(3):
        col = np.where(has_p, p_arr[:, :, ch], c_arr[:, :, ch])
        merged[:, :, ch] = np.clip(col * pillow + weave, 0, 255)
    merged[:, :, 3] = c_arr[:, :, 3]
    cushion_shaded = Image.fromarray(merged.astype(np.uint8), mode="RGBA")

    # Woven wool corner tassels
    tassels = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dt = ImageDraw.Draw(tassels)
    for tx, ty, flip in [(292, 245, -1), (292, 650, -1), (908, 245, 1), (908, 650, 1)]:
        for k in range(-3, 4):
            dt.line([(tx, ty), (tx + flip * 38, ty + k * 5 + 10)], fill=(195, 163, 107, 240), width=4)
        dt.ellipse((tx - 9, ty - 9, tx + 9, ty + 9), fill=(158, 66, 48, 255))

    out = base.convert("RGBA")
    out.alpha_composite(tassels)
    out.alpha_composite(cushion_shaded)
    return out.convert("RGB")


def draw_pottery() -> Image.Image:
    base = make_sunlit_linen_studio(202)
    base = add_soft_shadow(base, (310, 665, 760, 775), alpha=95, blur=26)
    base = add_soft_shadow(base, (720, 680, 960, 760), alpha=75, blur=18)

    # Tall sculpted Emirati terracotta jahlah vessel
    vase = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dv = ImageDraw.Draw(vase)
    # Main rounded clay belly
    dv.ellipse((355, 320, 705, 720), fill=(182, 104, 76, 255))
    # Tapered neck & flared lip
    dv.polygon([(468, 355), (592, 355), (576, 210), (484, 210)], fill=(182, 104, 76, 255))
    dv.rounded_rectangle((464, 188, 596, 224), radius=14, fill=(170, 94, 68, 255))
    # Subtle footed base
    dv.rounded_rectangle((445, 685, 615, 725), radius=14, fill=(154, 84, 60, 255))
    vase = shade_sphere_or_cylinder(vase, (186, 106, 78))

    # Carved white-ochre geometric desert band across vessel shoulder
    dv2 = ImageDraw.Draw(vase)
    for x in range(385, 660, 26):
        dv2.line([(x, 455), (x + 13, 432), (x + 26, 455)], fill=(242, 232, 214, 195), width=3)
        dv2.line([(x, 468), (x + 13, 491), (x + 26, 468)], fill=(242, 232, 214, 175), width=3)
    dv2.line([(365, 424), (695, 424)], fill=(242, 232, 214, 130), width=2)
    dv2.line([(365, 498), (695, 498)], fill=(242, 232, 214, 130), width=2)

    # Two small hand-thrown earthen clay cups beside it
    cup1 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(cup1).polygon([(745, 575), (865, 575), (848, 722), (762, 722)], fill=(214, 186, 152, 255))
    ImageDraw.Draw(cup1).ellipse((745, 560, 865, 592), fill=(196, 166, 134, 255))
    cup1 = shade_sphere_or_cylinder(cup1, (218, 192, 160))

    cup2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(cup2).polygon([(860, 610), (960, 610), (945, 730), (875, 730)], fill=(196, 128, 96, 255))
    ImageDraw.Draw(cup2).ellipse((860, 596, 960, 624), fill=(176, 108, 78, 255))
    cup2 = shade_sphere_or_cylinder(cup2, (198, 126, 94))

    out = base.convert("RGBA")
    out.alpha_composite(vase)
    out.alpha_composite(cup1)
    out.alpha_composite(cup2)
    return out.convert("RGB")


def draw_date_trays() -> Image.Image:
    base = make_sunlit_linen_studio(303)
    base = add_soft_shadow(base, (225, 565, 975, 765), alpha=95, blur=26)

    # Woven oval palm-frond serving tray (Sarood)
    tray = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dt = ImageDraw.Draw(tray)
    dt.ellipse((240, 355, 960, 725), fill=(214, 188, 140, 255))
    # Concentric palm-frond coils + deep palm green & terracotta geometric rings
    for r in range(28, 355, 16):
        rx = r
        ry = int(r * 0.51)
        col = (33, 78, 59, 220) if r in (140, 252) else ((176, 96, 68, 210) if r in (172, 284) else (196, 168, 118, 165))
        dt.ellipse((600 - rx, 540 - ry, 600 + rx, 540 + ry), outline=col, width=5)
    tray = shade_sphere_or_cylinder(tray, (216, 188, 138))

    # Glossy golden Emirati Khalas dates clustered in the center
    dates_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dates_layer)
    rng = np.random.default_rng(77)
    for _ in range(38):
        ang = rng.uniform(0, 2 * math.pi)
        rad = rng.uniform(0, 145)
        cx = int(580 + rad * math.cos(ang))
        cy = int(535 + rad * 0.48 * math.sin(ang))
        dd.ellipse((cx - 26, cy - 15, cx + 26, cy + 15), fill=(118, 66, 30, 255))
        dd.ellipse((cx - 16, cy - 10, cx + 8, cy - 1), fill=(176, 112, 54, 210))
        dd.ellipse((cx - 10, cy - 8, cx - 1, cy - 3), fill=(238, 206, 152, 160))

    # Two porcelain & gold Arabic coffee finjan cups beside tray
    finjan = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    df = ImageDraw.Draw(finjan)
    df.polygon([(835, 360), (935, 360), (918, 465), (852, 465)], fill=(250, 248, 242, 255))
    df.line([(838, 378), (932, 378)], fill=(195, 163, 107, 255), width=5)
    df.ellipse((835, 348, 935, 372), fill=(138, 108, 62, 255))
    finjan = shade_sphere_or_cylinder(finjan, (248, 244, 236))

    out = base.convert("RGBA")
    out.alpha_composite(tray)
    out.alpha_composite(dates_layer)
    out.alpha_composite(finjan)
    return out.convert("RGB")


def draw_incense() -> Image.Image:
    base = make_sunlit_linen_studio(404)
    base = add_soft_shadow(base, (345, 675, 765, 775), alpha=92, blur=26)
    base = add_soft_shadow(base, (745, 680, 945, 755), alpha=70, blur=18)

    # Soft rising aromatic bukhoor wisps
    smoke = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ds = ImageDraw.Draw(smoke)
    for offset, phase in [(-24, 0.0), (0, 1.3), (28, 2.6)]:
        pts = []
        for y in range(290, 90, -8):
            x = 550 + offset + int(22 * math.sin((290 - y) / 36.0 + phase))
            pts.append((x, y))
        ds.line(pts, fill=(255, 252, 245, 120), width=14)
    smoke = smoke.filter(ImageFilter.GaussianBlur(10))

    # Carved Emirati clay & brass Mabkhara
    mab = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dm = ImageDraw.Draw(mab)
    # Top square-flared burner bowl
    dm.polygon([(415, 275), (685, 275), (630, 445), (470, 445)], fill=(196, 122, 88, 255))
    # Pedestal waist
    dm.rectangle((500, 445, 600, 565), fill=(176, 104, 74, 255))
    # Flared carved foot
    dm.polygon([(470, 565), (630, 565), (675, 725), (425, 725)], fill=(196, 122, 88, 255))
    mab = shade_sphere_or_cylinder(mab, (194, 120, 86))

    # Gold geometric inlay & brass top liner
    dm2 = ImageDraw.Draw(mab)
    dm2.rounded_rectangle((412, 264, 688, 286), radius=6, fill=(195, 163, 107, 255))
    dm2.polygon([(550, 325), (586, 360), (550, 395), (514, 360)], fill=(33, 78, 59, 255))
    dm2.polygon([(550, 339), (572, 360), (550, 381), (528, 360)], fill=(208, 174, 114, 255))
    dm2.rectangle((455, 640, 645, 654), fill=(208, 174, 114, 220))

    # Ceramic Bukhoor jar with dark aromatic oud chips
    jar = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dj = ImageDraw.Draw(jar)
    dj.rounded_rectangle((765, 565, 925, 725), radius=34, fill=(33, 78, 59, 255))
    dj.ellipse((772, 550, 918, 586), fill=(68, 44, 30, 255))
    jar = shade_sphere_or_cylinder(jar, (35, 82, 62))

    out = base.convert("RGBA")
    out.alpha_composite(smoke)
    out.alpha_composite(mab)
    out.alpha_composite(jar)
    return out.convert("RGB")


def draw_handmade_gifts() -> Image.Image:
    base = make_sunlit_linen_studio(505)
    base = add_soft_shadow(base, (220, 635, 985, 780), alpha=90, blur=28)

    # Luxury open linen & palm heritage gift box
    box = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    db = ImageDraw.Draw(box)
    db.rounded_rectangle((260, 250, 940, 695), radius=28, fill=(238, 228, 210, 255))
    db.rounded_rectangle((288, 278, 912, 667), radius=20, fill=(250, 246, 238, 255))
    box = shade_sphere_or_cylinder(box, (242, 233, 216))

    items = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    di = ImageDraw.Draw(items)
    # Left: woven palm-frond coaster set
    di.ellipse((330, 345, 545, 560), fill=(33, 78, 59, 255))
    for r in range(25, 102, 16):
        di.ellipse((437 - r, 452 - r, 437 + r, 452 + r), outline=(218, 194, 146, 240), width=5)
    # Top-right: folded Sadu ribbon cloth
    di.rounded_rectangle((595, 335, 865, 455), radius=14, fill=(166, 76, 54, 255))
    for cx in range(635, 835, 48):
        di.polygon([(cx, 365), (cx + 18, 395), (cx, 425), (cx - 18, 395)], fill=(248, 243, 232, 255))
        di.polygon([(cx, 379), (cx + 9, 395), (cx, 411), (cx - 9, 395)], fill=(33, 78, 59, 255))
    # Bottom-right: carved brass/clay mini vessel & gold ribbon bow
    di.ellipse((630, 495, 830, 620), fill=(198, 166, 108, 255))
    di.ellipse((655, 515, 805, 600), fill=(176, 142, 86, 255))
    # Deep palm green silk bow at top center of box
    di.ellipse((518, 215, 600, 268), outline=(33, 78, 59, 255), width=14)
    di.ellipse((600, 215, 682, 268), outline=(33, 78, 59, 255), width=14)
    di.ellipse((582, 234, 618, 270), fill=(195, 163, 107, 255))

    out = base.convert("RGBA")
    out.alpha_composite(box)
    out.alpha_composite(items)
    return out.convert("RGB")


def draw_souvenirs() -> Image.Image:
    base = make_sunlit_linen_studio(606)
    base = add_soft_shadow(base, (220, 640, 980, 770), alpha=80, blur=24)

    # Curated trio of Liwa keepsakes on warm sandstone slab
    slab = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(slab).rounded_rectangle((230, 560, 970, 725), radius=24, fill=(228, 216, 198, 255))
    slab = shade_sphere_or_cylinder(slab, (232, 220, 202))

    # 1. Miniature woven palm basket (left)
    mini_b = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    db = ImageDraw.Draw(mini_b)
    db.rounded_rectangle((285, 425, 495, 635), radius=54, fill=(214, 186, 136, 255))
    for y in range(455, 615, 22):
        db.line([(295, y), (485, y)], fill=(33, 78, 59, 180) if y == 521 else (178, 146, 98, 190), width=6)
    mini_b = shade_sphere_or_cylinder(mini_b, (214, 186, 136))

    # 2. Hand-etched terracotta oasis medallion charm (center)
    charm = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dc = ImageDraw.Draw(charm)
    dc.ellipse((525, 360, 725, 560), fill=(182, 104, 76, 255))
    charm = shade_sphere_or_cylinder(charm, (186, 108, 80))
    dc2 = ImageDraw.Draw(charm)
    dc2.ellipse((550, 385, 700, 535), outline=(244, 236, 222, 210), width=4)
    # Minimal palm tree motif in gold
    dc2.line([(625, 515), (625, 435)], fill=(244, 236, 222, 235), width=6)
    for dx, dy in [(-38, -14), (-28, -32), (0, -38), (28, -32), (38, -14)]:
        dc2.line([(625, 440), (625 + dx, 440 + dy)], fill=(244, 236, 222, 235), width=5)

    # 3. Woven Sadu tassel bookmark (right)
    mark = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dm = ImageDraw.Draw(mark)
    dm.rounded_rectangle((775, 260, 895, 610), radius=16, fill=(33, 78, 59, 255))
    for cy in range(315, 575, 56):
        dm.polygon([(835, cy - 20), (865, cy), (835, cy + 20), (805, cy)], fill=(246, 240, 228, 255))
        dm.polygon([(835, cy - 10), (850, cy), (835, cy + 10), (820, cy)], fill=(182, 104, 76, 255))
    for k in range(-3, 4):
        dm.line([(835, 610), (835 + k * 7, 675)], fill=(195, 163, 107, 255), width=4)
    mark = shade_sphere_or_cylinder(mark, (35, 82, 62))

    out = base.convert("RGBA")
    out.alpha_composite(slab)
    out.alpha_composite(mini_b)
    out.alpha_composite(charm)
    out.alpha_composite(mark)
    return out.convert("RGB")


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    jobs = {
        "sadu-textiles.png": draw_sadu_textiles,
        "pottery.png": draw_pottery,
        "date-trays.png": draw_date_trays,
        "incense.png": draw_incense,
        "handmade-gifts.png": draw_handmade_gifts,
        "souvenirs.png": draw_souvenirs,
    }
    for fname, fn in jobs.items():
        img = fn()
        p = OUT_DIR / fname
        img.save(p, format="PNG", optimize=True)
        print(f"Saved {p.name}: {p.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
