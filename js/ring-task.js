/* ============================================================
   ring-task.js — 环形估计任务 UI 组件
   使用 Canvas 实现：对称滑块 + 区间估计 + 详细反馈
   ============================================================ */

const RingTask = {
  canvas: null,
  ctx: null,
  size: 380,           // canvas size
  cx: 0, cy: 0,        // center
  outerRadius: 0,
  innerRadius: 0,
  ringWidth: 0,

  // State
  theta: 0,             // current slider angle (0-180)
  priestType: null,
  sigma: 0,
  dragging: false,
  dragHandle: null,     // 'positive' | 'negative'

  // Callbacks
  onSubmit: null,

  // Animation
  animFrame: null,
  particles: [],
  _eventsBound: false,

  // Feedback state
  feedbackState: null,  // { hit, trueSeed, gain, theta }

  init(canvasElement, onSubmitCallback) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.onSubmit = onSubmitCallback;
    this.size = Math.min(380, window.innerWidth - 80);
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    this.cx = this.size / 2;
    this.cy = this.size / 2;
    this.outerRadius = this.size * 0.42;
    this.innerRadius = this.size * 0.22;
    this.ringWidth = this.outerRadius - this.innerRadius;

    this._bindEvents();
  },

  /**
   * Start a new estimation task for a priest
   */
  start(priestType, sigma) {
    this.priestType = priestType;
    this.sigma = sigma;
    this.theta = 0;
    this.dragging = false;
    this.feedbackState = null;
    this.particles = [];
    this.canvas.style.display = 'block';
    this._render();
  },

  /**
   * Show result feedback
   */
  showFeedback(theta, trueSeed, hit, gain) {
    this.feedbackState = { theta, trueSeed, hit, gain };
    this.theta = theta;
    this._render();

    // Spawn particles for hit
    if (hit) {
      this._spawnHitParticles();
    }
  },

  /**
   * Hide the ring (done with task)
   */
  hide() {
    this.canvas.style.display = 'none';
    if (this.animFrame) {
      cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
    }
  },

  // ===== INTERNAL =====

  _bindEvents() {
    if (this._eventsBound) return;
    this._eventsBound = true;

    // Mouse events
    this.canvas.addEventListener('mousedown', (e) => this._onPointerDown(e));
    this.canvas.addEventListener('mousemove', (e) => this._onPointerMove(e));
    this.canvas.addEventListener('mouseup', () => this._onPointerUp());
    this.canvas.addEventListener('mouseleave', () => this._onPointerUp());

    // Touch events
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this._onPointerDown(e.touches[0]);
    });
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this._onPointerMove(e.touches[0]);
    });
    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this._onPointerUp();
    });
  },

  _onPointerDown(e) {
    if (this.feedbackState) return; // Don't allow dragging after feedback

    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Check if near the positive slider handle
    const posHandle = pointOnCircle(this.cx, this.cy, this.outerRadius, this.theta);
    const distToPos = Math.hypot(mx - posHandle.x, my - posHandle.y);
    if (distToPos < 24) {
      this.dragging = true;
      this.dragHandle = 'positive';
      return;
    }

    // Check if near negative slider handle
    const negHandle = pointOnCircle(this.cx, this.cy, this.outerRadius, -this.theta);
    const distToNeg = Math.hypot(mx - negHandle.x, my - negHandle.y);
    if (distToNeg < 24) {
      this.dragging = true;
      this.dragHandle = 'negative';
      return;
    }

    // Check if click is on the ring (anywhere on the ring allows dragging)
    const distFromCenter = Math.hypot(mx - this.cx, my - this.cy);
    if (distFromCenter >= this.innerRadius && distFromCenter <= this.outerRadius + 10) {
      this.dragging = true;
      this.dragHandle = 'ring';
    }
  },

  _onPointerMove(e) {
    if (!this.dragging || this.feedbackState) return;

    const rect = this.canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const angle = angleFromPoint(this.cx, this.cy, mx, my);

    // Only allow positive angles (0 to 180) - negative handle mirrors
    let newTheta = Math.abs(angle);
    newTheta = Math.max(0, Math.min(180, newTheta));

    const oldTheta = this.theta;
    this.theta = newTheta;

    if (Math.abs(newTheta - oldTheta) > 0.5) {
      this._render();
    }
  },

  _onPointerUp() {
    this.dragging = false;
    this.dragHandle = null;
    this._render();
  },

  /**
   * Main render function
   */
  _render() {
    const ctx = this.ctx;
    const w = this.size;
    const h = this.size;

    ctx.clearRect(0, 0, w, h);

    // Background circle (dark)
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.outerRadius + 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 12, 5, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 140, 80, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Draw ring background
    this._drawRingBackground(ctx);

    // Draw interval highlight
    this._drawInterval(ctx);

    // Draw tick marks
    this._drawTicks(ctx);

    // Draw 0° marker
    this._drawZeroMarker(ctx);

    // Draw slider handles
    this._drawHandles(ctx);

    // Draw center info
    this._drawCenterInfo(ctx);

    // If feedback state, draw seed position and keep particles animating
    if (this.feedbackState) {
      this._drawSeedPosition(ctx);
      this._updateParticles();
    }

    // Request animation if particles are active or feedback is showing (for blinking seed)
    if (this.particles.length > 0 || this.feedbackState) {
      this.animFrame = requestAnimationFrame(() => this._render());
    }
  },

  _drawRingBackground(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.outerRadius, 0, Math.PI * 2);
    ctx.arc(this.cx, this.cy, this.innerRadius, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(40, 25, 15, 0.7)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(139, 105, 20, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Inner and outer border rings
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.outerRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(212, 168, 67, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.innerRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(212, 168, 67, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  },

  _drawInterval(ctx) {
    if (this.theta <= 0) return;

    const startAngle = degToRad(-this.theta);
    const endAngle = degToRad(this.theta);

    // Draw filled arc for the interval
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.outerRadius, startAngle, endAngle);
    ctx.arc(this.cx, this.cy, this.innerRadius, endAngle, startAngle, true);
    ctx.closePath();

    // Gradient fill for the interval
    const grad = ctx.createRadialGradient(this.cx, this.cy, this.innerRadius, this.cx, this.cy, this.outerRadius);
    grad.addColorStop(0, 'rgba(212, 168, 67, 0.2)');
    grad.addColorStop(0.5, 'rgba(240, 216, 120, 0.35)');
    grad.addColorStop(1, 'rgba(212, 168, 67, 0.15)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Interval border
    ctx.strokeStyle = 'rgba(240, 216, 120, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Edge lines at ±theta
    for (const angle of [startAngle, endAngle]) {
      ctx.beginPath();
      ctx.moveTo(
        this.cx + this.innerRadius * Math.cos(angle),
        this.cy - this.innerRadius * Math.sin(angle)
      );
      ctx.lineTo(
        this.cx + this.outerRadius * Math.cos(angle),
        this.cy - this.outerRadius * Math.sin(angle)
      );
      ctx.strokeStyle = 'rgba(240, 216, 120, 0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  },

  _drawTicks(ctx) {
    ctx.save();
    ctx.font = '10px monospace';
    ctx.fillStyle = 'rgba(200, 180, 140, 0.5)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const tickAngles = [-180, -135, -90, -45, 0, 45, 90, 135, 180];
    tickAngles.forEach(deg => {
      const rad = degToRad(deg);
      const r1 = this.outerRadius + 4;
      const r2 = this.outerRadius + 10;
      const x1 = this.cx + r1 * Math.cos(rad);
      const y1 = this.cy - r1 * Math.sin(rad);
      const x2 = this.cx + r2 * Math.cos(rad);
      const y2 = this.cy - r2 * Math.sin(rad);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = 'rgba(200, 180, 140, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Label
      const lx = this.cx + (r2 + 14) * Math.cos(rad);
      const ly = this.cy - (r2 + 14) * Math.sin(rad);
      ctx.fillText(`${deg}°`, lx, ly);
    });
    ctx.restore();
  },

  _drawZeroMarker(ctx) {
    // Draw a prominent marker at 0° (right side)
    const zeroPos = pointOnCircle(this.cx, this.cy, this.outerRadius, 0);

    ctx.save();
    // Outer glow
    ctx.beginPath();
    ctx.arc(zeroPos.x, zeroPos.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fill();

    // Inner dot
    ctx.beginPath();
    ctx.arc(zeroPos.x, zeroPos.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // "0°" label
    ctx.save();
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('0°', zeroPos.x + 12, zeroPos.y);
    ctx.restore();
  },

  _drawHandles(ctx) {
    // Positive handle (at +theta)
    this._drawHandle(ctx, this.theta, 'positive');

    // Negative handle (at -theta, mirror)
    this._drawHandle(ctx, -this.theta, 'negative');
  },

  _drawHandle(ctx, angleDeg, side) {
    const pos = pointOnCircle(this.cx, this.cy, this.outerRadius, angleDeg);
    const handleRadius = 10;

    ctx.save();

    // Glow
    const glow = ctx.createRadialGradient(pos.x, pos.y, handleRadius * 0.5, pos.x, pos.y, handleRadius * 2);
    const glowColor = side === 'positive'
      ? 'rgba(240, 180, 60, 0.4)'
      : 'rgba(240, 180, 60, 0.4)';
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, 'rgba(240, 180, 60, 0)');
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, handleRadius * 2, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // Handle circle
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, handleRadius, 0, Math.PI * 2);

    // Gradient for metallic look
    const hGrad = ctx.createRadialGradient(pos.x - 2, pos.y - 2, 2, pos.x, pos.y, handleRadius);
    hGrad.addColorStop(0, '#f0d878');
    hGrad.addColorStop(0.5, '#d4a843');
    hGrad.addColorStop(1, '#8b6914');
    ctx.fillStyle = hGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Angle label near handle
    const labelAngle = angleDeg > 0 ? angleDeg + 15 : angleDeg - 15;
    const labelPos = pointOnCircle(this.cx, this.cy, this.outerRadius + 22, labelAngle);
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#f0d878';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.abs(angleDeg).toFixed(0)}°`, labelPos.x, labelPos.y);

    ctx.restore();
  },

  _drawCenterInfo(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Range — centered, large, prominent
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = '#f0d878';
    ctx.fillText(`范围: ±${this.theta.toFixed(0)}°`, this.cx, this.cy);

    ctx.restore();
  },

  /**
   * Draw blinking green seed position on the ring during feedback
   */
  _drawSeedPosition(ctx) {
    if (!this.feedbackState) return;

    const seedAngle = this.feedbackState.trueSeed;
    const seedRad = degToRad(seedAngle);

    // Blinking opacity based on time
    const blinkAlpha = 0.5 + 0.5 * Math.sin(Date.now() / 200);
    const midRadius = (this.innerRadius + this.outerRadius) / 2;
    const seedPos = pointOnCircle(this.cx, this.cy, midRadius, seedAngle);

    ctx.save();

    // Outer glow (larger, more diffuse)
    const glowRadius = 14;
    const glow = ctx.createRadialGradient(seedPos.x, seedPos.y, 4, seedPos.x, seedPos.y, glowRadius);
    glow.addColorStop(0, `rgba(80, 255, 120, ${0.9 * blinkAlpha})`);
    glow.addColorStop(0.4, `rgba(40, 255, 80, ${0.5 * blinkAlpha})`);
    glow.addColorStop(1, 'rgba(0, 255, 60, 0)');
    ctx.beginPath();
    ctx.arc(seedPos.x, seedPos.y, glowRadius, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // Inner bright core
    ctx.beginPath();
    ctx.arc(seedPos.x, seedPos.y, 5, 0, Math.PI * 2);
    const coreGrad = ctx.createRadialGradient(seedPos.x, seedPos.y, 1, seedPos.x, seedPos.y, 5);
    coreGrad.addColorStop(0, `rgba(180, 255, 200, ${blinkAlpha})`);
    coreGrad.addColorStop(1, `rgba(60, 255, 100, ${0.7 * blinkAlpha})`);
    ctx.fillStyle = coreGrad;
    ctx.fill();

    // "灵种" label
    const labelDist = midRadius + 20;
    const labelPos = pointOnCircle(this.cx, this.cy, labelDist, seedAngle);
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillStyle = `rgba(120, 255, 160, ${blinkAlpha})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('灵种', labelPos.x, labelPos.y);

    // Small line connecting label to seed
    const lineStart = pointOnCircle(this.cx, this.cy, midRadius + 8, seedAngle);
    const lineEnd = pointOnCircle(this.cx, this.cy, labelDist - 14, seedAngle);
    ctx.beginPath();
    ctx.moveTo(lineStart.x, lineStart.y);
    ctx.lineTo(lineEnd.x, lineEnd.y);
    ctx.strokeStyle = `rgba(80, 255, 130, ${0.4 * blinkAlpha})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  },

  _spawnHitParticles() {
    for (let i = 0; i < 30; i++) {
      this.particles.push({
        x: this.cx,
        y: this.cy,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 1,
        decay: 0.015 + Math.random() * 0.025,
        size: 2 + Math.random() * 4,
        color: Math.random() > 0.5 ? '#f0d878' : '#8ae89a',
      });
    }
  },

  _updateParticles() {
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0) return false;

      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();

      return true;
    });
  },
};
