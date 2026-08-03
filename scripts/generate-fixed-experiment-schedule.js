const fs = require('fs');
const path = require('path');

const TOTAL_TRIALS = 20;
const NODE_IDS = Array.from({ length: 30 }, (_, index) => index + 1);
const PRIESTS = [
  { id: 'A', sigma: 50 },
  { id: 'B', sigma: 60 },
  { id: 'C', sigma: 70 },
  { id: 'D', sigma: 80 },
];
const SEED = 0x8f31a7c5;

const OPTIMAL_THETA = { A: 64, B: 69, C: 73, D: 76 };
const ROUTES = [];
const TREE = {
  0: [1, 2], 1: [3, 4], 2: [5, 6], 3: [7, 8], 4: [9, 10],
  5: [11, 12], 6: [13, 14], 7: [15, 16], 8: [17, 18],
  9: [19, 20], 10: [21, 22], 11: [23, 24], 12: [25, 26],
  13: [27, 28], 14: [29, 30],
};
function enumerateRoutes(nodeId = 0, path = []) {
  const children = TREE[nodeId] || [];
  if (!children.length) {
    ROUTES.push(path);
    return;
  }
  for (const child of children) enumerateRoutes(child, [...path, child]);
}
enumerateRoutes();

function createRng(seed) {
  let state = seed >>> 0;
  return function rng() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(values, rng) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function randomNormal(rng) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function sampleTruncatedNormal(sigma, rng) {
  let value;
  do {
    value = randomNormal(rng) * sigma;
  } while (Math.abs(value) > 180);
  return value;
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

function sampleVariance(values) {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
}

function round(value, digits = 6) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function makeBalancedSeedValues(priest, rng) {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const half = [];
    while (half.length < 75) {
      half.push(Math.abs(sampleTruncatedNormal(priest.sigma, rng)));
    }

    const values = half.flatMap(value => [-value, value]);
    const targetVariance = truncatedNormalVariance(priest.sigma);
    const scale = Math.sqrt(targetVariance / sampleVariance(values));
    const scaled = values.map(value => value * scale);
    if (Math.max(...scaled.map(value => Math.abs(value))) <= 180) {
      return scaled.map(value => round(value));
    }
  }
  throw new Error(`Could not create balanced seed values for priest ${priest.id}`);
}

function makeAssignments(rng) {
  const extraPairs = ['AB', 'CD', 'AC', 'BD', 'AD', 'BC'];
  const pairSchedule = Array.from({ length: 3 }, () => extraPairs).flat().concat(['AB', 'CD']);
  return pairSchedule.map(pair => {
    const counts = { A: 7, B: 7, C: 7, D: 7 };
    for (const type of pair) counts[type]++;
    const types = Object.entries(counts).flatMap(([type, count]) => Array(count).fill(type));
    const shuffledTypes = shuffle(types, rng);
    return Object.fromEntries(NODE_IDS.map((nodeId, index) => [String(nodeId), shuffledTypes[index]]));
  });
}

function expectedRewardForType(type) {
  const priest = PRIESTS.find(item => item.id === type);
  const theta = OPTIMAL_THETA[type];
  const a = 180 / priest.sigma;
  const truncProbability = erf(a / Math.sqrt(2));
  const hitProbability = erf(theta / (priest.sigma * Math.sqrt(2))) / truncProbability;
  return 100 * (1 - theta / 180) * hitProbability;
}

function actualRewardForType(type, seed) {
  const theta = OPTIMAL_THETA[type];
  return Math.abs(seed) <= theta ? 100 * (1 - theta / 180) : 0;
}

function placementLoss(priestAssignments, seedPositions) {
  const expectedScores = ROUTES.map(route => route.reduce(
    (sum, nodeId) => sum + expectedRewardForType(priestAssignments[String(nodeId)]), 0,
  ));
  const actualScores = ROUTES.map(route => route.reduce(
    (sum, nodeId) => sum + actualRewardForType(
      priestAssignments[String(nodeId)], seedPositions[String(nodeId)],
    ), 0,
  ));
  const expectedMean = expectedScores.reduce((sum, value) => sum + value, 0) / expectedScores.length;
  let loss = actualScores.reduce((sum, value, index) => {
    const deviation = value - expectedScores[index];
    return sum + deviation * deviation;
  }, 0) / actualScores.length;
  const fullKnownIndex = expectedScores.reduce(
    (best, value, index) => value > expectedScores[best] ? index : best, 0,
  );
  const fullKnownShortfall = Math.max(0, expectedScores[fullKnownIndex] - actualScores[fullKnownIndex]);
  loss += 2 * fullKnownShortfall * fullKnownShortfall;
  const actualMean = actualScores.reduce((sum, value) => sum + value, 0) / actualScores.length;
  loss += 0.25 * (actualMean - expectedMean) * (actualMean - expectedMean);
  return loss;
}

function placeTrialSeeds(priestAssignments, valuesByType, rng) {
  const seedPositions = {};
  const slotsByType = Object.fromEntries(PRIESTS.map(priest => [
    priest.id,
    NODE_IDS.filter(nodeId => priestAssignments[String(nodeId)] === priest.id),
  ]));
  const assignRandom = () => {
    for (const priest of PRIESTS) {
      const slots = shuffle(slotsByType[priest.id], rng);
      const values = shuffle(valuesByType[priest.id], rng);
      slots.forEach((nodeId, index) => { seedPositions[String(nodeId)] = values[index]; });
    }
  };
  assignRandom();
  let currentLoss = placementLoss(priestAssignments, seedPositions);
  for (let iteration = 0; iteration < 2500; iteration++) {
    const type = PRIESTS[Math.floor(rng() * PRIESTS.length)].id;
    const slots = slotsByType[type];
    if (slots.length < 2) continue;
    const left = Math.floor(rng() * slots.length);
    let right = Math.floor(rng() * slots.length);
    if (right === left) right = (right + 1) % slots.length;
    const leftId = String(slots[left]);
    const rightId = String(slots[right]);
    [seedPositions[leftId], seedPositions[rightId]] = [seedPositions[rightId], seedPositions[leftId]];
    const nextLoss = placementLoss(priestAssignments, seedPositions);
    if (nextLoss <= currentLoss) {
      currentLoss = nextLoss;
    } else {
      [seedPositions[leftId], seedPositions[rightId]] = [seedPositions[rightId], seedPositions[leftId]];
    }
  }
  return seedPositions;
}

function buildStratifiedValuesByTrial(priest, assignments, rng, priestIndex) {
  const values = makeBalancedSeedValues(priest, rng)
    .sort((left, right) => Math.abs(left) - Math.abs(right));
  const slotsByTrial = assignments.map((priestAssignments, trialIndex) => ({
    trialIndex,
    slots: NODE_IDS.filter(nodeId => priestAssignments[String(nodeId)] === priest.id),
  }));
  const remaining = slotsByTrial.map(item => item.slots.length);
  const baseOrder = shuffle(slotsByTrial.map(item => item.trialIndex), rng);
  const trialSequence = [];

  // Distribute sorted magnitudes in round-robin passes. Every trial receives
  // low, middle, and high magnitudes instead of consuming one contiguous
  // segment of the type's 150-value queue.
  for (let pass = 0; pass < 8; pass++) {
    const offset = (pass * 7 + priestIndex * 3) % baseOrder.length;
    const order = baseOrder.slice(offset).concat(baseOrder.slice(0, offset));
    for (const trialIndex of order) {
      if (remaining[trialIndex] > 0) {
        trialSequence.push(trialIndex);
        remaining[trialIndex]--;
      }
    }
  }
  if (trialSequence.length !== values.length || remaining.some(value => value !== 0)) {
    throw new Error(`Could not stratify ${priest.id} values across trials`);
  }

  const valuesByTrial = assignments.map(() => []);
  values.forEach((value, index) => valuesByTrial[trialSequence[index]].push(value));
  return valuesByTrial;
}

function buildSchedule() {
  const rng = createRng(SEED);
  const assignments = makeAssignments(rng);
  const valuesByTypeAndTrial = Object.fromEntries(PRIESTS.map((priest, index) => [
    priest.id,
    buildStratifiedValuesByTrial(priest, assignments, rng, index),
  ]));

  const trials = assignments.map((priestAssignments, trialIndex) => ({
    priestAssignments,
    seedPositions: placeTrialSeeds(
      priestAssignments,
      Object.fromEntries(PRIESTS.map(priest => [
        priest.id,
        valuesByTypeAndTrial[priest.id][trialIndex],
      ])),
      rng,
    ),
  }));

  return {
    version: 'fixed-v2',
    seed: SEED,
    seedStratification: 'trial-balanced-v1',
    seedPlacement: 'trial-route-balanced-v1',
    trials,
  };
}

function renderSchedule(schedule) {
  return `/* Generated by scripts/generate-fixed-experiment-schedule.js. Do not edit manually. */\nconst FIXED_EXPERIMENT_SCHEDULE = ${JSON.stringify(schedule, null, 2)};\n\nfunction getFixedExperimentTrial(trialIndex) {\n  const trial = FIXED_EXPERIMENT_SCHEDULE.trials[trialIndex];\n  if (!trial) throw new Error(\`No fixed experiment material exists for trial index \${trialIndex}.\`);\n  return trial;\n}\n`;
}

const schedule = buildSchedule();
const outputPath = path.resolve(__dirname, '..', 'js', 'fixed-experiment-schedule.js');
fs.writeFileSync(outputPath, renderSchedule(schedule), 'utf8');

const ratios = Object.fromEntries(PRIESTS.map(priest => {
  const values = schedule.trials.flatMap(trial => NODE_IDS
    .filter(nodeId => trial.priestAssignments[String(nodeId)] === priest.id)
    .map(nodeId => trial.seedPositions[String(nodeId)]));
  return [priest.id, sampleVariance(values) / truncatedNormalVariance(priest.sigma)];
}));
console.log(`Wrote ${outputPath}`);
console.log(JSON.stringify({ trials: schedule.trials.length, counts: { A: 150, B: 150, C: 150, D: 150 }, varianceRatios: ratios }, null, 2));
