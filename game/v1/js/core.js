// 공용: 좌표, 카메라, 고양이 움직임, 효과, 알림
import { TW, TH, WALL_H, TAU, FURN } from './data.js';
import * as S from './state.js';
import { G, rand } from './state.js';
import { ell } from './art.js';

export const $ = s => document.querySelector(s);
export const view = { mode: 'play', placing: null, selected: null, sellArm: false, T: 0, W: 0, H: 0, DPR: 1 };
export const cam = { x: 0, y: 0, z: 1 };
export const RT = new Map();   // 고양이 움직임(저장 안 함)
export const fx = [];          // 하트, 숫자 같은 효과

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const fmt = n => Math.floor(n).toLocaleString('ko-KR');
export const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
export function josa(w, pair) {
  const [a, b] = pair.split('/');
  const ch = w.charCodeAt(w.length - 1);
  const has = ch >= 0xAC00 && ch <= 0xD7A3 && (ch - 0xAC00) % 28 !== 0;
  return w + (has ? a : b);
}
export function timeLeft(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`;
  if (s >= 60) return `${Math.floor(s / 60)}분 ${s % 60}초`;
  return `${s}초`;
}
export function toast(msg, ms = 2400) {
  const box = $('#toasts'), el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 500);
}

// ---------- 좌표 · 카메라 ----------
export const iso = (x, y) => ({ x: (x - y) * TW / 2, y: (x + y) * TH / 2 });
export const s2w = (sx, sy) => ({ x: (sx - cam.x) / cam.z, y: (sy - cam.y) / cam.z });
export function w2tile(w) {
  const a = w.x / (TW / 2), b = w.y / (TH / 2);
  return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) };
}
export function fitCamera() {
  const N = S.roomSize(), { W, H } = view;
  const rw = N * TW + 40, rh = N * TH + WALL_H + 30;
  const top = 64, bottom = 84;
  cam.z = clamp(Math.min(W / rw, (H - top - bottom) / rh), 0.45, 2.4);
  cam.x = W / 2;
  cam.y = top + (H - top - bottom) / 2 - ((N * TH - WALL_H) / 2) * cam.z;
}
export function clampCam() {
  const N = S.roomSize();
  const sx = cam.x, sy = cam.y + ((N * TH - WALL_H) / 2) * cam.z;
  cam.x += clamp(sx, 0, view.W) - sx;
  cam.y += clamp(sy, 0, view.H) - sy;
}
export function zoomAt(sx, sy, z) {
  const w = s2w(sx, sy);
  cam.z = clamp(z, 0.45, 3);
  cam.x = sx - w.x * cam.z; cam.y = sy - w.y * cam.z;
  clampCam();
}

// ---------- 찾기 ----------
export const furnByUid = uid => G.furniture.find(f => f.uid === uid);
export const furnAt = (x, y) => G.furniture.find(f => f.x === x && f.y === y);
export const catBy = uid => G.cats.find(c => c.uid === uid);
export const doorTile = () => ({ x: 0, y: S.roomSize() - 1 });
export function tileFree(x, y) {
  const N = S.roomSize();
  if (x < 0 || y < 0 || x >= N || y >= N) return false;
  const d = doorTile();
  if (x === d.x && y === d.y) return false;
  return !furnAt(x, y);
}
function randomWalkTile() {
  const N = S.roomSize(), list = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!furnAt(i, j)) list.push({ x: i, y: j });
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}
const freeSeats = () => G.furniture.filter(f => FURN[f.id].type === 'seat' && !G.cats.some(c => c.seat === f.uid));
export const hasBubble = f => FURN[f.id].rate && f.pending >= Math.max(1, S.furnRate(f) / 60 * 15);

// ---------- 고양이 움직임 ----------
function newRT(x, y) {
  return { x, y, path: [], state: 'idle', goal: null, wait: rand(0.5, 2), seekT: 0, flip: Math.random() < 0.5,
    blinkT: rand(2, 5), blink: 0, sleep: false, sleepT: rand(8, 25), phase: rand(0, 10) };
}
function rtOf(c) {
  let r = RT.get(c.uid);
  if (r) return r;
  const f = c.seat ? furnByUid(c.seat) : null;
  if (f) { r = newRT(f.x + 0.5, f.y + 0.5); r.state = 'seat'; }
  else { const t = randomWalkTile() || doorTile(); r = newRT(t.x + 0.5, t.y + 0.5); }
  RT.set(c.uid, r);
  return r;
}
export function spawnAtDoor(c) { const d = doorTile(); RT.set(c.uid, newRT(d.x + 0.5, d.y + 0.5)); }

function bfs(sx, sy, tx, ty) {
  const N = S.roomSize();
  if (sx === tx && sy === ty) return [];
  const key = (x, y) => y * N + x;
  const start = key(sx, sy);
  const prev = new Map([[start, -1]]);
  const q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const k = key(nx, ny);
      if (prev.has(k)) continue;
      const isT = nx === tx && ny === ty;
      if (!isT && furnAt(nx, ny)) continue;
      prev.set(k, key(x, y));
      if (isT) {
        const path = [];
        let cur = k;
        while (cur !== start) { path.unshift({ x: cur % N, y: Math.floor(cur / N) }); cur = prev.get(cur); }
        return path;
      }
      q.push([nx, ny]);
    }
  }
  return null;
}
function setPath(r, tx, ty, goal) {
  const N = S.roomSize();
  const sx = clamp(Math.floor(r.x), 0, N - 1), sy = clamp(Math.floor(r.y), 0, N - 1);
  r.path = bfs(sx, sy, tx, ty) || [{ x: tx, y: ty }];
  r.state = 'walk'; r.goal = goal;
}
function arrive(c, r) {
  if (r.goal != null && c.seat === r.goal) {
    const f = furnByUid(c.seat);
    if (f) { r.x = f.x + 0.5; r.y = f.y + 0.5; }
    r.state = 'seat'; r.sleep = false; r.sleepT = rand(5, 15);
  } else { r.state = 'idle'; r.wait = rand(2, 6); }
  r.goal = null;
}
function stepWalk(c, r, dt) {
  const tgt = r.path[0];
  if (!tgt) { arrive(c, r); return; }
  const tx = tgt.x + 0.5, ty = tgt.y + 0.5;
  const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy), sp = 1.5 * dt;
  const sdx = dx - dy;
  if (Math.abs(sdx) > 0.01) r.flip = sdx < 0;
  if (d <= sp) { r.x = tx; r.y = ty; r.path.shift(); if (!r.path.length) arrive(c, r); }
  else { r.x += dx / d * sp; r.y += dy / d * sp; }
}
export function updateCats(dt) {
  for (const c of G.cats) {
    if (c.away) { RT.delete(c.uid); continue; }
    const r = rtOf(c);
    r.blinkT -= dt;
    if (r.blinkT <= 0) { r.blink = 0.14; r.blinkT = rand(2.5, 6); }
    if (r.blink > 0) r.blink -= dt;
    let f = c.seat ? furnByUid(c.seat) : null;
    if (c.seat && !f) { c.seat = null; if (r.state === 'seat') r.state = 'idle'; }
    if (!f) {
      r.seekT -= dt;
      if (r.seekT <= 0) {
        r.seekT = rand(1, 2.5);
        const free = freeSeats();
        if (free.length) {
          const dist = s => Math.hypot(s.x + 0.5 - r.x, s.y + 0.5 - r.y);
          free.sort((a, b) => dist(a) - dist(b));
          f = free[0]; c.seat = f.uid;
          if (r.state === 'seat') r.state = 'idle';
        }
      }
    }
    if (f) {
      if (r.state === 'seat') {
        r.sleepT -= dt;
        if (r.sleepT <= 0) { r.sleep = !r.sleep; r.sleepT = r.sleep ? rand(15, 40) : rand(6, 15); }
      } else if (r.state !== 'walk' || r.goal !== f.uid) setPath(r, f.x, f.y, f.uid);
    } else if (r.state === 'seat') r.state = 'idle';
    else if (r.state === 'idle') {
      r.wait -= dt;
      if (r.wait <= 0) { r.wait = rand(3, 8); const t = randomWalkTile(); if (t) setPath(r, t.x, t.y, null); }
    }
    if (r.state === 'walk') stepWalk(c, r, dt);
  }
}
export function catWorld(c) {
  const r = RT.get(c.uid);
  if (!r || c.away) return null;
  const p = iso(r.x, r.y);
  if (r.state === 'seat') { const f = furnByUid(c.seat); if (f) p.y -= FURN[f.id].seatH; }
  return p;
}
export const strayWorld = () => iso(0.55, S.roomSize() - 0.45);
export function bubbleWorld(f) {
  const p = iso(f.x + 0.5, f.y + 0.5);
  return { x: p.x, y: p.y - FURN[f.id].seatH - 42 + Math.sin(view.T * 3 + f.uid) * 2 };
}

// ---------- 효과 ----------
export function hearts(x, y, n = 3) {
  for (let i = 0; i < n; i++) fx.push({ k: 'heart', x: x + rand(-8, 8), y: y - rand(0, 6), vx: rand(-6, 6), vy: -rand(16, 26), life: 1.3, max: 1.3, s: rand(3.5, 5.5) });
}
export function floatText(text, x, y, color = '#b8860b') { fx.push({ k: 'text', text, x, y, vx: 0, vy: -22, life: 1.4, max: 1.4, color }); }
export function dust(x, y) {
  for (let i = 0; i < 10; i++) { const a = rand(0, TAU); fx.push({ k: 'dust', x, y, vx: Math.cos(a) * 30, vy: Math.sin(a) * 12 - 6, life: 0.6, max: 0.6, s: rand(2, 4) }); }
}
export function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.life <= 0) fx.splice(i, 1);
  }
}
export function drawFx(ctx) {
  for (const p of fx) {
    ctx.globalAlpha = clamp(p.life / p.max * 1.5, 0, 1);
    if (p.k === 'heart') {
      const { x, y, s } = p;
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.4);
      ctx.bezierCurveTo(x - s * 1.1, y - s * 0.3, x - s * 0.5, y - s * 1.1, x, y - s * 0.45);
      ctx.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.1, y - s * 0.3, x, y + s * 0.4);
      ctx.fillStyle = '#ef6f86'; ctx.fill();
    } else if (p.k === 'dust') { ctx.fillStyle = 'rgba(200,170,130,0.8)'; ell(ctx, p.x, p.y, p.s, p.s * 0.6); ctx.fill(); }
    else if (p.k === 'text') {
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#fffaf2';
      ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
    }
  }
  ctx.globalAlpha = 1;
}
