# 物理规则与动效设计

参数全部写在 `public/projects/<slug>/project.json` 每一层的 `pin`、`sway`、`motion`、`blink`、`chestBounce`、`pulse` 字段里，字段定义见 `src/types.ts`。坐标都是 0–1 的归一化值；`amplitude` 以画布高度为单位，0.01 表示画布高度的 1%。

## 1. 动效设计原则（美术角度）

1. **稳住主体，动边缘。** 二游立绘的高级感来自“人稳，发丝和衣料在动”。头、躯干、握持武器的手保持静止，动作集中在发梢、丝带、披风、裙摆和眼睛上。
2. **节奏分层。**
   - 呼吸：最慢，1 个循环 1 次；
   - 大发束和披风：1 个循环 1–2 次；
   - 细发梢和丝带尾：1 个循环 2–3 次；
   - 发光脉冲：1 个循环 2–3 次，和头发错开。

   各层节奏不同，画面才有层次；全部同步会显得机械。
3. **跟随动作（follow-through）。** 动作从根部传到梢部，相位逐渐滞后：
   - 一缕头发内部，靠 `waveFreq` 形成沿长度方向传播的波；
   - 相邻几缕之间，`phaseOffset` 依次错开 0.1–0.3。
4. **重量感。** 越重越长的部件，`periodMult` 越小（周期越长），`amplitude` 越小；轻薄的丝带和发梢反过来。金属饰品只轻微摆动，不做波动。
5. **风向统一。** `linear` 层的 `directionDeg` 和 `pendulumDeg` 的正负号要和 `art.windDirectionDeg` 一致。允许 ±20° 的随机感，但不能有某一缕逆风摆。
6. **焦点克制。** 眨眼 1 个循环 1–2 次，每次间隔 2–6 秒，时长 0.12–0.22 秒；眸光 `glow` 只做轻微脉冲，不要频闪。
7. **无缝循环。** 所有 `periodMult` 都必须是正整数，保证 phase 0 和 phase 1 的姿态完全相同。

## 2. 物理模式怎么选

| 部件形态 | `sway.mode` | 说明 |
|---|---|---|
| 宽大后发、披纱（发丝呈放射状） | `strand_flow` | 垂直于发丝方向弯曲，并补偿弧长，头发不会被拉长；`strandSpread` 取 1.2–1.6 |
| U 形弯折的马尾、长飘带 | `spline_flow` | 从根部锚点出发的平滑波场，U 形弯处不会折叠；满足 `amplitude × 2π × waveFreq < 0.30` |
| 垂直下垂的刘海、鬓角、丝带、裙摆 | `linear` | 沿 `directionDeg` 方向摆动；`strandSpread` 让几缕之间错开相位 |
| 头、闭眼层、躯干、武器、发冠 | `rigid` | 整层绕锚点转动 `pendulumDeg`，自身不变形 |

`pin` 的写法：`x0, y0` 是根部（固定端），`x1, y1` 指向梢部（决定骨骼方向）。

- `fixedRadius`：锚点周围完全不动的范围。
- `influenceRadius`：从不动到完全自由之间的过渡距离。
- 发冠、发卡要放在 `fixedRadius` 以内。

`parentPivot` 让前发继承头部的转动，把它设成和头部完全相同的支点与摆角，头发就能跟着头一起动。

## 3. 参数速查

| 部件 | mode | amplitude | waveFreq | periodMult | 其他 |
|---|---|---|---|---|---|
| 头 / 闭眼层 | rigid | 0 | — | 1 | `pendulumDeg` 0.6–1.5，两层参数完全一致 |
| 躯干 | rigid | 0 | — | 1 | 用 `chestBounce` 做呼吸，不开 `floatEnabled` |
| 后发（宽） | strand_flow | 0.006–0.012 | 0.8–1.4 | 1 | `strandSpread` 1.2–1.6，`fixedRadius` 约 0.08 |
| 马尾 / 长飘带 | spline_flow | 0.008–0.018 | 0.6–1.2 | 1–2 | `irregularity` 0.2–0.4 |
| 刘海每缕 | linear | 0.003–0.006 | 1.0–1.6 | 1–2 | `phaseOffset` 依次取 0.04 / 0.28 / 0.56 / 0.82 |
| 鬓角 | linear | 0.006–0.010 | 1.0–1.4 | 1 | |
| 丝带尾、裙摆 | linear | 0.006–0.014 | 1.2–2.0 | 1–2 | |
| 披纱 | strand_flow | 0.008–0.016 | 0.8–1.2 | 1 | |
| 武器 | rigid | 0 | — | 1 | 同一件武器的各部件用同一个支点和同一组 `pendulumDeg` / `phaseOffset` |
| 发光层 | rigid | 0 | — | — | `pulse`：`minOpacity` 0.15–0.3，`maxOpacity` 0.65–1.0，`periodMult` 2–3 |

**胸部呼吸 `chestBounce`**（躯干层和压在胸前的饰品层要同步）：

| 参数 | 取值 |
|---|---|
| `rx` | ≤ 0.040 |
| `ry` | ≤ 0.038 |
| `breathLift` | 约 0.0075 |
| `jiggleAmp` | 约 0.0055 |
| `breathSwell` | 0 |
| `periodMult` | 1 |

在 `qa.protectedPoints` 里写上两侧肩膀的坐标，门控 F 会保证呼吸带动肩膀的位移小于 0.2px。

**`zDepth` 视差阶梯**（只影响视差，不影响前后遮挡）：

| 层 | zDepth |
|---|---|
| 背景 | -0.35 |
| 后披纱 | -0.10 |
| 后发 | -0.02 |
| 身体 | +0.08 |
| 裙摆 | +0.12 |
| 头 / 闭眼 | +0.16 |
| 前发 | +0.18 |
| 丝带 | +0.24 |
| 武器和手 | +0.30 |

**全局设置**：`camera.enabled: false`；所有身体、头部、武器层 `floatEnabled: false`；`entrance` 和 `fx` 按画面气质调。特效不能抢焦点：丁达尔光 `opacity` 0.2–0.4，粒子 0.5–0.8。

## 4. 位移会决定补画量

参数调大，部件位移就变大，下层需要补画的范围也随之变大。每次加大 `amplitude` 或 `pendulumDeg` 后，都要重跑 `qa_motion_auditor.py`，它会附带完整性门控 S4 一起复查。补画不够时，`fix_suggestions.md` 会给出对应下层的返修命令。

## 5. 位移预算（决定补画量）

在拆件表阶段，先用下面的公式估算每个部件的最大位移，再据此填写它下方各层的 `underlapPx`（取相对位移 × 1.5）：

| 运动方式 | 最大位移（px）估算 |
|---|---|
| `linear` / `strand_flow` / `spline_flow` 波动 | `amplitude × 画布高度 × (1 + irregularity × 0.6)` |
| `pendulumDeg` 转动 | `离 Pin 根部的距离（px）× pendulumDeg × π / 180` |
| `parentPivot` 继承 | 叠加父支点转动：`离父支点距离 × 父 pendulumDeg × π / 180` |
| `chestBounce` | `(breathLift + 1.42 × jiggleAmp) × 画布高度`，只在胸部高斯范围内 |

举例：画布高 756px，腿长 120px，转 2.65°，膝盖处位移约 `120 × 2.65 × π / 180 ≈ 5.5px`，所以站立腿被挡住的部分至少要补 9px。实际制作时直接取 20px 以上更稳妥。

两个部件如果使用完全相同的绑定参数（同一支点、同一摆角和相位），它们之间没有相对位移，彼此底下不需要补画，S4 也不会误报。

## 6. 调参工作流

1. 先调好一缕代表性的头发，再把参数推广到同类部件，相位依次错开。
2. 在网页里打开网格显示（`M`）看变形，用权重涂抹（`W`）修局部权重，把 Pin 拖到正确位置。
3. 调好后从“工程与导出”导出 JSON，覆盖 `project.json`，然后跑 `qa_motion_auditor.py`。
4. 门控 A 报“拉伸过大”时，降低该层的 `amplitude` 或 `waveFreq`，或者加大 `fixedRadius`。报“折叠”时，先检查 `pin` 方向和模式是否选对；U 形弯折部件要改用 `spline_flow`。
