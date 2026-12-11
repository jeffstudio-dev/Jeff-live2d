#!/usr/bin/env python3
"""
Layer ingest + static QA for Jeff Live 2d (Review Round 1).

Takes the transparent PNG layers that Nano Banana 3 produced in assets/<slug>/raw/, and:
  * validates them (alpha channel present, canvas proportion matches the master)
  * measures and corrects small registration drift against the master (sub-pixel ECC)
  * removes near-invisible alpha noise and bleeds edge colors into transparent pixels so
    WebGL mipmapping never shows dark or colored halos (the engine uses straight alpha)
  * constrains the blink layer to the two eye ellipses (compositing only, no repainting)
  * writes public/projects/<slug>/layers/*.png and project.json
  * writes a QA sheet + JSON/Markdown report to assets/<slug>/qa/round-<n>/

No cutting out or inpainting happens here: if a layer is wrong, regenerate it with
banana_generate.py --only <id> --fix "...".

  python layer_ingest.py --slug my-char --round 1

Re-running keeps the physics you tuned in project.json for layers that already exist
(pass --reset-physics to rebuild physics from layer_plan.json).
"""

from __future__ import annotations

import argparse
import copy
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jl2d_paths import add_common_args, resolve  # noqa: E402
from qa_layer_integrity import run_integrity, write_report  # noqa: E402

# Thresholds (override per project in layer_plan.json -> "qa")
DEFAULT_QA = {
    "maxCompositeMAE": 12.0,     # whole-image reconstruction error vs master (0-255)
    "maxLayerMAE": 18.0,         # per-layer color/style drift inside its opaque area
    "maxAutoShiftPx": 24.0,      # larger drift is reported, not auto-corrected
    "edgeBleedPx": 6,            # RGB bleed band around opaque pixels
}

ROLE_Z = {
    "background": -0.35, "veil": -0.10, "hair_back": -0.02, "body": 0.08, "skirt": 0.12,
    "head": 0.16, "blink": 0.16, "hair_front": 0.18, "ribbon": 0.24, "weapon": 0.30, "custom": 0.20,
}


# ----------------------------------------------------------------------------- image helpers

def load_rgba(path: Path) -> np.ndarray:
    with Image.open(path) as im:
        return np.asarray(im.convert("RGBA"), dtype=np.uint8).copy()


def source_has_alpha(path: Path) -> bool:
    with Image.open(path) as im:
        if im.mode not in ("RGBA", "LA", "PA") and "transparency" not in im.info:
            return False
        lo, _ = im.convert("RGBA").getchannel("A").getextrema()
        return lo < 250


def fit_to_canvas(rgba: np.ndarray, size: tuple[int, int], lid: str, issues: list) -> np.ndarray:
    w, h = size
    sh, sw = rgba.shape[:2]
    if (sw, sh) == (w, h):
        return rgba
    if abs(sw / sh - w / h) > 0.01:
        issues.append(f"canvas proportion {sw}x{sh} does not match master {w}x{h}: regenerate with the master's aspect ratio")
    return np.asarray(Image.fromarray(rgba, "RGBA").resize((w, h), Image.Resampling.LANCZOS), dtype=np.uint8).copy()


def legacy_chroma_to_rgba(rgb_u8: np.ndarray, key: str) -> np.ndarray:
    """Fallback only, for tools that cannot export transparency. Prefer regenerating with alpha."""
    rgb = rgb_u8.astype(np.float32) / 255.0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    if key == "chroma_green":
        excess = g - np.maximum(r, b)
    else:
        excess = np.minimum(r, b) - g
    alpha = 1.0 - np.clip((excess - 0.07) / 0.33, 0.0, 1.0)
    alpha = np.where(alpha < 0.04, 0.0, np.where(alpha > 0.96, 1.0, alpha))
    if key == "chroma_green":
        g = np.minimum(g, np.maximum(np.maximum(r, b), 0.96 * 0.5 * (r + b)))
    else:
        r = np.minimum(r, g + 0.15)
        b = np.minimum(b, g + 0.15)
    out = np.stack([r, g, b, alpha], axis=-1)
    return (np.clip(out, 0, 1) * 255).astype(np.uint8)


def estimate_shift(ref_rgb: np.ndarray, mov_rgba: np.ndarray, mask: np.ndarray) -> tuple[float, float, float]:
    """Sub-pixel translation that best registers mov onto ref inside mask. Returns (dx, dy, cc)."""
    if mask.sum() < 400:
        return 0.0, 0.0, 0.0
    ref = cv2.cvtColor(ref_rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    mov = cv2.cvtColor(mov_rgba[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    scale = 1.0
    if max(ref.shape) > 1600:  # keep ECC fast on 4K/8K canvases
        scale = 1600.0 / max(ref.shape)
        ref = cv2.resize(ref, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        mov = cv2.resize(mov, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        mask = cv2.resize(mask.astype(np.uint8), (ref.shape[1], ref.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
    warp = np.eye(2, 3, dtype=np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 80, 1e-5)
    try:
        cc, warp = cv2.findTransformECC(ref, mov, warp, cv2.MOTION_TRANSLATION, criteria,
                                        mask.astype(np.uint8), 5)
    except cv2.error:
        return 0.0, 0.0, 0.0
    return float(warp[0, 2]) / scale, float(warp[1, 2]) / scale, float(cc)


def apply_shift(rgba: np.ndarray, dx: float, dy: float) -> np.ndarray:
    h, w = rgba.shape[:2]
    m = np.float32([[1, 0, -dx], [0, 1, -dy]])
    return cv2.warpAffine(rgba, m, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))


def clean_edges(rgba: np.ndarray, bleed_px: int) -> np.ndarray:
    """Drop invisible alpha noise and copy the nearest opaque color into fully transparent edge pixels.

    Only alpha == 0 pixels are recolored, so sheer materials and anti-aliased edges keep their own color.
    """
    out = rgba.copy()
    a = out[..., 3]
    out[a < 3] = 0
    a = out[..., 3]
    solid = (a >= 128).astype(np.uint8)
    if solid.sum() == 0 or bleed_px <= 0:
        return out
    # distance to nearest solid pixel + index of that pixel
    dist, labels = cv2.distanceTransformWithLabels(1 - solid, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(solid)
    lut = np.zeros((labels.max() + 1, 3), dtype=np.uint8)
    lut[labels[ys, xs]] = out[ys, xs, :3]
    band = (a == 0) & (dist <= bleed_px)
    nearest = lut[labels]
    out[..., :3] = np.where(band[..., None], nearest, out[..., :3])
    out[(a == 0) & ~band] = 0  # keep far-away transparent pixels at zero for small files
    return out


def ellipse_mask(h: int, w: int, ellipses) -> np.ndarray:
    yy, xx = np.indices((h, w), dtype=np.float32)
    nx, ny = xx / w, yy / h
    m = np.zeros((h, w), dtype=np.float32)
    for cx, cy, rx, ry in ellipses:
        d = np.sqrt(((nx - cx) / max(rx, 1e-4)) ** 2 + ((ny - cy) / max(ry, 1e-4)) ** 2)
        t = np.clip((1.0 - d) / 0.36, 0.0, 1.0)
        m = np.maximum(m, t * t * (3.0 - 2.0 * t))
    return m


def alpha_bbox(rgba: np.ndarray, thresh: int = 12) -> list[float]:
    h, w = rgba.shape[:2]
    ys, xs = np.where(rgba[..., 3] >= thresh)
    if len(xs) == 0:
        return [0.0, 0.0, 1.0, 1.0]
    return [round(xs.min() / w, 4), round(ys.min() / h, 4), round((xs.max() + 1) / w, 4), round((ys.max() + 1) / h, 4)]


# ----------------------------------------------------------------------------- physics defaults

def default_layer_config(spec: dict, bbox: list[float]) -> dict:
    role = spec.get("role", "custom")
    kind = spec.get("kind", "part")
    x0, y0, x1, y1 = bbox
    cx = round((x0 + x1) / 2, 4)
    cfg = {
        "visible": True,
        "opacity": 1.0,
        "blendMode": "add" if kind == "glow" else "normal",
        "zDepth": ROLE_Z.get(role, 0.2),
        "meshDivX": 16,
        "meshDivY": 16,
        "pin": {"x0": cx, "y0": round(y0, 4), "x1": cx, "y1": round(y1, 4)},
        "sway": {
            "enabled": role not in ("background",),
            "mode": "rigid" if role in ("head", "blink", "body", "weapon", "background") or kind == "glow" else "linear",
            "amplitude": 0.0 if role in ("head", "blink", "body", "weapon", "background") else 0.008,
            "waveFreq": 1.0,
            "irregularity": 0.2,
            "directionDeg": 0,
            "fixedRadius": 0.03,
            "influenceRadius": 0.25,
            "phaseOffset": 0.0,
            "periodMult": 1,
            "pendulumDeg": 0.0,
        },
        "motion": {
            "breathEnabled": False, "breathScale": 0.0, "breathLiftY": 0.0, "breathPeriodMult": 1,
            "floatEnabled": False, "floatAmpX": 0.0, "floatAmpY": 0.0, "floatPeriodMult": 1, "floatPhaseOffset": 0.0,
        },
    }
    if role == "background":
        cfg["meshDivX"] = cfg["meshDivY"] = 2
    if kind == "blink":
        cfg["blink"] = {"enabled": True, "blinksPerLoop": 2, "blinkDurationSec": 0.16, "doubleBlink": False}
    return cfg


def deep_merge(base: dict, override: dict) -> dict:
    out = copy.deepcopy(base)
    for k, v in (override or {}).items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = deep_merge(out[k], v)
        else:
            out[k] = copy.deepcopy(v)
    return out


RUNTIME_KEYS = ("visible", "opacity", "blendMode", "zDepth", "meshDivX", "meshDivY", "pin", "sway", "motion",
                "blink", "chestBounce", "pulse", "customWeights")


# ----------------------------------------------------------------------------- QA sheet

def checker(w: int, h: int, cell: int = 12) -> np.ndarray:
    yy, xx = np.indices((h, w))
    c = ((xx // cell) + (yy // cell)) % 2 == 0
    arr = np.empty((h, w, 3), dtype=np.uint8)
    arr[c] = (46, 50, 62)
    arr[~c] = (32, 35, 44)
    return arr


def over(bg_rgb: np.ndarray, rgba: np.ndarray) -> np.ndarray:
    a = rgba[..., 3:4].astype(np.float32) / 255.0
    return (bg_rgb.astype(np.float32) * (1 - a) + rgba[..., :3].astype(np.float32) * a).astype(np.uint8)


def composite(layers: list[tuple[dict, np.ndarray]], size: tuple[int, int]) -> np.ndarray:
    w, h = size
    canvas = np.zeros((h, w, 4), dtype=np.float32)
    for spec, rgba in layers:
        if spec.get("kind") in ("blink",):
            continue
        src = rgba.astype(np.float32) / 255.0
        if spec.get("kind") == "glow":
            canvas[..., :3] = np.clip(canvas[..., :3] + src[..., :3] * src[..., 3:4], 0, 1)
            continue
        sa = src[..., 3:4]
        da = canvas[..., 3:4]
        oa = sa + da * (1 - sa)
        canvas[..., :3] = np.where(oa > 1e-6, (src[..., :3] * sa + canvas[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-6), 0)
        canvas[..., 3:4] = oa
    return (np.clip(canvas, 0, 1) * 255).astype(np.uint8)


def build_sheet(master_rgb, comp_rgba, entries, out_path: Path, mae: float) -> None:
    h, w = master_rgb.shape[:2]
    tw = 320
    th = int(tw * h / w)
    cols = 4
    pad, label_h = 12, 30
    rows = 1 + (len(entries) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + label_h + pad) + pad), (18, 20, 28))
    draw = ImageDraw.Draw(sheet)
    comp_rgb = over(np.zeros_like(master_rgb), comp_rgba)
    diff = np.abs(master_rgb.astype(np.float32) - comp_rgb.astype(np.float32)).mean(axis=-1)
    heat = np.zeros((h, w, 3), dtype=np.uint8)
    heat[..., 0] = np.clip(diff * 4, 0, 255)
    heat[..., 1] = np.clip(diff * 1.2, 0, 255)
    heat[..., 2] = np.clip(255 - diff * 3, 0, 120)
    tops = [("MASTER", master_rgb), ("REBUILT FROM LAYERS", comp_rgb), (f"DIFF (MAE={mae:.1f})", heat),
            ("LAYERS ON WHITE", over(np.full_like(master_rgb, 255), comp_rgba))]
    for i, (label, img) in enumerate(tops):
        x = pad + i * (tw + pad)
        sheet.paste(Image.fromarray(img).resize((tw, th), Image.Resampling.LANCZOS), (x, pad))
        draw.text((x + 4, pad + th + 4), label, fill=(220, 230, 255))
    chk = checker(tw, th)
    for i, (lid, rgba, status) in enumerate(entries):
        r, c = 1 + i // cols, i % cols
        x = pad + c * (tw + pad)
        y = pad + r * (th + label_h + pad)
        small = np.asarray(Image.fromarray(rgba, "RGBA").resize((tw, th), Image.Resampling.LANCZOS))
        sheet.paste(Image.fromarray(over(chk, small)), (x, y))
        color = (120, 230, 150) if status == "ok" else (255, 170, 90)
        draw.text((x + 4, y + th + 2), lid[:44], fill=(180, 225, 255))
        draw.text((x + 4, y + th + 15), status[:48], fill=color)
    sheet.save(out_path)


# ----------------------------------------------------------------------------- main

def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest Nano Banana 3 layers and run static QA (Round 1).")
    add_common_args(parser)
    parser.add_argument("--round", default="1", help="Review round number for the QA output folder")
    parser.add_argument("--reset-physics", action="store_true", help="Rebuild physics from layer_plan.json")
    parser.add_argument("--no-align", action="store_true", help="Skip automatic registration correction")
    args = parser.parse_args()
    paths = resolve(args)

    plan = json.loads(paths.plan.read_text(encoding="utf-8"))
    qa_cfg = {**DEFAULT_QA, **plan.get("qa", {})}
    with Image.open(paths.master) as im:
        master_rgba = np.asarray(im.convert("RGBA"), dtype=np.uint8).copy()
    # A transparent master keeps arbitrary (often textured) RGB under alpha=0. Clear it and compare
    # everything over black, exactly like the rebuilt composite, or the whole background counts as error
    # and registration locks onto invisible pixels.
    master_rgba[master_rgba[..., 3] == 0, :3] = 0
    master_rgb = over(np.zeros(master_rgba.shape[:2] + (3,), dtype=np.uint8), master_rgba)
    h, w = master_rgb.shape[:2]
    paths.layers.mkdir(parents=True, exist_ok=True)
    Image.fromarray(master_rgba, "RGBA").save(paths.layers / "00_master.png")

    existing = {}
    old_project = {}
    if paths.project_json.exists() and not args.reset_physics:
        old_project = json.loads(paths.project_json.read_text(encoding="utf-8"))
        existing = {l["id"]: l for l in old_project.get("layers", [])}

    qa_dir = paths.qa_round(args.round)
    processed: dict[str, np.ndarray] = {}
    report, sheet_entries, runtime_layers, built = [], [], [], []
    for spec in plan["layers"]:
        lid = spec["id"]
        kind = spec.get("kind", "part")
        src = paths.raw / f"{lid}.png"
        issues: list[str] = []
        if not src.exists():
            report.append({"id": lid, "status": "missing", "issues": [f"missing {paths.rel(src)}"]})
            print(f"[MISS] {lid}: {paths.rel(src)} not found")
            continue

        legacy = spec.get("sourceAlpha")
        if legacy in ("chroma_green", "chroma_magenta"):
            rgba = legacy_chroma_to_rgba(load_rgba(src)[..., :3], legacy)
            issues.append(f"legacy {legacy} fallback used; regenerate with native transparency when possible")
        else:
            rgba = load_rgba(src)
            if kind != "background" and not source_has_alpha(src):
                issues.append("no transparency in source: regenerate with transparent background (do not cut out)")
        if kind == "background":
            rgba[..., 3] = 255
        rgba = fit_to_canvas(rgba, (w, h), lid, issues)

        # registration against master (or against the open-eye head for the blink layer)
        dx = dy = cc = 0.0
        if kind not in ("background", "glow") and not args.no_align:
            if kind == "blink":
                ref_id = spec.get("blink", {}).get("alignToLayer")
                ref = processed.get(ref_id)
                ref_rgb = ref[..., :3] if ref is not None else master_rgb
                mask = (rgba[..., 3] > 200) & ((ref[..., 3] > 200) if ref is not None else True)
                ell = spec.get("blink", {}).get("eyeEllipses") or []
                if ell:
                    mask &= ellipse_mask(h, w, [[c, y, r * 1.6, s * 1.6] for c, y, r, s in ell]) < 0.01
            else:
                ref_rgb = master_rgb
                mask = cv2.erode((rgba[..., 3] > 230).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            dx, dy, cc = estimate_shift(ref_rgb, rgba, mask)
            shift = (dx * dx + dy * dy) ** 0.5
            if shift > qa_cfg["maxAutoShiftPx"]:
                issues.append(f"registration drift {shift:.1f}px is too large to auto-correct: regenerate")
            elif shift >= 0.35:
                rgba = apply_shift(rgba, dx, dy)

        if kind == "blink":
            ell = spec.get("blink", {}).get("eyeEllipses")
            if ell:
                rgba[..., 3] = (rgba[..., 3].astype(np.float32) * ellipse_mask(h, w, ell)).astype(np.uint8)
            else:
                issues.append("blink layer without blink.eyeEllipses: the whole head will cross-fade (face flicker risk)")

        rgba = clean_edges(rgba, int(qa_cfg["edgeBleedPx"]))
        processed[lid] = rgba

        built.append((spec, rgba))

        Image.fromarray(rgba, "RGBA").save(paths.layers / f"{lid}.png", optimize=True)
        bbox = alpha_bbox(rgba)
        if rgba[..., 3].max() < 12:
            issues.append("layer is empty")

        base = default_layer_config(spec, bbox)
        base = deep_merge(base, spec.get("physics", {}))
        if lid in existing:
            base = deep_merge(base, {k: existing[lid][k] for k in RUNTIME_KEYS if k in existing[lid]})
        layer_cfg = {"id": lid, "label": spec.get("label", lid), "role": spec.get("role", "custom"),
                     "image": f"layers/{lid}.png", **base, "bbox": bbox}
        # key order as the studio exports it
        order = ["id", "label", "role", "image", "visible", "opacity", "blendMode", "zDepth", "meshDivX", "meshDivY",
                 "bbox", "pin", "sway", "motion", "blink", "chestBounce", "pulse", "customWeights"]
        runtime_layers.append({k: layer_cfg[k] for k in order if k in layer_cfg})

        entry = {"id": lid, "kind": kind, "alignShiftPx": [round(dx, 2), round(dy, 2)], "alignCC": round(cc, 4),
                 "bbox": bbox, "issues": issues}
        report.append(entry)

    # fidelity vs master on the part of each layer that is actually visible in the master
    # (style / color drift); areas covered by later layers are hidden and may legitimately differ
    cover = np.zeros((h, w), dtype=bool)
    for spec, rgba in reversed(built):
        if spec.get("kind") in ("blink", "glow", "background"):
            continue
        visible = (cv2.erode((rgba[..., 3] > 240).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0) & ~cover
        cover |= rgba[..., 3] > 20
        if visible.sum() > 200:
            entry = next(r for r in report if r["id"] == spec["id"])
            entry["fidelityMAE"] = round(float(np.abs(rgba[..., :3][visible].astype(np.float32)
                                                      - master_rgb[visible].astype(np.float32)).mean()), 2)
    for spec, rgba in built:
        entry = next(r for r in report if r["id"] == spec["id"])
        if entry.get("fidelityMAE", 0) > qa_cfg["maxLayerMAE"]:
            entry["issues"].append(f"color/style drift MAE {entry['fidelityMAE']} vs master: regenerate with a stronger style lock")
        entry["status"] = "ok" if not entry["issues"] else "check"
        sheet_entries.append((spec["id"], rgba, "ok" if not entry["issues"] else entry["issues"][0]))
        dx, dy = entry["alignShiftPx"]
        print(f"[{'OK' if not entry['issues'] else 'CHECK'}] {spec['id']}: shift=({dx:+.2f},{dy:+.2f})px"
              + (f" MAE={entry['fidelityMAE']:.1f}" if "fidelityMAE" in entry else "")
              + ("" if not entry["issues"] else f" -> {entry['issues'][0]}"))

    dropped = sorted(set(existing) - {s["id"] for s in plan["layers"]})
    if dropped:
        print("[INFO] layers in the old project.json but not in the plan were dropped: " + ", ".join(dropped))

    comp = composite(built, (w, h))
    comp_rgb = over(np.zeros_like(master_rgb), comp)
    mae = float(np.abs(master_rgb.astype(np.float32) - comp_rgb.astype(np.float32)).mean())
    sheet_path = qa_dir / "qa_static_sheet.png"
    build_sheet(master_rgb, comp, sheet_entries, sheet_path, mae)
    Image.fromarray(comp, "RGBA").save(qa_dir / "qa_composite.png")

    # project.json
    project = {
        "name": plan.get("name", old_project.get("name", paths.slug)),
        "version": plan.get("version", old_project.get("version", "1.0")),
        "width": w,
        "height": h,
        "loopDuration": plan.get("loopDuration", old_project.get("loopDuration", 6.0)),
        "fps": plan.get("fps", old_project.get("fps", 60)),
        "masterImage": "layers/00_master.png",
        "camera": old_project.get("camera") or plan.get("camera") or
        {"enabled": False, "panX": 0, "panY": 0, "zoom": 0.0, "periodMult": 1, "parallax": 0.9},
        "entrance": old_project.get("entrance") or plan.get("entrance") or
        {"enabled": True, "duration": 2.0, "zoomFrom": 1.12, "fadeFrom": "#070912", "flashStrength": 0.5},
        "fx": old_project.get("fx") or plan.get("fx") or {
            "godrays": {"enabled": True, "opacity": 0.25, "angle": -26, "speed": 1},
            "bokeh": {"enabled": True, "opacity": 0.35, "count": 16, "color": "#ffe2a8"},
            "particles": {"enabled": True, "opacity": 0.6, "count": 40, "color": "#cfe8ff"},
            "glint": {"enabled": False, "opacity": 0.6, "periodMult": 2},
        },
        "layers": runtime_layers,
    }
    if plan.get("qa") or old_project.get("qa"):
        project["qa"] = deep_merge(old_project.get("qa", {}), plan.get("qa", {}))
    paths.project_json.write_text(json.dumps(project, indent=2, ensure_ascii=False), encoding="utf-8")

    problems = [r for r in report if r["status"] != "ok"]
    drift = [r for r in report if r.get("fidelityMAE", 0) > qa_cfg["maxLayerMAE"]]
    summary = {
        "round": args.round,
        "compositeMAE": round(mae, 2),
        "compositePass": mae < qa_cfg["maxCompositeMAE"],
        "layersNeedingAttention": [r["id"] for r in problems],
        "styleDriftLayers": [r["id"] for r in drift],
        "layers": report,
    }
    (qa_dir / "static_report.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    md = [f"# Static QA — {paths.slug} — round {args.round}", "",
          f"- Composite MAE: **{mae:.2f}** (limit {qa_cfg['maxCompositeMAE']}) → {'PASS' if summary['compositePass'] else 'FAIL'}",
          f"- Layers needing attention: {', '.join(summary['layersNeedingAttention']) or 'none'}",
          f"- Style/color drift (> {qa_cfg['maxLayerMAE']}): {', '.join(summary['styleDriftLayers']) or 'none'}",
          "", "| layer | shift px | fidelity MAE | issues |", "|---|---|---|---|"]
    for r in report:
        md.append(f"| {r['id']} | {r.get('alignShiftPx', '')} | {r.get('fidelityMAE', '')} | {'; '.join(r['issues']) or 'ok'} |")
    (qa_dir / "static_report.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    # layer integrity: black-core pixels, fragments, mask cuts, uncovered reveal bands (uses the physics draft)
    integ, per_layer, fixes = run_integrity(project, paths.project_dir, project.get("qa"), qa_dir)
    integ_failed = write_report(integ, per_layer, qa_dir, f"{paths.slug} — round {args.round}", fixes, paths.slug)
    with (qa_dir / "static_report.md").open("a", encoding="utf-8") as fh:
        fh.write("\n## Layer integrity (S1-S6)\n\n| gate | check | result | summary |\n|---|---|---|---|\n")
        for gid, name, ok, blocking, summ, _ in integ:
            fh.write(f"| {gid} | {name} | {('PASS' if ok else 'FAIL') if blocking else 'NOTE'} | {summ} |\n")
        fh.write("\nDetails: `integrity_report.md`, overlay: `integrity_overlay.png`, regeneration commands: `fix_suggestions.md`.\n")
    for gid, name, ok, blocking, summ, details in integ:
        print(f"[QA] {gid} {name}: {('PASS' if ok else 'FAIL') if blocking else 'NOTE'} — {summ}")
        for d in details[:6]:
            print(f"       - {d}")

    print(f"[QA] Composite MAE={mae:.2f} ({'PASS' if summary['compositePass'] else 'FAIL'}), "
          f"{len(problems)} layer(s) need attention, {len(drift)} with style drift")
    print(f"[QA] Sheet:  {paths.rel(sheet_path)}")
    print(f"[QA] Report: {paths.rel(qa_dir / 'static_report.md')}")
    print(f"[DONE] {paths.rel(paths.project_json)} ({len(runtime_layers)} layers)")
    if integ_failed or not summary["compositePass"] or problems:
        print("[RESULT] Round not passed: fix the layers above (see fix_suggestions.md) and ingest again.")
        sys.exit(1)


if __name__ == "__main__":
    main()
