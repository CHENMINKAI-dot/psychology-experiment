/* Runtime-generated experiment material. True sigmas stay fixed; maps and seeds do not. */
const RUNTIME_EXPERIMENT_SCHEDULE_VERSION = 'runtime-v1';
const RUNTIME_TRUE_SIGMAS = Object.freeze({ A: 10, B: 30, C: 50, D: 70 });
const RUNTIME_PRIEST_IDS = Object.freeze(['A', 'B', 'C', 'D']);
const RUNTIME_NODE_IDS = Object.freeze(Array.from({ length: 30 }, (_, index) => index + 1));

function createRuntimeSeed() {
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const values = new Uint32Array(1);
    globalThis.crypto.getRandomValues(values);
    return values[0] >>> 0;
  }
  return (Date.now() ^ Math.floor(Math.random() * 0x100000000)) >>> 0;
}

function createRuntimeRng(seed) {
  let state = Number(seed) >>> 0;
  return function runtimeRng() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function runtimeShuffle(values, rng) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function runtimeRandomNormal(rng) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function runtimeSampleTruncatedNormal(sigma, rng) {
  let value;
  do {
    value = runtimeRandomNormal(rng) * sigma;
  } while (Math.abs(value) > 180);
  return Number(value.toFixed(6));
}

function createRuntimeExperimentSchedule(seed = createRuntimeSeed()) {
  const normalizedSeed = Number(seed) >>> 0;
  const rng = createRuntimeRng(normalizedSeed);
  const trials = [];

  for (let trialIndex = 0; trialIndex < 20; trialIndex++) {
    const counts = { A: 7, B: 7, C: 7, D: 7 };
    runtimeShuffle(RUNTIME_PRIEST_IDS, rng).slice(0, 2).forEach((priestId) => {
      counts[priestId] += 1;
    });

    const assignedTypes = runtimeShuffle(
      RUNTIME_PRIEST_IDS.flatMap((priestId) => Array(counts[priestId]).fill(priestId)),
      rng,
    );
    const priestAssignments = {};
    const seedPositions = {};

    RUNTIME_NODE_IDS.forEach((nodeId, index) => {
      const priestId = assignedTypes[index];
      priestAssignments[String(nodeId)] = priestId;
      seedPositions[String(nodeId)] = runtimeSampleTruncatedNormal(
        RUNTIME_TRUE_SIGMAS[priestId],
        rng,
      );
    });

    trials.push({ priestAssignments, seedPositions });
  }

  return {
    version: RUNTIME_EXPERIMENT_SCHEDULE_VERSION,
    seed: normalizedSeed,
    trueSigmas: { ...RUNTIME_TRUE_SIGMAS },
    trials,
  };
}

function getRuntimeExperimentTrial(schedule, trialIndex) {
  const trial = schedule && schedule.trials ? schedule.trials[trialIndex] : null;
  if (!trial) throw new Error(`No runtime experiment material exists for trial index ${trialIndex}.`);
  return trial;
}
