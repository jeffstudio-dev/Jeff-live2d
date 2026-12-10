<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**Zero-SDK WebGL2 anime Live2D still engine in plain TypeScript.**<br>
No PSD, no Live2D Cubism, no closed-source runtime. Animate 41-layer transparent SSR illustrations live in the browser at 60 FPS with C∞ smooth silk-flow mesh deformation, surgical eye blink, isolated chest breath, procedural GPU shaders, minimalist zoomable viewport, and 60fps WYSIWYG seamless video export — bundled with a reusable Antigravity Skill & 5-Gate QA pipeline.

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20Support%20the%20author-d9f45f?style=for-the-badge" alt="☕ Support the author" height="32"></a>

**English** | [简体中文](README_CN.md) | [日本語](README_JA.md)

[![Live Showcase](https://img.shields.io/badge/Live%20Studio-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![Bilibili Demo](https://img.shields.io/badge/Bilibili-Demo%20Video-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/WeChat%20group-07C160?logo=wechat&logoColor=white" alt="WeChat group" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%20group-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ group 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-Zero--SDK-38bdf8)](#core-features)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Antigravity Skill](https://img.shields.io/badge/Antigravity%20Skill-jeff--live2d--skill-a855f7)](.agents/skills/jeff-live2d-skill/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d Studio — Azure Sky Valkyrie 41-Layer Live Preview" width="100%">
</a>

</div>

---

## Live Studio

Open the interactive WebGL2 showcase directly in any modern browser — no installation required:

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- Auto-detects browser language with instant **`EN` | `中文` | `日本語`** switching in the top-left bar (also supports `?lang=en|zh|ja`).
- Switch between two completed showcase characters from the top-left dropdown:
  - **⚡ Sky Valkyrie (`azure-valkyrie`, 41 layers)** — transparent-background crystal lance SSR with zero-seam unbroken twin-tails, flowing ribbons, coupled lance+arm swing, bent-leg hip swing, and pulsing arcane runes.
  - **✨ Astral Cantatrix (`astral-cantor-v2`, 20 layers)** — full-scene cathedral SSR with starry veil, multi-layered bangs, and golden astrolabe staff.
- Scroll with the mouse wheel to zoom **50%–400%** toward your cursor, drag to pan when zoomed, press **`F`** for Immersive Focus, switch transparent/ocean/sunset/dark/white/custom backdrops anytime, or inspect every single layer with **Layer Peel**.

## Core Features

| Capability | What it does |
|---|---|
| **Zero-SDK WebGL2 Spine Mesh** | Pure TypeScript + WebGL2 renderer (~25 kB gzip, zero runtime dependencies) with per-layer subdivided triangle meshes running smoothly at 60 FPS. |
| **C∞ Smooth Silk Flow Field** | Globally smooth cantilever deformation anchored at a single root — eliminates U-turn triangle folding and jagged sawtooth artifacts on long twin-tails and curved ribbons (`total_flips = 0`). |
| **Multi-Mode Physics Engine** | Combines **Spline Flow** (unbroken S-curve twin-tails & ribbons), **Strand Flow** (inextensible normal-axis bangs), **Linear Cloth** (sleeves, coat hems, waist bows), and **Rigid Pivot** (distortion-free head, limbs & coupled weapon/hand). |
| **Surgical Blink & Isolated Chest Breath** | Zero-drift elliptical eye-only blink patching, plus tightly isolated 2D Gaussian chest breathing (`0.0000px` shoulder pull) with real-time Wind, Speed, and Chest Breath multipliers. |
| **Procedural GPU FX & Pulse Glow** | Dynamic godrays, depth-of-field bokeh, floating stardust, weapon-tinted specular glint (icy sapphire for crystal lances, warm gold for staffs), plus per-layer additive pulse glow for arcane runes, gems, and eye sparkle. |
| **Minimalist Viewport & WYSIWYG Export** | Cursor-anchored 50%–400% zoom & drag-pan, Immersive Focus (`F`), instant transparent/preset/custom backdrop switching, seamless 60fps `.webm` loop recording, HD `.png` snapshot (with alpha or active backdrop), **Layer Peel**, and **Hold Compare (`C`)**. |
| **Reusable Antigravity Skill + 5-Gate QA** | Ships with `.agents/skills/jeff-live2d-skill/` containing the complete AI-native pipeline, **14 documented pitfalls**, and an automated **5-Gate Motion Auditor (`qa_motion_auditor.py`)** checking mesh Jacobian flips, clip ghosting, alpha cracks, and shoulder breath isolation. |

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

## Built-in Antigravity Skill

Want to animate your own static anime character without Photoshop or Live2D Cubism?

This repository includes the full **[`jeff-live2d-skill`](.agents/skills/jeff-live2d-skill/SKILL.md)** Agent Skill:
- Layer-splitting strategy & chroma-key / translucent recovery pipeline (`layer_pipeline.py`)
- **[14-Pitfall Visual QA Checklist](.agents/skills/jeff-live2d-skill/references/pitfalls_and_qa_checklist.md)** covering U-turn mesh folding, alpha-dip seams, 3-layer overlapping limb Z-order, static ghosting prevention, and chest-breath shoulder isolation
- **5-Gate Automated Motion Auditor** ([`qa_motion_auditor.py`](.agents/skills/jeff-live2d-skill/scripts/qa_motion_auditor.py))

Drop a static illustration into Antigravity and invoke `jeff-live2d-skill` to generate a new playable project under `public/projects/<your-slug>/`, then open `?project=<your-slug>`.

## Requirements

| Needs | For |
|---|---|
| A modern browser with WebGL2 | Live 60fps studio & 60fps `.webm` recording |
| Node.js 20+ | Local development & production builds |
| Python 3 + OpenCV / Pillow / NumPy *(optional)* | Only when running the Skill's image-processing & 5-Gate QA scripts for new artworks |

<details>
<summary><b>Repository structure</b></summary>

| Path | What it is |
|---|---|
| `src/engine/webglEngine.ts` | Zero-SDK WebGL2 renderer: C∞ smooth spline flow, strand/linear/rigid mesh deformation, isolated chest breath, blink, pulse glow, and 4 GPU shader FX passes |
| `src/ui/exporter.ts` | 60fps WYSIWYG seamless `.webm` video recorder, HD `.png` snapshot (transparent or composited backdrop) & `project.json` export |
| `src/i18n.ts` | Built-in `EN` / `中文` / `日本語` studio localization with browser auto-detection |
| `src/main.ts` | Minimalist studio controller, character dropdown, zoom/pan viewport, Layer Peel & live parameter sliders |
| `public/projects/azure-valkyrie/` | 41-layer transparent SSR showcase (*Azure Sky Valkyrie · Crystal Lance*) |
| `public/projects/astral-cantor-v2/` | 20-layer full-scene SSR showcase (*Astral Cathedral · Silver Cantatrix*) |
| `.agents/skills/jeff-live2d-skill/` | Reusable Antigravity Skill, prompt templates, 14-pitfall QA checklist & Python alpha/QA pipeline |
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
