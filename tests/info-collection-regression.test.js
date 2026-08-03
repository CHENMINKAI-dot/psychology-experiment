const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const utils = read('js/utils.js');
const state = read('js/state.js');
const phase = read('js/phases/info-collection.js');
const index = read('index.html');
const dataSpec = read('docs/superpowers/specs/2026-07-28-trial-behavior-data-design.md');

assert.ok(utils.includes('INFO_REVEAL_DELAY_MS = 3000'), 'the reveal delay must be three seconds');
assert.doesNotMatch(utils, /INFO_STEPS\s*=\s*18/, 'the old 18-step constant must be removed');
assert.doesNotMatch(state, /stepsRemaining\s*:/, 'state must not keep a finite remaining-step counter');
assert.ok(state.includes('recordInfoCollectionSnapshot'), 'state must snapshot exploration data without step exhaustion');
assert.ok(phase.includes('INFO_REVEAL_DELAY_MS'), 'information collection must use the shared reveal delay');
assert.ok(phase.includes('pendingNodeId'), 'information collection must track a pending reveal');
assert.ok(phase.includes('btn-to-planning'), 'planning must be available before exploration ends');
assert.ok(phase.includes('planningRequested'), 'planning clicks during a reveal must be queued');
assert.doesNotMatch(phase, /exploredCount|remainingSeconds|statusText/, 'info panel must not show exploration or countdown text');
assert.ok(phase.includes('priest_c.webp'), 'original priest legend must remain in the info panel');
assert.match(phase, /flex-direction:column[\s\S]*priest_c\.webp[\s\S]*btn-to-planning/, 'info panel must stack priest legend above planning button');
assert.ok(index.includes('等待 3 秒') || index.includes('等待3秒'), 'tutorial must explain the three-second reveal delay');
assert.doesNotMatch(index, /共18步|合理分配步数/, 'tutorial must not describe the removed 18-step limit');
assert.ok(dataSpec.includes('用户进入路线规划时'), 'data design must snapshot on transition to planning');
assert.doesNotMatch(dataSpec, /步数耗尽时/, 'data design must not depend on step exhaustion');

console.log('PASS: unlimited exploration contracts are present');
