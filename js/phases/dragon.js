/* ============================================================
   dragon.js — Phase 4: 巨龙挑战 + Trial 结算
   ============================================================ */

const DragonPhase = {
  state: 'idle',

  enter() {
    this.state = 'idle';
    this._render();
  },

  _render() {
    const mainArea = document.getElementById('main-area');
    const combatPower = GameState.combatPower;
    const displayPower = (combatPower * 100).toFixed(0);

    mainArea.innerHTML = `
      <div id="dragon-scene" class="phase-transition">
        <div class="dragon-visual" aria-hidden="true">
          <div class="dragon-sprite" id="dragon-sprite">
            <img class="dragon-image" src="assets/dragon-boss-front-hd.webp" alt="">
          </div>
          <div class="dragon-vignette"></div>
        </div>

        <div class="dragon-battle-hud">
          <div class="dragon-battle-title">巨龙降临！</div>

          <div class="dragon-power-line">
            <span>你的战力</span>
            <span class="dragon-power-value">${displayPower}</span>
          </div>

          <div class="combat-bar-container">
            <div class="combat-bar-fill" id="combat-bar-fill" style="width:0%;"></div>
          </div>

          <div id="battle-result"></div>

          <button class="btn btn-danger" id="btn-fight-dragon">
            发起挑战
          </button>
        </div>
      </div>
    `;

    this._createWeatherEffects();

    document.getElementById('btn-fight-dragon').onclick = () => {
      this._startFight();
    };
  },

  async _startFight() {
    this.state = 'fighting';

    const combatPower = GameState.combatPower;
    const damage = combatPower * DAMAGE_MULTIPLIER;
    const goldEarned = damage * GOLD_MULTIPLIER;

    // Disable fight button
    const btn = document.getElementById('btn-fight-dragon');
    btn.disabled = true;
    btn.textContent = '蓄力中...';
    btn.style.opacity = '0.6';

    // ── Charge phase ──
    const barContainer = document.querySelector('.combat-bar-container');
    barContainer.classList.add('charging');
    this._spawnBattleParticles(barContainer, 10);

    const bar = document.getElementById('combat-bar-fill');
    const powerRatio = Math.min(1, combatPower / 4);
    await sleep(550);
    bar.style.width = (powerRatio * 100) + '%';
    barContainer.classList.remove('charging');

    await sleep(250);

    // ── Impact phase ──
    const dragon = document.getElementById('dragon-sprite');
    const scene = document.getElementById('dragon-scene');

    // Class-driven impact keeps the full-scene artwork aligned while
    // preserving the existing timing, calculations and state transitions.
    await sleep(100);

    // Slash arc across the dragon; contact timing owns boss hit + shake.
    this._showSlashEffect(scene);

    await sleep(700);
    if (dragon) {
      dragon.classList.remove('dragon-boss-impact', 'dragon-impact', 'dragon-hurt');
    }

    // ── Result phase ──
    const result = document.getElementById('battle-result');

    // Screen flash synced with damage number
    this._screenFlash();

    result.innerHTML = `
      <div class="damage-number" style="font-size:2.8rem;">
        ${damage.toFixed(0)}
      </div>
      <div style="font-size:0.85rem;color:var(--text-dim);">对巨龙造成的伤害</div>
    `;

    // Particles around the damage number
    this._spawnBattleParticles(result, 14);

    await sleep(1300);

    // Record result
    GameState.recordDragonResult(damage, goldEarned);
    GameState.finalizeTrial();

    // Clean up battle visual effects
    scene.classList.remove('battle-shaking');

    // Show gold earned — use insertAdjacentHTML to avoid re-animating damage number
    result.insertAdjacentHTML('beforeend', `
      <div style="margin-top:16px;font-size:1.4rem;font-family:var(--font-display);color:var(--gold-light);">
        +${goldEarned.toFixed(0)} 金币
      </div>
      <div style="font-size:0.8rem;color:var(--text-dim);margin-top:4px;">
        累计金币: ${GameState.gold.toFixed(0)}
      </div>
    `);

    // Show settlement button
    await sleep(600);
    btn.textContent = '查看结算';
    btn.className = 'btn btn-primary';
    btn.style.opacity = '1';
    btn.disabled = false;
    btn.onclick = () => {
      GameState.setPhase('trial-result');
    };
  },

  /* ── Battle effect helpers ── */

  _createWeatherEffects() {
    const scene = document.getElementById('dragon-scene');
    if (!scene) return;

    // Rain container with drops
    const rainContainer = document.createElement('div');
    rainContainer.className = 'rain-container';
    scene.insertBefore(rainContainer, scene.firstChild);

    for (let i = 0; i < 100; i++) {
      const drop = document.createElement('div');
      drop.className = 'raindrop';
      drop.style.left = Math.random() * 100 + '%';
      drop.style.height = (12 + Math.random() * 22) + 'px';
      drop.style.animationDuration = (0.5 + Math.random() * 0.7) + 's';
      drop.style.animationDelay = (Math.random() * 1.8) + 's';
      drop.style.opacity = 0.3 + Math.random() * 0.5;
      rainContainer.appendChild(drop);
    }

    // Random lightning — spawn flashes at irregular intervals
    const spawnFlash = () => {
      this._randomLightning();
      this._lightningTimer = setTimeout(spawnFlash, 800 + Math.random() * 3500);
    };
    // Initial bolt within the first second
    this._lightningTimer = setTimeout(spawnFlash, 400 + Math.random() * 800);
  },

  _randomLightning() {
    const lt = document.createElement('div');
    lt.className = 'lightning';
    // Random ellipse position (avoid extreme edges)
    const cx = 10 + Math.random() * 80;
    const cy = 3 + Math.random() * 40;
    // Random size
    const spread = 55 + Math.random() * 40;
    const coreAlpha = 0.55 + Math.random() * 0.35;
    lt.style.background = `radial-gradient(ellipse at ${cx}% ${cy}%, rgba(220,240,255,${coreAlpha}) 0%, rgba(200,220,255,0.35) 20%, rgba(180,200,240,0.10) 50%, transparent ${spread}%)`;
    document.body.appendChild(lt);
    setTimeout(() => lt.remove(), 400);
  },

  _screenFlash() {
    const flash = document.createElement('div');
    flash.className = 'battle-flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 500);
  },

  _showSlashEffect(parent) {
    this._clearSlashTimers();

    const svgNamespace = 'http://www.w3.org/2000/svg';
    const sequence = document.createElement('div');
    sequence.className = 'slash-sequence';
    sequence.setAttribute('aria-hidden', 'true');

    const svg = document.createElementNS(svgNamespace, 'svg');
    svg.setAttribute('class', 'slash-vector-overlay');
    svg.setAttribute('viewBox', '0 0 1000 600');
    svg.setAttribute('preserveAspectRatio', 'none');

    const pathData = 'M -180 300 L 1180 300';
    for (const className of [
      'slash-vector-glow',
      'slash-vector-afterimage',
      'slash-vector-core',
    ]) {
      const path = document.createElementNS(svgNamespace, 'path');
      path.setAttribute('class', className);
      path.setAttribute('d', pathData);
      path.setAttribute('pathLength', '1');
      svg.appendChild(path);
    }

    const impactTexture = document.createElement('img');
    impactTexture.className = 'slash-vector-impact-texture';
    impactTexture.src = 'assets/dragon-slash-impact-hd.webp';
    impactTexture.alt = '';

    const impact = document.createElement('div');
    impact.className = 'slash-vector-impact';

    const shockwave = document.createElement('div');
    shockwave.className = 'slash-vector-shockwave';

    const cutScar = document.createElement('div');
    cutScar.className = 'slash-vector-scar';

    sequence.appendChild(svg);
    sequence.appendChild(impactTexture);
    sequence.appendChild(impact);
    sequence.appendChild(shockwave);
    sequence.appendChild(cutScar);
    parent.appendChild(sequence);

    const dragon = document.getElementById('dragon-sprite');
    this._slashTimers = [];
    this._slashTimers.push(setTimeout(() => sequence.classList.add('is-active'), 20));
    this._slashTimers.push(setTimeout(() => {
      sequence.classList.add('is-contact');
      parent.classList.add('battle-shaking');
      if (dragon) {
        dragon.classList.remove('dragon-impact', 'dragon-hurt');
        dragon.classList.add('dragon-boss-impact');
        this._slashTimers.push(setTimeout(() => {
          dragon.classList.remove('dragon-boss-impact');
        }, 560));
      }
      this._slashTimers.push(setTimeout(() => {
        parent.classList.remove('battle-shaking');
      }, 260));
    }, 190));
    this._slashTimers.push(setTimeout(() => sequence.remove(), 980));
    return sequence;
  },

  _clearSlashTimers() {
    if (!Array.isArray(this._slashTimers)) return;
    this._slashTimers.forEach(timer => clearTimeout(timer));
    this._slashTimers = [];
  },

  _spawnBattleParticles(parent, count) {
    const colors = ['#f0a040', '#e06030', '#f0d040', '#ff6030', '#ffc040', '#ffe080'];
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const particle = document.createElement('div');
        particle.className = 'battle-particle';
        const size = 3 + Math.random() * 9;
        particle.style.cssText = `
          width: ${size}px;
          height: ${size}px;
          background: ${colors[Math.floor(Math.random() * colors.length)]};
          left: ${15 + Math.random() * 70}%;
          bottom: ${5 + Math.random() * 45}%;
          --drift: ${(Math.random() - 0.5) * 80}px;
          box-shadow: 0 0 ${size * 2}px ${colors[Math.floor(Math.random() * colors.length)]};
          animation-duration: ${1.1 + Math.random() * 1.4}s;
          animation-delay: ${Math.random() * 0.25}s;
        `;
        parent.appendChild(particle);
        setTimeout(() => particle.remove(), 2200);
      }, i * 55);
    }
  },

  leave() {
    clearTimeout(this._lightningTimer);
    this._clearSlashTimers();
    document.querySelectorAll('.lightning').forEach(el => el.remove());
    document.querySelectorAll('.slash-sequence, .slash-vector-overlay, .slash-vector-impact-texture, .slash-vector-impact, .slash-vector-shockwave, .slash-vector-scar, .slash-debris').forEach(el => el.remove());
    document.querySelectorAll('.battle-shaking').forEach(el => el.classList.remove('battle-shaking'));
    document.querySelectorAll('.dragon-boss-impact, .dragon-impact, .dragon-hurt').forEach(el => {
      el.classList.remove('dragon-boss-impact', 'dragon-impact', 'dragon-hurt');
    });
  },
};


/* ============================================================
   Trial Result Phase
   ============================================================ */

const TrialResultPhase = {
  enter() {
    this._render();
  },

  _render() {
    const mainArea = document.getElementById('main-area');

    const trialNum = GameState.currentTrial + 1;
    const data = GameState.currentTrialData;

    mainArea.innerHTML = `
      <div id="trial-result" class="phase-transition">
        <div class="result-card">
          <h2>第 ${trialNum} 轮 · 战果结算</h2>

          <div class="result-stats">
            <div class="result-stat">
              <span class="label">战力</span>
              <span class="value">${(data.phase4.totalCombatPower * 100).toFixed(0)}</span>
            </div>
            <div class="result-stat">
              <span class="label">对巨龙伤害</span>
              <span class="value">${data.phase4.dragonDamage.toFixed(0)}</span>
            </div>
            <div class="result-stat">
              <span class="label">获得赏金</span>
              <span class="value">+${data.phase4.goldEarned.toFixed(0)}</span>
            </div>
            <div class="result-stat">
              <span class="label">累计金币</span>
              <span class="value">${GameState.gold.toFixed(0)}</span>
            </div>
          </div>

          <button class="btn btn-primary" id="btn-next-trial">
            ${trialNum >= TOTAL_TRIALS ? '查看实验结果' : '继续下一轮'}
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-next-trial').addEventListener('click', () => {
      GameState.nextTrial();
    });
  },

  leave() {},
};
