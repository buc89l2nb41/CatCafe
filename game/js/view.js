// 화면 공용: 좌표, 카메라, 알림, 글자 도우미
export const TW = 64, TH = 32, WALL_H = 112;
export const $ = s => document.querySelector(s);
export const view = { W: 0, H: 0, DPR: 1, T: 0, hover: null, forceHour: null };
export const cam = { x: 0, y: 0, z: 1 };

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const fmt = n => Math.floor(n).toLocaleString('ko-KR');
export const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
export function josa(w, pair) {
  const [a, b] = pair.split('/');
  const ch = String(w).charCodeAt(String(w).length - 1);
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
  el.className = 'toast';
  // 글자는 그대로 보이게 막고, 재화 아이콘 그림(<img class="ci" src="art/icon/...">)만 살림
  el.innerHTML = esc(msg).replace(/&lt;img class=&quot;ci&quot; src=&quot;(art\/icon\/[a-z_]+\.png)&quot; alt=&quot;&quot;&gt;/g, '<img class="ci" src="$1" alt="">');
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 500);
}

export const iso = (x, y) => ({ x: (x - y) * TW / 2, y: (x + y) * TH / 2 });
export const s2w = (sx, sy) => ({ x: (sx - cam.x) / cam.z, y: (sy - cam.y) / cam.z });
export function w2tile(w) {
  const a = w.x / (TW / 2), b = w.y / (TH / 2);
  return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) };
}
// size: {w, h} 바닥 칸 수
export function fitCamera(size) {
  const { W, H } = view;
  const N = Math.max(size.w, size.h);
  // 좌우 여백을 줄여 카페를 크게 (40→14)
  const rw = (size.w + size.h) * TW / 2 + 14, rh = (size.w + size.h) * TH / 2 + WALL_H + 30;
  const top = 64, bottom = 84;
  cam.z = clamp(Math.min(W / rw, (H - top - bottom) / rh), 0.45, 2.4);
  const cx = (size.w - size.h) * TW / 4;
  cam.x = W / 2 - cx * cam.z;
  cam.y = top + (H - top - bottom) / 2 - (((size.w + size.h) * TH / 2 - WALL_H) / 2) * cam.z;
  void N;
}
// 경계 맞추기: 카페가 화면 밖으로 다 나가지 않게
export function clampCam(size) {
  const minX = -size.h * TW / 2, maxX = size.w * TW / 2, minY = -WALL_H, maxY = (size.w + size.h) * TH / 2;
  const m = 60;
  cam.x = clamp(cam.x, m - maxX * cam.z, view.W - m - minX * cam.z);
  cam.y = clamp(cam.y, m - maxY * cam.z, view.H - m - minY * cam.z);
}
export function zoomAt(sx, sy, z) {
  const w = s2w(sx, sy);
  cam.z = clamp(z, 0.45, 3);
  cam.x = sx - w.x * cam.z; cam.y = sy - w.y * cam.z;
}
