<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**纯 TypeScript 手搓的零 SDK WebGL2 二游动态立绘引擎。**<br>
无需 PSD、无需 Live2D Cubism、无需闭源 SDK。在浏览器中以 60 FPS 实时驱动多层（20–25 层）二游 SSR 动态立绘，内置 C∞ 平滑丝带流场、手术级隔离眨眼、极简缩放工作台、多背景即时切换、60 帧所见即所得无缝循环视频直出，并附带跨平台的可复用 Agent Skill：Nano Banana 3 直出透明图层、按物理位移补画、3 轮自动质检。

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20%E8%B5%9E%E5%8A%A9%E4%BD%9C%E8%80%85-d9f45f?style=for-the-badge" alt="☕ 赞助作者" height="32"></a>

[English](README.md) | **简体中文** | [日本語](README_JA.md)

[![在线演示](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E6%BC%94%E7%A4%BA-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![B站演示视频](https://img.shields.io/badge/Bilibili-%E6%BC%94%E7%A4%BA%E8%A7%86%E9%A2%91-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/%E5%BE%AE%E4%BF%A1%E7%BE%A4-07C160?logo=wechat&logoColor=white" alt="微信群" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%E7%BE%A4-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ群 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-%E9%9B%B6SDK-38bdf8)](#核心特性)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-jeff--live2d--skill-a855f7)](.agents/skills/jeff-live2d-skill/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d 在线成品演示 — 塞琳娜 · 星夜镰姬 25 层 SSR 动态立绘" width="100%">
</a>

</div>

---

## 在线体验

打开浏览器即可直接体验完整交互式成品，无需本地安装：

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- 自动识别浏览器语言，左上角支持 **`EN` | `中文` | `日本語`** 一键实时切换（也支持 URL 参数 `?lang=zh` 直达中文版）。
- 左上角下拉框内置两套完整精修成品角色：
  - **🌙 塞琳娜 · 星夜镰姬 (`starlit-reaper`, 25 层，含专属海边星夜背景)** — Flow 一次拆出 24 个部件，双腿分开、弯腿慢摆，镰刀与双手一起轻挥，整把武器扫光，自然眨眼。
  - **✨ 露希娅 · 星律圣咏 (`astral-cantor-v2`, 20 层全场景)** — 彩绘教堂背景、半透明星纱披风、多束前额刘海与金色星盘法杖扫光。
- 支持鼠标滚轮以光标为中心 **50%–400% 无级缩放**、放大后按住拖拽平移、按 **`F`** 一键沉浸全屏预览、底部进度条逐帧拖拽，以及 **逐层验图** 与 **长按 `C` 静止原画对比**。

## 核心特性

| 核心能力 | 说明 |
|---|---|
| **零 SDK 纯 WebGL2 三角网格内核** | 原生 TypeScript + WebGL2 渲染（打包仅约 25 kB gzip，零外部运行时依赖），每个图层自动细分三角网格并由 GPU 60 FPS 实时驱动。 |
| **C∞ 平滑悬臂丝带流场** | 单根部锚点全局光滑变形场，从数学上彻底杜绝长双马尾、U 型急弯飘带在摆动时出现三角折叠与锯齿破面（雅可比翻转数 `total_flips = 0`）。 |
| **多模态物理驱动引擎** | 支持 **平滑曲线流场 (`spline_flow`)**、**不可拉伸发丝行波 (`strand_flow`)**、**线性布料 (`linear`)** 与 **刚性枢轴 (`rigid`)**，实现头脸零畸变与武器/手臂同步摆动。 |
| **手术级眨眼 & 高斯隔离胸部呼吸** | 眼眶椭圆精准隔离眨眼，眉毛脸颊纹丝不动；胸部呼吸严格收束高斯核（裸肩位移 `0.0000px` 零裂缝），支持全局风力、速度与呼吸幅度实时联调。 |
| **程序化 GPU 光效 & 呼吸脉冲发光** | 内置丁达尔光束、景深光斑、漂浮星尘、武器自适应扫光（冰蓝水晶冷光 / 暖金圣光），以及符文、菱晶与眸光的独立呼吸脉冲叠加层。 |
| **极简缩放工作台 & 所见即所得导出** | 滚轮缩放（50%–400%）+ 拖拽平移 + 沉浸预览（`F`），专属背景/透明棋盘/纯白/纯黑/自定义图背景一键切换（有专属背景的角色默认显示专属背景，否则默认透明棋盘）；60fps 无缝循环 `.webm` 视频与高清 `.png` 静帧直接按当前背景所见即所得导出。 |
| **内置 Agent Skill + 3 轮质检** | 完整收录 `.agents/skills/jeff-live2d-skill/`：所有图层由 Nano Banana 3 直接输出透明背景（不抠像），AI 负责拆件规划、物理动效和验收。自动门控检查网格翻折、循环、眨眼锁定、重影、裂缝、呼吸隔离和**图层完整性**（黑芯像素、切口残边、检测带补画），并附 **18 条实战避坑红线**。 |

## 快速启动

```bash
git clone https://github.com/jeffstudio-dev/Jeff-live2d.git
cd Jeff-live2d
npm install
npm run dev
```

浏览器打开 `http://127.0.0.1:5173/?lang=zh`。

### 静态构建与部署

```bash
npm run build
```

构建产物输出至 `dist/`，采用相对资源路径（`base: './'`），可直接部署到 GitHub Pages、Vercel、Cloudflare Pages 等任意静态站点。推送至 `main` 分支后，[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) 会自动完成构建并上线到 GitHub Pages。

## 快捷键与视口操作

| 操作 / 快捷键 | 功能 |
|---|---|
| `Space` | 播放 / 暂停循环 |
| `按住 C` | 对比原始静态立绘（`00_master.png`） |
| `鼠标滚轮` | 以光标为中心无级缩放画布（`50%–400%`） |
| `按住拖拽` *（放大后）* | 平移查看局部细节 |
| `双击画布` | 一键复位至 `100%` 视图 |
| `F` / `Esc` | 进入 / 退出沉浸全屏预览模式 |

## 复用内置 Agent Skill 制作新角色

想不用 Photoshop 和 Live2D Cubism 就让自己的静态立绘动起来？仓库内置了完整的 **[`jeff-live2d-skill`](.agents/skills/jeff-live2d-skill/SKILL.md)**，任何能读取 `SKILL.md` 的 Agent（比如 Claude Code）都能使用：
- **Nano Banana 3 直出透明图层**：所有部件的拆分和补画都由 Nano Banana 3 完成，直接输出透明背景，不抠像。可以走 Gemini API（`banana_generate.py`），也可以生成提示词清单到 Google Flow 手动出图（`--flow`）。
- **按角色拆件**：需要多少层就拆多少层。出图前先写好物理草案，按真实位移决定每层要补画多少。
- **3 轮验收**：拆件静态验收、物理动效验收、美术终审。每轮都跑自动门控，并生成可直接执行的返修命令（`fix_suggestions.md`）。
- **图层完整性门控**（[`qa_layer_integrity.py`](.agents/skills/jeff-live2d-skill/scripts/qa_layer_integrity.py)）：黑芯像素、孤立碎片、矩形直线切口，以及每个部件检测带内的切口残边、空洞和重复轮廓。
- **动态质检**（[`qa_motion_auditor.py`](.agents/skills/jeff-live2d-skill/scripts/qa_motion_auditor.py)）：逐项模拟引擎的网格变形。
- **[18 条避坑清单](.agents/skills/jeff-live2d-skill/references/pitfalls_and_qa_checklist.md)**。

把一张静态立绘交给 Agent 并调用 `jeff-live2d-skill`，就会在 `public/projects/<你的工程名>/` 生成新工程，用 `?project=<你的工程名>` 在本地预览。是否发布由你自己决定。

## 运行环境要求

| 依赖 | 用途 |
|---|---|
| 支持 WebGL2 的现代浏览器 | 60fps 实时交互与 `.webm` 视频录制 |
| Node.js 20+ | 本地开发与生产构建 |
| Python 3.9+，执行 `pip install -r .agents/skills/jeff-live2d-skill/requirements.txt` *（可选）* | 仅在用 Skill 制作新角色时需要（导入与质检脚本，支持 Windows / macOS / Linux） |

<details>
<summary><b>仓库目录结构</b></summary>

| 路径 | 说明 |
|---|---|
| `src/engine/webglEngine.ts` | 零 SDK WebGL2 渲染引擎：C∞ 平滑丝带流场、网格变形、隔离胸部呼吸、眨眼、脉冲发光与 4 层 GPU 特效着色器 |
| `src/ui/exporter.ts` | 60fps 所见即所得无缝循环 `.webm` 视频录制、高清 `.png` 静帧（支持透明底或当前背景合成）与 JSON 导出器 |
| `src/i18n.ts` | 内置 `EN` / `中文` / `日本語` 三语国际化模块（自动识别浏览器语言） |
| `src/main.ts` | 极简工作台主控制器、角色下拉切换、滚轮缩放平移、逐层验图与实时参数滑块 |
| `public/projects/starlit-reaper/` | 25 层 SSR 动态立绘成品工程，含专属海边背景（*塞琳娜 · 星夜镰姬*） |
| `public/projects/astral-cantor-v2/` | 20 层全场景 SSR 动态立绘成品工程（*露希娅 · 星律圣咏*） |
| `.agents/skills/jeff-live2d-skill/` | 可复用 Agent Skill：Nano Banana 3 出图脚本、图层导入、完整性与动态质检脚本、18 条避坑清单 |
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
