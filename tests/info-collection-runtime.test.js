const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const scheduleSource = read('js/fixed-experiment-schedule.js');
const stateSource = read('js/state.js');

const context = vm.createContext({
  console,
  PRIEST_TYPES: [
    { id: 'A', sigma: 50 },
    { id: 'B', sigma: 60 },
    { id: 'C', sigma: 70 },
    { id: 'D', sigma: 80 },
  ],
  now: () => 123456,
  saveToLocalStorage: () => {},
  localStorage: { setItem() {}, removeItem() {} },
});
vm.runInContext(scheduleSource, context, { filename: 'fixed-experiment-schedule.js' });
vm.runInContext(stateSource, context, { filename: 'state.js' });
const GameState = vm.runInContext('GameState', context);

GameState.subjectId = 'TEST';
GameState.onStateChange = null;
GameState.initTrial();

for (let nodeId = 1; nodeId <= 19; nodeId++) GameState.moveToNode(nodeId);

assert.strictEqual(GameState.explorationCount, 19);
assert.strictEqual(GameState.currentTrialData.phase1.steps.length, 19);
assert.strictEqual(GameState.currentTrialData.phase1.explorationOrder.length, 19);
assert.ok(GameState.currentTrialData.phase1.revealedNodes.includes(19));
assert.strictEqual(GameState.stepsRemaining, undefined);
console.log('PASS: exploration can continue beyond the old 18-step limit');


const phaseSource = read('js/phases/info-collection.js');
let timeoutCallback = null;
let timeoutDelay = null;
let intervalCallback = null;
let planningClick = null;
const infoPanel = { style: {}, innerHTML: '' };
const fakeDocument = {
  getElementById(id) {
    if (id === 'info-panel') return infoPanel;
    if (id === 'btn-to-planning') return {
      addEventListener(event, callback) {
        if (event === 'click') planningClick = callback;
      },
    };
    return null;
  },
  querySelector() { return null; },
  createElement() { return { style: {}, remove() {} }; },
  body: { appendChild() {} },
};
const phaseContext = vm.createContext({
  console,
  document: fakeDocument,
  Date,
  INFO_REVEAL_DELAY_MS: 3000,
  GameState: {
    explorationCount: 0,
    nodes: [],
    canMoveTo: () => ({ ok: true }),
    getAccessibleNodes: () => [],
    moveToNode(nodeId) { this.movedNode = nodeId; },
    recordInfoCollectionSnapshot() { this.snapshotCount = (this.snapshotCount || 0) + 1; },
    setPhase(phase) { this.phase = phase; },
  },
  MapRenderer: {
    nodeElements: {},
    svg: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
    render() {},
    highlightAccessibleNodes() {},
  },
  setTimeout(callback, delay) {
    timeoutCallback = callback;
    timeoutDelay = delay;
    return 1;
  },
  clearTimeout() {},
  setInterval(callback) {
    intervalCallback = callback;
    return 2;
  },
  clearInterval() {},
});
vm.runInContext(phaseSource, phaseContext, { filename: 'info-collection.js' });
const InfoCollectionPhase = vm.runInContext('InfoCollectionPhase', phaseContext);
InfoCollectionPhase.enter();
InfoCollectionPhase.handleNodeClick(7);
assert.strictEqual(timeoutDelay, 3000);
assert.strictEqual(vm.runInContext('GameState.movedNode', phaseContext), undefined);
assert.ok(infoPanel.innerHTML.includes('3') || infoPanel.innerHTML.includes('2'));
assert.strictEqual(typeof planningClick, 'function');
planningClick();
assert.strictEqual(vm.runInContext('GameState.phase', phaseContext), undefined);
assert.strictEqual(vm.runInContext('InfoCollectionPhase.planningRequested', phaseContext), true);
assert.strictEqual(typeof intervalCallback, 'function');
timeoutCallback();
assert.strictEqual(vm.runInContext('GameState.movedNode', phaseContext), 7);
assert.strictEqual(vm.runInContext('GameState.phase', phaseContext), 'route-planning');
console.log('PASS: node reveal waits three seconds and planning requests are queued');
