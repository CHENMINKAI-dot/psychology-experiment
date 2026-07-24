# 巨龙正面一刀斩特效实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Replace the current small single-line slash with a large, front-facing, no-character one-slash VFX sequence while preserving all experiment logic and the existing rain/lightning atmosphere.

**Architecture:** Use two generated no-character overlay assets for painterly pixel texture, then compose their timing and impact with DOM/CSS layers. Keep the existing dragon image and HUD intact; only extend the dragon visual effect lifecycle and add scoped CSS.

**Tech Stack:** Existing static HTML/CSS/JavaScript, GPTImage2 through the previously used PowerShell relay endpoint, local PNG/chroma-key cleanup, Node regression tests, Playwright/Edge screenshot QA.

**Design spec:** `C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\docs\superpowers\specs\2026-07-23-dragon-one-slash-effect-design.md`

---

## Task 0: Confirm scope and generation path

- [x] **Step 1: Approve the recommended two-layer approach.**

The recommended approach is:

1. Generate `dragon-slash-arc-hd.png` and `dragon-slash-impact-hd.png` with no character or physical sword.
2. Remove chroma green locally if native transparency is unavailable.
3. Add the two assets as transient overlay layers.
4. Keep damage, gold, settlement, rain and lightning logic unchanged.

Do not start implementation until this design is approved.

- [x] **Step 2: Use the existing GPTImage2 relay path.**

The project generation logs confirm the previously used relay endpoint was `https://a6api.com/v1/images/generations` with model `gpt-image-2`. Reuse the existing PowerShell relay convention and an environment-provided API key; never commit a key or write it into the repository.

Use the exact prompts and output requirements in the design spec. Save generated outputs under:

```text
C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\assets\dragon-slash-arc-hd.png
C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\assets\dragon-slash-impact-hd.png
```

Write a JSON generation log for each asset under:

```text
C:\Users\Lenovo\Documents\毕业设计\psychology-experiment\assets\_generation_logs\
```

## Task 1: Validate assets before touching the battle code

- [x] **Step 1: Verify dimensions and color mode.**

Run a Pillow inspection and require 1536×1024 output. If the image is RGB with a pure `#00FF00` background, run the existing local chroma-key cleanup helper and require RGBA output.

- [x] **Step 2: Validate no-character composition visually.**

Open both images and inspect that there is no warrior, arm, hand, hilt, sword body, text, logo, watermark, or dragon body baked into the overlay. Reject and regenerate any asset that contains a character or a second creature.

- [x] **Step 3: Add the assets to the visual regression contract.**

Extend `tests/visual-assets-regression.test.js` with assertions that the two files exist and that the dragon phase source references both filenames after implementation.

## Task 2: Write the failing behavior and CSS contract tests first

- [x] **Step 1: Add failing assertions for the slash sequence hooks.**

Assert that `js/phases/dragon.js` contains `.slash-sequence`, `.slash-arc-overlay`, `.slash-impact-overlay`, and cleanup in `leave()`; assert that `css/style.css` contains the matching selectors, the large overlay sizing rule, the contact keyframe, and a reduced-motion fallback.

- [x] **Step 2: Add a no-regression assertion for protected logic.**

Keep and strengthen assertions for:

```js
dragon.includes("GameState.recordDragonResult(damage, goldEarned)");
dragon.includes('GameState.finalizeTrial()');
dragon.includes("GameState.setPhase('trial-result')");
```

The test must fail because the new hooks do not exist before implementation, not because of a syntax mistake.

## Task 3: Implement the DOM effect lifecycle

- [x] **Step 1: Replace the one-line `_showSlashEffect` implementation.**

Create one `.slash-sequence` node under `#dragon-scene`, append the two image layers and CSS-only afterglow, and schedule cleanup after the effect completes. Do not create or reveal a hero, sword wielder, hand, arm or physical weapon.

- [x] **Step 2: Keep the existing timing and state transitions.**

Call the new sequence at the current impact boundary, retain the current damage and gold calculations, and leave the record/finalize/phase-transition code unchanged.

- [x] **Step 3: Update `leave()` cleanup.**

Remove any active `.slash-sequence`, `.slash-arc-overlay`, `.slash-impact-overlay`, `.slash-contact` and `.slash-debris` nodes when leaving the phase.

## Task 4: Implement the visual sequence CSS

- [x] **Step 1: Build the anticipation and entry state.**

Add a short vignette/contrast pulse and a fast large diagonal entry for `.slash-arc-overlay`; the overlay must be centered to the dragon scene and cover the majority of its width without changing document layout.

- [x] **Step 2: Build the contact state.**

At the center contact moment, show `.slash-impact-overlay`, a CSS cross-cut line, a radial shockwave, sparks and a restrained red-orange dragon hurt flash. Keep the main white flash shorter and weaker than the contact burst so the slash remains readable.

- [x] **Step 3: Build the afterglow state.**

Fade the arc, cut line and debris in sequence; do not leave a persistent overlay behind after the result phase.

- [x] **Step 4: Add responsive and reduced-motion rules.**

At `max-width: 560px`, keep the slash centered and scale it to the scene width. Under `prefers-reduced-motion: reduce`, suppress fast travel and screen shake while retaining a single short contact flash.

## Task 5: Verify the actual player experience

- [x] **Step 1: Run static tests.**

```powershell
node tests\visual-assets-regression.test.js
node tests\dragon-button-regression.test.js
Get-ChildItem js -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

- [x] **Step 2: Capture deterministic phase screenshots.**

Use the existing Edge/Playwright harness to capture:

- dragon phase before click;
- 650–850ms during slash contact;
- 900–1100ms afterglow/result transition;
- desktop 1440×900 and mobile 390×844.

- [x] **Step 3: Verify flow and cleanup.**

Click the challenge button once, wait for the settlement button, click it, and confirm `trial-result` appears. Re-enter the dragon phase and confirm there is only one active slash sequence.

## Task 6: Final review and delivery

- [x] **Step 1: Check the protected-scope checklist.**

Confirm no changes to damage, gold, reward, button text, HUD geometry, rain, lightning, or phase transitions.

- [x] **Step 2: Save a short visual QA report.**

Record screenshot paths, viewport dimensions, the measured slash overlay width, and whether horizontal overflow occurred.

- [x] **Step 3: Present remaining choices.**

If the generated asset texture is too bright or too painterly, adjust only the overlay opacity, blend mode, and keyframe timing before regenerating the source image.


## Verification evidence

- GPTImage2 assets: both 1536×1024 RGBA overlays generated and locally chroma-cleaned.
- Static regression tests: visual-assets and dragon-button tests passed.
- JavaScript syntax: all 10 JavaScript files passed `node --check`.
- Browser QA: Edge headless desktop 1440×900 and mobile 390×844 completed the slash sequence and settlement flow without horizontal overflow.
- Evidence screenshots: `test-artifacts/ui-revision7-dragon-desktop-slash-contact.png` and `test-artifacts/ui-revision7-dragon-mobile-slash-contact.png`.
