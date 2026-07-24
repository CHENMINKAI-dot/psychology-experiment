# 全屏石门边框 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 将开始页中央竖框改造成覆盖整个屏幕边缘的透明黑曜石石门边框，同时保持标题、按钮、背景和全部交互正常。

**Architecture:** 使用 Pillow 从现有 RGBA 祭坛素材生成只保留外围装饰的透明衍生图；CSS 用 `#landing-page::after` 将其作为无交互全屏层。`.landing-menu` 恢复为独立的中央标题/按钮容器，不再以图片按钮槽定位。

**Tech Stack:** Pillow、HTML5、CSS3、Node.js 静态回归测试、Playwright 浏览器截图。

---

### Task 1: 建立全屏边框回归测试

**Files:**
- Create: `tests/landing-screen-frame.test.py`
- Modify: `tests/visual-assets-regression.test.js`

- [x] 写入失败测试，要求 `assets/landing-screen-frame-hd.png` 存在、尺寸为 1024×1536、模式为 RGBA、中央区域透明而四周存在不透明装饰。
- [x] 更新静态 CSS 断言，要求修订 5 使用 `#landing-page::after` 和 `landing-screen-frame-hd.png`，并且新修订不引用巨龙、结算或受保护实验区域。
- [x] 运行测试并确认因素材/修订 5 尚不存在而失败。

### Task 2: 生成透明外围边框素材

**Files:**
- Create: `scripts/build_landing_screen_frame.py`
- Create: `assets/landing-screen-frame-hd.png`

- [x] 读取 `landing-menu-frame-hd.png`。
- [x] 将内区 `x=220..804, y=250..1325` 的 alpha 设为 0，移除按钮槽与中央底色并保留外围石门。
- [x] 保存为新的 RGBA PNG，不覆盖原素材。
- [x] 运行 Pillow 测试，确认中央透明、外围装饰有效。

### Task 3: 将边框铺到整个开始页

**Files:**
- Modify: `css/style.css`

- [x] 追加 `VISUAL REVISION 5 - FULL-SCREEN LANDING FRAME`。
- [x] 通过 `#landing-page::after` 将新素材固定到 `inset: 8px`，使用 `background-size: 100% 100%`，设置 `pointer-events: none`。
- [x] 移除 `.landing-menu` 的竖框背景和 2:3 比例，恢复中央纵向标题与按钮布局。
- [x] 为中央文字加入克制暗色光晕，为按钮使用独立黑曜石石板和暗金边，保持按钮 ID 和功能不变。
- [x] 添加窄屏和低高度适配。

### Task 4: 验证并同步

**Files:**
- Create: `test-artifacts/landing-full-frame-desktop.png`
- Create: `test-artifacts/landing-full-frame-mobile.png`

- [x] 运行全部静态测试和 JavaScript 语法检查。
- [x] 在 1440×900 与 390×844 检查四周边框、背景可见性、中央按钮、弹窗和无横向溢出。
- [x] 将通过验证的 CSS、新素材、生成脚本和测试同步回原项目。
