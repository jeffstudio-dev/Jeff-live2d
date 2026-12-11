#!/usr/bin/env python3
"""
Nano Banana 3 layer generator for Jeff Live 2d.

All cutting-out and inpainting is done by Nano Banana 3 (gemini-nano-banana-3) with native
transparent PNG output. This script only turns assets/<slug>/layer_plan.json into prompts and
either calls the Gemini API or writes a prompt sheet for manual use in Google Flow.

  # 1) Generate a master still from a text concept (optional; skip if you already have one)
  python banana_generate.py --slug my-char --master-prompt "16:9 gacha SSR splash art of ..."

  # 2) Generate every planned layer through the Gemini API (needs GEMINI_API_KEY)
  python banana_generate.py --slug my-char

  # 3) Or write a Google Flow prompt sheet (no API key needed)
  python banana_generate.py --slug my-char --flow

  # 4) Regenerate specific layers with a correction from a review round
  python banana_generate.py --slug my-char --only 08b_bang_left 03a_hair_back \
      --fix "extend the hidden hair 30px further under the shoulders"

Only the Python standard library is required (Pillow is used for an alpha check when present).
The API key is read from GEMINI_API_KEY (or GOOGLE_API_KEY) and is never printed or saved.
"""

from __future__ import annotations

import argparse
import base64
import json
import re
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from jl2d_paths import add_common_args, resolve  # noqa: E402

DEFAULT_MODEL = os.environ.get("JEFF_BANANA_MODEL", "gemini-nano-banana-3")
DEFAULT_ENDPOINT = os.environ.get(
    "JEFF_BANANA_ENDPOINT", "https://generativelanguage.googleapis.com/v1beta/interactions"
)
DEFAULT_API_REVISION = os.environ.get("JEFF_BANANA_API_REVISION", "2026-05-20")

# Words that make the model paint a backdrop even when negated (see Gemini transparency docs).
BANNED_WORDS = ("checkerboard", "white background", "solid background", "green screen", "chroma")


# ----------------------------------------------------------------------------- prompts

def _join(items) -> str:
    if not items:
        return ""
    if isinstance(items, str):
        return items
    return "; ".join(str(x) for x in items)


def build_prompt(plan: dict, layer: dict, fix: str | None = None, has_previous: bool = False) -> str:
    art = plan.get("art", {})
    kind = layer.get("kind", "part")
    style = art.get("styleLock", "").strip()
    lines: list[str] = []

    if kind == "background":
        lines += [
            "The first image is the master illustration. Recreate ONLY its background environment.",
            "Completely remove the character, her hair, clothing, props, effects and cast silhouette, and "
            "repaint everything that was behind her so the environment is complete and continuous.",
            "Keep identical framing, camera, perspective, scale, lighting and painting style: zero crop, zero zoom, zero shift.",
            "Fully opaque image.",
        ]
    elif kind == "blink":
        ref = layer.get("blink", {}).get("alignToLayer", "the head layer")
        lines += [
            f"The first image is the master illustration. The second image is the open-eye head layer ({ref}).",
            "Redraw the second image with exactly ONE change: both eyes gently closed with soft curved upper lashes, "
            "and eyelid skin that matches the surrounding skin tone and shading.",
            "Everything else (eyebrows, bangs, nose, mouth, face outline, head angle, line art, colors, position) "
            "stays pixel-identical to the second image. Same transparency outside the head.",
        ]
    elif kind == "glow":
        lines += [
            "The first image is the master illustration, used as the exact pixel reference.",
            f"Keep ONLY the glowing highlights of: {layer['part']}.",
            "Output them as an emissive light overlay in their exact original positions; all non-glowing pixels fully transparent.",
            "Identical framing: zero crop, zero zoom, zero shift.",
        ]
    else:
        lines += [
            "The first image is the master illustration, used as the exact pixel reference.",
            f"Keep ONLY this part of the character: {layer['part']}.",
            "Everything else must be fully transparent (alpha = 0).",
            "Identical full-canvas framing, scale and position as the master: zero crop, zero zoom, zero shift; "
            "same line art, colors, lighting and rendering style.",
        ]
        if layer.get("remove"):
            lines.append(f"Do not include any of: {_join(layer['remove'])}.")
        lines.append(
            "Draw it as a complete object, as if nothing were in front of it: its only edges are its own natural outline. "
            "Never cut it along the outline of parts that overlap it, and leave no half-transparent fringe, outline or rim light of other parts on it."
        )
        if layer.get("dropShadowsOf"):
            lines.append(f"Do not paint the shadows cast by: {_join(layer['dropShadowsOf'])} (those parts move; their shadows travel with them).")
        fill = layer.get("fillUnder")
        if fill:
            under = int(layer.get("underlapPx", 24))
            lines.append(
                f"Where other parts cover this part in the master, repaint the hidden area so the part is complete: {_join(fill)}. "
                f"Continue the hidden edges about {under}px further underneath the overlapping parts, matching the existing shading and line weight, "
                "and stay inside the part's natural silhouette."
            )
        if layer.get("translucent"):
            lines.append(
                "This material is sheer: keep its natural semi-transparency in the alpha channel instead of making it opaque, "
                "and keep its own color without picking up the colors behind it."
            )

    refs = layer.get("references") or []
    if refs:
        lines.append(
            "Additional images are already-finished neighbouring layers; keep edges consistent with them and do not duplicate their content: "
            + ", ".join(refs) + "."
        )
    if layer.get("promptExtra"):
        lines.append(str(layer["promptExtra"]).strip())
    if style:
        lines.append(f"Style lock: {style}")
    if fix:
        if has_previous:
            lines.append("The last image is the previous attempt for this layer. Keep what is correct in it and apply this correction:")
        else:
            lines.append("Apply this correction:")
        lines.append(fix.strip())

    prompt = "\n".join(lines)
    lowered = prompt.lower()
    for word in BANNED_WORDS:
        if word in lowered:
            print(f"  [WARN] prompt for {layer['id']} contains '{word}', which can make the model paint a backdrop.")
    return prompt


def master_prompt(plan: dict, concept: str, transparent: bool = True) -> str:
    style = plan.get("art", {}).get("styleLock", "")
    return "\n".join(x for x in [
        "TRUE TRANSPARENT background (PNG with alpha channel, no background at all). Isolated character only: "
        "no scenery, no ground, no floor shadow, nothing behind her." if transparent else "",
        concept.strip(),
        "Composition for a looping animated still: full character readable, generous margin around hair tips, ribbons "
        "and weapon so they can sway without leaving the frame; eyes open and unobstructed by hair; no motion blur; "
        "no baked-in particles, light rays or lens flares (they are added procedurally later); crisp clean line art.",
        f"Style lock: {style}" if style else "",
    ] if x)


# ----------------------------------------------------------------------------- API

def _image_block(path: Path) -> dict:
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    mime = "image/png" if path.suffix.lower() == ".png" else "image/jpeg"
    return {"type": "image", "mime_type": mime, "data": data}


def _find_images(node, found: list) -> None:
    """Collect base64 image payloads from any response shape (Interactions or generateContent)."""
    if isinstance(node, dict):
        if node.get("type") == "image" and isinstance(node.get("data"), str):
            found.append((node.get("mime_type") or node.get("mimeType") or "image/png", node["data"]))
        for key in ("inlineData", "inline_data"):
            blob = node.get(key)
            if isinstance(blob, dict) and isinstance(blob.get("data"), str):
                found.append((blob.get("mimeType") or blob.get("mime_type") or "image/png", blob["data"]))
        for value in node.values():
            _find_images(value, found)
    elif isinstance(node, list):
        for value in node:
            _find_images(value, found)


def _strip_payloads(node):
    if isinstance(node, dict):
        return {k: ("<base64 omitted>" if k == "data" and isinstance(v, str) and len(v) > 256 else _strip_payloads(v))
                for k, v in node.items()}
    if isinstance(node, list):
        return [_strip_payloads(v) for v in node]
    return node


def _dotenv_key(root: Path) -> str | None:
    """Read GEMINI_API_KEY / GOOGLE_API_KEY from <repo>/.env (git-ignored). The value is never printed."""
    env = root / ".env"
    if not env.is_file():
        return None
    values = {}
    for line in env.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip().removeprefix("export ").strip()
        values[k] = v.strip().strip('"').strip("'")
    return values.get("GEMINI_API_KEY") or values.get("GOOGLE_API_KEY") or None


def call_banana(args, images: list[Path], prompt: str, transparent: bool) -> tuple[bytes, dict]:
    key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or _dotenv_key(args.repo_root)
    if not key:
        raise SystemExit(
            "[ERROR] GEMINI_API_KEY is not set. Create a key in Google AI Studio and either set it in your shell "
            "or put GEMINI_API_KEY=... in the repository's .env file (git-ignored); or use --flow to work in Google Flow."
        )
    body = {
        "model": args.model,
        "input": [_image_block(p) for p in images] + [{"type": "text", "text": prompt}],
        "response_format": {
            "type": "image",
            "background": "transparent" if transparent else "opaque",
            "mime_type": "image/png",
            "aspect_ratio": args.aspect_ratio,
            "image_size": args.image_size,
        },
    }
    payload = json.dumps(body).encode("utf-8")
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
        "Api-Revision": args.api_revision,
    }
    last_err = None
    for attempt in range(1, args.retries + 1):
        req = urllib.request.Request(args.endpoint, data=payload, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=args.timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            found: list = []
            _find_images(data, found)
            if not found:
                raise RuntimeError("response contained no image (possibly blocked by safety filters): "
                                   + json.dumps(_strip_payloads(data))[:600])
            mime, b64 = found[-1]
            return base64.b64decode(b64), _strip_payloads(data)
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", "replace")[:600]
            last_err = f"HTTP {e.code}: {detail}"
            if e.code not in (429, 500, 502, 503, 504):
                break
        except (urllib.error.URLError, TimeoutError, RuntimeError) as e:
            last_err = str(e)
        wait = min(60, 4 * attempt * attempt)
        print(f"  [retry {attempt}/{args.retries}] {last_err[:160]} -> waiting {wait}s")
        time.sleep(wait)
    raise RuntimeError(last_err or "unknown error")


def has_alpha(path: Path) -> bool | None:
    try:
        from PIL import Image
    except ImportError:
        return None
    with Image.open(path) as im:
        if im.mode not in ("RGBA", "LA", "PA") and "transparency" not in im.info:
            return False
        alpha = im.convert("RGBA").getchannel("A")
        lo, _ = alpha.getextrema()
        return lo < 250


# ----------------------------------------------------------------------------- main

def layer_inputs(paths, plan: dict, layer: dict, previous: Path | None) -> list[Path]:
    images = [paths.master]
    if layer.get("kind") == "blink":
        ref = layer.get("blink", {}).get("alignToLayer")
        if ref:
            images.append(paths.raw / f"{ref}.png")
    for ref in layer.get("references") or []:
        images.append(paths.raw / f"{ref}.png")
    if previous is not None:
        images.append(previous)
    missing = [p for p in images if not p.exists()]
    if missing:
        raise SystemExit("[ERROR] missing reference image(s): " + ", ".join(paths.rel(p) for p in missing)
                         + "  (generate referenced layers first, in plan order)")
    if len(images) > 14:
        raise SystemExit(f"[ERROR] {layer['id']}: {len(images)} reference images; Nano Banana 3 accepts at most 14.")
    return images


FLOW_TRANSPARENT = "TRUE TRANSPARENT background (PNG with alpha channel, no background at all)."


def flow_line(prompt: str, transparent: bool) -> str:
    """Flow's prompt bar submits on Enter, so the prompt must be a single line."""
    text = " ".join(x.strip() for x in prompt.splitlines() if x.strip())
    text = text.replace("The first image is", "The first attached image is").replace("Additional images", "Other attached images")
    return f"{FLOW_TRANSPARENT} {text}" if transparent else text


def write_flow_sheet(paths, plan: dict, layers: list[dict], args) -> None:
    out = paths.work / "flow_prompts.md"
    lines = [
        f"# Google Flow prompt sheet: {plan.get('name', paths.slug)}",
        "",
        f"Model: Nano Banana 3. Aspect ratio: {args.aspect_ratio}. Resolution: {args.image_size}. Format: PNG.",
        "Paste each prompt as ONE line into Flow's bottom prompt bar (it already starts with the transparent-background",
        "wording that makes Flow return a real RGBA PNG), after attaching the reference images with `+`.",
        f"Save each result as `{paths.rel(paths.raw)}/<file name below>`.",
        "If the downloaded image has no transparency, do not cut it out by hand: regenerate it with transparency on.",
        "",
    ]
    for layer in layers:
        transparent = layer.get("kind") != "background"
        prev = paths.raw / f"{layer['id']}.png" if args.fix else None
        refs = [paths.rel(paths.master)]
        if layer.get("kind") == "blink" and layer.get("blink", {}).get("alignToLayer"):
            refs.append(paths.rel(paths.raw / f"{layer['blink']['alignToLayer']}.png"))
        refs += [paths.rel(paths.raw / f"{r}.png") for r in layer.get("references") or []]
        if prev is not None and prev.exists():
            refs.append(paths.rel(prev))
        lines += [
            f"## {layer['id']} — {layer.get('label', '')}",
            "",
            f"- Save as: `{layer['id']}.png`",
            f"- Background: {'transparent' if transparent else 'opaque'}",
            "- Reference images, in this order: " + ", ".join(f"`{r}`" for r in refs),
            "",
            "```text",
            flow_line(build_prompt(plan, layer, args.fix, has_previous=prev is not None and prev.exists()), transparent),
            "```",
            "",
        ]
    out.write_text("\n".join(lines), encoding="utf-8")
    print(f"[FLOW] Prompt sheet written to {paths.rel(out)} ({len(layers)} layers)")


FLOW_AGENT_LIMIT = 24


def _batch_part(layer: dict, codes: dict) -> str:
    """One compact part description for a Flow Agent batch request."""
    kind = layer.get("kind", "part")
    if kind == "blink":
        base = (layer.get("blink") or {}).get("alignToLayer")
        ref = f"as {codes[base]}" if base in codes else "as the open-eyed head layer"
        return f"the same head {ref} but with both eyes gently closed (curved closed lids and lashes), everything else identical"
    text = layer.get("part", "").strip().rstrip(".")
    extra = []
    if kind == "glow":
        text = "only " + text
    if layer.get("fillUnder"):
        extra.append("repaint complete: " + "; ".join(layer["fillUnder"]))
    if layer.get("translucent"):
        extra.append("keep its semi-transparency")
    if layer.get("remove"):
        extra.append("without " + ", ".join(layer["remove"]))
    return text + (" (" + "; ".join(extra) + ")" if extra else "")


def write_flow_batches(paths, plan: dict, layers: list[dict]) -> None:
    """Flow Agent batch sheet: ONE numbered request splits every part (max 24) at once."""
    parts = [l for l in layers if l.get("kind") != "background"]
    if len(parts) > FLOW_AGENT_LIMIT:
        sys.exit(f"[FLOW] {len(parts)} parts in layer_plan.json; Flow Agent splits at most {FLOW_AGENT_LIMIT} "
                 "in one request. Merge parts that share the same motion (e.g. glow layers on one rigid prop) "
                 f"until there are {FLOW_AGENT_LIMIT} or fewer.")
    codes = {l["id"]: f"P{i + 1:02d}" for i, l in enumerate(parts)}
    style = (plan.get("art") or {}).get("styleLock", "")
    rules = (
        "Rules for EVERY image: same canvas size, framing, scale and position as the attached image "
        "(zero crop, zero zoom, zero shift); TRUE TRANSPARENT background (PNG with alpha channel); keep ONLY the named "
        "part exactly as drawn (same line art, colors, cel shading) and erase everything else to full transparency; "
        "where other parts covered the named part, repaint the hidden area so the part is complete and continuous, "
        "extending about 30px under the covering parts; never cut it along the outline of other parts and leave no "
        "fringe, outline or rim light of other parts; no new shadows."
        + (f" Style: {style}." if style else "")
    )
    items = " ".join(f"{codes[l['id']]} {_batch_part(l, codes)}." for l in parts)
    prompt = (
        "I am splitting the attached character illustration into separate layers for a Live2D-style animation. "
        f"Using Nano Banana 3 image editing on the attached image, create {len(parts)} SEPARATE images, one per "
        "part listed below, and title each image with its part code. " + rules + " Parts: " + items
    )
    lines = [
        f"# Flow Agent 一次拆件指令：{plan.get('name', paths.slug)}",
        "",
        f"共 {len(parts)} 个部件，一条指令一次拆完（Flow Agent 单次上限 {FLOW_AGENT_LIMIT} 张，拆件表不得超过这个数）。",
        "用法：打开 Flow 输入栏的 `Flow Agent` 开关，用 `+` 附上未改动的原画（`master_ref.png`），把下面的指令作为一行粘贴提交。",
        "Nano Banana 3 配额不够时不要换低版本模型，等配额重置。下载后按编号对照表收进 raw/：",
        "`flow_collect.py --slug <slug> --to raw/<id>.png --require-alpha`。",
        "",
        "| 编号 | 图层 id | 说明 |",
        "|---|---|---|",
    ]
    lines += [f"| {codes[l['id']]} | `{l['id']}` | {l.get('label', '')} |" for l in parts]
    lines += ["", f"## 拆件指令（{len(parts)} 张）", "", "```text", " ".join(prompt.split()), "```"]
    out = paths.work / "flow_batch.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    (paths.work / "flow_batch.json").write_text(
        json.dumps({c: i for i, c in codes.items()}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"[FLOW] One-request split sheet written to {paths.rel(out)} ({len(parts)} parts)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate transparent Live2D layers with Nano Banana 3.")
    add_common_args(parser)
    parser.add_argument("--only", nargs="*", default=None, help="Layer ids to (re)generate")
    parser.add_argument("--force", action="store_true", help="Regenerate layers that already exist")
    parser.add_argument("--fix", default=None, help="Correction instruction for a review-round regeneration")
    parser.add_argument("--flow", action="store_true", help="Write a Google Flow prompt sheet instead of calling the API")
    parser.add_argument("--dry-run", action="store_true", help="Print prompts without calling the API")
    parser.add_argument("--master-prompt", default=None, help="Generate assets/<slug>/master.png from a text concept")
    parser.add_argument("--opaque-master", action="store_true",
                        help="With --master-prompt: paint a full scene instead of the default transparent character")
    parser.add_argument("--candidate", default=None,
                        help="With --master-prompt: write assets/<slug>/master_candidates/<NAME>.png instead of master.png")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--endpoint", default=DEFAULT_ENDPOINT)
    parser.add_argument("--api-revision", default=DEFAULT_API_REVISION)
    parser.add_argument("--image-size", default=None, help="1K / 2K / 4K / 8K (default from plan, else 2K)")
    parser.add_argument("--aspect-ratio", default=None, help="e.g. 16:9 (default from plan, else 16:9)")
    parser.add_argument("--timeout", type=int, default=300)
    parser.add_argument("--retries", type=int, default=4)
    args = parser.parse_args()

    paths = resolve(args)
    args.repo_root = paths.root
    paths.raw.mkdir(parents=True, exist_ok=True)
    plan = json.loads(paths.plan.read_text(encoding="utf-8")) if paths.plan.exists() else {"layers": []}
    banana_cfg = plan.get("banana", {})
    args.image_size = args.image_size or banana_cfg.get("imageSize", "2K")
    args.aspect_ratio = args.aspect_ratio or banana_cfg.get("aspectRatio", "16:9")
    if args.model == DEFAULT_MODEL and banana_cfg.get("model"):
        args.model = banana_cfg["model"]

    if args.master_prompt:
        prompt = master_prompt(plan, args.master_prompt, transparent=not args.opaque_master)
        if args.dry_run or args.flow:
            print(prompt)
            return
        target = paths.master
        if args.candidate:
            if not re.fullmatch(r"[A-Za-z0-9_-]+", args.candidate):
                raise SystemExit("[ERROR] --candidate must be letters, digits, '-' or '_'")
            target = paths.work / "master_candidates" / f"{args.candidate}.png"
        if target.exists() and not args.force:
            raise SystemExit(f"[ERROR] {paths.rel(target)} already exists; pass --force to replace it.")
        png, meta = call_banana(args, [], prompt, transparent=not args.opaque_master)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(png)
        target.with_suffix(".prompt.txt").write_text(prompt, encoding="utf-8")
        print(f"[OK] master written to {paths.rel(target)}")
        return

    if not paths.master.exists():
        raise SystemExit(f"[ERROR] missing {paths.rel(paths.master)}; copy your still there or use --master-prompt.")
    if not plan.get("layers"):
        raise SystemExit(f"[ERROR] {paths.rel(paths.plan)} has no layers; write the part plan first.")

    layers = plan["layers"]
    if args.only:
        wanted = set(args.only)
        unknown = wanted - {l["id"] for l in layers}
        if unknown:
            raise SystemExit("[ERROR] unknown layer id(s): " + ", ".join(sorted(unknown)))
        layers = [l for l in layers if l["id"] in wanted]

    if args.flow:
        write_flow_sheet(paths, plan, layers, args)
        if not args.fix:
            write_flow_batches(paths, plan, layers)
        return

    done, skipped, failed = 0, 0, []
    for layer in layers:
        out = paths.raw / f"{layer['id']}.png"
        regenerate = args.force or args.fix or not out.exists()
        if not regenerate:
            skipped += 1
            continue
        previous = out if (args.fix and out.exists()) else None
        prompt = build_prompt(plan, layer, args.fix, has_previous=previous is not None)
        if args.dry_run:
            print(f"\n=== {layer['id']} ===\n{prompt}")
            continue
        images = layer_inputs(paths, plan, layer, previous)
        transparent = layer.get("kind") != "background"
        print(f"[GEN] {layer['id']} ({len(images)} reference image(s), {'transparent' if transparent else 'opaque'}) ...")
        try:
            png, meta = call_banana(args, images, prompt, transparent)
        except Exception as e:  # keep going so one blocked layer does not stop the batch
            print(f"  [FAIL] {layer['id']}: {str(e)[:300]}")
            failed.append(layer["id"])
            continue
        if previous is not None:
            history = paths.raw / "history"
            history.mkdir(exist_ok=True)
            stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
            previous.replace(history / f"{layer['id']}__{stamp}.png")
        out.write_bytes(png)
        log_path = paths.raw / f"{layer['id']}.json"
        log = json.loads(log_path.read_text(encoding="utf-8")) if log_path.exists() else {"attempts": []}
        log["attempts"].append({
            "time": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "model": args.model,
            "image_size": args.image_size,
            "fix": args.fix,
            "prompt": prompt,
            "response_meta": meta,
        })
        log_path.write_text(json.dumps(log, indent=2, ensure_ascii=False), encoding="utf-8")
        alpha = has_alpha(out)
        if transparent and alpha is False:
            print(f"  [WARN] {layer['id']}: result has no transparency; regenerate it (do not chroma-key it).")
        done += 1
        print(f"  [OK] {paths.rel(out)}")

    print(f"[DONE] generated={done} skipped(existing)={skipped} failed={len(failed)}"
          + (f" -> retry with --only {' '.join(failed)}" if failed else ""))


if __name__ == "__main__":
    main()
