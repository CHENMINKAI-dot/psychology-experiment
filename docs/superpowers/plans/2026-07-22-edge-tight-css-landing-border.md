# Edge-Tight CSS Landing Border Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the landing page stone-gate bitmap frame with a thin, edge-tight obsidian-and-antique-gold border drawn entirely in CSS.

**Architecture:** Keep the existing landing background, centered title, and three interactive buttons. Remove all production CSS references to the two landing frame PNGs, then use `#landing-page::after` with `inset: 0`, layered borders/inset shadows, and small gradient corner accents. No HTML or JavaScript changes are required.

**Tech Stack:** HTML5, CSS3, Node.js static regression tests, Microsoft Edge headless screenshots.

---

## File Map

- Modify `tests/visual-assets-regression.test.js`: encode the no-bitmap and edge-tight CSS requirements.
- Modify `css/style.css`: remove the two frame-image references and add revision 6 CSS.
- Create `test-artifacts/landing-edge-border-desktop.png`: fresh 1440×900 screenshot.
- Create `test-artifacts/landing-edge-border-mobile.png`: fresh 390×844 screenshot.
- Modify `docs/superpowers/plans/2026-07-22-edge-tight-css-landing-border.md`: check off completed steps during execution.

The existing PNG assets and `scripts/build_landing_screen_frame.py` remain as historical files, but production CSS must not reference them.

### Task 1: Add a failing regression test for the approved border

**Files:**
- Modify: `tests/visual-assets-regression.test.js`

- [x] **Step 1: Replace the old landing-frame expectations**

Replace the assertion requiring `landing-menu-frame-hd.png` with:

```js
for (const retiredFrame of [
  'landing-menu-frame-hd.png',
  'landing-screen-frame-hd.png',
]) {
  assert.ok(
    !css.includes(retiredFrame),
    `landing production CSS must not reference retired frame image: ${retiredFrame}`
  );
}
```

Replace the revision 5 asset assertions with revision 6 requirements:

```js
const revision6Marker = 'VISUAL REVISION 6 - EDGE-TIGHT CSS LANDING BORDER';
const revision6Start = css.indexOf(revision6Marker);
assert.ok(revision6Start >= 0, 'revision 6 marker must exist');
const revision6 = css.slice(revision6Start);

const edgeFrameRule = revision6.match(/#landing-page::after\s*\{([\s\S]*?)\}/);
assert.ok(edgeFrameRule, 'revision 6 must define the landing border overlay');
assert.match(edgeFrameRule[1], /inset:\s*0(?:px)?\s*;/, 'landing border must touch all viewport edges');
assert.match(edgeFrameRule[1], /pointer-events:\s*none/, 'landing border must not block interaction');
assert.match(edgeFrameRule[1], /box-shadow:/, 'landing border must use layered CSS surface treatment');
assert.ok(!/url\(/.test(edgeFrameRule[1]), 'landing border must not use a bitmap background');
```

Keep the existing `.landing-menu` independent-layout assertions and change their error text from “screen frame” to “edge border”.

Add the protected-scope assertion:

```js
for (const forbiddenSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#info-panel', '#dragon-scene',
  '#trial-result', '.result-card', '#ring-task-overlay', '#experiment-end'
]) {
  assert.ok(!revision6.includes(forbiddenSelector), `revision 6 must only style landing UI: ${forbiddenSelector}`);
}
```

- [x] **Step 2: Run the regression test and confirm RED**

Run:

```powershell
node tests/visual-assets-regression.test.js
```

Expected: FAIL because `css/style.css` still references `landing-menu-frame-hd.png` and `landing-screen-frame-hd.png`, and revision 6 does not yet exist.

### Task 2: Remove bitmap frame references and implement the CSS border

**Files:**
- Modify: `css/style.css:2032-2042`
- Modify: `css/style.css:2445-2455`
- Modify: `css/style.css` at end of file

- [x] **Step 1: Retire the portrait menu image reference**

In the revision 4 `.landing-menu` rule, replace:

```css
background: url('../assets/landing-menu-frame-hd.png') center / contain no-repeat;
```

with:

```css
background: none;
```

This prevents the old portrait stone-gate image from being loaded even before revision 6 overrides are evaluated.

- [x] **Step 2: Retire the full-screen frame image reference**

In the revision 5 `#landing-page::after` rule, replace:

```css
background: url('../assets/landing-screen-frame-hd.png') center / 100% 100% no-repeat;
```

with:

```css
background: none;
```

- [x] **Step 3: Append revision 6 desktop CSS**

Append this block after all revision 5 rules:

```css
/* ============================================================
   VISUAL REVISION 6 - EDGE-TIGHT CSS LANDING BORDER
   Pure CSS obsidian and antique-gold edge treatment; no frame bitmap.
   ============================================================ */

#landing-page::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  border: 3px solid #07070a;
  background:
    linear-gradient(90deg, #d09a3f, #d09a3f) 5px 5px / 42px 2px no-repeat,
    linear-gradient(180deg, #d09a3f, #d09a3f) 5px 5px / 2px 42px no-repeat,
    linear-gradient(270deg, #d09a3f, #d09a3f) calc(100% - 5px) 5px / 42px 2px no-repeat,
    linear-gradient(180deg, #d09a3f, #d09a3f) calc(100% - 5px) 5px / 2px 42px no-repeat,
    linear-gradient(90deg, #d09a3f, #d09a3f) 5px calc(100% - 5px) / 42px 2px no-repeat,
    linear-gradient(0deg, #d09a3f, #d09a3f) 5px calc(100% - 5px) / 2px 42px no-repeat,
    linear-gradient(270deg, #d09a3f, #d09a3f) calc(100% - 5px) calc(100% - 5px) / 42px 2px no-repeat,
    linear-gradient(0deg, #d09a3f, #d09a3f) calc(100% - 5px) calc(100% - 5px) / 2px 42px no-repeat;
  box-shadow:
    inset 0 0 0 2px #171419,
    inset 0 0 0 4px #4b3115,
    inset 0 0 0 6px #cf9840,
    inset 0 0 0 7px #5d3b17,
    inset 0 0 0 11px #0d0b10,
    inset 0 0 28px rgba(0, 0, 0, 0.78);
  filter: none;
  pointer-events: none;
}
```

- [x] **Step 4: Append revision 6 mobile CSS**

Append:

```css
@media (max-width: 560px) {
  #landing-page::after {
    inset: 0;
    border-width: 2px;
    background-size:
      30px 1px, 1px 30px,
      30px 1px, 1px 30px,
      30px 1px, 1px 30px,
      30px 1px, 1px 30px;
    box-shadow:
      inset 0 0 0 1px #171419,
      inset 0 0 0 3px #4b3115,
      inset 0 0 0 4px #cf9840,
      inset 0 0 0 5px #5d3b17,
      inset 0 0 0 8px #0d0b10,
      inset 0 0 20px rgba(0, 0, 0, 0.72);
  }
}
```

- [x] **Step 5: Run the focused test and confirm GREEN**

Run:

```powershell
node tests/visual-assets-regression.test.js
```

Expected: PASS with the revised landing-border requirements.

### Task 3: Run full static verification

**Files:**
- No production changes expected.

- [x] **Step 1: Run both Node regression tests**

Run:

```powershell
node tests/visual-assets-regression.test.js
node tests/dragon-button-regression.test.js
```

Expected: both print `PASS` and exit with code 0.

- [x] **Step 2: Run JavaScript syntax checks**

Run:

```powershell
Get-ChildItem -Recurse -File -Filter '*.js' |
  Where-Object { $_.FullName -notmatch '\\backups\\' } |
  ForEach-Object { node --check $_.FullName }
```

Expected: all 12 production/test JavaScript files exit with code 0.

- [x] **Step 3: Confirm frame images are not referenced by production CSS**

Run:

```powershell
Select-String -Path css/style.css -Pattern 'landing-menu-frame-hd|landing-screen-frame-hd'
```

Expected: no matches.

### Task 4: Browser verification and original-project synchronization

**Files:**
- Create: `test-artifacts/landing-edge-border-desktop.png`
- Create: `test-artifacts/landing-edge-border-mobile.png`
- Modify original project: `C:\Users\Lenovo\.claude\projects\psychology-experiment\css\style.css`
- Modify original project: `C:\Users\Lenovo\.claude\projects\psychology-experiment\tests\visual-assets-regression.test.js`

- [x] **Step 1: Start the workspace copy on a local HTTP server**

Run from the workspace project:

```powershell
python -m http.server 8000
```

Expected: `http://127.0.0.1:8000/` loads the landing page.

- [x] **Step 2: Capture and inspect the desktop view**

Use headless Edge at 1440×900 and save:

```text
test-artifacts/landing-edge-border-desktop.png
```

Acceptance checks:

- the outer border touches all four image edges;
- no stone gate, pillars, fire bowls, or large frame ornament remains;
- title and three buttons are centered and readable;
- hero, dragon, lightning, and castle remain visible;
- no scrollbar or clipping appears.

- [x] **Step 3: Capture and inspect the mobile view**

Use headless Edge at 390×844 and save:

```text
test-artifacts/landing-edge-border-mobile.png
```

Acceptance checks:

- the border remains at `inset: 0`;
- the thinner mobile treatment does not dominate the viewport;
- all three buttons are visible;
- no horizontal overflow appears.

- [x] **Step 4: Back up the original project files**

Copy the current original CSS and test to:

```text
backups/pre-revision6-original-project/css/style.css
backups/pre-revision6-original-project/tests/visual-assets-regression.test.js
```

- [x] **Step 5: Sync the verified CSS and test to the original project**

Copy:

```text
css/style.css
  -> C:\Users\Lenovo\.claude\projects\psychology-experiment\css\style.css

tests/visual-assets-regression.test.js
  -> C:\Users\Lenovo\.claude\projects\psychology-experiment\tests\visual-assets-regression.test.js
```

Do not copy or delete the retired PNG assets; they remain unused historical files.

- [x] **Step 6: Re-run verification from the original project**

Run from `C:\Users\Lenovo\.claude\projects\psychology-experiment`:

```powershell
node tests/visual-assets-regression.test.js
node tests/dragon-button-regression.test.js
```

Then run `node --check` over all non-backup JavaScript files.

Expected: every command exits with code 0, and SHA-256 hashes for the synchronized CSS/test match the workspace copies.

## Repository Note

The workspace outer repository has no initial commit and the original project is not a Git repository. Execution therefore uses explicit file backups, SHA-256 synchronization checks, and fresh test evidence instead of commit steps.
