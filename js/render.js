/* ============================================================
   render.js — 固定网格地图 SVG 渲染 + 祭司头像
   ============================================================ */

const MapRenderer = {
  svg: null,
  nodeElements: {},
  edgeElements: {},
  onNodeClick: null,

  // Grid layout constants
  cellW: 110,    // width per grid column
  cellH: 96,     // height per grid row
  offsetX: 30,   // left padding
  offsetY: 25,   // top padding
  nodeR: 28,     // node circle radius

  // Track loaded portrait images
  portraitImages: {},

  init(svgElement, onNodeClickCallback) {
    this.svg = svgElement;
    this.onNodeClick = onNodeClickCallback;
    this._preloadPortraits();
  },

  _preloadPortraits() {
    ['a', 'b', 'c', 'd'].forEach(type => {
      const img = new Image();
      img.src = `assets/priests/priest_${type}.webp`;
      this.portraitImages[type] = img;
    });
  },

  /**
   * Convert grid (row, col) to SVG coordinates
   */
  _gridToSvg(row, col) {
    return {
      x: this.offsetX + (col - 1) * this.cellW + this.cellW / 2,
      y: this.offsetY + (row - 1) * this.cellH + this.cellH / 2,
    };
  },

  /**
   * Main render
   */
  render(nodes, options = {}) {
    if (!this.svg) return;

    const {
      highlightCurrent = true,
      routeSelected = [],
    } = options;

    this.svg.innerHTML = '';
    this.nodeElements = {};
    this.edgeElements = {};

    // Compute all node positions
    const positions = {};
    nodes.forEach(n => {
      positions[n.id] = this._gridToSvg(n.row, n.col);
    });

    // Defs for clip paths (circular portrait clips)
    this._renderDefs(nodes);

    // Background
    this._renderBackground();

    // Edge group
    const edgeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    edgeGroup.setAttribute('id', 'edges');
    this.svg.appendChild(edgeGroup);

    // Draw edges
    nodes.forEach(node => {
      if (node.parent !== null && node.parent !== undefined) {
        this._drawEdge(node, positions, edgeGroup, routeSelected);
      }
    });

    // Node group
    const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    nodeGroup.setAttribute('id', 'nodes-layer');
    this.svg.appendChild(nodeGroup);

    // Draw nodes (layer 4 first = behind, layer 0 last = on top)
    const sorted = [...nodes].sort((a, b) => b.layer - a.layer);
    sorted.forEach(node => {
      this._drawNode(node, positions, nodeGroup, {
        highlightCurrent,
        routeSelected,
      });
    });

  },

  updateNode(node, options = {}) {
    const el = this.nodeElements[node.id];
    if (!el) return;
    this._styleNodeElement(el, node, options);

    // Update the portrait clip reference
    const portraitImg = el.querySelector('.node-portrait');
    if (portraitImg && node.revealed && node.priestType) {
      portraitImg.setAttribute('href', `assets/priests/priest_${node.priestType.toLowerCase()}.webp`);
      portraitImg.style.display = '';
    }
  },

  highlightAccessibleNodes(accessibleIds) {
    Object.values(this.nodeElements).forEach(el => {
      const nid = parseInt(el.getAttribute('data-node-id'));
      if (el.querySelector('.node-portrait')) {
        this.setNodeSelectable(nid, accessibleIds.includes(nid));
      }
    });
  },

  /**
   * Set a single node's selectable state. Handles both CSS class
   * and portrait placeholder visibility.
   */
  setNodeSelectable(nodeId, selectable) {
    const el = this.nodeElements[nodeId];
    if (!el) return;
    if (selectable) {
      el.classList.add('selectable');
    } else {
      el.classList.remove('selectable');
    }
  },

  // ─── Internal ───

  _renderDefs(nodes) {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

    // Clip paths for circular portraits
    nodes.forEach(n => {
      if (n.id === 0) return;
      const clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
      clip.setAttribute('id', `clip-${n.id}`);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', '0');
      circle.setAttribute('cy', '0');
      circle.setAttribute('r', String(this.nodeR - 3));
      clip.appendChild(circle);
      defs.appendChild(clip);
    });

    // Gradient for fogged nodes
    const fogGrad = document.createElementNS('http://www.w3.org/2000/svg', 'radialGradient');
    fogGrad.setAttribute('id', 'fog-gradient');
    const s1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    s1.setAttribute('offset', '0%'); s1.setAttribute('stop-color', '#5a4830');
    const s2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    s2.setAttribute('offset', '100%'); s2.setAttribute('stop-color', '#3d3020');
    fogGrad.appendChild(s1); fogGrad.appendChild(s2);
    defs.appendChild(fogGrad);

    // Glow filter
    const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    filter.setAttribute('id', 'glow');
    filter.setAttribute('x', '-50%'); filter.setAttribute('y', '-50%');
    filter.setAttribute('width', '200%'); filter.setAttribute('height', '200%');
    const blur = document.createElementNS('http://www.w3.org/2000/svg', 'feGaussianBlur');
    blur.setAttribute('stdDeviation', '3');
    blur.setAttribute('result', 'blur');
    const merge = document.createElementNS('http://www.w3.org/2000/svg', 'feMerge');
    const mn1 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
    mn1.setAttribute('in', 'blur');
    const mn2 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
    mn2.setAttribute('in', 'SourceGraphic');
    merge.appendChild(mn1); merge.appendChild(mn2);
    filter.appendChild(blur); filter.appendChild(merge);
    defs.appendChild(filter);

    // Silver glow filter for unrevealed non-selectable nodes
    const silverFilter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    silverFilter.setAttribute('id', 'silver-glow');
    silverFilter.setAttribute('x', '-50%'); silverFilter.setAttribute('y', '-50%');
    silverFilter.setAttribute('width', '200%'); silverFilter.setAttribute('height', '200%');
    const silverBlur = document.createElementNS('http://www.w3.org/2000/svg', 'feGaussianBlur');
    silverBlur.setAttribute('stdDeviation', '2.5');
    silverBlur.setAttribute('result', 'blur');
    const silverMerge = document.createElementNS('http://www.w3.org/2000/svg', 'feMerge');
    const sm1 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
    sm1.setAttribute('in', 'blur');
    const sm2 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
    sm2.setAttribute('in', 'SourceGraphic');
    silverMerge.appendChild(sm1); silverMerge.appendChild(sm2);
    silverFilter.appendChild(silverBlur); silverFilter.appendChild(silverMerge);
    defs.appendChild(silverFilter);

    this.svg.appendChild(defs);
  },

  _renderBackground() {
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width', '100%');
    bg.setAttribute('height', '100%');
    bg.setAttribute('fill', 'none'); // transparent — CSS handles background
    this.svg.appendChild(bg);
  },

  _drawNode(node, positions, parentGroup, options) {
    const pos = positions[node.id];
    if (!pos) return;

    const { highlightCurrent, routeSelected } = options;
    const r = node.id === 0 ? this.nodeR + 4 : this.nodeR;

    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('data-node-id', node.id);
    g.setAttribute('class', 'map-node');
    g.setAttribute('transform', `translate(${pos.x}, ${pos.y})`);

    // ── Circle background ──
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('r', String(r));
    circle.setAttribute('class', 'node-circle');
    g.appendChild(circle);

    // ── Portrait image (for non-root nodes) ──
    if (node.id !== 0) {
      const portrait = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      portrait.setAttribute('class', 'node-portrait');
      portrait.setAttribute('x', String(-(r - 3)));
      portrait.setAttribute('y', String(-(r - 3)));
      portrait.setAttribute('width', String((r - 3) * 2));
      portrait.setAttribute('height', String((r - 3) * 2));
      portrait.setAttribute('clip-path', `url(#clip-${node.id})`);
      portrait.setAttribute('preserveAspectRatio', 'xMidYMid slice');

      if (node.revealed && node.portrait) {
        portrait.setAttribute('href', node.portrait);
      }
      g.appendChild(portrait);

      // ── Question mark (visible only for unrevealed nodes, controlled by CSS) ──
      const question = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      question.setAttribute('class', 'node-question');
      question.setAttribute('text-anchor', 'middle');
      question.textContent = '?';
      g.appendChild(question);
    }

    // ── Layer label ──
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('class', 'node-label');
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('dy', node.id === 0 ? '0.35em' : String(r + 14));
    label.style.fontSize = node.id === 0 ? '14px' : '11px';
    label.style.fontFamily = 'Georgia, serif';
    label.style.pointerEvents = 'none';
    label.textContent = node.id === 0 ? '起点' : `Lv.${node.layer}`;
    g.appendChild(label);

    // ── Style ──
    this._styleNodeElement(g, node, { highlightCurrent, routeSelected });

    // ── Click ──
    g.style.cursor = 'pointer';
    g.addEventListener('click', () => {
      if (this.onNodeClick) this.onNodeClick(node.id);
    });

    parentGroup.appendChild(g);
    this.nodeElements[node.id] = g;
  },

  _styleNodeElement(g, node, options) {
    const { highlightCurrent, routeSelected = [] } = options;

    g.classList.remove('fogged', 'revealed-a', 'revealed-b', 'revealed-c', 'revealed-d',
      'node-0', 'current', 'selectable', 'route-selected');

    const circle = g.querySelector('.node-circle');
    const portrait = g.querySelector('.node-portrait');

    if (node.id === 0) {
      g.classList.add('node-0');
    } else if (!node.revealed) {
      g.classList.add('fogged');
      // CSS handles hiding portrait and showing question mark
    } else if (node.priestType) {
      g.classList.add(`revealed-${node.priestType.toLowerCase()}`);
      if (portrait) {
        portrait.setAttribute('href', node.portrait);
        portrait.style.display = '';
      }
    }

    if (highlightCurrent && node.id === GameState.currentPosition) {
      g.classList.add('current');
    }
    if (routeSelected.includes(node.id)) {
      g.classList.add('route-selected');
    }
  },

  _drawEdge(node, positions, parentGroup, routeSelected) {
    const pos = positions[node.id];
    const parentPos = positions[node.parent];
    if (!pos || !parentPos) return;

    // Calculate edge endpoints (from edge of circles)
    const dx = pos.x - parentPos.x;
    const dy = pos.y - parentPos.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) return;

    const rSrc = (node.parent === 0) ? this.nodeR + 4 : this.nodeR;
    const rDst = (node.id === 0) ? this.nodeR + 4 : this.nodeR;
    const ux = dx / dist;
    const uy = dy / dist;

    const x1 = parentPos.x + ux * rSrc;
    const y1 = parentPos.y + uy * rSrc;
    const x2 = pos.x - ux * rDst;
    const y2 = pos.y - uy * rDst;

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1); line.setAttribute('y1', y1);
    line.setAttribute('x2', x2); line.setAttribute('y2', y2);
    line.setAttribute('class', 'map-edge');

    // Check if this edge is on the planned route
    if (routeSelected && routeSelected.length >= 2) {
      for (let i = 0; i < routeSelected.length - 1; i++) {
        if ((node.id === routeSelected[i] && node.parent === routeSelected[i + 1]) ||
            (node.id === routeSelected[i + 1] && node.parent === routeSelected[i])) {
          line.classList.add('route-active');
          break;
        }
      }
    }

    // Revealed edge if both ends revealed
    const parentNode = GameState.getNode(node.parent);
    if (parentNode && parentNode.revealed && node.revealed) {
      line.classList.add('revealed');
    }

    parentGroup.appendChild(line);
    this.edgeElements[`${node.parent}-${node.id}`] = line;
  },
};
