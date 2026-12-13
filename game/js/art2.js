// 가구와 사람. 손그림이 있으면 그걸 쓰고, 없으면 코드로 그립니다.
import { drawFurniture, ell, shade } from './art.js';
import { paintFurn, paintPerson, spritesSettled } from './sprites.js';

const FOUT = 'rgba(70,45,30,0.5)';
const OUT = 'rgba(72,46,36,0.72)';

function box(ctx, cx, cy, hw, hh, h, base, elev = 0) {
  const [l, r, t] = Array.isArray(base) ? base : [base, shade(base, -0.16), shade(base, 0.14)];
  const y = cy - elev;
  ctx.beginPath(); ctx.moveTo(cx - hw, y); ctx.lineTo(cx, y + hh); ctx.lineTo(cx, y + hh - h); ctx.lineTo(cx - hw, y - h); ctx.closePath();
  ctx.fillStyle = l; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, y + hh); ctx.lineTo(cx + hw, y); ctx.lineTo(cx + hw, y - h); ctx.lineTo(cx, y + hh - h); ctx.closePath();
  ctx.fillStyle = r; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, y - hh - h); ctx.lineTo(cx + hw, y - h); ctx.lineTo(cx, y + hh - h); ctx.lineTo(cx - hw, y - h); ctx.closePath();
  ctx.fillStyle = t; ctx.fill(); ctx.stroke();
}
function shadow(ctx, cx, cy, hw, hh) {
  ctx.fillStyle = 'rgba(80,50,30,0.14)';
  ctx.beginPath(); ctx.moveTo(cx, cy - hh); ctx.lineTo(cx + hw, cy); ctx.lineTo(cx, cy + hh); ctx.lineTo(cx - hw, cy); ctx.closePath(); ctx.fill();
}

// 고양이가 앉는 높이(px). 캣타워는 층마다 다릅니다
export const SEAT_H = { table: 14, bed: 9, sofa: 10, catbox: 4 };
export const TOWER_FLOOR = [{ dx: 10, h: 7 }, { dx: -9, h: 26 }, { dx: 0, h: 43 }];
export const HIT_H = { table: 24, cart: 34, oven: 40, dryer: 44, grass: 26, bed: 20, tower: 56, sofa: 38, wheel: 46, mouse: 12, mobile: 52, catbox: 18, counter: 34, decor: 50, chair: 18,
  landmark: 40, giftbox: 22, cushion: 12, bowl: 12, quizbox: 26, truck_sign: 50 };

// 벽에 거는 것 (S08). 벽 좌표계: x 는 벽을 따라, y 는 위로 음수
export function drawWallItem(ctx, art, x, t = 0) {
  ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = FOUT;
  if (art === 'clock') {
    ctx.fillStyle = '#fffaf2'; ell(ctx, x, -78, 11, 11); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#8d6142'; ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#4a3a33'; const a = t * 0.2;
    ctx.beginPath(); ctx.moveTo(x, -78); ctx.lineTo(x + Math.cos(a) * 7, -78 + Math.sin(a) * 7); ctx.moveTo(x, -78); ctx.lineTo(x, -84); ctx.stroke();
  } else if (art === 'frame') {
    ctx.fillStyle = '#c9962a'; ctx.fillRect(x - 13, -94, 26, 30); ctx.strokeRect(x - 13, -94, 26, 30);
    ctx.fillStyle = '#f2e6d0'; ctx.fillRect(x - 10, -91, 20, 24);
    ctx.fillStyle = '#4a3a33'; ell(ctx, x, -76, 6, 5); ctx.fill(); ell(ctx, x, -83, 4.5, 4); ctx.fill();
    for (const dx of [-3, 3]) { ctx.beginPath(); ctx.moveTo(x + dx - 2, -85); ctx.lineTo(x + dx, -90); ctx.lineTo(x + dx + 2, -85); ctx.fill(); }
  } else if (art === 'shelf') {
    ctx.fillStyle = '#a0704b'; ctx.fillRect(x - 15, -62, 30, 4); ctx.strokeRect(x - 15, -62, 30, 4);
    ctx.fillStyle = '#e07a5f'; ctx.fillRect(x - 11, -72, 5, 10); ctx.fillStyle = '#81b29a'; ctx.fillRect(x - 5, -70, 4, 8); ctx.fillStyle = '#f2cc8f'; ell(ctx, x + 7, -66, 4, 4); ctx.fill();
  } else if (art === 'planter') {
    ctx.strokeStyle = '#8d6142'; ctx.beginPath(); ctx.moveTo(x, -100); ctx.lineTo(x - 7, -80); ctx.moveTo(x, -100); ctx.lineTo(x + 7, -80); ctx.stroke();
    ctx.fillStyle = '#c96f5a'; ctx.beginPath(); ctx.moveTo(x - 9, -80); ctx.lineTo(x + 9, -80); ctx.lineTo(x + 6, -70); ctx.lineTo(x - 6, -70); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5e9e4f'; for (const dx of [-6, 0, 6]) { ell(ctx, x + dx, -82 + Math.abs(dx) * 0.3 + Math.sin(t + dx) * 0.6, 4, 2.5, dx * 0.1); ctx.fill(); }
    ctx.strokeStyle = '#5e9e4f'; ctx.beginPath(); ctx.moveTo(x + 7, -74); ctx.quadraticCurveTo(x + 12, -66, x + 9, -60); ctx.stroke();
  }
  ctx.restore();
}

function markUpgrade(ctx, cx, cy, st) {
  if (!st?.upgrading) return;
  ctx.save();
  ctx.strokeStyle = '#c9962a'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 32, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 32, cy); ctx.closePath(); ctx.stroke();
  ctx.restore();
}

/** st: 그 가구의 지금 모습 {stock, unit, expired, cooking, progress, used, helped, upgrading, spin} */
export function drawPiece(ctx, def, cx, cy, t, st = {}) {
  if (paintFurn(ctx, def.id, def, cx, cy, st)) { markUpgrade(ctx, cx, cy, st); return; }
  ctx.save();
  ctx.lineWidth = 1; ctx.strokeStyle = FOUT; ctx.lineJoin = 'round';
  switch (def.kind) {
    case 'table':
      drawFurniture(ctx, 'teatable', cx, cy, t);
      if (def.order_icon === '🍰') { ctx.fillStyle = '#e99aab'; ell(ctx, cx - 8, cy - 18, 3, 3); ctx.fill(); ctx.fillStyle = '#81b29a'; ctx.fillRect(cx - 8.5, cy - 16, 1, 4); }
      if (st.dirty) { ctx.fillStyle = 'rgba(150,120,90,0.7)'; for (const [dx, dy] of [[-6, -15], [4, -13], [-1, -17]]) { ell(ctx, cx + dx, cy + dy, 2, 1); ctx.fill(); } }
      break;
    case 'cart': {
      shadow(ctx, cx, cy, 22, 11);
      for (const [dx, dy] of [[-15, 1], [15, 1], [0, 8]]) { ctx.fillStyle = '#5e4130'; ell(ctx, cx + dx, cy + dy, 2.5, 2.5); ctx.fill(); }
      box(ctx, cx, cy, 19, 9.5, 8, '#c9a27a', 3);
      ctx.fillStyle = '#8d6142'; ctx.fillRect(cx - 18, cy - 34, 2, 24); ctx.fillRect(cx + 16, cy - 34, 2, 24);
      box(ctx, cx, cy, 19, 9.5, 3, '#e8d5b5', 22);
      ctx.fillStyle = st.expired ? '#9aa08f' : '#e07a5f';
      ctx.beginPath(); ctx.moveTo(cx - 22, cy - 34); ctx.lineTo(cx + 22, cy - 34); ctx.lineTo(cx + 19, cy - 40); ctx.lineTo(cx - 19, cy - 40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fffaf2'; for (let i = -2; i <= 2; i += 2) ctx.fillRect(cx + i * 8 - 3, cy - 40, 6, 6);
      const n = st.unit ? Math.ceil(6 * (st.stock || 0) / st.unit) : 0;
      for (let i = 0; i < n; i++) {
        const x = cx - 12 + (i % 3) * 12, y = cy - 13 - Math.floor(i / 3) * 18;
        ctx.fillStyle = st.expired ? '#a7a291' : ['#f2cc8f', '#e99aab', '#a8d5ba'][i % 3]; ell(ctx, x, y, 4, 3); ctx.fill(); ctx.stroke();
      }
      if (st.refilling) { ctx.fillStyle = '#c99a5e'; box(ctx, cx + 2, cy - 2, 7, 3.5, 6, '#c99a5e', 11); }
      break;
    }
    case 'oven': {
      shadow(ctx, cx, cy, 22, 11);
      box(ctx, cx, cy, 20, 10, 30, ['#b4623f', '#97502f', '#c77852']);
      ctx.strokeStyle = 'rgba(80,40,25,0.35)';
      for (let y = 6; y < 30; y += 6) { ctx.beginPath(); ctx.moveTo(cx - 20, cy - y); ctx.lineTo(cx, cy + 10 - y); ctx.lineTo(cx + 20, cy - y); ctx.stroke(); }
      ctx.strokeStyle = FOUT;
      ctx.fillStyle = st.cooking ? '#ffb347' : '#3a2a22';
      ctx.beginPath(); ctx.moveTo(cx + 4, cy + 5); ctx.lineTo(cx + 16, cy - 1); ctx.lineTo(cx + 16, cy - 12); ctx.quadraticCurveTo(cx + 10, cy - 18, cx + 4, cy - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      box(ctx, cx - 6, cy - 6, 4, 2, 10, '#7d5236', 30);
      if (st.cooking) for (let i = 0; i < 3; i++) {
        const k = (t * 0.6 + i / 3) % 1;
        ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = '#fff'; ell(ctx, cx - 6 + Math.sin(t * 2 + i) * 3, cy - 48 - k * 18, 3 + k * 4, 2.5 + k * 3); ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'dryer': {
      shadow(ctx, cx, cy, 22, 11);
      ctx.strokeStyle = '#8a7a3e'; ctx.lineWidth = 3;
      for (const dx of [-17, 17]) { ctx.beginPath(); ctx.moveTo(cx + dx, cy); ctx.lineTo(cx + dx * 0.7, cy - 42); ctx.stroke(); }
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - 13, cy - 38); ctx.lineTo(cx + 13, cy - 38); ctx.moveTo(cx - 15, cy - 22); ctx.lineTo(cx + 15, cy - 22); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = FOUT;
      const fish = st.cooking ? 3 : 1;
      for (const row of [38, 22]) for (let i = 0; i < fish; i++) {
        const x = cx - 8 + i * 8, y = cy - row + 7 + Math.sin(t * 1.5 + i) * 1;
        ctx.fillStyle = '#b9c4cf'; ell(ctx, x, y, 2.4, 6); ctx.fill(); ctx.stroke();
      }
      if (st.helped) { ctx.fillStyle = '#ef6f86'; ctx.font = 'bold 10px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', cx + 18, cy - 44); }
      break;
    }
    case 'grass': {
      shadow(ctx, cx, cy, 16, 8);
      ctx.fillStyle = '#c96f5a'; ctx.beginPath(); ctx.moveTo(cx - 13, cy - 14); ctx.lineTo(cx - 10, cy + 2); ctx.quadraticCurveTo(cx, cy + 7, cx + 10, cy + 2); ctx.lineTo(cx + 13, cy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6b4a2f'; ell(ctx, cx, cy - 14, 13, 5); ctx.fill(); ctx.stroke();
      const p = st.progress ?? 0;
      if (st.growing || p >= 1) {
        const h = 4 + 20 * Math.min(1, p);
        ctx.strokeStyle = '#5e9e4f'; ctx.lineWidth = 1.6;
        for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 2.4, cy - 14); ctx.quadraticCurveTo(cx + i * 2.6 + Math.sin(t * 2 + i) * 1.5, cy - 14 - h * 0.6, cx + i * 3 + Math.sin(t * 2 + i) * 2, cy - 14 - h * (0.8 + (i % 2) * 0.2)); ctx.stroke(); }
      }
      if (st.helped) { ctx.fillStyle = '#6db2e3'; for (const dx of [-6, 5]) { ell(ctx, cx + dx, cy - 30 - ((t * 20) % 8), 1.5, 2.2); ctx.fill(); } }
      break;
    }
    case 'wheel': {
      shadow(ctx, cx, cy, 20, 10);
      box(ctx, cx, cy, 14, 7, 5, '#a9845f');
      ctx.save(); ctx.translate(cx, cy - 26); ctx.scale(0.55, 1);
      ctx.fillStyle = '#f2e6d0'; ell(ctx, 0, 0, 24, 24); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#81b29a'; ctx.stroke();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(90,60,40,0.4)';
      const a0 = st.spin ? t * 4 : 0;
      for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); ctx.stroke(); }
      ctx.restore();
      break;
    }
    case 'mouse': {
      shadow(ctx, cx, cy, 10, 5);
      const wob = Math.sin(t * 6) * 1.2;
      ctx.fillStyle = '#9ca7b3'; ell(ctx, cx + wob, cy - 4, 8, 5); ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = '#e8b4bd'; ell(ctx, cx - 5 + wob, cy - 8, 2.5, 2.5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#7d6a5a'; ctx.beginPath(); ctx.moveTo(cx + 8 + wob, cy - 4); ctx.quadraticCurveTo(cx + 14, cy - 2, cx + 13, cy - 8); ctx.stroke();
      ctx.fillStyle = '#c9962a'; ctx.fillRect(cx - 1 + wob, cy - 13, 2, 4);
      break;
    }
    case 'mobile': {
      shadow(ctx, cx, cy, 14, 7);
      box(ctx, cx, cy, 10, 5, 3, '#8d6142');
      ctx.strokeStyle = '#8d6142'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy - 3); ctx.lineTo(cx, cy - 50); ctx.quadraticCurveTo(cx + 12, cy - 54, cx + 18, cy - 46); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(90,60,40,0.6)';
      const sw = Math.sin(t * 2.2) * 4;
      ctx.beginPath(); ctx.moveTo(cx + 18, cy - 46); ctx.lineTo(cx + 18 + sw, cy - 30); ctx.stroke();
      ctx.fillStyle = '#e07a5f'; ell(ctx, cx + 18 + sw, cy - 26, 2.5, 6, sw * 0.05); ctx.fill();
      ctx.fillStyle = '#f2cc8f'; ell(ctx, cx + 20 + sw, cy - 24, 2, 5, 0.4); ctx.fill();
      break;
    }
    case 'catbox': {
      shadow(ctx, cx, cy, 18, 9);
      box(ctx, cx, cy, 16, 8, 14, '#d2a76a');
      ctx.fillStyle = '#6b4a2f'; ctx.beginPath(); ctx.moveTo(cx, cy - 22 + 1); ctx.lineTo(cx + 13, cy - 14 - 0.5); ctx.lineTo(cx, cy - 8 - 1); ctx.lineTo(cx - 13, cy - 14 - 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e0bb80';
      ctx.beginPath(); ctx.moveTo(cx - 16, cy - 14); ctx.lineTo(cx - 22, cy - 22); ctx.lineTo(cx - 6, cy - 30); ctx.lineTo(cx, cy - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 16, cy - 14); ctx.lineTo(cx + 22, cy - 22); ctx.lineTo(cx + 6, cy - 30); ctx.lineTo(cx, cy - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'counter': {
      shadow(ctx, cx, cy, 24, 12);
      box(ctx, cx, cy, 22, 11, 24, ['#a0704b', '#8a5f3e', '#c79a6c']);
      ctx.fillStyle = '#fffaf2'; ctx.fillRect(cx - 18, cy - 15, 12, 6);
      box(ctx, cx + 6, cy - 3, 6, 3, 6, '#5e4130', 24);
      ctx.fillStyle = '#e07a5f'; ell(ctx, cx - 6, cy - 26, 4, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2cc8f'; ctx.fillRect(cx - 7, cy - 32, 2, 6);
      break;
    }
    case 'chair': {
      shadow(ctx, cx, cy, 11, 5.5);
      for (const [dx, dy] of [[-6, 0], [6, 0], [0, 3]]) box(ctx, cx + dx, cy + dy, 1.4, 0.7, 7, '#8b5a35');
      box(ctx, cx, cy, 10, 5, 3, '#e3b37a', 7);
      break;
    }
    case 'landmark': { // 소원 우물
      shadow(ctx, cx, cy, 22, 11);
      box(ctx, cx, cy, 18, 9, 14, ['#a8a29a', '#8f8a82', '#c4beb5']);
      ctx.fillStyle = '#5d8fb5'; ell(ctx, cx, cy - 14, 12, 5.5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ell(ctx, cx - 3 + Math.sin(t) * 2, cy - 15, 3, 1.2); ctx.fill();
      ctx.strokeStyle = '#7d5236'; ctx.lineWidth = 2.5;
      for (const dx of [-15, 15]) { ctx.beginPath(); ctx.moveTo(cx + dx, cy - 10); ctx.lineTo(cx + dx, cy - 40); ctx.stroke(); }
      ctx.lineWidth = 1; ctx.strokeStyle = FOUT;
      ctx.fillStyle = '#c96f5a'; ctx.beginPath(); ctx.moveTo(cx - 22, cy - 38); ctx.lineTo(cx, cy - 50); ctx.lineTo(cx + 22, cy - 38); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (st.empty) { ctx.fillStyle = 'rgba(120,120,120,0.35)'; ell(ctx, cx, cy - 14, 12, 5.5); ctx.fill(); }
      break;
    }
    case 'giftbox': {
      shadow(ctx, cx, cy, 14, 7);
      box(ctx, cx, cy, 12, 6, 14, ['#ef6f86', '#d65a72', '#f59aab']);
      ctx.fillStyle = '#fff2b8'; ctx.fillRect(cx - 1.5, cy - 14 + 6, 3, 8);
      ctx.strokeStyle = '#f2cc8f'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - 12, cy - 14); ctx.lineTo(cx + 12, cy - 14); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = FOUT; ctx.fillStyle = '#f2cc8f';
      ell(ctx, cx - 4, cy - 22, 4, 3, -0.5); ctx.fill(); ctx.stroke(); ell(ctx, cx + 4, cy - 22, 4, 3, 0.5); ctx.fill(); ctx.stroke();
      break;
    }
    case 'cushion': {
      shadow(ctx, cx, cy, 16, 8);
      ctx.fillStyle = '#b388c9'; ell(ctx, cx, cy - 3, 16, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d3b7e0'; ell(ctx, cx, cy - 5, 11, 5); ctx.fill();
      break;
    }
    case 'bowl': {
      shadow(ctx, cx, cy, 12, 6);
      ctx.fillStyle = '#6db2e3'; ctx.beginPath(); ctx.moveTo(cx - 11, cy - 7); ctx.quadraticCurveTo(cx, cy + 6, cx + 11, cy - 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a91c4'; ell(ctx, cx, cy - 7, 11, 4); ctx.fill(); ctx.stroke();
      if (st.food) { ctx.fillStyle = '#c99a5e'; for (const [dx, dy] of [[-4, -8], [2, -7], [5, -8], [-1, -9]]) { ell(ctx, cx + dx, cy + dy, 2, 1.4); ctx.fill(); } }
      if (st.dirty) { ctx.fillStyle = 'rgba(120,90,60,0.6)'; ell(ctx, cx + 3, cy - 7, 3, 1.4); ctx.fill(); }
      break;
    }
    case 'quizbox': {
      shadow(ctx, cx, cy, 16, 8);
      box(ctx, cx, cy, 14, 7, 18, ['#f2cc8f', '#de8a35', '#f7dcae']);
      ctx.fillStyle = '#4a3a33'; ctx.font = 'bold 14px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', cx - 6, cy - 4);
      if (st.quiz) { ctx.fillStyle = '#ef6f86'; ctx.fillText('!', cx + 6, cy - 4 + Math.sin(t * 6)); }
      break;
    }
    case 'truck_sign': {
      shadow(ctx, cx, cy, 14, 7);
      ctx.fillStyle = '#8d6142'; ctx.fillRect(cx - 2, cy - 38, 4, 38);
      ctx.fillStyle = st.stay ? '#e07a5f' : '#c9b49a'; ctx.beginPath(); ctx.roundRect(cx - 18, cy - 54, 36, 20, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fffaf2'; ctx.font = 'bold 9px GameFont, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(st.stay ? '영업 중' : '쉬는 중', cx, cy - 41);
      if (st.stay) { // 트럭
        const x = cx + 26, y = cy + 2;
        box(ctx, x, y, 14, 7, 16, ['#f5b9c3', '#ef8fa1', '#fbd5dc']);
        box(ctx, x - 9, y + 4, 6, 3, 10, ['#81b29a', '#5e8e76', '#a8d5ba']);
        for (const dx of [-8, 8]) { ctx.fillStyle = '#3a2a22'; ell(ctx, x + dx, y + 4, 3, 3); ctx.fill(); }
      }
      break;
    }
    case 'barrier': {
      ctx.strokeStyle = '#5e4130'; ctx.lineWidth = 2;
      for (const dx of [-14, 14]) { ctx.beginPath(); ctx.moveTo(cx + dx, cy); ctx.lineTo(cx + dx, cy - 26); ctx.stroke(); }
      ctx.lineWidth = 1;
      for (const y of [-24, -14]) {
        ctx.fillStyle = '#f2cc8f'; ctx.fillRect(cx - 17, cy + y, 34, 6); ctx.strokeStyle = FOUT; ctx.strokeRect(cx - 17, cy + y, 34, 6);
        ctx.fillStyle = '#4a3a33'; for (let x = -15; x < 15; x += 8) { ctx.beginPath(); ctx.moveTo(cx + x, cy + y + 6); ctx.lineTo(cx + x + 4, cy + y); ctx.lineTo(cx + x + 7, cy + y); ctx.lineTo(cx + x + 3, cy + y + 6); ctx.fill(); }
      }
      break;
    }
    default:
      drawFurniture(ctx, def.art || 'plant', cx, cy, t);
  }
  if (st.upgrading) {
    ctx.strokeStyle = '#c9962a'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 32, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 32, cy); ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}
export function drawBase(ctx, def, cx, cy, t, st, id) {
  st = st || {};
  if (paintFurn(ctx, id, def, cx, cy, st)) {
    if (def.kind === 'table' && st.dirty) {
      ctx.fillStyle = 'rgba(150,120,90,0.75)';
      for (const [dx, dy] of [[-6, -10], [5, -8], [0, -12]]) { ell(ctx, cx + dx, cy + dy, 2, 1); ctx.fill(); }
    }
    markUpgrade(ctx, cx, cy, st); return;
  }
  if (def.kind === 'tower') { drawFurniture(ctx, 'tower', cx, cy, t); return; }
  if (def.kind === 'bed') { drawFurniture(ctx, def.art || 'basket', cx, cy, t); return; }
  if (def.kind === 'sofa') { drawFurniture(ctx, def.art || 'sofa', cx, cy, t); return; }
  drawPiece(ctx, def, cx, cy, t, st);
}

// ---------- 사람 ----------
/** look: {body, face, hair, cloth, apron} 색. o: {x, y, sit, t, flip, walk} */
export function drawPerson(ctx, look, o) {
  if (paintPerson(ctx, look, o)) return;
  ctx.save();
  ctx.translate(o.x, o.y); if (o.flip) ctx.scale(-1, 1);
  ctx.lineWidth = 1.1; ctx.strokeStyle = OUT;
  ctx.fillStyle = 'rgba(60,35,20,0.16)'; ell(ctx, 0, 0, 9, 3); ctx.fill();
  const bob = o.walk ? Math.abs(Math.sin(o.t * 8)) * 1.5 : 0;
  const lift = o.sit ? 8 : 0;
  ctx.translate(0, -bob - lift);
  // 다리
  ctx.fillStyle = '#4a3a33';
  if (o.sit) { ctx.fillRect(-5, -4, 4, 5); ctx.fillRect(1, -4, 4, 5); }
  else {
    const sw = o.walk ? Math.sin(o.t * 8) * 2.5 : 0;
    ctx.fillRect(-5 + sw, -9, 4, 9); ctx.fillRect(1 - sw, -9, 4, 9);
  }
  // 몸
  ctx.fillStyle = look.cloth;
  ctx.beginPath(); ctx.moveTo(-8, -8); ctx.quadraticCurveTo(-9, -24, 0, -25); ctx.quadraticCurveTo(9, -24, 8, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (look.apron) { ctx.fillStyle = look.apron; ctx.fillRect(-5, -19, 10, 11); ctx.strokeRect(-5, -19, 10, 11); }
  // 팔
  ctx.fillStyle = look.cloth; ell(ctx, -8, -16, 2.5, 5, 0.3); ctx.fill(); ctx.stroke(); ell(ctx, 8, -16, 2.5, 5, -0.3); ctx.fill(); ctx.stroke();
  // 머리
  ctx.fillStyle = look.body; ell(ctx, 0, -33, 10, 9.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = look.hair;
  ctx.beginPath(); ctx.ellipse(0, -36, 10.5, 8, 0, Math.PI, 0); ctx.quadraticCurveTo(6, -33, 2, -35); ctx.quadraticCurveTo(-4, -32, -10.5, -35); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 얼굴
  ctx.fillStyle = '#3a2a22';
  if (look.face === 'wink') { ell(ctx, -3.5, -31, 1.3, 1.6); ctx.fill(); ctx.fillRect(2, -31.5, 3, 1); }
  else if (look.face === 'calm') { ctx.fillRect(-5, -31.5, 3, 1); ctx.fillRect(2, -31.5, 3, 1); }
  else { ell(ctx, -3.5, -31, 1.3, 1.6); ctx.fill(); ell(ctx, 3.5, -31, 1.3, 1.6); ctx.fill(); }
  ctx.strokeStyle = '#7d4a3a'; ctx.beginPath();
  if (look.face === 'open') ctx.arc(0, -27.5, 1.6, 0, Math.PI); else ctx.arc(0, -28.5, 1.8, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(239,111,134,0.35)'; ell(ctx, -6, -28.5, 2, 1.2); ctx.fill(); ell(ctx, 6, -28.5, 2, 1.2); ctx.fill();
  ctx.restore();
}

const icache = new Map();
export function pieceIcon(def, id) {
  if (spritesSettled() && icache.has(id)) return icache.get(id);
  const cv = document.createElement('canvas'); const d = 2;
  cv.width = cv.height = 80 * d;
  const x = cv.getContext('2d'); x.scale(d, d);
  drawBase(x, def, 40, 62, 0, { stock: def.unit, unit: def.unit, progress: 1, growing: true, ready: true, maxH: 52 }, id);
  if (def.kind === 'table') { drawPiece(x, { kind: 'chair' }, 22, 70, 0); drawPiece(x, { kind: 'chair' }, 58, 70, 0); }
  const url = cv.toDataURL();
  if (spritesSettled()) icache.set(id, url);
  return url;
}
