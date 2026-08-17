/* ============================================================
   route-planning.js — Phase 2: 路线规划
   ============================================================ */

const RoutePlanningPhase = {
  selectedNodes: [],   // ordered list of selected node ids
  currentLayer: 1,     // which layer we're selecting for (1-4)

  enter() {
    this.selectedNodes = [];
    this.currentLayer = 1;
    this._render();
    this._renderInfoPanel();
  },

  handleNodeClick(nodeId) {
    const node = GameState.getNode(nodeId);
    if (!node) return;

    // Can only select nodes in the current target layer
    if (node.layer !== this.currentLayer) return;

    // Must be connected to previous selection (if any)
    if (this.selectedNodes.length > 0) {
      const lastSelected = this.selectedNodes[this.selectedNodes.length - 1];
      const lastNode = GameState.getNode(lastSelected);
      if (!lastNode.children.includes(nodeId)) {
        this._showInvalidSelection(nodeId, '必须与上一层级选中的节点连通');
        return;
      }
    }

    // Select this node
    this.selectedNodes.push(nodeId);

    if (this.selectedNodes.length >= TOTAL_LAYERS) {
      // Route complete!
      this._onRouteComplete();
    } else {
      this.currentLayer++;
      this._render();
      this._renderInfoPanel();
    }
  },

  _render() {
    MapRenderer.render(GameState.nodes, {
      highlightCurrent: false,
      routeSelected: this.selectedNodes,
      routePlanning: true,
    });

    // Highlight selectable nodes for the current layer
    this._highlightSelectableNodes();
  },

  _highlightSelectableNodes() {
    // Determine which nodes are selectable for current layer
    let selectableIds = [];

    if (this.selectedNodes.length === 0) {
      // Layer 1: both nodes are selectable (children of node 0)
      const rootNode = GameState.getNode(0);
      selectableIds = rootNode.children;
    } else {
      // Children of the last selected node
      const lastSelected = this.selectedNodes[this.selectedNodes.length - 1];
      const lastNode = GameState.getNode(lastSelected);
      selectableIds = lastNode.children;
    }

    selectableIds.forEach(id => {
      MapRenderer.setNodeSelectable(id, true);
    });
  },

  _renderInfoPanel() {
    const infoPanel = document.getElementById('info-panel');
    if (!infoPanel) return;

    const hasSelection = this.selectedNodes.length > 0;
    const selectionStatus = hasSelection
      ? `当前已经选择了 ${this.selectedNodes.length}/${TOTAL_LAYERS} 个节点`
      : `选择层级 ${this.currentLayer} / ${TOTAL_LAYERS} 的节点`;

    infoPanel.innerHTML = `
      <div class="route-planning-panel">
        <span class="route-planning-progress">
          ${selectionStatus}
        </span>
        ${hasSelection ? '' : `
          <div class="route-planning-actions">
            <button class="btn btn-secondary" id="btn-back-to-info">
              返回信息探索
            </button>
          </div>
        `}
      </div>
    `;

    const backButton = document.getElementById('btn-back-to-info');
    if (backButton) backButton.addEventListener('click', () => {
      this._returnToInfoCollection();
    });
  },
  _returnToInfoCollection() {
    // Discard the unfinished route, but keep the current trial's exploration state.
    this.leave();
    GameState.setPlannedRoute([]);
    GameState.setPhase('info-collection');
  },
  _showInvalidSelection(nodeId, reason) {
    const el = MapRenderer.nodeElements[nodeId];
    if (!el) return;

    const circle = el.querySelector('circle');
    circle.setAttribute('stroke', '#d94a4a');
    circle.style.strokeWidth = '3';
    setTimeout(() => {
      circle.setAttribute('stroke', '');
      circle.style.strokeWidth = '';
    }, 500);
  },

  _onRouteComplete() {
    // Re-render map so the last selected node gets .route-selected instead of staying .selectable
    MapRenderer.render(GameState.nodes, {
      highlightCurrent: false,
      routeSelected: this.selectedNodes,
    });

    GameState.setPlannedRoute(this.selectedNodes);

    const infoPanel = document.getElementById('info-panel');
    infoPanel.innerHTML = `
      <div class="route-planning-panel route-planning-complete">
        <span class="route-planning-progress">
          当前已经选择了 ${this.selectedNodes.length}/${TOTAL_LAYERS} 个节点
        </span>
        <div class="route-planning-actions">
          <button class="btn btn-primary" id="btn-to-execution">
            开始执行计划
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-to-execution').addEventListener('click', () => {
      GameState.setPhase('plan-execution');
    });
  },

  leave() {
    this.selectedNodes = [];
    this.currentLayer = 1;
  },
};
