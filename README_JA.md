<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**素の TypeScript で構築したゼロ SDK・WebGL2 立ち絵アニメーションエンジン。**<br>
PSD 不要、Live2D Cubism 不要、クローズド SDK 不要。41 レイヤー構成の透過 SSR 立ち絵をブラウザ上で 60 FPS リアルタイム駆動し、C∞ 滑らかシルク流場変形、精密まばたき、ミニマル・ズームビューポート、背景切替対応 60fps シームレス動画出力、さらに 14 の品質チェック指針＆5 ゲート自動監査付き Antigravity Skill まで同梱しています。

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20%E4%BD%9C%E8%80%85%E3%82%92%E5%BF%9C%E6%8F%B4-d9f45f?style=for-the-badge" alt="☕ 作者を応援" height="32"></a>

[English](README.md) | [简体中文](README_CN.md) | **日本語**

[![ライブデモ](https://img.shields.io/badge/%E3%83%A9%E3%82%A4%E3%83%96%E3%83%87%E3%83%A2-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![Bilibili デモ動画](https://img.shields.io/badge/Bilibili-%E3%83%87%E3%83%A2%E5%8B%95%E7%94%BB-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/WeChat%20group-07C160?logo=wechat&logoColor=white" alt="WeChat group" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%20Group-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ Group 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-%E3%82%BC%E3%83%ADSDK-38bdf8)](#主な機能)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Antigravity Skill](https://img.shields.io/badge/Antigravity%20Skill-jeff--live2d--skill-a855f7)](.agents/skills/jeff-live2d-skill/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d ライブプレビュー — 蒼穹の槍騎士 41層透過 SSR 立ち絵" width="100%">
</a>

</div>

---

## ライブデモ

インストール不要で、モダンブラウザからそのまま 60 FPS の動作を体験できます：

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- ブラウザ言語を自動検出し、左上の **`EN` | `中文` | `日本語`** からいつでも即座に切り替え可能です（`?lang=ja` で日本語直リンクも可能）。
- 左上のキャラクター切替ドロップダウンから 2 体の完成品 SSR キャラクターを体験できます：
  - **⚡ 蒼穹の槍騎士 (`azure-valkyrie`, 41 層透過)** — 継ぎ目ゼロの一体ツインテール＆リボン、槍と腕の連動スイング、曲げ脚の自然なスイング、魔導ルーン脈動発光を備えた背景透過 SSR。
  - **✨ 星律大聖堂 (`astral-cantor-v2`, 20 層フルシーン)** — 大聖堂背景・透過ベール・多層前髪・天球儀の杖を備えた SSR。
- マウスホイールでカーソル中心に **50%〜400% ズーム**、拡大時ドラッグ移動、**`F`** キーで没入フルスクリーン表示、背景（透過/海空/夕暮れ/ダーク/白/カスタム画像）の即時切替、**レイヤー分解** によるパーツ確認が可能です。

## 主な機能

| 機能 | 概要 |
|---|---|
| **ゼロ SDK WebGL2 メッシュエンジン** | 依存関係なしの TypeScript + WebGL2 実装（約 25 kB gzip）。各レイヤーに三角メッシュを自動生成し 60 FPS で滑らかに変形。 |
| **C∞ 滑らかシルク流場** | 単一支点アンカーの大域的滑らか変形により、ツインテールや U 字カーブのリボンでもメッシュ反転・ギザギザ破綻ゼロ（`total_flips = 0`）を実現。 |
| **マルチ物理変形モード** | **スプライン流場 (`spline_flow`)**、**髪束ウェーブ (`strand_flow`)**、**リニア布地 (`linear`)**、**剛体ピボット (`rigid`)** を組み合わせ、顔・武器・四肢を破綻なく連動。 |
| **精密まばたき ＆ 隔離胸部呼吸** | 両目のみを局所パッチで分離し眉や頬の歪みゼロを実現。胸部呼吸の 2D ガウス核を肩から完全隔離（肩変位 `0.0000px`）し、風力・速度・呼吸幅をリアルタイム調整可能。 |
| **プロシージャル GPU エフェクト ＆ 脈動発光** | ゴッドレイ、ボケ、浮遊星屑、武器色適応グレア掃光（氷青／暖金）に加え、ルーン・宝石・瞳ハイライトの脈動発光レイヤーを搭載。 |
| **ミニマルビューポート ＆ 見たまま出力** | 50%〜400% ホイールズーム＆パン、没入モード（`F`）、背景自由切替、表示中の背景（または透過）そのままの 60fps `.webm` ループ録画・高解像度 PNG 保存に対応。 |
| **再利用可能な Antigravity Skill ＋ 5 ゲート監査** | `.agents/skills/jeff-live2d-skill/` を同梱。**14 項目の失敗回避ガイド** と **5 ゲート自動モーション監査 (`qa_motion_auditor.py`)** により、1 枚の静止イラストから高品質な立ち絵プロジェクトを生成できます。 |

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

## 同梱 Antigravity Skill について

Photoshop や Live2D Cubism なしで新しいキャラクターを動かしたい場合、同梱の **[`jeff-live2d-skill`](.agents/skills/jeff-live2d-skill/SKILL.md)** Skill をそのまま利用できます：
- レイヤー分解プロンプト＆透過処理パイプライン（`layer_pipeline.py`）
- **[14 項目のビジュアル QA チェックリスト](.agents/skills/jeff-live2d-skill/references/pitfalls_and_qa_checklist.md)**（U 字反転防止、3 層交差四肢深度、白ゴースト除去、肩の呼吸ひび割れ防止など）
- **5 ゲート自動モーション監査スクリプト**（[`qa_motion_auditor.py`](.agents/skills/jeff-live2d-skill/scripts/qa_motion_auditor.py)）

静止画イラストを Antigravity に渡して `jeff-live2d-skill` を実行すると、`public/projects/<slug>/` 配下に新しいプロジェクトを自動生成し、`?project=<slug>` で即座にプレビューできます。

## 動作要件

| 必要なもの | 用途 |
|---|---|
| WebGL2 対応のモダンブラウザ | ライブスタジオ表示 ＆ 60fps `.webm` 書き出し |
| Node.js 20 以上 | ローカル開発 ＆ ビルド |
| Python 3 + OpenCV / Pillow / NumPy *(任意)* | 新規イラスト向けに Skill の透過処理＆5 ゲート QA パイプラインを実行する場合のみ |

<details>
<summary><b>リポジトリ構成</b></summary>

| パス | 内容 |
|---|---|
| `src/engine/webglEngine.ts` | ゼロ SDK WebGL2 レンダラー（C∞ スプライン流場、メッシュ変形、隔離胸部呼吸、まばたき、脈動発光、4 層 GPU シェーダー FX） |
| `src/ui/exporter.ts` | 60fps 見たまま `.webm` 録画・高解像度 PNG スナップショット（透過／背景合成対応）・JSON 書き出し |
| `src/i18n.ts` | `EN` / `中文` / `日本語` 3 言語ローカライズ定義（ブラウザ言語自動検出） |
| `src/main.ts` | ミニマル UI コントローラー、キャラクター切替、ズーム＆パン、レイヤー分解デモ |
| `public/projects/azure-valkyrie/` | 完成品 41 レイヤー透過 SSR プロジェクト（*蒼穹の槍騎士 · クリスタルランス*） |
| `public/projects/astral-cantor-v2/` | 完成品 20 レイヤー SSR デモプロジェクト（*星律大聖堂 · 銀髪の星詠み*） |
| `.agents/skills/jeff-live2d-skill/` | 再利用可能な Antigravity Skill・プロンプト集・14 項目 QA チェックリスト・Python 処理＆監査スクリプト |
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
