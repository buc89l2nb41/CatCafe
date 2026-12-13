// 고양이와 가구. 손그림이 있으면 그걸 쓰고, 없으면 코드로 그립니다.
import { paintCat, spritesSettled } from './sprites.js';
// 그리기에 쓰는 색 (1차 data.js에서 가져옴: 1차는 game/v1/ 에 보관)
const TAU = Math.PI * 2;
const COLOR = {
  white: { base: '#f7f3eb', mark: '#bcb4a7' }, black: { base: '#35302f', mark: '#5e5753' }, cheese: { base: '#f2a55a', mark: '#c86e25' },
  blue: { base: '#9ca7b3', mark: '#66717e' }, cream: { base: '#f2dcb6', mark: '#cfa36d' }, choco: { base: '#8c6045', mark: '#573826' },
};
const EYES = ['#e9c444', '#8fc463', '#6db2e3', '#de8a35'];

const OUT = 'rgba(72,46,36,0.72)';
const FOUT = 'rgba(70,45,30,0.5)';

export function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); }

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function isDark(hex) {
  if (!hex || hex[0] !== '#') return false;
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 110;
}

// ================= 고양이 =================
function parts(c) {
  const col = COLOR[c.color] || COLOR.white;
  const light = c.color === 'white' || c.color === 'cream';
  const p = {
    col, body: col.base, ext: col.base, bib: null, mark: col.mark, patch: col.base, patch2: '#3a3433',
    earL: col.base, earR: col.base, paw: col.base, eye: EYES[c.eye] || EYES[0],
  };
  switch (c.pattern) {
    case 'tuxedo':
      if (light) { p.body = p.ext = p.earL = p.earR = col.mark; }
      p.bib = '#fcf9f3'; p.paw = p.bib; break;
    case 'patch':
      p.body = '#fbf7ef'; p.patch = light ? col.mark : col.base;
      p.patch2 = (c.color === 'black' || c.color === 'choco') ? '#f2a55a' : '#3a3433';
      p.earL = p.patch; p.earR = p.body; p.paw = p.body; p.ext = p.patch; break;
    case 'point':
      p.body = '#f7efe2'; p.ext = light ? col.mark : col.base;
      p.earL = p.earR = p.paw = p.ext; break;
  }
  const face = c.pattern === 'point' ? p.ext : p.body;
  p.feat = isDark(face) ? '#efe3d6' : '#3a2a25';
  return p;
}

function bodyPat(ctx, c, p, cx, cy, rx, ry, side) {
  ctx.save();
  switch (c.pattern) {
    case 'tabby':
      ctx.strokeStyle = p.mark; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      if (side) {
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(cx + i * 4.5, cy - ry);
          ctx.quadraticCurveTo(cx + i * 4.5 + 2, cy, cx + i * 4.5, cy + ry * 0.4); ctx.stroke();
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const y = cy - ry * 0.55 + i * ry * 0.45;
          ctx.beginPath();
          ctx.moveTo(cx - rx - 1, y); ctx.quadraticCurveTo(cx - rx * 0.55, y + 1.5, cx - rx * 0.4, y - 1);
          ctx.moveTo(cx + rx + 1, y); ctx.quadraticCurveTo(cx + rx * 0.55, y + 1.5, cx + rx * 0.4, y - 1);
          ctx.stroke();
        }
      }
      break;
    case 'tuxedo':
      ctx.fillStyle = p.bib;
      if (side) ell(ctx, cx + 2, cy + ry * 0.65, rx * 0.6, ry * 0.5); else ell(ctx, cx, cy + ry * 0.15, rx * 0.5, ry * 0.75);
      ctx.fill(); break;
    case 'spots':
      ctx.fillStyle = p.mark;
      for (const [u, v, r] of [[-0.5, -0.3, 0.22], [0.4, 0.35, 0.26], [0.55, -0.45, 0.17], [-0.25, 0.55, 0.16]]) {
        ell(ctx, cx + u * rx, cy + v * ry, r * rx, r * ry * 0.8); ctx.fill();
      }
      break;
    case 'patch':
      ctx.fillStyle = p.patch; ell(ctx, cx - rx * 0.5, cy - ry * 0.35, rx * 0.65, ry * 0.5); ctx.fill();
      ctx.fillStyle = p.patch2; ell(ctx, cx + rx * 0.55, cy + ry * 0.45, rx * 0.4, ry * 0.4); ctx.fill();
      break;
  }
  ctx.restore();
}

function headPat(ctx, c, p, hx, hy) {
  switch (c.pattern) {
    case 'tabby':
      ctx.strokeStyle = p.mark; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
      for (const dx of [-2.6, 0, 2.6]) { ctx.moveTo(hx + dx, hy - 9); ctx.lineTo(hx + dx * 0.8, hy - 4.5); }
      for (const sx of [-1, 1]) {
        ctx.moveTo(hx + sx * 11, hy + 0.5); ctx.lineTo(hx + sx * 8, hy + 1);
        ctx.moveTo(hx + sx * 11, hy + 3); ctx.lineTo(hx + sx * 8.3, hy + 3.2);
      }
      ctx.stroke(); break;
    case 'tuxedo':
      ctx.fillStyle = p.bib; ell(ctx, hx, hy + 4.8, 6, 4.6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx - 2.2, hy + 2); ctx.lineTo(hx, hy - 7); ctx.lineTo(hx + 2.2, hy + 2); ctx.fill(); break;
    case 'spots':
      ctx.fillStyle = p.mark; ell(ctx, hx + 5, hy - 5, 2.8, 2.2); ctx.fill(); ell(ctx, hx - 6.5, hy - 2, 1.8, 1.5); ctx.fill(); break;
    case 'patch':
      ctx.fillStyle = p.patch; ell(ctx, hx - 6, hy - 5.5, 7.5, 5.5); ctx.fill();
      ctx.fillStyle = p.patch2; ell(ctx, hx + 7.5, hy - 6.5, 4.2, 3.4); ctx.fill(); break;
    case 'point':
      ctx.globalAlpha = 0.85; ctx.fillStyle = p.ext; ell(ctx, hx, hy + 2.8, 7, 5.8); ctx.fill(); ctx.globalAlpha = 1; break;
  }
}

function head(ctx, c, p, hx, hy, o) {
  ctx.lineWidth = 1.3; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(hx + sx * 9.8, hy - 1.5); ctx.lineTo(hx + sx * 8, hy - 13.5); ctx.lineTo(hx + sx * 1.8, hy - 7.8); ctx.closePath();
    ctx.fillStyle = sx < 0 ? p.earL : p.earR; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + sx * 8.3, hy - 3.5); ctx.lineTo(hx + sx * 7.5, hy - 11); ctx.lineTo(hx + sx * 3.8, hy - 7.2); ctx.closePath();
    ctx.fillStyle = '#f0a9a6'; ctx.fill();
  }
  ell(ctx, hx, hy, 10.8, 9.2); ctx.fillStyle = p.body; ctx.fill();
  ctx.save(); ell(ctx, hx, hy, 10.8, 9.2); ctx.clip(); headPat(ctx, c, p, hx, hy); ctx.restore();
  ctx.lineWidth = 1.3; ctx.strokeStyle = OUT; ell(ctx, hx, hy, 10.8, 9.2); ctx.stroke();

  const closed = o.sleep || o.blink;
  for (const sx of [-1, 1]) {
    const ex = hx + sx * 4.2, ey = hy + 0.6;
    if (closed) {
      ctx.strokeStyle = p.feat; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(ex, ey - 1, 2.1, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    } else {
      ell(ctx, ex, ey, 2.2, 2.7); ctx.fillStyle = p.eye; ctx.fill(); ctx.strokeStyle = '#3a2a25'; ctx.lineWidth = 0.8; ctx.stroke();
      ell(ctx, ex, ey + 0.2, 0.95, 2.0); ctx.fillStyle = '#1e1715'; ctx.fill();
      ell(ctx, ex - 0.7, ey - 1.1, 0.65, 0.65); ctx.fillStyle = '#fff'; ctx.fill();
    }
  }
  ctx.fillStyle = '#e28a8c'; ctx.beginPath(); ctx.moveTo(hx - 1.5, hy + 3); ctx.lineTo(hx + 1.5, hy + 3); ctx.lineTo(hx, hy + 4.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.feat; ctx.lineWidth = 0.9; ctx.beginPath();
  ctx.moveTo(hx, hy + 4.5); ctx.quadraticCurveTo(hx - 0.8, hy + 6.2, hx - 2.6, hy + 5.5);
  ctx.moveTo(hx, hy + 4.5); ctx.quadraticCurveTo(hx + 0.8, hy + 6.2, hx + 2.6, hy + 5.5); ctx.stroke();
  ctx.fillStyle = 'rgba(240,120,120,0.3)'; ell(ctx, hx - 7, hy + 3.4, 2.2, 1.3); ctx.fill(); ell(ctx, hx + 7, hy + 3.4, 2.2, 1.3); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,45,0.35)'; ctx.lineWidth = 0.6; ctx.beginPath();
  for (const sx of [-1, 1]) {
    ctx.moveTo(hx + sx * 6.5, hy + 4); ctx.lineTo(hx + sx * 13, hy + 3);
    ctx.moveTo(hx + sx * 6.5, hy + 5); ctx.lineTo(hx + sx * 12.5, hy + 6.2);
  }
  ctx.stroke();
}

function shadow(ctx, r) { ctx.fillStyle = 'rgba(60,35,20,0.16)'; ell(ctx, 0, 0, r, r * 0.32); ctx.fill(); }

function tail(ctx, p, pts) {
  ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
  ctx.strokeStyle = OUT; ctx.lineWidth = 6.6; ctx.stroke();
  ctx.strokeStyle = p.ext; ctx.lineWidth = 4.2; ctx.stroke();
}

function bodyShape(ctx, c, p, cx, cy, rx, ry, side) {
  ell(ctx, cx, cy, rx, ry); ctx.fillStyle = p.body; ctx.fill();
  ctx.save(); ell(ctx, cx, cy, rx, ry); ctx.clip(); bodyPat(ctx, c, p, cx, cy, rx, ry, side); ctx.restore();
  ctx.lineWidth = 1.3; ctx.strokeStyle = OUT; ell(ctx, cx, cy, rx, ry); ctx.stroke();
}

function paw(ctx, p, x, y) { ell(ctx, x, y, 3.7, 2.5); ctx.fillStyle = p.paw; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = OUT; ctx.stroke(); }

function poseSit(ctx, c, p, o) {
  const t = o.t || 0, sw = Math.sin(t * 1.8) * 2.5;
  shadow(ctx, 12);
  tail(ctx, p, [[7, -3], [19, -2], [21 + sw * 0.4, -14], [15 + sw, -23]]);
  bodyShape(ctx, c, p, 0, -11, 10.5, 11.5, false);
  paw(ctx, p, -4.6, -1.5); paw(ctx, p, 4.6, -1.5);
  head(ctx, c, p, 0, -25, o);
}

function legs(ctx, p, xs, ph, far) {
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] + Math.sin(ph + i * Math.PI) * 2.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 1.9, -10, 3.8, 10, 1.8); else ctx.rect(x - 1.9, -10, 3.8, 10);
    ctx.fillStyle = p.paw; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = OUT; ctx.stroke();
    if (far) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill(); }
  }
}

function poseWalk(ctx, c, p, o) {
  const t = o.t || 0, ph = t * 11;
  shadow(ctx, 15);
  ctx.save(); ctx.translate(0, -Math.abs(Math.sin(ph)) * 1.2);
  tail(ctx, p, [[-11, -12], [-18, -14], [-20, -24], [-15 + Math.sin(t * 3) * 2, -30]]);
  legs(ctx, p, [-7, 6], ph + Math.PI / 2, true);
  bodyShape(ctx, c, p, 0, -12, 13, 7.5, true);
  legs(ctx, p, [-9, 8], ph, false);
  head(ctx, c, p, 11, -21, o);
  ctx.restore();
}

function poseLoaf(ctx, c, p, o) {
  shadow(ctx, 14);
  bodyShape(ctx, c, p, 0, -8, 13.5, 8.5, false);
  tail(ctx, p, [[12, -5], [14, 1], [2, 2.5], [-8, 0]]);
  head(ctx, c, p, 0, -18, o);
}

/** o: {x, y, scale, flip, pose:'sit'|'walk'|'loaf'|'paw'|'run', t, blink, sleep, kitten} */
export function drawCat(ctx, c, o = {}) {
  if (paintCat(ctx, c, o)) return;
  const p = parts(c), s = o.scale || 1;
  ctx.save();
  ctx.translate(o.x || 0, o.y || 0);
  ctx.scale(o.flip ? -s : s, s);
  if (o.pose === 'walk') poseWalk(ctx, c, p, o);
  else if (o.pose === 'loaf') poseLoaf(ctx, c, p, o);
  else poseSit(ctx, c, p, o);
  ctx.restore();
}

const pcache = new Map();
export function catPortrait(c, size = 64) {
  const key = `${c.color}_${c.pattern}_${c.eye}_${c.costume ?? ''}_${size}`;
  if (spritesSettled() && pcache.has(key)) return pcache.get(key);
  const cv = document.createElement('canvas'); const d = 2;
  cv.width = cv.height = size * d;
  const x = cv.getContext('2d'); x.scale(d, d);
  drawCat(x, c, { x: size / 2 - size * 0.06, y: size * 0.93, scale: size / 44 });
  const url = cv.toDataURL();
  if (spritesSettled()) pcache.set(key, url);
  return url;
}

// ================= 가구 =================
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

function cyl(ctx, cx, cy, rx, ry, h, side, top) {
  ctx.beginPath(); ctx.moveTo(cx - rx, cy - h); ctx.lineTo(cx - rx, cy);
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
  ctx.lineTo(cx + rx, cy - h);
  ctx.ellipse(cx, cy - h, rx, ry, 0, 0, Math.PI, false);
  ctx.closePath(); ctx.fillStyle = side; ctx.fill(); ctx.stroke();
  ell(ctx, cx, cy - h, rx, ry); ctx.fillStyle = top; ctx.fill(); ctx.stroke();
}

function floorShadow(ctx, cx, cy, hw, hh) {
  ctx.fillStyle = 'rgba(80,50,30,0.14)';
  ctx.beginPath(); ctx.moveTo(cx, cy - hh); ctx.lineTo(cx + hw, cy); ctx.lineTo(cx, cy + hh); ctx.lineTo(cx - hw, cy); ctx.closePath(); ctx.fill();
}

// 상자 옆면 위의 한 점: face 0 = 왼쪽 면, 1 = 오른쪽 면. u: 0~1, v: 바닥에서 위로(px)
function facePt(face, cx, cy, hw, hh, u, v) {
  return face === 0 ? [cx - hw + u * hw, cy + u * hh - v] : [cx + u * hw, cy + hh - u * hh - v];
}

export function drawFurniture(ctx, id, cx, cy, t = 0) {
  ctx.save();
  ctx.lineWidth = 1; ctx.strokeStyle = FOUT; ctx.lineJoin = 'round';
  switch (id) {
    case 'cushion':
      floorShadow(ctx, cx, cy, 21, 10.5);
      box(ctx, cx, cy + 1, 19, 9.5, 5, '#e8909f');
      ctx.fillStyle = '#f5b9c3'; ell(ctx, cx, cy - 4.5, 13.5, 6.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d4697e'; ell(ctx, cx, cy - 4.5, 1.6, 1); ctx.fill();
      break;
    case 'teatable': {
      floorShadow(ctx, cx, cy, 23, 11.5);
      for (const [dx, dy] of [[0, -7.5], [-15, 0], [15, 0], [0, 7.5]]) box(ctx, cx + dx, cy + dy, 2.4, 1.2, 10, '#8b5a35');
      box(ctx, cx, cy, 22, 11, 4, '#c38652', 10);
      cyl(ctx, cx + 13, cy - 14, 3, 1.5, 4, '#fffdf7', '#a8673a');
      break;
    }
    case 'basket': {
      floorShadow(ctx, cx, cy, 20, 10);
      cyl(ctx, cx, cy + 1, 18, 9, 11, '#c99a5e', '#ddb57c');
      ctx.strokeStyle = 'rgba(120,80,40,0.35)';
      for (let i = -3; i <= 3; i++) {
        const k = Math.sqrt(Math.max(0, 1 - ((i * 5) / 18) ** 2)) * 9;
        ctx.beginPath(); ctx.moveTo(cx + i * 5, cy + 1 - 11 + k); ctx.lineTo(cx + i * 5, cy + 1 + k); ctx.stroke();
      }
      ctx.strokeStyle = FOUT;
      ctx.fillStyle = '#8a6038'; ell(ctx, cx, cy - 10, 14, 6.5); ctx.fill();
      ctx.fillStyle = '#efe0c6'; ell(ctx, cx, cy - 9, 11, 5); ctx.fill();
      break;
    }
    case 'tower': {
      floorShadow(ctx, cx, cy, 21, 10.5);
      box(ctx, cx, cy, 20, 10, 6, '#a9845f');
      ctx.fillStyle = '#e2c899'; ctx.fillRect(cx - 4, cy - 39, 8, 34); ctx.strokeRect(cx - 4, cy - 39, 8, 34);
      ctx.strokeStyle = 'rgba(140,100,50,0.45)';
      for (let y = cy - 36; y < cy - 6; y += 4) { ctx.beginPath(); ctx.moveTo(cx - 4, y); ctx.lineTo(cx + 4, y + 1.5); ctx.stroke(); }
      ctx.strokeStyle = FOUT;
      box(ctx, cx - 9, cy - 2, 10, 5, 4, '#82b3a3', 20);
      box(ctx, cx, cy, 18, 9, 5, '#82b3a3', 38);
      const sw = Math.sin(t * 2) * 2;
      ctx.beginPath(); ctx.moveTo(cx + 16, cy - 38); ctx.lineTo(cx + 16 + sw, cy - 25); ctx.stroke();
      ctx.fillStyle = '#e07a5f'; ell(ctx, cx + 16 + sw, cy - 22.5, 3, 3); ctx.fill(); ctx.stroke();
      break;
    }
    case 'sofa': {
      floorShadow(ctx, cx, cy, 23, 11.5);
      const fab = '#d98c6a';
      // 등받이
      ctx.beginPath(); ctx.moveTo(cx - 20, cy - 1); ctx.lineTo(cx - 20, cy - 22);
      ctx.quadraticCurveTo(cx - 20, cy - 35, cx - 7, cy - 35); ctx.lineTo(cx + 7, cy - 35);
      ctx.quadraticCurveTo(cx + 20, cy - 35, cx + 20, cy - 22); ctx.lineTo(cx + 20, cy - 1); ctx.closePath();
      ctx.fillStyle = shade(fab, -0.08); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(fab, -0.3);
      for (const [dx, dy] of [[-8, -25], [0, -27], [8, -25]]) { ell(ctx, cx + dx, cy + dy, 1.3, 1.3); ctx.fill(); }
      // 다리
      for (const dx of [-15, 15]) box(ctx, cx + dx, cy + 7, 1.8, 0.9, 4, '#6b4a35');
      // 앉는 자리
      box(ctx, cx, cy + 3, 20, 10, 10, fab, 3);
      ctx.fillStyle = shade(fab, 0.28); ell(ctx, cx, cy - 10, 12, 5); ctx.fill();
      // 팔걸이
      box(ctx, cx - 16, cy + 1, 5, 2.5, 17, '#cf8462');
      box(ctx, cx + 16, cy + 1, 5, 2.5, 17, '#cf8462');
      break;
    }
    case 'hammock': {
      floorShadow(ctx, cx, cy, 24, 9);
      ctx.strokeStyle = '#7c5134'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 20, cy); ctx.lineTo(cx + 20, cy); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = FOUT;
      box(ctx, cx - 20, cy, 2.5, 1.3, 36, '#9a6a44');
      box(ctx, cx + 20, cy, 2.5, 1.3, 36, '#9a6a44');
      const sw = Math.sin(t * 1.2) * 1.5;
      const cloth = () => { ctx.beginPath(); ctx.moveTo(cx - 19, cy - 32); ctx.quadraticCurveTo(cx + sw, cy + 2, cx + 19, cy - 32); ctx.quadraticCurveTo(cx + sw, cy - 13, cx - 19, cy - 32); ctx.closePath(); };
      cloth(); ctx.fillStyle = '#ecc56a'; ctx.fill();
      ctx.save(); cloth(); ctx.clip(); ctx.strokeStyle = 'rgba(224,122,95,0.6)'; ctx.lineWidth = 2.5;
      for (let x = cx - 18; x < cx + 20; x += 7) { ctx.beginPath(); ctx.moveTo(x, cy - 34); ctx.lineTo(x, cy); ctx.stroke(); }
      ctx.restore(); ctx.lineWidth = 1; cloth(); ctx.stroke();
      break;
    }
    case 'plant': {
      floorShadow(ctx, cx, cy, 13, 6.5);
      cyl(ctx, cx, cy, 9, 4.5, 13, '#c9714e', '#6b4a35');
      const leaves = [[-0.9, '#5f9e6e'], [0.9, '#5f9e6e'], [-0.45, '#74b383'], [0.45, '#74b383'], [0, '#5f9e6e'], [-0.2, '#86c293'], [0.25, '#86c293']];
      for (const [a, col] of leaves) {
        ctx.fillStyle = col;
        ell(ctx, cx + Math.sin(a) * 10, cy - 22 - Math.cos(a) * 9 + Math.sin(t * 1.5 + a * 3) * 0.6, 4.8, 10, a);
        ctx.fill(); ctx.stroke();
      }
      break;
    }
    case 'lamp':
      floorShadow(ctx, cx, cy, 10, 5);
      ctx.fillStyle = '#6b5446'; ell(ctx, cx, cy, 8, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#5a463a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - 2); ctx.lineTo(cx, cy - 43); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = FOUT;
      ctx.beginPath(); ctx.moveTo(cx - 6, cy - 55); ctx.lineTo(cx + 6, cy - 55); ctx.lineTo(cx + 11, cy - 42); ctx.lineTo(cx - 11, cy - 42); ctx.closePath();
      ctx.fillStyle = '#f6d77d'; ctx.fill(); ctx.stroke();
      break;
    case 'shelf': {
      floorShadow(ctx, cx, cy, 21, 10.5);
      const hw = 19, hh = 9.5, h = 54;
      box(ctx, cx, cy, hw, hh, h, '#a7754f');
      const books = ['#e07a5f', '#81b29a', '#f2cc8f', '#6d8fb3', '#c98bb9', '#e9a35d'];
      for (let row = 0; row < 3; row++) {
        const v0 = 5 + row * 16;
        for (const face of [0, 1]) {
          let u = 0.08, k = row * 3 + face;
          while (u < 0.86) {
            const bw = 0.09 + ((k * 37) % 5) * 0.02, bh = 10 + ((k * 13) % 4);
            const pts = [facePt(face, cx, cy, hw, hh, u, v0), facePt(face, cx, cy, hw, hh, u + bw, v0), facePt(face, cx, cy, hw, hh, u + bw, v0 + bh), facePt(face, cx, cy, hw, hh, u, v0 + bh)];
            ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < 4; i++) ctx.lineTo(...pts[i]); ctx.closePath();
            ctx.fillStyle = books[k % books.length]; ctx.fill(); ctx.stroke();
            u += bw + 0.025; k++;
          }
          const a = facePt(face, cx, cy, hw, hh, 0, v0 - 1), b = facePt(face, cx, cy, hw, hh, 1, v0 - 1);
          ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.strokeStyle = 'rgba(70,40,20,0.6)'; ctx.stroke(); ctx.strokeStyle = FOUT;
        }
      }
      break;
    }
    case 'tank': {
      floorShadow(ctx, cx, cy, 19, 9.5);
      box(ctx, cx, cy, 17, 8.5, 12, '#6e5a4b');
      box(ctx, cx, cy, 16, 8, 22, ['rgba(140,200,230,0.6)', 'rgba(110,175,215,0.6)', 'rgba(195,232,246,0.55)'], 12);
      ctx.strokeStyle = 'rgba(70,140,80,0.8)'; ctx.lineWidth = 1.5;
      for (const dx of [-8, -5, 6]) { ctx.beginPath(); ctx.moveTo(cx + dx, cy - 13); ctx.quadraticCurveTo(cx + dx + Math.sin(t * 2 + dx) * 2, cy - 20, cx + dx, cy - 27); ctx.stroke(); }
      const fx = cx + Math.sin(t * 1.1) * 8, fy = cy - 23 + Math.sin(t * 2.3) * 2, dir = Math.cos(t * 1.1) > 0 ? 1 : -1;
      ctx.fillStyle = '#f08c4a'; ell(ctx, fx, fy, 3.5, 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - dir * 3, fy); ctx.lineTo(fx - dir * 6, fy - 2); ctx.lineTo(fx - dir * 6, fy + 2); ctx.closePath(); ctx.fill();
      break;
    }
    case 'radio': {
      floorShadow(ctx, cx, cy, 15, 7.5);
      box(ctx, cx, cy, 13, 6.5, 14, '#b98a60');
      box(ctx, cx, cy, 12, 6, 13, '#8e5d3e', 14);
      ctx.fillStyle = '#d9c3a0'; ell(ctx, cx + 6, cy - 20, 3.2, 4, -0.45); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#5a463a'; ctx.beginPath(); ctx.moveTo(cx - 5, cy - 31); ctx.lineTo(cx - 12, cy - 44); ctx.stroke();
      const k = (t * 0.6) % 1;
      ctx.globalAlpha = 1 - k; ctx.fillStyle = '#7a5c9c'; ctx.font = 'bold 11px GameFont, sans-serif';
      ctx.fillText('♪', cx + 8 + k * 6, cy - 34 - k * 14); ctx.globalAlpha = 1;
      break;
    }
  }
  ctx.restore();
}

const fcache = new Map();
export function furnIcon(id) {
  if (fcache.has(id)) return fcache.get(id);
  const cv = document.createElement('canvas'); const d = 2;
  cv.width = cv.height = 80 * d;
  const x = cv.getContext('2d'); x.scale(d, d);
  drawFurniture(x, id, 40, 64, 0);
  const url = cv.toDataURL();
  fcache.set(id, url);
  return url;
}
