<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**纯 TypeScript 手搓的零 SDK WebGL2 二游动态立绘引擎。**<br>
无需 PSD、无需 Live2D Cubism、无需闭源 SDK。在浏览器中以 60 FPS 实时驱动 20 层二游 SSR 动态立绘，内置可视化 Pin 线钉与绿色权重笔刷、4 层 GPU 电影级光效、60 帧无缝循环视频直出，并附带可直接复用的 Antigravity Skill。

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20%E8%B5%9E%E5%8A%A9%E4%BD%9C%E8%80%85-d9f45f?style=for-the-badge" alt="☕ 赞助作者" height="32"></a>

[English](README.md) | **简体中文** | [日本語](README_JA.md)

[![在线演示](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E6%BC%94%E7%A4%BA-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![B站演示视频](https://img.shields.io/badge/Bilibili-%E6%BC%94%E7%A4%BA%E8%A7%86%E9%A2%91-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/%E5%BE%AE%E4%BF%A1%E7%BE%A4-07C160?logo=wechat&logoColor=white" alt="微信群" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%E7%BE%A4-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ群 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-%E9%9B%B6SDK-38bdf8)](#核心特性)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Antigravity Skill](https://img.shields.io/badge/Antigravity%20Skill-gacha--live2d--still-a855f7)](.agents/skills/gacha-live2d-still/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d 在线成品演示 — 星律圣堂 SSR 动态立绘" width="100%">
</a>

</div>

---

## 在线体验

打开浏览器即可直接体验完整交互式成品，无需本地安装：

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- 界面默认英文，左上角支持 **`EN` | `中文` | `日本語`** 一键实时切换（也支持 URL 参数 `?lang=zh` 直达中文版）。
- 可直接在画布上拖拽 **橙色 Pin 锚点**、按 **`W`** 涂抹绿色权重笔刷、按 **`M`** 查看 2D Spine 三角网格、点击 **逐层验图** 检查 20 层透明拆件，或点击 **✨ SSR 登场** 播放圣光登场演出。

## 核心特性

| 核心能力 | 说明 |
|---|---|
| **零 SDK 纯 WebGL2 三角网格内核** | 原生 TypeScript + WebGL2 渲染（打包仅约 25 kB gzip，零外部运行时依赖），每个图层自动细分三角网格并由 GPU 60 FPS 实时驱动。 |
| **Pin 线钉 Gizmo & 权重笔刷** | 直接拖拽画布上的橙/绿 Pin 线调整摆动原点与方向，按 `W` 开启绿色权重热力笔刷，左键增加摆动、右键钉死区域。 |
| **三种物理驱动模式** | **发丝行波（`strand_flow`）** 不可拉伸法线行波 + 弧长守恒补偿、**线性布料（`linear`）** 飘带/裙摆波动、**刚性枢轴（`rigid`）** 头脸零变形锁死。 |
| **双眸隔离眨眼 & 局部胸部呼吸** | 手术级眼眶椭圆隔离眨眼，眉毛脸颊纹丝不动；局部 2D 高斯胸部呼吸与弹性微抖，并与胸前蝴蝶结挂点联动。 |
| **4 层程序化 GPU 电影光效** | 丁达尔圣光束、暖金景深光斑、漂浮星尘粒子、法杖金属扫光，内置 **SSR 登场演出**。 |
| **60fps 无缝循环导出与质检工具** | 整数倍循环周期确保导出 6 秒完美首尾无缝 `.webm` 视频、高清 `.png` 静帧、保存/载入 `project.json`，附带 **逐层验图**、**长按对比 (`C`)** 与 **纯白背景边缘质检**。 |
| **内置可复用 Antigravity Skill** | 仓库完整收录 `.agents/skills/gacha-live2d-still/`，把任意一张静态二游原画自动化制作成可播放、可导出的动态立绘工程。 |

## 快速启动

```bash
git clone https://github.com/jeffstudio-dev/Jeff-live2d.git
cd Jeff-live2d
npm install
npm run dev
```

浏览器打开 `http://127.0.0.1:5173/`（或 `http://127.0.0.1:5173/?lang=zh`）。

### 静态构建与部署

```bash
npm run build
```

构建产物输出至 `dist/`，采用相对资源路径（`base: './'`），可直接部署到 GitHub Pages、Vercel、Cloudflare Pages 等任意静态站点。推送至 `main` 分支后，[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) 会自动完成构建并上线到 GitHub Pages。

## 快捷键一览

| 快捷键 | 功能 |
|---|---|
| `Space` | 播放 / 暂停循环 |
| `按住 C` | 对比原始静态立绘（`00_master.png`） |
| `G` | 显示 / 隐藏 Pin 线钉 Gizmo |
| `M` | 显示 / 隐藏 2D Spine 三角网格线框 |
| `W` | 开启 / 关闭权重笔刷（左键增动 / 右键擦除固定） |

## 复用内置 Antigravity Skill 制作新角色

仓库内置了完整的 **[`gacha-live2d-still`](.agents/skills/gacha-live2d-still/SKILL.md)** Agent Skill（含拆件 Prompt 模板、绿幕与半透明薄纱去溢色算法、9 条视觉防翻车质检红线与 `project.json` 生成流程）。

只需在 Antigravity 对话中发送一张静态立绘并调用 `gacha-live2d-still`，即可自动产出新工程到 `public/projects/<你的工程名>/`，在浏览器打开 `?project=<你的工程名>` 即可预览与导出。

## 运行环境要求

| 依赖 | 用途 |
|---|---|
| 支持 WebGL2 的现代浏览器 | 60fps 实时交互与 `.webm` 视频录制 |
| Node.js 20+ | 本地开发与生产构建 |
| Python 3 + Pillow / NumPy *（可选）* | 仅在使用 Skill 自动拆图抠像制作新角色时需要 |

<details>
<summary><b>仓库目录结构</b></summary>

| 路径 | 说明 |
|---|---|
| `src/engine/webglEngine.ts` | 零 SDK WebGL2 渲染引擎：网格变形、局部胸部呼吸、自动眨眼与 4 层 GPU 特效着色器 |
| `src/engine/presets.ts` | 内置部位动画预设（发丝、裙摆、飘带、躯干、头部、武器、背景） |
| `src/ui/overlay.ts` | Pin 线钉 Gizmo 与权重笔刷交互叠加层 |
| `src/ui/exporter.ts` | 60fps 无缝循环 `.webm` 视频录制、高清静帧与 JSON 导出器 |
| `src/i18n.ts` | 内置 `EN` / `中文` / `日本語` 三语国际化模块 |
| `src/main.ts` | 主界面控制器、检查器面板、逐层验图与快捷键绑定 |
| `public/projects/astral-cantor-v2/` | 最终成品 20 层 SSR 动态立绘演示工程（*星律圣堂 · 银发星律使*） |
| `.agents/skills/gacha-live2d-still/` | 可复用 Antigravity Skill、拆件提示词、质检红线与 Python 抠像补缝管线 |
| `.github/workflows/deploy-pages.yml` | GitHub Pages 自动构建与部署工作流 |

</details>

## 开源协议

本项目代码、着色器、引擎及 Agent Skill 均采用 [MIT 协议](LICENSE) 开源，Copyright (c) 2026 Jeff Studio。

<a id="support"></a>

## ☕ 赞助作者

如果 **Jeff Live 2d** 帮到了你的创作或游戏开发，欢迎请作者喝杯咖啡，支持 **Jeff Studio** 持续产出更多免费开源的游戏开发工具。

<a href="https://buymeacoffee.com/jeff.studio"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="40"></a>

海外朋友可通过 [Buy Me a Coffee](https://buymeacoffee.com/jeff.studio) 赞助；中国大陆朋友可直接扫描下方支付宝收款码：

<img src="docs/support/alipay.png" alt="支付宝赞助二维码" width="280">

使用支付宝扫码，金额随意，感谢支持！手机端可保存图片后在支付宝“扫一扫”中选择相册识别。

赞助完全自愿——点一个 Star、提交 [Issue 反馈](https://github.com/jeffstudio-dev/Jeff-live2d/issues)，或把在线演示分享给更多独立游戏开发者，同样是巨大的鼓励。赞助不影响本项目的开源协议。

## Star 趋势

<a href="https://www.star-history.com/#jeffstudio-dev/Jeff-live2d&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date&theme=dark">
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date">
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date">
  </picture>
</a>

<a id="community"></a>

## 💬 交流社区

| 微信群 · Jeff Studio 内测群 | QQ 群 · Jeff Live 2d |
|---|---|
| 使用微信扫描下方二维码入群。 | 扫描下方二维码，或在 QQ 中搜索群号 **`1129352023`** 入群。 |
| <a href="docs/community/wechat-group-20261209.png"><img src="docs/community/wechat-group-20261209.png" alt="Jeff Studio 内测微信群二维码" width="280"></a> | <a href="docs/community/qq-group-live2d.jpg"><img src="docs/community/qq-group-live2d.jpg" alt="Jeff Live 2d QQ 群二维码，群号 1129352023" width="280"></a> |

微信二维码 **2026-12-16** 前有效（以微信提示为准）；若过期，请先加入 QQ 群（**`1129352023`**）获取最新入群方式。

Jeff Studio 更多开源工具：[Jeff-FX-forge](https://github.com/jeffstudio-dev/Jeff-FX-forge) · [jeff-map-studio](https://github.com/jeffstudio-dev/jeff-map-studio) · [jeff-studio-scene](https://github.com/jeffstudio-dev/jeff-studio-scene)。
