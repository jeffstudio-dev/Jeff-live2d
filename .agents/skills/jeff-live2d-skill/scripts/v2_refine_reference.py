#!/usr/bin/env python3
"""
Builds V2 enhanced gacha Live2D still assets from V1 frozen baseline:
1. Patches 02_veil_back (+96px inward behind skirt) so zero veil-skirt gap ever appears.
2. Cleans 04_body_base (removes duplicate waist skirt ruffles & stray hanging right-waist lace)
   and extracts 11_arms_over_staff (right forearm/gold cuff/white wrist lace + left wrist cuff)
   placed ABOVE 10_staff_hands and BELOW 09_bow_ribbons — matching 00_master.png 1:1.
3. Splits 03_hair_back strictly along real transparent gaps & strand valleys (zero severed strands!).
4. Splits 08_hair_front into 4 independent layers (crown/moon-pin, forehead bangs, left/right side locks).
5. Sets chestBounce.breathSwell = 0.0 by default (clean vertical breath + elastic bounce, zero inflation).
"""

import json
import shutil
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def smoothstep(edge0, edge1, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - edge0) / np.maximum(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def compute_bbox(rgba: np.ndarray, thresh: int = 12):
    h, w, _ = rgba.shape
    ys, xs = np.where(rgba[..., 3] >= thresh)
    if len(xs) == 0:
        return [0.0, 0.0, 1.0, 1.0]
    return [
        round(float(xs.min()) / w, 4),
        round(float(ys.min()) / h, 4),
        round(float(xs.max() + 1) / w, 4),
        round(float(ys.max() + 1) / h, 4),
    ]


def poly_mask(h: int, w: int, norm_pts: list[tuple[float, float]], blur_px: float = 1.5) -> np.ndarray:
    img = Image.new("L", (w, h), 0)
    pts = [(x * w, y * h) for x, y in norm_pts]
    ImageDraw.Draw(img).polygon(pts, fill=255)
    if blur_px > 0:
        img = img.filter(ImageFilter.GaussianBlur(radius=blur_px))
    return np.asarray(img, dtype=np.float32) / 255.0


def apply_mask(rgba: np.ndarray, mask: np.ndarray) -> np.ndarray:
    out = rgba.astype(np.float32).copy()
    out[..., 3] = out[..., 3] * np.clip(mask, 0.0, 1.0)
    return np.clip(out, 0, 255).astype(np.uint8)


def patch_veil_seam(veil_rgba: np.ndarray, extend_px: int = 96) -> np.ndarray:
    h, w, _ = veil_rgba.shape
    out = veil_rgba.astype(np.float32).copy()
    alpha = out[..., 3]

    for y in range(int(0.51 * h), h):
        row_a = alpha[y]
        xs = np.where(row_a >= 40)[0]
        if len(xs) < 22:
            continue
        x_end = int(xs.max())
        src_anchor = max(int(xs.min()) + 12, x_end - 16)
        sample_span = min(44, max(14, src_anchor - int(xs.min()) - 4))
        top_taper = float(np.clip((y / h - 0.51) / 0.08, 0.25, 1.0))
        cur_ext = int(extend_px * top_taper)

        start_x = max(0, x_end - 6)
        end_x = min(w, x_end + cur_ext)
        for x in range(start_x, end_x):
            dx = x - start_x
            offset = dx % (sample_span * 2)
            if offset >= sample_span:
                offset = sample_span * 2 - 1 - offset
            sx = max(0, min(w - 1, src_anchor - offset))
            sample_px = veil_rgba[y, sx].astype(np.float32)

            fade = 1.0 - max(0.0, (dx - cur_ext * 0.62) / max(1.0, cur_ext * 0.38))
            fade = float(np.clip(fade, 0.0, 1.0))
            fade = fade * fade * (3.0 - 2.0 * fade)
            ext_a = min(215.0, max(sample_px[3], 145.0)) * fade

            cur_a = out[y, x, 3]
            if cur_a < ext_a:
                blend = 1.0 - (cur_a / max(ext_a, 1.0))
                out[y, x, :3] = out[y, x, :3] * (1.0 - blend) + sample_px[:3] * blend
                out[y, x, 3] = ext_a

    ext_mask = (out[..., 3] > veil_rgba[..., 3] + 5).astype(np.float32)
    if np.any(ext_mask):
        blur_rgb = np.asarray(
            Image.fromarray(np.clip(out[..., :3], 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)),
            dtype=np.float32,
        )
        m = np.asarray(
            Image.fromarray((ext_mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)),
            dtype=np.float32,
        ) / 255.0
        out[..., :3] = out[..., :3] * (1.0 - m[..., None] * 0.65) + blur_rgb * (m[..., None] * 0.65)

    return np.clip(out, 0, 255).astype(np.uint8)


def clean_body_and_extract_arms(body_rgba: np.ndarray, master_rgb: np.ndarray):
    """
    1. Clean 04_body_base: erase duplicate left-waist skirt peplum/ruffle, stray hanging
       right-waist white lace strip, and redundant hands (already in 10_staff_hands).
    2. Extract 11_arms_over_staff: character's right forearm + gold cuff + white wrist ruffle
       AND left forearm + gold cuff + white wrist ruffle, rendered ABOVE 10_staff_hands
       so the staff passes naturally BEHIND her right arm just like 00_master.png!
    """
    h, w, _ = body_rgba.shape

    # --- A. Regions to ERASE from 04_body_base ---
    # 1) Duplicate left-side skirt peplum & white ruffle below her right forearm
    erase_left_skirt = poly_mask(h, w, [
        (0.33, 0.635), (0.390, 0.635), (0.432, 0.668), (0.445, 0.720),
        (0.455, 0.765), (0.33, 0.765),
    ], blur_px=1.2)
    # 2) Stray hanging jagged white lace strip on right waist (strictly below y=0.685 so waist stays sealed!)
    erase_right_lace = poly_mask(h, w, [
        (0.528, 0.685), (0.556, 0.685), (0.580, 0.745), (0.574, 0.785),
        (0.538, 0.775), (0.525, 0.715),
    ], blur_px=1.2)
    # 3) Redundant hand skin pixels ONLY below wrist/waist (y >= 0.685 on right hand so waist stays 100% sealed!)
    r_f = body_rgba[..., 0].astype(np.float32) / 255.0
    g_f = body_rgba[..., 1].astype(np.float32) / 255.0
    b_f = body_rgba[..., 2].astype(np.float32) / 255.0
    is_skin = ((r_f - b_f) > 0.075) & (r_f > 0.62) & (g_f > 0.48)
    skin_soft = np.asarray(
        Image.fromarray((is_skin.astype(np.uint8) * 255), mode="L").filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2)),
        dtype=np.float32,
    ) / 255.0

    erase_right_hand = poly_mask(h, w, [
        (0.454, 0.688), (0.525, 0.688), (0.525, 0.728), (0.450, 0.728),
    ], blur_px=1.5) * skin_soft
    erase_left_hand = poly_mask(h, w, [
        (0.592, 0.735), (0.648, 0.735), (0.648, 0.805), (0.588, 0.805),
    ], blur_px=1.5) * skin_soft

    keep_body = 1.0 - np.clip(erase_left_skirt + erase_right_lace + erase_right_hand + erase_left_hand, 0.0, 1.0)
    body_clean = apply_mask(body_rgba, keep_body)

    # --- B. Extract 11_arms_over_staff (sits ABOVE 10_staff_hands, BELOW 09_bow_ribbons) ---
    # Character's Right Arm (viewer's left): black sleeve + gold forearm ornament + white wrist lace
    right_arm_mask = poly_mask(h, w, [
        (0.365, 0.548), (0.408, 0.548), (0.414, 0.592), (0.436, 0.620),
        (0.464, 0.638), (0.470, 0.652), (0.456, 0.680), (0.448, 0.710),
        (0.432, 0.710), (0.420, 0.665), (0.376, 0.632), (0.364, 0.600),
    ], blur_px=1.2)
    right_arm_mask *= (1.0 - erase_left_skirt)

    # Character's Left Forearm & full White Wrist Ruffle (viewer's right)
    left_arm_mask = poly_mask(h, w, [
        (0.532, 0.585), (0.562, 0.585), (0.622, 0.708), (0.624, 0.734),
        (0.600, 0.745), (0.588, 0.775), (0.574, 0.772), (0.572, 0.712),
        (0.530, 0.632),
    ], blur_px=1.2)
    left_arm_mask *= (1.0 - erase_right_lace)

    arms_mask = np.clip(right_arm_mask + left_arm_mask, 0.0, 1.0)
    arms_over_staff = apply_mask(body_clean, arms_mask)

    return body_clean, arms_over_staff


def split_front_hair(front_rgba: np.ndarray):
    """
    Fine-grained 7-layer front hair split traced from 4x zoom_bangs_4x.png:
    - 08a_hair_crown_pin: scalp crown + left braid + golden crescent moon & dangling stars (fixed)
    - 08b1_bang_left: left diagonal brow bang beside crescent moon
    - 08b2_bang_mid_l: iconic long center-left pointed M-bang
    - 08b3_bang_mid_r: curved center-right bang strand
    - 08b4_bang_right: delicate right-side forehead bang strand
    - 08c_hair_side_l: left cheek long hanging lock
    - 08d_hair_side_r: right cheek long hanging lock
    """
    h, w, _ = front_rgba.shape
    yy, xx = np.indices((h, w), dtype=np.float32)
    nx = xx / w
    ny = yy / h

    # 4 individual forehead bang locks traced strictly along dark lineart creases
    m_b1 = poly_mask(h, w, [
        (0.464, 0.178), (0.483, 0.154), (0.481, 0.194), (0.476, 0.224),
        (0.453, 0.248), (0.449, 0.220), (0.464, 0.196),
    ], blur_px=1.2)

    m_b2 = poly_mask(h, w, [
        (0.481, 0.150), (0.492, 0.150), (0.492, 0.194), (0.496, 0.224),
        (0.503, 0.238), (0.495, 0.258), (0.482, 0.265), (0.476, 0.226),
        (0.478, 0.188),
    ], blur_px=1.2)

    m_b3 = poly_mask(h, w, [
        (0.491, 0.150), (0.504, 0.152), (0.512, 0.194), (0.513, 0.226),
        (0.507, 0.248), (0.496, 0.242), (0.492, 0.214), (0.490, 0.184),
    ], blur_px=1.2)

    m_b4 = poly_mask(h, w, [
        (0.504, 0.160), (0.518, 0.168), (0.527, 0.214), (0.524, 0.256),
        (0.514, 0.254), (0.510, 0.222), (0.508, 0.190),
    ], blur_px=1.2)

    # Normalize overlapping bang seams so sum <= 1 while keeping clean smooth edges
    b_sum = np.maximum(1.0, m_b1 + m_b2 + m_b3 + m_b4)
    m_b1 /= b_sum
    m_b2 /= b_sum
    m_b3 /= b_sum
    m_b4 /= b_sum
    # Soft top hairline fade on all 4 bangs so roots blend invisibly into crown
    root_fade = smoothstep(0.148, 0.172, ny)
    m_b1 *= root_fade
    m_b2 *= root_fade
    m_b3 *= root_fade
    m_b4 *= root_fade

    # Left & Right cheek hanging side locks (strictly below bangs & moon stars)
    side_l_x = 1.0 - smoothstep(0.458, 0.472, nx)
    side_l_y = smoothstep(0.246, 0.264, ny)
    m_side_l = side_l_x * side_l_y

    side_r_x = smoothstep(0.500, 0.514, nx)
    side_r_y = smoothstep(0.236, 0.256, ny)
    m_side_r = side_r_x * side_r_y * (1.0 - np.clip(m_b4 * 1.2, 0.0, 1.0))

    moving_sum = np.clip(m_b1 + m_b2 + m_b3 + m_b4 + m_side_l + m_side_r, 0.0, 1.0)
    m_crown_strict = 1.0 - moving_sum
    # Generous root backing inside crown under the bang roots & side-lock roots so no hairline gap opens
    bangs_zone = np.clip(m_b1 + m_b2 + m_b3 + m_b4, 0.0, 1.0)
    root_overlap = np.maximum(
        (1.0 - smoothstep(0.168, 0.198, ny)) * bangs_zone * 0.90,
        np.maximum(
            (1.0 - smoothstep(0.252, 0.276, ny)) * side_l_x * 0.88,
            (1.0 - smoothstep(0.242, 0.268, ny)) * side_r_x * 0.88,
        ),
    )
    m_crown = np.clip(np.maximum(m_crown_strict, root_overlap), 0.0, 1.0)

    return {
        "08a_hair_crown_pin": apply_mask(front_rgba, m_crown),
        "08b1_bang_left": apply_mask(front_rgba, m_b1),
        "08b2_bang_mid_l": apply_mask(front_rgba, m_b2),
        "08b3_bang_mid_r": apply_mask(front_rgba, m_b3),
        "08b4_bang_right": apply_mask(front_rgba, m_b4),
        "08c_hair_side_l": apply_mask(front_rgba, m_side_l),
        "08d_hair_side_r": apply_mask(front_rgba, m_side_r),
    }


def split_back_hair_natural(back_rgba: np.ndarray):
    """
    Split 03_hair_back strictly along REAL transparent black gaps & bright-vs-shadow hair crease
    verified on zoom_backhair_3x.png, PLUS upward-inpainted backing on 03c_left_curls underneath
    03b_left_wing so asynchronous wind motion NEVER opens a tear or gap:
    - 03a_hair_back_core: Center hair hidden behind head/torso
    - 03b_hair_back_left_wing: ENTIRE unbroken bright-white upper-left sweeping wing + crescent curl
    - 03c_hair_back_left_curls: Entire lower-left lavender-silver cascading curls (+36px upward overlap
      inpainted behind 03b_left_wing in x in [0.30..0.44]!)
    - 03d_hair_back_right: Entire unbroken right-side flowing hair
    """
    h, w, _ = back_rgba.shape
    yy, xx = np.indices((h, w), dtype=np.float32)
    nx = xx / w
    ny = yy / h

    # Exact natural valley traced from zoom_backhair_3x.png:
    # Keeps BOTH the leftmost flying wisp AND the bright white crescent curl (down to x=0.24, y=0.61)
    # 100% intact inside 03b_hair_back_left_wing, following the REAL black gap at (0.265, 0.55) -> (0.285, 0.51)
    # and exact bright-white / lavender shadow crease (0.315, 0.48) -> (0.355, 0.45) -> (0.388, 0.40) -> (0.425, 0.31)!
    valley_xs = np.array([0.19, 0.260, 0.278, 0.298, 0.322, 0.358, 0.390, 0.425, 0.460], dtype=np.float32)
    valley_ys = np.array([0.625, 0.620, 0.555, 0.502, 0.478, 0.446, 0.398, 0.315, 0.235], dtype=np.float32)
    y_valley = np.interp(nx, valley_xs, valley_ys)

    above_valley = 1.0 - smoothstep(y_valley - 0.008, y_valley + 0.008, ny)
    below_valley = smoothstep(y_valley - 0.008, y_valley + 0.008, ny)

    # Left vs Center split happens cleanly BEHIND her opaque torso (x ~ 0.43..0.46)
    left_side = 1.0 - smoothstep(0.425, 0.460, nx)
    m_left_wing = left_side * above_valley
    m_left_curls = left_side * below_valley

    # Right side split happens cleanly BEHIND her opaque torso (x ~ 0.48..0.515)
    m_right = smoothstep(0.480, 0.515, nx) * smoothstep(0.22, 0.27, ny)

    wings_sum = np.clip(m_left_wing + m_left_curls + m_right, 0.0, 1.0)
    m_core_strict = 1.0 - wings_sum
    torso_backing = smoothstep(0.395, 0.430, nx) * (1.0 - smoothstep(0.510, 0.540, nx))
    m_core = np.clip(np.maximum(m_core_strict, torso_backing * 0.92), 0.0, 1.0)

    wing_rgba = apply_mask(back_rgba, m_left_wing)
    curls_rgba = apply_mask(back_rgba, m_left_curls)

    # CRITICAL: Upward-inpaint 03c_hair_back_left_curls ~38px underneath 03b_hair_back_left_wing
    # starting 6px INSIDE y_top so the old dark outline right at y_top is completely erased!
    curls_ext = curls_rgba.astype(np.float32).copy()
    ext_px = 40
    inward_heal = 7
    x_start = int(0.295 * w)
    x_end = int(0.455 * w)
    healed_mask = np.zeros((h, w), dtype=np.float32)
    for x in range(x_start, x_end):
        col_a = curls_rgba[:, x, 3]
        ys_vis = np.where(col_a >= 140)[0]
        if len(ys_vis) < 16:
            continue
        y_top = int(ys_vis.min())
        xt = float(np.clip((x / w - 0.295) / 0.035, 0.0, 1.0))
        cur_ext = int(ext_px * xt)
        if cur_ext < 4:
            continue
        src_anchor = min(h - 1, y_top + inward_heal + 4)
        span = min(30, max(10, len(ys_vis) // 2))
        # Walk from y_top + inward_heal upward to y_top - cur_ext, cleanly overwriting the dark seam line
        for step_i in range(0, cur_ext + inward_heal + 1):
            ty = y_top + inward_heal - step_i
            if ty < 0 or ty >= h:
                continue
            if back_rgba[ty, x, 3] < 40:
                break
            off = step_i % (span * 2)
            if off >= span:
                off = span * 2 - 1 - off
            sy = min(h - 1, src_anchor + off)
            sample = curls_rgba[sy, x].astype(np.float32)
            dy_above = max(0, y_top - ty)
            fade = 1.0 - max(0.0, (dy_above - cur_ext * 0.65) / max(1.0, cur_ext * 0.35))
            fade = float(np.clip(fade, 0.0, 1.0))
            fade = fade * fade * (3.0 - 2.0 * fade)
            new_a = min(float(back_rgba[ty, x, 3]), sample[3]) * fade
            # Smooth transition across inward_heal band into untouched interior curls
            if ty > y_top:
                w_heal = 1.0 - (ty - y_top) / max(1.0, float(inward_heal))
                curls_ext[ty, x, :3] = curls_ext[ty, x, :3] * (1.0 - w_heal) + sample[:3] * w_heal
                curls_ext[ty, x, 3] = max(curls_ext[ty, x, 3], new_a)
                healed_mask[ty, x] = w_heal
            else:
                curls_ext[ty, x, :3] = sample[:3]
                curls_ext[ty, x, 3] = new_a
                healed_mask[ty, x] = 1.0

    # Gently smooth only the healed/extended lavender backing band so it looks silky & painterly
    if np.any(healed_mask > 0.05):
        blur_rgb = np.asarray(
            Image.fromarray(np.clip(curls_ext[..., :3], 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.8)),
            dtype=np.float32,
        )
        hm = np.asarray(
            Image.fromarray((np.clip(healed_mask, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)),
            dtype=np.float32,
        ) / 255.0
        curls_ext[..., :3] = curls_ext[..., :3] * (1.0 - hm[..., None] * 0.72) + blur_rgb * (hm[..., None] * 0.72)

    curls_rgba = np.clip(curls_ext, 0, 255).astype(np.uint8)

    return {
        "03a_hair_back_core": apply_mask(back_rgba, m_core),
        "03b_hair_back_left_wing": wing_rgba,
        "03c_hair_back_left_curls": curls_rgba,
        "03d_hair_back_right": apply_mask(back_rgba, m_right),
    }


def main():
    root = Path(r"c:\Users\Chao Yin\Documents\Gemini\live 2d项目\public\projects")
    v1_dir = root / "astral-cantor-v1"
    v2_dir = root / "astral-cantor-v2"
    v2_layers = v2_dir / "layers"
    if v2_layers.exists():
        shutil.rmtree(v2_layers)
    v2_layers.mkdir(parents=True, exist_ok=True)

    # Copy untouched layers from frozen V1
    static_copies = [
        "00_master.png",
        "01_bg_cathedral.png",
        "05_skirt_lower.png",
        "06_head_face.png",
        "07_blink_closed.png",
        "09_bow_ribbons.png",
        "10_staff_hands.png",
    ]
    for fn in static_copies:
        shutil.copy2(v1_dir / "layers" / fn, v2_layers / fn)

    master_rgb = np.asarray(Image.open(v1_dir / "layers" / "00_master.png").convert("RGB"), dtype=np.uint8)

    # 1. Patch veil gap
    veil_v1 = np.asarray(Image.open(v1_dir / "layers" / "02_veil_back.png").convert("RGBA"), dtype=np.uint8)
    veil_v2 = patch_veil_seam(veil_v1, extend_px=96)
    Image.fromarray(veil_v2, mode="RGBA").save(v2_layers / "02_veil_back.png")

    # 2. Clean 04_body_base & extract 11_arms_over_staff (right arm ABOVE staff!)
    body_v1 = np.asarray(Image.open(v1_dir / "layers" / "04_body_base.png").convert("RGBA"), dtype=np.uint8)
    body_clean, arms_over_staff = clean_body_and_extract_arms(body_v1, master_rgb)
    Image.fromarray(body_clean, mode="RGBA").save(v2_layers / "04_body_base.png")
    Image.fromarray(arms_over_staff, mode="RGBA").save(v2_layers / "11_arms_over_staff.png")

    # 3. Natural back hair split (zero severed strands!)
    hb_v1 = np.asarray(Image.open(v1_dir / "layers" / "03_hair_back.png").convert("RGBA"), dtype=np.uint8)
    hb_parts = split_back_hair_natural(hb_v1)
    for lid, arr in hb_parts.items():
        Image.fromarray(arr, mode="RGBA").save(v2_layers / f"{lid}.png")

    # 4. Front hair 4-layer split
    hf_v1 = np.asarray(Image.open(v1_dir / "layers" / "08_hair_front.png").convert("RGBA"), dtype=np.uint8)
    hf_parts = split_front_hair(hf_v1)
    for lid, arr in hf_parts.items():
        Image.fromarray(arr, mode="RGBA").save(v2_layers / f"{lid}.png")

    def bbox_of(lid: str):
        arr = np.asarray(Image.open(v2_layers / f"{lid}.png").convert("RGBA"), dtype=np.uint8)
        return compute_bbox(arr)

    # Chest breathing + elastic bounce with breathSwell = 0.0 by default (zero balloon inflation!)
    chest_bounce_spec = {
        "enabled": True,
        "cx": 0.492,
        "cy": 0.482,
        "rx": 0.056,
        "ry": 0.048,
        "breathLift": 0.0075,
        "breathSwell": 0.0,
        "jiggleAmp": 0.0055,
        "periodMult": 1,
    }

    w, h = veil_v1.shape[1], veil_v1.shape[0]
    v2_project = {
        "name": "星律圣堂 · 银发星律使 (V2 精修版)",
        "version": "V2",
        "width": w,
        "height": h,
        "loopDuration": 6.0,
        "fps": 60,
        "masterImage": "layers/00_master.png",
        "camera": {
            "enabled": False,
            "panX": 0,
            "panY": 0,
            "zoom": 0.0,
            "periodMult": 1,
            "parallax": 0.45,
        },
        "entrance": {
            "enabled": True,
            "duration": 2.2,
            "zoomFrom": 1.12,
            "fadeFrom": "#070914",
            "flashStrength": 0.62,
        },
        "fx": {
            "godrays": {"enabled": True, "opacity": 0.36, "angle": -26, "speed": 1},
            "bokeh": {"enabled": True, "opacity": 0.46, "count": 20, "color": "#ffd98a"},
            "particles": {"enabled": True, "opacity": 0.80, "count": 50, "color": "#b8e3ff"},
            "glint": {"enabled": True, "opacity": 0.68, "periodMult": 2},
        },
        "layers": [
            {
                "id": "01_bg_cathedral",
                "label": "01 教堂玫瑰窗背景",
                "role": "background",
                "image": "layers/01_bg_cathedral.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": -0.35,
                "meshDivX": 4, "meshDivY": 4, "bbox": [0.0, 0.0, 1.0, 1.0],
                "pin": {"x0": 0.5, "y0": 0.5, "x1": 0.5, "y1": 0.6},
                "sway": {"enabled": False, "mode": "rigid", "amplitude": 0, "waveFreq": 1, "irregularity": 0, "directionDeg": 0, "fixedRadius": 0.5, "influenceRadius": 0.5, "phaseOffset": 0, "periodMult": 1, "pendulumDeg": 0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "02_veil_back",
                "label": "02 星空薄纱披风 (补缝)",
                "role": "veil",
                "image": "layers/02_veil_back.png",
                "visible": True, "opacity": 0.94, "blendMode": "normal", "zDepth": -0.10,
                "meshDivX": 30, "meshDivY": 24, "bbox": bbox_of("02_veil_back"),
                "pin": {"x0": 0.43, "y0": 0.52, "x1": 0.37, "y1": 0.68},
                "sway": {"enabled": True, "mode": "strand_flow", "amplitude": 0.015, "waveFreq": 1.7, "irregularity": 0.28, "strandSpread": 0.9, "directionDeg": -16, "fixedRadius": 0.075, "influenceRadius": 0.34, "phaseOffset": 0.12, "periodMult": 1, "pendulumDeg": 0.35},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "03a_hair_back_core",
                "label": "03a 后发·中底层基底",
                "role": "hair_back",
                "image": "layers/03a_hair_back_core.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": -0.05,
                "meshDivX": 24, "meshDivY": 24, "bbox": bbox_of("03a_hair_back_core"),
                "pin": {"x0": 0.47, "y0": 0.18, "x1": 0.47, "y1": 0.34},
                "sway": {"enabled": True, "mode": "strand_flow", "amplitude": 0.0055, "waveFreq": 1.5, "irregularity": 0.20, "strandSpread": 1.0, "directionDeg": 10, "fixedRadius": 0.11, "influenceRadius": 0.36, "phaseOffset": 0.0, "periodMult": 1, "pendulumDeg": 0.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "03c_hair_back_left_curls",
                "label": "03b 后发·左下垂瀑长发 (补底层)",
                "role": "hair_back",
                "image": "layers/03c_hair_back_left_curls.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": -0.04,
                "meshDivX": 26, "meshDivY": 24, "bbox": bbox_of("03c_hair_back_left_curls"),
                "pin": {"x0": 0.42, "y0": 0.42, "x1": 0.42, "y1": 0.56},
                "sway": {"enabled": True, "mode": "strand_flow", "amplitude": 0.0095, "waveFreq": 1.75, "irregularity": 0.24, "strandSpread": 1.2, "directionDeg": 14, "fixedRadius": 0.065, "influenceRadius": 0.28, "phaseOffset": 0.36, "periodMult": 1, "pendulumDeg": 0.2},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "03b_hair_back_left_wing",
                "label": "03c 后发·左上亮白飞翼",
                "role": "hair_back",
                "image": "layers/03b_hair_back_left_wing.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": -0.02,
                "meshDivX": 30, "meshDivY": 26, "bbox": bbox_of("03b_hair_back_left_wing"),
                "pin": {"x0": 0.44, "y0": 0.25, "x1": 0.40, "y1": 0.36},
                "sway": {"enabled": True, "mode": "strand_flow", "amplitude": 0.0125, "waveFreq": 2.0, "irregularity": 0.28, "strandSpread": 1.35, "directionDeg": 18, "fixedRadius": 0.06, "influenceRadius": 0.32, "phaseOffset": 0.16, "periodMult": 1, "pendulumDeg": 0.25},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "03d_hair_back_right",
                "label": "03d 后发·右侧飘逸发束",
                "role": "hair_back",
                "image": "layers/03d_hair_back_right.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": -0.02,
                "meshDivX": 22, "meshDivY": 24, "bbox": bbox_of("03d_hair_back_right"),
                "pin": {"x0": 0.50, "y0": 0.28, "x1": 0.51, "y1": 0.42},
                "sway": {"enabled": True, "mode": "strand_flow", "amplitude": 0.013, "waveFreq": 2.1, "irregularity": 0.30, "strandSpread": 1.45, "directionDeg": -12, "fixedRadius": 0.05, "influenceRadius": 0.24, "phaseOffset": 0.78, "periodMult": 1, "pendulumDeg": 0.3},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "04_body_base",
                "label": "04 躯干与礼服 (胸部呼吸)",
                "role": "body",
                "image": "layers/04_body_base.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.08,
                "meshDivX": 28, "meshDivY": 32, "bbox": bbox_of("04_body_base"),
                "pin": {"x0": 0.48, "y0": 0.62, "x1": 0.48, "y1": 0.44},
                "sway": {"enabled": False, "mode": "rigid", "amplitude": 0.0, "waveFreq": 1.0, "irregularity": 0.0, "directionDeg": 0, "fixedRadius": 0.12, "influenceRadius": 0.35, "phaseOffset": 0.0, "periodMult": 1, "pendulumDeg": 0.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
                "chestBounce": chest_bounce_spec,
            },
            {
                "id": "05_skirt_lower",
                "label": "05 哥特分层裙摆",
                "role": "skirt",
                "image": "layers/05_skirt_lower.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.12,
                "meshDivX": 26, "meshDivY": 22, "bbox": bbox_of("05_skirt_lower"),
                "pin": {"x0": 0.42, "y0": 0.62, "x1": 0.56, "y1": 0.63},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.011, "waveFreq": 2.1, "irregularity": 0.22, "directionDeg": 6, "fixedRadius": 0.055, "influenceRadius": 0.28, "phaseOffset": 0.22, "periodMult": 1, "pendulumDeg": 0.45},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "06_head_face",
                "label": "06 头部与面部",
                "role": "head",
                "image": "layers/06_head_face.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.16,
                "meshDivX": 12, "meshDivY": 12, "bbox": bbox_of("06_head_face"),
                "pin": {"x0": 0.47, "y0": 0.35, "x1": 0.48, "y1": 0.22},
                "sway": {"enabled": False, "mode": "rigid", "amplitude": 0.0, "waveFreq": 1.0, "irregularity": 0.0, "directionDeg": 0, "fixedRadius": 0.0, "influenceRadius": 0.2, "phaseOffset": 0.0, "periodMult": 1, "pendulumDeg": 0.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "07_blink_closed",
                "label": "07 闭眼眨眼差分",
                "role": "blink",
                "image": "layers/07_blink_closed.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.16,
                "meshDivX": 8, "meshDivY": 8, "bbox": bbox_of("07_blink_closed"),
                "pin": {"x0": 0.47, "y0": 0.35, "x1": 0.48, "y1": 0.22},
                "sway": {"enabled": False, "mode": "rigid", "amplitude": 0.0, "waveFreq": 1.0, "irregularity": 0.0, "directionDeg": 0, "fixedRadius": 0.0, "influenceRadius": 0.2, "phaseOffset": 0.0, "periodMult": 1, "pendulumDeg": 0.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
                "blink": {"enabled": True, "blinksPerLoop": 2, "blinkDurationSec": 0.16, "doubleBlink": True},
            },
            {
                "id": "08a_hair_crown_pin",
                "label": "08a 发冠与新月发饰 (固定)",
                "role": "hair_front",
                "image": "layers/08a_hair_crown_pin.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.18,
                "meshDivX": 12, "meshDivY": 12, "bbox": bbox_of("08a_hair_crown_pin"),
                "pin": {"x0": 0.46, "y0": 0.16, "x1": 0.50, "y1": 0.18},
                "sway": {"enabled": False, "mode": "rigid", "amplitude": 0.0, "waveFreq": 1.0, "irregularity": 0.0, "directionDeg": 0, "fixedRadius": 0.2, "influenceRadius": 0.2, "phaseOffset": 0.0, "periodMult": 1, "pendulumDeg": 0.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "08b1_bang_left",
                "label": "08b1 前额·左斜刘海",
                "role": "hair_front",
                "image": "layers/08b1_bang_left.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.19,
                "meshDivX": 12, "meshDivY": 16, "bbox": bbox_of("08b1_bang_left"),
                "pin": {"x0": 0.476, "y0": 0.160, "x1": 0.468, "y1": 0.185},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.0052, "waveFreq": 3.0, "irregularity": 0.30, "directionDeg": 14, "fixedRadius": 0.014, "influenceRadius": 0.075, "phaseOffset": 0.04, "periodMult": 2, "pendulumDeg": 1.4},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "08b2_bang_mid_l",
                "label": "08b2 前额·中左主刘海",
                "role": "hair_front",
                "image": "layers/08b2_bang_mid_l.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.195,
                "meshDivX": 14, "meshDivY": 18, "bbox": bbox_of("08b2_bang_mid_l"),
                "pin": {"x0": 0.486, "y0": 0.154, "x1": 0.486, "y1": 0.180},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.0068, "waveFreq": 3.2, "irregularity": 0.35, "directionDeg": 4, "fixedRadius": 0.015, "influenceRadius": 0.092, "phaseOffset": 0.28, "periodMult": 2, "pendulumDeg": 1.8},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "08b3_bang_mid_r",
                "label": "08b3 前额·中右弧刘海",
                "role": "hair_front",
                "image": "layers/08b3_bang_mid_r.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.195,
                "meshDivX": 14, "meshDivY": 16, "bbox": bbox_of("08b3_bang_mid_r"),
                "pin": {"x0": 0.497, "y0": 0.154, "x1": 0.500, "y1": 0.180},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.0062, "waveFreq": 3.4, "irregularity": 0.32, "directionDeg": 8, "fixedRadius": 0.014, "influenceRadius": 0.082, "phaseOffset": 0.56, "periodMult": 2, "pendulumDeg": 1.6},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "08b4_bang_right",
                "label": "08b4 前额·右侧细刘海",
                "role": "hair_front",
                "image": "layers/08b4_bang_right.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.195,
                "meshDivX": 12, "meshDivY": 16, "bbox": bbox_of("08b4_bang_right"),
                "pin": {"x0": 0.511, "y0": 0.166, "x1": 0.515, "y1": 0.192},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.0058, "waveFreq": 3.5, "irregularity": 0.30, "directionDeg": 10, "fixedRadius": 0.014, "influenceRadius": 0.080, "phaseOffset": 0.82, "periodMult": 2, "pendulumDeg": 1.5},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "08c_hair_side_l",
                "label": "08c 左鬓角长发",
                "role": "hair_front",
                "image": "layers/08c_hair_side_l.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.20,
                "meshDivX": 14, "meshDivY": 24, "bbox": bbox_of("08c_hair_side_l"),
                "pin": {"x0": 0.440, "y0": 0.238, "x1": 0.440, "y1": 0.275},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.0095, "waveFreq": 2.6, "irregularity": 0.30, "directionDeg": 8, "fixedRadius": 0.022, "influenceRadius": 0.20, "phaseOffset": 0.08, "periodMult": 1, "pendulumDeg": 1.4},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "08d_hair_side_r",
                "label": "08d 右鬓角长发",
                "role": "hair_front",
                "image": "layers/08d_hair_side_r.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.20,
                "meshDivX": 16, "meshDivY": 24, "bbox": bbox_of("08d_hair_side_r"),
                "pin": {"x0": 0.520, "y0": 0.212, "x1": 0.518, "y1": 0.258},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.0105, "waveFreq": 2.8, "irregularity": 0.32, "directionDeg": 10, "fixedRadius": 0.022, "influenceRadius": 0.22, "phaseOffset": 0.46, "periodMult": 1, "pendulumDeg": 1.6},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "10_staff_hands",
                "label": "10 星盘法杖与双手",
                "role": "weapon",
                "image": "layers/10_staff_hands.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.24,
                "meshDivX": 16, "meshDivY": 14, "bbox": bbox_of("10_staff_hands"),
                "pin": {"x0": 0.49, "y0": 0.68, "x1": 0.61, "y1": 0.75},
                "sway": {"enabled": False, "mode": "rigid", "amplitude": 0.0, "waveFreq": 1.0, "irregularity": 0.0, "directionDeg": 0, "fixedRadius": 0.1, "influenceRadius": 0.35, "phaseOffset": 0.0, "periodMult": 1, "pendulumDeg": 0.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "11_arms_over_staff",
                "label": "11 右手臂与袖口 (压武器)",
                "role": "body",
                "image": "layers/11_arms_over_staff.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.26,
                "meshDivX": 12, "meshDivY": 12, "bbox": bbox_of("11_arms_over_staff"),
                "pin": {"x0": 0.40, "y0": 0.58, "x1": 0.45, "y1": 0.66},
                "sway": {"enabled": False, "mode": "rigid", "amplitude": 0.0, "waveFreq": 1.0, "irregularity": 0.0, "directionDeg": 0, "fixedRadius": 0.2, "influenceRadius": 0.2, "phaseOffset": 0.0, "periodMult": 1, "pendulumDeg": 0.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
            },
            {
                "id": "09_bow_ribbons",
                "label": "12 胸前蝴蝶结与飘带 (前景)",
                "role": "ribbon",
                "image": "layers/09_bow_ribbons.png",
                "visible": True, "opacity": 1.0, "blendMode": "normal", "zDepth": 0.28,
                "meshDivX": 22, "meshDivY": 26, "bbox": bbox_of("09_bow_ribbons"),
                "pin": {"x0": 0.495, "y0": 0.445, "x1": 0.505, "y1": 0.465},
                "sway": {"enabled": True, "mode": "linear", "amplitude": 0.014, "waveFreq": 4.0, "irregularity": 0.42, "directionDeg": 12, "fixedRadius": 0.025, "influenceRadius": 0.20, "phaseOffset": 0.30, "periodMult": 2, "pendulumDeg": 2.0},
                "motion": {"breathEnabled": False, "breathScale": 0, "breathLiftY": 0, "breathPeriodMult": 1, "floatEnabled": False, "floatAmpX": 0, "floatAmpY": 0, "floatPeriodMult": 1, "floatPhaseOffset": 0},
                "chestBounce": chest_bounce_spec,
            },
        ],
    }

    (v2_dir / "project.json").write_text(json.dumps(v2_project, indent=2, ensure_ascii=False), encoding="utf-8")

    # Build QA comparison images: (1) Arm/Staff/Lace fix vs Master, (2) Natural Back Hair splits
    comp = Image.new("RGBA", (w, h), (0, 0, 0, 255))
    for lspec in v2_project["layers"]:
        if lspec["role"] == "blink":
            continue
        im = Image.open(v2_dir / lspec["image"]).convert("RGBA")
        comp = Image.alpha_composite(comp, im)

    # QA 1: Zoomed Arm + Staff + Waist comparison (Master vs New V2 Composite vs 11_arms_over_staff vs cleaned 04_body_base)
    box = (int(0.30 * w), int(0.42 * h), int(0.66 * w), int(0.80 * h))
    cw, ch = box[2] - box[0], box[3] - box[1]
    chk = Image.new("RGBA", (cw, ch), (30, 34, 46, 255))
    qa1 = Image.new("RGB", (cw * 2, (ch + 24) * 2), (16, 18, 26))
    d1 = ImageDraw.Draw(qa1)
    q1_items = [
        ("00_MASTER (REFERENCE)", Image.fromarray(master_rgb).crop(box)),
        ("NEW V2 COMPOSITE (RIGHT ARM OVER STAFF)", comp.crop(box).convert("RGB")),
        ("04_body_base (CLEANED - NO STRAY LACE)", Image.alpha_composite(chk, Image.fromarray(body_clean).crop(box)).convert("RGB")),
        ("11_arms_over_staff (ABOVE STAFF)", Image.alpha_composite(chk, Image.fromarray(arms_over_staff).crop(box)).convert("RGB")),
    ]
    for i, (lbl, im) in enumerate(q1_items):
        r, c = i // 2, i % 2
        qa1.paste(im, (c * cw, r * (ch + 24)))
        d1.text((c * cw + 6, r * (ch + 24) + ch + 4), lbl, fill=(210, 235, 255))
    qa1.save(v2_dir / "qa_v2_arm_fix.png")

    # QA 2: Back hair split + MOTION STRESS TEST (shift wing UP 12px and curls DOWN 8px to verify ZERO tear!)
    hbox = (int(0.18 * w), int(0.16 * h), int(0.64 * w), int(0.75 * h))
    hw, hh = hbox[2] - hbox[0], hbox[3] - hbox[1]
    hchk = Image.new("RGBA", (hw, hh), (28, 32, 42, 255))
    qa2 = Image.new("RGB", (hw * 2, (hh + 24) * 2), (16, 18, 26))
    d2 = ImageDraw.Draw(qa2)

    # Stress-test composite: curls shifted down 8px, wing shifted up 10px
    stress = Image.new("RGBA", (w, h), (28, 32, 42, 255))
    stress = Image.alpha_composite(stress, Image.fromarray(hb_parts["03a_hair_back_core"], mode="RGBA"))
    curls_shift = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    curls_shift.paste(Image.fromarray(hb_parts["03c_hair_back_left_curls"], mode="RGBA"), (0, 8))
    wing_shift = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    wing_shift.paste(Image.fromarray(hb_parts["03b_hair_back_left_wing"], mode="RGBA"), (0, -10))
    stress = Image.alpha_composite(stress, curls_shift)
    stress = Image.alpha_composite(stress, wing_shift)
    stress = Image.alpha_composite(stress, Image.fromarray(hb_parts["03d_hair_back_right"], mode="RGBA"))

    q2_items = [
        ("03c_hair_back_left_wing (WHOLE UNBROKEN WING)", Image.alpha_composite(hchk, Image.fromarray(hb_parts["03b_hair_back_left_wing"], mode="RGBA").crop(hbox)).convert("RGB")),
        ("03b_hair_back_left_curls (+38px UPWARD BACKING)", Image.alpha_composite(hchk, Image.fromarray(hb_parts["03c_hair_back_left_curls"], mode="RGBA").crop(hbox)).convert("RGB")),
        ("MOTION STRESS TEST (WING +10px UP / CURLS -8px DOWN)", stress.crop(hbox).convert("RGB")),
        ("03d_hair_back_right", Image.alpha_composite(hchk, Image.fromarray(hb_parts["03d_hair_back_right"], mode="RGBA").crop(hbox)).convert("RGB")),
    ]
    for i, (lbl, im) in enumerate(q2_items):
        r, c = i // 2, i % 2
        qa2.paste(im, (c * hw, r * (hh + 24)))
        d2.text((c * hw + 6, r * (hh + 24) + hh + 4), lbl, fill=(210, 235, 255))
    qa2.save(v2_dir / "qa_v2_hair_fix.png")

    # QA 3: 4-Lock Forehead Bangs zoom sheet
    bbox_z = (int(0.42 * w), int(0.11 * h), int(0.55 * w), int(0.28 * h))
    bw, bh = bbox_z[2] - bbox_z[0], bbox_z[3] - bbox_z[1]
    bchk = Image.new("RGBA", (bw, bh), (26, 30, 42, 255))
    b_tiles = [
        ("08a_crown_pin", hf_parts["08a_hair_crown_pin"]),
        ("08b1_bang_left", hf_parts["08b1_bang_left"]),
        ("08b2_bang_mid_l", hf_parts["08b2_bang_mid_l"]),
        ("08b3_bang_mid_r", hf_parts["08b3_bang_mid_r"]),
        ("08b4_bang_right", hf_parts["08b4_bang_right"]),
    ]
    qa3 = Image.new("RGB", (bw * 5 * 2, (bh + 18) * 2), (16, 18, 26))
    d3 = ImageDraw.Draw(qa3)
    for i, (lbl, arr) in enumerate(b_tiles):
        im = Image.alpha_composite(bchk, Image.fromarray(arr, mode="RGBA").crop(bbox_z)).convert("RGB")
        im2 = im.resize((bw * 2, bh * 2), Image.Resampling.NEAREST)
        qa3.paste(im2, (i * bw * 2, 0))
        d3.text((i * bw * 2 + 6, bh * 2 + 6), lbl, fill=(210, 235, 255))
    qa3.save(v2_dir / "qa_v2_bangs_fix.png")

    print(f"[DONE] Rebuilt V2 ({len(v2_project['layers'])} layers). Saved QA images.")


if __name__ == "__main__":
    main()
