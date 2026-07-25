/* ============================================================
   info-collection.js — Phase 1: 信息收集
   ============================================================ */

const InfoCollectionPhase = {
  container: null,

  init(container) {
    this.container = container;
  },

  enter() {
    this._render();
    const infoPanel = document.getElementById('info-panel');
    infoPanel.style.display = 'flex';
    this._renderInfoPanel();
  },

  handleNodeClick(nodeId) {
    // Block clicks after steps exhausted
    if (GameState.stepsRemaining <= 0) {
      this._showFeedback(nodeId, '您的探索步数已耗尽，请开始规划路线');
      return;
    }

    const result = GameState.canMoveTo(nodeId);

    if (!result.ok) {
      this._showFeedback(nodeId, result.reason);
      return;
    }

    GameState.moveToNode(nodeId);
    this._render();
    this._renderInfoPanel();

    if (GameState.stepsRemaining <= 0) {
      this._onPhaseComplete();
    }
  },

  _render() {
    MapRenderer.render(GameState.nodes, {
      highlightAccessible: true,
      highlightCurrent: false,
    });
    const accessible = GameState.getAccessibleNodes();
    if (GameState.stepsRemaining > 0) {
      MapRenderer.highlightAccessibleNodes(accessible.map(n => n.id));
    }
  },

  _renderInfoPanel() {
    const infoPanel = document.getElementById('info-panel');
    if (!infoPanel) return;

    const remainingSteps = GameState.stepsRemaining;

    infoPanel.innerHTML = `
      <div style="display:flex;align-items:center;gap:16px;">
        <span style="font-family:var(--font-display);font-size:1.1rem;color:var(--gold-light);">
          剩余步数: <b style="font-size:1.4rem;">${remainingSteps}</b>
        </span>
        <div style="display:flex;gap:6px;">
          <img src="assets/priests/priest_c.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-c);">
          <img src="assets/priests/priest_a.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-a);">
          <img src="assets/priests/priest_d.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-d);">
          <img src="assets/priests/priest_b.webp" style="width:28px;height:28px;border-radius:50%;border:2px solid var(--priest-b);">
        </div>
      </div>
    `;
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

  _onPhaseComplete() {
    const infoPanel = document.getElementById('info-panel');
    infoPanel.innerHTML = `
      <button class="btn btn-primary" id="btn-to-planning">
        进入路线规划
      </button>
    `;

    document.getElementById('btn-to-planning').addEventListener('click', () => {
      GameState.setPhase('route-planning');
    });
  },

  leave() {},
};
