// 타이틀·이름·오프닝(A03·A09)과 튜토리얼 창(G01·G02)
// 순서와 연출 방식만 기획서를 따르고, 이름·문장·그림은 이 게임에서 새로 만든 것입니다 (content.json).
import { T, S, api, tutWait } from './api.js';
import { drawCat, ell } from './art.js';
import { drawPerson } from './art2.js';
import { cover, blit, has } from './sprites.js';
import { $, esc, iso, cam, view, clamp } from './view.js';
import { W, cafe, fdef, actorWorld, catsOnMap } from './world.js';
import { HIT_H } from './art2.js';
import { unlock, snd } from './sound.js';
import { resetTips } from './tips.js';

const K = () => T.content;
const box = () => $('#intro');
function show(html) { const b = box(); b.innerHTML = html; b.classList.remove('hidden'); return b; }
function hide() { box().classList.add('hidden'); box().innerHTML = ''; }
const ERR = { nick_length: '이름을 써 주세요', nick_space: '띄어쓰기는 쓸 수 없어요', nick_jamo: '완성되지 않은 글자가 있어요', nick_special: '특수문자는 쓸 수 없어요', nick_banned: '쓸 수 없는 말이 들어 있어요', nick_taken: '이미 쓰는 이름이에요' };

// ---------- 타이틀 ----------
function title() {
  return new Promise(res => {
    const b = show(`<div class="title">
      <canvas id="titleCv" width="240" height="150"></canvas>
      <div class="logo-sub">길고양이와 여는 작은 가게</div>
      <div class="logo">골목 고양이 찻집</div>
      <button id="tStart" class="big">시작하기</button>
      <p class="note">저장은 이 브라우저에만 남아요. 브라우저 기록을 지우면 찻집 정보도 사라져요.</p>
      <p class="copy">© 골목 고양이 찻집</p></div>`);
    const cv = b.querySelector('#titleCv'), x = cv.getContext('2d');
    let t = 0, alive = true;
    // 버튼을 먼저 연결합니다. 그림 그리기에서 오류가 나도 시작은 막히지 않게 합니다.
    b.querySelector('#tStart').addEventListener('click', () => { alive = false; try { unlock(); snd.mainButton(); } catch (e) { console.error(e); } res(); });
    const draw = () => {
      x.clearRect(0, 0, 240, 150);
      if (cover(x, 'scene/title_art', 240, 150)) return;
      x.fillStyle = '#f2cc8f'; ell(x, 120, 130, 90, 14); x.fill();
      drawCat(x, { color: 'cheese', pattern: 'tabby', eye: 0 }, { x: 80, y: 128, pose: 'sit', t, scale: 1.3, blink: (t % 4) < 0.15 });
      drawCat(x, { color: 'blue', pattern: 'solid', eye: 2 }, { x: 160, y: 128, pose: 'loaf', t: t + 1, scale: 1.3, flip: true, sleep: true });
      x.font = '26px GameFont, sans-serif'; x.textAlign = 'center'; x.fillText('☕', 120, 112 + Math.sin(t * 2) * 2);
    };
    const loop = () => {
      if (!alive) return; t += 1 / 60;
      try { draw(); } catch (e) { if (!window.__titleErr) { window.__titleErr = String(e && e.stack || e); console.error(e); } }
      requestAnimationFrame(loop);
    };
    loop();
  });
}

// 약관 동의 화면(A04)은 뺌: 서버도 개인정보도 없는 브라우저 게임이라 필요 없음 (저장 안내는 타이틀에 있음)

// ---------- 이름 (A03): 혼자 하는 게임이라 중복 확인 없이 쓴 대로 시작 ----------
function nickname() {
  return new Promise(res => {
    const b = show(`<div class="panel"><h2>찻집 주인 이름</h2>
      <input id="nkIn" placeholder="이름" autocomplete="off">
      <p class="note">마음에 드는 이름을 써 주세요</p>
      <p class="msg" id="nkMsg"></p>
      <div class="row2"><button id="nkGo" class="big" disabled>시작하기</button></div></div>`);
    const inp = b.querySelector('#nkIn'), msg = b.querySelector('#nkMsg'), go = b.querySelector('#nkGo');
    inp.addEventListener('input', () => { go.disabled = !inp.value.trim(); msg.textContent = ''; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !go.disabled) go.click(); });
    go.addEventListener('click', async () => {
      if (!inp.value.trim()) return;
      const r = await api('account/create', { nick: inp.value });
      if (r.ok) { resetTips(); snd.mainButton(); res(); } else { msg.textContent = ERR[r.err] || '다시 해 주세요'; msg.className = 'msg bad'; }
    });
  });
}

// ---------- 오프닝 (A09): 배경 이동·흔들기·전단지·말풍선·대사 ----------
function opening() {
  return new Promise(res => {
    const O = K().opening;
    const b = show(`<div class="opening"><canvas id="opCv"></canvas><button id="opSkip" class="skip">SKIP ▶▶</button><div id="opLine" class="opline"></div><div class="optap">눌러서 계속</div></div>`);
    const cv = b.querySelector('#opCv'), x = cv.getContext('2d');
    const fit = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; x.setTransform(d, 0, 0, d, 0, 0); };
    fit();
    let i = 0, t = 0, lt = 0, alive = true;
    const line = () => O.lines[i];
    const setText = () => {
      const L = line(), el = b.querySelector('#opLine');
      el.className = 'opline' + (L.fx === 'bubble' ? ' bubble' : '');
      el.textContent = L.text; lt = 0;
      if (L.fx === 'shake') snd.notice();
    };
    const end = () => { if (!alive) return; alive = false; removeEventListener('resize', fit); hide(); res(); };
    const next = () => { i++; if (i >= O.lines.length) end(); else setText(); };
    setText();
    b.querySelector('#opSkip').addEventListener('click', e => { e.stopPropagation(); end(); });
    b.querySelector('.opening').addEventListener('click', () => { snd.click(); next(); });
    addEventListener('resize', fit);
    const loop = () => {
      if (!alive) return;
      t += 1 / 60; lt += 1 / 60;
      const L = line(), w = innerWidth, h = innerHeight;
      x.save();
      if (L.fx === 'shake' && lt < 0.5) x.translate(Math.sin(lt * 80) * 6 * (0.5 - lt), Math.cos(lt * 70) * 4 * (0.5 - lt));
      const pan = L.fx === 'pan' ? Math.min(1, lt / 2.5) : 1;
      drawScene(x, O.scenes[L.scene], w, h, t, pan, O);
      if (L.fx === 'notice') drawNotice(x, w, h, Math.min(1, lt * 3), O.notice_title);
      x.restore();
      requestAnimationFrame(loop);
    };
    loop();
  });
}
function drawScene(x, kind, w, h, t, pan, O) {
  const bg = { alley: 'scene/op_alley', notice: 'scene/op_notice', dream: 'scene/op_dream' }[kind];
  if (bg && cover(x, bg, w, h)) {
    if (kind === 'alley') {
      x.strokeStyle = 'rgba(220,230,255,0.45)'; x.lineWidth = 1.5;
      for (let k = 0; k < 70; k++) { const rx = (k * 97 + t * 400) % (w + 40) - 20, ry = (k * 53 + t * 900) % h; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 4, ry + 14); x.stroke(); }
    }
    return;
  }
  const off = (1 - pan) * 60;
  if (kind === 'alley') {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b6a86'); g.addColorStop(1, '#9aa3b5'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#6d6470'; x.fillRect(-off, h * 0.15, w * 0.34, h * 0.7); x.fillStyle = '#7d7380'; x.fillRect(w * 0.66 + off, h * 0.1, w * 0.4, h * 0.75);
    x.fillStyle = '#ffd98a'; x.fillRect(w * 0.08 - off, h * 0.3, 26, 34); x.fillRect(w * 0.78 + off, h * 0.25, 26, 34);
    x.fillStyle = '#4a4550'; x.fillRect(0, h * 0.78, w, h * 0.22);
    const bx = w / 2, by = h * 0.76; // 상자와 새끼 고양이들
    x.fillStyle = '#c99a5e'; x.fillRect(bx - 60, by - 40, 120, 50); x.strokeStyle = '#7d5236'; x.lineWidth = 2; x.strokeRect(bx - 60, by - 40, 120, 50);
    drawCat(x, { color: 'cheese', pattern: 'tabby', eye: 0 }, { x: bx - 25, y: by - 22, pose: 'sit', scale: 0.8, t, blink: (t % 3) < 0.15 });
    drawCat(x, { color: 'white', pattern: 'spots', eye: 2 }, { x: bx + 25, y: by - 22, pose: 'sit', scale: 0.75, t: t + 1, flip: true });
    x.fillStyle = '#c99a5e'; x.fillRect(bx - 60, by - 12, 120, 22); x.strokeRect(bx - 60, by - 12, 120, 22);
    x.strokeStyle = 'rgba(220,230,255,0.55)'; x.lineWidth = 1.5;
    for (let k = 0; k < 70; k++) { const rx = (k * 97 + t * 400) % (w + 40) - 20, ry = (k * 53 + t * 900) % h; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 4, ry + 14); x.stroke(); }
  } else if (kind === 'notice') {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8a9bb8'); g.addColorStop(1, '#c7cfdc'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const sx = w / 2 - 150 + off, sy = h * 0.2;
    x.fillStyle = '#8d6142'; x.fillRect(sx, sy, 300, h * 0.6); x.fillStyle = '#5e4130'; x.fillRect(sx - 10, sy - 30, 320, 36);
    x.fillStyle = '#b8b2a8'; for (let k = 0; k < 10; k++) x.fillRect(sx + 20, sy + 30 + k * 18, 260, 12); // 셔터
    x.fillStyle = '#fffaf2'; x.save(); x.translate(sx + 150, sy + h * 0.3); x.rotate(-0.06); x.fillRect(-40, -50, 80, 100); x.fillStyle = '#4a3a33'; for (let k = 0; k < 5; k++) x.fillRect(-28, -30 + k * 16, 56 - (k % 2) * 16, 4); x.restore();
    x.fillStyle = '#4a4550'; x.fillRect(0, h * 0.8, w, h * 0.2);
  } else { // dream: 생각 풍선 속 찻집
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f6ead6'); g.addColorStop(1, '#f2cc8f'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.42, r = Math.min(w, h) * 0.36 * (0.9 + 0.1 * pan);
    x.fillStyle = '#fffaf2'; ell(x, cx, cy, r * 1.2, r); x.fill(); x.strokeStyle = '#c9b49a'; x.lineWidth = 3; x.stroke();
    for (const [dx, dy, rr] of [[-r * 0.5, r * 1.1, 14], [-r * 0.7, r * 1.35, 9]]) { ell(x, cx + dx, cy + dy, rr, rr); x.fill(); x.stroke(); }
    x.fillStyle = '#c96f5a'; x.fillRect(cx - r * 0.7, cy - r * 0.35, r * 1.4, r * 0.75); x.fillStyle = '#5e4130'; x.fillRect(cx - r * 0.8, cy - r * 0.55, r * 1.6, r * 0.24);
    x.fillStyle = '#fbe9c9'; x.font = `bold ${Math.round(r * 0.13)}px GameFont, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(O.dream_sign, cx, cy - r * 0.43); x.textBaseline = 'alphabetic';
    x.fillStyle = '#ffd98a'; x.fillRect(cx - r * 0.55, cy - r * 0.15, r * 0.4, r * 0.3); x.fillRect(cx + r * 0.15, cy - r * 0.15, r * 0.4, r * 0.3);
    drawCat(x, { color: 'cheese', pattern: 'tabby', eye: 0 }, { x: cx - r * 0.3, y: cy + r * 0.38, pose: 'sit', scale: 1, t });
    drawCat(x, { color: 'black', pattern: 'tuxedo', eye: 1 }, { x: cx + r * 0.35, y: cy + r * 0.38, pose: 'loaf', scale: 1, t: t + 2, flip: true });
  }
}
function drawNotice(x, w, h, k, title) { // 전단지
  const s = 0.6 + 0.4 * k;
  if (has('scene/op_flyer')) {
    x.save(); x.translate(w / 2, h * 0.42); x.scale(s, s); x.rotate(-0.04);
    blit(x, 'scene/op_flyer', 0, 0, { dh: 300, ax: 0.5, ay: 0.5 });
    x.fillStyle = '#e07a5f'; x.font = 'bold 22px GameFont, sans-serif'; x.textAlign = 'center';
    x.fillText(title, 0, -70);
    x.restore();
    return;
  }
  x.save(); x.translate(w / 2, h * 0.42); x.scale(s, s); x.rotate(-0.05);
  x.fillStyle = '#fffaf2'; x.strokeStyle = '#c9b49a'; x.lineWidth = 3; x.fillRect(-120, -150, 240, 300); x.strokeRect(-120, -150, 240, 300);
  x.fillStyle = '#e07a5f'; x.font = 'bold 26px GameFont, sans-serif'; x.textAlign = 'center'; x.fillText(title, 0, -100);
  drawCat(x, { color: 'cheese', pattern: 'tabby', eye: 0 }, { x: 0, y: 20, pose: 'sit', scale: 1.6, t: 0 });
  x.fillStyle = '#4a3a33'; for (let i = 0; i < 3; i++) x.fillRect(-80, 60 + i * 18, 160 - i * 30, 5);
  x.restore();
}

// ---------- 튜토리얼 창 (G02): 일러스트 대사·컷신 대사·말풍선·화살표·터치 안내 ----------
const FACE = { base: 'smile', curious: 'open', joy: 'wink', sad: 'calm' };
const pcache = new Map();
function portrait(spk, face, size = 72) {
  const file = `people/${spk}_${face}`;
  const key = `${has(file) ? 'img:' : ''}${spk}_${face}_${size}`;
  if (pcache.has(key)) return pcache.get(key);
  if (has(file)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
    const g = cv.getContext('2d');
    cover(g, file, size * 2, size * 2);
    const u = cv.toDataURL(); pcache.set(key, u); return u;
  }
  const sp = K().speakers[spk], cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
  const x = cv.getContext('2d'); x.scale(2 * size / 72, 2 * size / 72); x.translate(36, 70); x.scale(1.6, 1.6);
  drawPerson(x, { ...sp.look, face: FACE[face] || 'smile' }, { x: 0, y: 0, t: 0 });
  if (face === 'sad') { x.fillStyle = '#6db2e3'; ell(x, 5, -29, 1.2, 2); x.fill(); }
  const u = cv.toDataURL(); pcache.set(key, u); return u;
}
let lastStep = -1;
function tutTick() {
  const tu = S.P?.tutorial, el = $('#tut');
  document.querySelectorAll('.tut-hi').forEach(e => e.classList.remove('tut-hi'));
  if (!tu || tu.done || W.mode !== 'my' || !S.P.account) { el.classList.add('hidden'); W.tutPoint = null; lastStep = -1; return; }
  const st = K().tutorial[tu.step]; if (!st) return;
  // 가리키는 대상
  W.tutPoint = targetPoint(st.target);
  if (st.target === 'nav_more') $('[data-nav="more"]')?.classList.add('tut-hi');
  if (st.target === 'nav_shop') $('[data-nav="shop"]')?.classList.add('tut-hi');
  if (tu.step !== lastStep) {
    lastStep = tu.step;
    const sp = K().speakers[st.speaker];
    const full = st.win === 'illust' || st.win === 'cutscene';
    el.className = `tut ${st.win}`;
    el.innerHTML = `<div class="tbox">${full ? `<img class="tportrait" src="${portrait(st.speaker, st.face, 120)}" alt="">` : `<img class="tface" src="${portrait(st.speaker, st.face)}" alt="">`}
      <div class="tbody"><div class="tname">${esc(sp.name)}${st.title ? ` · ${esc(st.title)}` : ''}</div><div class="ttext">${esc(st.text)}</div>
      ${st.win === 'touch' ? '<div class="thint">👆 표시된 곳을 눌러요</div>' : ''}</div>
      <div class="tbtns">${st.wait ? '' : '<button class="tnext">다음 ▶</button>'}<button class="tskip ghost">건너뛰기</button></div></div>`;
    el.querySelector('.tnext')?.addEventListener('click', async () => { snd.click(); await api('tutorial/next'); });
    el.querySelector('.tskip').addEventListener('click', async () => { await api('tutorial/skip'); });
    if (W.tutPoint) panTo(W.tutPoint); // 카메라 자동 이동 (S09)
  }
}
function targetPoint(target) {
  if (!target || target.startsWith('nav_')) return null;
  const c = cafe(); if (!c) return null;
  if (target === 'cat') { const cat = catsOnMap()[0]; const a = cat && W.actors.get(cat.uid); if (!a) return null; const p = actorWorld(a); return { x: p.x, y: p.y - 20 }; }
  if (target === 'staff') { if (!W.staff) return null; const p = iso(W.staff.x, W.staff.y); return { x: p.x, y: p.y - 50 }; }
  if (target === 'guest') { for (const [, g] of W.guests) { const s = g.list.find(q => q.sit) || g.list[0]; if (s) { const p = iso(s.x, s.y); return { x: p.x, y: p.y - 52 }; } } return targetPoint('table'); }
  const f = c.furniture.find(x => fdef(x).kind === target); if (!f) return null;
  const p = iso(f.x + 0.5, f.y + 0.5); return { x: p.x, y: p.y - (HIT_H[fdef(f).kind] || 30) - 16 };
}
let panAnim = null;
function panTo(p) {
  const tx = view.W / 2 - p.x * cam.z, ty = view.H * 0.55 - p.y * cam.z;
  const sx = cam.x, sy = cam.y; let k = 0;
  if (panAnim) cancelAnimationFrame(panAnim);
  const step = () => { k = Math.min(1, k + 0.06); const e = k * (2 - k); cam.x = sx + (tx - sx) * e; cam.y = sy + (ty - sy) * e; if (k < 1) panAnim = requestAnimationFrame(step); };
  step();
}
void clamp; void tutWait;

// ---------- 시작 흐름 ----------
export async function runIntro() {
  if (!S.P.account) {
    await title();            // 타이틀
    await nickname();         // 이름
    await opening();          // 로딩 장면의 오프닝
  } else await title();
  hide();
}
setInterval(tutTick, 150);
window.__intro = { opening: () => opening() };
