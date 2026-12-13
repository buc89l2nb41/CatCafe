// 찻집 그리기
import { TW, WALL_H, FURN } from './data.js';
import * as S from './state.js';
import { G } from './state.js';
import { drawCat, drawFurniture, ell } from './art.js';
import { view, cam, RT, iso, clamp, doorTile, tileFree, furnByUid, hasBubble, catWorld, strayWorld, bubbleWorld, drawFx } from './core.js';

let ctx = null;
export function setCtx(c) { ctx = c; }

export function dayInfo() {
  const d = new Date();
  const h = Number.isFinite(view.forceHour) ? view.forceHour : d.getHours() + d.getMinutes() / 60;
  let night = 0;
  if (h >= 19 || h < 5.5) night = 1;
  else if (h >= 17.5) night = (h - 17.5) / 1.5;
  else if (h < 7) night = (7 - h) / 1.5;
  return { night: clamp(night, 0, 1), dusk: h >= 16.5 && h < 19.5 };
}
function tilePath(i, j) {
  const a = iso(i, j), b = iso(i + 1, j), c = iso(i + 1, j + 1), d = iso(i, j + 1);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
}
function wallBase(L, base) {
  ctx.fillStyle = base; ctx.fillRect(0, -WALL_H, L, WALL_H);
  ctx.fillStyle = 'rgba(214,160,110,0.16)';
  for (let x = 8; x < L; x += 18) ctx.fillRect(x, -WALL_H + 6, 7, WALL_H - 39);
  ctx.fillStyle = '#b8875e'; ctx.fillRect(0, -31, L, 31);
  ctx.fillStyle = 'rgba(90,55,30,0.18)';
  for (let x = 10; x < L; x += 20) ctx.fillRect(x, -27, 1.5, 25);
  ctx.fillStyle = '#9c6d48'; ctx.fillRect(0, -34, L, 4);
  ctx.fillStyle = '#8d6142'; ctx.fillRect(0, -WALL_H, L, 6);
}
function drawWindow(x, y, w, h, day) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (day.night > 0.6) { g.addColorStop(0, '#26304f'); g.addColorStop(1, '#46507a'); }
  else if (day.dusk) { g.addColorStop(0, '#f3a97c'); g.addColorStop(1, '#f9dcb2'); }
  else { g.addColorStop(0, '#9fd3ef'); g.addColorStop(1, '#e4f4fa'); }
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  if (day.night > 0.6) {
    ctx.fillStyle = '#fff6cf'; ell(ctx, x + w * 0.72, y + h * 0.3, 5, 5); ctx.fill();
    ctx.fillStyle = '#26304f'; ell(ctx, x + w * 0.72 + 2.5, y + h * 0.3 - 1.5, 4.5, 4.5); ctx.fill();
    ctx.fillStyle = '#fff';
    for (const [u, v] of [[0.15, 0.2], [0.35, 0.55], [0.5, 0.15], [0.85, 0.7], [0.25, 0.8]]) ctx.fillRect(x + u * w, y + v * h, 1.2, 1.2);
  } else {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const cx = x + ((view.T * 2) % (w + 30)) - 15;
    ell(ctx, cx, y + h * 0.35, 8, 3.5); ctx.fill(); ell(ctx, cx + 6, y + h * 0.3, 6, 3.5); ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = '#8a5f40'; ctx.lineWidth = 3.5; ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.fillStyle = 'rgba(233,150,140,0.85)';
  ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 11, y - 3); ctx.quadraticCurveTo(x + 4, y + h * 0.5, x + 7, y + h + 2); ctx.lineTo(x - 4, y + h + 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w + 4, y - 3); ctx.lineTo(x + w - 11, y - 3); ctx.quadraticCurveTo(x + w - 4, y + h * 0.5, x + w - 7, y + h + 2); ctx.lineTo(x + w + 4, y + h + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9c6d48'; ctx.fillRect(x - 6, y + h + 1, w + 12, 4);
}
function drawRoom(N, day) {
  const L = N * TW / 2;
  // 오른쪽 벽: 창문, 액자, 찻잔 선반
  ctx.save(); ctx.transform(1, 0.5, 0, 1, 0, 0);
  wallBase(L, '#f4e4c8');
  drawWindow(L / 2 - 30, -100, 60, 48, day);
  ctx.fillStyle = '#8d6142'; ctx.fillRect(12, -92, 28, 32); ctx.fillStyle = '#fff6e6'; ctx.fillRect(15, -89, 22, 26);
  ctx.fillStyle = '#e07a5f'; ell(ctx, 26, -73, 4.5, 3.8); ctx.fill();
  for (const [dx, dy] of [[-5, -79], [-1.7, -82], [1.7, -82], [5, -79]]) { ell(ctx, 26 + dx, dy, 1.6, 2); ctx.fill(); }
  if (L > 150) {
    const sx = L - 44;
    ctx.fillStyle = '#8d6142'; ctx.fillRect(sx, -66, 34, 4);
    for (const [dx, col] of [[4, '#fffdf7'], [15, '#81b29a'], [26, '#f2cc8f']]) {
      ctx.fillStyle = col; ctx.fillRect(sx + dx, -74, 7, 8);
      ctx.strokeStyle = 'rgba(70,45,30,0.5)'; ctx.lineWidth = 0.8; ctx.strokeRect(sx + dx, -74, 7, 8);
    }
  }
  ctx.restore();
  // 왼쪽 벽: 문, 간판
  const o = iso(0, N);
  ctx.save(); ctx.transform(1, -0.5, 0, 1, o.x, o.y);
  wallBase(L, '#ead3b0');
  ctx.fillStyle = '#7d5236'; ctx.fillRect(13, -70, 40, 70);
  ctx.fillStyle = '#9a6444'; ctx.fillRect(16, -67, 34, 67);
  ctx.strokeStyle = 'rgba(60,35,20,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(20, -36, 26, 30); ctx.strokeRect(20, -48, 26, 8);
  ctx.fillStyle = day.night > 0.5 ? '#ffd98a' : '#fff0c9';
  ctx.beginPath(); ctx.arc(33, -55, 8, Math.PI, 0); ctx.lineTo(41, -52); ctx.lineTo(25, -52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2cc8f'; ell(ctx, 45, -32, 2, 2); ctx.fill();
  const bx = L - 104, bw = 92;
  if (bx > 58) {
    ctx.fillStyle = '#5e4130';
    ctx.beginPath(); ctx.moveTo(bx + 6, -96); ctx.lineTo(bx + 11, -104); ctx.lineTo(bx + 16, -96); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx + 18, -96); ctx.lineTo(bx + 23, -104); ctx.lineTo(bx + 28, -96); ctx.fill();
    ctx.fillRect(bx, -97, bw, 26);
    ctx.fillStyle = '#fbe9c9'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('골목 고양이 찻집', bx + bw / 2, -84);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,60,40,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -WALL_H); ctx.stroke();
  // 바닥 두께
  const a = iso(0, N), b = iso(N, N), c = iso(N, 0);
  ctx.fillStyle = '#a47450'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, b.y + 9); ctx.lineTo(a.x, a.y + 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f6343'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(c.x, c.y + 9); ctx.lineTo(b.x, b.y + 9); ctx.closePath(); ctx.fill();
  // 마루
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    tilePath(i, j);
    ctx.fillStyle = (i + j) % 2 ? '#dcb487' : '#d4aa7b'; ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,50,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  }
  // 문 앞 매트
  const d = doorTile(), m = iso(d.x + 0.5, d.y + 0.5);
  ctx.fillStyle = '#c96f5a';
  ctx.beginPath(); ctx.moveTo(m.x, m.y - 9); ctx.lineTo(m.x + 18, m.y); ctx.lineTo(m.x, m.y + 9); ctx.lineTo(m.x - 18, m.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,220,0.5)'; ell(ctx, m.x, m.y, 5, 2.5); ctx.fill();
}
function drawBubble(f) {
  const p = bubbleWorld(f);
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#d8a83a'; ctx.lineWidth = 2;
  ell(ctx, p.x, p.y, 12, 12); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x - 4, p.y + 10); ctx.lineTo(p.x, p.y + 16); ctx.lineTo(p.x + 4, p.y + 10); ctx.fillStyle = '#fffaf0'; ctx.fill();
  ctx.fillStyle = '#f5c542'; ell(ctx, p.x, p.y, 7.5, 7.5); ctx.fill();
  ctx.strokeStyle = '#c9962a'; ctx.lineWidth = 1.2; ell(ctx, p.x, p.y, 5, 5); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, p.x - 2.5, p.y - 3, 1.6, 1.1); ctx.fill();
}
function drawStray() {
  const p = strayWorld(), T = view.T;
  drawCat(ctx, G.stray, { x: p.x, y: p.y, pose: 'sit', t: T, blink: (T % 4) < 0.15 });
  const by = p.y - 50 + Math.sin(T * 4) * 2;
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#e07a5f'; ctx.lineWidth = 2;
  ell(ctx, p.x, by, 9, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e07a5f'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', p.x, by + 0.5); ctx.textBaseline = 'alphabetic';
}

export function render() {
  const N = S.roomSize(), day = dayInfo(), { W, H, DPR, T, mode } = view;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f6ead6'); g.addColorStop(1, '#e9d3b4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const world = () => ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * cam.x, DPR * cam.y);
  world();
  drawRoom(N, day);

  if (mode === 'place' || mode === 'move') {
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (tileFree(i, j)) {
      tilePath(i, j); ctx.fillStyle = `rgba(110,180,140,${0.3 + Math.sin(T * 4) * 0.08})`; ctx.fill();
    }
  }
  const sel = view.selected && furnByUid(view.selected);
  if (sel && (mode === 'edit' || mode === 'move')) {
    tilePath(sel.x, sel.y); ctx.fillStyle = 'rgba(242,204,143,0.6)'; ctx.fill();
    ctx.strokeStyle = '#e07a5f'; ctx.lineWidth = 2; ctx.stroke();
  }

  const ents = [];
  for (const f of G.furniture) ents.push({ d: f.x + f.y + 1, fn: () => {
    const p = iso(f.x + 0.5, f.y + 0.5);
    drawFurniture(ctx, f.id, p.x, p.y, T + f.uid);
    if (mode !== 'play' && FURN[f.id].rate) {
      ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#c9962a';
      ctx.fillText('★'.repeat(f.lv), p.x, p.y + 12);
    }
  } });
  for (const c of G.cats) {
    if (c.away) continue;
    const r = RT.get(c.uid);
    if (!r) continue;
    ents.push({ d: r.state === 'seat' ? r.x + r.y + 0.5 : r.x + r.y + 0.05, fn: () => {
      const p = catWorld(c);
      const pose = r.state === 'seat' ? 'loaf' : r.state === 'walk' ? 'walk' : 'sit';
      const sleep = r.state === 'seat' && (r.sleep || day.night > 0.8);
      drawCat(ctx, c, { x: p.x, y: p.y, pose, t: T + r.phase, flip: r.flip, blink: r.blink > 0, sleep });
      if (sleep) {
        const k = (T * 0.5 + r.phase) % 1;
        ctx.globalAlpha = 1 - k; ctx.fillStyle = '#7d8bb0'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('z', p.x + 9 + k * 5, p.y - 24 - k * 12); ctx.globalAlpha = 1;
      }
    } });
  }
  if (G.stray) ents.push({ d: N + 0.1, fn: drawStray });
  ents.sort((a, b) => a.d - b.d);
  for (const e of ents) e.fn();

  if (day.night > 0) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = `rgba(25,28,68,${0.36 * day.night})`; ctx.fillRect(0, 0, W, H);
    world();
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, a) => {
      const gg = ctx.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, `rgba(255,190,110,${a})`); gg.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = gg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const c0 = iso(N / 2, N / 2);
    glow(c0.x, c0.y - 30, N * 38, 0.13 * day.night);
    for (const f of G.furniture) if (f.id === 'lamp') { const p = iso(f.x + 0.5, f.y + 0.5); glow(p.x, p.y - 46, 85, 0.4 * day.night); }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (mode === 'play') for (const f of G.furniture) if (hasBubble(f)) drawBubble(f);
  drawFx(ctx);
}
