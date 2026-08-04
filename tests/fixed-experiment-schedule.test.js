const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const scheduleSource = read('js/fixed-experiment-schedule.js');
const context = vm.createContext({ console });
vm.runInContext(scheduleSource, context, { filename: 'fixed-experiment-schedule.js' });
const schedule = vm.runInContext('FIXED_EXPERIMENT_SCHEDULE', context);

assert.strictEqual(schedule.version, 'fixed-v2');
assert.strictEqual(schedule.seedStratification, 'trial-balanced-v1');
assert.strictEqual(schedule.trials.length, 20);

const ids = Array.from({ length: 30 }, (_, index) => String(index + 1));
const totalCounts = { A: 0, B: 0, C: 0, D: 0 };
const allSeeds = { A: [], B: [], C: [], D: [] };

for (const [trialIndex, trial] of schedule.trials.entries()) {
  assert.deepStrictEqual(Object.keys(trial.priestAssignments).sort((a, b) => Number(a) - Number(b)), ids);
  assert.deepStrictEqual(Object.keys(trial.seedPositions).sort((a, b) => Number(a) - Number(b)), ids);

  const counts = { A: 0, B: 0, C: 0, D: 0 };
  for (const id of ids) {
    const type = trial.priestAssignments[id];
    assert.ok(counts[type] !== undefined, `unknown priest type at trial ${trialIndex + 1}, node ${id}`);
    counts[type]++;
    totalCounts[type]++;
    const seed = trial.seedPositions[id];
    assert.ok(Number.isFinite(seed), `seed must be numeric at trial ${trialIndex + 1}, node ${id}`);
    assert.ok(seed >= -180 && seed <= 180, `seed out of range at trial ${trialIndex + 1}, node ${id}`);
    allSeeds[type].push(seed);
  }

  assert.deepStrictEqual(Object.values(counts).sort((a, b) => a - b), [7, 7, 8, 8]);
}

assert.deepStrictEqual(totalCounts, { A: 150, B: 150, C: 150, D: 150 });
for (const type of Object.keys(allSeeds)) {
  assert.strictEqual(allSeeds[type].length, 150);
  const trialMeans = schedule.trials.map(trial => {
    const values = Object.keys(trial.seedPositions)
      .filter(id => trial.priestAssignments[id] === type)
      .map(id => Math.abs(trial.seedPositions[id]));
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  });
  const globalMean = trialMeans.reduce((sum, value) => sum + value, 0) / trialMeans.length;
  const range = Math.max(...trialMeans) - Math.min(...trialMeans);
  assert.ok(range / globalMean <= 0.45, `${type} per-trial absolute-seed means are not stratified enough`);
}

function sampleVariance(values) {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
}

function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const value = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * value);
  const polynomial = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - polynomial * Math.exp(-value * value));
}

function truncatedNormalVariance(sigma) {
  const a = 180 / sigma;
  const phi = Math.exp(-0.5 * a * a) / Math.sqrt(2 * Math.PI);
  const probability = erf(a / Math.sqrt(2));
  return sigma * sigma * (1 - (2 * a * phi) / probability);
}

const sigmas = { A: 10, B: 30, C: 50, D: 70 };
const ratios = Object.entries(sigmas).map(([type, sigma]) => {
  const ratio = sampleVariance(allSeeds[type]) / truncatedNormalVariance(sigma);
  assert.ok(Math.abs(ratio - 1) <= 0.01, `${type} variance ratio should be within 1% of 1.00, got ${ratio}`);
  return ratio;
});
assert.ok(Math.max(...ratios) - Math.min(...ratios) <= 0.02, 'variance ratios must be balanced across priest types');

console.log('PASS: fixed schedule satisfies count and variance constraints');
