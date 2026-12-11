#!/usr/bin/env python3
"""
Motion QA auditor for Jeff Live 2d (Review Round 2, re-run in Round 3).

Works on any character: everything character-specific is read from the optional "qa"
block in public/projects/<slug>/project.json (see references/review_rounds.md).

  python qa_motion_auditor.py --slug starlit-reaper --round 2

Gates (all gates run; the exit code is 1 if any blocking gate fails):
  A  Mesh fold & stretch   12 phases, mirrors src/engine/webglEngine.ts: 0 flipped triangles,
                           edge stretch within [minStretch, maxStretch]
  B  Seamless loop         every period multiplier is a positive integer and phase 0 == phase 1
  C  Blink lock            head and blink layers share rigid pivot/motion; blink timing sane
  D  Accessory ghosting    no copy of an accessory left on the layers beneath it (qa.ghostPairs)
  E  Seams & holes         no cracks or holes open inside the silhouette at any audited phase
  F  Breath isolation      chest breathing moves protected points (shoulders) < 0.2 px
  G  Art lint (warnings)   whole-body wobble, balloon chest, identical hair phases, blink rhythm ...
  S1-S6 Layer integrity    black-core pixels, fragments, mask cuts, uncovered reveal bands, attachments
                           (see qa_layer_integrity.py)

Outputs to assets/<slug>/qa/round-<n>/:
  motion_zones.png   2.5x crops of the most-moving areas at peak phases, checkerboard + white
  motion_strip.png   8 phases of the whole loop side by side (timing / silhouette read)
  motion_report.md / motion_report.json
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jl2d_paths import add_common_args, resolve  # noqa: E402

DEFAULT_QA = {
    "phases": 12,
    "maxStretch": 1.35,
    "minStretch": 0.65,
    "maxCrackPx": 0,
    "maxGhostPx": 15,
    "maxGhostRatio": 0.03,       # of the accessory's own area: a real ghost copy is a large fraction
    "maxProtectedDispPx": 0.20,
    "crackPhases": [0.25, 0.5, 0.75],
}


# ----------------------------------------------------------------------------- engine mirror

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / max(1e-5, e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def seg_closest(u, v, pin, aspect):
    """Vectorized closestPointOnSegmentAspect: returns rx, ry (aspect space) and dist."""
    ax, ay = pin["x0"] * aspect, pin["y0"]
    bx, by = pin["x1"] * aspect, pin["y1"]
    qx, qy = u * aspect, v
    vx, vy = bx - ax, by - ay
    lsq = vx * vx + vy * vy
    t = np.clip(((qx - ax) * vx + (qy - ay) * vy) / lsq, 0.0, 1.0) if lsq > 1e-6 else np.zeros_like(u)
    rx, ry = qx - (ax + t * vx), qy - (ay + t * vy)
    return rx, ry, np.hypot(rx, ry)


def rest_grid(layer: dict):
    divX = max(2, min(64, round(layer["meshDivX"])))
    divY = max(2, min(64, round(layer["meshDivY"])))
    bx0, by0, bx1, by1 = layer.get("bbox") or [0, 0, 1, 1]
    pad = 0.0 if layer["role"] == "background" else 0.025
    x0, y0, x1, y1 = max(0.0, bx0 - pad), max(0.0, by0 - pad), min(1.0, bx1 + pad), min(1.0, by1 + pad)
    us = x0 + (x1 - x0) * (np.arange(divX + 1) / divX)
    vs = y0 + (y1 - y0) * (np.arange(divY + 1) / divY)
    return np.meshgrid(us, vs)


def layer_weights(layer: dict, u, v, aspect):
    cw = layer.get("customWeights")
    if cw and len(cw) == u.size:
        return np.asarray(cw, dtype=np.float64).reshape(u.shape)
    sway = layer["sway"]
    _, _, d = seg_closest(u, v, layer["pin"], aspect)
    return smoothstep(sway["fixedRadius"], sway["fixedRadius"] + max(0.01, sway["influenceRadius"]), d)


def point_weights(layer: dict, u, v, aspect):
    """Weights at arbitrary points (custom weight maps are sampled bilinearly from the layer's mesh)."""
    cw = layer.get("customWeights")
    gu, gv = rest_grid(layer)
    if cw and len(cw) == gu.size:
        grid = np.asarray(cw, dtype=np.float32).reshape(gu.shape)
        fx = np.clip((u - gu[0, 0]) / max(1e-9, gu[0, -1] - gu[0, 0]), 0, 1) * (gu.shape[1] - 1)
        fy = np.clip((v - gv[0, 0]) / max(1e-9, gv[-1, 0] - gv[0, 0]), 0, 1) * (gu.shape[0] - 1)
        return cv2.remap(grid, fx.astype(np.float32), fy.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    sway = layer["sway"]
    _, _, d = seg_closest(u, v, layer["pin"], aspect)
    return smoothstep(sway["fixedRadius"], sway["fixedRadius"] + max(0.01, sway["influenceRadius"]), d)


def deform_points(layer: dict, u, v, phase: float, aspect: float):
    """Deformed positions of arbitrary rest points (normalized u, v arrays) under this layer's rig."""
    return deform_at(layer, np.asarray(u, np.float64), np.asarray(v, np.float64),
                     point_weights(layer, np.asarray(u, np.float64), np.asarray(v, np.float64), aspect), phase, aspect)[1]


def deform_grid(layer: dict, phase: float, aspect: float):
    """Mirror of LuminaStillEngine.deformLayerVertices (windScale = chestScale = 1)."""
    u, v = rest_grid(layer)
    return deform_at(layer, u, v, layer_weights(layer, u, v, aspect), phase, aspect)


def deform_at(layer: dict, u, v, w, phase: float, aspect: float):
    TAU = math.pi * 2.0
    pin, sway, motion = layer["pin"], layer["sway"], layer["motion"]
    mode = sway.get("mode") or "linear"

    dr = math.radians(sway["directionDeg"])
    dirX, dirY = math.cos(dr) / aspect, math.sin(dr)
    perpX, perpY = -math.sin(dr) / aspect, math.cos(dr)
    swayTime = (phase * max(1, round(sway["periodMult"])) + sway["phaseOffset"]) * TAU
    effAmp = sway["amplitude"]
    pendRad = math.radians(sway["pendulumDeg"]) * math.sin(swayTime)

    pp = sway.get("parentPivot")
    parentRad = math.radians(pp["pendulumDeg"]) * math.sin((phase * max(1, round(pp["periodMult"])) + pp["phaseOffset"]) * TAU) if pp else 0.0

    bw = math.sin(phase * max(1, round(motion["breathPeriodMult"])) * TAU) if motion["breathEnabled"] else 0.0
    bScale = 1 + bw * motion["breathScale"]
    bLiftY = -bw * motion["breathLiftY"]
    fph = (phase * max(1, round(motion["floatPeriodMult"])) + motion["floatPhaseOffset"]) * TAU
    floatX = math.sin(fph) * motion["floatAmpX"] if motion["floatEnabled"] else 0.0
    floatY = math.cos(fph) * motion["floatAmpY"] if motion["floatEnabled"] else 0.0
    pivotX, pivotY = (pp["x"], pp["y"]) if pp else (pin["x0"], pin["y0"])
    strandSpread = sway.get("strandSpread", 1.35) if sway.get("strandSpread") is not None else 1.35

    bAx, bAy = (pin["x1"] - pin["x0"]) * aspect, pin["y1"] - pin["y0"]
    bLen = max(1e-4, math.hypot(bAx, bAy))
    axX, axY = bAx / bLen, bAy / bLen
    nX, nY = -axY, axX

    x, y = u.copy(), v.copy()
    on = sway["enabled"]
    if on and mode == "spline_flow" and effAmp > 1e-5:
        rx, ry = (u - pin["x0"]) * aspect, v - pin["y0"]
        dist = np.hypot(rx, ry)
        flex = smoothstep(sway["fixedRadius"], sway["fixedRadius"] + max(0.06, sway["influenceRadius"]), dist) ** 2
        across = rx * nX + ry * nY
        sf = min(0.85, sway.get("strandSpread") if sway.get("strandSpread") is not None else 0.45)
        th = swayTime - dist * sway["waveFreq"] * TAU + across * sf * 1.4
        waveN = np.sin(th) + sway["irregularity"] * 0.30 * np.sin(2 * th + 1.1)
        waveT = np.cos(th - 0.65) * 0.24 + sway["irregularity"] * 0.12 * np.sin(2 * th - 0.5)
        dN, dT = waveN * effAmp * flex, waveT * effAmp * flex
        x = x + (nX * dN + axX * dT) / aspect
        y = y + nY * dN + axY * dT
    elif on and mode == "strand_flow" and effAmp > 1e-5:
        rx, ry, dist = seg_closest(u, v, pin, aspect)
        active = (w > 1e-4) & (dist > 1e-4)
        sd = np.maximum(dist, 1e-4)
        rhx, rhy = rx / sd, ry / sd
        th = swayTime - dist * sway["waveFreq"] * TAU + np.arctan2(ry, rx) * strandSpread
        disp = (np.sin(th) + sway["irregularity"] * 0.36 * np.sin(2 * th + 1.15)
                + sway["irregularity"] * 0.16 * np.cos(3 * th - 0.7)) * effAmp * np.power(w, 1.8)
        pull = 0.45 * disp * disp / np.maximum(dist, 0.08)
        x = np.where(active, x + (-rhy * disp - rhx * pull) / aspect, x)
        y = np.where(active, y + rhx * disp - rhy * pull, y)
    elif on and mode == "linear" and effAmp > 1e-5:
        _, _, d = seg_closest(u, v, pin, aspect)
        active = w > 1e-4
        flex = np.power(w, 1.35)
        lat = (u - pin["x0"]) * aspect * sway["strandSpread"] * 14.0 if sway.get("strandSpread") else 0.0
        th = swayTime - d * sway["waveFreq"] * TAU + lat
        wave = (np.sin(th) + sway["irregularity"] * 0.40 * np.sin(2 * th + 1.37 + u * 2.5)
                + sway["irregularity"] * 0.20 * np.cos(3 * th - 0.8 + v * 2.2))
        disp = wave * effAmp * flex
        rip = np.cos(th) * effAmp * 0.16 * flex
        x = np.where(active, x + dirX * disp + perpX * rip, x)
        y = np.where(active, y + dirY * disp + perpY * rip, y)

    if on and abs(pendRad) > 1e-5:
        rf = np.ones_like(w) if mode == "rigid" else np.power(w, 1.4)
        ang = pendRad * rf
        ca, sa = np.cos(ang), np.sin(ang)
        rx, ry = (x - pin["x0"]) * aspect, y - pin["y0"]
        x, y = pin["x0"] + (rx * ca - ry * sa) / aspect, pin["y0"] + (rx * sa + ry * ca)
    if pp and abs(parentRad) > 1e-5:
        ca, sa = math.cos(parentRad), math.sin(parentRad)
        rx, ry = (x - pp["x"]) * aspect, y - pp["y"]
        x, y = pp["x"] + (rx * ca - ry * sa) / aspect, pp["y"] + (rx * sa + ry * ca)
    if motion["breathEnabled"]:
        x = pivotX + (x - pivotX) * bScale
        y = pivotY + (y - pivotY) * (1 + bw * motion["breathScale"] * 1.15) + bLiftY
    cb = layer.get("chestBounce")
    if cb and cb.get("enabled"):
        cph = phase * max(1, round(cb["periodMult"])) * TAU
        breath = math.sin(cph)
        jig = math.sin(cph * 2 - 0.65) + 0.42 * math.sin(cph * 3 - 1.25)
        dxN, dyN = (u - cb["cx"]) / max(0.01, cb["rx"]), (v - cb["cy"]) / max(0.01, cb["ry"])
        r2 = dxN * dxN + dyN * dyN
        g = np.where(r2 < 6.5, np.exp(-0.5 * r2), 0.0)
        x = x + (u - cb["cx"]) * (cb["breathSwell"] * breath - cb["jiggleAmp"] * 2.2 * jig) * g
        y = y + (-cb["breathLift"] * breath + cb["jiggleAmp"] * jig) * g + (v - cb["cy"]) * (cb["breathSwell"] * 0.85 * breath) * g
    x, y = x + floatX, y + floatY
    return np.stack([u, v], -1), np.stack([x, y], -1)


# ----------------------------------------------------------------------------- rendering

class Renderer:
    def __init__(self, proj: dict, project_dir: Path):
        self.proj = proj
        self.W, self.H = proj["width"], proj["height"]
        self.aspect = self.W / self.H
        self.images = {}
        for layer in proj["layers"]:
            p = project_dir / layer["image"]
            if p.exists():
                self.images[layer["id"]] = np.asarray(Image.open(p).convert("RGBA").resize((self.W, self.H)), dtype=np.float32)

    def render(self, phase: float | None, include=None, skip_background=True) -> np.ndarray:
        """phase=None renders the rest pose. Returns float32 RGBA 0..255."""
        W, H = self.W, self.H
        canvas = np.zeros((H, W, 4), dtype=np.float32)
        for layer in self.proj["layers"]:
            if not layer.get("visible", True) or layer["role"] == "blink" or layer.get("blendMode") != "normal":
                continue
            if skip_background and layer["role"] == "background":
                continue
            if include is not None and layer["id"] not in include:
                continue
            img = self.images.get(layer["id"])
            if img is None:
                continue
            if phase is None:
                warped, sx0, sy0 = img, 0, 0
                sx1, sy1 = W, H
            else:
                rest, defm = deform_grid(layer, phase, self.aspect)
                gx0, gy0 = int(rest[0, 0, 0] * W), int(rest[0, 0, 1] * H)
                gx1, gy1 = max(gx0 + 2, int(rest[-1, -1, 0] * W)), max(gy0 + 2, int(rest[-1, -1, 1] * H))
                dxd = cv2.resize(((defm[..., 0] - rest[..., 0]) * W).astype(np.float32), (gx1 - gx0, gy1 - gy0))
                dyd = cv2.resize(((defm[..., 1] - rest[..., 1]) * H).astype(np.float32), (gx1 - gx0, gy1 - gy0))
                sx0, sy0, sx1, sy1 = max(0, gx0), max(0, gy0), min(W, gx1), min(H, gy1)
                yy, xx = np.indices((sy1 - sy0, sx1 - sx0), dtype=np.float32)
                mx = xx + sx0 - dxd[sy0 - gy0:sy1 - gy0, sx0 - gx0:sx1 - gx0]
                my = yy + sy0 - dyd[sy0 - gy0:sy1 - gy0, sx0 - gx0:sx1 - gx0]
                warped = cv2.remap(img, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
            ta = warped[..., 3:4] / 255.0 * layer.get("opacity", 1.0)
            dst = canvas[sy0:sy1, sx0:sx1]
            ba = dst[..., 3:4] / 255.0
            oa = ta + ba * (1 - ta)
            dst[..., :3] = np.where(oa > 1e-5, (warped[..., :3] * ta + dst[..., :3] * ba * (1 - ta)) / np.maximum(oa, 1e-5), 0)
            dst[..., 3:4] = oa * 255.0
        return canvas


def on_bg(rgba: np.ndarray, bg: str, cell: int = 14) -> np.ndarray:
    h, w = rgba.shape[:2]
    if bg == "white":
        base = np.full((h, w, 3), 255, np.float32)
    else:
        yy, xx = np.indices((h, w))
        c = ((xx // cell) + (yy // cell)) % 2
        base = np.where(c[..., None] == 0, np.float32([42, 48, 66]), np.float32([30, 35, 50]))
    a = rgba[..., 3:4] / 255.0
    return np.clip(base * (1 - a) + rgba[..., :3] * a, 0, 255).astype(np.uint8)


def label_tile(img: np.ndarray, text: str) -> np.ndarray:
    im = Image.fromarray(img)
    d = ImageDraw.Draw(im)
    d.rectangle([(0, 0), (im.width, 24)], fill=(12, 16, 26))
    d.text((8, 6), text, fill=(110, 240, 255))
    return np.asarray(im)


# ----------------------------------------------------------------------------- gates

def gate_mesh(proj, qa, aspect, out):
    total, worst_hi, worst_lo, worst_id, bad = 0, 1.0, 1.0, "", []
    n = int(qa["phases"])
    for layer in proj["layers"]:
        if layer["role"] in ("background", "blink"):
            continue
        flips, hi, lo = 0, 1.0, 1.0
        for k in range(n):
            rest, d = deform_grid(layer, k / n, aspect)
            a, b, c, dd = d[:-1, :-1], d[:-1, 1:], d[1:, :-1], d[1:, 1:]
            ar1 = (b[..., 0] - a[..., 0]) * (c[..., 1] - a[..., 1]) - (b[..., 1] - a[..., 1]) * (c[..., 0] - a[..., 0])
            ar2 = (dd[..., 0] - b[..., 0]) * (c[..., 1] - b[..., 1]) - (dd[..., 1] - b[..., 1]) * (c[..., 0] - b[..., 0])
            flips += int((ar1 <= 0).sum() + (ar2 <= 0).sum())
            ra, rb, rc = rest[:-1, :-1], rest[:-1, 1:], rest[1:, :-1]
            for p, q, rp, rq in ((a, b, ra, rb), (a, c, ra, rc)):
                s = np.hypot((q[..., 0] - p[..., 0]) * aspect, q[..., 1] - p[..., 1]) / np.maximum(
                    np.hypot((rq[..., 0] - rp[..., 0]) * aspect, rq[..., 1] - rp[..., 1]), 1e-9)
                hi, lo = max(hi, float(s.max())), min(lo, float(s.min()))
        total += flips
        if hi > worst_hi:
            worst_hi, worst_id = hi, layer["id"]
        worst_lo = min(worst_lo, lo)
        if flips or hi > qa["maxStretch"] or lo < qa["minStretch"]:
            bad.append(f"{layer['id']}: flips={flips}, stretch=[{lo:.3f}, {hi:.3f}]")
    ok = total == 0 and worst_hi <= qa["maxStretch"] and worst_lo >= qa["minStretch"]
    out.append(("A", "Mesh fold & stretch", ok, True,
                f"flips={total}, stretch=[{worst_lo:.3f}x .. {worst_hi:.3f}x] (worst {worst_id or '-'})", bad))


def gate_loop(proj, aspect, out):
    bad = []

    def chk(where, val):
        if val is None:
            return
        if not (isinstance(val, (int, float)) and float(val).is_integer() and val >= 1):
            bad.append(f"{where} = {val} (must be a positive integer)")

    chk("camera.periodMult", proj.get("camera", {}).get("periodMult"))
    chk("fx.glint.periodMult", proj.get("fx", {}).get("glint", {}).get("periodMult"))
    for l in proj["layers"]:
        s, m = l["sway"], l["motion"]
        chk(f"{l['id']}.sway.periodMult", s.get("periodMult"))
        chk(f"{l['id']}.motion.breathPeriodMult", m.get("breathPeriodMult"))
        chk(f"{l['id']}.motion.floatPeriodMult", m.get("floatPeriodMult"))
        if s.get("parentPivot"):
            chk(f"{l['id']}.sway.parentPivot.periodMult", s["parentPivot"].get("periodMult"))
        for key in ("chestBounce", "pulse"):
            if l.get(key):
                chk(f"{l['id']}.{key}.periodMult", l[key].get("periodMult"))
        _, d0 = deform_grid(l, 0.0, aspect)
        _, d1 = deform_grid(l, 1.0, aspect)
        if float(np.abs(d0 - d1).max()) > 1e-6:
            bad.append(f"{l['id']}: pose at phase 0 differs from phase 1")
    out.append(("B", "Seamless loop", not bad, True, "all period multipliers integer, phase 0 == phase 1" if not bad else f"{len(bad)} problem(s)", bad))


def gate_blink(proj, out):
    heads = [l for l in proj["layers"] if l["role"] == "head"]
    blinks = [l for l in proj["layers"] if l["role"] == "blink"]
    bad, notes = [], []
    if not blinks:
        out.append(("C", "Blink lock", True, True, "no blink layer (skipped)", []))
        return
    for b in blinks:
        if not heads:
            bad.append(f"{b['id']}: no head layer to lock to")
            continue
        h = min(heads, key=lambda x: abs(x["pin"]["x0"] - b["pin"]["x0"]) + abs(x["pin"]["y0"] - b["pin"]["y0"]))
        for l in (h, b):
            if l["sway"].get("mode") != "rigid" or l["sway"].get("amplitude", 0) != 0:
                bad.append(f"{l['id']}: must be sway.mode 'rigid' with amplitude 0")
        for key in ("x0", "y0"):
            if abs(h["pin"][key] - b["pin"][key]) > 1e-4:
                bad.append(f"{b['id']}: pin.{key} differs from {h['id']}")
        for key in ("pendulumDeg", "phaseOffset", "periodMult"):
            if abs(h["sway"].get(key, 0) - b["sway"].get(key, 0)) > 1e-6:
                bad.append(f"{b['id']}: sway.{key} differs from {h['id']}")
        if json.dumps(h["sway"].get("parentPivot"), sort_keys=True) != json.dumps(b["sway"].get("parentPivot"), sort_keys=True):
            bad.append(f"{b['id']}: parentPivot differs from {h['id']}")
        if json.dumps(h["motion"], sort_keys=True) != json.dumps(b["motion"], sort_keys=True):
            bad.append(f"{b['id']}: motion differs from {h['id']}")
        bl = b.get("blink") or {}
        dur = bl.get("blinkDurationSec", 0)
        if not 0.12 <= dur <= 0.22:
            notes.append(f"{b['id']}: blinkDurationSec {dur} (natural anime blink is 0.12-0.22 s)")
        n = max(1, round(bl.get("blinksPerLoop", 1)))
        gap = proj["loopDuration"] / n
        if not 2.0 <= gap <= 6.5:
            notes.append(f"{b['id']}: one blink every {gap:.1f} s (aim for 2-6 s)")
    out.append(("C", "Blink lock", not bad, True, "head and blink move as one rigid piece" if not bad else f"{len(bad)} problem(s)", bad + notes))


def gate_ghost(proj, qa, project_dir, out):
    pairs = qa.get("ghostPairs") or []
    if not pairs:
        out.append(("D", "Accessory ghosting", True, True, "no qa.ghostPairs configured (skipped)", []))
        return
    W, H = proj["width"], proj["height"]
    by_id = {l["id"]: l for l in proj["layers"]}
    bad, lines = [], []
    for pair in pairs:
        acc_id, unders = pair["accessory"], pair["under"]
        if acc_id not in by_id:
            bad.append(f"unknown accessory layer {acc_id}")
            continue
        acc = np.asarray(Image.open(project_dir / by_id[acc_id]["image"]).convert("RGBA").resize((W, H)), np.float32)
        fp = cv2.dilate((acc[..., 3] > 60).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
        acc_col = np.median(acc[..., :3][acc[..., 3] > 200], axis=0) if (acc[..., 3] > 200).any() else None
        if acc_col is None:
            continue
        for uid in unders:
            if uid not in by_id:
                bad.append(f"unknown layer {uid}")
                continue
            und = np.asarray(Image.open(project_dir / by_id[uid]["image"]).convert("RGBA").resize((W, H)), np.float32)
            solid_u = und[..., 3] > 60
            ring = solid_u & ~fp
            und_col = np.median(und[..., :3][ring], axis=0) if ring.any() else np.zeros(3)
            d_acc = np.linalg.norm(und[..., :3] - acc_col, axis=-1)
            d_und = np.linalg.norm(und[..., :3] - und_col, axis=-1)
            residue = int((fp & solid_u & (d_acc < 0.5 * d_und) & (d_acc < 60)).sum())
            area = int((acc[..., 3] > 60).sum())
            limit = max(pair.get("maxPx", qa["maxGhostPx"]), qa["maxGhostRatio"] * area)
            lines.append(f"{acc_id} over {uid}: {residue}px ({100 * residue / max(1, area):.1f}% of accessory)")
            if residue > limit:
                bad.append(f"{uid} still contains {residue}px of {acc_id} under it (limit {limit:.0f}px)")
    out.append(("D", "Accessory ghosting", not bad, True, "; ".join(lines) if lines else "-", bad))


def fill_holes(mask: np.ndarray) -> np.ndarray:
    h, w = mask.shape
    flood = mask.astype(np.uint8).copy()
    pad = np.zeros((h + 2, w + 2), np.uint8)
    pad[1:-1, 1:-1] = flood
    cv2.floodFill(pad, None, (0, 0), 2)
    return (pad[1:-1, 1:-1] != 2)


def gate_cracks(proj, qa, renderer: Renderer, out):
    W, H = renderer.W, renderer.H
    rest = renderer.render(None)
    # only the interior of the rest silhouette: edges that retreat when hair/ribbons swing are expected
    depth = int(qa.get("crackInteriorPx", 6))
    # (the canvas border counts as outside, so parts that run off-frame are not flagged at the edge)
    rest_solid = cv2.erode((rest[..., 3] >= 245).astype(np.uint8),
                           cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * depth + 1, 2 * depth + 1)),
                           borderType=cv2.BORDER_CONSTANT, borderValue=0) > 0
    roi = np.ones((H, W), bool)
    if qa.get("crackRois"):
        roi[:] = False
        for x0, y0, x1, y1 in qa["crackRois"]:
            roi[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = True
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    results, bad, frames = [], [], {}
    worst = (0, None, None)
    for ph in qa["crackPhases"]:
        fr = renderer.render(ph)
        frames[ph] = fr
        solid = fr[..., 3] >= 230
        closed = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_CLOSE, k) > 0
        crack = ((closed | fill_holes(solid)) & ~solid & rest_solid & roi)
        n = int(crack.sum())
        results.append(f"p{ph:.2f}={n}px")
        if n > worst[0]:
            worst = (n, ph, crack)
        if n > qa["maxCrackPx"]:
            ys, xs = np.nonzero(crack)
            bad.append(f"phase {ph:.2f}: {n}px of cracks/holes around x={xs.min()}..{xs.max()}, y={ys.min()}..{ys.max()}")
    if worst[2] is not None and renderer.out_dir is not None:
        n, ph, crack = worst
        vis = (on_bg(frames[ph], "checker").astype(np.float32) * 0.55).astype(np.uint8)
        grown = cv2.dilate(crack.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        vis[grown] = (255, 40, 60)
        Image.fromarray(label_tile(vis, f"cracks/holes at phase {ph:.2f}: {n}px (red)")).save(renderer.out_dir / "motion_cracks.png")
        bad.append("see motion_cracks.png for where they are")
    out.append(("E", "Seams & holes", not any(not b.startswith("see ") for b in bad), True, ", ".join(results), bad))
    return frames


def gate_breath(proj, qa, out):
    pts = qa.get("protectedPoints") or []
    cbl = [l for l in proj["layers"] if l.get("chestBounce", {}).get("enabled")]
    if not cbl:
        out.append(("F", "Breath isolation", True, True, "no chestBounce layer (skipped)", []))
        return
    if not pts:
        out.append(("F", "Breath isolation", True, True, "no qa.protectedPoints configured (skipped; add both shoulders)", []))
        return
    H = proj["height"]
    worst, bad = 0.0, []
    for l in cbl:
        cb = l["chestBounce"]
        for x, y in pts:
            dxN, dyN = (x - cb["cx"]) / max(0.01, cb["rx"]), (y - cb["cy"]) / max(0.01, cb["ry"])
            r2 = dxN * dxN + dyN * dyN
            if r2 < 6.5:
                disp = (abs(cb["breathLift"]) + abs(cb["jiggleAmp"]) * 1.42) * math.exp(-0.5 * r2) * H
                worst = max(worst, disp)
                if disp >= qa["maxProtectedDispPx"]:
                    bad.append(f"{l['id']} moves protected point ({x:.3f}, {y:.3f}) by {disp:.2f}px")
    out.append(("F", "Breath isolation", not bad, True, f"max protected-point displacement {worst:.3f}px (limit {qa['maxProtectedDispPx']})", bad))


def gate_art(proj, out):
    notes = []
    cam = proj.get("camera", {})
    if cam.get("enabled"):
        notes.append("camera.enabled is on: whole-frame drift reads as seasick; keep the character grounded")
    hair_phases = {}
    for l in proj["layers"]:
        s, m = l["sway"], l["motion"]
        if m.get("floatEnabled") and l["role"] not in ("custom",):
            notes.append(f"{l['id']}: floatEnabled on a {l['role']} layer (whole-part drift)")
        if l["role"] in ("head", "blink") and abs(s.get("pendulumDeg", 0)) > 1.5:
            notes.append(f"{l['id']}: head tilt {s['pendulumDeg']} deg is large for an idle still (<= 1.5)")
        cb = l.get("chestBounce")
        if cb and cb.get("enabled"):
            if cb.get("breathSwell", 0) > 0:
                notes.append(f"{l['id']}: breathSwell > 0 inflates the chest like a balloon")
            if cb.get("rx", 0) > 0.04 or cb.get("ry", 0) > 0.038:
                notes.append(f"{l['id']}: chestBounce radius rx={cb.get('rx')} ry={cb.get('ry')} may reach the shoulders")
        if l["role"] in ("hair_back", "hair_front", "ribbon", "veil", "skirt") and s.get("enabled") and s.get("mode") != "rigid":
            hair_phases.setdefault((round(s.get("phaseOffset", 0), 3), s.get("periodMult")), []).append(l["id"])
    for (ph, pm), ids in hair_phases.items():
        if len(ids) >= 3:
            notes.append(f"{len(ids)} flowing layers share phaseOffset {ph} / periodMult {pm} ({', '.join(ids[:4])}...): "
                         "stagger them root-to-tip for follow-through")
    out.append(("G", "Art lint", True, False, f"{len(notes)} note(s)", notes))


# ----------------------------------------------------------------------------- sheets

def most_moving_zones(proj, aspect, limit=6):
    scores = []
    for l in proj["layers"]:
        if l["role"] in ("background", "blink"):
            continue
        rest, _ = deform_grid(l, 0.0, aspect)
        peak = 0.0
        for ph in (0.25, 0.75):
            _, d = deform_grid(l, ph, aspect)
            peak = max(peak, float(np.abs(d - rest).max()))
        if peak > 0.002:
            scores.append((peak, l))
    scores.sort(key=lambda t: -t[0])
    zones = []
    for i, (peak, l) in enumerate(scores[:limit]):
        x0, y0, x1, y1 = l["bbox"]
        pad = 0.03
        zones.append({"title": f"{l['id']} (moves {peak * proj['height']:.0f}px)",
                      "box": [max(0, x0 - pad), max(0, y0 - pad), min(1, x1 + pad), min(1, y1 + pad)],
                      "phase": 0.25 if i % 2 == 0 else 0.75})
    return zones


def zone_sheet(renderer: Renderer, zones, frames, out_path: Path):
    W, H = renderer.W, renderer.H
    tiles = []
    tw, th = 480, 360
    for z in zones:
        ph = z.get("phase", 0.25)
        fr = frames.get(ph)
        if fr is None:
            fr = frames[ph] = renderer.render(ph)
        x0, y0, x1, y1 = z["box"]
        X0, Y0, X1, Y1 = int(x0 * W), int(y0 * H), max(int(x0 * W) + 4, int(x1 * W)), max(int(y0 * H) + 4, int(y1 * H))
        crop = fr[Y0:Y1, X0:X1]
        scale = min(tw / crop.shape[1], th / crop.shape[0])
        for bg in ("checker", "white"):
            img = on_bg(crop, bg)
            img = cv2.resize(img, (max(1, int(crop.shape[1] * scale)), max(1, int(crop.shape[0] * scale))), interpolation=cv2.INTER_NEAREST)
            tile = np.full((th, tw, 3), 14, np.uint8)
            tile[:img.shape[0], :img.shape[1]] = img
            tiles.append(label_tile(tile, f"{z['title']} | phase {ph:.2f} | {bg}"))
    if not tiles:
        return
    cols = 4
    while len(tiles) % cols:
        tiles.append(np.full((th, tw, 3), 14, np.uint8))
    rows = [np.concatenate(tiles[i:i + cols], axis=1) for i in range(0, len(tiles), cols)]
    Image.fromarray(np.concatenate(rows, axis=0)).save(out_path)


def strip_sheet(renderer: Renderer, out_path: Path, n=8):
    frames = []
    tw = 360
    for k in range(n):
        ph = k / n
        fr = on_bg(renderer.render(ph, skip_background=False), "checker")
        th = int(tw * fr.shape[0] / fr.shape[1])
        frames.append(label_tile(cv2.resize(fr, (tw, th), interpolation=cv2.INTER_AREA), f"phase {ph:.3f}"))
    rows = [np.concatenate(frames[i:i + 4], axis=1) for i in range(0, n, 4)]
    Image.fromarray(np.concatenate(rows, axis=0)).save(out_path)


# ----------------------------------------------------------------------------- main

def main():
    parser = argparse.ArgumentParser(description="Motion QA for a Jeff Live 2d project.")
    add_common_args(parser)
    parser.add_argument("--round", default="2", help="Review round number for the QA output folder")
    parser.add_argument("--no-sheets", action="store_true", help="Skip rendering the visual sheets")
    args = parser.parse_args()
    paths = resolve(args)

    if not paths.project_json.exists():
        raise SystemExit(f"[ERROR] {paths.rel(paths.project_json)} not found")
    proj = json.loads(paths.project_json.read_text(encoding="utf-8"))
    qa = {**DEFAULT_QA, **proj.get("qa", {})}
    aspect = proj["width"] / proj["height"]
    out_dir = paths.qa_round(args.round)
    print(f"Auditing {proj['name']} ({len(proj['layers'])} layers) -> {paths.rel(out_dir)}")

    results = []
    gate_mesh(proj, qa, aspect, results)
    gate_loop(proj, aspect, results)
    gate_blink(proj, results)
    gate_ghost(proj, qa, paths.project_dir, results)
    renderer = Renderer(proj, paths.project_dir)
    renderer.out_dir = None if args.no_sheets else out_dir
    frames = gate_cracks(proj, qa, renderer, results)
    gate_breath(proj, qa, results)
    gate_art(proj, results)
    from qa_layer_integrity import run_integrity, write_report
    integ, per_layer, fixes = run_integrity(proj, paths.project_dir, proj.get("qa"), out_dir)
    write_report(integ, per_layer, out_dir, f"{paths.slug} — round {args.round}", fixes, paths.slug)
    results += integ
    results.sort(key=lambda r: (r[0][0] == "S", r[0]))

    if not args.no_sheets:
        zones = qa.get("zones") or most_moving_zones(proj, aspect)
        zone_sheet(renderer, zones, frames, out_dir / "motion_zones.png")
        strip_sheet(renderer, out_dir / "motion_strip.png")

    failed = [r for r in results if r[3] and not r[2]]
    md = [f"# Motion QA — {paths.slug} — round {args.round}", "",
          f"Result: **{'PASS' if not failed else 'FAIL'}** ({len(failed)} blocking gate(s) failed)", "",
          "| gate | check | result | details |", "|---|---|---|---|"]
    for gid, name, ok, blocking, summary, details in results:
        status = ("PASS" if ok else "FAIL") if blocking else "NOTE"
        md.append(f"| {gid} | {name} | {status} | {summary} |")
        print(f"GATE {gid} {name}: {status} — {summary}")
        for d in details[:12]:
            print(f"    - {d}")
    md.append("")
    for gid, name, ok, blocking, summary, details in results:
        if details:
            md += [f"## {gid} · {name}", ""] + [f"- {d}" for d in details] + [""]
    if not args.no_sheets:
        md += ["Visual sheets: `motion_zones.png` (peak phases, checkerboard + white), `motion_strip.png` (8 phases), "
               "`motion_cracks.png`, `integrity_overlay.png`. Regeneration commands: `fix_suggestions.md`.", ""]
    (out_dir / "motion_report.md").write_text("\n".join(md), encoding="utf-8")
    (out_dir / "motion_report.json").write_text(json.dumps([
        {"gate": g, "name": n, "pass": ok, "blocking": b, "summary": s, "details": d}
        for g, n, ok, b, s, d in results], indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[QA] Report: {paths.rel(out_dir / 'motion_report.md')}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
