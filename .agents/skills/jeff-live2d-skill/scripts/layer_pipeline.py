#!/usr/bin/env python3
"""
Gacha Live2D Still - Layer Post-Processing & QA Pipeline
Converts AI-generated chroma-key layers into clean, pixel-aligned RGBA PNGs,
computes bounding boxes / default Spine Pins, generates Layer Peel QA sheets,
and emits project.json for LuminaStill Studio.
"""

import argparse
import json
import os
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw


def load_rgb(path: Path, target_size=None) -> np.ndarray:
    img = Image.open(path).convert("RGB")
    if target_size is not None and img.size != target_size:
        img = img.resize(target_size, Image.Resampling.LANCZOS)
    return np.asarray(img, dtype=np.float32) / 255.0


def extract_chroma_rgba(
    rgb: np.ndarray,
    key_color: str = "green",
    low_thresh: float = 0.08,
    high_thresh: float = 0.42,
    erode_px: int = 0,
    feather: float = 0.4,
) -> np.ndarray:
    """
    Studio-grade chroma-key matte extraction + color decontamination (despill).
    Supports 'green' (#00FF00) and 'magenta' (#FF00FF).
    """
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    if key_color == "green":
        other_max = np.maximum(r, b)
        key_ch = g
        # Excess of key channel over non-key channels
        excess = key_ch - other_max
        # Distance from pure green (0,1,0) helps preserve dark/desaturated pixels
        dist_key = np.sqrt(r * r + (1.0 - g) ** 2 + b * b)
    elif key_color == "magenta":
        other_max = g
        key_ch = np.minimum(r, b)
        excess = key_ch - other_max
        dist_key = np.sqrt((1.0 - r) ** 2 + g * g + (1.0 - b) ** 2)
    else:
        raise ValueError(f"Unsupported key_color: {key_color}")

    # Soft alpha from excess
    alpha_excess = 1.0 - np.clip((excess - low_thresh) / max(high_thresh - low_thresh, 1e-5), 0.0, 1.0)
    # Also ensure pixels very close to pure key are fully transparent
    alpha_dist = np.clip((dist_key - 0.18) / 0.28, 0.0, 1.0)
    alpha = np.minimum(alpha_excess, np.maximum(alpha_dist, alpha_excess * 0.9))

    # Clean tiny background noise
    alpha = np.where(alpha < 0.04, 0.0, alpha)
    alpha = np.where(alpha > 0.96, 1.0, alpha)

    if erode_px > 0 or feather > 0:
        a_img = Image.fromarray((alpha * 255).astype(np.uint8), mode="L")
        if erode_px > 0:
            a_img = a_img.filter(ImageFilter.MinFilter(size=2 * erode_px + 1))
        if feather > 0:
            a_img = a_img.filter(ImageFilter.GaussianBlur(radius=feather))
        alpha = np.asarray(a_img, dtype=np.float32) / 255.0
        alpha = np.where(alpha < 0.02, 0.0, alpha)

    # Despill / color decontamination (neutral-preserving so silver/white hair never turns magenta)
    out_r, out_g, out_b = r.copy(), g.copy(), b.copy()
    if key_color == "green":
        # Un-premultiply conservatively on semi-transparent fringe
        safe_a = np.maximum(alpha, 0.50)
        edge_mask = (alpha > 0.0) & (alpha < 0.995)
        out_r = np.where(edge_mask, np.clip(r / safe_a, 0.0, 1.0), r)
        out_b = np.where(edge_mask, np.clip(b / safe_a, 0.0, 1.0), b)
        avg_rb = 0.5 * (out_r + out_b)
        max_rb = np.maximum(out_r, out_b)
        # Never crush green below avg(R, B) on neutral/silver highlights
        g_raw_unpre = np.clip((g - (1.0 - alpha)) / safe_a, 0.0, 1.0)
        g_clamped = np.minimum(g_raw_unpre, max_rb)
        g_neutral = np.maximum(g_clamped, avg_rb * 0.96)
        out_g = np.where(
            edge_mask,
            g_neutral,
            np.minimum(g, np.maximum(other_max, 0.5 * (r + b)) + 0.015),
        )
    else:
        safe_a = np.maximum(alpha, 0.50)
        edge_mask = (alpha > 0.0) & (alpha < 0.995)
        out_g = np.where(edge_mask, np.clip(g / safe_a, 0.0, 1.0), g)
        out_r = np.where(edge_mask, np.minimum(np.clip((r - (1.0 - alpha)) / safe_a, 0.0, 1.0), out_g + 0.15), r)
        out_b = np.where(edge_mask, np.minimum(np.clip((b - (1.0 - alpha)) / safe_a, 0.0, 1.0), out_g + 0.15), b)

    rgba = np.stack([out_r, out_g, out_b, alpha], axis=-1)
    return (np.clip(rgba, 0.0, 1.0) * 255.0).astype(np.uint8)


def extract_translucent_veil_rgba(
    rgb: np.ndarray,
    master_rgb: np.ndarray | None = None,
    bg_thresh: float = 0.72,
    feather: float = 0.8,
) -> np.ndarray:
    """
    Specialized extractor for translucent/sheer silk veils over pure #00FF00 green screen.
    Preserves semi-transparency and completely eliminates green screen color bleed.
    """
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    max_rb = np.maximum(r, b)
    # Pure green screen has very low R, low B, and very high G
    dist_pure_green = np.sqrt(r * r + (1.0 - g) ** 2 + b * b)
    # Soft outer silhouette mask (0 on pure green background, 1 inside veil)
    sil = np.clip((dist_pure_green - 0.16) / 0.24, 0.0, 1.0)
    sil = np.where(sil < 0.05, 0.0, sil)

    if feather > 0:
        s_img = Image.fromarray((sil * 255).astype(np.uint8), mode="L")
        s_img = s_img.filter(ImageFilter.GaussianBlur(radius=feather))
        sil = np.asarray(s_img, dtype=np.float32) / 255.0
        sil = np.where(sil < 0.02, 0.0, sil)

    # Estimate true sheer opacity from how much non-green pigment (white/blue/gold) is present
    # Gold trim has high R & low B; bright silver-blue silk has high R & B; sheer interior has higher green bleed
    green_excess = np.maximum(0.0, g - max_rb)
    sheer_alpha = np.clip(1.0 - green_excess * 1.35, 0.34, 1.0)
    # Boost alpha on bright stars / gold trim (where R or B is high)
    bright_detail = np.clip((max_rb - 0.55) / 0.35, 0.0, 1.0)
    alpha = sil * np.clip(sheer_alpha + bright_detail * 0.38, 0.0, 1.0)

    # Neutralize all green screen spill into dreamy silver-blue/gold
    is_gold = np.clip((r - b - 0.06) / 0.18, 0.0, 1.0)
    # For gold trim, green should sit between B and R (~0.72*R + 0.28*B); for blue-white veil, G ≈ 0.38*R + 0.62*B
    target_g_blue = np.minimum(g, 0.38 * r + 0.62 * b + 0.03)
    target_g_gold = np.minimum(g, 0.78 * r + 0.22 * b + 0.02)
    clean_g = target_g_blue * (1.0 - is_gold) + target_g_gold * is_gold
    clean_r = np.clip(r * 1.08 + 0.03 * (1.0 - is_gold) * sil, 0.0, 1.0)
    clean_b = np.clip(b * 1.12 + 0.08 * (1.0 - is_gold) * sil, 0.0, 1.0)

    # Optionally blend color fidelity from master_rgb where both are crisp
    if master_rgb is not None:
        m_r, m_g, m_b = master_rgb[..., 0], master_rgb[..., 1], master_rgb[..., 2]
        # Only pull cool tint gently from master while keeping sheer veil clean
        blend_m = 0.45 * sil
        clean_r = clean_r * (1.0 - blend_m) + m_r * blend_m
        clean_g = clean_g * (1.0 - blend_m) + m_g * blend_m
        clean_b = clean_b * (1.0 - blend_m) + m_b * blend_m

    rgba = np.stack([clean_r, clean_g, clean_b, alpha], axis=-1)
    return (np.clip(rgba, 0.0, 1.0) * 255.0).astype(np.uint8)


def _find_best_shift(ref_gray: np.ndarray, mov_gray: np.ndarray, max_shift: int = 6):
    """Find integer (dx, dy) that minimizes L1 error on face region."""
    best = (0, 0)
    best_err = 1e9
    h, w = ref_gray.shape
    pad = max_shift
    r_crop = ref_gray[pad:h - pad, pad:w - pad]
    for dy in range(-max_shift, max_shift + 1):
        for dx in range(-max_shift, max_shift + 1):
            m_crop = mov_gray[pad + dy:h - pad + dy, pad + dx:w - pad + dx]
            err = float(np.mean(np.abs(r_crop - m_crop)))
            if err < best_err:
                best_err = err
                best = (dx, dy)
    return best, best_err


def extract_blink_patch(
    open_rgb: np.ndarray,
    closed_rgb: np.ndarray,
    diff_thresh: float = 0.045,
    dilate_px: int = 8,
    blur_px: float = 5.0,
    region_box=None,
    eye_ellipses=None,
    head_rgba: np.ndarray | None = None,
) -> np.ndarray:
    """
    Surgical eye-only blink patch extractor:
    - Auto-aligns closed_rgb to head_rgba (if provided) so there is 0px face shift.
    - Strictly masks ONLY the two eye ellipses (zero eyebrow, cheek, nose, or bang artifacts).
    - Color-matches eyelid skin border to head_rgba and removes baked-in bangs over the eyelid.
    """
    h, w, _ = closed_rgb.shape
    work_closed = closed_rgb.copy()

    # 1. Align closed_rgb to head_rgba on the lower-face / mouth / cheek region if head_rgba is available
    if head_rgba is not None:
        head_rgb = head_rgba[..., :3].astype(np.float32) / 255.0
        head_a = head_rgba[..., 3].astype(np.float32) / 255.0
        # Use lower face (below eyes: y 0.28..0.35, x 0.44..0.52) for shift estimation
        y0, y1 = int(0.275 * h), int(0.35 * h)
        x0, x1 = int(0.44 * w), int(0.52 * w)
        ref_g = np.mean(head_rgb[y0:y1, x0:x1], axis=-1)
        mov_g = np.mean(work_closed[y0:y1, x0:x1], axis=-1)
        (dx, dy), _ = _find_best_shift(ref_g, mov_g, max_shift=5)
        if dx != 0 or dy != 0:
            shifted = np.roll(work_closed, shift=(-dy, -dx), axis=(0, 1))
            work_closed = shifted
            print(f"  [Blink Align] Shifted closed-eye frame by ({-dx}, {-dy}) px to lock to head_face")

    # 2. Build tight dual-eye elliptical mask (or fall back to diff mask)
    if eye_ellipses and len(eye_ellipses) > 0:
        yy, xx = np.indices((h, w), dtype=np.float32)
        nx = xx / w
        ny = yy / h
        ell_mask = np.zeros((h, w), dtype=np.float32)
        for cx, cy, rx, ry in eye_ellipses:
            d2 = ((nx - cx) / max(rx, 1e-4)) ** 2 + ((ny - cy) / max(ry, 1e-4)) ** 2
            # Smooth feathered falloff inside [0.62 .. 1.0]
            m = np.clip((1.0 - np.sqrt(d2)) / 0.36, 0.0, 1.0)
            m = m * m * (3.0 - 2.0 * m)
            ell_mask = np.maximum(ell_mask, m)

        # Restrict strictly to head opaque area if provided
        if head_rgba is not None:
            ell_mask *= (head_rgba[..., 3].astype(np.float32) / 255.0)

        # 3. Clean out any baked-in silver/cool bangs overlapping the upper eyelid inside the ellipses
        # and match eyelid skin tone seamlessly to head_face!
        if head_rgba is not None:
            head_rgb = head_rgba[..., :3].astype(np.float32) / 255.0
            for cx, cy, rx, ry in eye_ellipses:
                d = np.sqrt(((nx - cx) / max(rx, 1e-4)) ** 2 + ((ny - cy) / max(ry, 1e-4)) ** 2)
                # Sample clean skin tone from the ring immediately around this eye (1.0 < d < 1.35)
                ring = (d > 1.02) & (d < 1.35) & (head_rgb[..., 0] > head_rgb[..., 2] + 0.03)
                if np.any(ring):
                    skin_head = np.median(head_rgb[ring], axis=0)
                else:
                    skin_head = np.array([0.97, 0.89, 0.85], dtype=np.float32)

                # Inside the eye ellipse, detect cool/gray baked bangs (B >= R - 0.015 and bright luma > 0.62)
                # vs warm skin (R > B + 0.025) vs dark closed eyelashes (luma < 0.52)
                inside = d < 1.05
                r_c, g_c, b_c = work_closed[..., 0], work_closed[..., 1], work_closed[..., 2]
                luma_c = 0.299 * r_c + 0.587 * g_c + 0.114 * b_c
                # Warm eyelid skin pixels inside ellipse
                warm_skin = inside & (luma_c > 0.58) & ((r_c - b_c) > 0.025)
                if np.any(warm_skin):
                    skin_closed = np.median(work_closed[warm_skin], axis=0)
                    # Gentle additive color shift so closed eyelid skin matches head_face skin exactly
                    delta_skin = (skin_head - skin_closed) * 0.85
                    # Apply shift mainly to bright/skin pixels, preserve dark eyelashes
                    lash_keep = np.clip((luma_c - 0.42) / 0.28, 0.0, 1.0)
                    for ch in range(3):
                        work_closed[..., ch] = np.where(
                            inside,
                            np.clip(work_closed[..., ch] + delta_skin[ch] * lash_keep, 0.0, 1.0),
                            work_closed[..., ch],
                        )

                # Replace any cool silver bang pixels that leaked onto upper eyelid with smooth eyelid skin
                is_bang = inside & (luma_c > 0.58) & ((work_closed[..., 0] - work_closed[..., 2]) < 0.02)
                if np.any(is_bang):
                    for ch in range(3):
                        work_closed[..., ch] = np.where(is_bang, skin_head[ch], work_closed[..., ch])

        alpha = np.where(ell_mask < 0.015, 0.0, ell_mask)
        rgba = np.concatenate([work_closed, alpha[..., None]], axis=-1)
        return (np.clip(rgba, 0.0, 1.0) * 255.0).astype(np.uint8)

    # Fallback: diff-based mask
    diff = np.linalg.norm(work_closed - open_rgb, axis=-1)
    mask = (diff > diff_thresh).astype(np.float32)

    if region_box is not None:
        x0, y0, x1, y1 = region_box
        roi = np.zeros((h, w), dtype=np.float32)
        roi[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = 1.0
        mask *= roi

    m_img = Image.fromarray((mask * 255).astype(np.uint8), mode="L")
    if dilate_px > 0:
        m_img = m_img.filter(ImageFilter.MaxFilter(size=2 * dilate_px + 1))
    if blur_px > 0:
        m_img = m_img.filter(ImageFilter.GaussianBlur(radius=blur_px))

    alpha = np.asarray(m_img, dtype=np.float32) / 255.0
    alpha = np.where(alpha < 0.02, 0.0, alpha)

    rgba = np.concatenate([work_closed, alpha[..., None]], axis=-1)
    return (np.clip(rgba, 0.0, 1.0) * 255.0).astype(np.uint8)


def compute_alpha_bbox(rgba: np.ndarray, alpha_thresh: int = 12):
    """Return normalized [x0, y0, x1, y1] bounding box of non-transparent pixels."""
    h, w, _ = rgba.shape
    ys, xs = np.where(rgba[..., 3] >= alpha_thresh)
    if len(xs) == 0:
        return [0.0, 0.0, 1.0, 1.0]
    return [
        round(float(xs.min()) / w, 4),
        round(float(ys.min()) / h, 4),
        round(float(xs.max() + 1) / w, 4),
        round(float(ys.max() + 1) / h, 4),
    ]


def build_qa_sheet(master_path: Path, layer_paths: list[tuple[str, Path]], out_path: Path):
    """
    Create a visual QA contact sheet:
    Top row: Master | Reconstructed Composite | Abs Diff Heatmap
    Bottom rows: Individual extracted layers on checkerboard.
    """
    master = Image.open(master_path).convert("RGBA")
    w, h = master.size

    comp = Image.new("RGBA", (w, h), (0, 0, 0, 255))
    for name, lp in layer_paths:
        if "closed" in name or "blink" in name:
            continue
        layer_img = Image.open(lp).convert("RGBA")
        if layer_img.size != (w, h):
            layer_img = layer_img.resize((w, h), Image.Resampling.LANCZOS)
        comp = Image.alpha_composite(comp, layer_img)

    # Save reconstructed composite next to QA sheet
    comp.convert("RGB").save(out_path.parent / "qa_composite.png")

    # Compute diff heatmap
    m_arr = np.asarray(master.convert("RGB"), dtype=np.float32)
    c_arr = np.asarray(comp.convert("RGB"), dtype=np.float32)
    diff = np.mean(np.abs(m_arr - c_arr), axis=-1)
    mae = float(np.mean(diff))
    heat = np.zeros((h, w, 3), dtype=np.uint8)
    heat[..., 0] = np.clip(diff * 4.0, 0, 255).astype(np.uint8)
    heat[..., 1] = np.clip(diff * 1.2, 0, 255).astype(np.uint8)
    heat[..., 2] = np.clip(255 - diff * 3.0, 0, 120).astype(np.uint8)
    heat_img = Image.fromarray(heat, mode="RGB")

    # Build checkerboard background helper
    thumb_w = 320
    thumb_h = int(thumb_w * h / w)
    cols = 4
    rows = 1 + (len(layer_paths) + cols - 1) // cols
    pad = 12
    label_h = 22
    sheet_w = cols * (thumb_w + pad) + pad
    sheet_h = rows * (thumb_h + label_h + pad) + pad
    sheet = Image.new("RGB", (sheet_w, sheet_h), (18, 20, 28))
    draw = ImageDraw.Draw(sheet)

    def make_checker(tw, th, cell=12):
        arr = np.zeros((th, tw, 3), dtype=np.uint8)
        yy, xx = np.indices((th, tw))
        chk = ((xx // cell) + (yy // cell)) % 2 == 0
        arr[chk] = (46, 50, 62)
        arr[~chk] = (32, 35, 44)
        return Image.fromarray(arr, mode="RGB")

    checker = make_checker(thumb_w, thumb_h)

    top_items = [
        ("00_MASTER", master.convert("RGB")),
        ("RECONSTRUCTED", comp.convert("RGB")),
        (f"DIFF HEATMAP (MAE={mae:.1f})", heat_img),
    ]
    for idx, (lbl, im) in enumerate(top_items):
        x = pad + idx * (thumb_w + pad)
        y = pad
        sheet.paste(im.resize((thumb_w, thumb_h), Image.Resampling.LANCZOS), (x, y))
        draw.text((x + 4, y + thumb_h + 4), lbl, fill=(220, 230, 255))

    for i, (name, lp) in enumerate(layer_paths):
        r_idx = 1 + i // cols
        c_idx = i % cols
        x = pad + c_idx * (thumb_w + pad)
        y = pad + r_idx * (thumb_h + label_h + pad)
        im = Image.open(lp).convert("RGBA").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        tile = Image.alpha_composite(checker.convert("RGBA"), im).convert("RGB")
        sheet.paste(tile, (x, y))
        draw.text((x + 4, y + thumb_h + 4), name, fill=(180, 225, 255))

    sheet.save(out_path)
    return mae


def main():
    parser = argparse.ArgumentParser(description="Extract clean RGBA Live2D layers and build QA sheet.")
    parser.add_argument("--raw-dir", required=True, help="Directory with raw 00_master.png and layer images")
    parser.add_argument("--out-dir", required=True, help="Output directory for cleaned RGBA layers")
    parser.add_argument("--config", required=True, help="Layer recipe JSON file")
    args = parser.parse_args()

    raw_dir = Path(args.raw_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    recipe = json.loads(Path(args.config).read_text(encoding="utf-8"))
    master_path = raw_dir / recipe["master"]
    master_img = Image.open(master_path).convert("RGB")
    target_size = master_img.size  # (W, H)
    master_rgb = np.asarray(master_img, dtype=np.float32) / 255.0

    # Save master copy for hold-to-compare in studio
    master_img.save(out_dir / "00_master.png")

    processed_layers = []
    qa_entries = []

    for spec in recipe["layers"]:
        lid = spec["id"]
        src_path = raw_dir / spec["source"]
        mode = spec.get("extractMode", "chroma_green")
        out_file = f"{lid}.png"
        out_path = out_dir / out_file

        if mode == "opaque":
            rgb = load_rgb(src_path, target_size)
            rgba = np.concatenate([rgb, np.ones((*rgb.shape[:2], 1), dtype=np.float32)], axis=-1)
            rgba_u8 = (np.clip(rgba, 0.0, 1.0) * 255.0).astype(np.uint8)
        elif mode == "chroma_green":
            rgb = load_rgb(src_path, target_size)
            rgba_u8 = extract_chroma_rgba(
                rgb,
                key_color="green",
                low_thresh=spec.get("lowThresh", 0.07),
                high_thresh=spec.get("highThresh", 0.40),
                erode_px=spec.get("erodePx", 0),
                feather=spec.get("feather", 0.45),
            )
        elif mode == "translucent_green":
            rgb = load_rgb(src_path, target_size)
            rgba_u8 = extract_translucent_veil_rgba(
                rgb,
                master_rgb=master_rgb,
                feather=spec.get("feather", 0.7),
            )
        elif mode == "chroma_magenta":
            rgb = load_rgb(src_path, target_size)
            rgba_u8 = extract_chroma_rgba(
                rgb,
                key_color="magenta",
                low_thresh=spec.get("lowThresh", 0.07),
                high_thresh=spec.get("highThresh", 0.40),
                erode_px=spec.get("erodePx", 0),
                feather=spec.get("feather", 0.45),
            )
        elif mode == "blink_diff":
            ref_path = raw_dir / spec.get("refSource", recipe["master"])
            ref_rgb = load_rgb(ref_path, target_size)
            closed_rgb = load_rgb(src_path, target_size)
            head_rgba = None
            head_layer_id = spec.get("alignToLayer")
            if head_layer_id:
                hlp = out_dir / f"{head_layer_id}.png"
                if hlp.exists():
                    head_rgba = np.asarray(Image.open(hlp).convert("RGBA"), dtype=np.uint8)
            rgba_u8 = extract_blink_patch(
                ref_rgb,
                closed_rgb,
                diff_thresh=spec.get("diffThresh", 0.045),
                dilate_px=spec.get("dilatePx", 8),
                blur_px=spec.get("blurPx", 5.0),
                region_box=spec.get("regionBox"),
                eye_ellipses=spec.get("eyeEllipses"),
                head_rgba=head_rgba,
            )
        elif mode == "copy_rgba":
            im = Image.open(src_path).convert("RGBA")
            if im.size != target_size:
                im = im.resize(target_size, Image.Resampling.LANCZOS)
            rgba_u8 = np.asarray(im, dtype=np.uint8)
        else:
            raise ValueError(f"Unknown extractMode: {mode}")

        Image.fromarray(rgba_u8, mode="RGBA").save(out_path)
        bbox = compute_alpha_bbox(rgba_u8)

        entry = dict(spec)
        entry["image"] = f"layers/{out_file}"
        entry["bbox"] = bbox
        processed_layers.append(entry)
        qa_entries.append((lid, out_path))
        print(f"[OK] {lid}: mode={mode}, bbox={bbox}")

    qa_path = out_dir.parent / "qa_sheet.png"
    mae = build_qa_sheet(master_path, qa_entries, qa_path)
    print(f"[QA] Sheet saved to {qa_path} (Composite MAE={mae:.2f})")

    manifest = {
        "name": recipe.get("name", "Gacha Still Project"),
        "width": target_size[0],
        "height": target_size[1],
        "loopDuration": recipe.get("loopDuration", 6.0),
        "fps": recipe.get("fps", 60),
        "masterImage": "layers/00_master.png",
        "camera": recipe.get("camera", {
            "enabled": True,
            "panX": 14,
            "panY": 8,
            "zoom": 0.035,
            "periodMult": 1,
            "parallax": 1.0,
        }),
        "entrance": recipe.get("entrance", {
            "enabled": True,
            "duration": 2.4,
            "zoomFrom": 1.16,
            "fadeFrom": "#070912",
            "flashStrength": 0.65,
        }),
        "fx": recipe.get("fx", {
            "godrays": {"enabled": True, "opacity": 0.42, "angle": -24, "speed": 1},
            "bokeh": {"enabled": True, "opacity": 0.55, "count": 22, "color": "#ffd98a"},
            "particles": {"enabled": True, "opacity": 0.80, "count": 48, "color": "#b8e3ff"},
            "glint": {"enabled": True, "opacity": 0.55, "periodMult": 2},
        }),
        "layers": processed_layers,
    }

    manifest_path = out_dir.parent / "project.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[DONE] Manifest written to {manifest_path}")


if __name__ == "__main__":
    main()
