const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const routeSource = read('js/phases/route-planning.js');
const infoSource = read('js/phases/info-collection.js');
const cssSource = read('css/style.css');

assert.ok(routeSource.includes('btn-back-to-info'), 'route planning must render a back button before selection');
assert.ok(routeSource.includes('_returnToInfoCollection'), 'route planning must expose a return handler');
assert.ok(routeSource.includes("GameState.setPhase('info-collection')"), 'back action must return to information collection');
assert.ok(routeSource.includes('GameState.setPlannedRoute([])'), 'back action must clear a stale planned route');
assert.ok(routeSource.includes('当前已经选择了'), 'route planning must display the selected-node count');
assert.ok(routeSource.includes('btn-to-execution'), 'route planning must retain the execution button');
assert.ok(cssSource.includes('.route-planning-actions'), 'route planning actions need a dedicated layout class');
assert.ok(cssSource.includes('@media (max-width: 560px)'), 'route planning actions need narrow-screen rules');

let backClick = null;
let executionClick = null;
const infoPanel = { innerHTML: '' };
const button = id => ({
  addEventListener(event, callback) {
    if (event !== 'click') return;
    if (id === 'btn-back-to-info') backClick = callback;
    if (id === 'btn-to-execution') executionClick = callback;
  },
});
const fakeDocument = {
  getElementById(id) {
    if (id === 'info-panel') return infoPanel;
    if (id === 'btn-back-to-info' && infoPanel.innerHTML.includes('id="btn-back-to-info"')) return button(id);
    if (id === 'btn-to-execution' && infoPanel.innerHTML.includes('id="btn-to-execution"')) return button(id);
    return null;
  },
};

const nodes = {
  0: { id: 0, layer: 0, children: [1, 2] },
  1: { id: 1, layer: 1, children: [3, 4] },
  2: { id: 2, layer: 1, children: [5, 6] },
  3: { id: 3, layer: 2, children: [7, 8] },
  7: { id: 7, layer: 3, children: [15, 16] },
  15: { id: 15, layer: 4, children: [] },
};
const gameState = {
  nodes: Object.values(nodes),
  plannedRoute: [1, 3, 7, 15],
  getNode(id) { return nodes[id]; },
  setPlannedRoute(route) { this.plannedRoute = [...route]; },
  setPhase(phase) { this.phase = phase; },
};

const context = vm.createContext({
  console,
  document: fakeDocument,
  GameState: gameState,
  MapRenderer: {
    nodeElements: {},
    render() {},
    setNodeSelectable() {},
  },
  TOTAL_LAYERS: 4,
  setTimeout(callback) { callback(); },
});
vm.runInContext(routeSource, context, { filename: 'route-planning.js' });
const phase = vm.runInContext('RoutePlanningPhase', context);

phase.enter();
assert.strictEqual(typeof backClick, 'function', 'planning must expose the back action before any valid selection');
assert.ok(infoPanel.innerHTML.includes('选择层级 1 / 4 的节点'));
assert.ok(!infoPanel.innerHTML.includes('当前已经选择了'));
assert.strictEqual(executionClick, null, 'execution action is not shown before route completion');

phase.handleNodeClick(3);
assert.strictEqual(typeof backClick, 'function', 'an invalid node click must not hide the back action');
assert.ok(infoPanel.innerHTML.includes('选择层级 1 / 4 的节点'));

phase.handleNodeClick(1);
assert.ok(infoPanel.innerHTML.includes('当前已经选择了 1/4 个节点'));
assert.ok(!infoPanel.innerHTML.includes('btn-back-to-info'), 'the back action must disappear after the first valid selection');
assert.strictEqual(phase.selectedNodes.length, 1);

phase.handleNodeClick(3);
assert.ok(infoPanel.innerHTML.includes('当前已经选择了 2/4 个节点'));
phase.handleNodeClick(7);
assert.ok(infoPanel.innerHTML.includes('当前已经选择了 3/4 个节点'));
phase.handleNodeClick(15);
assert.ok(infoPanel.innerHTML.includes('当前已经选择了 4/4 个节点'));
assert.ok(!infoPanel.innerHTML.includes('btn-back-to-info'), 'completed planning must not restore the back action');
assert.strictEqual(typeof executionClick, 'function', 'completed planning must expose the execution action');
assert.deepStrictEqual(gameState.plannedRoute, [1, 3, 7, 15]);

backClick = null;
executionClick = null;
gameState.phase = undefined;
phase.enter();
backClick();
assert.strictEqual(gameState.phase, 'info-collection');
assert.strictEqual(phase.selectedNodes.length, 0);
assert.strictEqual(phase.currentLayer, 1);
assert.deepStrictEqual(gameState.plannedRoute, []);

// The existing queued auto-transition behavior is intentionally unchanged.
assert.ok(infoSource.includes('planningRequested'));
assert.ok(infoSource.includes("GameState.setPhase('route-planning')"));

console.log('PASS: route planning hides back navigation after selection and reports selected-node progress');
