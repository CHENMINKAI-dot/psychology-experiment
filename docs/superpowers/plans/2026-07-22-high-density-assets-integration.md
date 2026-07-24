# 正式像素素材接入 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 将三张已确认的高精度像素素材接入开始界面、巨龙战斗和每轮奖励结算，同时保持其他实验阶段布局、信息和逻辑不变。

**Architecture:** 保持现有无构建步骤的 HTML/CSS/JavaScript 架构。装饰与响应式布局主要追加在 `css/style.css` 的新修订区；仅在 `js/phases/dragon.js` 中替换战斗素材、添加语义化视觉层和移除结算装饰 emoji，不改变任何计算和状态迁移。用静态范围测试与浏览器流程测试双重保护实验逻辑。

**Tech Stack:** HTML5、CSS3、原生 JavaScript、Node.js 内置 `assert`、本地 HTTP 服务、Playwright 浏览器自动化。

---

## 文件结构

- `css/style.css`：追加“VISUAL REVISION 4”样式，只覆盖开始页、信息栏表面、巨龙战斗和奖励结算。
- `js/phases/dragon.js`：引用正式巨龙素材，调整战斗视觉 DOM 与类名；结算文本去除 emoji，保留字段和顺序。
- `tests/visual-assets-regression.test.js`：检查正式素材引用、受保护文件哈希、允许范围和结算信息完整性。
- `tests/dragon-button-regression.test.js`：验证战斗完成后同一按钮只进入结算，不会再次发起战斗。
- `docs/superpowers/specs/2026-07-22-visual-style-design.md`：保存已批准的第二轮修订。

### Task 1: 建立范围与行为回归测试

**Files:**
- Create: `tests/visual-assets-regression.test.js`
- Create: `tests/dragon-button-regression.test.js`

- [x] **Step 1: 写入正式素材与保护范围测试**

测试需读取 `index.html`、`css/style.css`、`js/phases/dragon.js`，并断言：

```js
assert.ok(css.includes('landing-menu-frame-hd.png'));
assert.ok(dragon.includes('dragon-boss-front-hd.png'));
assert.ok(css.includes('reward-hall-hd.png'));
assert.ok(dragon.includes('战力'));
assert.ok(dragon.includes('对巨龙伤害'));
assert.ok(dragon.includes('获得赏金'));
assert.ok(dragon.includes('累计金币'));
assert.ok(dragon.includes("GameState.setPhase('trial-result')"));
```

同时为 `js/state.js`、`js/data.js`、`js/render.js`、`js/ring-task.js`、`js/phases/info-collection.js`、`js/phases/route-planning.js`、`js/phases/plan-execution.js` 写入当前 SHA-256 基线并逐项比较，防止越界修改。

- [x] **Step 2: 运行测试并确认先失败**

Run: `node tests/visual-assets-regression.test.js`

Expected: FAIL，错误指出缺少 `landing-menu-frame-hd.png`、`dragon-boss-front-hd.png` 或 `reward-hall-hd.png` 引用。

- [x] **Step 3: 迁移按钮行为测试为相对路径**

使用 Node `vm` 运行 `js/phases/dragon.js`，模拟 `btn-fight-dragon`，断言结算状态点击只触发一次结算、不再次调用 `_startFight()`。

- [x] **Step 4: 运行按钮行为测试**

Run: `node tests/dragon-button-regression.test.js`

Expected: PASS。

### Task 2: 接入中央祭坛开始菜单

**Files:**
- Modify: `css/style.css`

- [x] **Step 1: 在样式表末尾新增修订标记和正式素材引用**

```css
/* VISUAL REVISION 4 — HIGH-DENSITY ASSET INTEGRATION */
#landing-page {
  align-items: center;
  justify-content: center;
}

.landing-menu {
  width: min(430px, calc(92vh * 2 / 3), 92vw);
  aspect-ratio: 2 / 3;
  background: url('../assets/landing-menu-frame-hd.png') center / contain no-repeat;
}
```

- [x] **Step 2: 将真实标题与按钮对齐到素材槽位**

让 `.landing-menu` 使用两段网格：标题位于上半部留白，`.landing-buttons` 位于约 57%–85% 高度；`.btn-landing` 使用透明底和克制金色高光，使图片中的石板槽仍是主要材质。

- [x] **Step 3: 增加桌面、低高度和窄屏规则**

在 `max-height: 720px` 和 `max-width: 560px` 下缩小字号、间距与框体，保持 2:3 比例和完整可见。

- [x] **Step 4: 运行静态测试**

Run: `node tests/visual-assets-regression.test.js`

Expected: 仍可能因巨龙或结算素材尚未接入而 FAIL，但开始菜单素材断言通过。

### Task 3: 接入正脸巨龙全幅战斗场景

**Files:**
- Modify: `js/phases/dragon.js:18-147`
- Modify: `css/style.css`

- [x] **Step 1: 替换战斗视觉 DOM 的素材**

```html
<div class="dragon-visual" aria-hidden="true">
  <div class="dragon-sprite" id="dragon-sprite">
    <img class="dragon-image" src="assets/dragon-boss-front-hd.png" alt="">
  </div>
  <div class="dragon-vignette"></div>
</div>
```

- [x] **Step 2: 保留计算与状态迁移，只将受击过程改为类驱动**

继续使用：

```js
const damage = combatPower * DAMAGE_MULTIPLIER;
const goldEarned = damage * GOLD_MULTIPLIER;
GameState.recordDragonResult(damage, goldEarned);
GameState.finalizeTrial();
GameState.setPhase('trial-result');
```

用 `dragon.classList.add('dragon-impact', 'dragon-hurt')` 和定时移除代替会覆盖 CSS 基础 transform 的多次内联 transform。

- [x] **Step 3: 将场景改为全幅背景加底部 HUD**

`.dragon-image` 使用 `width/height:100%`、`object-fit:cover`；`.dragon-battle-hud` 固定在底部暗区并限制最大宽度；新增低频呼吸、受击和 reduced-motion 规则。

- [x] **Step 4: 运行两个 Node 测试**

Run: `node tests/visual-assets-regression.test.js && node tests/dragon-button-regression.test.js`

Expected: 巨龙素材与按钮行为断言通过；结算背景断言可能仍失败。

### Task 4: 接入宝藏殿结算并统一信息表面

**Files:**
- Modify: `js/phases/dragon.js:255-284`
- Modify: `css/style.css`

- [x] **Step 1: 保留四项信息和顺序，移除装饰 emoji**

```html
<h2>第 ${trialNum} 轮 · 战果结算</h2>
<span class="label">战力</span>
<span class="label">对巨龙伤害</span>
<span class="label">获得赏金</span>
<span class="label">累计金币</span>
```

- [x] **Step 2: 使用正式奖励背景**

```css
#trial-result {
  background:
    linear-gradient(rgba(5, 3, 8, .28), rgba(5, 3, 8, .5)),
    url('../assets/reward-hall-hd.png') center / cover no-repeat;
}
```

保持 `.result-stats` 的四项结构和 `.result-card` 的信息层级，只升级背景、边框、暗角与进入动画。

- [x] **Step 3: 运行全部静态测试**

Run: `node tests/visual-assets-regression.test.js && node tests/dragon-button-regression.test.js`

Expected: 两个测试均 PASS。

### Task 5: 浏览器流程与截图验证

**Files:**
- Create: `test-artifacts/landing-desktop.png`
- Create: `test-artifacts/landing-mobile.png`
- Create: `test-artifacts/dragon-desktop.png`
- Create: `test-artifacts/reward-desktop.png`

- [x] **Step 1: 启动本地服务器**

Run: `python -m http.server 8000`

Expected: `http://127.0.0.1:8000/` 可访问且控制台无资源 404。

- [x] **Step 2: 验证开始页与弹窗**

在 1440×900 和 390×844 视口检查中央框完整、按钮可点击、开始/介绍/设置弹窗可开关且不溢出。

- [x] **Step 3: 验证受保护实验阶段**

开始实验后检查 HUD、地图、信息栏仍存在；通过开发者脚本切换到信息收集、路线规划和规划执行，确认布局与基线一致且阶段按钮可推进。

- [x] **Step 4: 验证巨龙与结算**

设置可控状态进入巨龙阶段，检查正脸巨龙、底部 HUD、发起挑战、伤害显示、金币显示和“查看结算”；进入结算后确认宝藏殿背景与四项数据完整。

- [x] **Step 5: 运行最终验证**

Run:

```powershell
node tests/visual-assets-regression.test.js
node tests/dragon-button-regression.test.js
```

Expected: 全部 PASS；浏览器控制台无未处理错误；四张截图人工检查无关键遮挡或溢出。

