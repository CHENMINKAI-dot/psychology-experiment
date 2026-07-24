# 巨龙正面一刀斩特效设计

**日期：** 2026-07-23  
**范围：** 仅重做巨龙战斗页的攻击视觉，不改变实验逻辑、伤害计算、金币计算、奖励流程或已有雨/闪电氛围。

## 1. 当前问题诊断

当前攻击流程已经有正确的阶段顺序，但视觉表达不足：

- `DragonPhase._startFight()` 在蓄力后只创建一次 `.slash-effect`；
- `.slash-effect` 当前只有约 `220px × 5px` 的细线；
- `@keyframes slash-arc` 只做缩放、旋转和透明度变化；
- `dragon-impact` 主要是巨龙整体缩放和亮度变化；
- `battle-shaking`、`dragon-hurt`、全屏白闪和粒子存在，但没有一个占据画面主体的“刀锋穿场”瞬间。

因此当前效果更像“一道小光线闪过”，而不是玩家感知到的“正面一刀斩”。

## 2. 视觉目标

在不显示勇者、手臂、剑柄或持剑角色的前提下，让玩家明确感到：

> 有一记来自画面外的巨大斩击，从前景横贯巨龙正面，在巨龙胸口/面部中轴发生接触，然后留下短暂的切痕、火花和冲击波。

目标特征：

- 主斩击覆盖巨龙场景宽度的约 65%–90%；
- 斩击中心对准巨龙的脸部—胸口中轴，不偏离到边缘；
- 只出现抽象刀光、弧形能量、切痕、碎片和冲击波，不出现勇者或实体武器；
- 视觉顺序必须是“蓄力 → 短暂停顿 → 巨大刀光穿场 → 接触爆发 → 余波消散”；
- 雨和闪电继续作为环境层保留，闪电可作为接触瞬间的辅助反光，但不取代斩击主体；
- HUD、巨龙构图、按钮、伤害与结算文案保持原样。

## 3. 推荐方案：生成式斩击素材 + CSS/DOM 时序合成

### 3.1 为什么不直接抓取网络素材

本轮关键词检索没有得到一组既能直接复用、又与现有高密度暗黑像素风完全匹配的安全素材。直接使用游戏截图、未明确授权的 VFX 包或带角色的素材，会带来风格不一致和授权问题。

因此采用“生成两个无角色透明叠加素材，再由 CSS/DOM 控制时序”的方案：素材负责纹理和光色，代码负责位置、速度、屏幕适配和清理。

### 3.2 素材 A：巨大斜向主刀光

建议文件：

`C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\assets\dragon-slash-arc-hd.png`

生成目标：

- 1536×1024 横向构图；
- 透明背景；若 GPTImage2 只能输出纯色背景，则使用纯绿色背景并通过现有本地去色流程移除；
- 一道巨大、斜向、由左上扫向右下的白金核心刀光；
- 边缘带蓝紫色残影和少量橙红火花，与当前龙图的紫黑、金、红配色一致；
- 刀光覆盖画面主体，但中心透明区域不能遮死巨龙脸部；
- **禁止出现：勇者、手臂、手、剑柄、实体剑、人物剪影、文字、UI、Logo、水印。**

建议 GPTImage2 提示词：

```text
A single enormous diagonal sword-slash energy arc for a dark fantasy pixel-art boss battle overlay, front-facing composition, no character visible and no physical sword visible. The slash sweeps from upper-left foreground toward lower-right across the center, with a white-hot pale-gold core, translucent blue-violet afterimage, subtle orange sparks and thin fragmented energy trails. Dense high pixel-density painterly pixel-art detail matching a colossal purple-black dragon boss scene. The asset must read as one decisive iaijutsu-style cut, not a small beam, not a magic circle, not a lightning bolt. Keep the center impact zone bright and concentrated while leaving the surrounding background transparent. No warrior, no hand, no arm, no sword hilt, no creature, no UI, no letters, no logo, no watermark. 16:9 landscape overlay asset.
```

### 3.3 素材 B：中心接触爆发

建议文件：

`C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\assets\dragon-slash-impact-hd.png`

生成目标：

- 1536×1024 横向透明叠加图；
- 爆发中心位于画面中央略偏上；
- 一道短暂的金白十字切痕、红橙火星、碎鳞状火花和圆形冲击波；
- 不出现实体剑或角色；
- 中心要亮，边缘要快速透明，方便 100–180ms 内叠加后消失。

建议 GPTImage2 提示词：

```text
A centered impact burst for a single decisive sword slash hitting a colossal front-facing dragon, dark fantasy high-density pixel-art VFX overlay, no character and no physical sword. A short white-gold cross-cut at the center, red-orange sparks, tiny black-purple debris, a thin expanding shockwave ring and a brief hot core. Transparent background or perfectly flat chroma-green background for local removal. The effect must be compact at the center but powerful enough to read over a full-screen dragon boss. No warrior, no arm, no hand, no sword, no creature body, no UI, no text, no logo, no watermark.
```

## 4. 斩击时序设计

总流程仍沿用当前战斗阶段，不改变伤害和结算时机；只把现有视觉阶段细化为以下效果窗口：

| 时间 | 视觉动作 | 目的 |
|---|---|---|
| 0–550ms | 保留蓄力条、雨、闪电；增加龙眼/口部轻微聚光 | 让攻击有预兆 |
| 550–640ms | 约 80–90ms 的短暂停顿，背景轻微压暗，主刀光从画面外快速进入 | 建立“一刀出鞘”的瞬间感 |
| 640–760ms | 主刀光以高速穿过 65%–90% 场景宽度；龙身同时受击偏移 | 让刀锋成为画面主体 |
| 700–850ms | 接触爆发素材出现，中心切痕、火星、冲击波和一次较强屏幕震动 | 形成命中重量 |
| 850–1100ms | 主刀光消失，切痕和火星短暂残留，巨龙亮度/红色受击闪烁恢复 | 留下余波，不让效果突然断掉 |
| 1100ms 之后 | 沿用当前伤害数字、金币、结算按钮流程 | 保持实验逻辑不变 |

关键原则：只允许一个主要斩击方向和一次中心接触，不堆叠多条随机细线，避免从“一刀斩”退化成“魔法特效集合”。

## 5. 代码结构设计

### `js/phases/dragon.js`

- 保留 `damage`、`goldEarned`、`recordDragonResult`、`finalizeTrial`、`setPhase` 原代码；
- 将 `_showSlashEffect(parent)` 扩展为创建一个短生命周期的 `.slash-sequence` 容器；
- 容器内创建：
  - `.slash-arc-overlay`：主刀光素材；
  - `.slash-impact-overlay`：中心接触素材；
  - `.slash-afterglow`：CSS 余辉和切痕层；
- 通过 class 切换和 `setTimeout` 控制 entering / contact / afterglow；
- 每个动态元素在完成后主动移除；`leave()` 增加清理 `.slash-sequence`，避免重复进入战斗时残留。

### `css/style.css`

- 保留 `.rain-container`、`.raindrop`、`.lightning`；
- 将当前 `.slash-effect` 替换为大尺寸、中心对齐、overflow-safe 的层级结构；
- 主刀光使用 `object-fit: contain` 或 `background-size: contain`，不改变巨龙底图比例；
- 接触爆发使用 `mix-blend-mode: screen` 或 `plus-lighter`（提供 fallback），让黑色透明区不遮挡巨龙；
- 加入 `slash-sequence`、`slash-arc-overlay`、`slash-impact-overlay`、`slash-afterglow`、`slash-contact`、`slash-debris` 的动画；
- 移动端只缩放宽度和速度，不改变中轴对齐；
- `prefers-reduced-motion: reduce` 下保留一次低强度静态接触反馈，禁用快速位移和强震动。

### 现有逻辑保护

禁止修改：

- 伤害计算和金币计算；
- `GameState.recordDragonResult(damage, goldEarned)`；
- `GameState.finalizeTrial()`；
- `GameState.setPhase('trial-result')`；
- 雨和闪电的进入/离开逻辑；
- HUD 宽度、按钮文案和结算结构。

## 6. 验收标准

### 视觉

- 桌面截图中能看到一次横贯巨龙正面的巨大斜向斩击；
- 斩击主体明显大于当前 220px 细线，不再只是小范围闪光；
- 主刀光、接触爆发和余波有明确先后顺序；
- 画面中不出现勇者、手臂、剑柄或实体持剑角色；
- 雨和闪电仍然可见；
- 巨龙正脸仍是视觉焦点，不被整屏白闪完全洗掉；
- 移动端不出现横向溢出。

### 行为

- 点击一次挑战按钮只能触发一次斩击序列；
- 伤害、金币、结算按钮和阶段迁移与现有行为完全一致；
- 重复进入巨龙阶段不会叠加旧斩击层；
- reduced-motion 模式不会产生强烈快速动画。

### 自动化

- `tests/visual-assets-regression.test.js` 增加主刀光素材、接触素材、层级选择器和保护逻辑断言；
- `tests/dragon-button-regression.test.js` 继续通过；
- 所有 JavaScript 文件通过 `node --check`；
- 浏览器在 1440×900 和 390×844 截图验证；
- 至少保存三张证据图：蓄力、刀光接触、结算前余波。
