/* ============================================================
   dragon.js — Phase 4: 巨龙挑战 + Trial 结算
   ============================================================ */

const DragonPhase = {
  state: 'idle',

  enter() {
    this.leave();
    this.state = 'idle';
    this._render();
  },

  _render() {
    const mainArea = document.getElementById('main-area');
    const combatPower = GameState.combatPower;
    const displayPower = (combatPower * 100).toFixed(0);

    mainArea.innerHTML = `<div class="screen" id="stage"><div class="art"></div><div class="shade"></div><div class="battle"><div class="dname"><div class="insignia"><svg class="" aria-hidden="true"><use href="#wyvern"/></svg></div><div><b>巨龙降临</b></div></div>
<div class="round"><small>轮次</small><strong>${String(GameState.currentTrial+1).padStart(2,"0")}</strong><i>/ ${TOTAL_TRIALS}</i></div>
<div class="pwr"><div class="powerStat"><span id="statname">战力</span><b id="power">${displayPower}</b></div><div class="track"><i style="width:${Math.min(100,Math.max(0,combatPower*25))}%"></i></div><div id="total"></div></div>
</div>
<div class="action"><button id="challenge"><svg class="ring" aria-hidden="true"><use href="#ring"/></svg><svg class="sword" aria-hidden="true"><use href="#blade"/></svg><svg class="check" aria-hidden="true"><use href="#ok"/></svg><b id="chaltext">发起挑战</b></button></div>
<div class="big" hidden><span>${displayPower}</span><small>造成伤害</small></div></div>
`;
    this.view=window.StormBattle?.mount(document.getElementById('stage'));
    document.getElementById('challenge').onclick = () => this._startFight();
  },

  async _startFight() {
    if (this.state !== 'idle') return;
    this.state = 'fighting';
    const damage = GameState.combatPower * DAMAGE_MULTIPLIER;
    const goldEarned = damage * GOLD_MULTIPLIER;
    const stage = document.getElementById('stage');
    const find = selector => stage.querySelector(selector);
    const btn = find('#challenge');
    const art = find('.art');
    const action = find('.action');
    const battle = find('.battle');
    btn.disabled = true;
    this.view?.play(damage);
    action.hidden = true;
    await sleep(240);
    battle.hidden = true;
    art.className = 'art s1';
    await sleep(1720);
    art.className = 'art s2';
    find('.big span').textContent = damage.toFixed(0);
    find('.big').hidden = false;
    await sleep(365);
    art.className = 'art s3';
    await sleep(1075);
    GameState.recordDragonResult(damage, goldEarned);
    GameState.finalizeTrial();
    stage.classList.add('paid');
    find('#statname').textContent = '获得金币';
    find('#power').textContent = '+' + goldEarned.toFixed(0);
    find('#total').textContent = '累计金币　' + GameState.gold.toFixed(0);
    find('.ring use').setAttribute('href','#warmRing');
    find('#chaltext').textContent = '结算中';
    action.hidden = battle.hidden = false;
    await sleep(600);
    this.state = 'complete';
    find('#chaltext').textContent = '查看结算';
    btn.onclick = () => {
      btn.disabled = true;
      GameState.setPhase('trial-result');
    };
    btn.disabled = false;
  },

  leave() {
    this.view?.park();
    this.view=null;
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
        <div class="gameSummary">
          <h2>第 ${trialNum} 轮 · 战果结算</h2>

          <div class="numbers">
            <div class="line">
              <span class="label">战力</span>
              <strong>${(data.phase4.totalCombatPower * 100).toFixed(0)}</strong>
            </div>
            <div class="line">
              <span class="label">对巨龙伤害</span>
              <strong id="resD">${data.phase4.dragonDamage.toFixed(0)}</strong>
            </div>
            <div class="line">
              <span class="label">获得赏金</span>
              <strong>+${data.phase4.goldEarned.toFixed(0)}</strong>
            </div>
            <div class="line">
              <span class="label">累计金币</span>
              <strong>${GameState.gold.toFixed(0)}</strong>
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
