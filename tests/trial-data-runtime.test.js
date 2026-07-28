const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const source = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'state.js'), 'utf8');
const context = vm.createContext({
  console,
  INFO_STEPS: 18,
  PRIEST_TYPES: [
    { id: 'A', sigma: 50 },
    { id: 'B', sigma: 60 },
    { id: 'C', sigma: 70 },
    { id: 'D', sigma: 80 },
  ],
  shuffle: values => values.slice(),
  now: () => 123456,
  saveToLocalStorage: () => {},
  localStorage: { setItem() {}, removeItem() {} },
});
vm.runInContext(source, context, { filename: 'state.js' });
const GameState = vm.runInContext('GameState', context);

GameState.subjectId = 'TEST';
GameState.onStateChange = null;
GameState.initTrial();
GameState.moveToNode(1);
GameState.setPlannedRoute([1, 3, 7, 15]);
GameState.recordPriestResult({ nodeId: 1, priestType: 'A', sliderTheta: 42 });
GameState.finalizeTrial();

const trial = GameState.allTrialsData[0];
assert.deepStrictEqual(JSON.parse(JSON.stringify(trial.phase1.explorationOrder[0])), {
  step: 1,
  nodeId: 1,
  positionCode: 'L1',
  fromNodeId: 0,
  fromPositionCode: 'ROOT',
  timestamp: 123456,
});
assert.deepStrictEqual(JSON.parse(JSON.stringify(trial.phase2.plannedRouteDetails[3])), {
  order: 4,
  nodeId: 15,
  positionCode: 'L1U2L3L4',
});
assert.strictEqual(trial.phase1.nodeTypesByPosition.L1, 'A');
assert.strictEqual(trial.phase3.trials[0].positionCode, 'L1');
assert.deepStrictEqual(JSON.parse(JSON.stringify(trial.phase3.trials[0].thetaRange)), { lower: -42, upper: 42 });
console.log('PASS: trial behavior data is recorded at runtime');
