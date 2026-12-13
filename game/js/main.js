// 골목 고양이 찻집 2차 — 시작, 입력, 프레임
import { T, S, boot, api } from './api.js';
import { view, cam, $, s2w, w2tile, fitCamera, zoomAt, toast, iso, clampCam } from './view.js';
import { W, setHooks, update, hitBubble, hitFurniture, hitCat, touchFurniture, size, enterMode } from './world.js';
import { render, setCtx } from './render.js';
import * as UI from './ui.js';
import { install as installUI2 } from './ui2.js';
import './world2.js';
import { runIntro } from './intro.js';
import { unlock as unlockSound, snd } from './sound.js';
import { sfx, unlockAudio } from './sfx.js';
import { bootSprites } from './sprites.js';

bootSprites();
// 캔버스 글씨도 게임 글꼴로: 미리 불러 두면 첫 화면부터 같은 글씨 (못 불러도 기본 글꼴로 계속)
if (document.fonts) for (const w of ['400', '700', '800']) document.fonts.load(`${w} 12px GameFont`).catch(() => {});

// 주소 옵션(?demo 등)은 개발 서버(localhost)에서만 읽음. 배포 주소에서는 비어 있음
import { qs } from './dev.js';
const cv = $('#cv'), ctx = cv.getContext('2d');
setCtx(ctx);
if (qs.has('hour')) view.forceHour = Number(qs.get('hour'));

let sizeKey = '';
function refit() { const s = size(); sizeKey = `${W.mode}:${s.w}x${s.h}`; fitCamera(s); }
function resize() {
  view.DPR = Math.min(2, window.devicePixelRatio || 1);
  view.W = window.innerWidth; view.H = window.innerHeight;
  cv.width = Math.round(view.W * view.DPR); cv.height = Math.round(view.H * view.DPR);
  cv.style.width = view.W + 'px'; cv.style.height = view.H + 'px';
  if (S.P) refit();
}

// ---------- 누르기 ----------
async function handleTap(sx, sy) {
  const w = s2w(sx, sy);
  if (W.edit && W.mode === 'my') { const t = w2tile(w); view.hover = t; await UI.editTap(t, hitFurniture(w)); return; }
  if (W.mode === 'petshop') { UI.OPEN.petshop(); return; }
  const b = hitBubble(w);
  if (b) { snd.bubbleTouch(); await b.tap(); UI.updateHud(); return; }
  const c = hitCat(w);
  if (c) {
    if (W.mode === 'my') { snd.catTouch(); UI.openCat(c.uid); }
    else { sfx('meow'); toast(`${c.name} (${T.cats.breeds[c.breed].name_ko})`); }
    return;
  }
  const f = hitFurniture(w);
  if (f) { const r = touchFurniture(f); if (r) sfx(r === 'touch' ? 'meow' : 'tap'); }
}
const ptrs = new Map();
let drag = null, pinch = null;
cv.addEventListener('pointerdown', e => {
  unlockAudio(); unlockSound(); // 첫 누르기 뒤에만 소리

  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z }; drag = null; }
});
cv.addEventListener('pointermove', e => {
  if (W.edit) view.hover = w2tile(s2w(e.clientX, e.clientY));
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); }
  else if (drag) {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved) { cam.x = drag.cx + dx; cam.y = drag.cy + dy; clampCam(size()); }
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
$('#zoomIn').addEventListener('click', () => zoomAt(view.W / 2, view.H / 2, cam.z * 1.2));
$('#zoomOut').addEventListener('click', () => zoomAt(view.W / 2, view.H / 2, cam.z / 1.2));
$('#zoomFit').addEventListener('click', refit);
$('#walletBtn').addEventListener('click', () => { sfx('tap'); UI.OPEN.wallet(); });

// 시연 장면(?demo&scene=busy): 가구가 갖춰지고 접대 중인 카페. 저장하지 않음
async function busyScene(P) {
  P.expand = 1;
  for (const [id, x, y, dir] of [['oven_brick', 7, 0, 0], ['tower_basic', 7, 3, 0], ['wheel', 6, 6, 0], ['mouse_toy', 2, 6, 0], ['catbox', 4, 7, 0], ['grass_pot', 3, 0, 0], ['bed_basket', 0, 6, 0], ['lamp', 7, 7, 0]]) await api('furn/buy', { id, x, y, dir });
  for (let i = 0; i < 3; i++) await api('petshop/list').then(() => api('petshop/buy', { slot: i }));
  const cart = P.furniture.find(f => f.id === 'snack_cart');
  await api('cart/refill', { uid: cart.uid }); P.furniture.find(f => f.uid === cart.uid).cart.refillEnd = Date.now(); await api('cart/refill_done', { uid: cart.uid });
  const table = P.furniture.find(f => f.id === 'table_round');
  await api('host/start', { table: table.uid, cat: P.cats[0].uid });
  P.furniture.find(f => f.uid === table.uid).host.lastSaleAt = 0;
  const oven = P.furniture.find(f => f.id === 'oven_brick');
  await api('cook/start', { uid: oven.uid, slot: 0, recipe: 0 });
  await api('grass/start', { uid: P.furniture.find(f => f.id === 'grass_pot').uid });
  P.cats[1].health = 10;
  await api('sync');
}

// ---------- 시작 ----------
async function start() {
  try { await boot({ demo: qs.has('demo') }); }
  catch (e) { $('#err').textContent = e.message; $('#err').classList.remove('hidden'); return; }
  if (qs.has('demo')) {
    const P = S.server._peek(); P.cur.gold = 50000; P.cur.bangul = 60;
    if (!qs.has('tut')) P.tutorial.done = true; // 시연: 튜토리얼은 ?tut 일 때만
    if (!qs.has('intro')) P.account = P.account || { nick: '시연', intro: '', created: Date.now() };
    await api('sync');
    if (qs.get('scene') === 'busy') await busyScene(P);
    if (qs.has('build')) { await api('furn/buy', { id: 'shelf', x: 4, y: 5, dir: 0 }); W.edit = { step: 'select', uid: null, dir: 0 }; } // 시연: 짓는 중 + 짓기 막대
    if (qs.get('open')) setTimeout(() => { if (qs.get('tab')) UI.ACT.catsTab?.({ tab: qs.get('tab') }); UI.OPEN[qs.get('open')]?.(); }, 300); // 시연: 창 바로 열기
    if (qs.get('place')) W.edit = { step: 'place', id: qs.get('place'), from: 'shop', dir: +(qs.get('dir') || 0), bulk: true, pal: true }; // 시연: 놓기 화면 (회전 미리보기)
    window.__dbg = { W, S, T, api, cam, iso, view, UI, world: await import('./world.js') };
  }
  setHooks({ openFurn: UI.openFurn, openCat: UI.openCat, notify: UI.notify, after: k => { if (k === 'expand') refit(); }, open: k => UI.OPEN[k]?.() });
  UI.setRefit(refit);
  installUI2({ refit });
  window.__openFurn = UI.openFurn;
  document.addEventListener('click', e => { if (e.target.closest('#nav button')) snd.menu(); else if (e.target.closest('#sheet button')) snd.click(); });
  resize();
  UI.updateHud();
  if (qs.has('demo') && qs.has('warm')) for (let i = 0; i < Number(qs.get('warm')) * 30; i++) update(1 / 30); // 시연: 몇 초 흐른 모습
  let last = performance.now();
  const frame = ts => {
    const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000)); last = ts; view.T += dt;
    try { update(dt); render(); }
    catch (e) { $('#err').textContent = '오류: ' + e.message; $('#err').classList.remove('hidden'); console.error(e); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  let nextSheet = 0, nextBeat = Date.now() + 10000;
  setInterval(() => {
    const t = Date.now();
    UI.updateHud();
    const s = size(); if (`${W.mode}:${s.w}x${s.h}` !== sizeKey) refit();
    if (t >= nextSheet) { nextSheet = t + 1000; UI.tickSheet(); }
    const builtNow = S.P?.furniture.some(f => f.build && t >= f.build.endAt); // 공사가 끝난 가구가 있으면 바로 맞춤
    if (t >= nextBeat || builtNow) { nextBeat = t + 10000; api('sync'); } // 하트비트 (A08): 상태를 다시 맞춤
  }, 250);
  window.addEventListener('resize', resize);
  if (qs.get('mode') === 'friend') { await enterMode('friend', { fid: 'n1' }); refit(); }
  else if (qs.get('mode') && qs.get('mode') !== 'my') { await enterMode(qs.get('mode'), { id: T.cafe.themes[0].id }); refit(); }
  if (qs.get('open') && UI.OPEN[qs.get('open')]) UI.OPEN[qs.get('open')]();
  // 처음 실행은 카페가 아니라 타이틀부터 (A09). 시연은 ?intro 일 때만
  if (!qs.has('demo') || qs.has('intro')) await runIntro();
  UI.updateHud();
}
start();
