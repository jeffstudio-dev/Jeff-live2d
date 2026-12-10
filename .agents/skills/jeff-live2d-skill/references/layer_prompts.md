# Gacha Live2D Still — Layer Isolation Prompts & Recipe Reference

## Core Rules for `image-generator` Layer Extraction
Always include these invariants in every layer prompt:
1. Pass the exact absolute path of `00_master.png` (or its source jpg) as the reference image.
2. Specify **exact 1:1 pixel alignment, identical 16:9 framing, zero cropping, zero zoom, zero shift**.
3. For chroma-key foreground layers, demand:
   > "Replace EVERYTHING ELSE with a completely flat, uniform, unshaded pure neon green chroma-key background `#00FF00` (RGB 0, 255, 0) with NO shadows, NO gradients, NO sparkles on the green background."
   *(If the character has green hair/clothes, substitute pure magenta `#FF00FF` RGB 255, 0, 255 and set `extractMode: "chroma_magenta"` in `recipe.json`.)*
4. For occluded layers (`01_bg_scene`, `03_hair_back`, `04_body_base`, `05_skirt_lower`), explicitly instruct the generator to **inpaint/fill the hidden region underneath** so breathing or swaying never reveals empty holes.

---

## Standard 10-Layer Prompt Templates

### 01 · Clean Background (`extractMode: "opaque"`)
> Edit `<MASTER_PATH>` to create `01_bg_scene`: Completely remove the character, hair, cape/veil, and weapon/props. Cleanly reconstruct and inpaint the full background environment behind the character in exact 1:1 framing, camera perspective, scale, and lighting. Zero crop, zero shift.

### 02 · Translucent Veil / Cape / Wings (`extractMode: "translucent_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY `<VEIL_DESCRIPTION>` in its EXACT original pixel position, scale, and framing (smoothly extending its occluded attachment edge slightly behind the back so animation shows no gaps). Replace EVERYTHING ELSE with a flat uniform `#00FF00` chroma-key background.

### 03 · Flowing Back Hair (`extractMode: "chroma_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY the character's flowing back hair behind her shoulders/back in exact 1:1 alignment, cleanly filling the area behind her neck and shoulders with matching hair so no hollow gap appears during movement. Remove face, front bangs, body, clothing, props, and background. Replace EVERYTHING ELSE with flat `#00FF00`.

### 04 · Body & Upper Outfit Core (`extractMode: "chroma_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY the character's neck, shoulders, torso, bodice, sleeves, arms, and upper thighs in exact 1:1 alignment. Remove background, head/face/hair, back veil, lower skirt, foreground ribbons, and foreground weapon. Cleanly inpaint the bodice where ribbons or weapon previously overlapped it. Replace EVERYTHING ELSE with flat `#00FF00`.

### 05 · Layered Lower Skirt / Coat Tails (`extractMode: "chroma_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY the character's layered lower skirt from the waist belt down to the bottom edge in exact 1:1 alignment. Remove any weapon/hands crossing over the skirt (cleanly inpaint the fabric underneath) and remove torso, legs below hem, veil, hair, and background. Replace EVERYTHING ELSE with flat `#00FF00`.

### 06 · Head & Face (Eyes Open) (`extractMode: "chroma_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY the character's head, face with open eyes, mouth, ears, earrings, neck collar, and smooth top hair/scalp contour in exact 1:1 alignment. Remove background, body, long back hair, veil, and weapon. Replace EVERYTHING ELSE with flat `#00FF00`.

### 07 · Closed-Eyes Blink Frame (`extractMode: "blink_diff"`)
> Edit `<MASTER_PATH>` with ONLY ONE change: gently and serenely CLOSE both of the character's eyes with delicate curved eyelashes. CRITICAL: Keep EVERYTHING ELSE in the entire image (bangs, brows, mouth, head angle, lighting, outfit, background) 100% pixel-identical with zero shift or zoom.

### 08 · Front Bangs, Side Locks & Hairpins (`extractMode: "chroma_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY the front bangs, cheek-framing side hair locks, and hairpins/crown accessories in exact 1:1 alignment. Remove face, skin, eyes, body, back hair, veil, weapon, and background. Replace EVERYTHING ELSE with flat `#00FF00`.

### 09 · Foreground Ribbons / Bows / Scarves (`extractMode: "chroma_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY `<RIBBON_OR_BOW_DESCRIPTION>` in exact 1:1 alignment. Remove body, outfit beneath it, arms, hair, weapon, and background. Replace EVERYTHING ELSE with flat `#00FF00`.

### 10 · Foreground Weapon / Prop & Gripping Hands (`extractMode: "chroma_green"`)
> Edit `<MASTER_PATH>` to isolate ONLY `<WEAPON_DESCRIPTION>` and the character's hands gripping it (cleanly cut at the wrists) in exact 1:1 alignment. Remove background, dress, torso, arms above wrists, hair, and loose sparkles. Replace EVERYTHING ELSE with flat `#00FF00`.

---

## `recipe.json` Tuning Cheat Sheet

- **Seamless Looping Rule**: Every `periodMult` (`sway.periodMult`, `motion.breathPeriodMult`, `motion.floatPeriodMult`, `camera.periodMult`, `fx.glint.periodMult`) MUST be a positive integer (`1`, `2`, `3`, `4`) so `phase = 0.0` and `phase = 1.0` match seamlessly.
- **Grounded Still Rule (NO Whole-Body Wobble!)**:
  - Keep `camera.enabled: false` (`panX: 0, panY: 0, zoom: 0`) and `floatEnabled: false` on all body/head/weapon layers by default so the character stays rock-solid and grounded.
  - Only apply **micro-breathing** (`breathScale: 0.0025`, `breathLiftY: 0.0008`) to `04_body_base` (and matching chest ribbons), leaving `06_head_face`, `07_blink_closed`, and `10_staff_hands` completely steady while soft wind motion drives `02_veil_back`, `03_hair_back`, `05_skirt_lower`, `08_hair_front` tips, and `09_bow_ribbons`.
- **Surgical Eye-Only Blink Rule (NEVER use broad full-face diff!)**:
  - Set `alignToLayer: "06_head_face"` and tight `eyeEllipses: [[cxL, cyL, rxL, ryL], [cxR, cyR, rxR, ryR]]` strictly covering each eye + upper eyelash (staying BELOW the eyebrows!). The pipeline auto-aligns to `06_head_face`, matches skin tone, and strips any baked-in bangs.
  - Set BOTH `06_head_face` and `07_blink_closed` to `sway.mode: "rigid"`, `amplitude: 0`, identical `pin` (neck pivot), identical `pendulumDeg` (~1.0°), identical `motion`, and snappy `blinkDurationSec: 0.16`. This guarantees 0px face warping or shift during blinking.
- **Inextensible Hair Strand Physics (`strand_flow`)**:
  - NEVER use horizontal `linear` sway on wide back hair (`03_hair_back`) — it stretches horizontal hair locks like rubber. Use `sway.mode: "strand_flow"` with `strandSpread: 1.2–1.6` and `fixedRadius: 0.08` so hair bends strictly **perpendicular** to each strand with arc-length preservation and staggered lock phases.
  - On `08_hair_front`, set `sway.mode: "strand_flow"` + `parentPivot` matching `06_head_face`'s neck pivot, and place `pin` + `fixedRadius` across the scalp crown & hairpins so the crown/hairpins stay rigidly locked to the head while only the hanging cheek side-locks & bang tips sway gracefully.
  - Keep `sway.mode: "linear"` for vertically hanging ribbons (`09_bow_ribbons`) and skirts (`05_skirt_lower`).
- **Depth (`zDepth`) Ladder**:
  - Background: `-0.35`
  - Back Veil: `-0.10`
  - Back Hair: `-0.02`
  - Body Core: `+0.08`
  - Lower Skirt: `+0.12`
  - Head & Blink: `+0.16`
  - Front Hair: `+0.18`
  - Ribbons/Bow: `+0.24`
  - Weapon/Hands: `+0.30`
