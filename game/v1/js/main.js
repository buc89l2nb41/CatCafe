// 골목 고양이 찻집 — 시작점: 입력, 상단 표시, 시간 흐름
import { TW, TH, FURN } from './data.js';
import * as S from './state.js';
import { G } from './state.js';
import { sfx, setMuted, unlockAudio } from './sfx.js';
import {
  $, view, cam, RT, fmt, josa, toast, iso, s2w, w2tile, fitCamera, clampCam, zoomAt, furnByUid, catWorld,
  tileFree, hasBubble, bubbleWorld, strayWorld, updateCats, updateFx, dust,
} from './core.js';
import { render, setCtx } from './render.js';
import { setMode, exitMode, renderModebar, collect, collectAll, updateMini } from './modes.js';
import { OPEN, openCat, openStray, closeSheet, tickSheet } from './sheets.js';
import { drawCat, ell } from './art.js';

// ---------- 시작 ----------
// 주소 옵션(?demo 등)은 개발 서버(localhost)에서만. 배포 주소에서는 무시
const qs = new URLSearchParams(['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname) ? location.search : '');
let fresh = false;
if (qs.has('demo')) setupDemo();
else if (!S.load()) { S.newGame(); fresh = true; }
S.ensureQuests();
setMuted(!!G.muted);
if (qs.has('hour')) view.forceHour = Number(qs.get('hour'));
if (G.demo) window.__dbg = { G, cam, view, iso, RT, S }; // 시연 모드에서만: 자동 테스트용

// 시연 모드(?demo): 가구·고양이가 갖춰진 찻집. 저장하지 않으므로 진짜 저장에는 영향 없음
function setupDemo() {
  S.newGame();
  Object.assign(G, { demo: true, coins: 5000, treats: 12, totalEarned: 6000, hintStep: 9 });
  G.lvSeen = S.cafeLevel();
  for (const [id, x, y] of [['teatable', 3, 3], ['tower', 4, 1], ['basket', 3, 0], ['lamp', 0, 2], ['shelf', 1, 0], ['sofa', 2, 4]]) S.addFurniture(id, x, y);
  for (const o of [{ color: 'black', pattern: 'tuxedo' }, { color: 'white', pattern: 'patch' }, { color: 'blue', pattern: 'point' }, { color: 'cream', pattern: 'spots' }]) {
    const c = S.makeCat(o); G.cats.push(c); S.registerDex(c, true);
  }
  const seats = G.furniture.filter(f => FURN[f.id].rate);
  G.cats.forEach((c, i) => { c.lv = 3; if (i < 3) c.seat = seats[i + 1].uid; });
  seats.forEach(f => { f.pending = 30; });
  G.stray = S.rollStray(2);
}

const cv = $('#cv');
const ctx = cv.getContext('2d');
setCtx(ctx);

function resize() {
  view.DPR = Math.min(2, window.devicePixelRatio || 1);
  view.W = window.innerWidth; view.H = window.innerHeight;
  cv.width = Math.round(view.W * view.DPR); cv.height = Math.round(view.H * view.DPR);
  cv.style.width = view.W + 'px'; cv.style.height = view.H + 'px';
  fitCamera();
}

// ---------- 누르기 ----------
function hitFurniture(w) {
  const list = [...G.furniture].sort((a, b) => (b.x + b.y) - (a.x + a.y));
  for (const f of list) {
    const p = iso(f.x + 0.5, f.y + 0.5);
    if (Math.abs(w.x - p.x) < TW * 0.4 && w.y < p.y + TH / 2 && w.y > p.y - TH / 2 - FURN[f.id].hgt) return f;
  }
  return null;
}
function hitCat(w) {
  const list = G.cats.filter(c => !c.away && RT.get(c.uid)).map(c => ({ c, p: catWorld(c), r: RT.get(c.uid) }));
  list.sort((a, b) => (b.r.x + b.r.y) - (a.r.x + a.r.y));
  for (const { c, p } of list) if (Math.abs(w.x - p.x) < 15 && w.y > p.y - 36 && w.y < p.y + 4) return c;
  return null;
}
function handleTap(sx, sy) {
  const w = s2w(sx, sy);
  if (view.mode === 'place') {
    const t = w2tile(w), d = FURN[view.placing];
    if (!tileFree(t.x, t.y)) { toast('초록 칸에만 놓을 수 있어요'); return; }
    if (G.coins < d.cost) { toast('코인이 모자라요'); exitMode(); return; }
    G.coins -= d.cost;
    S.addFurniture(view.placing, t.x, t.y);
    S.questProgress('buy');
    const p = iso(t.x + 0.5, t.y + 0.5); dust(p.x, p.y);
    sfx('place');
    if (G.hintStep === 1) G.hintStep = 2;
    toast(`${josa(d.name, '을/를')} 놓았어요`);
    exitMode(); S.save();
    return;
  }
  if (view.mode === 'move') {
    const f = furnByUid(view.selected), t = w2tile(w);
    if (!f) { setMode('edit'); return; }
    if (!tileFree(t.x, t.y)) { toast('초록 칸으로만 옮길 수 있어요'); return; }
    f.x = t.x; f.y = t.y;
    const c = S.seatCat(f);
    if (c) {
      const r = RT.get(c.uid);
      if (r) { if (r.state === 'seat') { r.x = f.x + 0.5; r.y = f.y + 0.5; } else r.state = 'idle'; }
    }
    const p = iso(f.x + 0.5, f.y + 0.5); dust(p.x, p.y);
    sfx('place'); setMode('edit'); S.save();
    return;
  }
  if (view.mode === 'edit') {
    const f = hitFurniture(w);
    view.selected = f ? f.uid : null; view.sellArm = false;
    if (f) sfx('tap');
    renderModebar();
    return;
  }
  for (const f of G.furniture) {
    if (!hasBubble(f)) continue;
    const p = bubbleWorld(f);
    if (Math.hypot(w.x - p.x, w.y - p.y) < 17) { collect(f); return; }
  }
  if (G.stray) {
    const p = strayWorld();
    if (Math.abs(w.x - p.x) < 18 && w.y > p.y - 60 && w.y < p.y + 6) { sfx('meow'); openStray(); return; }
  }
  const c = hitCat(w);
  if (c) { sfx('tap'); openCat(c.uid); return; }
  const f = hitFurniture(w);
  if (f) {
    const d = FURN[f.id];
    if (d.rate) {
      const sc = S.seatCat(f);
      toast(`${d.name} Lv ${f.lv} · 코인 ${fmt(S.furnRate(f))}/분${sc ? ` · ${sc.name} 일하는 중` : ' · 빈자리'}`);
    } else toast(`${d.name} · 분위기 +${d.charm}`);
  }
}

const ptrs = new Map();
let drag = null, pinch = null;
cv.addEventListener('pointerdown', e => {
  unlockAudio();
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 합성 이벤트 등 */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z };
    drag = null;
  }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
  } else if (drag) {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved) { cam.x = drag.cx + dx; cam.y = drag.cy + dy; clampCam(); }
  }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (drag && !drag.moved && e.type === 'pointerup') handleTap(e.clientX, e.clientY);
  if (ptrs.size < 2) pinch = null;
  drag = null;
}
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.z * (e.deltaY < 0 ? 1.12 : 0.89)); }, { passive: false });

$('#nav').addEventListener('click', e => {
  const b = e.target.closest('[data-open]');
  if (!b) return;
  unlockAudio(); sfx('tap');
  const k = b.dataset.open;
  if (k === 'edit') {
    closeSheet();
    if (view.mode === 'edit' || view.mode === 'move') exitMode();
    else { view.selected = null; setMode('edit'); }
    return;
  }
  if (view.mode !== 'play') exitMode();
  OPEN[k]();
});
$('#collectAll').addEventListener('click', () => { unlockAudio(); collectAll(); });
$('#zoomIn').addEventListener('click', () => zoomAt(view.W / 2, view.H / 2, cam.z * 1.2));
$('#zoomOut').addEventListener('click', () => zoomAt(view.W / 2, view.H / 2, cam.z / 1.2));
$('#zoomFit').addEventListener('click', fitCamera);

// ---------- 상단 표시 ----------
function updateHud() {
  S.ensureQuests();
  $('#coins').textContent = fmt(G.coins);
  $('#treats').textContent = G.treats;
  $('#lv').textContent = `찻집 Lv ${S.cafeLevel()}`;
  $('#lvbar').style.width = (S.levelProgress() * 100) + '%';
  $('#charm').textContent = S.charm();
  const nowt = Date.now();
  $('[data-open="cats"] .badge').classList.toggle('on', !!(G.nursery && G.nursery.readyAt <= nowt));
  $('[data-open="walk"] .badge').classList.toggle('on', G.cats.some(c => c.away && c.away.until <= nowt));
  $('[data-open="quest"] .badge').classList.toggle('on',
    G.quests.list.some(q => !q.claimed && q.prog >= q.n) || (!G.quests.bonus && G.quests.list.every(q => q.claimed)));
  const bubbles = view.mode === 'play' ? G.furniture.filter(hasBubble).length : 0;
  $('#collectAll').classList.toggle('hidden', bubbles < 2);
  let hint = '';
  if (view.mode === 'play') {
    if (G.hintStep === 0) hint = '고양이가 자리에 앉으면 코인 방울이 생겨요. 눌러서 받아 보세요!';
    else if (G.hintStep === 1) hint = '상점에서 가구를 사서 찻집에 놓아 보세요';
    else if (G.hintStep === 2 && G.stray) hint = '문 앞에 길고양이가 왔어요! 눌러서 데려와요';
    else if (G.hintStep === 3) hint = '고양이를 눌러 쓰다듬어 보세요';
  }
  $('#hint').textContent = hint;
  $('#hint').classList.toggle('hidden', !hint);
}

function checkTimers(nowt) {
  if (!G.stray && nowt >= G.strayAt) { G.stray = S.rollStray(1); sfx('meow'); toast('🐾 문 앞에 길고양이가 찾아왔어요!'); }
  for (const c of G.cats) {
    if (c.away && !c.away.told && nowt >= c.away.until) { c.away.told = true; toast(`🐾 ${josa(c.name, '이/가')} 산책에서 돌아왔어요`); }
  }
  if (G.nursery && !G.nursery.told && nowt >= G.nursery.readyAt) {
    G.nursery.told = true; sfx('meow'); toast('🍼 새끼 고양이가 태어났어요! 고양이 메뉴에서 맞이해 주세요', 3500);
  }
}

// ---------- 루프 ----------
let last = performance.now(), firstFrame = true;
let nextSheet = 0, nextSave = Date.now() + 5000; // 실제 시계 기준
function frame(ts) {
  const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000));
  last = ts; view.T += dt;
  const nowt = Date.now();
  const gap = (nowt - (G.lastTime || nowt)) / 1000;
  if (gap > 3) {
    // 창을 닫았거나 다른 탭에 있던 동안: 자리에 앉아 있던 고양이만 계산
    S.accrue(Math.min(gap, 8 * 3600), c => !!c.seat && RT.get(c.uid)?.state !== 'walk');
    if (gap > 60) toast(firstFrame ? '어서 오세요! 그동안 고양이들이 코인을 모아 뒀어요' : '자리를 비운 동안 고양이들이 코인을 모았어요', 3000);
  }
  firstFrame = false;
  G.lastTime = nowt;
  S.accrue(dt, c => RT.get(c.uid)?.state === 'seat');
  updateCats(dt);
  updateFx(dt);
  updateMini(dt);
  render();
  requestAnimationFrame(frame);
}
// 그림과 상관없는 일(알림·상단 표시·창 새로고침·저장)은 프레임과 따로 돕니다
setInterval(() => {
  const nowt = Date.now();
  checkTimers(nowt);
  updateHud();
  if (nowt >= nextSheet) { nextSheet = nowt + 1000; tickSheet(); }
  if (nowt >= nextSave) { nextSave = nowt + 5000; S.save(); }
}, 250);
document.addEventListener('visibilitychange', () => { if (document.hidden) S.save(); });
window.addEventListener('pagehide', () => S.save());
window.addEventListener('resize', resize);
resize();
updateHud();
requestAnimationFrame(frame);

// ---------- 시작 화면: 켜자마자 찻집이 아니라 무슨 게임인지부터 (시연 ?demo 에서는 ?title 일 때만) ----------
function showTitle() {
  const box = $('#title'), cv = $('#titleCv'), x = cv.getContext('2d');
  const d = Math.min(2, window.devicePixelRatio || 1);
  cv.width = 260 * d; cv.height = 130 * d; x.setTransform(d, 0, 0, d, 0, 0);
  $('#titleGo').textContent = fresh ? '찻집 열기' : '이어하기';
  box.classList.remove('hidden');
  let t = 0, alive = true;
  const loop = () => {
    if (!alive) return; t += 1 / 60;
    x.clearRect(0, 0, 260, 130);
    x.fillStyle = '#f2cc8f'; ell(x, 130, 112, 110, 14); x.fill();
    drawCat(x, { color: 'cheese', pattern: 'tabby', eye: 0 }, { x: 70, y: 110, pose: 'sit', t, scale: 1.3, blink: (t % 4) < 0.15 });
    drawCat(x, { color: 'black', pattern: 'tuxedo', eye: 1 }, { x: 190, y: 110, pose: 'loaf', t: t + 1, scale: 1.3, flip: true, sleep: true });
    x.font = '28px sans-serif'; x.textAlign = 'center'; x.fillText('☕', 130, 96 + Math.sin(t * 2) * 2);
    requestAnimationFrame(loop);
  };
  loop();
  $('#titleGo').addEventListener('click', () => {
    unlockAudio(); sfx('tap'); alive = false;
    box.classList.add('out');
    setTimeout(() => box.classList.add('hidden'), 350);
  }, { once: true });
}
if (!G.demo || qs.has('title')) showTitle();

if (qs.get('open') === 'cat') openCat(G.cats[0].uid);
else if (qs.get('open') === 'stray') openStray();
else if (qs.get('open') === 'edit') setMode('edit');
else if (qs.get('open') && OPEN[qs.get('open')]) OPEN[qs.get('open')]();
