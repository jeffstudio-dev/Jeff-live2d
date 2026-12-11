<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**Zero-SDK WebGL2 anime Live2D still engine in plain TypeScript.**<br>
No PSD, no Live2D Cubism, no closed-source runtime. Animate multi-layer (20–25 layers) SSR illustrations live in the browser at 60 FPS with C∞ smooth silk-flow mesh deformation, surgical eye blink, isolated chest breath, procedural GPU shaders, minimalist zoomable viewport, and 60fps WYSIWYG seamless video export — bundled with a reusable, cross-platform Agent Skill: Nano Banana 3 transparent layers, physics-driven inpainting and a 3-round QA pipeline.

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20Support%20the%20author-d9f45f?style=for-the-badge" alt="☕ Support the author" height="32"></a>

**English** | [简体中文](README_CN.md) | [日本語](README_JA.md)

[![Live Showcase](https://img.shields.io/badge/Live%20Studio-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![Bilibili Demo](https://img.shields.io/badge/Bilibili-Demo%20Video-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/WeChat%20group-07C160?logo=wechat&logoColor=white" alt="WeChat group" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%20group-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ group 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-Zero--SDK-38bdf8)](#core-features)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-jeff--live2d--skill-a855f7)](.agents/skills/jeff-live2d-skill/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d Studio — Selena · Starlit Reaper 25-Layer Live Preview" width="100%">
</a>

</div>

---

## Live Studio

Open the interactive WebGL2 showcase directly in any modern browser — no installation required:

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- Auto-detects browser language with instant **`EN` | `中文` | `日本語`** switching in the top-left bar (also supports `?lang=en|zh|ja`).
- Switch between two completed showcase characters from the top-left dropdown:
  - **🌙 Selena · Starlit Reaper (`starlit-reaper`, 25 layers)** — moon-scythe SSR on a starlit seaside backdrop: 24 character layers split by Flow in one pass, separated legs with a slow-swinging bent leg, scythe and hands swinging as one, full-length weapon glint, natural blink.
  - **✨ Lucia · Astral Cantatrix (`astral-cantor-v2`, 20 layers)** — full-scene cathedral SSR with starry veil, multi-layered bangs, and golden astrolabe staff.
- Scroll with the mouse wheel to zoom **50%–400%** toward your cursor, drag to pan when zoomed, press **`F`** for Immersive Focus, switch between the character's signature background, transparent checker, pure white, pure black or your own image anytime (characters with a signature background open on it; others open on the transparent checker), or inspect every single layer with **Layer Peel**.

## Core Features

| Capability | What it does |
|---|---|
| **Zero-SDK WebGL2 Spine Mesh** | Pure TypeScript + WebGL2 renderer (~25 kB gzip, zero runtime dependencies) with per-layer subdivided triangle meshes running smoothly at 60 FPS. |
| **C∞ Smooth Silk Flow Field** | Globally smooth cantilever deformation anchored at a single root — eliminates U-turn triangle folding and jagged sawtooth artifacts on long twin-tails and curved ribbons (`total_flips = 0`). |
| **Multi-Mode Physics Engine** | Combines **Spline Flow** (unbroken S-curve twin-tails & ribbons), **Strand Flow** (inextensible normal-axis bangs), **Linear Cloth** (sleeves, coat hems, waist bows), and **Rigid Pivot** (distortion-free head, limbs & coupled weapon/hand). |
| **Surgical Blink & Isolated Chest Breath** | Zero-drift elliptical eye-only blink patching, plus tightly isolated 2D Gaussian chest breathing (`0.0000px` shoulder pull) with real-time Wind, Speed, and Chest Breath multipliers. |
| **Procedural GPU FX & Pulse Glow** | Dynamic godrays, depth-of-field bokeh, floating stardust, weapon-tinted specular glint (icy sapphire for crystal lances, warm gold for staffs), plus per-layer additive pulse glow for arcane runes, gems, and eye sparkle. |
| **Minimalist Viewport & WYSIWYG Export** | Cursor-anchored 50%–400% zoom & drag-pan, Immersive Focus (`F`), instant signature / transparent / white / black / custom backdrop switching, seamless 60fps `.webm` loop recording, HD `.png` snapshot (with alpha or active backdrop), **Layer Peel**, and **Hold Compare (`C`)**. |
| **Reusable Agent Skill + 3-round QA** | Ships with `.agents/skills/jeff-live2d-skill/`: Nano Banana 3 generates every layer with a native transparent background (no chroma keying), the agent plans layers, rigs physics and signs off. Automated gates check mesh flips, loops, blink lock, ghosting, cracks, breath isolation and **layer integrity** (black-core pixels, cut-edge rims, uncovered reveal bands), with **18 documented pitfalls**. |

## Quick Start

```bash
git clone https://github.com/jeffstudio-dev/Jeff-live2d.git
cd Jeff-live2d
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` in your browser.

### Build for Static Hosting

```bash
npm run build
```

The production bundle is written to `dist/` with relative asset paths (`base: './'`), ready for GitHub Pages, Vercel, Cloudflare Pages, or any static host. Pushing to `main` automatically builds and publishes to GitHub Pages via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

## Keyboard & Viewport Shortcuts

| Control | Action |
|---|---|
| `Space` | Play / Pause loop |
| `Hold C` | Compare with original static illustration (`00_master.png`) |
| `Mouse Wheel` | Zoom viewport (`50%–400%`, cursor-anchored) |
| `Drag` *(zoomed)* | Pan zoomed canvas |
| `Double-click` | Reset viewport to `100%` |
| `F` / `Esc` | Toggle / Exit Immersive Focus mode |

## Built-in Agent Skill

Want to animate your own static anime character without Photoshop or Live2D Cubism?

This repository includes the full **[`jeff-live2d-skill`](.agents/skills/jeff-live2d-skill/SKILL.md)** Agent Skill (works with any agent that reads `SKILL.md`, such as Claude Code):
- **Nano Banana 3 transparent layers**: every part is generated or inpainted by Nano Banana 3 with a native transparent background, through the Gemini API (`banana_generate.py`) or Google Flow (`--flow` prompt sheet). No chroma keying.
- **Per-character layer plan**: as many layers as the character needs, with a physics draft written *before* generation so each underlap is sized from the real displacement.
- **3 review rounds**: static layer check, motion & physics check, final art review. Every round runs the automated gates and writes ready-to-run regeneration commands (`fix_suggestions.md`).
- **Layer integrity gates** ([`qa_layer_integrity.py`](.agents/skills/jeff-live2d-skill/scripts/qa_layer_integrity.py)): black-core pixels, orphan fragments, straight mask cuts, cut-edge rims / holes / duplicated outlines inside each part's reveal band.
- **Motion auditor** ([`qa_motion_auditor.py`](.agents/skills/jeff-live2d-skill/scripts/qa_motion_auditor.py)) mirroring the engine's deformation.
- **[18-pitfall checklist](.agents/skills/jeff-live2d-skill/references/pitfalls_and_qa_checklist.md)**.

Give your agent a static illustration and invoke `jeff-live2d-skill`. It produces a new project under `public/projects/<your-slug>/` for local preview at `?project=<your-slug>`; publishing is left to you.

## Requirements

| Needs | For |
|---|---|
| A modern browser with WebGL2 | Live 60fps studio & 60fps `.webm` recording |
| Node.js 20+ | Local development & production builds |
| Python 3.9+ with `pip install -r .agents/skills/jeff-live2d-skill/requirements.txt` *(optional)* | Only when producing new characters with the Skill (layer ingest & QA scripts; Windows / macOS / Linux) |

<details>
<summary><b>Repository structure</b></summary>

| Path | What it is |
|---|---|
| `src/engine/webglEngine.ts` | Zero-SDK WebGL2 renderer: C∞ smooth spline flow, strand/linear/rigid mesh deformation, isolated chest breath, blink, pulse glow, and 4 GPU shader FX passes |
| `src/ui/exporter.ts` | 60fps WYSIWYG seamless `.webm` video recorder, HD `.png` snapshot (transparent or composited backdrop) & `project.json` export |
| `src/i18n.ts` | Built-in `EN` / `中文` / `日本語` studio localization with browser auto-detection |
| `src/main.ts` | Minimalist studio controller, character dropdown, zoom/pan viewport, Layer Peel & live parameter sliders |
| `public/projects/starlit-reaper/` | 25-layer SSR showcase with its own seaside background (*Selena · Starlit Reaper*) |
| `public/projects/astral-cantor-v2/` | 20-layer full-scene SSR showcase (*Lucia · Astral Cantatrix*) |
| `.agents/skills/jeff-live2d-skill/` | Reusable Agent Skill: Nano Banana 3 generator, layer ingest, integrity & motion QA scripts, 18-pitfall checklist |
| `.github/workflows/deploy-pages.yml` | Automatic GitHub Pages build & deployment workflow |

</details>

## License

Code, shaders, engine, and Agent Skill are released under the [MIT License](LICENSE), Copyright (c) 2026 Jeff Studio.

<a id="support"></a>

## ☕ Support the author

If **Jeff Live 2d** helped your workflow or inspired your game project, you're welcome to buy the author a coffee and support future open-source gamedev tools from **Jeff Studio**.

<a href="https://buymeacoffee.com/jeff.studio"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy the author a coffee on Buy Me a Coffee" height="40"></a>

One-time tip on [Buy Me a Coffee](https://buymeacoffee.com/jeff.studio). In mainland China? Use Alipay below:

<img src="docs/support/alipay.png" alt="Alipay sponsorship QR code" width="280">

Scan with Alipay; any amount is appreciated. On a phone, save the image and pick it from your album in Alipay's Scan.

Sponsorship is entirely optional — a GitHub star, an [issue report](https://github.com/jeffstudio-dev/Jeff-live2d/issues), or sharing the live studio with fellow indie devs helps just as much. Sponsorship does not change this project's license.

## Star History

<a href="https://www.star-history.com/#jeffstudio-dev/Jeff-live2d&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date&theme=dark">
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date">
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date">
  </picture>
</a>

<a id="community"></a>

## 💬 Community

| WeChat · Jeff Studio beta group | QQ group · Jeff Live 2d |
|---|---|
| Scan the QR code below with WeChat. | Scan the QR code below, or search for **`1129352023`** in QQ. |
| <a href="docs/community/wechat-group-20261209.png"><img src="docs/community/wechat-group-20261209.png" alt="Jeff Studio beta WeChat group QR code" width="280"></a> | <a href="docs/community/qq-group-live2d.jpg"><img src="docs/community/qq-group-live2d.jpg" alt="Jeff Live 2d QQ group QR code, group 1129352023" width="280"></a> |

The WeChat QR code is valid before **2026-12-16** (subject to WeChat's notice). If it has expired, join the QQ group (**`1129352023`**) for the latest way in.

More open-source tools by Jeff Studio: [Jeff-FX-forge](https://github.com/jeffstudio-dev/Jeff-FX-forge) · [jeff-map-studio](https://github.com/jeffstudio-dev/jeff-map-studio) · [jeff-studio-scene](https://github.com/jeffstudio-dev/jeff-studio-scene).
