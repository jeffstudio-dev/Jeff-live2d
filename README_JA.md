<div align="center">

<img alt="Jeff Live 2d logo" src="./docs/brand/logo.svg" width="96" height="96">

# Jeff Live 2d

**素の TypeScript で構築したゼロ SDK・WebGL2 立ち絵アニメーションエンジン。**<br>
PSD 不要、Live2D Cubism 不要、クローズド SDK 不要。20 レイヤー構成の SSR 立ち絵をブラウザ上で 60 FPS リアルタイム駆動し、Pin ＆ ウェイトペイント、プロシージャル GPU シェーダー、60fps シームレス動画出力、さらに再利用可能な Antigravity Skill まで同梱しています。

<a href="#support"><img src="https://img.shields.io/badge/%E2%98%95%20%E4%BD%9C%E8%80%85%E3%82%92%E5%BF%9C%E6%8F%B4-d9f45f?style=for-the-badge" alt="☕ 作者を応援" height="32"></a>

[English](README.md) | [简体中文](README_CN.md) | **日本語**

[![ライブデモ](https://img.shields.io/badge/%E3%83%A9%E3%82%A4%E3%83%96%E3%83%87%E3%83%A2-60fps%20WebGL2-d9f45f)](https://jeffstudio-dev.github.io/Jeff-live2d/) [![Bilibili デモ動画](https://img.shields.io/badge/Bilibili-%E3%83%87%E3%83%A2%E5%8B%95%E7%94%BB-FB7299?logo=bilibili&logoColor=white)](https://www.bilibili.com/video/BV1EMCLzNEXu/) <a href="#community"><img src="https://img.shields.io/badge/WeChat%20group-07C160?logo=wechat&logoColor=white" alt="WeChat group" height="20"></a> <a href="#community"><img src="https://img.shields.io/badge/QQ%20Group-1129352023-12B7F5?logo=tencentqq&logoColor=white" alt="QQ Group 1129352023" height="20"></a>

[![GitHub stars](https://img.shields.io/github/stars/jeffstudio-dev/Jeff-live2d)](https://github.com/jeffstudio-dev/Jeff-live2d/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![WebGL2 Zero-SDK](https://img.shields.io/badge/WebGL2-%E3%82%BC%E3%83%ADSDK-38bdf8)](#主な機能)
[![TypeScript ~25kB gzip](https://img.shields.io/badge/TypeScript-~25kB%20gzip-3178c6?logo=typescript&logoColor=white)](src/engine/webglEngine.ts)
[![Antigravity Skill](https://img.shields.io/badge/Antigravity%20Skill-gacha--live2d--still-a855f7)](.agents/skills/gacha-live2d-still/SKILL.md)

<br>

<a href="https://jeffstudio-dev.github.io/Jeff-live2d/">
  <img src="./docs/preview.png" alt="Jeff Live 2d ライブプレビュー — 星律大聖堂 SSR 立ち絵" width="100%">
</a>

</div>

---

## ライブデモ

インストール不要で、モダンブラウザからそのまま 60 FPS の動作を体験できます：

👉 **[https://jeffstudio-dev.github.io/Jeff-live2d/](https://jeffstudio-dev.github.io/Jeff-live2d/)**

- 初期表示は **English**。左上のツールバーから **`EN` | `中文` | `日本語`** をいつでも即座に切り替え可能です（`?lang=ja` で日本語直リンクも可能）。
- キャンバス上の **オレンジ色の Pin** をドラッグして揺れの支点を調整、`W` キーでウェイトペイント、`M` キーで 2D Spine 三角メッシュ表示、**レイヤー分解** で 20 枚の透過パーツ構成を確認できます。

## 主な機能

| 機能 | 概要 |
|---|---|
| **ゼロ SDK WebGL2 メッシュエンジン** | 依存関係なしの TypeScript + WebGL2 実装（約 25 kB gzip）。各レイヤーに三角メッシュを自動生成し 60 FPS で滑らかに変形。 |
| **Pin ギズモ ＆ ウェイトペイント** | ビューポート上で支点・方向ピンを直感的にドラッグ編集。`W` キーで緑色ヒートマップ表示のウェイトブラシを起動し、揺れ幅を自在に塗分け。 |
| **3 種類の物理変形モード** | **髪束ウェーブ (`strand_flow`)** 伸縮を防ぐ法線方向ウェーブ＋弧長補正、**リニア布地 (`linear`)** リボン・スカート揺れ、**剛体ピボット (`rigid`)** 顔・頭部の無変形固定。 |
| **精密まばたき ＆ 胸部ローカル呼吸** | 両目のみを局所パッチで分離し、眉や頬の歪みゼロで自然なまばたきを実現。2D ガウス関数による胸部呼吸・弾性揺れは胸元リボンと同期。 |
| **4 層プロシージャル GPU エフェクト** | 大聖堂ゴッドレイ、暖色ゴールドボケ、浮遊する星屑、杖グレア掃光に加え、ガチャ風の **SSR 登場演出** を内蔵。 |
| **60fps シームレス出力 ＆ 品質検証** | 整数周期設計による完全ループ 6 秒 `.webm` 動画録画、高解像度 PNG 保存、`project.json` 入出力、**レイヤー分解**・**静止比較 (`C`)**・**白背景アルファ確認** を完備。 |
| **再利用可能な Antigravity Skill** | `.agents/skills/gacha-live2d-still/` を同梱。1 枚の静止イラストからパーツ分解・品質チェック・`project.json` 生成まで自動化できます。 |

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

## キーボードショートカット

| キー | 操作 |
|---|---|
| `Space` | 再生 / 一時停止 |
| `C 長押し` | 元の静止画イラスト（`00_master.png`）と比較 |
| `G` | Pin ギズモ表示切替 |
| `M` | 2D Spine 三角メッシュワイヤーフレーム表示切替 |
| `W` | ウェイトペイントブラシ切替（左ドラッグ塗る / 右ドラッグ消去） |

## 同梱 Antigravity Skill について

Photoshop や Live2D Cubism なしで新しいキャラクターを動かしたい場合、同梱の **[`gacha-live2d-still`](.agents/skills/gacha-live2d-still/SKILL.md)** Skill をそのまま利用できます。静止画イラストを Antigravity に渡して `gacha-live2d-still` を実行すると、`public/projects/<slug>/` 配下に新しいプロジェクトを自動生成し、`?project=<slug>` で即座にプレビューできます。

## 動作要件

| 必要なもの | 用途 |
|---|---|
| WebGL2 対応のモダンブラウザ | ライブスタジオ表示 ＆ 60fps `.webm` 書き出し |
| Node.js 20 以上 | ローカル開発 ＆ ビルド |
| Python 3 + Pillow / NumPy *(任意)* | 新規イラスト向けに Skill の透過処理パイプラインを実行する場合のみ |

<details>
<summary><b>リポジトリ構成</b></summary>

| パス | 内容 |
|---|---|
| `src/engine/webglEngine.ts` | ゼロ SDK WebGL2 レンダラー（メッシュ変形、胸部呼吸、まばたき、GPU シェーダー FX） |
| `src/engine/presets.ts` | 部位別リグプリセット（髪・スカート・リボン・胴体・頭部・武器・背景） |
| `src/ui/overlay.ts` | Pin ギズモ ＆ ウェイトブラシ用オーバーレイ |
| `src/ui/exporter.ts` | 60fps シームレス `.webm` 録画・PNG スナップショット・JSON 書き出し |
| `src/i18n.ts` | `EN` / `中文` / `日本語` 3 言語ローカライズ定義 |
| `src/main.ts` | スタジオ UI コントローラー、インスペクター、レイヤー分解デモ |
| `public/projects/astral-cantor-v2/` | 完成品 20 レイヤー SSR デモプロジェクト（*星律大聖堂 · 銀髪の星詠み*） |
| `.agents/skills/gacha-live2d-still/` | 再利用可能な Antigravity Skill・プロンプト集・QA チェックリスト・Python 処理スクリプト |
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
| <a href="docs/community/wechat-group-20261209.png"><img src="docs/community/wechat-group-20261209.png" alt="Jeff Studio WeChat group QR code" width="280"></a> | <a href="docs/community/qq-group-live2d.jpg"><img src="docs/community/qq-group-live2d.jpg" alt="Jeff Live 2d QQ group QR code, 1129352023" width="280"></a> |

WeChat の QR コードは **2026-12-16** まで有効です（WeChat の表示に準じます）。期限切れの場合は QQ グループ（**`1129352023`**）から最新の案内をご確認ください。

Jeff Studio のその他のオープンソースツール：[Jeff-FX-forge](https://github.com/jeffstudio-dev/Jeff-FX-forge) · [jeff-map-studio](https://github.com/jeffstudio-dev/jeff-map-studio) · [jeff-studio-scene](https://github.com/jeffstudio-dev/jeff-studio-scene)。
