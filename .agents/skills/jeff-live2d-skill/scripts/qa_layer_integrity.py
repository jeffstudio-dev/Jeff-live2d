#!/usr/bin/env python3
"""
Layer integrity QA for Jeff Live 2d: finds the defects that turn into cracks, white ghost
outlines and broken limb overlaps once the character moves. Runs on any project.

  python qa_layer_integrity.py --slug starlit-reaper --round 1

It is also run automatically by layer_ingest.py (Round 1) and qa_motion_auditor.py (Rounds 2-3).

Gates (blocking unless noted):
  S1 Black-core pixels     visible pixels whose RGB was zeroed while alpha was kept -> black dashes
                           and "cracks" even at rest (a post-processing bug, never real line art)
  S2 Orphan fragments      small islands detached from a layer's main body -> specks and dashes
  S3 Straight mask cuts    long perfectly straight hard alpha edges -> a rectangle/lasso was used
                           to cut the layer; shows as a straight seam when anything moves
  S4 Reveal-band coverage  for every moving layer, the band it uncovers when it moves (width from
                           its real peak displacement x 1.5) must be painted on the layers beneath:
                           * cut-edge rim: half-transparent leftovers of a cut along the moving part's
                             outline -> white ghost outline (bright) or dark crack line (dark)
                           * cut-out hole: the lower layers have a hole shaped like the moving part
                             -> background shows through as a crack
                           * duplicated outline: the moving part's own line art also exists on a lower
                             layer -> a static copy stays behind (ghost)
  S5 Edge bleed (note)     RGB under fully transparent edge pixels is black -> dark halos when the
                           GPU samples/mipmaps the texture (layer_ingest.py fixes this automatically)

Outputs integrity_report.md/json and integrity_overlay.png (red = black-core, orange = fragments,
magenta = straight cuts, yellow = cut-edge rims, cyan = cut-out holes, green = duplicated outlines).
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
    "maxBlackCorePx": 0,
    "maxOrphanPx": 40,            # total pixels in detached fragments, per layer
    "minStraightCutPx": 28,       # straight hard alpha edge at least this long is a mask cut
    "revealFactor": 1.5,          # reveal band width = peak displacement x factor (+2px)
    "maxRimPx": 25,               # per moving layer
    "maxHolePx": 25,              # per moving layer
    "maxDupOutlineRatio": 0.25,   # share of the moving part's interior line art duplicated beneath
    "integrityPhases": 12,
}


def load_layers(proj: dict, project_dir: Path):
    W, H = proj["width"], proj["height"]
    out = {}
    for l in proj["layers"]:
        p = project_dir / l["image"]
        if p.exists():
            with Image.open(p) as im:
                out[l["id"]] = np.asarray(im.convert("RGBA").resize((W, H)), dtype=np.uint8)
    return out


def is_moving(l: dict) -> bool:
    s = l["sway"]
    return l["role"] not in ("background", "blink") and l.get("blendMode", "normal") == "normal" and (
        (s.get("enabled") and s.get("mode") != "rigid" and s.get("amplitude", 0) > 0)
        or (s.get("enabled") and abs(s.get("pendulumDeg", 0)) > 0.05)
        or bool(s.get("parentPivot"))
        or l["motion"].get("floatEnabled") or l["motion"].get("breathEnabled")
        or bool(l.get("chestBounce", {}).get("enabled")))


def relative_displacement_map(l: dict, proj: dict, fp: np.ndarray, top_idx: np.ndarray, phases: int,
                              step: int = 4) -> np.ndarray:
    """Per-pixel peak displacement (px) of layer l RELATIVE to whatever lies directly beneath it.

    Parts that move together (same rig) never uncover each other, so only relative motion can reveal
    a cut edge, a hole or a duplicated outline. Where nothing lies beneath, the absolute motion is used.
    """
    from qa_motion_auditor import deform_points  # engine mirror
    W, H = proj["width"], proj["height"]
    aspect = W / H
    ys, xs = np.nonzero(fp)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    gx = np.arange(x0, x1 + step, step).clip(0, W - 1)
    gy = np.arange(y0, y1 + step, step).clip(0, H - 1)
    PX, PY = np.meshgrid(gx, gy)
    u, v = (PX + 0.5) / W, (PY + 0.5) / H
    below = top_idx[PY, PX]
    own = [deform_points(l, u, v, k / phases, aspect) for k in range(phases)]
    rel = np.zeros(PX.shape, np.float32)
    for lid in np.unique(below):
        sel = below == lid
        if lid < 0:
            for k in range(phases):
                d = own[k]
                rel[sel] = np.maximum(rel[sel], np.hypot((d[..., 0] - u) * W, (d[..., 1] - v) * H)[sel])
            continue
        other = proj["layers"][int(lid)]
        for k in range(phases):
            d = own[k]
            o = deform_points(other, u[sel], v[sel], k / phases, aspect)
            rel[sel] = np.maximum(rel[sel], np.hypot((d[..., 0][sel] - o[..., 0]) * W, (d[..., 1][sel] - o[..., 1]) * H))
    out = np.zeros((H, W), np.float32)
    dense = cv2.resize(rel, (int(gx[-1] - gx[0]) + 1, int(gy[-1] - gy[0]) + 1), interpolation=cv2.INTER_LINEAR)
    out[gy[0]:gy[-1] + 1, gx[0]:gx[-1] + 1] = dense
    return out


def straight_runs(mask: np.ndarray, min_len: int) -> np.ndarray:
    """Pixels belonging to horizontal runs of True at least min_len long."""
    out = np.zeros_like(mask)
    for y in np.nonzero(mask.any(axis=1))[0]:
        row = mask[y].astype(np.int8)
        d = np.diff(np.concatenate([[0], row, [0]]))
        starts, ends = np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]
        for s, e in zip(starts, ends):
            if e - s >= min_len:
                out[y, s:e] = True
    return out


def run_integrity(proj: dict, project_dir: Path, qa_in: dict | None = None, out_dir: Path | None = None):
    qa = {**DEFAULT_QA, **(qa_in or {})}
    W, H = proj["width"], proj["height"]
    layers = load_layers(proj, project_dir)
    master_path = project_dir / proj.get("masterImage", "layers/00_master.png")
    master = np.asarray(Image.open(master_path).convert("RGBA").resize((W, H)), dtype=np.uint8) if master_path.exists() else None
    master_max = master[..., :3].max(-1) if master is not None else np.full((H, W), 255)

    overlay = {k: np.zeros((H, W), bool) for k in ("black", "orphan", "straight", "rim", "hole", "dup")}
    results = []

    # ---- S1 black-core, S2 orphans, S3 straight cuts, S5 edge bleed (per layer, static)
    s1, s2, s3, s5 = [], [], [], []
    for l in proj["layers"]:
        a8 = layers.get(l["id"])
        if a8 is None or l["role"] == "background":
            continue
        a = a8[..., 3]
        rgbmax = a8[..., :3].max(-1)
        black = (a > 20) & (rgbmax < 6) & (master_max > 60)
        if l.get("blendMode", "normal") != "normal":
            black[:] = False  # additive glow layers are dark by design where they do not glow
        nb = int(black.sum())
        if nb > qa["maxBlackCorePx"]:
            ys, xs = np.nonzero(black)
            s1.append(f"{l['id']}: {nb}px black-core (x {xs.min()}..{xs.max()}, y {ys.min()}..{ys.max()})")
        overlay["black"] |= black

        if l.get("blendMode", "normal") == "normal":
            n, lab, st, _ = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8), 8)
            if n > 2:
                areas = st[1:, cv2.CC_STAT_AREA]
                main = areas.max()
                small = [i + 1 for i, ar in enumerate(areas) if 3 <= ar < max(30, 0.01 * main)]
                px = int(sum(st[i, cv2.CC_STAT_AREA] for i in small))
                if px > qa["maxOrphanPx"]:
                    s2.append(f"{l['id']}: {len(small)} detached fragment(s), {px}px")
                for i in small:
                    overlay["orphan"] |= lab == i

        hard = a.astype(np.int16)
        jump_v = np.zeros_like(a, bool)
        jump_h = np.zeros_like(a, bool)
        jump_v[:-1] = np.abs(hard[1:] - hard[:-1]) > 200   # horizontal edge (alpha jumps vertically)
        jump_h[:, :-1] = np.abs(hard[:, 1:] - hard[:, :-1]) > 200
        runs = straight_runs(jump_v, qa["minStraightCutPx"]) | straight_runs(jump_h.T, qa["minStraightCutPx"]).T
        runs[:3] = runs[-3:] = False
        runs[:, :3] = runs[:, -3:] = False
        if runs.any():
            ys, xs = np.nonzero(runs)
            s3.append(f"{l['id']}: straight hard cut(s) {int(runs.sum())}px around x {xs.min()}..{xs.max()}, y {ys.min()}..{ys.max()}")
            overlay["straight"] |= runs

        edge0 = (a == 0) & (cv2.dilate((a >= 128).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0)
        if edge0.sum() > 50 and float((rgbmax[edge0] < 6).mean()) > 0.5:
            s5.append(l["id"])

    results.append(("S1", "Black-core pixels", not s1, True,
                    f"{int(overlay['black'].sum())}px in {len(s1)} layer(s)" if s1 else "none", s1))
    results.append(("S2", "Orphan fragments", not s2, True, f"{len(s2)} layer(s)" if s2 else "none", s2))
    results.append(("S3", "Straight mask cuts", not s3, True, f"{len(s3)} layer(s)" if s3 else "none", s3))

    # ---- S4 reveal-band coverage for moving layers
    ids = [l["id"] for l in proj["layers"]]
    lower_union = np.zeros((H, W), np.float32)
    lower_edges = None
    s4, s6, per_layer = [], [], []
    fixes: dict[str, list] = {}

    def edges_of(rgba):
        g = cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2GRAY)
        e = cv2.Canny(g, 60, 140) > 0
        return e & (rgba[..., 3] > 200)

    composite_rgb = np.zeros((H, W, 3), np.float32)
    top_idx = np.full((H, W), -1, np.int32)   # index of the topmost (mostly opaque) layer so far
    for idx, l in enumerate(proj["layers"]):
        a8 = layers.get(l["id"])
        if a8 is None or l.get("blendMode", "normal") != "normal" or l["role"] in ("blink",):
            continue
        # every layer is checked: a static part can also uncover what is beneath when the part beneath moves
        if l["role"] != "background" and lower_union.max() > 0:
            fp = (a8[..., 3] > 200).astype(np.uint8)
            if fp.sum() > 50:
                dmap = relative_displacement_map(l, proj, fp > 0, top_idx, int(qa["integrityPhases"]))
                disp = float(dmap[fp > 0].max()) if (fp > 0).any() else 0.0
                band_w = int(math.ceil(disp * qa["revealFactor"])) + 2
                # band = pixels of the part that can be uncovered: distance to its outline <= local displacement x factor
                inside = cv2.distanceTransform(fp, cv2.DIST_L2, 5)
                band = (fp > 0) & (inside <= dmap * qa["revealFactor"] + 2.0) & (dmap > 0.25)
                lu = lower_union
                # a cut edge is a partial-alpha *boundary* (alpha falls off within a few px), not an evenly sheer material
                grad = cv2.morphologyEx(lu, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
                rim = band & (lu > 0.06) & (lu < 0.85) & (grad > 0.25)
                solid_lower = (lu >= 0.5).astype(np.uint8)
                kc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * band_w + 3, 2 * band_w + 3))
                closed = cv2.morphologyEx(solid_lower, cv2.MORPH_CLOSE, kc) > 0
                hole = band & closed & (lu <= 0.06)
                inner = cv2.erode(fp, np.ones((7, 7), np.uint8)) > 0
                own_e = edges_of(a8) & inner
                low_rgba = np.dstack([np.clip(composite_rgb, 0, 255).astype(np.uint8), (lu * 255).astype(np.uint8)])
                low_e = cv2.dilate(edges_of(low_rgba).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
                dup = own_e & low_e & (lu > 0.85) & (dmap > 0.5)
                own_e = own_e & (dmap > 0.5)
                ratio = float(dup.sum()) / max(1, int(own_e.sum()))
                nr, nh = int(rim.sum()), int(hole.sum())
                per_layer.append((l["id"], round(disp, 1), band_w, nr, nh, round(ratio, 3)))
                problems = []
                if nr > qa["maxRimPx"]:
                    bright = int((rim & (composite_rgb.mean(-1) > 190)).sum())
                    problems.append(f"{nr}px cut-edge rim beneath ({bright}px bright -> white ghost)")
                if nh > qa["maxHolePx"]:
                    problems.append(f"{nh}px cut-out hole beneath (crack)")
                if ratio > qa["maxDupOutlineRatio"] and own_e.sum() > 80:
                    problems.append(f"{ratio * 100:.0f}% of its line art duplicated beneath on parts that move differently (static copy)")
                # which lower layers own the defects (the topmost layer beneath at those pixels)
                culprit_px = top_idx[(rim | hole | cv2.dilate(dup.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)) & (top_idx >= 0)]
                culprits = []
                if culprit_px.size:
                    vals, counts = np.unique(culprit_px, return_counts=True)
                    culprits = [ids[int(v)] for v, c in sorted(zip(vals, counts), key=lambda t: -t[1]) if c >= 5]
                if problems:
                    s4.append(f"{l['id']} (moves {disp:.1f}px relative to what is beneath, band {band_w}px): " + "; ".join(problems)
                              + (f" — repaint under it on: {', '.join(culprits[:4])}" if culprits else ""))
                    for c in culprits[:4]:
                        fixes.setdefault(c, []).append({"over": l["id"], "bandPx": band_w, "rimPx": nr, "holePx": nh,
                                                        "dup": ratio > qa["maxDupOutlineRatio"]})
                # attachments (rigid accessories) should follow the part they sit on
                if l["sway"].get("mode") == "rigid" and l["sway"].get("amplitude", 0) == 0:
                    host_px = top_idx[(fp > 0) & (top_idx >= 0)]
                    if host_px.size > 0.6 * fp.sum():
                        hv, hc = np.unique(host_px, return_counts=True)
                        host = int(hv[np.argmax(hc)])
                        host_area = int((layers[ids[host]][..., 3] > 200).sum()) if layers.get(ids[host]) is not None else 0
                        med = float(np.median(dmap[fp > 0]))
                        if fp.sum() < 0.35 * max(1, host_area) and med > 1.0:
                            s6.append(f"{l['id']} sits on {ids[host]} but moves {med:.1f}px relative to it (median): "
                                      f"if it is attached, give it the host's rig (same pin/pendulum/phase or parentPivot)")
                overlay["rim"] |= rim
                overlay["hole"] |= hole
                overlay["dup"] |= dup
        # accumulate this layer into the "everything beneath" composite
        if l["role"] != "background":
            sa = a8[..., 3].astype(np.float32) / 255.0 * l.get("opacity", 1.0)
            composite_rgb = composite_rgb * (1 - sa[..., None]) + a8[..., :3].astype(np.float32) * sa[..., None]
            lower_union = sa + lower_union * (1 - sa)
            top_idx[sa > 0.5] = idx

    results.append(("S4", "Reveal-band coverage", not s4, True,
                    f"{len(s4)} moving layer(s) with uncovered/ghosting areas" if s4 else f"{len(per_layer)} moving layer(s) clean", s4))
    results.append(("S6", "Attachments follow host", True, False, f"{len(s6)} note(s)" if s6 else "ok", s6))
    results.append(("S5", "Edge bleed", True, False,
                    f"{len(s5)} layer(s) have black RGB under transparent edges (dark halos; re-run layer_ingest.py)" if s5 else "ok",
                    s5[:20]))

    if out_dir is not None:
        out_dir.mkdir(parents=True, exist_ok=True)
        save_overlay(proj, layers, overlay, out_dir / "integrity_overlay.png")
    # per-layer fix suggestions for S1-S3
    for line in s1 + s2 + s3:
        lid = line.split(":", 1)[0]
        fixes.setdefault(lid, []).append({"static": line.split(":", 1)[1].strip()})
    results.sort(key=lambda r: r[0])
    return results, per_layer, fixes


def fix_text(entries: list) -> str:
    parts = []
    over = [e for e in entries if "over" in e]
    if over:
        names = ", ".join(sorted({e["over"] for e in over}))
        band = max(e["bandPx"] for e in over)
        parts.append(f"Keep everything else. Repaint this part completely where it is covered by {names}, at least {band}px inside "
                     f"their outline, continuing this part's own forms, line art and shading as if nothing were in front. "
                     f"Remove every leftover outline, rim light, cast shadow and half-transparent edge of {names}; "
                     f"this part's only edges are its own natural outline.")
        if any(e.get("dup") for e in over):
            parts.append(f"Do not draw any copy of {names} on this layer.")
    for e in entries:
        if "static" in e:
            st = e["static"]
            if "black-core" in st:
                parts.append(f"Remove the stray black marks ({st}); those pixels must show this part's real colors.")
            elif "fragment" in st:
                parts.append(f"Remove the small detached specks ({st}).")
            elif "straight" in st:
                parts.append(f"Replace the straight cut edge ({st}) with the part's natural outline.")
    return " ".join(parts)


def save_overlay(proj, layers, overlay, path: Path):
    W, H = proj["width"], proj["height"]
    comp = np.full((H, W, 3), 255, np.float32)
    for l in proj["layers"]:
        a8 = layers.get(l["id"])
        if a8 is None or l["role"] in ("blink", "background") or l.get("blendMode", "normal") != "normal":
            continue
        sa = a8[..., 3:4].astype(np.float32) / 255.0
        comp = comp * (1 - sa) + a8[..., :3] * sa
    vis = (comp * 0.55 + 255 * 0.45).astype(np.uint8)
    colors = {"rim": (255, 190, 0), "hole": (0, 200, 255), "dup": (40, 200, 60), "straight": (230, 0, 230),
              "orphan": (255, 120, 0), "black": (230, 0, 40)}
    for key, col in colors.items():
        m = overlay[key]
        if key in ("black", "orphan", "straight"):
            m = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        vis[m] = col
    im = Image.fromarray(vis)
    d = ImageDraw.Draw(im)
    d.rectangle([(0, 0), (W, 22)], fill=(12, 16, 26))
    d.text((8, 5), "red=black-core  orange=fragments  magenta=straight cuts  yellow=cut-edge rim  cyan=cut-out hole  green=duplicated outline",
           fill=(110, 240, 255))
    im.save(path)


def write_report(results, per_layer, out_dir: Path, title: str, fixes: dict | None = None, slug: str = "<slug>"):
    failed = [r for r in results if r[3] and not r[2]]
    md = [f"# Layer integrity — {title}", "", f"Result: **{'PASS' if not failed else 'FAIL'}**", "",
          "| gate | check | result | summary |", "|---|---|---|---|"]
    for gid, name, ok, blocking, summary, _ in results:
        md.append(f"| {gid} | {name} | {('PASS' if ok else 'FAIL') if blocking else 'NOTE'} | {summary} |")
    md.append("")
    for gid, name, ok, blocking, summary, details in results:
        if details:
            md += [f"## {gid} · {name}", ""] + [f"- {d}" for d in details] + [""]
    if per_layer:
        md += ["## Moving layers: peak displacement and reveal band", "",
               "| layer | peak px | band px | rim px | hole px | dup outline |", "|---|---|---|---|---|---|"]
        md += [f"| {a} | {b} | {c} | {d} | {e} | {f * 100:.0f}% |" for a, b, c, d, e, f in per_layer]
        md.append("")
    md.append("Overlay: `integrity_overlay.png`. Ready-to-run regeneration commands: `fix_suggestions.md`.")
    if fixes:
        cmd = ["# Fix suggestions (Nano Banana 3 regeneration)", "",
               "Each command regenerates one layer with a correction derived from the integrity gates. "
               "Re-run layer_ingest.py afterwards; if a layer is not in layer_plan.json (older projects), use the text as the Flow prompt correction.", ""]
        for lid, entries in fixes.items():
            text = fix_text(entries).replace('"', "'")
            cmd += [f"## {lid}", "", "```bash",
                    f'python .agents/skills/jeff-live2d-skill/scripts/banana_generate.py --slug {slug} --only {lid} --fix "{text}"',
                    "```", ""]
        (out_dir / "fix_suggestions.md").write_text("\n".join(cmd), encoding="utf-8")
    (out_dir / "integrity_report.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    (out_dir / "integrity_report.json").write_text(json.dumps({
        "gates": [{"gate": g, "name": n, "pass": ok, "blocking": b, "summary": s, "details": d} for g, n, ok, b, s, d in results],
        "movingLayers": [{"id": a, "peakPx": b, "bandPx": c, "rimPx": d, "holePx": e, "dupOutlineRatio": f} for a, b, c, d, e, f in per_layer],
    }, indent=2, ensure_ascii=False), encoding="utf-8")
    return failed


def main():
    parser = argparse.ArgumentParser(description="Layer integrity QA (cracks, ghost outlines, uncovered reveal bands).")
    add_common_args(parser)
    parser.add_argument("--round", default="1")
    args = parser.parse_args()
    paths = resolve(args)
    proj = json.loads(paths.project_json.read_text(encoding="utf-8"))
    out_dir = paths.qa_round(args.round)
    results, per_layer, fixes = run_integrity(proj, paths.project_dir, proj.get("qa"), out_dir)
    failed = write_report(results, per_layer, out_dir, f"{paths.slug} — round {args.round}", fixes, paths.slug)
    for gid, name, ok, blocking, summary, details in results:
        print(f"GATE {gid} {name}: {('PASS' if ok else 'FAIL') if blocking else 'NOTE'} — {summary}")
        for d in details[:10]:
            print(f"    - {d}")
    print(f"[QA] Report: {paths.rel(out_dir / 'integrity_report.md')}  Overlay: {paths.rel(out_dir / 'integrity_overlay.png')}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
