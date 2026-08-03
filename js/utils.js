/* ============================================================
   utils.js — 工具函数
   ============================================================ */

/**
 * 从标准正态分布 N(0, 1) 采样 (Box-Muller)
 */
function randomNormal() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * 从 N(0, sigma²) 采样，确保结果在 [-180, 180] 范围内
 */
function sampleSeedPosition(sigma) {
  let value;
  do {
    value = randomNormal() * sigma;
  } while (Math.abs(value) > 180);
  return value;
}

/**
 * Fisher-Yates 洗牌
 */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 角度转弧度
 */
function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * 弧度转角度
 */
function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

/**
 * 在 canvas 上给定角度(deg)获取圆上的点坐标
 * 0° = 正右侧 (3点钟方向)
 */
function pointOnCircle(cx, cy, radius, angleDeg) {
  const rad = degToRad(angleDeg);
  return {
    x: cx + radius * Math.cos(rad),
    y: cy - radius * Math.sin(rad),  // canvas Y 轴向下
  };
}

/**
 * 在 canvas 上给定坐标获取角度
 */
function angleFromPoint(cx, cy, px, py) {
  let angle = Math.atan2(-(py - cy), px - cx); // canvas Y 反
  let deg = radToDeg(angle);
  // 标准化到 [-180, 180]
  while (deg > 180) deg -= 360;
  while (deg < -180) deg += 360;
  return deg;
}

/**
 * 创建一个指定范围内的随机整数
 */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 格式化数字到指定小数位
 */
function formatNum(n, decimals = 1) {
  return Number(n).toFixed(decimals);
}

/**
 * 时间戳 (ms since epoch)
 */
function now() {
  return Date.now();
}

/**
 * 节流函数
 */
function throttle(fn, delay) {
  let last = 0;
  return function(...args) {
    const t = Date.now();
    if (t - last >= delay) {
      last = t;
      return fn.apply(this, args);
    }
  };
}

/**
 * 睡眠
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ---------- 常量 ----------

const PRIEST_TYPES = [
  { id: 'A', name: '精准祭司', sigma: 50, color: '#5ab0d9', colorHex: '#5ab0d9',
    description: '祝福灵种最为聚集，分布范围小' },
  { id: 'B', name: '均衡祭司', sigma: 60, color: '#6ac87a', colorHex: '#6ac87a',
    description: '祝福灵种较为集中，分布范围中等偏小' },
  { id: 'C', name: '混沌祭司', sigma: 70, color: '#e8a040', colorHex: '#e8a040',
    description: '祝福灵种较为分散，分布范围中等偏大' },
  { id: 'D', name: '狂野祭司', sigma: 80, color: '#e06060', colorHex: '#e06060',
    description: '祝福灵种最为分散，分布范围大' },
];

const TOTAL_TRIALS = 20;
const INFO_REVEAL_DELAY_MS = 3000;
const TOTAL_LAYERS = 4;  // 层级 1-4
const NODES_PER_LAYER = [2, 4, 8, 16];  // 每层节点数

// 伤害和赏金的线性系数
const DAMAGE_MULTIPLIER = 100;
const GOLD_MULTIPLIER = 1;
