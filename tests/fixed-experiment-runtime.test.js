const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const runtimeSource = read('js/runtime-experiment-schedule.js');
const stateSource = read('js/state.js');
const executionSource = read('js/phases/plan-execution.js');

const scheduleContext = vm.createContext({ console, crypto: undefined, Math, Date });
vm.runInContext(runtimeSource, scheduleContext, { filename: 'runtime-experiment-schedule.js' });
const first = vm.runInContext('createRuntimeExperimentSchedule(123)', scheduleContext);
const second = vm.runInContext('createRuntimeExperimentSchedule(124)', scheduleContext);

assert.strictEqual(first.version, 'runtime-v1');
assert.strictEqual(first.trials.length, 20);
assert.notStrictEqual(first.seed, second.seed);
assert.notDeepStrictEqual(first.trials, second.trials);

for (const trial of first.trials) {
  const ids = Array.from({ length: 30 }, (_, index) => String(index + 1));
  assert.deepStrictEqual(Object.keys(trial.priestAssignments).sort((a, b) => Number(a) - Number(b)), ids);
  assert.deepStrictEqual(Object.keys(trial.seedPositions).sort((a, b) => Number(a) - Number(b)), ids);
  const counts = { A: 0, B: 0, C: 0, D: 0 };
  ids.forEach(id => {
    const type = trial.priestAssignments[id];
    assert.ok(Object.prototype.hasOwnProperty.call(counts, type));
    counts[type] += 1;
    assert.ok(trial.seedPositions[id] >= -180 && trial.seedPositions[id] <= 180);
  });
  assert.deepStrictEqual(Object.values(counts).sort((a, b) => a - b), [7, 7, 8, 8]);
}

const localStorage = {
  values: new Map(),
  getItem(key) { return this.values.get(key) || null; },
  setItem(key, value) { this.values.set(key, value); },
  removeItem(key) { this.values.delete(key); },
};
const stateContext = vm.createContext({
  console,
  PRIEST_TYPES: [
    { id: 'A', sigma: 50 },
    { id: 'B', sigma: 60 },
    { id: 'C', sigma: 70 },
    { id: 'D', sigma: 80 },
  ],
  now: () => 123456,
  localStorage,
  setTimeout,
  clearTimeout,
});
vm.runInContext(runtimeSource, stateContext, { filename: 'runtime-experiment-schedule.js' });
vm.runInContext(stateSource, stateContext, { filename: 'state.js' });
const gameState = vm.runInContext('GameState', stateContext);
gameState.startNewExperiment();
gameState.initTrial();
assert.strictEqual(gameState.getScheduleVersion(), 'runtime-v1');
assert.strictEqual(gameState.nodes.length, 31);
assert.strictEqual(gameState.currentTrialData.scheduleVersion, 'runtime-v1');
assert.ok(localStorage.getItem('psych-experiment-schedule'));

assert.ok(executionSource.includes('GameState.getCurrentTrialSchedule()'));
assert.ok(!executionSource.includes('getFixedExperimentTrial(GameState.currentTrial)'));

console.log('PASS: runtime experiment schedule changes per new experiment and persists during resume');
