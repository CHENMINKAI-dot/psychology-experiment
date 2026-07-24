const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');

const source = fs.readFileSync(
  path.resolve(__dirname, '..', 'js', 'phases', 'dragon.js'),
  'utf8'
);

const fightButton = { onclick: null, disabled: false, style: {}, className: '' };
const mainArea = { innerHTML: '' };
const document = {
  getElementById(id) {
    if (id === 'main-area') return mainArea;
    if (id === 'btn-fight-dragon') return fightButton;
    return null;
  },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  createElement() { return { style: {}, classList: { add() {}, remove() {} }, remove() {} }; },
  body: { appendChild() {} },
};

const context = vm.createContext({
  console,
  document,
  GameState: {
    combatPower: 1,
    currentTrial: 0,
    currentTrialData: { phase4: {} },
    gold: 0,
  },
  DAMAGE_MULTIPLIER: 100,
  GOLD_MULTIPLIER: 1,
  TOTAL_TRIALS: 20,
  sleep: async () => {},
  setTimeout,
  clearTimeout,
  Math,
});

vm.runInContext(source, context, { filename: 'dragon.js' });
const DragonPhase = vm.runInContext('DragonPhase', context);

let fightCalls = 0;
let settlementCalls = 0;
DragonPhase._startFight = () => { fightCalls += 1; };
DragonPhase._createWeatherEffects = () => {};
DragonPhase._render();

fightButton.onclick();
assert.strictEqual(fightCalls, 1, 'initial click must start exactly one fight');

fightButton.onclick = () => { settlementCalls += 1; };
fightButton.onclick();

assert.strictEqual(settlementCalls, 1, 'settlement action should run exactly once');
assert.strictEqual(fightCalls, 1, 'settlement click must not start another fight');
console.log('PASS: dragon button changes from fight action to settlement action without duplication');
