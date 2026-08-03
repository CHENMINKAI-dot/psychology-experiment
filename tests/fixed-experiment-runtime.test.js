const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const state = read('js/state.js');
const execution = read('js/phases/plan-execution.js');

assert.ok(state.includes('FIXED_EXPERIMENT_SCHEDULE'), 'state must read the fixed experiment schedule');
assert.ok(state.includes('scheduleVersion'), 'trial data must record the schedule version');
assert.ok(execution.includes('getFixedExperimentTrial'), 'execution phase must read fixed seed positions');
assert.ok(!/const\s+trueSeed\s*=\s*sampleSeedPosition\(sigma\)/.test(execution), 'execution must not resample the true seed at submit time');
assert.ok(execution.includes('seedPositions'), 'execution phase must use fixed seed positions');

console.log('PASS: runtime reads fixed experimental variables');
