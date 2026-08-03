/* ============================================================
   plan-execution.js — Phase 3: 规划执行
   ============================================================ */

const PlanExecutionPhase = {
  container: null,
  currentNodeIdx: 0,
  taskStartTime: 0,
  state: 'idle',       // 'idle' | 'approaching' | 'task' | 'feedback' | 'complete'

  init(container) {
    this.container = container;
  },

  enter() {
    this.currentNodeIdx = 0;
    this.state = 'idle';
    this._showApproach();
  },

  /**
   * Show approach to next node
   */
  async _showApproach() {
    if (this.currentNodeIdx >= GameState.plannedRoute.length) {
      // All priests done, proceed to dragon
      this._onAllComplete();
      return;
    }

    const nodeId = GameState.plannedRoute[this.currentNodeIdx];
    const node = GameState.getNode(nodeId);

    this.state = 'approaching';

    // Update position on map
    GameState.currentPosition = nodeId;

    // Reveal the node
    GameState.revealNode(nodeId);
    node.visited = true;

    // Re-render map with current position
    MapRenderer.render(GameState.nodes, {
      highlightCurrent: true,
      routeSelected: GameState.plannedRoute,
    });

    // Show approaching panel
    this._renderInfoPanelApproach(node);

    // Wait for player to click "开始试炼"
  },

  /**
   * Start the ring estimation task for the current priest
   */
  startTask() {
    const nodeId = GameState.plannedRoute[this.currentNodeIdx];
    const node = GameState.getNode(nodeId);

    this.state = 'task';
    this.taskStartTime = now();

    const priest = PRIEST_TYPES.find(p => p.id === node.priestType);

    // Show ring task overlay
    const overlay = document.getElementById('ring-task-overlay');
    overlay.style.display = 'flex';

    // Update priest info in the overlay (generic, no name/sigma revealed)
    document.getElementById('ring-priest-name').textContent = '祭司试炼';
    document.getElementById('ring-priest-name').style.color = 'var(--parchment)';
    document.getElementById('ring-priest-sigma').textContent = '';
    document.getElementById('ring-priest-desc').textContent = '拖动滑块设定估计区间';
    document.getElementById('ring-priest-portrait').src = node.portrait;

    // Initialize ring task
    const canvas = document.getElementById('ring-canvas');
    RingTask.init(canvas, null);  // We handle submit via button
    RingTask.start(node.priestType, priest.sigma);

    // Bind submit button
    const submitBtn = document.getElementById('btn-submit-ring');
    submitBtn.style.display = 'inline-block';
    submitBtn.onclick = () => this._submitEstimation();
  },

  /**
   * Submit the current estimation
   */
  _submitEstimation() {
    const theta = RingTask.theta;
    const nodeId = GameState.plannedRoute[this.currentNodeIdx];
    const node = GameState.getNode(nodeId);
    const sigma = node.sigma;
    const reactionTime = now() - this.taskStartTime;

    // Read the pre-generated seed position for this trial and map node.
    const trialSchedule = getFixedExperimentTrial(GameState.currentTrial);
    const trueSeed = trialSchedule.seedPositions[String(nodeId)];
    if (!Number.isFinite(trueSeed)) {
      throw new Error(`Missing fixed seed position for trial ${GameState.currentTrial + 1}, node ${nodeId}.`);
    }

    // Check hit
    const hit = Math.abs(trueSeed) <= theta;
    const gain = hit ? (1 - theta / 180) : 0;

    // Record result
    GameState.recordPriestResult({
      nodeId,
      positionCode: getNodePositionCode(nodeId),
      priestType: node.priestType,
      sigma,
      sliderTheta: theta,
      thetaRange: { lower: -theta, upper: theta },
      intervalWidth: (2 * theta) / 360,
      trueSeedPosition: trueSeed,
      hit,
      gain,
      reactionTime,
    });

    // Update HUD with new combat power
    if (GameState.updateHUD) GameState.updateHUD();

    // Show feedback on ring (particles only, no seed position)
    RingTask.showFeedback(theta, trueSeed, hit, gain);

    // Show feedback in ring hint area instead of separate overlay
    this._showRingFeedback(node, theta, trueSeed, hit, gain);

    // Hide submit button (confirm is now in feedback card)
    document.getElementById('btn-submit-ring').style.display = 'none';
  },

  /**
   * Show feedback in the ring hint area (no separate overlay)
   */
  _showRingFeedback(node, theta, trueSeed, hit, gain) {
    // Hide estimation UI elements
    document.getElementById('ring-hint-area').style.display = 'none';
    document.getElementById('ring-submit-row').style.display = 'none';

    // Show feedback area
    const fbArea = document.getElementById('ring-feedback-area');
    fbArea.style.display = 'flex';

    // Priest portrait
    document.getElementById('ring-fb-portrait').src = node.portrait;

    // Hit/miss icon
    document.getElementById('ring-fb-icon').textContent = hit ? '✨' : '💥';

    // Result text
    const fbText = document.getElementById('ring-fb-text');
    fbText.textContent = hit ? '祈福成功！' : '祈福失败...';
    fbText.style.color = hit ? '#8ae89a' : '#f08080';

    // Gain
    const fbGain = document.getElementById('ring-fb-gain');
    if (hit) {
      fbGain.textContent = `+${(gain * 100).toFixed(0)}`;
      fbGain.style.color = 'var(--gold-light)';
    } else {
      fbGain.textContent = '未命中';
      fbGain.style.color = 'var(--text-dim)';
    }

    // Bind continue button
    setTimeout(() => {
      const btn = document.getElementById('btn-ring-continue');
      if (btn) {
        btn.onclick = () => this._onRingFeedbackConfirmed();
      }
    }, 100);
  },

  /**
   * After player confirms feedback in ring area
   */
  _onRingFeedbackConfirmed() {
    // Hide ring task overlay
    document.getElementById('ring-task-overlay').style.display = 'none';

    // Reset ring UI elements for next use
    document.getElementById('ring-hint-area').style.display = '';
    document.getElementById('ring-submit-row').style.display = '';
    document.getElementById('ring-feedback-area').style.display = 'none';

    // Advance to next node
    this.currentNodeIdx++;
    this.state = 'idle';
    this._showApproach();
  },

  _renderInfoPanelApproach(node) {
    const infoPanel = document.getElementById('info-panel');
    if (!infoPanel) return;

    infoPanel.innerHTML = `
      <div style="display:flex;align-items:center;gap:16px;">
        <span style="font-family:var(--font-display);font-size:1rem;color:var(--amber);">
          第 ${this.currentNodeIdx + 1} / ${TOTAL_LAYERS} 位祭司
        </span>
        <button class="btn btn-primary" id="btn-start-trial">
          开始试炼
        </button>
      </div>
    `;

    // Bind the start trial button
    setTimeout(() => {
      const btn = document.getElementById('btn-start-trial');
      if (btn) {
        btn.onclick = () => this.startTask();
      }
    }, 100);
  },

  _onAllComplete() {
    // Re-render map without current position highlight to stop the blink on last node
    MapRenderer.render(GameState.nodes, {
      highlightCurrent: false,
      routeSelected: GameState.plannedRoute,
    });

    const infoPanel = document.getElementById('info-panel');
    infoPanel.innerHTML = `
      <button class="btn btn-primary" id="btn-to-dragon">
        挑战巨龙
      </button>
    `;

    setTimeout(() => {
      const btn = document.getElementById('btn-to-dragon');
      if (btn) {
        btn.onclick = () => {
          GameState.setPhase('dragon');
        };
      }
    }, 100);
  },

  leave() {
    document.getElementById('ring-task-overlay').style.display = 'none';
    RingTask.hide();
  },
};
