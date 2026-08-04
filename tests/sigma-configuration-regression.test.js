const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const context = {};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'js/utils.js'), 'utf8') + '\nthis.PRIEST_TYPES_EXPORT = PRIEST_TYPES;', context);
vm.runInContext(fs.readFileSync(path.join(root, 'js/runtime-experiment-schedule.js'), 'utf8') + '\nthis.RUNTIME_EXPORT = { RUNTIME_TRUE_SIGMAS, createRuntimeExperimentSchedule };', context);

const websiteSigmas = Object.fromEntries(context.PRIEST_TYPES_EXPORT.map(priest => [priest.id, priest.sigma]));
assert.deepStrictEqual(websiteSigmas, { A: 10, B: 30, C: 50, D: 70 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(context.RUNTIME_EXPORT.RUNTIME_TRUE_SIGMAS)), { A: 10, B: 30, C: 50, D: 70 });

const schedule = context.RUNTIME_EXPORT.createRuntimeExperimentSchedule(20260804);
assert.deepStrictEqual(JSON.parse(JSON.stringify(schedule.trueSigmas)), { A: 10, B: 30, C: 50, D: 70 });

console.log('PASS: website sigma configuration is A=10, B=30, C=50, D=70');
