// 2차 화면 그리기
import { T, S } from './api.js';
import * as R from './rules.js';
import { drawCat, ell } from './art.js';
import { drawBase, drawPiece, drawPerson, drawWallItem } from './art2.js';
import { has, blit, wallKey } from './sprites.js';
import { view, cam, iso, clamp, TW, WALL_H } from './view.js';
import { W, cafe, size, fdef, furnBy, catsOnMap, bubbles, actorWorld, barrierTile, door, myFloor } from './world.js';
import { people, kittens, GUIDE } from './world2.js';

// 벽에 건 것 (지금 층, 내 카페·가이드에서만)
function wallItems(face) {
  if (W.mode !== 'my' && W.mode !== 'guide') return [];
  return (S.P.walls || []).filter(w => w.face === face && (w.floor || 1) === myFloor());
}

let ctx = null;
export function setCtx(c) { ctx = c; }

function dayInfo() {
  const d = new Date();
  const h = Number.isFinite(view.forceHour) ? view.forceHour : d.getHours() + d.getMinutes() / 60;
  let night = 0;
  if (h >= 19 || h < 5.5) night = 1; else if (h >= 17.5) night = (h - 17.5) / 1.5; else if (h < 7) night = (7 - h) / 1.5;
  return { night: clamp(night, 0, 1), dusk: h >= 16.5 && h < 19.5 };
}
function tilePath(i, j) {
  const a = iso(i, j), b = iso(i + 1, j), c = iso(i + 1, j + 1), d = iso(i, j + 1);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
}
// 짓는 중인 가구: 흐린 윤곽 위로 아래부터 차오르고, 나무 비계와 진행 원
function drawBuilding(f, d, p, st, now) {
  const b = f.build, k = clamp((now - b.startAt) / Math.max(1, b.endAt - b.startAt), 0, 1);
  const t = now / 1000, H = 96;
  ctx.save(); ctx.globalAlpha = 0.18; drawBase(ctx, d, p.x, p.y, t, st, f.id); ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.rect(p.x - 80, p.y + 18 - H * k, 160, H * k + 40); ctx.clip();
  drawBase(ctx, d, p.x, p.y, t, st, f.id);
  ctx.restore();
  // 비계: 칸 네 귀퉁이 근처 기둥 + 가로대
  const c = [iso(f.x + 0.12, f.y + 0.12), iso(f.x + 0.88, f.y + 0.12), iso(f.x + 0.88, f.y + 0.88), iso(f.x + 0.12, f.y + 0.88)];
  const ph = 46;
  ctx.save(); ctx.strokeStyle = '#a0703f'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const q of [c[1], c[2], c[3]]) { ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y - ph); ctx.stroke(); }
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#c08a52';
  for (const hh of [ph * 0.45, ph * 0.9]) {
    ctx.beginPath(); ctx.moveTo(c[1].x, c[1].y - hh); ctx.lineTo(c[2].x, c[2].y - hh); ctx.lineTo(c[3].x, c[3].y - hh); ctx.stroke();
  }
  // 망치질 반짝
  const sx = p.x + Math.sin(t * 2.3) * 14, sy = p.y + 14 - H * k;
  if ((t * 3) % 1 < 0.5) { ctx.fillStyle = '#ffe9a8'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t; ctx.fillRect(sx + Math.cos(a) * 5 - 1, sy + Math.sin(a) * 5 - 1, 2, 2); } }
  // 진행 원 + 남은 초
  const rx = p.x, ry = p.y - 66, left = Math.max(0, Math.ceil((b.endAt - now) / 1000));
  ctx.fillStyle = 'rgba(255,250,242,0.95)'; ctx.beginPath(); ctx.arc(rx, ry, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8dcc8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, ry, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#81b29a'; ctx.beginPath(); ctx.arc(rx, ry, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
  ctx.fillStyle = '#4a3a33'; ctx.font = 'bold 9px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(left >= 60 ? Math.ceil(left / 60) + '분' : left + '', rx, ry + 0.5);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}
function wallBase(L, base) {
  ctx.fillStyle = base; ctx.fillRect(0, -WALL_H, L, WALL_H);
  ctx.fillStyle = 'rgba(214,160,110,0.16)';
  for (let x = 8; x < L; x += 18) ctx.fillRect(x, -WALL_H + 6, 7, WALL_H - 39);
  ctx.fillStyle = '#b8875e'; ctx.fillRect(0, -31, L, 31);
  ctx.fillStyle = '#9c6d48'; ctx.fillRect(0, -34, L, 4);
  ctx.fillStyle = '#8d6142'; ctx.fillRect(0, -WALL_H, L, 6);
}
function drawWindow(x, y, w, h, day) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (day.night > 0.6) { g.addColorStop(0, '#26304f'); g.addColorStop(1, '#46507a'); }
  else if (day.dusk) { g.addColorStop(0, '#f3a97c'); g.addColorStop(1, '#f9dcb2'); }
  else { g.addColorStop(0, '#9fd3ef'); g.addColorStop(1, '#e4f4fa'); }
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a5f40'; ctx.lineWidth = 3.5; ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
}
// 벽 한 칸의 화면 위치. along 은 벽을 따라 간 거리, up 은 바닥에서 올린 높이
function wallPoint(face, along, up, h) {
  if (face === 'R') return { x: along, y: along * 0.5 - up };
  const o = iso(0, h);
  return { x: o.x + along, y: o.y - along * 0.5 - up };
}
// 손그림과 어울리는 벽: 크림색 회벽 + 나무 윗단·걸레받이 (벽 조각 그림은 이어 붙이면 기둥이 반복돼서 쓰지 않음)
function plasterWall(L, shade) {
  const g = ctx.createLinearGradient(0, -WALL_H, 0, 0);
  g.addColorStop(0, shade ? '#eadbc0' : '#f4e8d2'); g.addColorStop(1, shade ? '#e2d0b2' : '#efe0c4');
  ctx.fillStyle = g; ctx.fillRect(0, -WALL_H, L, WALL_H);
  ctx.fillStyle = 'rgba(160,120,80,0.06)';
  for (let x = 11; x < L; x += 23) { ctx.fillRect(x, -WALL_H + 14 + (x * 7) % 31, 2, 2); ctx.fillRect(x + 9, -WALL_H + 50 + (x * 13) % 37, 3, 2); }
  ctx.fillStyle = '#9c6d48'; ctx.fillRect(0, -12, L, 12);
  ctx.fillStyle = '#7d5236'; ctx.fillRect(0, -12, L, 2);
  ctx.fillStyle = '#8d6142'; ctx.fillRect(0, -WALL_H, L, 9);
  ctx.fillStyle = '#a97a52'; ctx.fillRect(0, -WALL_H + 9, L, 2);
}
// 벽면 좌표(가로 = 벽 따라, 세로 = 위가 음수)에서 창문 하나. cx·cy는 유리 가운데
function wallWindow(cx, cy, night, t) {
  const gw = 64, gh = 50, x = cx - gw / 2, y = cy - gh / 2, fr = 6;
  ctx.fillStyle = 'rgba(90,60,40,0.18)'; ctx.fillRect(x - fr + 3, y - fr + 3, gw + fr * 2, gh + fr * 2); // 그림자
  ctx.fillStyle = '#8d6142'; ctx.beginPath(); ctx.roundRect(x - fr, y - fr, gw + fr * 2, gh + fr * 2, 4); ctx.fill(); // 틀
  const g = ctx.createLinearGradient(0, y, 0, y + gh);
  if (night) { g.addColorStop(0, '#1d2747'); g.addColorStop(1, '#3d4c78'); } else { g.addColorStop(0, '#9fd3ee'); g.addColorStop(1, '#e3f4fb'); }
  ctx.fillStyle = g; ctx.fillRect(x, y, gw, gh);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, gw, gh); ctx.clip();
  if (night) {
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(x + gw * 0.72, y + 13, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#1d2747'; ctx.beginPath(); ctx.arc(x + gw * 0.72 + 3, y + 11, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; for (const [sx, sy] of [[0.15, 0.2], [0.32, 0.5], [0.55, 0.25], [0.85, 0.6], [0.25, 0.8]]) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + sx * 20); ctx.fillRect(x + gw * sx, y + gh * sy, 1.5, 1.5); }
    ctx.globalAlpha = 1;
  } else {
    const dx = (t * 3) % (gw + 40) - 20;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [ox, oy, r] of [[0, 14, 6], [7, 11, 8], [15, 14, 6]]) { ctx.beginPath(); ctx.arc(x + dx + ox, y + oy, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x + 8, y + gh); ctx.lineTo(x + 22, y); ctx.lineTo(x + 30, y); ctx.lineTo(x + 16, y + gh); ctx.fill(); // 빛 반사
  }
  ctx.restore();
  ctx.fillStyle = '#9c6d48'; ctx.fillRect(cx - 1.5, y, 3, gh); ctx.fillRect(x, cy - 1.5, gw, 3); // 창살
  ctx.fillStyle = '#a97a52'; ctx.fillRect(x - fr - 4, y + gh + fr - 2, gw + fr * 2 + 8, 6); // 창턱
  ctx.fillStyle = '#7d5236'; ctx.fillRect(x - fr - 4, y + gh + fr + 4, gw + fr * 2 + 8, 2);
  ctx.fillStyle = '#7d5236'; ctx.fillRect(x - fr - 6, y - fr - 5, gw + fr * 2 + 12, 3); // 커튼 봉
  for (const side of [-1, 1]) { // 커튼: 위는 넓고 묶은 끈 아래로 퍼짐
    const ex = side < 0 ? x - fr - 3 : x + gw + fr + 3, inX = ex - side * 18, tieY = y + gh * 0.55;
    ctx.fillStyle = '#fbf1de'; ctx.strokeStyle = '#d9c3a0'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ex, y - fr - 3); ctx.lineTo(inX, y - fr - 3);
    ctx.quadraticCurveTo(ex - side * 6, tieY - 8, ex - side * 4, tieY);
    ctx.quadraticCurveTo(ex - side * 9, tieY + 14, ex - side * 8, y + gh + fr);
    ctx.lineTo(ex, y + gh + fr); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,170,130,0.6)'; ctx.beginPath(); ctx.moveTo(ex - side * 4, y - fr); ctx.lineTo(ex - side * 3, tieY - 2); ctx.stroke();
    ctx.fillStyle = '#c98f5a'; ctx.fillRect(Math.min(ex, ex - side * 6), tieY - 1.5, 6, 3); // 묶는 끈
  }
}
function drawRoomArt(w, h, day, sign) {
  const Lr = w * TW / 2, Ll0 = h * TW / 2;
  ctx.save(); ctx.transform(1, 0.5, 0, 1, 0, 0); plasterWall(Lr, false); ctx.restore();
  const o0 = iso(0, h);
  ctx.save(); ctx.transform(1, -0.5, 0, 1, o0.x, o0.y); plasterWall(Ll0, true); ctx.restore();
  // 바닥 앞쪽 두께
  const a = iso(0, h), b = iso(w, h), c = iso(w, 0);
  ctx.fillStyle = '#8a5d3b'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + 10); ctx.lineTo(a.x, a.y + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#734a2e'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(c.x, c.y + 10); ctx.lineTo(b.x, b.y + 10); ctx.closePath(); ctx.fill();
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    const p = iso(i + 0.5, j + 0.5);
    const tile = (i + j) % 2 && has('room/floor_wood_alt') ? 'room/floor_wood_alt' : 'room/floor_wood';
    if (!blit(ctx, tile, p.x, p.y, { dw: 66, dh: 33, ax: 0.5, ay: 0.5, full: true })) { tilePath(i, j); ctx.fillStyle = (i + j) % 2 ? '#c99a6a' : '#c29262'; ctx.fill(); }
  }
  const doorAt = wallPoint('L', 33, 0, h);
  const open = W.doorOpen && !(W.mode === 'guide' && GUIDE.closed);
  blit(ctx, open ? 'room/door_open' : 'room/door_closed', doorAt.x, doorAt.y, { dh: 78 });
  if (W.mode === 'guide' && GUIDE.closed) {
    ctx.font = '14px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔒', doorAt.x, doorAt.y - 36);
  }
  // 창문: 그림(window_day/night)은 벽 조각까지 들어 있고 기울기가 반대라, 오른쪽 벽면에 맞춰 코드로 그림
  ctx.save(); ctx.transform(1, 0.5, 0, 1, 0, 0); wallWindow(w * TW / 4, -60, day.night > 0.6, view.T); ctx.restore();
  for (const face of ['R', 'L']) for (const item of wallItems(face)) {
    const key = wallKey(T.content.walls.items[item.id].art);
    const at = wallPoint(face, (item.pos + 0.5) * TW / 2, 78, h);
    if (key) blit(ctx, key, at.x, at.y, { dh: 40, ax: 0.5, ay: 0.5 });
    else drawWallItem(ctx, T.content.walls.items[item.id].art, at.x, view.T);
  }
  const Ll = h * TW / 2, bx = Ll - 112;
  if (bx > 58 && sign) { // 간판은 코드로 (간판 그림은 세로로 긴 족자라 글자 간판에 맞지 않음)
    const o = iso(0, h);
    ctx.save(); ctx.transform(1, -0.5, 0, 1, o.x, o.y);
    ctx.fillStyle = '#4a3226'; ctx.beginPath(); ctx.roundRect(bx - 2, -99, 104, 30, 5); ctx.fill();
    ctx.fillStyle = '#6b4a35'; ctx.beginPath(); ctx.roundRect(bx, -97, 100, 26, 4); ctx.fill();
    ctx.fillStyle = '#fbe9c9'; ctx.font = 'bold 11px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sign, bx + 50, -84); ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }
  const d = door(), m = iso(d.x + 0.5, d.y + 0.5);
  ctx.fillStyle = 'rgba(201,111,90,0.85)';
  ctx.beginPath(); ctx.moveTo(m.x, m.y - 8); ctx.lineTo(m.x + 16, m.y); ctx.lineTo(m.x, m.y + 8); ctx.lineTo(m.x - 16, m.y); ctx.closePath(); ctx.fill();
}
// 낮·밤·확장 중 외벽 (S07): 그림만 바뀌고 수입은 바뀌지 않습니다
function drawRoom(w, h, day, sign, wallTint) {
  if (has('room/floor_wood')) { drawRoomArt(w, h, day, sign); return; }
  const Lr = w * TW / 2, Ll = h * TW / 2;
  ctx.save(); ctx.transform(1, 0.5, 0, 1, 0, 0);
  wallBase(Lr, wallTint[0]);
  const wr = wallItems('R');
  if (!wr.some(x => Math.abs((x.pos + 0.5) * TW / 2 - Lr / 2) < 40)) drawWindow(Lr / 2 - 30, -100, 60, 48, day);
  for (const x of wr) drawWallItem(ctx, T.content.walls.items[x.id].art, (x.pos + 0.5) * TW / 2, view.T);
  ctx.restore();
  const o = iso(0, h);
  ctx.save(); ctx.transform(1, -0.5, 0, 1, o.x, o.y);
  wallBase(Ll, wallTint[1]);
  ctx.fillStyle = '#7d5236'; ctx.fillRect(13, -70, 40, 70);
  if (W.doorOpen && !(W.mode === 'guide' && GUIDE.closed)) { // 문 열림
    ctx.fillStyle = '#3a2a22'; ctx.fillRect(16, -67, 34, 67);
    ctx.fillStyle = '#9a6444'; ctx.beginPath(); ctx.moveTo(16, -67); ctx.lineTo(26, -60); ctx.lineTo(26, 6); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#9a6444'; ctx.fillRect(16, -67, 34, 67);
    ctx.fillStyle = day.night > 0.5 ? '#ffd98a' : '#fff0c9';
    ctx.beginPath(); ctx.arc(33, -55, 8, Math.PI, 0); ctx.lineTo(41, -52); ctx.lineTo(25, -52); ctx.closePath(); ctx.fill();
    if (W.mode === 'guide' && GUIDE.closed) { ctx.font = '14px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔒', 33, -30); }
  }
  for (const x of wallItems('L')) drawWallItem(ctx, T.content.walls.items[x.id].art, (x.pos + 0.5) * TW / 2, view.T);
  const bx = Ll - 112, bw = 100;
  if (bx > 58 && sign) {
    ctx.fillStyle = '#5e4130'; ctx.fillRect(bx, -97, bw, 26);
    ctx.fillStyle = '#fbe9c9'; ctx.font = 'bold 11px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sign, bx + bw / 2, -84); ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
  const a = iso(0, h), b = iso(w, h), c = iso(w, 0);
  ctx.fillStyle = '#a47450'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + 9); ctx.lineTo(a.x, a.y + 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f6343'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(c.x, c.y + 9); ctx.lineTo(b.x, b.y + 9); ctx.closePath(); ctx.fill();
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    tilePath(i, j); ctx.fillStyle = (i + j) % 2 ? '#dcb487' : '#d4aa7b'; ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,50,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  }
  const d = door(), m = iso(d.x + 0.5, d.y + 0.5);
  ctx.fillStyle = '#c96f5a';
  ctx.beginPath(); ctx.moveTo(m.x, m.y - 9); ctx.lineTo(m.x + 18, m.y); ctx.lineTo(m.x, m.y + 9); ctx.lineTo(m.x - 18, m.y); ctx.closePath(); ctx.fill();
}
// 확장 공사 중: 넓어질 자리를 점선으로
function drawExpandGhost() {
  const e = S.P.expanding; if (!e) return;
  const st = T.cafe.expand[e.step], { w, h } = size();
  ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(160,110,60,0.6)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < st.width; i++) for (let j = 0; j < st.height; j++) if (i >= w || j >= h) { tilePath(i, j); ctx.stroke(); }
  ctx.restore();
}

function furnState(f, now) {
  const d = fdef(f), st = { upgrading: !!f.upg };
  if (d.kind === 'table' || d.kind === 'bed') st.dirty = !!f.dirty;
  if (d.kind === 'cart' && f.cart) { st.stock = f.cart.phase === 'filled' ? f.cart.stock : 0; st.unit = d.unit; st.expired = R.cartExpired(d, f.cart, now); st.refilling = f.cart.phase === 'refilling'; }
  if ((d.kind === 'oven' || d.kind === 'dryer') && f.slots) { st.cooking = f.slots.some(s => s && now < s.endAt); st.helped = f.slots.some(s => s && s.helpedBy); }
  if (d.kind === 'grass') { st.growing = !!f.grass; st.progress = f.grass ? Math.min(1, (now - f.grass.startAt) / (f.grass.endAt - f.grass.startAt)) : 0; st.helped = !!f.grass?.helpedBy; }
  if (d.kind === 'wheel') st.spin = [...W.actors.values()].some(a => a.act === 'toy' && a.toyFurn === f.uid);
  if (d.kind === 'landmark') { st.empty = f.lm && f.lm.left <= 0; st.ready = !!(f.lm && f.lm.left > 0); }
  if (d.kind === 'bowl' && f.bowl) { st.food = f.bowl.phase === 'eating'; st.dirty = f.bowl.phase === 'dirty'; }
  if (d.kind === 'quizbox') st.quiz = W.mode === 'my' && S.P.furniture.some(x => x.bowl && (x.bowl.phase === 'quiz' || x.bowl.phase === 'quiz_wait'));
  if (d.kind === 'truck_sign') st.stay = W.mode === 'my' ? S.P.truck?.phase === 'stay' : W.mode === 'friend';
  return st;
}

// 고양이·사람 머리 옆 작은 상태 표시: 흰 동그라미 위에 올려 바닥과 섞이지 않게
function statusIcon(icon, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,253,247,0.95)'; ctx.strokeStyle = 'rgba(120,90,60,0.55)'; ctx.lineWidth = 1.2;
  ell(ctx, x, y, 10, 10); ctx.fill(); ctx.stroke();
  ctx.font = '13px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(icon, x, y + 1);
  ctx.restore();
}
function drawBubble(b) {
  ctx.save();
  if (b.label) {
    ctx.font = 'bold 10px GameFont, sans-serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(b.label).width + 12;
    ctx.fillStyle = 'rgba(255,250,240,0.95)'; ctx.strokeStyle = '#ef6f86'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(b.x - tw / 2, b.y - 9, tw, 16, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b65a43'; ctx.fillText(b.label, b.x, b.y + 3);
    ctx.restore(); return;
  }
  // 말풍선: 바닥·가구와 구분되게 크기를 키우고 그림자와 진한 테두리 (13→16)
  const y = b.y - 3 + Math.sin(view.T * 3 + (b.furn || 0)) * 2, R_ = 16;
  ctx.globalAlpha = b.faint ? 0.8 : 1;
  ctx.fillStyle = 'rgba(60,35,20,0.18)'; ell(ctx, b.x + 1, y + 2.5, R_, R_); ctx.fill();
  ctx.fillStyle = '#fffdf7'; ctx.strokeStyle = b.hot ? '#d89a1e' : '#a88a6a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(b.x - 5, y + R_ - 3); ctx.lineTo(b.x, y + R_ + 6); ctx.lineTo(b.x + 5, y + R_ - 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ell(ctx, b.x, y, R_, R_); ctx.fill(); ctx.stroke();
  if (b.ring != null) {
    ctx.strokeStyle = '#5e9e80'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(b.x, y, R_, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * b.ring); ctx.stroke();
  }
  ctx.font = '18px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(b.icon, b.x, y + 1); ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

function drawPetshop(T_) {
  const list = S.P.petshop?.list || [];
  const spots = [[1, 1], [3, 1], [5, 1]];
  const ents = [];
  spots.forEach(([x, y], i) => {
    const p = iso(x + 0.5, y + 0.5);
    ents.push({ d: x + y + 1, fn: () => {
      ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(70,45,30,0.5)';
      drawPiece(ctx, { kind: 'counter' }, p.x, p.y + 6, T_);
      ctx.restore();
      const c = list[i];
      if (c) {
        drawCat(ctx, c, { x: p.x, y: p.y - 18, pose: 'sit', t: T_ + i, blink: ((T_ + i) % 4) < 0.15 });
        ctx.font = 'bold 10px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#c9962a';
        ctx.fillText('★'.repeat(c.grade), p.x, p.y + 14);
      } else { ctx.font = 'bold 11px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#8a7568'; ctx.fillText('판매 완료', p.x, p.y - 26); }
    } });
  });
  ents.sort((a, b) => a.d - b.d).forEach(e => e.fn());
}

export function render() {
  const { W: VW, H: VH, DPR, T: TT } = view, now = Date.now();
  const day = dayInfo(), c = cafe(), { w, h } = size();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, W.mode === 'my' ? '#f6ead6' : W.mode === 'friend' ? '#e8efe4' : W.mode === 'petshop' ? '#f3e4ee' : '#ece6f3');
  g.addColorStop(1, '#e9d3b4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  const world = () => ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * cam.x, DPR * cam.y);
  world();
  const sign = W.mode === 'my' ? '골목 고양이 찻집' : (c?.nick || '');
  const tint = W.mode === 'petshop' ? ['#f6e1ea', '#efd3df'] : S.P.expanding && W.mode === 'my' ? ['#efe0c6', '#e4ccaa'] : ['#f4e4c8', '#ead3b0'];
  drawRoom(w, h, day, sign, tint);
  if (W.mode === 'petshop') { drawPetshop(TT); return; }
  if (W.mode === 'my') drawExpandGhost();

  // 편집: 놓을 수 있는 칸, 반투명 미리보기, 막힌 이유
  const E = W.edit;
  if (E && (E.step === 'move' || E.step === 'place')) {
    const id = E.id;
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
      const why = R.placeCheck(T, S.P, { id, x: i, y: j, dir: E.dir, ignoreUid: E.step === 'move' ? E.uid : null });
      if (!why) { tilePath(i, j); ctx.fillStyle = `rgba(110,180,140,${0.28 + Math.sin(TT * 4) * 0.07})`; ctx.fill(); }
    }
    const hv = E.pick || view.hover; // 탭으로 고른 자리("여기에 놓을까요?")가 있으면 그 자리에 미리보기
    if (hv) {
      const why = R.placeCheck(T, S.P, { id, x: hv.x, y: hv.y, dir: E.dir, ignoreUid: E.step === 'move' ? E.uid : null });
      for (const t of R.footprint(fdef({ id }), hv.x, hv.y, E.dir)) { tilePath(t.x, t.y); ctx.fillStyle = why ? 'rgba(224,122,95,0.45)' : 'rgba(110,180,140,0.5)'; ctx.fill(); }
      ctx.globalAlpha = E.pick ? 0.8 : 0.55;
      const p = iso(hv.x + 0.5, hv.y + 0.5);
      drawBase(ctx, fdef({ id }), p.x, p.y, TT, { flip: !!E.dir }, id);
      for (const t of R.chairTiles(fdef({ id }), hv.x, hv.y, E.dir)) { const q = iso(t.x + 0.5, t.y + 0.5); drawPiece(ctx, { kind: 'chair' }, q.x, q.y, TT, { flip: t.side === 'R' }); }
      ctx.globalAlpha = 1;
      if (why) {
        ctx.font = 'bold 11px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fffaf2';
        ctx.strokeText(R.REASONS[why], p.x, p.y + 26); ctx.fillStyle = '#b65a43'; ctx.fillText(R.REASONS[why], p.x, p.y + 26);
      }
    }
  }
  const sel = E && E.uid && E.step !== 'place' ? furnBy(E.uid) : null;
  if (sel) for (const t of R.footprint(fdef(sel), sel.x, sel.y, sel.dir)) { tilePath(t.x, t.y); ctx.fillStyle = 'rgba(242,204,143,0.6)'; ctx.fill(); ctx.strokeStyle = '#e07a5f'; ctx.lineWidth = 2; ctx.stroke(); }

  const ents = [];
  for (const f of c.furniture) {
    if (sel && E.step === 'move' && f.uid === sel.uid) ctx.globalAlpha = 1;
    const d = fdef(f), st = furnState(f, now);
    st.flip = !!f.dir;
    if (f.id === 'lamp') st.lit = day.night > 0.45;
    if (d.kind === 'giftbox') st.grade = f.grade || d.grade || 1;
    const wig = W.wiggle.get(f.uid) || 0;
    ents.push({ d: f.x + f.y + 1, fn: () => {
      const p = iso(f.x + 0.5, f.y + 0.5);
      if (sel && E.step === 'move' && f.uid === sel.uid) ctx.globalAlpha = 0.4;
      if (f.build) { drawBuilding(f, d, p, st, now); ctx.globalAlpha = 1; return; }
      drawBase(ctx, d, p.x + Math.sin(wig * 40) * wig * 4, p.y, TT + f.uid, st, f.id);
      if (d.kind === 'tower' && d.slots > 2) { /* 서브타워: 본체가 층을 만듦 */ }
      ctx.globalAlpha = 1;
    } });
    for (const t of R.chairTiles(d, f.x, f.y, f.dir)) ents.push({ d: t.x + t.y + 0.9, fn: () => { const q = iso(t.x + 0.5, t.y + 0.5); drawPiece(ctx, { kind: 'chair' }, q.x, q.y, TT, { flip: t.side === 'R' }); } });
  }
  if (W.mode === 'my' && S.P.expanding) { const b = barrierTile(); ents.push({ d: b.x + b.y + 1, fn: () => { const p = iso(b.x + 0.5, b.y + 0.5); drawPiece(ctx, { kind: 'barrier' }, p.x, p.y, TT); } }); }

  // 고양이
  const H = T.host;
  for (const cat of catsOnMap()) {
    const a = W.actors.get(cat.uid);
    if (!a || a.act === 'box') continue;
    ents.push({ d: a.seat ? a.x + a.y + 0.6 : a.x + a.y + 0.05, fn: () => {
      const p = actorWorld(a);
      let pose = a.path.length ? 'walk' : a.seat ? 'loaf' : 'sit';
      if (a.act === 'toy') pose = a.toyKind === 'mobile' ? 'paw' : a.toyKind === 'wheel' ? 'run' : 'walk';
      const bob = a.act === 'toy' && a.toyKind === 'mobile' ? -Math.abs(Math.sin(TT * 5)) * 3 : 0;
      const sick = W.mode === 'my' && cat.state === 'sick';
      drawCat(ctx, cat, { x: p.x, y: p.y + bob, pose: sick ? 'loaf' : pose, t: TT + a.phase, flip: a.flip, blink: a.blink > 0 || sick, sleep: a.sleep || sick, seated: !!a.seat });
      if (cat.costume != null && !has('cat/costume_fox')) { // 손그림이 없을 때만 코드로 망토
        const cs = T.content.costume.list.find(x => x.index === cat.costume);
        ctx.fillStyle = cs?.color || '#de8a35'; ctx.strokeStyle = 'rgba(72,46,36,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x - 7, p.y + bob - 20); ctx.lineTo(p.x + 7, p.y + bob - 20); ctx.lineTo(p.x + (a.flip ? -9 : 9), p.y + bob - 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      if (a.sleep || sick) {
        const k = (TT * 0.5 + a.phase) % 1;
        ctx.globalAlpha = 1 - k; ctx.fillStyle = '#7d8bb0'; ctx.font = 'bold 10px GameFont, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('z', p.x + 9 + k * 5, p.y - 24 - k * 12); ctx.globalAlpha = 1;
      }
      if (W.mode === 'my') {
        let icon = sick ? '🤒' : '';
        if (!icon && cat.state === 'free') { const lack = R.conditionLack(cat, H); if (lack.length) icon = R.LACK_ICON[lack[0]]; } // 부족 말풍선
        if (!icon && cat.state === 'free' && cat.schedules.runaway) icon = '💨';
        if (icon) statusIcon(icon, p.x + 13, p.y - 40);
      }
    } });
  }
  // 캣박스 안 고양이: 귀만
  for (const cat of catsOnMap()) {
    const a = W.actors.get(cat.uid);
    if (!a || a.act !== 'box') continue;
    ents.push({ d: a.x + a.y + 0.7, fn: () => {
      const p = iso(a.x, a.y);
      ctx.fillStyle = '#4a3a33';
      for (const dx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(p.x + dx - 3, p.y - 15); ctx.lineTo(p.x + dx, p.y - 21); ctx.lineTo(p.x + dx + 3, p.y - 15); ctx.fill(); }
    } });
  }
  // 손님, 직원, 아르바이트
  if (W.mode === 'my') {
    for (const [, grp] of W.guests) for (const g of grp.list) {
      if (g.delay > 0) continue;
      ents.push({ d: g.x + g.y + (g.sit ? 0.95 : 0.06), fn: () => { const p = iso(g.x, g.y); drawPerson(ctx, g.look, { x: p.x, y: p.y, sit: g.sit, t: TT, flip: g.flip, walk: g.path.length > 0 }); } });
    }
    const people = T.people;
    if (W.staff) { const s = W.staff; ents.push({ d: s.x + s.y + 0.06, fn: () => { const p = iso(s.x, s.y); drawPerson(ctx, people.staff, { x: p.x, y: p.y, t: TT, flip: s.flip, walk: s.path.length > 0 || s.cleaning || s.hammer }); if (s.cleaning) { ctx.font = '12px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🧽', p.x + 12, p.y - 30 + Math.sin(TT * 10) * 2); } if (s.hammer && !s.path.length) { ctx.save(); ctx.translate(p.x + 12, p.y - 30); ctx.rotate(Math.sin(TT * 12) * 0.6 - 0.2); ctx.font = '12px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔨', 0, 0); ctx.restore(); } } }); }
    if (W.part) { const s = W.part; ents.push({ d: s.x + s.y + 0.06, fn: () => { const p = iso(s.x, s.y); drawPerson(ctx, people.part, { x: p.x, y: p.y, t: TT, flip: s.flip, walk: s.path.length > 0 }); } }); }
    // 새끼 (쿠션 위)
    for (const { f, k } of kittens()) ents.push({ d: f.x + f.y + 1.1, fn: () => {
      const p = iso(f.x + 0.5, f.y + 0.5);
      drawCat(ctx, k, { x: p.x, y: p.y - 6, pose: 'sit', kitten: true, scale: 0.55 + 0.12 * k.step, t: TT, sleep: k.phase === 'idle' && Math.sin(TT * 0.3) > 0.6 });
    } });
  }
  // 하람·판매원·트럭 직원, 가이드 손님
  for (const n of people()) ents.push({ d: n.p.x + n.p.y + 0.06, fn: () => {
    const p = iso(n.p.x, n.p.y);
    drawPerson(ctx, n.look, { x: p.x, y: p.y, t: TT, flip: n.p.flip, walk: n.walk });
    if (n.icon) { ctx.font = '12px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.icon, p.x + 13, p.y - 30); }
  } });
  // 가이드 모드: 바깥 벽의 안내 대상(벽 오브젝트)
  if (W.mode === 'guide') { const d = door(); ents.push({ d: -1, fn: () => { const p = iso(d.x - 0.6, d.y + 0.9); drawPiece(ctx, { kind: 'truck_sign' }, p.x, p.y, TT, { stay: !GUIDE.closed }); } }); }
  ents.sort((a, b) => a.d - b.d);
  for (const e of ents) e.fn();

  if (day.night > 0) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = `rgba(25,28,68,${0.2 * day.night})`; ctx.fillRect(0, 0, VW, VH); // 밤: 분위기만 내고 너무 어둡지 않게 (0.32→0.2)
    world();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of c.furniture) if (f.id === 'lamp') {
      const p = iso(f.x + 0.5, f.y + 0.5), r = 85;
      const gg = ctx.createRadialGradient(p.x, p.y - 46, 0, p.x, p.y - 46, r);
      gg.addColorStop(0, `rgba(255,190,110,${0.4 * day.night})`); gg.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = gg; ctx.fillRect(p.x - r, p.y - 46 - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const b of bubbles()) drawBubble(b);
  // 튜토리얼 화살표
  if (W.tutPoint) {
    const y = W.tutPoint.y - 34 - Math.abs(Math.sin(TT * 4)) * 8;
    ctx.fillStyle = '#e07a5f'; ctx.strokeStyle = '#fffaf2'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(W.tutPoint.x, y + 14); ctx.lineTo(W.tutPoint.x - 11, y); ctx.lineTo(W.tutPoint.x - 4, y); ctx.lineTo(W.tutPoint.x - 4, y - 12); ctx.lineTo(W.tutPoint.x + 4, y - 12); ctx.lineTo(W.tutPoint.x + 4, y); ctx.lineTo(W.tutPoint.x + 11, y); ctx.closePath();
    ctx.stroke(); ctx.fill();
  }
  for (let i = W.fx.length - 1; i >= 0; i--) {
    const f = W.fx[i]; f.life -= 1 / 60; f.y -= 0.4;
    if (f.life <= 0) { W.fx.splice(i, 1); continue; }
    ctx.globalAlpha = Math.min(1, f.life * 1.5);
    ctx.font = 'bold 13px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#fffaf2';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = '#b8860b'; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}
