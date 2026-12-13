// 저장 데이터와 경제 계산
import {
  COLORS, PATTERNS, PATTERN, EYES, TRAITS, CAT_NAMES, FURN, EXPAND, LEVEL_EXP,
  QUEST_TYPES, SAVE_KEY,
} from './data.js';

export const G = {};

export const rand = (a, b) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

// ---------- 저장 ----------
export function newGame() {
  for (const k of Object.keys(G)) delete G[k];
  Object.assign(G, {
    v: 1, coins: 120, treats: 3, totalEarned: 0, expand: 0,
    furniture: [], cats: [], nextUid: 1,
    stray: null, strayAt: Date.now() + 25000, nursery: null,
    dex: {}, quests: null, lvSeen: 1, hintStep: 0, muted: false, lastTime: Date.now(),
  });
  addFurniture('cushion', 2, 1);
  addFurniture('cushion', 1, 3);
  addFurniture('plant', 0, 0);
  const first = makeCat({ name: '콩이', color: 'cheese', pattern: 'tabby', trait: 'sweet', eye: 1 });
  G.cats.push(first);
  registerDex(first, true);
  ensureQuests();
}

export function save() {
  G.lastTime = Date.now();
  if (G.demo) return; // 시연 모드는 저장하지 않음
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { /* 저장 공간 없음 */ }
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d || d.v !== 1 || !Array.isArray(d.cats)) return false;
    for (const k of Object.keys(G)) delete G[k];
    Object.assign(G, d);
    return true;
  } catch (e) { return false; }
}

export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* */ } }

// ---------- 가구 ----------
export function addFurniture(id, x, y) {
  const f = { uid: G.nextUid++, id, x, y, lv: 1, pending: 0 };
  G.furniture.push(f);
  return f;
}
export const furnRate = f => { const d = FURN[f.id]; return d.rate ? d.rate * (1 + 0.6 * (f.lv - 1)) : 0; }; // 분당
export const seatCap = f => furnRate(f) * 120;                 // 최대 2시간분
export const upgradeCost = f => Math.round(FURN[f.id].cost * f.lv * 1.5);
export const sellPrice = f => Math.floor(FURN[f.id].cost * 0.5 * f.lv);
export const seatCat = f => G.cats.find(c => c.seat === f.uid && !c.away);

// ---------- 찻집 ----------
export const roomSize = () => EXPAND[G.expand].size;
export const catCap = () => EXPAND[G.expand].cap;
export function cafeLevel() {
  let l = 1;
  for (let i = 0; i < LEVEL_EXP.length; i++) if (G.totalEarned >= LEVEL_EXP[i]) l = i + 1;
  return l;
}
export function levelProgress() {
  const l = cafeLevel();
  if (l >= LEVEL_EXP.length) return 1;
  const a = LEVEL_EXP[l - 1], b = LEVEL_EXP[l];
  return (G.totalEarned - a) / (b - a);
}
export const charm = () => G.furniture.reduce((s, f) => s + (FURN[f.id].charm || 0), 0);
export const charmMult = () => 1 + charm() / 100;
export const walkLimit = () => 1 + Math.floor((cafeLevel() + 1) / 3);

// ---------- 고양이 ----------
export function freeName() {
  const used = new Set(G.cats.map(c => c.name));
  const pool = CAT_NAMES.filter(n => !used.has(n));
  return pool.length ? pick(pool) : pick(CAT_NAMES) + (G.cats.length + 1);
}
export function makeCat(o = {}) {
  return {
    uid: G.nextUid++,
    name: o.name || freeName(),
    color: o.color || pick(COLORS).id,
    pattern: o.pattern || pick(PATTERNS).id,
    eye: o.eye ?? Math.floor(Math.random() * EYES.length),
    trait: o.trait || pick(TRAITS).id,
    lv: 1, aff: 0, seat: null, away: null, petAt: 0, playAt: 0,
  };
}
export function makeKitten(a, b) {
  const color = Math.random() < 0.1 ? pick(COLORS).id : pick([a, b]).color;
  const pattern = Math.random() < 0.2 ? pick(PATTERNS).id : pick([a, b]).pattern;
  return makeCat({ color, pattern, eye: pick([a, b]).eye });
}
export const catMult = c => (1 + 0.1 * (c.lv - 1)) * (c.trait === 'lazy' ? 1.15 : 1);
export const affNeed = c => 5 + c.lv * 5;
export function addAff(c, n) {
  if (c.trait === 'sweet') n *= 2;
  c.aff += n;
  let up = false;
  while (c.lv < 10 && c.aff >= affNeed(c)) { c.aff -= affNeed(c); c.lv++; up = true; }
  if (c.lv >= 10) c.aff = Math.min(c.aff, affNeed(c));
  return up;
}

export function rollStray(minRarity = 1) {
  const ch = charm();
  const w = { 1: 60, 2: 26 + ch / 4, 3: 9 + ch / 6 };
  const opts = PATTERNS.filter(p => p.rarity >= minRarity);
  const total = opts.reduce((s, p) => s + w[p.rarity], 0);
  let r = Math.random() * total, pat = opts[opts.length - 1];
  for (const p of opts) { r -= w[p.rarity]; if (r <= 0) { pat = p; break; } }
  return { color: pick(COLORS).id, pattern: pat.id, eye: Math.floor(Math.random() * EYES.length), trait: pick(TRAITS).id };
}
export const strayCost = s => PATTERN[s.pattern].rarity;

export const coatKey = c => `${c.color}_${c.pattern}`;
export function registerDex(c, silent) {
  const k = coatKey(c);
  if (G.dex[k]) return false;
  G.dex[k] = true;
  if (!silent) G.treats += 2;
  return true;
}

// ---------- 수입 ----------
export function accrue(dtSec, isWorking) {
  const cm = charmMult();
  for (const f of G.furniture) {
    if (!FURN[f.id].rate) continue;
    const c = seatCat(f);
    if (!c || !isWorking(c)) continue;
    f.pending = Math.min(seatCap(f), f.pending + furnRate(f) / 60 * dtSec * catMult(c) * cm);
  }
}
export function earn(n) {
  G.coins += n;
  G.totalEarned += n;
  questProgress('collect', n);
}

// ---------- 할 일 ----------
export function ensureQuests() {
  const t = todayKey();
  if (G.quests && G.quests.date === t) return;
  const lv = cafeLevel();
  const types = [...QUEST_TYPES].sort(() => Math.random() - 0.5).slice(0, 3);
  G.quests = { date: t, bonus: false, list: types.map(q => ({ type: q.type, n: q.n(lv), prog: 0, claimed: false })) };
}
export function questProgress(type, amt = 1) {
  ensureQuests();
  for (const q of G.quests.list) if (q.type === type && !q.claimed) q.prog = Math.min(q.n, q.prog + amt);
}
