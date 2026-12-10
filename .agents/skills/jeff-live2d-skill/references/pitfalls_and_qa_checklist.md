# Gacha Live2D Still — High-Frequency Pitfalls & Mandatory QA Checklist

This checklist documents every real-world failure mode discovered during live production in `Jeff Live 2d`. **Treat every item below as a blocking QA gate** before delivering any character to the user.

---

## Pitfall 1: Green-Spill on Translucent Veils & Magenta Fringe on Silver Hair
- **Symptom**: Standard chroma-key extraction turns sheer silk veils/capes mint-green, while aggressive green clamping turns silver/white hair strand tips pinkish-magenta.
- **Root Cause**: Sheer pixels blend foreground pigment with `#00FF00` background; dividing R/B by tiny alpha while crushing G below `min(R, B)` creates magenta edges.
- **Mandatory Fix**:
  - Use `extractMode: "translucent_green"` for sheer veils/wings (estimates opacity from green bleed and neutralizes green into target silver-blue/gold).
  - Keep neutral-preserving despill (`G >= 0.96 * avg(R, B)` on neutral edge highlights) for opaque hair/cloth.
- **QA Gate**: Inspect `qa_composite.png` AND inspect the character over **纯白背景 (`#btn-white-bg`)** to confirm zero green cast and zero magenta hair fringe.

---

## Pitfall 2: Entire Face Shifts / Flickers During Eye Blinks (CRITICAL!)
- **Symptom**: When the character blinks, eyebrows shift, bangs flicker, cheeks change brightness, or the face looks like it is morphing.
- **Root Cause**:
  1. Using a broad diff mask between `00_master` and `07_blink_closed` captures subtle diffusion noise on eyebrows, bangs, nose, and cheeks.
  2. Giving `06_head_face` and `07_blink_closed` non-rigid mesh weights or different `bbox` interpolation causes sub-pixel drift during motion.
- **Mandatory Fix**:
  - Use `extractMode: "blink_diff"` with `alignToLayer: "06_head_face"` and **tight dual `eyeEllipses`** positioned strictly BELOW the eyebrows and tightly enclosing each open upper eyelash + closed lash.
  - Strip cool silver bangs leaked onto the closed eyelid and color-match eyelid skin to `06_head_face`'s surrounding skin ring.
  - Set BOTH `06_head_face` and `07_blink_closed` to `sway.mode: "rigid"`, `amplitude: 0`, identical `pin`, identical `motion`, and snappy `blinkDurationSec: 0.16`.
- **QA Gate**:
  - Generate `qa_blink_verify.png` (`open | closed | 4x diff`): everything outside the two eye ovals MUST be **100% pitch black** in the diff panel, and zero open upper eyelash may peek above the closed eyelid.
  - In browser, scrub `#phase-slider` to the exact blink peak (e.g. `175` for 2 blinks/loop) with Gizmo OFF and visually verify.

---

## Pitfall 3: Whole Character Wobbles / "Seasick" Floating Feel
- **Symptom**: The character looks unsteady or floats around like standing on a boat instead of feeling grounded like a high-budget gacha splash illustration.
- **Root Cause**: Enabling `camera` Pan/Zoom + `parallaxInteractive` + `floatEnabled` + head `pendulumDeg` simultaneously stacks 4 global movements on the whole silhouette.
- **Mandatory Fix**:
  - Default `camera.enabled: false` (`panX: 0, panY: 0, zoom: 0`), `parallaxInteractive: false`.
  - Default `floatEnabled: false` on all body, head, skirt, veil, and weapon layers.
  - Keep head, torso silhouette, and weapon-gripping hands rock-steady; concentrate motion in **eyes, chest micro-breathing, hair strands, ribbons, veil, and skirt hem**.
- **QA Gate**: Watch 2 full loops in browser without touching the mouse; the character's shoulders, head silhouette, and weapon must stay firmly anchored.

---

## Pitfall 4: Hair Looks Like Stretching Rubber / Cardboard
- **Symptom**: Long back hair stretches lengthwise like elastic gum when swaying, or moves as one stiff slab.
- **Root Cause**: Applying horizontal `linear` sway to hair locks that extend horizontally stretches/compresses them along their strand axis.
- **Mandatory Fix**:
  - Use `sway.mode: "strand_flow"` for wide back hair and flowing veils (bends strictly **perpendicular** to each strand vector `T = (-R_y, R_x)` with inextensible arc-length pull-back and `strandSpread` phase staggering).
  - Reserve `sway.mode: "linear"` for vertically hanging elements (ribbons, forehead bangs, cheek side locks, skirts) where horizontal displacement IS perpendicular to the hang direction.
- **QA Gate**: Toggle `网格 (M)` and observe back hair vertices: strands must ripple smoothly perpendicular to their length with zero accordion stretching.

---

## Pitfall 5: Back Hair Splits / Tears Mid-Strand (`03b` vs `03c`)
- **Symptom**: After splitting back hair into sub-layers, a visible crack/gap opens in the middle of a hair lock during animation, or a cut strand detaches mid-air.
- **Root Cause**: Slicing across bright continuous hair strands with a naive straight line, OR splitting two touching hair layers with zero overlap backing underneath and large opposite phase offsets.
- **Mandatory Fix**:
  1. Generate a **3x zoom coordinate grid** of `03_hair_back.png` BEFORE writing any split coordinates.
  2. Split ONLY behind the opaque torso (`left / center / right`) and along **real transparent black gaps + bright-vs-shadow hair valleys** — NEVER cut through the middle of a bright flowing lock.
  3. **Upward-inpaint backing**: Extend the lower hair layer `+36–40px` underneath the upper overlapping wing (starting `6–7px` inside the boundary to erase the old edge outline, softly blurred), staying strictly inside the outer hair silhouette.
  4. Use harmonious wind phase lag (e.g. `0.16` vs `0.36`) instead of violent 180° opposite ripping.
- **QA Gate**: Run an automated **18px Motion Stress Test** (shift upper wing `+10px` up and lower curls `-8px` down) and inspect the resulting PNG via `read_file` — MUST show zero holes, zero seam lines, and zero floating specks.

---

## Pitfall 6: Forehead Bangs Look Stiff or Freeze Hairpins
- **Symptom**: Either the forehead bangs don't move at all (trapped inside `fixedRadius`), or moving them makes the golden hairpin/crown wobble, or all bangs move as one rigid triangle.
- **Mandatory Fix**:
  - Generate a **4x zoom grid** of the forehead bangs.
  - Separate `08a_hair_crown_pin` (scalp + hairpins, strictly rigid, with subtle downward root overlap) from **3–4 individual forehead bang locks** (`08b1`–`08b4`) traced along actual dark lineart creases, plus separate `08c_hair_side_l` and `08d_hair_side_r`.
  - Give each bang lock its own scalp-root Pin and staggered `phaseOffset` (`0.04 / 0.28 / 0.56 / 0.82`).
- **QA Gate**: Inspect 2x zoomed `qa_v2_bangs_fix.png` to confirm every bang strand is crisp and hairpins stay 100% inside `08a`.

---

## Pitfall 7: Veil-to-Skirt Gap Opens During Sway
- **Symptom**: A background sliver peeks through between the billowing back veil/cape and the skirt edge when either layer sways.
- **Root Cause**: AI isolation cuts the veil right along the visible skirt silhouette with zero tucked-in margin.
- **Mandatory Fix**: Programmatically extend the veil's occluded inner edge `+90–100px` behind the waist/skirt using mirrored interior fabric samples with smooth alpha taper.
- **QA Gate**: Toggle **纯白背景 (`#btn-white-bg`)** in the live studio and watch a full loop — zero white gap may appear along the veil-skirt junction.

---

## Pitfall 8: Arm / Weapon / Ribbon Z-Order Errors & Stray Lace Artifacts
- **Symptom**: A weapon shaft slices across the front of a forearm that should be in front of it; or stray duplicate skirt ruffles / hanging white lace ribbons appear at the waist.
- **Root Cause**:
  1. Putting `10_staff_hands` unconditionally on top ignores forearms that pass in front of the weapon shaft in `00_master.png`.
  2. AI-isolated `04_body_base` often retains waist skirt ruffles or partial lace that duplicate `05_skirt_lower`.
- **Mandatory Fix**:
  - Generate a side-by-side 2x crop comparing `00_master.png` vs current composite around both arms, waist, and weapon crossings.
  - Extract foreground forearms & wrist cuffs into `11_arms_over_staff` placed **ABOVE `10_staff_hands`** and **BELOW foreground chest ribbons (`09_bow_ribbons`)**.
  - Erase duplicate skirt ruffles and stray waist lace on `04_body_base`. When erasing redundant hands on `04_body_base`, filter by **warm skin color** so dark corsets and white wrist ruffles are NEVER clipped!
- **QA Gate**: Compare `00_master` vs `NEW V2 COMPOSITE` side by side in `qa_v2_arm_fix.png` — arm/weapon/ribbon crossings and waist contour must match 1:1.

---

## Pitfall 9: Unnatural Balloon-Like Chest Swell
- **Symptom**: Radial chest expansion (`breathSwell > 0`) inflates the bust outward like a balloon, looking artificial.
- **Mandatory Fix**:
  - Use localized 2D Gaussian `chestBounce` centered strictly on the bust (`rx/ry` isolated from shoulders, arms, and corset waist), synced to any chest bow/ornament layer.
  - Set **`breathSwell: 0.0` by default**, keeping only clean vertical breath rise (`breathLift ~ 0.0075`) and soft phase-lagged elastic vertical bounce (`jiggleAmp ~ 0.0055`).
- **QA Gate**: Confirm `胸腔膨胀度` displays `0%` by default and shoulders/arms show 0px movement during breathing.

---

## Pitfall 10: Mesh Folding / Jagged Shattering on Curved Hair & Ribbons (Piecewise Polyline Discontinuity)
- **Symptom**: Curved twin-tails or U-turn ribbons tear into jagged staircase teeth or fold back over themselves during peak sway.
- **Root Cause**: Projecting mesh vertices onto the nearest segment of a curved polyline (`projectOntoSplineAspect`) creates a **Voronoi jump discontinuity** inside U-turns: adjacent vertices 5px apart snap to opposite segments with opposite normals and fold triangles inside-out (`signedArea < 0`).
- **Mandatory Fix**:
  - NEVER use nearest-segment polyline projection on U-turns or loops.
  - Use a **$C^\infty$ globally smooth cantilever wave field** (`smooth_flow`) based solely on smooth distance from a single root anchor `(x0, y0)` with gentle bounded spatial gradient ($A \cdot 2\pi \cdot f < 0.30$).
- **QA Gate (Mathematical + Visual)**:
  - Run `qa_motion_auditor.py` across 12 full animation phases and assert **0 flipped triangles (`minSignedArea > 0`)** and **max edge stretch ratio `< 1.35×`** across EVERY layer!

---

## Pitfall 11: Shoulder / Hip Seam Cracks & Hairclip Ghosting During Limb/Jacket Motion
- **Symptom**: Dark or semi-transparent crack lines appear across bare shoulders or upper thighs during animation; or crystal hairclips show double ghosted outlines when twin-tails sway.
- **Root Cause**:
  1. Cutting between static torso and moving jacket/leg directly across **bare skin** instead of along opaque clothing borders; or adding `floatAmpY` translation to a hip-pivoted leg (pulling it out of the hip socket!).
  2. Leaving a 2–5px halo of a foreground accessory (star hairclip) on the underlying hair/ribbon layer, which then separates into a ghost copy during sway.
- **Mandatory Fix**:
  - **Never cut across bare skin**: keep bare shoulders & collarbones unbroken on `torso`; cut jacket flaps strictly along fabric boundaries (excluding skin); cut swinging legs strictly along the **opaque dark swimsuit leg-hole trim** and extend warm thigh skin `+28px` behind the swimsuit with **pure hip rotation (`floatEnabled: false`)**.
  - **Zero accessory ghosting**: dilate foreground hairclip exclusion masks by `+4px` on all underlying hair/ribbon layers and fill behind clips strictly with clean interior hair color (zero blue clip pixels).
- **QA Gate (Live Animated 2.5× Crop Inspection)**:
  - Render actual deformed frames at **peak motion phases (`0.25` and `0.75`)** over **checkerboard AND pure white BG**; inspect **2.5× magnified crops** of (1) Left Twin-tail + Clip, (2) Right Twin-tail + Clip + Upper Ribbon, (3) Both Shoulders, (4) Left Jacket + Ribbon, (5) Both Hips + Bent Leg, (6) Face + Blink, PLUS a **Clip-Hidden Ghosting Audit** (`01f`/`02g` hidden -> zero blue clip residue!).

---

## Pitfall 12: Overlapping-Limb Z-Order Inversion & Underlap "Skin Shard" Protrusion
- **Symptom**: When a foreground bent leg swings over a background standing leg, a jagged skin shard protrudes past the knee outline or a double outline slices across the knee.
- **Root Cause**:
  1. Merging a **background limb** (standing calf) with a **foreground occluder** (swimsuit torso) onto one layer forces a **middle swinging limb** (bent leg) to sit *behind* the background calf!
  2. Calling `extend_strictly_under` blindly across ALL adjacent occluders causes the swinging knee to grow an artificial `+30px` skin ear into the background calf's pixels.
- **Mandatory Fix**:
  - **Strict 3-Layer Sandwich Z-Order**: Separate `Back Limb (z=-0.04)` < `Middle Swinging Limb (z=-0.01)` < `Foreground Clothing/Torso (z=0.00)`.
  - Extend the **Back Limb** cleanly behind the swinging knee, keep the **Swinging Knee's outer silhouette 100% razor-crisp (ZERO downward/sideways underlap)**, and extend the swinging limb **ONLY upward into its hidden hip socket** behind opaque clothing!
- **QA Gate**: Inspect a 2.5× close-up crop of the overlapping knees at both opposite swing extremes (`phase = 0.25` and `0.75`) over dark checkerboard — zero protruding skin shards, zero double outlines.

---

## Pitfall 13: Static Duplicate "White Ghosting" Behind Moving Sleeves, Chest & Ribbons
- **Symptom**: White double-edges or horizontal ghost bands appear next to a rotating sleeve, under a breathing bust, or beside a swaying ribbon.
- **Root Cause**:
  1. A catch-all background/lining layer (e.g. `jacket_back_inner`) forgot to exclude foreground moving parts (chest, sleeves, ribbons), leaving a **static full duplicate copy** behind them that peeks out as white ghosting whenever the foreground part moves!
  2. Extending a static jacket/collar layer into a moving sleeve's silhouette leaves frozen white sleeve outlines right behind the rotating sleeve.
- **Mandatory Fix**:
  - Restrict inner lining layers strictly to their **small genuinely visible interior regions** — NEVER allow them to cover areas behind the breathing chest, rotating sleeves, or swaying ribbons.
  - Strictly enforce **zero duplicate silhouette**: when a moving sleeve or ribbon shifts away from rest, NOTHING of its original outline may remain on any layer beneath it!
- **QA Gate**: Run a **Layer-Hidden Ghost Audit** (hide moving sleeve, chest, and ribbons one by one and confirm zero duplicate outlines remain behind them) + inspect 2.5× deformed crops at `phase = 0.25` and `0.75`.

---

## Pitfall 14: Chest Breathing Pulling Bare Shoulders Down & Opening Collar Cracks
- **Symptom**: At the lowest exhale trough of the breathing cycle (`sin = -1`), a thin dark crack opens across the character's bare shoulder where it meets the jacket collar.
- **Root Cause**: Setting `chestBounce` Gaussian radii too wide (e.g. `ry = 0.060` → `2.5 × ry` extends `113px` upward!) leaks downward breathing displacement all the way up into the bare shoulders and collarbones, pulling them away from the static collar.
- **Mandatory Fix**:
  - Keep `chestBounce` Gaussian radii tightly confined to the bust (`rx <= 0.040`, `ry <= 0.038`), mathematically guaranteeing `< 0.15px` displacement at the bare shoulders and collarbones.
  - Always audit `chestBounce` at the **exact exhale bottom (`phase = 0.75`)**, not just rest or inhale!
- **QA Gate**: Assert `max_shoulder_disp_px < 0.20` in `qa_motion_auditor.py` AND visually inspect a 2.5× crop of both bare shoulders + bust at `phase = 0.75`!
