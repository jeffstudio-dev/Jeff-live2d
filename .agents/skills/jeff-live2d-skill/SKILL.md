---
name: jeff-live2d-skill
description: >-
  把一张静态二次元立绘（或一段文字概念）做成 Jeff Live 2d 的零 SDK WebGL2 动态立绘（二游 SSR 动态立绘 / animated gacha splash art / Live2D-style still）。
  拆片与补画全部交给 Nano Banana 3（gemini-nano-banana-3，原生透明 PNG，不抠像），Agent 只负责下发拆件指令、制定物理规则与动效、执行至少 3 轮验收。
  出图有两条路：Agent 自己操作浏览器打开 Google Flow 出图（默认，用户只需在浏览器里登录 Google），或调用 Gemini API。全程由 Agent 自动执行，脚本在 Windows / macOS / Linux 上通用。
  Use whenever the user asks to create, re-split, re-rig or refine an animated Live2D-style still in this repository.
---

# Jeff Live 2d 动态立绘制作 Skill

把一张静态立绘做成可无缝循环的二游动态立绘。不需要 PSD、Live2D Cubism 或任何闭源 SDK。

## 分工原则（最重要）

| 角色 | 负责 | 不做 |
|---|---|---|
| **Nano Banana 3** | 生成原画（可选）、按拆件表**一次批量拆出全部透明底图层**、补画被遮挡区域、按验收意见返修 | — |
| **Agent（你）** | 动势分析、拆件规划（`layer_plan.json`）、**亲自操作浏览器在 Google Flow 里给 Banana 下发提示词、编辑、下载**（或调用 API）、导入与对齐、制定物理规则与动效参数、运行质检、写验收记录 | **不抠像、不手工切图、不用代码补画像素。**图层有问题就带返修意见让 Banana 重出 |
| **用户** | 提供原画或概念、在浏览器里保持 Google 账号登录、挑选原画、在第 3 轮美术终审时拍板 | 不需要手动出图、下载、搬文件或跑命令 |

脚本里只有“合成约束”类的像素操作：亚像素对齐、去除不可见的 alpha 噪点、边缘颜色外扩（防止 WebGL 采样出黑边），以及把闭眼层限制在两个眼眶椭圆内。这些都不算补画。

## 全程自动化原则

- **能自己做的都自己做。** 出图、编辑、下载、搬文件、导入、调参、质检、返修都由 Agent 完成，不把这些步骤交给用户。
- 只有三类事需要用户：在浏览器里登录 Google（Agent 不输入密码）、挑选原画、第 3 轮美术拍板。
- 出图默认走 **浏览器 + Google Flow**（见 [banana_prompts.md](./references/banana_prompts.md#5-agent-操作浏览器在-google-flow-出图默认)）。有 `GEMINI_API_KEY` 时也可以直接走 API，两条路用的提示词完全一样。

## 运行环境（跨平台）

- 所有路径都**相对仓库根目录**，用 `/` 分隔；Windows、macOS、Linux 通用。路径里有空格时要加引号。
- 脚本会自动定位仓库根目录。如需手动指定，可以传 `--root <路径>`，或设置环境变量 `JEFF_LIVE2D_ROOT`。
- 下文命令统一写作 `python`。macOS/Linux 上若没有该命令就用 `python3`；Windows 上也可以用 `py`。
- Python 依赖：`python -m pip install -r .agents/skills/jeff-live2d-skill/requirements.txt`（numpy、Pillow、opencv-python-headless）。
- API 出图需要 `GEMINI_API_KEY`（在 Google AI Studio 创建）：设为环境变量，或写进仓库根目录的 `.env`（`GEMINI_API_KEY=...`，该文件已被 git 忽略）。脚本不会打印或保存密钥，也不要把它写进其他文件或提交到仓库。
- 前端：`npm install && npm run dev`，然后打开 `http://127.0.0.1:5173/?project=<slug>`。

工作目录约定（`assets/` 已在 `.gitignore` 里，不会被提交）：

```text
assets/<slug>/master.png             原画（00_master）
assets/<slug>/layer_plan.json        拆件表 + 提示词要素 + 初始物理参数
assets/<slug>/raw/<layer_id>.png     Banana 出的透明层（raw/history/ 保存返修前的旧版）
assets/<slug>/qa/round-<n>/          每一轮的质检图和报告
assets/<slug>/review_log.md          验收记录（至少 3 轮）
assets/<slug>/snapshots/round-<n>/   每轮开始前的工程快照
public/projects/<slug>/              网页运行时读取的 project.json 与 layers/
```

## 参考文件

- [references/layer_planning.md](./references/layer_planning.md)：拆件规划（美术与 Live2D 角度），**写拆件表前必读**
- [references/banana_prompts.md](./references/banana_prompts.md)：Banana 提示词规则、API 与 Google Flow 操作、返修话术
- [references/physics_motion_guide.md](./references/physics_motion_guide.md)：物理模式选择、动效设计原则、参数速查
- [references/review_rounds.md](./references/review_rounds.md)：三轮验收的标准与 `qa` 配置
- [references/pitfalls_and_qa_checklist.md](./references/pitfalls_and_qa_checklist.md)：18 条实战避坑红线（**交付前逐条核对**）
- [templates/layer_plan.example.json](./templates/layer_plan.example.json)、[templates/review_log.md](./templates/review_log.md)

脚本（都在 `.agents/skills/jeff-live2d-skill/scripts/`）：

| 脚本 | 作用 |
|---|---|
| `banana_generate.py` | 按拆件表调用 Nano Banana 3 出透明层；`--flow` 生成 Google Flow 一次拆件指令 `flow_batch.md`（≤24 个部件，一条指令）和单层提示词清单 `flow_prompts.md`；`--fix` 带返修意见重出；`--candidate` 出候选原画 |
| `flow_collect.py` | 把浏览器刚从 Flow 下载的图转成 PNG，放进 `assets/<slug>/` 指定位置，并删掉下载目录里的原文件；`--require-alpha` 拒收不透明的图层 |
| `layer_ingest.py` | 校验透明通道、自动对齐、边缘处理，生成 `project.json`，输出第 1 轮静态质检，并自动运行图层完整性检查 |
| `qa_layer_integrity.py` | 图层完整性检查 S1–S6：黑芯像素、孤立碎片、矩形直线切口、检测带补画覆盖（残边、空洞、重复轮廓）、边缘底色、配饰跟随；输出叠加诊断图和可以直接执行的返修命令 |
| `qa_motion_auditor.py` | 第 2、3 轮动态质检（A–F 阻断门控 + G 美术提示，并附带 S1–S6），输出局部放大图、整圈动作条和裂缝位置图 |
| `snapshot_project.py` | 每轮开始前保存工程快照，改坏了可以 `--restore` |

---

## 制作流程

### 阶段 0：动势分析（美术简报）

先看原画，不急着拆。用几句话写进 `layer_plan.json` 的 `art` 字段：

1. **视觉焦点**：通常是脸和眼睛。焦点区域只做微动（眨眼、眸光），不能变形。
2. **主动作和次级动作**：主动作一般是呼吸、头发和披风大摆；次级动作是发梢、丝带尾端、裙摆边、饰品晃动。
3. **风向和力度**：全图统一一个风向（`windDirectionDeg`）。头发、丝带、披风都顺着同一个方向摆，否则会显得乱。
4. **循环时长**：5–8 秒为宜，记作 `loopDuration`。所有周期都必须是它的整数分之一。
5. **气质**：静谧角色动作慢、幅度小；战斗角色可以稍快稍大，但身体依然不能晃。
6. **画风锁定**：用一句话概括线条、上色和光影的特点，写进 `art.styleLock`。每次出图都会带上这句话，防止画风漂移。

### 阶段 1：原画准备（`assets/<slug>/master.png`）

- 取一个纯 ASCII 的 `<slug>`，比如 `starlit-reaper`。
- **原画默认是透明底的角色立绘**，不带场景背景。
- **专属背景**：每个角色最好配一张专属背景。在 Flow 里用 Nano Banana 3 新生成一张 16:9 的场景图（写明 no people / no text，画面中间留空、配色贴合角色），存 `assets/<slug>/bg/`，缩放裁切到画布尺寸后放进 `layers/00_bg_<名字>.jpg`，作为图层栈第一层、`role: "background"`、`zDepth: -0.35`、不摆动。界面会自动出现“专属背景”按钮并默认显示；没有专属背景的角色默认透明棋盘，另有纯白、纯黑可选。
- **按角色设滑块初始值**：`project.json` 的 `defaults: { windScale, chestScale }`（1 = 100%）。
- **纵深靠角色自己**：武器、伸出的手、甩出的腿朝镜头方向做强透视（近端巨大、远端变小），头发和飘带向后拖。这些部件拆层后用不同的 `zDepth` 做视差，纵深感比画面虚化强得多。
- **用户提供原画**：复制到 `assets/<slug>/master.png`。分辨率建议不低于 2K，比例与成片一致（默认 16:9）。
- **只有文字概念**：先参考仓库里已有角色的画风和构图，再写 3–4 套方案（武器和配色要各不相同）（`assets/<slug>/concepts.json`），用 `--master-prompt "<概念>" --dry-run` 拼出完整提示词，然后：
  - **默认**：Agent 操作浏览器，在 Google Flow 底部的直接生成栏里提交（提示词原样使用、不消耗点数、每次可出 x2），下载后用 `flow_collect.py --to master_candidates/<名称>.png --require-alpha` 收进来；
  - **有 API 密钥**：`banana_generate.py --slug <slug> --candidate <名称> --master-prompt "<概念>"`。
- **Agent 先自检再给用户挑**：逐张检查景深分层、眼睛是否被挡、肢体是否被裁、有没有画进粒子水花。不合格的在 Flow 里用 Edit 修（保持角色不变，只改问题），修好后再一起发给用户挑选。用户选定后复制成 `master.png`。
  脚本会自动追加构图要求：头发、丝带和武器四周留出余量；眼睛不被遮挡；不要动态模糊；不要画进粒子和光束（这些由引擎程序化生成）。
- 不合格的原画先让 Banana 修，不要硬拆。常见问题：眼睛被刘海挡住、肢体被画面裁切、背景特效和角色糊在一起。

### 阶段 2：拆件规划（`assets/<slug>/layer_plan.json`）

从 [templates/layer_plan.example.json](./templates/layer_plan.example.json) 复制一份开始写，**写之前先读 [layer_planning.md](./references/layer_planning.md)**。

- **拆件表固定不超过 24 个部件**（不含背景层）。Flow Agent 一条指令最多出 24 张，全部部件要在**一条指令里一次拆完**，不分批。
  拆分原则是“动法不同就分层，会露出底下东西的也要分层”，在 24 个以内按动效价值分配：
  - 刘海分 2–3 缕，左右鬓角各一层；
  - 双马尾每边一层，发带单独一层；
  - 会单独动的肢体（如弯曲摆动的腿）、手、武器、丝带各自独立；
  - 发光部分做 `glow` 层。
  - 超过 24 个时先合并：同一个刚体道具上的发光合成一层、动法相同且相邻的发束合成一层、几乎不动的小配饰并进宿主层。
- 每层要写清楚：
  - `part`：只保留什么；
  - `remove`：不要什么；
  - `fillUnder`：被遮住、需要补画的区域；
  - `underlapPx`：往遮挡物下面多延伸多少像素，取该层最大位移的 1.5 倍；
  - `references`：需要参照的相邻层；
  - `physics`：初始物理参数。
- 数组顺序就是渲染顺序（从后往前）。`id` 用“两位深度组号 + 字母 + 英文名”，比如 `08b_bang_left`。
- 被参照的层要排在前面，脚本按数组顺序出图。
- **先定动作，再出图。** 拆件表里每层都要写好物理草案（`physics`）。补画量由动作决定：`underlapPx` 至少取该层上方部件相对它的最大位移 × 1.5，估算公式见 [physics_motion_guide.md](./references/physics_motion_guide.md#5-位移预算决定补画量)。第一次导入后，脚本会按真实位移逐像素复核。
- **四条补画原则**（详见 [layer_planning.md](./references/layer_planning.md#3-补画underlap规则)）：
  1. **整件画全**：下层要画成完整的物件，不能沿上层轮廓切开；
  2. **投影归属**：会动的部件投在别处的阴影，要么跟着它画进自己的层，要么在下层删掉；
  3. **关节切口藏在衣物下**：转动只发生在解剖关节处，切口要藏在不透明的衣物或包边下面；
  4. **配饰跟随宿主**：袜带、发卡、扣件这类挂在会动部件上的配饰，要用和宿主完全相同的绑定参数。

### 阶段 3：Banana 出图

两种方式任选，两边用的提示词完全一样：

```bash
# A. 默认：Agent 操作浏览器在 Google Flow 里出图
#    生成一次拆件指令 assets/<slug>/flow_batch.md（编号对照表 + 一条指令，最多 24 个部件，超过会报错）。
#    Agent 打开 Flow 输入栏的 Flow Agent 开关，附上未改动的 master_ref.png，一条指令一次拆出全部部件并补画，
#    不分批，也不要一层一层地提交；下载后按编号收进 raw/（--require-alpha 会拒收没有透明通道的图）
python .agents/skills/jeff-live2d-skill/scripts/banana_generate.py --slug <slug> --flow
python .agents/skills/jeff-live2d-skill/scripts/flow_collect.py --slug <slug> --to raw/<id>.png --require-alpha

# B. 有 GEMINI_API_KEY 时：API 直出
python .agents/skills/jeff-live2d-skill/scripts/banana_generate.py --slug <slug>
```

- **默认一次批量拆完**：Nano Banana 3 能在一条指令里把原画拆成全部图层并补画被挡住的部分。拆件表不超过 24 个部件，一条指令一次拆完，不分批；个别层不合格再用单层 Edit 返修。
- **Nano Banana 3 配额不够时停下等重置，不降级模型**，也不要替用户选 Flow 给出的降级选项。
- 除背景层外，所有层都用 `background: transparent` 直接出 RGBA PNG。**不使用绿幕，不抠像。**
- 出图失败或被安全过滤拦下时，脚本会继续出其余层，最后列出失败的层。用 `--only <id...>` 补出即可。
- 提示词里不要出现 “checkerboard / white background / solid background” 这类词，即使是否定句，也可能让模型画出背景。

### 阶段 4：导入 + 第 1 轮验收（拆件静态验收）

```bash
python .agents/skills/jeff-live2d-skill/scripts/snapshot_project.py --slug <slug> --round 1   # 首次导入前可跳过
python .agents/skills/jeff-live2d-skill/scripts/layer_ingest.py --slug <slug> --round 1
```

导入脚本会自动运行图层完整性检查。打开 `assets/<slug>/qa/round-1/` 下的这几份文件逐项看，标准见 [review_rounds.md](./references/review_rounds.md#第-1-轮拆件静态验收)：
- `qa_static_sheet.png`：质检总图；
- `static_report.md`：静态报告；
- `integrity_overlay.png`：完整性叠加诊断图。

逐项检查：
- 合成误差 MAE 低于 12；
- 每层都有透明通道，对齐偏移在可自动修正的范围内，没有画风或颜色漂移；
- **S1 黑芯像素为 0**（RGB 被清零但 alpha 保留的像素，会变成黑线和裂缝）；
- **S2 没有孤立碎片，S3 没有矩形直线切口**；
- **S4 检测带补画覆盖**：每个部件按“相对下方部件的真实位移 × 1.5”算出检测带，带内下层不能有半透明残边（白色重影或黑线）、不能有和上层形状一样的空洞（裂缝）、不能有上层轮廓的副本（残影）；
- 没有混入别的部件；闭眼层只包含眼部。

不通过时，`fix_suggestions.md` 里已经为每个出问题的下层写好了 Banana 返修命令，直接执行即可，然后重新导入，直到脚本退出码为 0：

```bash
python .agents/skills/jeff-live2d-skill/scripts/banana_generate.py --slug <slug> --only <id...> --fix "<返修意见，可直接复制 fix_suggestions.md>"
python .agents/skills/jeff-live2d-skill/scripts/layer_ingest.py --slug <slug> --round 1
```

### 阶段 5：物理与动效设计

按 [physics_motion_guide.md](./references/physics_motion_guide.md) 在 `public/projects/<slug>/project.json` 里调参。从第一次导入起，这份文件就是物理参数的唯一来源，重新导入时会保留你调好的参数。

- **身体不晃**：关闭镜头运动、视差和整体漂浮；头部倾斜不超过 1.5°。
- **头和闭眼层锁死**：两层都用 `rigid`，锚点、摆角、相位、`motion` 完全一致。
- **按形态选模式**：
  - 宽大的后发和披纱用 `strand_flow`；
  - U 形弯折的马尾和飘带用 `spline_flow`；
  - 垂直下垂的刘海、丝带和裙摆用 `linear`；
  - 头、身体、武器用 `rigid`。
- **跟随与重叠**：同一束头发从根到梢相位依次滞后；相邻几缕错开相位；越重的部件周期越长、幅度越小。
- **胸部呼吸**：用局部高斯 `chestBounce`，`breathSwell` 设为 0，半径不能扩散到肩膀。
- 在网页里用滑块、Pin、权重涂抹（`W`）、网格显示（`M`）实时调参，满意后从“工程与导出”导出 JSON，覆盖 `project.json`。

### 阶段 6：第 2 轮验收（动态验收）

```bash
python .agents/skills/jeff-live2d-skill/scripts/snapshot_project.py --slug <slug> --round 2
python .agents/skills/jeff-live2d-skill/scripts/qa_motion_auditor.py --slug <slug> --round 2
```

A–F 门控必须全部通过：

| 门控 | 检查内容 |
|---|---|
| A | 网格不折叠、拉伸在范围内 |
| B | 无缝循环 |
| C | 眨眼锁定 |
| D | 配饰无残影 |
| E | 运动时内部不开裂、不露洞 |
| F | 呼吸不牵动肩膀 |
| S1–S4 | 图层完整性复查：调完物理后位移变了，检测带也跟着变，所以要重新验证 |

然后看 `motion_zones.png`（峰值相位的 2.5 倍局部图，透明棋盘和纯白背景各一张）、`motion_cracks.png` 和 `integrity_overlay.png`。同时在浏览器里实际播放两整圈，并检查：

- 眨眼峰值帧；
- 纯白背景下的边缘；
- 逐层隐藏后有没有残影。

失败项按原因分两类处理：
- **素材问题**（底下补得不够、残影）：让 Banana 返修。
- **物理问题**（折叠、过度拉伸、开裂）：调参数。

处理完重跑质检，直到通过。

### 阶段 7：第 3 轮验收（美术终审）

```bash
python .agents/skills/jeff-live2d-skill/scripts/snapshot_project.py --slug <slug> --round 3
python .agents/skills/jeff-live2d-skill/scripts/qa_motion_auditor.py --slug <slug> --round 3
```

在质检全部通过的前提下，从美术角度逐项打分（标准见 [review_rounds.md](./references/review_rounds.md#第-3-轮美术终审)）：

- 节奏层次和重量感；
- 跟随动作是否成立；
- 风向是否统一；
- 视觉焦点是否稳定；
- 循环接缝是否自然；
- 原画还原度（长按 `C` 对比原画）；
- 特效会不会抢戏；
- 缩略图尺寸下是否依然好看。

任何一项不合格，就回到对应阶段修改，然后再走一遍第 2、3 轮。最后请用户确认。

### 阶段 8：本地交付

- 交付内容：本地预览地址 `http://127.0.0.1:5173/?project=<slug>`、`public/projects/<slug>/`、三轮质检报告、`review_log.md`。需要的话，再从“工程与导出”导出 `.webm` 循环视频和高清 `.png`。
- 新角色默认不在角色下拉框里，用 `?project=<slug>` 打开即可。只有用户要求时，才把它加进 `src/main.ts` 的 `CHARACTER_ROSTER` 和 `index.html` 的下拉框。
- **流程到此结束，不做发布。** 不要 commit、push，也不要部署到 GitHub Pages 或其他线上平台，除非用户明确另行要求。

---

## 验收循环规则

1. **至少 3 轮**：第 1 轮拆件静态验收、第 2 轮动态验收、第 3 轮美术终审。每轮都要“发现问题 → 修改 → 重跑脚本确认”，形成闭环。
2. 每一轮开始前先存快照（`snapshot_project.py`），改坏了可以 `--restore`。
3. 每一轮都写进 `assets/<slug>/review_log.md`（模板见 [templates/review_log.md](./templates/review_log.md)）：发现了什么问题、怎么修的、复查结果如何。
4. 还有阻断项没解决，就不能进入下一轮；第 3 轮发现的问题也要回到前面的轮次重新验证。
5. 交付前逐条核对 [pitfalls_and_qa_checklist.md](./references/pitfalls_and_qa_checklist.md) 的 18 条红线。

## 禁止事项

- 不抠绿幕，不用代码切图或补画像素。素材问题一律让 Banana 返修。
- 不让角色整体漂浮或晃动，不开镜头摇移，不用 `breathSwell` 做“气球胸”。
- 刘海、发卡、眼睛不能和其他部件共用一层。
- 不能少于 3 轮验收就交付；不能在质检失败时交付。
- 不提交、不推送、不发布到线上。
