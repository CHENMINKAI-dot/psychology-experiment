/* ============================================================
   main.js — 入口：初始化、状态机调度、HUD 更新
   ============================================================ */

(function() {
  'use strict';

  // ===== DOM Elements =====
  const app = document.getElementById('app');
  const mainArea = document.getElementById('main-area');
  const infoPanel = document.getElementById('info-panel');
  const mapSvg = document.getElementById('map-svg');
  const mapContainer = document.getElementById('map-container');
  const trialIndicator = document.getElementById('trial-indicator');
  const phaseIndicator = document.getElementById('phase-indicator');
  const goldDisplay = document.getElementById('gold-display');
  const powerDisplay = document.getElementById('power-display');

  // ===== Init Map Renderer =====
  MapRenderer.init(mapSvg, (nodeId) => {
    handleNodeClick(nodeId);
  });

  // ===== Init Phase Modules =====

  // ===== State Change Handler =====
  GameState.onStateChange = (newPhase) => {
    updateHUD();

    switch (newPhase) {
      case 'info-collection':
        enterInfoCollection();
        break;
      case 'route-planning':
        enterRoutePlanning();
        break;
      case 'plan-execution':
        enterPlanExecution();
        break;
      case 'dragon':
        enterDragon();
        break;
      case 'trial-result':
        enterTrialResult();
        break;
      case 'experiment-end':
        enterExperimentEnd();
        break;
    }
  };

  // ===== Phase Entry Functions =====

  function enterInfoCollection() {
    // Show map
    mapContainer.style.display = 'flex';
    infoPanel.style.display = 'flex';

    // Clear main area extra elements
    clearMainAreaExtras();

    InfoCollectionPhase.enter();
  }

  function enterRoutePlanning() {
    mapContainer.style.display = 'flex';
    infoPanel.style.display = 'flex';
    clearMainAreaExtras();

    RoutePlanningPhase.enter();
  }

  function enterPlanExecution() {
    mapContainer.style.display = 'flex';
    infoPanel.style.display = 'flex';
    clearMainAreaExtras();

    PlanExecutionPhase.enter();
  }

  function enterDragon() {
    mapContainer.style.display = 'none';
    infoPanel.style.display = 'none';
    clearMainAreaExtras();

    DragonPhase.enter();
  }

  function enterTrialResult() {
    mapContainer.style.display = 'none';
    infoPanel.style.display = 'none';
    clearMainAreaExtras();

    // Stop dragon battle effects (lightning, rain)
    DragonPhase.leave();

    TrialResultPhase.enter();
  }

  function enterExperimentEnd() {
    mapContainer.style.display = 'none';
    infoPanel.style.display = 'none';
    clearMainAreaExtras();

    mainArea.innerHTML = `
      <div id="experiment-end" class="phase-transition">
        <div class="end-title">试炼完成</div>
        <div class="end-subtitle">
          你已完成全部 ${TOTAL_TRIALS} 轮实验
        </div>
        <div style="font-size:1.3rem;color:var(--gold-light);margin:8px 0;">
          累计金币　<strong>${GameState.gold.toFixed(0)}</strong>
        </div>
        <div style="margin-top:16px;display:flex;gap:16px;">
          <button class="btn btn-primary" id="btn-export-json">
            导出 JSON 数据
          </button>
          <button class="btn btn-secondary" id="btn-export-csv">
            导出 CSV 汇总
          </button>
        </div>
        <div style="margin-top:12px;">
          <button class="btn btn-secondary" id="btn-restart" style="font-size:0.85rem;">
            重新开始实验
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-export-json').addEventListener('click', () => {
      DataManager.exportJSON();
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      DataManager.exportSummary();
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      if (confirm('确定要重新开始吗？所有数据将丢失。请先导出数据！')) {
        DataManager.clearData();
        GameState.gold = 0;
        GameState.startNewExperiment();
        GameState.initTrial();
      }
    });
  }

  // ===== Node Click Handler =====
  function handleNodeClick(nodeId) {
    switch (GameState.phase) {
      case 'info-collection':
        InfoCollectionPhase.handleNodeClick(nodeId);
        break;
      case 'route-planning':
        RoutePlanningPhase.handleNodeClick(nodeId);
        break;
      default:
        // No node interaction in other phases
        break;
    }
  }

  // ===== HUD Update (exposed globally for real-time updates) =====
  GameState.updateHUD = updateHUD;

  function updateHUD() {
    if (GameState.phase === 'experiment-end') {
      trialIndicator.textContent = `全部 ${TOTAL_TRIALS} 轮完成`;
    } else {
      trialIndicator.textContent = `第 ${GameState.currentTrial + 1} / ${TOTAL_TRIALS} 轮`;
    }
    goldDisplay.textContent = GameState.gold.toFixed(0);
    powerDisplay.textContent = (GameState.combatPower * 100).toFixed(0);

    const phaseNames = {
      'init': '准备中',
      'info-collection': '信息收集',
      'route-planning': '路线规划',
      'plan-execution': '规划执行',
      'dragon': '巨龙挑战',
      'trial-result': '结算',
      'experiment-end': '实验结束',
    };
    phaseIndicator.textContent = phaseNames[GameState.phase] || GameState.phase;
  }

  // ===== Cleanup =====
  function clearMainAreaExtras() {
    // Hide ring overlay (it's outside main-area now, but still needs hiding)
    const ringOverlay = document.getElementById('ring-task-overlay');
    if (ringOverlay) ringOverlay.style.display = 'none';

    // Remove extra content but keep map and info panel
    const children = mainArea.children;
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i];
      if (child.id !== 'map-container' && child.id !== 'info-panel') {
        child.remove();
      }
    }

    // Ensure map container is in the main area
    if (!mainArea.contains(mapContainer)) {
      mainArea.insertBefore(mapContainer, mainArea.firstChild);
    }
    if (!mainArea.contains(infoPanel)) {
      mainArea.appendChild(infoPanel);
    }
  }

  // ===== Init =====
  function init() {
    const app = document.getElementById('app');
    app.style.display = 'none';

    // ── Image preloading ──
    const imagesToPreload = [
      'assets/storyboard.png',
      'assets/勇者与巨龙_游戏标题.webp?v=2',
      'assets/像素风勇者斗巨龙_游戏封面_金红勇者.webp',
      'assets/landing-menu-frame-hd-1.webp',
      'assets/DNF风格黑暗城堡背景_横版.webp',
      'assets/dragon-boss-front-hd.webp',
      'assets/dragon-slash-arc-hd.webp',
      'assets/dragon-slash-impact-hd.webp',
      'assets/reward-hall-hd.webp',
      'assets/scroll-bg.webp',
      'assets/priests/priest_a.webp',
      'assets/priests/priest_b.webp',
      'assets/priests/priest_c.webp',
      'assets/priests/priest_d.webp',
    ];

    const loadingOverlay = document.getElementById('loading-overlay');
    const loadingBarFill = document.getElementById('loading-bar-fill');
    const loadingPercent = document.getElementById('loading-percent');
    let loadedCount = 0;
    const total = imagesToPreload.length;
    let graphics=0;

    function updateProgress(onlyGraphics=false) {
      if(!onlyGraphics)loadedCount++;
      const pct = Math.floor((loadedCount / total) * 39 + graphics*61);
      loadingBarFill.style.width = pct + '%';
      loadingPercent.textContent = pct + '%';
    }

    // Preload all images, update progress, then hide loading screen
    const preloadChain=Promise.all(imagesToPreload.map(src=>new Promise(resolve=>{
      const img=new Image();
      img.onload=img.onerror=()=>{updateProgress();resolve()};
      img.src=src;
    })));
    let starting=false,readyToPlay=false;
    const progress=value=>{
      graphics=value;
      updateProgress(true);
      const hint=document.getElementById('scene-progress');
      if(hint)hint.textContent='正在准备战斗场景　'+Math.floor(value*100)+'%';
    };
    const gpu=(async()=>{
      if(!window.StormBattle || !window.loadDragonData) return;
      if(await window.loadDragonData(v=>progress(.74*v))){
        await window.StormBattle.preload(v=>progress(.74+.26*v));
      }
    })();
    const canEnter=Promise.all([preloadChain,gpu]).then(()=>{
      readyToPlay=true;
      const hint=document.getElementById('scene-progress');
      if(hint)hint.hidden=true;
    });
    Promise.race([canEnter,new Promise(resolve=>setTimeout(resolve,3000))]).then(function() {
      if(readyToPlay){graphics=1;updateProgress(true)}
      // Small delay so user can see 100% before fade
      setTimeout(function() {
        loadingOverlay.classList.add('is-hidden');
        // Clean up after transition
        setTimeout(function() {
          loadingOverlay.style.display = 'none';
        }, 500);
      }, 300);
    });

    const landingPage = document.getElementById('landing-page');

    // ── Landing page buttons ──
    document.getElementById('btn-start').addEventListener('click', () => {
      showModal('subject-modal');
      document.getElementById('subject-id-input').focus();
    });
    document.getElementById('btn-intro').addEventListener('click', () => {
      showModal('intro-modal');
      goToIntroSlide(1);
    });
    document.getElementById('btn-settings').addEventListener('click', () => {
      showModal('settings-modal');
    });

    // ── Subject ID modal ──
    const subjectInput = document.getElementById('subject-id-input');
    const subjectConfirm = document.getElementById('btn-subject-confirm');

    subjectInput.addEventListener('input', () => {
      subjectConfirm.disabled = subjectInput.value.trim() === '';
    });
    subjectInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && subjectInput.value.trim() !== '') {
        startExperiment();
      }
    });
    subjectConfirm.addEventListener('click', startExperiment);
    document.getElementById('btn-subject-close').addEventListener('click', () => {
      hideModal('subject-modal');
    });

    // ── Intro modal ──
    document.getElementById('btn-intro-close').addEventListener('click', () => {
      hideModal('intro-modal');
    });

    // ── Settings modal ──
    const defaultSigmas = { A: 10, B: 30, C: 50, D: 70 };
    ['A','B','C','D'].forEach(id => {
      const slider = document.getElementById(`sigma-${id}`);
      const display = document.getElementById(`sigma-val-${id}`);
      slider.addEventListener('input', () => {
        display.textContent = slider.value;
      });
    });

    document.getElementById('btn-settings-save').addEventListener('click', () => {
      hideModal('settings-modal');
    });

    document.getElementById('btn-settings-reset').addEventListener('click', () => {
      ['A','B','C','D'].forEach(id => {
        document.getElementById(`sigma-${id}`).value = defaultSigmas[id];
        document.getElementById(`sigma-val-${id}`).textContent = defaultSigmas[id];
      });
    });

    document.getElementById('btn-settings-close').addEventListener('click', () => {
      hideModal('settings-modal');
    });

    // ── Modal helpers ──
    function showModal(id) {
      document.getElementById(id).style.display = 'flex';
    }
    function hideModal(id) {
      document.getElementById(id).style.display = 'none';
    }

    // Close modals on overlay click
    document.querySelectorAll('.landing-modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.style.display = 'none';
      });
    });

    // ── Intro slide navigation ──
    let introCurrentSlide = 1;
    const TOTAL_INTRO_SLIDES = 5;

    // Populate priest grid from PRIEST_TYPES (portraits only, no variability info)
    (function populatePriestGrid() {
      const grid = document.getElementById('intro-priest-grid');
      if (!grid || typeof PRIEST_TYPES === 'undefined') return;

      // Shuffle to avoid revealing any ordering (matching in-game behavior)
      var shuffledPriests = shuffle(PRIEST_TYPES.slice());

      shuffledPriests.forEach(function(priest) {
        var card = document.createElement('div');
        card.className = 'tutorial-priest-card';

        card.innerHTML =
          '<img class="tutorial-priest-portrait" ' +
            'src="assets/priests/priest_' + priest.id.toLowerCase() + '.webp" ' +
            'alt="祭司" loading="lazy">';

        grid.appendChild(card);
      });
    })();

    function goToIntroSlide(n) {
      introCurrentSlide = n;

      document.querySelectorAll('#intro-slides .tutorial-slide').forEach(function(slide, i) {
        slide.classList.toggle('is-active', i + 1 === n);
      });

      document.querySelectorAll('#intro-dots .tutorial-dot').forEach(function(dot, i) {
        dot.classList.toggle('is-active', i + 1 === n);
      });

      var prevBtn = document.getElementById('btn-intro-prev');
      var nextBtn = document.getElementById('btn-intro-next');

      prevBtn.disabled = (n === 1);

      if (n === TOTAL_INTRO_SLIDES) {
        nextBtn.textContent = '完成';
        nextBtn.classList.add('btn-success');
        nextBtn.classList.remove('btn-primary');
      } else {
        nextBtn.textContent = '下一步';
        nextBtn.classList.add('btn-primary');
        nextBtn.classList.remove('btn-success');
      }

      document.getElementById('intro-page-info').textContent =
        n + ' / ' + TOTAL_INTRO_SLIDES;
    }

    document.getElementById('btn-intro-prev').addEventListener('click', function() {
      if (introCurrentSlide > 1) goToIntroSlide(introCurrentSlide - 1);
    });

    document.getElementById('btn-intro-next').addEventListener('click', function() {
      if (introCurrentSlide < TOTAL_INTRO_SLIDES) {
        goToIntroSlide(introCurrentSlide + 1);
      } else {
        hideModal('intro-modal');
      }
    });

    // Keyboard navigation
    document.addEventListener('keydown', function(e) {
      var overlay = document.getElementById('intro-modal');
      if (overlay && overlay.style.display === 'flex') {
        if (e.key === 'ArrowLeft' && introCurrentSlide > 1) {
          goToIntroSlide(introCurrentSlide - 1);
        } else if (e.key === 'ArrowRight' && introCurrentSlide < TOTAL_INTRO_SLIDES) {
          goToIntroSlide(introCurrentSlide + 1);
        } else if (e.key === 'Escape') {
          hideModal('intro-modal');
        }
      }
    });

    // ── Start experiment ──
    async function startExperiment() {
      if(starting || !subjectInput.value.trim())return;
      if(!readyToPlay){
        starting=true;
        subjectInput.disabled=true;
        subjectConfirm.disabled=true;
        subjectConfirm.textContent='正在准备';
        await canEnter;
        starting=false;
        subjectInput.disabled=false;
        subjectConfirm.disabled=false;
        subjectConfirm.textContent='确认开始';
        if(document.getElementById('subject-modal').style.display==='none')return;
      }
      const subjectId = subjectInput.value.trim();
      if (!subjectId) return;

      GameState.subjectId = subjectId;

      // Hide landing page, show app
      landingPage.style.display = 'none';
      app.style.display = '';

      // Always start fresh — clear any previous session data
      localStorage.removeItem('psych-experiment-v20-data');
      localStorage.removeItem('psych-experiment-v20-schedule');
      GameState.allTrialsData = [];
      GameState.gold = 0;
      GameState.startNewExperiment();
      GameState.initTrial();
    }
  }

  // ===== Start =====
  init();
})();
