// 가구 놓기·꾸미기 모드, 코인 받기, 놀아주기 미니게임
import { FURN, FURNITURE, REGIONS, EXPAND, MAX_FURN_LV, PLAY_CD } from './data.js';
import * as S from './state.js';
import { G, rand } from './state.js';
import { catPortrait } from './art.js';
import { sfx } from './sfx.js';
import { $, view, RT, fmt, josa, toast, furnByUid, bubbleWorld, floatText, hasBubble, catBy, catWorld, hearts } from './core.js';
import { closeSheet } from './sheets.js';

// ---------- 코인 ----------
export function afterEarn() {
  const lv = S.cafeLevel();
  if (lv > G.lvSeen) {
    G.lvSeen = lv;
    sfx('level');
    const news = [
      ...FURNITURE.filter(f => f.unlock === lv).map(f => f.name),
      ...REGIONS.filter(r => r.unlock === lv).map(r => r.name + ' 산책'),
      ...EXPAND.filter(e => e.lv === lv && e.cost).map(() => '찻집 넓히기'),
    ];
    toast(`🎉 찻집 Lv ${lv}!${news.length ? ' 새로 열림: ' + news.join(', ') : ''}`, 4000);
  }
}
export function collect(f, quiet) {
  let n = Math.floor(f.pending);
  if (n <= 0) return 0;
  f.pending -= n;
  const c = S.seatCat(f);
  let lucky = false;
  if (c && c.trait === 'lucky' && Math.random() < 0.2) { n *= 2; lucky = true; }
  S.earn(n);
  const p = bubbleWorld(f);
  floatText(`+${fmt(n)}${lucky ? ' 행운!' : ''}`, p.x, p.y - 8, lucky ? '#e07a5f' : '#b8860b');
  if (!quiet) sfx('coin');
  if (G.hintStep === 0) G.hintStep = 1;
  afterEarn();
  return n;
}
export function collectAll() {
  let total = 0;
  for (const f of G.furniture) if (hasBubble(f)) total += collect(f, true);
  if (total) { sfx('coin'); toast(`💰 ${fmt(total)} 받았어요`); }
}

// ---------- 모드 ----------
export function setMode(m) { view.mode = m; view.sellArm = false; renderModebar(); }
export function startPlace(id) {
  const d = FURN[id];
  if (G.coins < d.cost) { toast('코인이 모자라요'); return; }
  view.placing = id; closeSheet(); setMode('place');
}
export function exitMode() { view.placing = null; view.selected = null; setMode('play'); }
export function renderModebar() {
  const mb = $('#modebar'), mode = view.mode;
  if (mode === 'play') { mb.classList.add('hidden'); return; }
  mb.classList.remove('hidden');
  let text = '', btns = '';
  if (mode === 'place') {
    text = `초록 칸을 눌러 <b>${josa(FURN[view.placing].name, '을/를')}</b> 놓으세요`;
    btns = '<button class="ghost" data-mb="cancel">취소</button>';
  } else if (mode === 'edit') {
    const f = view.selected && furnByUid(view.selected);
    if (f) {
      const d = FURN[f.id];
      text = `<b>${d.name}</b>${d.rate ? ` Lv ${f.lv} · ${fmt(S.furnRate(f))}/분` : ` · 분위기 +${d.charm}`}`;
      if (d.rate && f.lv < MAX_FURN_LV) btns += `<button data-mb="up" ${G.coins < S.upgradeCost(f) ? 'disabled' : ''}>강화 💰${fmt(S.upgradeCost(f))}</button>`;
      btns += '<button class="sub" data-mb="move">옮기기</button>';
      btns += `<button class="ghost" data-mb="sell">${view.sellArm ? '정말 팔까요?' : '팔기'} +${fmt(S.sellPrice(f))}</button>`;
    } else text = '강화하거나 옮길 가구를 누르세요';
    btns += '<button class="ghost" data-mb="done">완료</button>';
  } else if (mode === 'move') {
    text = '옮길 초록 칸을 누르세요';
    btns = '<button class="ghost" data-mb="back">취소</button>';
  }
  $('#modeText').innerHTML = text;
  $('#modeBtns').innerHTML = btns;
}
$('#modebar').addEventListener('click', e => {
  const b = e.target.closest('[data-mb]');
  if (!b || b.disabled) return;
  const a = b.dataset.mb, f = view.selected && furnByUid(view.selected);
  sfx('tap');
  if (a === 'cancel' || a === 'done') exitMode();
  else if (a === 'back') setMode('edit');
  else if (a === 'move' && f) setMode('move');
  else if (a === 'up' && f) {
    const cost = S.upgradeCost(f);
    if (G.coins < cost) { toast('코인이 모자라요'); return; }
    G.coins -= cost; f.lv++; sfx('buy');
    toast(`${FURN[f.id].name} Lv ${f.lv}! 코인이 더 빨리 쌓여요`);
    renderModebar();
  } else if (a === 'sell' && f) {
    if (!view.sellArm) { view.sellArm = true; renderModebar(); return; }
    collect(f, true);
    const c = S.seatCat(f);
    if (c) { c.seat = null; const r = RT.get(c.uid); if (r) r.state = 'idle'; }
    G.coins += S.sellPrice(f);
    G.furniture = G.furniture.filter(x => x !== f);
    view.selected = null; view.sellArm = false; sfx('buy');
    renderModebar();
  }
  S.save();
});

// ---------- 놀아주기 미니게임 ----------
const PERF = 0.045, GOOD = 0.12;
let mini = null;
export function startPlay(uid) {
  const c = catBy(uid);
  if (!c || c.away || Date.now() < c.playAt + PLAY_CD) return;
  closeSheet();
  mini = { c, round: 0, score: 0, pos: 0, dir: 1, speed: 0.75, zone: 0.5, lockUntil: 0, done: false, dots: [] };
  newZone();
  $('#miniCat').src = catPortrait(c, 96);
  $('#miniMsg').textContent = '털실이 초록 칸에 오면 톡!';
  renderMiniDots();
  $('#mini').classList.remove('hidden');
}
function newZone() {
  mini.zone = rand(0.22, 0.78);
  const g = $('#miniGood'), p = $('#miniPerfect');
  g.style.left = ((mini.zone - GOOD) * 100) + '%'; g.style.width = (GOOD * 200) + '%';
  p.style.left = ((mini.zone - PERF) * 100) + '%'; p.style.width = (PERF * 200) + '%';
}
function renderMiniDots() {
  let h = '';
  for (let i = 0; i < 5; i++) { const r = mini.dots[i]; h += `<span class="${r === 2 ? 'p' : r === 1 ? 'g' : r === 0 ? 'm' : ''}"></span>`; }
  $('#miniDots').innerHTML = h;
}
function miniTap() {
  if (!mini || mini.done || performance.now() < mini.lockUntil) return;
  const d = Math.abs(mini.pos - mini.zone);
  let r = 0, msg = '앗, 놓쳤어요…';
  if (d <= PERF) { r = 2; msg = '완벽해요! 💕'; sfx('perfect'); }
  else if (d <= GOOD) { r = 1; msg = '좋아요!'; sfx('good'); }
  else sfx('miss');
  mini.score += r; mini.dots.push(r); mini.round++;
  $('#miniMsg').textContent = msg;
  renderMiniDots();
  if (mini.round >= 5) { mini.done = true; setTimeout(finishPlay, 700); }
  else { mini.lockUntil = performance.now() + 350; mini.speed += 0.17; newZone(); }
}
function finishPlay() {
  if (!mini) return;
  const c = mini.c, sc = mini.score;
  mini = null;
  $('#mini').classList.add('hidden');
  c.playAt = Date.now();
  const gain = c.trait === 'sweet' ? sc * 2 : sc;
  const up = S.addAff(c, sc);
  const coins = Math.round(sc * 6 * S.cafeLevel());
  if (coins) { S.earn(coins); afterEarn(); }
  S.questProgress('play');
  const p = catWorld(c);
  if (p) hearts(p.x, p.y - 28, 2 + Math.ceil(sc / 2));
  toast(`🧶 ${josa(c.name, '이/가')} 신나게 놀았어요! 애정 +${gain}${coins ? ` 💰+${fmt(coins)}` : ''}`, 3000);
  if (up) catLvToast(c);
  S.save();
}
export function catLvToast(c) { sfx('level'); toast(`💕 ${c.name} 애정 Lv ${c.lv}!`); }
export function updateMini(dt) {
  if (!mini || mini.done) return;
  mini.pos += mini.dir * mini.speed * dt;
  if (mini.pos > 1) { mini.pos = 1; mini.dir = -1; }
  if (mini.pos < 0) { mini.pos = 0; mini.dir = 1; }
  $('#miniNeedle').style.left = (mini.pos * 100) + '%';
}
$('#miniTap').addEventListener('pointerdown', e => { e.preventDefault(); miniTap(); });
$('#miniBar').addEventListener('pointerdown', e => { e.preventDefault(); miniTap(); });
$('#miniQuit').addEventListener('click', () => { mini = null; $('#mini').classList.add('hidden'); });
