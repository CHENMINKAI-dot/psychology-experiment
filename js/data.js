/* ============================================================
   data.js — 数据记录与导出
   ============================================================ */

const DataManager = {
  /**
   * Export all trial data as a downloadable JSON file
   */
  exportJSON() {
    const data = {
      experimentName: '心理学实验 — 祭司祈福与巨龙挑战',
      subjectId: GameState.subjectId,
      exportTime: new Date().toISOString(),
      totalTrials: GameState.allTrialsData.length,
      totalGold: GameState.gold,
      trials: GameState.allTrialsData,
    };

    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `experiment-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    return data;
  },

  /**
   * Generate a summary CSV-like text for analysis
   */
  exportSummary() {
    const rows = [];

    // Header
    rows.push([
      'subjectId', 'trial', 'priest1_type', 'priest1_sigma', 'priest1_theta', 'priest1_seed', 'priest1_hit', 'priest1_gain',
      'priest2_type', 'priest2_sigma', 'priest2_theta', 'priest2_seed', 'priest2_hit', 'priest2_gain',
      'priest3_type', 'priest3_sigma', 'priest3_theta', 'priest3_seed', 'priest3_hit', 'priest3_gain',
      'priest4_type', 'priest4_sigma', 'priest4_theta', 'priest4_seed', 'priest4_hit', 'priest4_gain',
      'total_combat_power', 'dragon_damage', 'gold_earned', 'exploration_steps',
    ].join(','));

    // Data rows
    GameState.allTrialsData.forEach(trial => {
      const priests = trial.phase3.trials;
      const row = [
        GameState.subjectId,
        trial.trialNumber,
        ...priests.flatMap(p => [p.priestType, p.sigma, p.sliderTheta, p.trueSeedPosition, p.hit ? 1 : 0, p.gain]),
        trial.phase4.totalCombatPower,
        trial.phase4.dragonDamage,
        trial.phase4.goldEarned,
        trial.phase1.steps.length,
      ];
      rows.push(row.join(','));
    });

    const csv = rows.join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `experiment-summary-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /**
   * Clear all data (with confirmation from UI)
   */
  clearData() {
    GameState.allTrialsData = [];
    GameState.currentTrial = 0;
    GameState.gold = 0;
    localStorage.removeItem('psych-experiment-data');
  },
};
