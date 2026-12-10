<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**Zero-SDK WebGL2 anime Live2D still engine in plain TypeScript.**<br>
No PSD, no Live2D Cubism, no closed-source runtime. Animate 20-layer SSR illustrations live in the browser with Spine-style triangle mesh deformation, interactive Pin & Weight Painting, procedural GPU shaders, and 60fps seamless video export — bundled with a reusable Antigravity Skill.

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20Support%20the%20author-d9f45f?style=for-the-badge" alt="☕ Support the author" height="32"></a>

**English** | [简体中文](README_CN.md) | [日本語](README_JA.md)

[![Live Showcase](https://img.shields.io/badge/Live%20Studio-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![Bilibili Demo](https://img.shields.io/badge/Bilibili-Demo%20Video-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/WeChat%20group-07C160?logo=wechat&logoColor=white" alt="WeChat group" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%20group-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ group 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-Zero--SDK-38bdf8)](#core-features)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Antigravity Skill](https://img.shields.io/badge/Antigravity%20Skill-gacha--live2d--still-a855f7)](.agents/skills/gacha-live2d-still/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d Studio — Astral Cathedral SSR Live Preview" width="100%">
</a>

</div>

---

## Live Studio

Open the interactive WebGL2 showcase directly in any modern browser — no installation required:

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- Defaults to **English**, with instant **`EN` | `中文` | `日本語`** switching in the top-left toolbar (also supports `?lang=en|zh|ja`).
- Drag the **orange Pin handles** directly on canvas, paint custom weights with **`W`**, toggle the **2D Spine triangle mesh** with **`M`**, inspect all 20 transparent layers via **Layer Peel**, or play the **✨ SSR Entrance** sequence.

## Core Features

| Capability | What it does |
|---|---|
| **Zero-SDK WebGL2 Spine Mesh** | Pure TypeScript + WebGL2 renderer (~25 kB gzip, zero runtime dependencies) with per-layer subdivided triangle meshes running at 60 FPS. |
| **Pin Gizmo & Weight Painting** | Drag root/tip Pin anchors directly on the viewport or press `W` to paint/erase per-vertex deformation weights with a live green heat overlay. |
| **3 Physics Deformation Modes** | **Strand Flow** (inextensible normal-axis hair waves with arc-length preservation & phase staggering), **Linear Cloth** (ribbons & layered skirts), and **Rigid Pivot** (distortion-free head/face lock). |
| **Surgical Eye Blink & Chest Breath** | Isolated dual-eye blink patching with zero brow/cheek distortion, plus localized 2D Gaussian chest breath & elastic jiggle synced with foreground ribbons. |
| **4 Procedural GPU Shader FX** | Cathedral godrays, warm depth-of-field bokeh, floating stardust particles, sweeping specular weapon glint, plus a gacha **SSR Entrance** light burst. |
| **60fps Loop Export & QA Tools** | Integer loop-period math guarantees seamless 6s WebM video recording, HD PNG snapshots, `project.json` save/load, **Layer Peel**, **Hold Compare (`C`)**, and **White BG Alpha QA**. |
| **Reusable Antigravity Skill** | Ships with `.agents/skills/gacha-live2d-still/` — turn any single static anime illustration into a layered, QA-verified Live2D still project automatically. |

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

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause loop |
| `Hold C` | Compare with original static illustration (`00_master.png`) |
| `G` | Toggle Pin Gizmo overlay |
| `M` | Toggle 2D Spine triangle mesh wireframe |
| `W` | Toggle Weight Painting brush (Left-drag paint / Right-drag erase) |

## Built-in Antigravity Skill

Want to animate your own static anime character without Photoshop or Live2D Cubism?

This repository includes the full **[`gacha-live2d-still`](.agents/skills/gacha-live2d-still/SKILL.md)** Agent Skill (layer-splitting prompts, chroma-key & translucent veil recovery pipeline, 9-point visual QA checklist, and `project.json` generator). Drop a static illustration into Antigravity and invoke `gacha-live2d-still` to generate a new playable project under `public/projects/<your-slug>/`, then open `?project=<your-slug>`.

## Requirements

| Needs | For |
|---|---|
| A modern browser with WebGL2 | Live 60fps studio & 60fps `.webm` recording |
| Node.js 20+ | Local development & production builds |
| Python 3 + Pillow / NumPy *(optional)* | Only when running the Skill's image-processing pipeline for new artworks |

<details>
<summary><b>Repository structure</b></summary>

| Path | What it is |
|---|---|
| `src/engine/webglEngine.ts` | Zero-SDK WebGL2 renderer: mesh deformation (`strand_flow`, `linear`, `rigid`), localized chest breath, blink, and 4 GPU shader FX passes |
| `src/engine/presets.ts` | Built-in rigging presets (hair, skirt, ribbons, torso, head, weapon, static background) |
| `src/ui/overlay.ts` | Interactive Pin Gizmo & Weight Brush 2D canvas overlay |
| `src/ui/exporter.ts` | 60fps seamless `.webm` video recorder, PNG snapshot & JSON export |
| `src/i18n.ts` | Built-in `EN` / `中文` / `日本語` studio localization |
| `src/main.ts` | Studio controller, inspector UI, Layer Peel demo & shortcuts |
| `public/projects/astral-cantor-v2/` | Final 20-layer SSR demo project (*Astral Cathedral · Silver Cantatrix*) |
| `.agents/skills/gacha-live2d-still/` | Reusable Antigravity Skill, prompt templates, QA checklist & Python alpha/seam pipeline |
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
