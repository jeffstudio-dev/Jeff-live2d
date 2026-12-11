<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**素の TypeScript で構築したゼロ SDK・WebGL2 立ち絵アニメーションエンジン。**<br>
PSD 不要、Live2D Cubism 不要、クローズド SDK 不要。多レイヤー（20〜25 層）構成の SSR 立ち絵をブラウザ上で 60 FPS リアルタイム駆動し、C∞ 滑らかシルク流場変形、精密まばたき、ミニマル・ズームビューポート、背景切替対応 60fps シームレス動画出力、さらに Nano Banana 3 透過レイヤー生成・物理ベースの補完描画・3 ラウンド自動 QA を備えたクロスプラットフォーム Agent Skill まで同梱しています。

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20%E4%BD%9C%E8%80%85%E3%82%92%E5%BF%9C%E6%8F%B4-d9f45f?style=for-the-badge" alt="☕ 作者を応援" height="32"></a>

[English](README.md) | [简体中文](README_CN.md) | **日本語**

[![ライブデモ](https://img.shields.io/badge/%E3%83%A9%E3%82%A4%E3%83%96%E3%83%87%E3%83%A2-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![Bilibili デモ動画](https://img.shields.io/badge/Bilibili-%E3%83%87%E3%83%A2%E5%8B%95%E7%94%BB-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/WeChat%20group-07C160?logo=wechat&logoColor=white" alt="WeChat group" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%20Group-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ Group 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-%E3%82%BC%E3%83%ADSDK-38bdf8)](#主な機能)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-jeff--live2d--skill-a855f7)](.agents/skills/jeff-live2d-skill/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d ライブプレビュー — セレナ · 星夜の鎌姫 25 層 SSR 立ち絵" width="100%">
</a>

</div>

---

## ライブデモ

インストール不要で、モダンブラウザからそのまま 60 FPS の動作を体験できます：

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- ブラウザ言語を自動検出し、左上の **`EN` | `中文` | `日本語`** からいつでも即座に切り替え可能です（`?lang=ja` で日本語直リンクも可能）。
- 左上のキャラクター切替ドロップダウンから 2 体の完成品 SSR キャラクターを体験できます：
  - **🌙 セレナ · 星夜の鎌姫 (`starlit-reaper`, 25 層・専用の星夜の海辺背景付き)** — Flow で 24 パーツを一括分割、脚を分離し曲げ脚がゆっくり揺れる、鎌と両手が一体で振れる、武器全体のグリント、自然なまばたき。
  - **✨ ルシア · 星律の聖詠 (`astral-cantor-v2`, 20 層フルシーン)** — 大聖堂背景・透過ベール・多層前髪・天球儀の杖を備えた SSR。
- マウスホイールでカーソル中心に **50%〜400% ズーム**、拡大時ドラッグ移動、**`F`** キーで没入フルスクリーン表示、背景（専用背景/透過/白/黒/カスタム画像）の即時切替（専用背景を持つキャラは専用背景、それ以外は透過チェッカーで開始）、**レイヤー分解** によるパーツ確認が可能です。

## 主な機能

| 機能 | 概要 |
|---|---|
| **ゼロ SDK WebGL2 メッシュエンジン** | 依存関係なしの TypeScript + WebGL2 実装（約 25 kB gzip）。各レイヤーに三角メッシュを自動生成し 60 FPS で滑らかに変形。 |
| **C∞ 滑らかシルク流場** | 単一支点アンカーの大域的滑らか変形により、ツインテールや U 字カーブのリボンでもメッシュ反転・ギザギザ破綻ゼロ（`total_flips = 0`）を実現。 |
| **マルチ物理変形モード** | **スプライン流場 (`spline_flow`)**、**髪束ウェーブ (`strand_flow`)**、**リニア布地 (`linear`)**、**剛体ピボット (`rigid`)** を組み合わせ、顔・武器・四肢を破綻なく連動。 |
| **精密まばたき ＆ 隔離胸部呼吸** | 両目のみを局所パッチで分離し眉や頬の歪みゼロを実現。胸部呼吸の 2D ガウス核を肩から完全隔離（肩変位 `0.0000px`）し、風力・速度・呼吸幅をリアルタイム調整可能。 |
| **プロシージャル GPU エフェクト ＆ 脈動発光** | ゴッドレイ、ボケ、浮遊星屑、武器色適応グレア掃光（氷青／暖金）に加え、ルーン・宝石・瞳ハイライトの脈動発光レイヤーを搭載。 |
| **ミニマルビューポート ＆ 見たまま出力** | 50%〜400% ホイールズーム＆パン、没入モード（`F`）、背景自由切替、表示中の背景（または透過）そのままの 60fps `.webm` ループ録画・高解像度 PNG 保存に対応。 |
| **再利用可能な Agent Skill ＋ 3 ラウンド QA** | `.agents/skills/jeff-live2d-skill/` を同梱。全レイヤーを Nano Banana 3 が透過背景で直接生成（クロマキー不要）し、AI はレイヤー計画・物理・検収を担当。メッシュ反転、ループ、まばたき、ゴースト、ひび割れ、呼吸隔離、**レイヤー完全性**（黒芯ピクセル、切り口の残り縁、露出帯の補完）を自動チェックし、**18 項目の失敗回避ガイド** を収録。 |

## クイックスタート

```bash
git clone https://github.com/jeffstudio-dev/Jeff-live2d.git
cd Jeff-live2d
npm install
npm run dev
```

ブラウザで `http://127.0.0.1:5173/?lang=ja` を開きます。

### 静的ビルド ＆ デプロイ

```bash
npm run build
```

相対パス設定（`base: './'`）で `dist/` に出力されるため、GitHub Pages・Vercel・Cloudflare Pages などの静的ホスティングへそのまま配置できます。`main` ブランチへのプッシュ時は [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) により GitHub Pages へ自動公開されます。

## ショートカット ＆ ビューポート操作

| 操作 / キー | 機能 |
|---|---|
| `Space` | 再生 / 一時停止 |
| `C 長押し` | 元の静止画イラスト（`00_master.png`）と比較 |
| `マウスホイール` | カーソル中心で拡大・縮小（`50%〜400%`） |
| `ドラッグ` *(拡大時)* | 拡大ビューをパン移動 |
| `ダブルクリック` | ズームを `100%` にリセット |
| `F` / `Esc` | 没入プレビューモード切替 / 終了 |

## 同梱 Agent Skill について

Photoshop や Live2D Cubism なしで新しいキャラクターを動かしたい場合、同梱の **[`jeff-live2d-skill`](.agents/skills/jeff-live2d-skill/SKILL.md)** を利用できます（`SKILL.md` を読める Agent、例えば Claude Code で動作）：
- **Nano Banana 3 透過レイヤー**：パーツの分解と補完描画はすべて Nano Banana 3 が透過背景で直接出力。Gemini API（`banana_generate.py`）または Google Flow 用プロンプト一覧（`--flow`）に対応。クロマキー不要。
- **キャラクターごとのレイヤー計画**：必要な数だけ分割し、生成前に物理の下書きを作って実際の変位から補完量を決定。
- **3 ラウンド検収**：静的レイヤー検収、モーション＆物理検収、美術最終チェック。毎ラウンド自動ゲートを実行し、そのまま使える再生成コマンド（`fix_suggestions.md`）を出力。
- **レイヤー完全性ゲート**（[`qa_layer_integrity.py`](.agents/skills/jeff-live2d-skill/scripts/qa_layer_integrity.py)）：黒芯ピクセル、孤立断片、直線マスク切り、露出帯内の残り縁・穴・重複線画。
- **モーション監査**（[`qa_motion_auditor.py`](.agents/skills/jeff-live2d-skill/scripts/qa_motion_auditor.py)）：エンジンの変形を再現。
- **[18 項目チェックリスト](.agents/skills/jeff-live2d-skill/references/pitfalls_and_qa_checklist.md)**。

静止画イラストを Agent に渡して `jeff-live2d-skill` を実行すると、`public/projects/<slug>/` に新規プロジェクトを生成し、`?project=<slug>` でローカルプレビューできます。公開するかどうかはご自身で判断してください。

## 動作要件

| 必要なもの | 用途 |
|---|---|
| WebGL2 対応のモダンブラウザ | ライブスタジオ表示 ＆ 60fps `.webm` 書き出し |
| Node.js 20 以上 | ローカル開発 ＆ ビルド |
| Python 3.9 以上、`pip install -r .agents/skills/jeff-live2d-skill/requirements.txt` *(任意)* | Skill で新キャラクターを制作する場合のみ（取り込み＆QA スクリプト、Windows / macOS / Linux 対応） |

<details>
<summary><b>リポジトリ構成</b></summary>

| パス | 内容 |
|---|---|
| `src/engine/webglEngine.ts` | ゼロ SDK WebGL2 レンダラー（C∞ スプライン流場、メッシュ変形、隔離胸部呼吸、まばたき、脈動発光、4 層 GPU シェーダー FX） |
| `src/ui/exporter.ts` | 60fps 見たまま `.webm` 録画・高解像度 PNG スナップショット（透過／背景合成対応）・JSON 書き出し |
| `src/i18n.ts` | `EN` / `中文` / `日本語` 3 言語ローカライズ定義（ブラウザ言語自動検出） |
| `src/main.ts` | ミニマル UI コントローラー、キャラクター切替、ズーム＆パン、レイヤー分解デモ |
| `public/projects/starlit-reaper/` | 専用の海辺背景付き 25 レイヤー SSR プロジェクト（*セレナ · 星夜の鎌姫*） |
| `public/projects/astral-cantor-v2/` | 完成品 20 レイヤー SSR デモプロジェクト（*ルシア · 星律の聖詠*） |
| `.agents/skills/jeff-live2d-skill/` | 再利用可能な Agent Skill：Nano Banana 3 生成スクリプト、レイヤー取り込み、完全性＆モーション QA、18 項目チェックリスト |
| `.github/workflows/deploy-pages.yml` | GitHub Pages 自動ビルド ＆ デプロイワークフロー |

</details>

## ライセンス

コード・シェーダー・エンジン・Agent Skill は [MIT License](LICENSE) の下で公開されています。Copyright (c) 2026 Jeff Studio.

<a id="support"></a>

## ☕ 作者を応援する

**Jeff Live 2d** が制作ワークフローやゲーム開発の役に立ったら、コーヒー 1 杯分の支援で **Jeff Studio** の今後のオープンソース開発を応援していただけると嬉しいです。

<a href="https://buymeacoffee.com/jeff.studio"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="40"></a>

[Buy Me a Coffee](https://buymeacoffee.com/jeff.studio) または中国本土向けの Alipay（支付宝）QR コードからご支援いただけます：

<img src="docs/support/alipay.png" alt="Alipay QR code" width="280">

支援は任意です。GitHub のスターや [Issue 報告](https://github.com/jeffstudio-dev/Jeff-live2d/issues)、SNS でのシェアも大きな励みになります。支援によって本プロジェクトのライセンスが変更されることはありません。

## Star 推移

<a href="https://www.star-history.com/#jeffstudio-dev/Jeff-live2d&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date&theme=dark">
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date">
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=jeffstudio-dev/Jeff-live2d&type=Date">
  </picture>
</a>

<a id="community"></a>

## 💬 コミュニティ

| WeChat · Jeff Studio ベータグループ | QQ グループ · Jeff Live 2d |
|---|---|
| WeChat で下の QR コードをスキャンして参加。 | 下の QR コードをスキャンするか、QQ で **`1129352023`** を検索してください。 |
| <a href="docs/community/wechat-group-20261209.png"><img src="docs/community/wechat-group-20261209.png" alt="Jeff Studio WeChat group QR code" width="280"></a> | <a href="docs/community/qq-group-live2d.jpg"><img src="docs/community/qq-group-live2d.jpg" alt="Jeff Live 2d QQ group QR code, group 1129352023" width="280"></a> |

WeChat の QR コードは **2026-12-16** まで有効です（WeChat の表示に準じます）。期限切れの場合は QQ グループ（**`1129352023`**）から最新の案内をご確認ください。

Jeff Studio のその他のオープンソースツール：[Jeff-FX-forge](https://github.com/jeffstudio-dev/Jeff-FX-forge) · [jeff-map-studio](https://github.com/jeffstudio-dev/jeff-map-studio) · [jeff-studio-scene](https://github.com/jeffstudio-dev/jeff-studio-scene)。
