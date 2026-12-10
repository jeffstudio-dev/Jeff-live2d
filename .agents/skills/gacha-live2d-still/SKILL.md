---
name: gacha-live2d-still
description: >-
  End-to-end AI-native workflow for turning a single static anime illustration (or text concept, with NO PSD required) into a Zero-SDK WebGL2 gacha-game-style animated Live2D still in Jeff Live 2d. Includes mandatory visual QA gates for blink isolation, inextensible hair physics, natural strand splitting, arm/weapon Z-order, veil seam patching, and grounded posture. Use whenever the user asks to create or refine a gacha Live2D still, 动态立绘, or animated splash art.
---

# Gacha Live2D Still Production Skill (`Jeff Live 2d` · Zero-SDK WebGL2)

This skill executes a battle-tested 6-stage pipeline for creating commercial-grade, seamlessly looping gacha-game Live2D stills (**二游动态立绘**) from a single static image or concept — **without PSDs, Live2D Cubism, or proprietary SDKs**.

## Workspace Paths & Helper Files

- **Studio App**: `live 2d项目/` (Vite + TypeScript + Zero-SDK WebGL2 `Jeff Live 2d`)
- **Projects Directory**: `live 2d项目/public/projects/<slug>/` (supports versioned snapshots like `<slug>-v1`, `<slug>-v2`)
- **Raw Assets Staging**: `live 2d项目/assets/raw_<slug>/`
- **RGBA Extraction & QA Script**: [layer_pipeline.py](./scripts/layer_pipeline.py)
- **Fine Hair/Veil/Arm Refinement Reference**: [v2_refine_reference.py](./scripts/v2_refine_reference.py)
- **Layer Prompts & Tuning Cheat Sheet**: [layer_prompts.md](./references/layer_prompts.md)
- **Mandatory Pitfalls & Visual QA Gates**: [pitfalls_and_qa_checklist.md](./references/pitfalls_and_qa_checklist.md) *(MUST read before finalizing any character!)*

---

## End-to-End Production Workflow

### Stage 1: Master Illustration & Chroma-Key Strategy (`00_master.png`)
1. Pick a clean ASCII `<slug>` (e.g., `astral-cantor`).
2. **User-supplied static image**: copy to `live 2d项目/assets/raw_<slug>/00_master.png` and inspect via `read_file`.
3. **Text concept**: invoke `image-generator` to create a 16:9 SSR splash illustration (crisp anime edges, unobstructed eyes, zero motion blur, avoid the chosen chroma-key color on the character).
4. **Choose chroma-key color**: default pure neon green (`#00FF00` → `chroma_green`); if the character wears green or has green hair, use pure magenta (`#FF00FF` → `chroma_magenta`).

### Stage 2: Parallel Base Decomposition (10 Core Layers)
Use the exact prompt templates in [layer_prompts.md](./references/layer_prompts.md) to invoke `image-generator` subagents in parallel referencing `00_master.png` with strict 1:1 alignment:
- `01_bg_scene` (`opaque`, character fully removed & inpainted)
- `02_veil_back` (`translucent_green` if sheer cape/veil/wings)
- `03_hair_back` (`chroma_green`, filled behind neck/shoulders)
- `04_body_base` (`chroma_green`, bodice inpainted behind ribbons/weapon)
- `05_skirt_lower` (`chroma_green`, layered skirt from waist down)
- `06_head_face` (`chroma_green`, clean face with eyes open)
- `07_blink_closed` (`blink_diff`, full-frame edit of `00_master` with ONLY eyes closed)
- `08_hair_front` (`chroma_green`, crown, hairpins, bangs & cheek side locks)
- `09_accessories` (`chroma_green`, chest bow, ribbons, scarves)
- `10_weapon_hands` (`chroma_green`, foreground weapon/prop + gripping hands)

### Stage 3: RGBA Extraction, Despill & Base Visual QA
1. Write `recipe.json` with calibrated `pin`, `zDepth`, `sway`, `motion`, `blink`, `chestBounce`, and `fx`.
2. Run [layer_pipeline.py](./scripts/layer_pipeline.py):
   ```powershell
   python ".agents\skills\gacha-live2d-still\scripts\layer_pipeline.py" `
     --raw-dir "live 2d项目\assets\raw_<slug>" `
     --out-dir "live 2d项目\public\projects\<slug>\layers" `
     --config "live 2d项目\assets\raw_<slug>\recipe.json"
   ```
3. Inspect `qa_sheet.png` and `qa_composite.png` via `read_file` (Composite MAE should be `< 12`).

### Stage 4: Fine Sub-Layer Refinement (Turning V1 into Commercial V2)
Before considering the character done, perform **high-magnification (2x–4x) grid inspection** and refine the four highest-impact areas (see [v2_refine_reference.py](./scripts/v2_refine_reference.py)):
1. **Surgical Dual-Eye Blink (`07_blink_closed`)**: NEVER use full-face diff. Auto-align to `06_head_face`, mask ONLY two tight eye ellipses below the eyebrows, strip any silver bangs on the eyelid, match adjacent skin tone, and verify via `qa_blink_verify.png` (outside the eyes must be 100% black diff).
2. **Multi-Lock Front Hair (5–7 Layers)**: Zoom 4x on the forehead and split `08_hair_front` along real dark lineart creases into: fixed `08a_crown_pin` (with downward root backing) + **3–4 individual forehead bang locks** (`08b1`–`08b4`, staggered phases & independent scalp Pins) + separate `08c_side_l` & `08d_side_r`.
3. **Natural Back Hair Split + Upward Backing (4 Layers)**: Zoom 3x on `03_hair_back`. Split ONLY behind the opaque torso (`left / center / right`) and along **real transparent black gaps & shadow valleys** — NEVER cut diagonally across a bright flowing strand! Extend the lower hair layer `+36–40px` upward underneath the upper foreground wing (starting `6–7px` inside the edge to erase the old outline) and run an **18px opposite-shift Motion Stress Test** to guarantee zero tearing.
4. **Occlusion & Seam Audit (`00_master` Side-by-Side)**:
   - Extend translucent veils/capes `+90px` behind the skirt/waist to prevent gaps during sway.
   - Check every **arm ↔ weapon ↔ ribbon** crossing against `00_master.png`: extract foreground arms/cuffs (`11_arms_over_staff`) above the weapon and below foreground chest ribbons; erase duplicate waist ruffles or stray lace on `04_body_base` (use skin-color filtering when trimming redundant hands so dark corsets and white wrist cuffs are never clipped!).

### Stage 5: Mandatory Pitfall Audit & Physics Rules
Before launching, verify **every single gate** in [pitfalls_and_qa_checklist.md](./references/pitfalls_and_qa_checklist.md):
- **Grounded Posture**: `camera.enabled = false`, `parallaxInteractive = false`, `floatEnabled = false` on body/head/weapon by default (zero whole-body wobble).
- **Rigid Head-Blink Lock**: `06_head_face` and `07_blink_closed` MUST use `mode: "rigid"`, `amplitude: 0`, identical `pin` & `motion`, and snappy `blinkDurationSec: 0.16`.
- **Inextensible Hair Flow**: Wide back hair & veils MUST use `sway.mode: "strand_flow"` (perpendicular wave + arc-length compensation + `strandSpread: 1.2–1.6`); vertically hanging bangs/side-locks/ribbons use `mode: "linear"`.
- **Anatomical Chest Breathing (No Balloon Swell)**: Use localized Gaussian `chestBounce` synced between `04_body_base` and chest bow (`09_bow_ribbons`) with **`breathSwell: 0.0` by default**, keeping only clean `breathLift` + subtle `jiggleAmp`.

### Stage 6: Live Browser Verification & Delivery
1. Freeze stable milestones when iterating (e.g., copy V1 to `<slug>-v1` before building `<slug>-v2`).
2. Run `npm run build` in `live 2d项目/` and verify `http://127.0.0.1:5173/?project=<slug>` in the `browser` subagent:
   - Zero console/page/network errors.
   - Check blink peak frame (`#phase-slider` at blink center) with Gizmo OFF.
   - Toggle **纯白背景 (`#btn-white-bg`)** to inspect alpha edges, veil-skirt seam, and stray lace.
   - Test **逐层验图 (Layer Peel)**, **权重涂抹 (W)**, **网格 (M)**, and **↺ 重置参数**.
3. Hand off the live URL, QA sheets, and `project.json` to the user.
