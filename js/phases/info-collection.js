/* ============================================================
   info-collection.js — Phase 1: 信息收集
   ============================================================ */

const InfoCollectionPhase = {
  container: null,
  pendingNodeId: null,
  pendingStartedAt: 0,
  revealTimer: null,
  revealCountdownTimer: null,
  planningRequested: false,

  init(container) {
    this.container = container;
  },

  enter() {
    this._clearPendingReveal();
    this._render();
    const infoPanel = document.getElementById('info-panel');
    infoPanel.style.display = 'flex';
    this._renderInfoPanel();
  },

  handleNodeClick(nodeId) {
    if (this.pendingNodeId !== null) {
      this._showFeedback(nodeId, '请等待当前节点揭示完成');
      return;
    }

    const result = GameState.canMoveTo(nodeId);
    if (!result.ok) {
      this._showFeedback(nodeId, result.reason);
      return;
    }

    this._startPendingReveal(nodeId);
  },

  _startPendingReveal(nodeId) {
    this.pendingNodeId = nodeId;
    this.pendingStartedAt = Date.now();
    this._render();
    this._renderInfoPanel();

    this.revealTimer = setTimeout(() => this._completePendingReveal(), INFO_REVEAL_DELAY_MS);
    this.revealCountdownTimer = setInterval(() => {
      if (this.pendingNodeId !== null) this._renderInfoPanel();
    }, 250);
  },

  _completePendingReveal() {
    if (this.pendingNodeId === null) return;

    const nodeId = this.pendingNodeId;
    const shouldPlan = this.planningRequested;
    this._clearPendingReveal();
    GameState.moveToNode(nodeId);
    this._render();

    if (shouldPlan) {
      GameState.setPhase('route-planning');
    } else {
      this._renderInfoPanel();
    }
  },

  _requestPlanning() {
    if (this.pendingNodeId !== null) {
      this.planningRequested = true;
      this._renderInfoPanel();
      return;
    }

    GameState.recordInfoCollectionSnapshot();
    GameState.setPhase('route-planning');
  },

  _render() {
    MapRenderer.render(GameState.nodes, {
      highlightAccessible: true,
      highlightCurrent: false,
    });
    const accessible = GameState.getAccessibleNodes();
    MapRenderer.highlightAccessibleNodes(
      this.pendingNodeId === null ? accessible.map(n => n.id) : []
    );
  },

  _renderInfoPanel() {
    const infoPanel = document.getElementById('info-panel');
    if (!infoPanel) return;

    const exploredCount = GameState.explorationCount;
    const isPending = this.pendingNodeId !== null;
    const remainingMs = isPending
      ? Math.max(0, this.pendingStartedAt + INFO_REVEAL_DELAY_MS - Date.now())
      : 0;
    const remainingSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
    const statusText = isPending
      ? (this.planningRequested
        ? `当前节点将在 ${remainingSeconds} 秒后揭示，随后进入路线规划`
        : `当前节点将在 ${remainingSeconds} 秒后揭示`)
      : '可继续探索，也可以随时开始路线规划';
    const planningText = this.planningRequested ? '已请求进入路线规划' : '开始路线规划';

    infoPanel.innerHTML = `
      <div style="display:flex;align-items:center;gap:16px;min-width:0;">
        <div style="font-family:var(--font-display);font-size:1.05rem;color:var(--gold-light);white-space:nowrap;">
          已探索: <b style="font-size:1.3rem;">${exploredCount}</b> 次
        </div>
        <div style="font-size:0.86rem;color:var(--parchment);white-space:nowrap;">
          ${statusText}
        </div>
        <div style="display:flex;gap:6px;">
          <img src="assets/priests/priest_c.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-c);">
          <img src="assets/priests/priest_a.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-a);">
          <img src="assets/priests/priest_d.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-d);">
          <img src="assets/priests/priest_b.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-b);">
        </div>
      </div>
      <button class="btn btn-primary" id="btn-to-planning" ${this.planningRequested ? 'disabled' : ''}>
        ${planningText}
      </button>
    `;

    const planningButton = document.getElementById('btn-to-planning');
    if (planningButton) planningButton.addEventListener('click', () => this._requestPlanning());
  },

  _clearPendingReveal() {
    if (this.revealTimer !== null) clearTimeout(this.revealTimer);
    if (this.revealCountdownTimer !== null) clearInterval(this.revealCountdownTimer);
    this.revealTimer = null;
    this.revealCountdownTimer = null;
    this.pendingNodeId = null;
    this.pendingStartedAt = 0;
    this.planningRequested = false;
  },

  _showFeedback(nodeId, message) {
    const nodeEl = MapRenderer.nodeElements[nodeId];
    if (!nodeEl) return;

    // Flash the node red briefly
    const circle = nodeEl.querySelector('.node-circle');
    if (circle) {
      const origStroke = circle.getAttribute('stroke');
      circle.setAttribute('stroke', '#d94a4a');
      circle.style.strokeWidth = '3';
      setTimeout(() => {
        circle.setAttribute('stroke', origStroke || '');
        circle.style.strokeWidth = '';
      }, 400);
    }

    // Show tooltip near the node
    const existing = document.querySelector('.node-tooltip');
    if (existing) existing.remove();

    const tooltip = document.createElement('div');
    tooltip.className = 'node-tooltip';
    tooltip.textContent = message;
    tooltip.style.cssText = `
      position: absolute;
      background: rgba(217, 74, 74, 0.92);
      color: #fff;
      padding: 5px 12px;
      border-radius: 4px;
      font-size: 0.82rem;
      pointer-events: none;
      z-index: 100;
      white-space: nowrap;
      animation: fade-in 0.2s ease;
    `;

    const svgRect = MapRenderer.svg.getBoundingClientRect();
    const transform = nodeEl.getAttribute('transform');
    const match = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
    if (match) {
      tooltip.style.left = (svgRect.left + parseFloat(match[1]) + 32) + 'px';
      tooltip.style.top = (svgRect.top + parseFloat(match[2]) - 8) + 'px';
    }

    document.body.appendChild(tooltip);
    setTimeout(() => tooltip.remove(), 1500);
  },

  leave() {
    this._clearPendingReveal();
  },
};
