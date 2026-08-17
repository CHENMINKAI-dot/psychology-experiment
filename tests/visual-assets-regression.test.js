const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const sha256 = relative => crypto
  .createHash('sha256')
  .update(fs.readFileSync(path.join(root, relative)))
  .digest('hex');

const protectedFiles = {
  'js/state.js': '0cc5d25a6cbda92d8357915bb13b77358adab53fb3884da4a2e178aa2d8142f8',
  'js/data.js': 'afcdf255afe5b79ebb15461d18cc8008e2f3d3cad900167b897e1385b8712f06',
  'js/render.js': '3e17555391ad52a82862fe674676ab818d92b1e282f38287babd6e95b8ff26c0',
  'js/ring-task.js': '62a5b11836a3cde64028f4fb9b68707ef98c15eac206690cd46d960946a7d61d',
  'js/phases/info-collection.js': 'bb58fa29a9af897611fea9110f1817cea793ad80aea1ad7c30358ba260debb9c',
  'js/phases/route-planning.js': 'ffc11517d3fd63e036831b503a5127f33eda83a5e1b3cf076882acae210e1ae2',
  'js/phases/plan-execution.js': '14523ae71e1c4f77c06c289a54ee94597f9a1fef82441739346a3a002e974f04',
};

for (const [relative, expected] of Object.entries(protectedFiles)) {
  assert.strictEqual(sha256(relative), expected, `protected file changed: ${relative}`);
}

const index = read('index.html');
const css = read('css/style.css');
const dragon = read('js/phases/dragon.js');
const runtimeSchedule = read('js/runtime-experiment-schedule.js');
const state = read('js/state.js');
const execution = read('js/phases/plan-execution.js');
const data = read('js/data.js');

for (const id of ['btn-start', 'btn-intro', 'btn-settings', 'btn-subject-confirm']) {
  assert.ok(index.includes(`id="${id}"`), `landing interaction must remain: ${id}`);
}

for (const retiredFrame of [
  'landing-menu-frame-hd.png',
  'landing-screen-frame-hd.png',
]) {
  assert.ok(
    !css.includes(retiredFrame),
    `landing production CSS must not reference retired frame image: ${retiredFrame}`
  );
}
assert.ok(
  /dragon-boss-front-hd\.(?:png|webp)/.test(dragon),
  'dragon battle must reference the approved frontal dragon scene'
);
assert.ok(
  /reward-hall-hd\.(?:png|webp)/.test(css),
  'trial result must reference the approved reward hall scene'
);

for (const text of ['战力', '对巨龙伤害', '获得赏金', '累计金币']) {
  assert.ok(dragon.includes(text), `trial result information must remain: ${text}`);
}

assert.match(index, /runtime-experiment-schedule\.js/, 'runtime schedule must be loaded');
assert.match(runtimeSchedule, /RUNTIME_TRUE_SIGMAS/, 'runtime schedule must keep fixed true sigmas');
assert.match(state, /createRuntimeExperimentSchedule/, 'state must generate runtime schedules');
assert.match(state, /psych-experiment-schedule/, 'runtime schedules must be persisted');
assert.doesNotMatch(state, /getFixedExperimentTrial\(/, 'active state must not read fixed schedule trials');
assert.match(execution, /GameState\.getCurrentTrialSchedule\(\)/, 'execution must read active runtime schedule');
assert.doesNotMatch(execution, /getFixedExperimentTrial\(/, 'execution must not read fixed schedule trials');
assert.match(data, /GameState\.getScheduleVersion\(\)/, 'exports must record active schedule version');
assert.match(index, /每个节点.*随机选择一位/, 'participant instructions must describe per-node random choice');
assert.doesNotMatch(index, /不放回/, 'participant instructions must hide without-replacement mechanics');

assert.ok(
  dragon.includes("GameState.recordDragonResult(damage, goldEarned)"),
  'dragon result recording must remain unchanged'
);
assert.ok(
  dragon.includes("GameState.finalizeTrial()"),
  'trial finalization must remain unchanged'
);
assert.ok(
  dragon.includes("GameState.setPhase('trial-result')"),
  'settlement transition must remain unchanged'
);

const revisionMarker = 'VISUAL REVISION 4 - HIGH-DENSITY ASSET INTEGRATION';
const revisionStart = css.indexOf(revisionMarker);
assert.ok(revisionStart >= 0, 'revision 4 marker must exist');
const revision = css.slice(revisionStart);

const modalRule = revision.match(/\.landing-modal\s*\{([\s\S]*?)\}/);
assert.ok(modalRule, 'revision 4 must include a responsive landing modal rule');
assert.match(modalRule[1], /min-width:\s*0/, 'landing modal must not force desktop width on mobile');
assert.match(modalRule[1], /max-height:\s*calc\(100(?:d)?vh/, 'landing modal must fit inside the viewport');
assert.match(modalRule[1], /overflow-y:\s*auto/, 'oversized modal content must scroll internally');
assert.match(
  revision,
  /@media \(max-width: 560px\)[\s\S]*?\.result-card\s*\{[\s\S]*?width:\s*calc\(100% - 24px\)/,
  'reward card must fit inside a 390px mobile viewport'
);
assert.match(
  revision,
  /@media \(max-width: 560px\)[\s\S]*?\.result-card\s*\{[\s\S]*?min-width:\s*0/,
  'reward card must override the desktop min-width on mobile'
);

for (const forbiddenSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#ring-task-overlay',
  '#ring-task-container', '#feedback-overlay', '.feedback-card', '#experiment-end'
]) {
  assert.ok(
    !revision.includes(forbiddenSelector),
    `revision 4 must not style protected area: ${forbiddenSelector}`
  );
}

const revision5Marker = 'VISUAL REVISION 5 - FULL-SCREEN LANDING FRAME';
const revision5Start = css.indexOf(revision5Marker);
assert.ok(revision5Start >= 0, 'revision 5 marker must exist');
const revision5 = css.slice(revision5Start);
assert.match(revision5, /\.landing-menu\s*\{[\s\S]*?background:\s*none/, 'central menu must remain independent from the edge border');
assert.match(revision5, /\.landing-menu\s*\{[\s\S]*?aspect-ratio:\s*auto/, 'central menu must not keep the portrait aspect ratio');
assert.match(revision5, /\.landing-title\s*\{[\s\S]*?white-space:\s*nowrap/, 'landing title must remain on one line inside the edge border');

for (const forbiddenSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#info-panel', '#dragon-scene',
  '#trial-result', '.result-card', '#ring-task-overlay', '#experiment-end'
]) {
  assert.ok(!revision5.includes(forbiddenSelector), `revision 5 must only style landing UI: ${forbiddenSelector}`);
}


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

for (const forbiddenSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#info-panel', '#dragon-scene',
  '#trial-result', '.result-card', '#ring-task-overlay', '#experiment-end'
]) {
  assert.ok(!revision6.includes(forbiddenSelector), `revision 6 must only style landing UI: ${forbiddenSelector}`);
}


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
assert.match(revision7, /42%\s*\{\s*opacity:\s*0\.5/, 'title sweep peak opacity must be 50%');
assert.match(revision7, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.landing-title::before\s*\{[\s\S]*?animation:\s*none/, 'reduced motion must stop the title sweep');
assert.match(revision7, /@media \(max-width: 560px\)[\s\S]*?\.dragon-battle-hud\s*\{[\s\S]*?width:\s*calc\(100% - 20px\)/, 'mobile HUD must fit the viewport');

for (const protectedSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#info-panel', '#trial-result',
  '.result-card', '#ring-task-overlay', '#feedback-overlay', '#experiment-end'
]) {
  assert.ok(!revision7.includes(protectedSelector), `revision 7 must not style protected experiment area: ${protectedSelector}`);
}

const revision8Marker = 'VISUAL REVISION 8 - STRETCHED LANDING FRAME BUTTONS';
const revision8Start = css.indexOf(revision8Marker);
assert.ok(revision8Start >= 0, 'revision 8 marker must exist');
const revision8 = css.slice(revision8Start);

const framedButtonRule = revision8.match(/\.btn-landing\s*\{([\s\S]*?)\}/);
assert.ok(framedButtonRule, 'revision 8 must define framed landing buttons');
assert.match(framedButtonRule[1], /url\('\.\.\/assets\/landing-menu-frame-hd-1\.(?:png|webp)'\)/, 'landing buttons must use the approved frame asset');
assert.match(framedButtonRule[1], /background-size:\s*100%\s+100%/, 'landing frame must stretch to the button bounds');
assert.match(framedButtonRule[1], /aspect-ratio:\s*480\s*\/\s*137/, 'landing buttons must preserve the source frame proportion');
assert.match(revision8, /\.btn-landing:hover\s*\{[\s\S]*?url\('\.\.\/assets\/landing-menu-frame-hd-1\.(?:png|webp)'\)/, 'hover state must retain the frame asset');
assert.match(revision8, /\.btn-landing::after\s*\{[\s\S]*?content:\s*none/, 'legacy button overlay must not cover the frame artwork');

for (const protectedSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#info-panel', '#dragon-scene',
  '#trial-result', '.result-card', '#ring-task-overlay', '#feedback-overlay', '#experiment-end'
]) {
  assert.ok(!revision8.includes(protectedSelector), `revision 8 must only style landing controls: ${protectedSelector}`);
}

assert.ok(
  /url\('\.\.\/assets\/像素风勇者斗巨龙_游戏封面_金红勇者\.(?:png|webp)'\)/.test(css),
  'landing page must retain its approved cover background asset'
);

const revision9Marker = 'VISUAL REVISION 9 - ROUNDED LANDING BUTTON PANEL';
const revision9Start = css.indexOf(revision9Marker);
assert.ok(revision9Start >= 0, 'revision 9 marker must exist');
const revision9 = css.slice(revision9Start);

const buttonPanelRule = revision9.match(/\.landing-buttons\s*\{([\s\S]*?)\}/);
assert.ok(buttonPanelRule, 'revision 9 must define the rounded button panel');
assert.match(buttonPanelRule[1], /width:\s*min\(370px,\s*100%\)/, 'desktop panel must closely wrap the 350px framed buttons');
assert.match(buttonPanelRule[1], /padding:\s*8px\s+10px/, 'desktop panel must provide a small proportional inset');
assert.match(buttonPanelRule[1], /background:\s*rgba\(6,\s*3,\s*9,\s*0\.28\)/, 'panel must remain nearly transparent');
assert.match(buttonPanelRule[1], /border-radius:\s*18px/, 'panel must be a rounded rectangle');
assert.match(revision9, /@media \(max-width: 560px\)[\s\S]*?\.landing-buttons\s*\{[\s\S]*?width:\s*min\(300px,\s*100%\)/, 'mobile panel must shrink with the framed buttons');

for (const protectedSelector of [
  '#app', '#hud', '#main-area', '#map-container', '#info-panel', '#dragon-scene',
  '#trial-result', '.result-card', '#ring-task-overlay', '#feedback-overlay', '#experiment-end'
]) {
  assert.ok(!revision9.includes(protectedSelector), `revision 9 must only style the landing button area: ${protectedSelector}`);
}

const revision10Marker = 'VISUAL REVISION 10 - INVISIBLE LANDING BUTTON PANEL';
const revision10Start = css.indexOf(revision10Marker);
assert.ok(revision10Start >= 0, 'revision 10 marker must exist');
const revision10 = css.slice(revision10Start);
const invisiblePanelRule = revision10.match(/\.landing-buttons\s*\{([\s\S]*?)\}/);
assert.ok(invisiblePanelRule, 'revision 10 must define the invisible landing panel');
assert.match(invisiblePanelRule[1], /background:\s*transparent/, 'landing panel background must be transparent');
assert.match(invisiblePanelRule[1], /border:\s*0/, 'landing panel border must be removed');
assert.match(invisiblePanelRule[1], /box-shadow:\s*none/, 'landing panel shadow must be removed');
assert.match(invisiblePanelRule[1], /backdrop-filter:\s*none/, 'landing panel blur must be removed');

const revision11Marker = 'VISUAL REVISION 11 - REMOVE BUTTON OUTER HALO';
const revision11Start = css.indexOf(revision11Marker);
assert.ok(revision11Start >= 0, 'revision 11 marker must exist');
const revision11 = css.slice(revision11Start);
const buttonHaloRule = revision11.match(/\.btn-landing\s*\{([\s\S]*?)\}/);
assert.ok(buttonHaloRule, 'revision 11 must define the button outer-halo removal');
assert.match(buttonHaloRule[1], /box-shadow:\s*none/, 'button outer rectangle shadow must be removed');
assert.match(buttonHaloRule[1], /filter:\s*none/, 'button outer drop-shadow must be removed');
assert.match(revision11, /\.btn-landing:hover\s*\{[\s\S]*?box-shadow:\s*none/, 'hover state must not restore the outer rectangle shadow');
assert.match(revision11, /\.btn-landing:hover\s*\{[\s\S]*?filter:\s*brightness\(1\.12\)\s+saturate\(1\.12\)/, 'hover state may retain brightness without an outer halo');

const revision12Marker = 'VISUAL REVISION 12 - SOFT TEXT-CLIPPED TITLE SHEEN';
const revision12Start = css.indexOf(revision12Marker);
assert.ok(revision12Start >= 0, 'revision 12 marker must exist');
const revision12 = css.slice(revision12Start);
const softTitleRule = revision12.match(/\.landing-title\s*\{([\s\S]*?)\}/);
assert.ok(softTitleRule, 'revision 12 must define the soft title sheen');
assert.match(softTitleRule[1], /background-clip:\s*text/, 'soft sheen must remain clipped to title glyphs');
assert.match(softTitleRule[1], /background-size:\s*300%\s+100%,\s*100%\s+100%/, 'soft sheen must use a broad moving gradient layer');
assert.match(softTitleRule[1], /animation:\s*landing-title-sheen\s+4\.8s/, 'soft sheen must use a slower 4.8-second cycle');
assert.match(revision12, /\.landing-title::before\s*\{[\s\S]*?content:\s*none/, 'rectangular title overlay must be removed');
assert.match(revision12, /rgba\(255,\s*249,\s*204,\s*0\.5\)/, 'soft sheen peak must remain 50% transparent');
assert.match(softTitleRule[1], /animation:[\s\S]*?cubic-bezier/, 'soft sheen must use eased motion');
assert.match(revision12, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.landing-title\s*\{[\s\S]*?animation:\s*none/, 'reduced motion must disable the soft sheen');

const revision13Marker = 'VISUAL REVISION 13 - DRAGON ONE-SLASH VFX SEQUENCE';
const revision13Start = css.indexOf(revision13Marker);
assert.ok(revision13Start >= 0, 'revision 13 marker must exist');
const revision13 = css.slice(revision13Start);

for (const hook of [
  'slash-sequence',
  'slash-vector-overlay',
  'slash-vector-glow',
  'slash-vector-core',
  'slash-vector-afterimage',
  'slash-vector-impact',
]) {
  assert.ok(dragon.includes(hook), `dragon phase must reference SVG slash hook: ${hook}`);
}

assert.match(revision13, /\.slash-sequence\s*\{/, 'revision 13 must define the slash sequence layer');
assert.match(revision13, /\.slash-arc-overlay\s*\{[\s\S]*?width:\s*min\(92vw,\s*1380px\)/, 'main slash must span most of the scene');
assert.match(revision13, /\.slash-impact-overlay\s*\{[\s\S]*?mix-blend-mode:\s*(?:screen|plus-lighter)/, 'impact must blend as light over the dragon');
assert.match(revision13, /@keyframes slash-arc-entry[\s\S]*?@keyframes slash-contact-burst/, 'revision 13 must define entry and contact animations');
assert.match(revision13, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.slash-arc-overlay[\s\S]*?animation:\s*none/, 'reduced motion must disable slash travel');

assert.ok(!/dragon-slash-arc-hd\.png/.test(dragon), 'dragon phase must not depend on the generated arc bitmap');
assert.ok(/dragon-slash-impact-hd\.(?:png|webp)/.test(dragon), 'dragon phase must use the approved impact texture at contact');
assert.match(dragon, /createElementNS[\s\S]*?'svg'/, 'dragon phase must construct an SVG slash overlay');

const revision14Marker = 'VISUAL REVISION 14 - DESKTOP HORIZONTAL SLASH AND WIDE DRAGON SCALE';
const revision14Start = css.indexOf(revision14Marker);
assert.ok(revision14Start >= 0, 'revision 14 marker must exist');
const revision14 = css.slice(revision14Start);
assert.match(revision14, /@media \(min-width: 561px\)[\s\S]*?\.slash-arc-overlay\s*\{[\s\S]*?width:\s*min\(126vw,\s*2200px\)/, 'desktop slash must exceed the viewport width');
assert.match(revision14, /@media \(min-width: 561px\)[\s\S]*?animation:\s*slash-arc-horizontal-entry/, 'desktop slash must travel horizontally');
assert.match(revision14, /@keyframes slash-arc-horizontal-entry[\s\S]*?translate\(-120vw,\s*0\)[\s\S]*?translate\(120vw,\s*0\)/, 'desktop slash must enter and exit through the side edges');
assert.match(revision14, /@media \(min-width: 1600px\)[\s\S]*?\.dragon-image\s*\{[\s\S]*?object-fit:\s*contain/, 'wide desktop dragon must stop scaling by cover-cropping');

const revision15Marker = 'VISUAL REVISION 15 - WIDE DRAGON BACKDROP FILL';
const revision15Start = css.indexOf(revision15Marker);
assert.ok(revision15Start >= 0, 'revision 15 marker must exist');
const revision15 = css.slice(revision15Start);
assert.match(revision15, /\.dragon-visual::before\s*\{[\s\S]*?dragon-boss-front-hd\.(?:png|webp)/, 'wide desktop must use a dimmed dragon backdrop to fill contain margins');
assert.match(revision15, /\.dragon-visual::before\s*\{[\s\S]*?filter:\s*blur\(/, 'wide backdrop must be softened behind the foreground dragon');
assert.match(revision15, /\.slash-arc-overlay\s*\{[\s\S]*?width:\s*min\(150vw,\s*2600px\)/, 'desktop slash artwork must be wide enough to cross the viewport');

assert.match(revision15, /\.slash-arc-overlay\s*\{[\s\S]*?max-width:\s*2600px/, 'desktop slash must override the old 1380px max-width');

const revision16Marker = 'VISUAL REVISION 16 - DESKTOP SLASH BALANCE';
const revision16Start = css.indexOf(revision16Marker);
assert.ok(revision16Start >= 0, 'revision 16 marker must exist');
const revision16 = css.slice(revision16Start);
assert.match(revision16, /\.slash-arc-overlay\s*\{[\s\S]*?width:\s*min\(135vw,\s*2400px\)/, 'desktop slash must remain wide but balanced');
assert.match(revision16, /\.slash-arc-overlay\s*\{[\s\S]*?max-width:\s*2400px/, 'desktop slash balanced override must win over earlier max-widths');


const revision17Marker = 'VISUAL REVISION 17 - SVG PATH SLASH AND DESKTOP DRAGON FIT';
const revision17Start = css.indexOf(revision17Marker);
assert.ok(revision17Start >= 0, 'revision 17 marker must exist');
const revision17 = css.slice(revision17Start);
assert.match(revision17, /\.slash-vector-overlay\s*\{/, 'revision 17 must define the full-scene SVG overlay');
for (const selector of ['slash-vector-glow', 'slash-vector-core', 'slash-vector-afterimage']) {
  assert.ok(revision17.includes(`.${selector}`), `revision 17 must define SVG path layer: ${selector}`);
}
assert.match(revision17, /stroke-dasharray:/, 'SVG slash must animate a moving path segment');
assert.match(revision17, /@keyframes slash-vector-travel/, 'SVG slash must use path-travel animation');
assert.match(revision17, /@media \(min-width: 1000px\)[\s\S]*?\.dragon-image\s*\{[\s\S]*?object-fit:\s*contain/, 'all desktop viewports must use contained dragon artwork');
assert.match(revision17, /@media \(min-width: 1000px\)[\s\S]*?\.dragon-visual::before[\s\S]*?dragon-boss-front-hd\.(?:png|webp)/, 'desktop contain margins must use a dimmed backdrop');


const revision18Marker = 'VISUAL REVISION 18 - IMPACT TEXTURE AND BOSS FEEDBACK';
const revision18Start = css.indexOf(revision18Marker);
assert.ok(revision18Start >= 0, 'revision 18 marker must exist');
const revision18 = css.slice(revision18Start);
assert.ok(fs.existsSync(path.join(root, 'assets', 'dragon-slash-impact-hd.png')) || fs.existsSync(path.join(root, 'assets', 'dragon-slash-impact-hd.webp')), 'impact texture must exist');
for (const hook of ['slash-vector-impact-texture', 'dragon-boss-impact']) {
  assert.ok(dragon.includes(hook), `dragon phase must reference impact feedback hook: ${hook}`);
}
assert.match(revision18, /\.slash-vector-impact-texture\s*\{[\s\S]*?mix-blend-mode:\s*screen/, 'impact texture must blend as light');
assert.match(revision18, /\.slash-sequence\.is-contact\s+\.slash-vector-impact-texture[\s\S]*?animation:/, 'impact texture must appear at contact');
assert.match(revision18, /@keyframes dragon-boss-recoil[\s\S]*?brightness\(/, 'boss must visibly recoil and flash');
assert.match(revision18, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?dragon-boss-impact[\s\S]*?animation:\s*none/, 'reduced motion must disable boss recoil animation');
console.log('PASS: formal assets are integrated without modifying protected experiment modules');
















const revision19Marker = 'VISUAL REVISION 19 - EMPHASIZED TITLE SHEEN WITHOUT SIDE LINES';
const revision19Start = css.indexOf(revision19Marker);
assert.ok(revision19Start >= 0, 'revision 19 marker must exist');
const revision19 = css.slice(revision19Start);
assert.match(revision19, /\.landing-title::after\s*\{[\s\S]*?display:\s*none/, 'landing title must not render the old side line decoration');
assert.match(revision19, /--landing-sheen-peak:\s*rgba\(/, 'landing title sheen must expose a tunable soft highlight');
assert.match(revision19, /@keyframes landing-title-sheen-emphasis/, 'landing title must use the revised visible-but-soft sheen animation');
assert.match(revision19, /animation:\s*landing-title-sheen-emphasis\s+[0-9.]+s/, 'landing title sheen timing must be explicitly controlled');
assert.match(revision19, /\.dragon-visual::before\s*\{[\s\S]*?radial-gradient\([^;]+center/, 'dragon backdrop must use a center-weighted radial blend');
assert.match(revision19, /\.dragon-visual::before\s*\{[\s\S]*?mask-image:\s*radial-gradient/, 'dragon backdrop must fade toward the outer edges');
assert.match(revision19, /\.dragon-visual::before\s*\{[\s\S]*?filter:\s*blur\(1[0-9]px\)/, 'dragon backdrop edge blur must remain restrained');

const revision20Marker = 'VISUAL REVISION 20 - SLOWER BRIGHTER SHEEN AND STRONGER EDGE BLUR';
const revision20Start = css.indexOf(revision20Marker);
assert.ok(revision20Start >= 0, 'revision 20 marker must exist');
const revision20 = css.slice(revision20Start);
assert.match(revision20, /animation:\s*landing-title-sheen-emphasis\s+3s\s+/, 'title sheen must use a 3 second cycle');
assert.match(revision20, /--landing-sheen-peak:\s*rgba\([^,]+,\s*[^,]+,\s*[^,]+,\s*0\.(9[0-9]|1)\)/, 'title sheen peak must be visibly brighter');
assert.match(revision20, /@keyframes landing-title-sheen-emphasis[\s\S]*?88%[\s\S]*?-48%/, 'title sheen must travel more slowly across the title');
assert.match(revision20, /\.dragon-visual::before\s*\{[\s\S]*?filter:\s*blur\(2[0-9]px\)/, 'dragon backdrop edges must use a strong blur');
assert.match(revision20, /\.dragon-visual::before\s*\{[\s\S]*?mask-image:\s*radial-gradient[\s\S]*?78%/, 'strong blur must remain concentrated toward the image edges');



const revision21Marker = 'VISUAL REVISION 21 - SMOOTH SINGLE-HIT COMPOSITING';
const revision21Start = css.indexOf(revision21Marker);
assert.ok(revision21Start >= 0, 'revision 21 marker must exist');
const revision21 = css.slice(revision21Start);
const startFightStart = dragon.indexOf('async _startFight()');
const slashHelperStart = dragon.indexOf('_showSlashEffect(parent)');
const startFightSection = dragon.slice(startFightStart, slashHelperStart);
assert.doesNotMatch(startFightSection, /dragon\.classList\.add\('dragon-impact'\)/, 'fight start must not stack the legacy dragon impact animation');
assert.doesNotMatch(startFightSection, /dragon\.classList\.add\('dragon-hurt'\)/, 'fight start must not stack the legacy hurt filter animation');
assert.match(dragon, /parent\.classList\.add\('battle-shaking'\)/, 'screen shake must begin at slash contact');
assert.match(dragon, /_slashTimers/, 'slash timers must be tracked for cleanup');
assert.match(revision21, /\.battle-shaking\s*\{[\s\S]*?animation:\s*battle-shake\s+260ms/, 'screen shake must be shorter and less abrupt');
assert.match(revision21, /\.dragon-sprite\.dragon-boss-impact\s*\{[\s\S]*?animation:\s*dragon-boss-hit\s+560ms/, 'dragon hit must use one dedicated smooth animation');
assert.match(revision21, /@keyframes dragon-boss-hit[\s\S]*?filter:\s*brightness\(/, 'dedicated hit animation must retain readable feedback');
assert.match(revision21, /\.slash-vector-glow\s*\{[\s\S]*?filter:\s*blur\(6px\)/, 'slash glow blur must be reduced for smoother compositing');
assert.match(revision21, /\.slash-vector-afterimage\s*\{[\s\S]*?filter:\s*blur\(2px\)/, 'slash afterimage blur must be reduced for smoother compositing');

const revision22Marker = 'VISUAL REVISION 22 - AMBER GOLD SLASH';
const revision22Start = css.indexOf(revision22Marker);
assert.ok(revision22Start >= 0, 'revision 22 marker must exist');
const revision22 = css.slice(revision22Start);
assert.match(revision22, /\.slash-vector-glow\s*\{[\s\S]*?stroke:\s*rgba\(\s*255,\s*168,\s*48/, 'slash glow must use amber gold');
assert.match(revision22, /\.slash-vector-afterimage\s*\{[\s\S]*?stroke:\s*rgba\(\s*255,\s*206,\s*96/, 'slash afterimage must use warm gold');
assert.match(revision22, /\.slash-vector-core\s*\{[\s\S]*?stroke:\s*#fff[0-9a-fA-F]{3}/, 'slash core must remain bright gold-white');
assert.doesNotMatch(revision22, /stroke:\s*rgba\(\s*117,\s*72,\s*255/, 'slash must not keep the purple stroke palette');
assert.match(revision22, /\.slash-vector-scar\s*\{[\s\S]*?rgba\(255,\s*148,\s*36/, 'slash scar trail must read as amber residue');

const revision23Marker = 'VISUAL REVISION 23 - THINNER SLASH GLOW LAYERS';
const revision23Start = css.indexOf(revision23Marker);
assert.ok(revision23Start >= 0, 'revision 23 marker must exist');
const revision23 = css.slice(revision23Start);
assert.match(revision23, /\.slash-vector-glow\s*\{[\s\S]*?stroke-width:\s*11px/, 'first thick slash glow must be quarter width');
assert.match(revision23, /\.slash-vector-afterimage\s*\{[\s\S]*?stroke-width:\s*4px/, 'second thick slash glow must be quarter width');

const revision24Marker = 'VISUAL REVISION 24 - SHARED DIAGONAL SLASH PATH';
const revision24Start = css.indexOf(revision24Marker);
assert.ok(revision24Start >= 0, 'revision 24 marker must exist');
const revision24 = css.slice(revision24Start);
assert.match(revision24, /\.slash-vector-overlay\s*\{[\s\S]*?--slash-angle:\s*24deg/, 'SVG slash must expose the shared diagonal angle');
assert.match(revision24, /\.slash-vector-overlay\s*\{[\s\S]*?transform:\s*rotate\(var\(--slash-angle\)\)/, 'SVG slash must use the shared diagonal rotation');
assert.match(revision24, /\.slash-vector-scar\s*\{[\s\S]*?rotate\(var\(--slash-angle\)\)/, 'contact scar must use the same slash angle');
assert.match(revision24, /\.slash-vector-overlay\s*\{[\s\S]*?transform-origin:\s*50%\s+50%/, 'SVG slash must rotate around the scene center');
assert.match(dragon, /const pathData = ['"']M -180 300 L 1180 300['"'];/, 'SVG slash must use one straight shared beam path');
assert.doesNotMatch(dragon, /const pathData = ['"'][^'"']*C[^'"']*['"'];/, 'SVG slash must not use a curved path that changes direction');

const revision25Marker = 'VISUAL REVISION 25 - INHERITED SHARED SLASH ANGLE';
const revision25Start = css.indexOf(revision25Marker);
assert.ok(revision25Start >= 0, 'revision 25 marker must exist');
const revision25 = css.slice(revision25Start);
assert.match(revision25, /\.slash-sequence\s*\{[\s\S]*?--slash-angle:\s*24deg/, 'slash angle must be defined on the shared sequence container');
assert.match(revision25, /\.slash-vector-overlay\s*\{[\s\S]*?transform:\s*rotate\(var\(--slash-angle\)\)/, 'main slash must inherit the shared angle');
assert.match(revision25, /\.slash-vector-scar\s*\{[\s\S]*?rotate\(var\(--slash-angle\)\)/, 'contact scar must inherit the shared angle');
