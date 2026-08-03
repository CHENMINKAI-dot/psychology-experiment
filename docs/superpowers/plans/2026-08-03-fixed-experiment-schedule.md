# Fixed Experiment Schedule Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task with verification checkpoints.

**Goal:** Replace runtime-random priest assignments and seed positions with one pre-sampled, statistically balanced 20-trial schedule shared by all participants, then deploy the updated static site to GitHub Pages.

**Architecture:** Generate a deterministic schedule offline with a seeded PRNG, constrained 8/8/7/7 priest counts, and per-priest variance balancing against the actual truncated-normal distribution used by the experiment. Ship the generated schedule as a browser-loaded JavaScript data module; runtime code reads it by trial and node while preserving cosmetic randomness and existing behavior data.

**Tech Stack:** Browser JavaScript globals, Node.js generation/tests, GitHub Actions Pages deployment.

---

### Task 1: Add failing schedule and runtime contracts

**Files:**
- Create: `tests/fixed-experiment-schedule.test.js`
- Create: `tests/fixed-experiment-runtime.test.js`

- [x] Write tests for 20 trials, per-trial 7/7/8/8 counts, total 150 per type, seed range, variance ratios within 1%, and runtime schedule reads.
- [x] Run both tests and confirm they fail because the fixed schedule and runtime integration do not yet exist.

### Task 2: Generate the fixed schedule

**Files:**
- Create: `scripts/generate-fixed-experiment-schedule.js`
- Create: `js/fixed-experiment-schedule.js`

- [x] Implement a deterministic seeded PRNG and truncated-normal sampler.
- [x] Generate 20 trial assignments with exact 7/7/8/8 counts and balanced extra-count pairs.
- [x] Generate 150 seeds per priest type, center and scale the pre-sampled values to the truncated-normal theoretical variance, keep all values in `[-180, 180]`, and assign them to fixed trial/node slots.
- [x] Emit a browser-readable `FIXED_EXPERIMENT_SCHEDULE` global with `fixed-v1` metadata.
- [x] Run the generator and the schedule contract test.

### Task 3: Integrate fixed materials at runtime

**Files:**
- Modify: `index.html:276-285`
- Modify: `js/state.js:132-166,300-340`
- Modify: `js/phases/plan-execution.js:90-118`

- [x] Load the schedule before `state.js`.
- [x] Build each map from the current trial's fixed priest assignment instead of shuffling.
- [x] Record `scheduleVersion` in each trial.
- [x] Read the fixed seed by current trial and node ID during submission instead of calling `sampleSeedPosition()`.
- [x] Keep all existing hit, gain, feedback, and visual-randomness behavior unchanged.

### Task 4: Extend data and regression coverage

**Files:**
- Modify: `js/state.js:133-147`
- Modify: `js/data.js:8-87`
- Modify: `tests/trial-data-regression.test.js`
- Modify: `tests/trial-data-runtime.test.js`

- [x] Preserve existing behavior data and add schedule version to JSON/CSV output.
- [x] Load the schedule in the runtime VM test and verify fixed node assignments are recorded.
- [x] Run all Node and Python regression tests plus JavaScript syntax checks.

### Task 5: Verify and deploy

**Files:**
- No additional source files unless verification finds a defect.

- [x] Run the full local test suite and inspect the final diff.
- [x] Start a local static server and verify schedule, scripts, and assets return HTTP 200.
- [ ] Commit all implementation and documentation changes on `main`.
- [ ] Push `main` to `origin` and report the GitHub Pages workflow URL/status if available.
