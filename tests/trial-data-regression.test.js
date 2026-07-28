const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const state = read('js/state.js');
const execution = read('js/phases/plan-execution.js');
const data = read('js/data.js');

assert.ok(state.includes('NODE_POSITION_CODES'), 'state must define stable node position codes');
assert.ok(state.includes('explorationOrder'), 'trial data must store exploration order');
assert.ok(state.includes('nodeTypesByPosition'), 'trial data must store node types by position code');
assert.ok(state.includes('positionCode'), 'state recording must include positionCode');
assert.ok(state.includes('plannedRouteDetails'), 'route planning state must store route details');
assert.ok(execution.includes('thetaRange'), 'trial result must store thetaRange');
assert.ok(execution.includes('positionCode'), 'priest trial result must include positionCode');
assert.ok(data.includes('exploration_order_codes'), 'CSV must export exploration order codes');
assert.ok(data.includes('node_types_by_position'), 'CSV must export node types by position');
assert.ok(data.includes('planned_route_codes'), 'CSV must export planned route codes');
assert.ok(data.includes('theta_lower'), 'CSV must export theta lower bound');
assert.ok(data.includes('theta_upper'), 'CSV must export theta upper bound');

console.log('PASS: trial behavior data contracts are present');
