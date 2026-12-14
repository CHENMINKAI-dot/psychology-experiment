/* ============================================================
   state.js — 全局游戏状态管理 (fixed grid layout)
   ============================================================ */

// ─── Fixed Map Layout (8 cols × 7 rows grid) ───
// Node 0 at center (row=4, col=4). See user's grid specification.

const FIXED_LAYOUT = {
  // Grid dimensions
  cols: 8, rows: 7,

  // All node definitions: { row, col, children[], parent }
  // Named keys for readability; numeric IDs assigned below.
  nodes: {
    // ── Layer 0 ──
    0:   { row: 4, col: 4, children: [1, 2] },

    // ── Layer 1 ──
    1:   { row: 4, col: 3, children: [3, 4] },   // L1 (left 1)
    2:   { row: 4, col: 5, children: [5, 6] },   // R1 (right 1)

    // ── Layer 2 ──
    3:   { row: 3, col: 3, children: [7, 8] },   // L1U2
    4:   { row: 5, col: 3, children: [9, 10] },  // L1D2
    5:   { row: 3, col: 5, children: [11, 12] }, // R1U2
    6:   { row: 4, col: 6, children: [13, 14] }, // R1R2

    // ── Layer 3 ──
    7:   { row: 3, col: 2, children: [15, 16] },  // L1U2L3
    8:   { row: 2, col: 3, children: [17, 18] },  // L1U2U3
    9:   { row: 5, col: 2, children: [19, 20] },  // L1D2L3
    10:  { row: 6, col: 3, children: [21, 22] },  // L1D2D3
    11:  { row: 2, col: 5, children: [23, 24] },  // R1U2U3
    12:  { row: 3, col: 6, children: [25, 26] },  // R1U2R3
    13:  { row: 4, col: 7, children: [27, 28] },  // R1R2R3
    14:  { row: 5, col: 6, children: [29, 30] },  // R1R2D3

    // ── Layer 4 (leaves) ──
    15:  { row: 3, col: 1, children: [] },  // L1U2L3L4
    16:  { row: 4, col: 2, children: [] },  // L1U2L3D4
    17:  { row: 1, col: 3, children: [] },  // L1U2U3U4
    18:  { row: 2, col: 2, children: [] },  // L1U2U3L4
    19:  { row: 5, col: 1, children: [] },  // L1D2L3L4
    20:  { row: 6, col: 2, children: [] },  // L1D2L3D4
    21:  { row: 6, col: 4, children: [] },  // L1D2D3R4
    22:  { row: 7, col: 3, children: [] },  // L1D2D3D4
    23:  { row: 1, col: 5, children: [] },  // R1U2U3U4
    24:  { row: 2, col: 4, children: [] },  // R1U2U3L4
    25:  { row: 2, col: 6, children: [] },  // R1U2R3U4
    26:  { row: 3, col: 7, children: [] },  // R1U2R3R4
    27:  { row: 4, col: 8, children: [] },  // R1R2R3R4
    28:  { row: 5, col: 7, children: [] },  // R1R2R3D4
    29:  { row: 5, col: 5, children: [] },  // R1R2D3L4
    30:  { row: 6, col: 6, children: [] },  // R1R2D3D4
  },
};

// Stable position codes for behavioral analysis. The code follows the path
// from ROOT using the map's directional labels at each layer.
const NODE_POSITION_CODES = Object.freeze({
  0: 'ROOT',
  1: 'L1', 2: 'R1',
  3: 'L1U2', 4: 'L1D2', 5: 'R1U2', 6: 'R1R2',
  7: 'L1U2L3', 8: 'L1U2U3',
  9: 'L1D2L3', 10: 'L1D2D3',
  11: 'R1U2U3', 12: 'R1U2R3',
  13: 'R1R2R3', 14: 'R1R2D3',
  15: 'L1U2L3L4', 16: 'L1U2L3D4',
  17: 'L1U2U3U4', 18: 'L1U2U3L4',
  19: 'L1D2L3L4', 20: 'L1D2L3D4',
  21: 'L1D2D3R4', 22: 'L1D2D3D4',
  23: 'R1U2U3U4', 24: 'R1U2U3L4',
  25: 'R1U2R3U4', 26: 'R1U2R3R4',
  27: 'R1R2R3R4', 28: 'R1R2R3D4',
  29: 'R1R2D3L4', 30: 'R1R2D3D4',
});

function getNodePositionCode(nodeId) {
  return NODE_POSITION_CODES[nodeId] || `NODE_${nodeId}`;
}

/**
 * Get layer from node ID (0 = root, 1-4)
 */
function getLayer(nodeId) {
  if (nodeId === 0) return 0;
  if (nodeId <= 2) return 1;
  if (nodeId <= 6) return 2;
  if (nodeId <= 14) return 3;
  return 4;
}

/**
 * Get connected nodes (parent + children) for a node
 */
function getConnected(nodeId) {
  const def = FIXED_LAYOUT.nodes[nodeId];
  if (!def) return [];
  const connected = [...def.children];
  // Find parent
  for (const [id, ndef] of Object.entries(FIXED_LAYOUT.nodes)) {
    if (ndef.children.includes(nodeId)) {
      connected.push(parseInt(id));
      break;
    }
  }
  return connected;
}

// ─── GameState ───

const GameState = {
  currentTrial: 0,
  phase: 'init',
  subjectId: '',
  gold: 0,
  combatPower: 0,
  nodes: [],
  nodeMap: {},
  currentPosition: 0,
  explorationCount: 0,
  exploredPath: [],
  plannedRoute: [],
  executionIndex: 0,
  priestResults: [],
  trialStartTime: 0,
  phaseStartTime: 0,
  currentTrialData: null,
  allTrialsData: [],
  experimentSchedule: null,
  onStateChange: null,

  startNewExperiment() {
    this.experimentSchedule = createRuntimeExperimentSchedule();
    this.currentTrial = 0;
    saveToLocalStorage();
  },

  ensureExperimentSchedule() {
    if (this.experimentSchedule && this.experimentSchedule.trials) return this.experimentSchedule;
    try {
      const stored = localStorage.getItem('psych-experiment-v20-schedule');
      if (stored) {
        this.experimentSchedule = JSON.parse(stored);
        if (this.experimentSchedule && this.experimentSchedule.trials?.length === TOTAL_TRIALS) {
          return this.experimentSchedule;
        }
      }
    } catch (error) {
      console.warn('[State] runtime schedule restore failed:', error);
    }
    this.experimentSchedule = createRuntimeExperimentSchedule();
    try { localStorage.setItem('psych-experiment-v20-schedule', JSON.stringify(this.experimentSchedule)); }
    catch (error) { console.warn('[State] runtime schedule save failed:', error); }
    return this.experimentSchedule;
  },

  getCurrentTrialSchedule() {
    return getRuntimeExperimentTrial(this.ensureExperimentSchedule(), this.currentTrial);
  },

  getScheduleVersion() {
    return this.ensureExperimentSchedule().version;
  },

  initTrial() {
    this.currentTrialData = {
      subjectId: this.subjectId,
      trialNumber: this.currentTrial + 1,
      timestamp: new Date().toISOString(),
      scheduleVersion: this.getScheduleVersion(),
      priestLayout: {},
      phase1: {
        steps: [],
        revealedNodes: [],
        explorationOrder: [],
        nodeTypesByPosition: {},
      },
      phase2: { plannedRoute: [], plannedRouteDetails: [] },
      phase3: { trials: [] },
      phase4: { totalCombatPower: 0, dragonDamage: 0, goldEarned: 0 },
    };

    this.currentPosition = 0;
    this.combatPower = 0;

    // Build nodes from the fixed layout and this experiment's runtime schedule
    this.ensureExperimentSchedule();
    this.nodes = buildExperimentMap(this.currentTrial);
    this.nodeMap = {};
    this.nodes.forEach(n => { this.nodeMap[n.id] = n; });

    this.explorationCount = 0;
    this.exploredPath = [];
    this.plannedRoute = [];
    this.executionIndex = 0;
    this.priestResults = [];

    this.trialStartTime = now();
    this.phaseStartTime = now();

    this.setPhase('info-collection');
  },

  setPhase(newPhase) {
    this.phase = newPhase;
    this.phaseStartTime = now();
    if (this.onStateChange) this.onStateChange(newPhase);
    console.log('[State] Phase →', newPhase);
  },

  getNode(id) { return this.nodeMap[id]; },

  getRevealedNodes() { return this.nodes.filter(n => n.revealed); },

  getAccessibleNodes() {
    return this.nodes.filter(n =>
      !n.visited && n.id !== this.currentPosition &&
      getConnected(n.id).some(connId => {
        const conn = this.getNode(connId);
        return conn && conn.revealed;
      })
    );
  },

  /**
   * Check if a node is a valid move target (for messaging)
   */
  canMoveTo(nodeId) {
    const node = this.getNode(nodeId);
    if (!node) return { ok: false, reason: '节点不存在' };
    const adjacentRevealed = getConnected(nodeId).some(id => {
      const n = this.getNode(id);
      return n && n.revealed;
    });
    if (!adjacentRevealed) return { ok: false, reason: '被迷雾笼罩，无法前往' };
    if (node.visited) return { ok: false, reason: '您不需要点击该节点' };
    if (node.id === this.currentPosition) return { ok: false, reason: '您已在此节点' };
    return { ok: true };
  },

  moveToNode(targetId) {
    const fromId = this.currentPosition;
    const timestamp = now();
    const step = this.exploredPath.length + 1;
    this.exploredPath.push({ from: fromId, to: targetId, timestamp });
    this.currentTrialData.phase1.explorationOrder.push({
      step,
      nodeId: targetId,
      positionCode: getNodePositionCode(targetId),
      fromNodeId: fromId,
      fromPositionCode: getNodePositionCode(fromId),
      timestamp,
    });
    this.currentPosition = targetId;
    const node = this.getNode(targetId);
    node.visited = true;
    this.revealNode(targetId);
    this.explorationCount++;
    this.recordInfoCollectionSnapshot();
  },

  recordInfoCollectionSnapshot() {
    if (!this.currentTrialData) return;
    Object.assign(this.currentTrialData.phase1, {
      steps: [...this.exploredPath],
      revealedNodes: this.nodes.filter(n => n.revealed).map(n => n.id),
    });
  },

  revealNode(nodeId) {
    const node = this.getNode(nodeId);
    if (node && !node.revealed) node.revealed = true;
  },

  setPlannedRoute(route) {
    this.plannedRoute = [...route];
    this.currentTrialData.phase2.plannedRoute = [...route];
    this.currentTrialData.phase2.plannedRouteDetails = route.map((nodeId, index) => ({
      order: index + 1,
      nodeId,
      positionCode: getNodePositionCode(nodeId),
    }));
  },

  recordPriestResult(result) {
    const enrichedResult = { ...result };
    if (!enrichedResult.positionCode) {
      enrichedResult.positionCode = getNodePositionCode(enrichedResult.nodeId);
    }
    if (!enrichedResult.thetaRange && Number.isFinite(enrichedResult.sliderTheta)) {
      enrichedResult.thetaRange = {
        lower: -enrichedResult.sliderTheta,
        upper: enrichedResult.sliderTheta,
      };
    }
    this.priestResults.push(enrichedResult);
    this.currentTrialData.phase3.trials.push(enrichedResult);
    if (result.hit) this.combatPower += result.gain;
    this.executionIndex++;
  },

  recordDragonResult(damage, goldEarned) {
    this.currentTrialData.phase4 = {
      totalCombatPower: this.combatPower,
      dragonDamage: damage,
      goldEarned: goldEarned,
    };
    this.gold += goldEarned;
  },

  finalizeTrial() {
    this.recordInfoCollectionSnapshot();
    this.currentTrialData.priestLayout = {};
    this.nodes.forEach(n => {
      if (n.priestType) this.currentTrialData.priestLayout[n.id] = n.priestType;
      this.currentTrialData.phase1.nodeTypesByPosition[getNodePositionCode(n.id)] = n.priestType || null;
    });
    this.allTrialsData.push(this.currentTrialData);
    saveToLocalStorage();
  },

  nextTrial() {
    this.currentTrial++;
    if (this.currentTrial >= TOTAL_TRIALS) {
      this.setPhase('experiment-end');
    } else {
      this.initTrial();
    }
  },

  getCombatPowerSummary() {
    return { total: this.combatPower, details: [...this.priestResults] };
  },
};

/**
 * Build map from fixed layout + the current experiment's runtime assignments.
 */
function buildExperimentMap(trialIndex) {
  const nodes = [];
  const trialSchedule = getRuntimeExperimentTrial(GameState.ensureExperimentSchedule(), trialIndex);

  for (const [idStr, def] of Object.entries(FIXED_LAYOUT.nodes)) {
    const id = parseInt(idStr);
    const layer = getLayer(id);
    const isRoot = (id === 0);

    const node = {
      id,
      layer,
      row: def.row,
      col: def.col,
      priestType: isRoot ? null : trialSchedule.priestAssignments[String(id)],
      sigma: null,
      parent: null,
      children: [...def.children],
      connected: getConnected(id),
      revealed: isRoot,
      visited: isRoot,
      // Portrait image path (assigned below based on priest type)
      portrait: null,
    };

    if (!isRoot) {
      const priestInfo = PRIEST_TYPES.find(p => p.id === node.priestType);
      node.sigma = priestInfo.sigma;
      node.portrait = `assets/priests/priest_${node.priestType.toLowerCase()}.webp`;
    }

    nodes.push(node);
  }

  // Set parent references
  nodes.forEach(node => {
    for (const [pidStr, pdef] of Object.entries(FIXED_LAYOUT.nodes)) {
      if (pdef.children.includes(node.id)) {
        node.parent = parseInt(pidStr);
        break;
      }
    }
  });

  return nodes;
}

function saveToLocalStorage() {
  try {
    localStorage.setItem('psych-experiment-v20-data', JSON.stringify(GameState.allTrialsData));
    if (GameState.experimentSchedule) {
      localStorage.setItem('psych-experiment-v20-schedule', JSON.stringify(GameState.experimentSchedule));
    }
  }
  catch (e) { console.warn('localStorage save failed:', e); }
}

function loadFromLocalStorage() {
  try {
    const schedule = localStorage.getItem('psych-experiment-v20-schedule');
    if (schedule) GameState.experimentSchedule = JSON.parse(schedule);
    const data = localStorage.getItem('psych-experiment-v20-data');
    if (data) {
      GameState.allTrialsData = JSON.parse(data);
      GameState.currentTrial = GameState.allTrialsData.length;
    }
  } catch (e) { console.warn('localStorage load failed:', e); }
}
