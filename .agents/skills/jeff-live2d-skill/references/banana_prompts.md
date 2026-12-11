# Nano Banana 3 出图：提示词、浏览器操作 Google Flow 与 API

所有拆片和补画都由 Nano Banana 3（模型 ID `gemini-nano-banana-3`）完成。它可以**直接输出带 alpha 通道的透明 PNG**，所以流程里不再使用绿幕抠像。

`banana_generate.py` 根据 `layer_plan.json` 自动拼装提示词。API 直出和 Google Flow 手动操作用的是同一份文本。本文说明提示词的结构，方便你写拆件表和返修意见。

## 1. 接口要点（Gemini API）

| 项目 | 取值 |
|---|---|
| 接口 | `POST https://generativelanguage.googleapis.com/v1beta/interactions` |
| 请求头 | `x-goog-api-key: $GEMINI_API_KEY`、`Api-Revision: 2026-05-20` |
| 透明输出 | `response_format: {"type": "image", "background": "transparent", "mime_type": "image/png"}` |
| 背景层 | `background: "opaque"` |
| 分辨率 | `image_size`：`1K` / `2K` / `4K` / `8K`（8K 仅 Nano Banana 3 支持） |
| 比例 | `aspect_ratio`，比如 `16:9`，必须和原画一致 |
| 参考图 | `input` 里的 `{"type": "image", "mime_type": "image/png", "data": "<base64>"}`，最多 14 张 |

- 透明输出时 `mime_type` 不能设为 `image/jpeg`，否则接口会返回 400。
- 透明底图片更容易被安全过滤拦下。被拦时调整措辞后重试，不要改成绿幕。
- 模型名、接口地址、API 版本都可以用参数或环境变量覆盖（`--model`、`--endpoint`、`--api-revision`；或 `JEFF_BANANA_MODEL`、`JEFF_BANANA_ENDPOINT`、`JEFF_BANANA_API_REVISION`），这样 Google 改版时不用改代码。

## 2. 提示词结构

每一层的提示词由下面几段依次拼成：

1. **像素参照**：第一张图是原画，要求完全同框——不裁切、不缩放、不平移，线条、颜色、光影保持一致。
2. **只保留**：`part` 字段，写清楚要保留的部件。
3. **其他全透明**：除该部件外 alpha = 0。
4. **不要包含**：`remove` 字段，列出容易混进来的相邻部件。
5. **整件画全（每层固定附带）**：把部件画成完整的物件，它的边缘只能是自身的自然轮廓；不能沿上层部件的轮廓切开，也不能留下其他部件的半透明边、轮廓线或轮廓光。这是防止白色重影和裂缝的关键。
6. **删除投影**：`dropShadowsOf` 字段，列出会动的上层部件，比如 `["the left ribbon", "the side locks"]`。它们投在本层上的阴影要删掉。
7. **补画被遮挡区**：`fillUnder` 和 `underlapPx` 字段，说明往遮挡物底下多延伸多少像素，并且不能超出部件本身的轮廓。
8. **半透明材质**：`translucent: true` 时，保留材质本身的透明度，并且不要染上背后的颜色。
9. **参照层**：`references` 字段，说明这些内容已经在别的层里了，不要重复画，接缝要对齐。
10. **画风锁定**：`art.styleLock` 字段。
11. **返修意见**：`--fix` 参数传入的内容。脚本会把上一版作为最后一张参考图一起传过去。

写 `part`、`remove`、`fillUnder` 时要注意：

- 用**具体的外观词**描述，比如 `"the three thin forehead bang locks between the eyebrows, from the hairline down to the lash line"`，不要只写“刘海”。
- 写出**边界**：从哪里到哪里、以什么为界。例如“沿泳衣腿口的深色包边切开”。
- `remove` 里要列出容易混进来的东西：相邻发束、手、武器、飞散的粒子。
- 不要出现 `checkerboard`、`white background`、`solid background`、`green screen` 这类词，即使是否定句也不行，否则可能画出背景。脚本检测到这些词会给出警告。

## 3. 特殊层

| 类型 | `kind` | 要点 |
|---|---|---|
| 背景 | `background` | 完全移除角色和投影，补全背后的场景；不透明 |
| 闭眼 | `blink` | 参照原画和睁眼头脸层，只把两只眼睛改成闭眼，其余像素与头脸层一致；导入时会再限制到 `eyeEllipses` 范围内 |
| 发光 | `glow` | 只保留发光的高光部分，作为自发光叠加层；导入后默认 `add` 混合，并配合 `pulse` 做呼吸闪烁 |

## 4. 返修话术（`--fix`）

返修意见要写成**可以直接执行的指令**，并说明保留什么、改什么：

```bash
python .agents/skills/jeff-live2d-skill/scripts/banana_generate.py --slug <slug> --only 03a_hair_back_left \
  --fix "Keep everything else. Continue the hidden hair 36px further up underneath the shoulder, matching strand direction; remove the leftover outline of the shoulder."
```

**优先使用自动生成的返修命令。** `layer_ingest.py` 和 `qa_motion_auditor.py` 会在 `qa/round-<n>/fix_suggestions.md` 里，按门控 S1–S4 的检测结果为每个出问题的下层写好命令，内容包括：
- 被哪些上层部件遮挡；
- 要补画多少像素；
- 要删掉哪些残边、黑线、碎片或直线切口。

常用返修方向：

| 问题 | 返修意见要点 |
|---|---|
| 露底、开裂 | 被遮挡区往某个方向再补 N px，顺着发丝或布料走向画 |
| 残影、重影 | 删掉某个上层部件留下的轮廓，用该层自己的底色补干净 |
| 混入别的部件 | 删除某部件，只保留本层内容 |
| 画风或颜色漂移 | 严格匹配原画在该区域的颜色、线宽和阴影 |
| 对齐偏移过大 | 严格贴合原画位置，不缩放、不平移 |
| 半透明变成不透明 | 保留材质本身的透明度 |
| 闭眼层眉毛或刘海跟着变了 | 只改眼睛，眉毛、刘海、脸部轮廓和睁眼层逐像素一致 |

每次返修，旧版会自动移到 `raw/history/`，提示词和返修意见会记录到 `raw/<id>.json`，方便追溯。

## 5. Agent 操作浏览器在 Google Flow 出图（默认）

这一步由 **Agent 自己操作浏览器**完成，不交给用户。用户只需要在浏览器里登录 Google 账号；如果没登录，请用户登录，Agent 不输入密码。浏览器自动化工具（如 Claude in Chrome）都可以用。

**准备**
1. 打开 `https://labs.google/fx/tools/flow`（会跳到 `flow.google.com`）。
2. 每个角色新建一个独立项目（`New project`），不要混进用户已有的项目。
3. 在右侧 Agent 面板点齿轮 → `Image defaults`：模型 `Nano Banana 3`，比例按拆件表（默认 16:9），`Number of outputs` 选 x1，`Resolution` 选 2k，`Thinking level` 选 High。

**生成**
4. **优先用页面底部的直接生成栏**（`What do you want to create?`，旁边有 `Nano Banana 3 · 16:9 · x2` 设置按钮）：提示词原样使用，可以连续提交多条排队生成，每条出 x2 张备选。设置按钮里选 Nano Banana 3、2k、Thinking High。
   右侧 Agent 对话面板也能出图，但它会改写提示词，用时开头要加 `Generate one image with Nano Banana 3. Use this prompt exactly, without rewriting it:`。
   **注意**：项目打开时可能停在图片查看器里。这时直接打字会被当成快捷键（会切换筛选、折叠面板）。输入前先用 `find` 找到输入框，按引用点击，不要按坐标盲点。
5. 一张图大约 50 秒。生成期间可以去处理上一张的下载和自检。
6. **拆图层默认一次批量拆完（不要一层一层地拆）**：Nano Banana 3 可以在一条指令里把整张原画拆成多张独立图层。
   - 运行 `banana_generate.py --slug <slug> --flow`，会生成 `assets/<slug>/flow_batch.md`（编号对照表 + 一条拆件指令）和 `flow_batch.json`（编号 → 图层 id）。
   - 先把**未改动的原画**另存为 `master_ref.png` 上传进项目（在原画上做过 Edit 后，原画素材的“当前版本”会变成编辑结果，不能再拿来当参考）。
   - 打开输入栏的 `Flow Agent` 开关 → 用 `+` 附上 `master_ref.png` → 把一整批指令作为一行粘贴 → 回车。部件按 P01、P02… 编号，每张结果以编号命名，闭眼层写成“与睁眼头脸层相同，只把眼睛闭上”，放在同一批里一起出。
   - **Flow Agent 一次请求最多 24 张**，所以拆件表固定不超过 24 个部件，一条指令一次拆完，不分批（超过时脚本会报错，先合并部件）。
   - **Nano Banana 3 有每日配额**：额度不够时 Agent 会提示剩余张数和重置时间，并给出“只出前几张 / 换 Nano Banana 2.1 / 换 2 Lite”的选项。**不要擅自选，也不要降级模型**（画风和透明质量会和原画对不上）：停下来告诉用户，等配额重置后整批提交。
   - 下载后按编号对照表，用 `flow_collect.py --to raw/<id>.png --require-alpha` 收进来。
   - **结果在哪里**：Flow Agent 把每个部件做成**附上那张原画的新版本**，放在原画查看页右侧的历史栏里（每条提示词以 `P01:`、`P02:` 开头），个别部件可能单独出现在媒体列表里。下载方法：进原画查看页（`/edit/<原画 id>`），在历史栏点选某个版本 → 右上角下载 → `2K`。脚本定位时按 `.history-step` 里 `.prompt-text` 的编号前缀找；历史栏上下加些内边距，缩略图才能每次滚到同一位置。每张下载完马上按编号归档，下载文件名里没有编号。
   - **批量结果必须逐层核对**（实测 24 层里 4 层出错）：小部件可能被放大居中（头脸被放大约 4 倍）、左右部件出成同一边、极小部件（眼眸高光）几乎为空、手的位置偏移。用总览图和“叠层合成 vs 原画”并排图检查。返修时在历史栏选回**最早的原始版本**，再用单层 Edit，提示词里写明大小（“头在画面里很小，保持原尺寸原位置，不放大不居中”）和方位（“画面右侧、脸的右边”）。
   **单层补拆 / 返修**（批量结果里个别层不合格时才用）：点开原画进入查看页（`/edit/<原画 id>`）→ `Edit` → 在 `What do you want to change?` 里写“保持画布大小、构图、位置、比例完全不变（zero crop, zero zoom, zero shift），背景保持 TRUE TRANSPARENT，只保留某部件，其余擦成透明，被挡住的部分补画完整”。输出和原画同一画布，对齐准；在生成栏里被安全过滤拦下的部位（例如腿部）在 Edit 里通常能通过。结果作为原画的新版本出现在右侧历史栏，下载前先在历史栏选中该版本，再用查看器右上角的下载按钮选 `2K`。闭眼层单独补时，在睁眼头脸层的结果上 Edit“只把两只眼睛改成闭眼，其余逐像素不变”。
   也可以用底部直接生成栏逐条提交 `flow_prompts.md` 里的单行提示词（用 `+` → 搜 `master_ref` → `Add to prompt` 附上原画；**每次提交后附件会被清空**）。某条显示 “Failed / Sorry, this image failed to generate” 时（常见于腿、胸等部位被安全过滤），换更中性的描述，或改用上面的 Edit 方式。
7. **透明图层**：Flow 能直出真透明 PNG（已实测：下载即 RGBA，透明区 alpha=0，只有正常抗锯齿边是半透明）。提示词里要明确写 `with a TRUE TRANSPARENT background (PNG with alpha channel, no background at all)`。

**编辑（返修）**
8. 点开图片 → `Edit` → 在 `What do you want to change?` 里写返修意见。开头固定写“保持角色、脸、姿势、服装、线稿和构图完全不变”，再写要改的地方。多张图的编辑可以同时提交，并行生成。
9. 编辑结果会作为新版本出现在右侧的历史栏里。查看器顶部的缩略图条可以在不同图片之间切换；如果某个编辑结果不如原版，可以在历史栏里选回旧版本，再从旧版本继续编辑。
10. 某次生成长时间卡在 99%，就放弃这一版，用上一版或重新提交，不要一直等。

**下载与入库**
11. **下载一律用真实点击，并且间隔几秒。** 不要用脚本批量触发下载按钮：Chrome 会把它当成“自动下载多个文件”并拦截，之后这个网站的下载会一直被阻止，连真实点击也没用。被拦后只能由用户在地址栏右侧的下载拦截图标（或 Chrome 设置 → 隐私与安全 → 网站设置 → 自动下载）里允许 `flow.google.com`。
    下载：媒体列表每行的下载按钮下载的是该图的最新版本；查看器右上角的下载按钮下载当前选中的版本，菜单里选 `2K (Original size)`。4K/8K 是付费放大，不要点。不透明图下载为 JPG，透明图为 PNG，都会存到系统下载目录。
12. 每下载一张，立刻运行一次：
    ```bash
    python .agents/skills/jeff-live2d-skill/scripts/flow_collect.py --slug <slug> --to raw/<id>.png --require-alpha
    ```
    原画候选用 `--to master_candidates/<名称>.png`，同样加 `--require-alpha`（原画默认透明底）。脚本会转成 PNG、放到正确位置，并删掉下载目录里的原文件。
    每行的“Download batch”按钮会把 x2/x4 的几张打包成 zip，脚本直接读取压缩包，存成 `<名称>_1.png`、`<名称>_2.png`。
    **原画收进来后先查是否贴边**：画布四周 3px 内不能有 alpha > 128 的像素，否则武器尖、脚、发梢被切掉，后面无法摆动。贴边的图在 Flow 里点 Edit，写“Zoom the camera out by about 20% … must not touch any edge … Keep the background TRUE TRANSPARENT”，透明底会保留。
13. 运行 `layer_ingest.py`。没有透明通道的图会被拒收或标出来，这类图要在 Flow 里重新生成，**不要手工抠图**。

**景深的经验**：Nano Banana 3 画动漫风时倾向于整张都清晰，即使提示词写了 `f/1.2`、`extremely blurred`，焦外虚化也只能做到中等。所以“强景深”主要靠拆层：前景、中景、背景分成独立图层，用 `zDepth` 做视差，再配合引擎的 `fx.bokeh` 光斑。原画阶段只要求三个层次清楚分开，不必追求极强的虚化。

`--flow` 生成的 `flow_prompts.md` 就是 Agent 在 Flow 里逐条粘贴的清单：

```bash
python .agents/skills/jeff-live2d-skill/scripts/banana_generate.py --slug <slug> --flow
python .agents/skills/jeff-live2d-skill/scripts/banana_generate.py --slug <slug> --flow --only <id...> --fix "<返修意见>"
```

> 兜底方案：如果使用的工具确实导不出透明图，可以在该层设置 `"sourceAlpha": "chroma_green"`（或 `"chroma_magenta"`），让导入脚本做简单的色键处理。这只是兜底手段，不是推荐流程；质检报告里会提示这一层需要改用透明输出重出。
