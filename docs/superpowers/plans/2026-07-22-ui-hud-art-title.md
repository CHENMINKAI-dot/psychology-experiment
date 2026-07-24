# UI HUD and Art Title Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Narrow the dragon battle HUD and transform the landing title into a responsive black-gold Gothic game logo without altering experiment behavior.

**Architecture:** The change is a final CSS override block in `css/style.css`, isolated under a new visual-revision marker. A Node regression test reads the CSS and `js/phases/dragon.js`, proving the required geometry and motion hooks exist while the protected battle state transitions remain untouched.

**Tech Stack:** Static HTML, CSS, browser media queries, Node.js `assert` regression tests.

---

## File map

- Modify: `C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\css\style.css` — append a narrowly scoped revision block for `.landing-title`, `.landing-title::before`, `.landing-title::after`, `.dragon-battle-hud`, and the mobile/reduced-motion variants.
- Modify: `C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\tests\visual-assets-regression.test.js` — assert the new CSS contract and preserve the existing protected-flow checks.
- Verify: `C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\js\phases\dragon.js` — must not be edited; its existing state-transition assertions remain green.

### Task 1: Define the visual-regression contract (RED)

- [x] **Step 1: Add a failing Revision 7 test after the Revision 6 assertions.**

```js
const revision7Marker = 'VISUAL REVISION 7 - COMPACT DRAGON HUD AND ART TITLE';
const revision7Start = css.indexOf(revision7Marker);
assert.ok(revision7Start >= 0, 'revision 7 marker must exist');
const revision7 = css.slice(revision7Start);

const compactHudRule = revision7.match(/\.dragon-battle-hud\s*\{([\s\S]*?)\}/);
assert.ok(compactHudRule, 'revision 7 must define the compact dragon HUD');
assert.match(compactHudRule[1], /width:\s*min\(500px,\s*calc\(100% - 32px\)\)/, 'desktop HUD must cap at 500px');
assert.match(compactHudRule[1], /padding:\s*clamp\(12px,\s*1\.8vw,\s*18px\)\s+clamp\(14px,\s*2\.2vw,\s*22px\)/, 'HUD padding must tighten with the compact layout');

const artTitleRule = revision7.match(/\.landing-title\s*\{([\s\S]*?)\}/);
assert.ok(artTitleRule, 'revision 7 must define the black-gold art title');
assert.match(artTitleRule[1], /font-family:\s*STZhongsong/, 'title must prefer the approved Chinese serif display font');
assert.match(artTitleRule[1], /font-size:\s*clamp\(3\.1rem,\s*5\.6vw,\s*5rem\)/, 'desktop title must reach the approved display scale');
assert.match(artTitleRule[1], /background-clip:\s*text/, 'title must use a metallic text gradient');
assert.match(revision7, /\.landing-title::before\s*\{[\s\S]*?animation:\s*landing-title-shine\s+3\.2s/, 'title must include the 3.2-second sweep');
assert.match(revision7, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.landing-title::before\s*\{[\s\S]*?animation:\s*none/, 'reduced motion must stop the title sweep');
assert.match(revision7, /@media \(max-width: 560px\)[\s\S]*?\.dragon-battle-hud\s*\{[\s\S]*?width:\s*calc\(100% - 20px\)/, 'mobile HUD must fit the viewport');

for (const protectedSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#info-panel', '#trial-result',
  '.result-card', '#ring-task-overlay', '#feedback-overlay', '#experiment-end'
]) {
  assert.ok(!revision7.includes(protectedSelector), `revision 7 must not style protected experiment area: ${protectedSelector}`);
}
```

- [x] **Step 2: Run the focused regression test and confirm it fails only because Revision 7 is absent.**

Run: `node tests/visual-assets-regression.test.js`

Expected: `AssertionError: revision 7 marker must exist`.

### Task 2: Implement the isolated CSS revision (GREEN)

- [x] **Step 1: Append the Revision 7 marker and compact HUD override to `css/style.css`.**

```css
/* ============================================================
   VISUAL REVISION 7 - COMPACT DRAGON HUD AND ART TITLE
   ============================================================ */

.dragon-battle-hud {
  width: min(500px, calc(100% - 32px));
  padding: clamp(12px, 1.8vw, 18px) clamp(14px, 2.2vw, 22px);
}
```

- [x] **Step 2: In the same revision block, add the black-gold display title and the title pseudo-elements.**

```css
.landing-title {
  position: relative;
  isolation: isolate;
  font-family: STZhongsong, "Noto Serif SC", "Source Han Serif SC", SimSun, serif;
  font-size: clamp(3.1rem, 5.6vw, 5rem);
  font-weight: 900;
  line-height: 1.05;
  letter-spacing: 0.1em;
  color: transparent;
  background: linear-gradient(180deg, #fff4bd 0%, #f8d56e 25%, #bd711d 54%, #fff0a8 78%, #a85412 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 2px 0 #2b1405, 0 5px 0 rgba(10, 4, 3, 0.9), 0 0 18px rgba(255, 182, 64, 0.68), 0 12px 25px rgba(0, 0, 0, 0.9);
}
```

```css
.landing-title::before {
  content: '';
  position: absolute;
  inset: -6px -38px;
  z-index: 1;
  pointer-events: none;
  background: linear-gradient(112deg, transparent 38%, rgba(255, 250, 205, 0) 45%, rgba(255, 249, 204, 0.92) 50%, rgba(255, 213, 105, 0.22) 55%, transparent 62%);
  background-size: 240% 100%;
  mix-blend-mode: screen;
  animation: landing-title-shine 3.2s ease-in-out infinite;
}

.landing-title::after {
  content: '';
  position: absolute;
  top: 50%;
  left: -70px;
  width: calc(100% + 140px);
  height: 1px;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(90deg, transparent 0 8%, rgba(154, 87, 23, 0.72) 8% 24%, transparent 24% 76%, rgba(154, 87, 23, 0.72) 76% 92%, transparent 92%);
  box-shadow: 0 0 8px rgba(233, 161, 56, 0.38);
}

@keyframes landing-title-shine {
  0%, 30% { background-position: 145% 0; opacity: 0; }
  42% { opacity: 1; }
  64%, 100% { background-position: -45% 0; opacity: 0; }
}
```

These pseudo-elements retain `pointer-events: none`; the sweep sits at `z-index: 1` above the clipped letters and the decorative line sits at `z-index: -1` behind them, keeping the title non-interactive.

- [x] **Step 3: Add the responsive and accessibility variants inside the same block.**

```css
@media (max-width: 560px) {
  .landing-title { font-size: clamp(2.15rem, 10.2vw, 3rem); letter-spacing: 0.055em; }
  .dragon-battle-hud { width: calc(100% - 20px); padding: 11px 13px; }
}

@media (prefers-reduced-motion: reduce) {
  .landing-title::before { animation: none; }
}
```

- [x] **Step 4: Re-run the focused regression test.**

Run: `node tests/visual-assets-regression.test.js`

Expected: `PASS: formal assets are integrated without modifying protected experiment modules`.

### Task 3: Verify behavior and visual layout

- [x] **Step 1: Run all static checks.**

Run:

```powershell
node tests\visual-assets-regression.test.js
node tests\dragon-button-regression.test.js
Get-ChildItem js -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

Expected: both regression tests pass and every JavaScript syntax check exits with code `0`.

- [x] **Step 2: Start a local static server and capture desktop plus mobile screenshots.**

Verify the landing title is a legible single-line black-gold logo with a restrained sweep, the HUD is visibly narrower on desktop, and mobile contains no horizontal viewport overflow.

- [x] **Step 3: Exercise the dragon flow manually.**

Use the landing button to start a trial, enter the dragon phase, fight once, and use the changed button to proceed to results. Confirm that damage, gold, settlement text, and phase transition still work.


## Verification evidence

- Static regression tests: both Node regression tests passed.
- JavaScript syntax: all 10 JavaScript files passed `node --check`.
- Browser playtest: Edge headless verification passed at 1440x900 and 390x844; both viewports had no horizontal overflow.
- Reduced motion: title and shine animations computed to `none`.
- Dragon flow: both viewports reached `trial-result` after the fight button changed to the settlement button.
