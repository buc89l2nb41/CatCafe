// 카페 바닥 위에서 움직이는 것들: 고양이, 손님, 직원, 아르바이트, 말풍선.
// 결과는 서버(api)에 요청하고, 여기서는 움직임과 연출만 맡습니다.
import { T, S, api } from './api.js';
import * as R from './rules.js';
import { iso, rand, pick, TW, TH } from './view.js';
import { SEAT_H, TOWER_FLOOR, HIT_H } from './art2.js';
import { seatArt } from './sprites.js';

export const W = {
  mode: 'my', cafe: null, fid: null, themeId: null,
  actors: new Map(), guests: new Map(), staff: null, part: null,
  pending: new Set(), wiggle: new Map(), edit: null, fx: [], lines: new Map(),
};
let hooks = { openFurn: () => {}, openCat: () => {}, openPetshop: () => {}, notify: () => {}, after: () => {} };
export function setHooks(h) { hooks = { ...hooks, ...h }; }
// world2.js 가 붙이는 것: 새 가구 말풍선, 인물, 그리기, 누르기
let extra = { bubbles: () => {}, update: () => {}, touch: () => null, enter: () => {} };
export function setExtra(e) { extra = { ...extra, ...e }; }
export const getHooks = () => hooks;

// ---------- 지금 보이는 카페 (내 카페는 지금 층만) ----------
let memo = { P: null, f: 0, v: null };
function myView() {
  const P = S.P, f = P.curFloor || 1;
  if (memo.P !== P || memo.f !== f) memo = { P, f, v: { ...P, furniture: P.furniture.filter(x => R.floorOf(x) === f) } };
  return memo.v;
}
export const myFloor = () => S.P.curFloor || 1;
export const cafe = () => (W.mode === 'my' || W.mode === 'guide' ? myView() : W.cafe);
export const size = () => R.floorSize(T, cafe() || S.P);
export const fdef = f => T.furniture.items[f.id];
export const furnBy = uid => cafe()?.furniture.find(f => f.uid === uid);
export const catsOnMap = () => (W.mode === 'my' ? S.P.cats.filter(c => R.onFloor(c) && (c.floor || 1) === myFloor()) : W.mode === 'guide' ? [] : (cafe()?.cats || []));
const myFurn = () => myView().furniture;

export async function enterMode(mode, opt = {}) {
  const prev = { mode: W.mode, cafe: W.cafe, fid: W.fid };
  W.edit = null; W.fid = null; W.themeId = null;
  if (mode === 'friend') {
    const r = await api('friend/visit', { fid: opt.fid });
    if (!r.ok) return r;
    W.cafe = r.data.cafe; W.fid = opt.fid;
  } else if (mode === 'other') {
    const r = await api('othercafe/visit');
    W.cafe = r.data.cafe;
  } else if (mode === 'theme') {
    const t = T.cafe.themes.find(x => x.id === opt.id);
    W.cafe = { expand: 0, nick: t.name, furniture: t.items.map((it, i) => ({ uid: i + 1, id: it.id, x: it.x, y: it.y, dir: it.dir, upg: null })), cats: [] };
    W.themeId = t.id;
  } else if (mode === 'petshop') {
    await api('petshop/list');
    W.cafe = { expand: 0, nick: '펫샵', furniture: [], cats: [] };
  } else W.cafe = null;
  void prev;
  W.mode = mode;
  W.actors.clear(); W.guests.clear(); W.staff = null; W.part = null; W.pending.clear(); W.lines.clear();
  if (mode === 'other') initOtherPlacement();
  extra.enter(mode);
  return { ok: true };
}

// ---------- 칸 ----------
function blockedSet() {
  const set = new Set(), c = cafe();
  if (!c) return set;
  for (const f of c.furniture) for (const t of R.footprint(fdef(f), f.x, f.y, f.dir)) set.add(`${t.x},${t.y}`);
  return set;
}
function freeTiles() {
  const { w, h } = size(), b = blockedSet(), list = [];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (!b.has(`${x},${y}`)) list.push({ x, y });
  return list;
}
const standable = (x, y, b = blockedSet()) => { const { w, h } = size(); return x >= 0 && y >= 0 && x < w && y < h && !b.has(`${x},${y}`); };
function nearFree(x, y) {
  const b = blockedSet();
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (standable(x + dx, y + dy, b)) return { x: x + dx, y: y + dy };
  return pick(freeTiles()) || { x: 0, y: size().h - 1 };
}
function bfs(sx, sy, tx, ty) {
  const { w, h } = size(), b = blockedSet();
  if (sx === tx && sy === ty) return [];
  const key = (x, y) => y * w + x, start = key(sx, sy), prev = new Map([[start, -1]]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const k = key(nx, ny);
      if (prev.has(k)) continue;
      const isT = nx === tx && ny === ty;
      if (!isT && b.has(`${nx},${ny}`)) continue;
      prev.set(k, key(x, y));
      if (isT) {
        const path = []; let cur = k;
        while (cur !== start) { path.unshift({ x: cur % w, y: Math.floor(cur / w) }); cur = prev.get(cur); }
        return path;
      }
      q.push([nx, ny]);
    }
  }
  return null;
}
function walkTo(a, tx, ty) {
  const { w, h } = size();
  const sx = Math.max(0, Math.min(w - 1, Math.floor(a.x))), sy = Math.max(0, Math.min(h - 1, Math.floor(a.y)));
  a.path = bfs(sx, sy, tx, ty) || [{ x: tx, y: ty }];
}
function stepWalk(a, dt, speed = 1.5) {
  const tgt = a.path[0];
  if (!tgt) return;
  const tx = tgt.x + 0.5, ty = tgt.y + 0.5, dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), sp = speed * dt;
  if (Math.abs(dx - dy) > 0.01) a.flip = dx - dy < 0;
  if (d <= sp) { a.x = tx; a.y = ty; a.path.shift(); } else { a.x += dx / d * sp; a.y += dy / d * sp; }
}
export const door = () => R.doorTile(T, cafe() || S.P);

// ---------- 고양이 ----------
function newActor(x, y) {
  return { x, y, path: [], seat: null, pendSeat: null, act: 'idle', actT: 0, think: rand(0.5, 2), flip: Math.random() < 0.5,
    blink: 0, blinkT: rand(2, 5), sleep: false, sleepT: rand(6, 20), phase: rand(0, 10), toyNext: null, pendToy: null };
}
function actorOf(c) {
  let a = W.actors.get(c.uid);
  if (a) return a;
  const t = pick(freeTiles()) || door();
  a = newActor(t.x + 0.5, t.y + 0.5);
  const now = Date.now(), iv = T.default.toy_interval_sec;
  a.toyNext = { mouse: now + rand(0.2, 1) * iv.mouse * 1000, mobile: now + rand(0.2, 1) * iv.mobile * 1000, wheel: now + rand(0.2, 1) * iv.cat_wheel * 1000 };
  W.actors.set(c.uid, a);
  return a;
}
function anim(a, dt) {
  a.blinkT -= dt;
  if (a.blinkT <= 0) { a.blink = 0.14; a.blinkT = rand(2.5, 6); }
  if (a.blink > 0) a.blink -= dt;
}
// 앉는 자리 좌표: {x, y(타일), h(높이px), dx}
export function seatSpot(seat) {
  const f = furnBy(seat.furn);
  if (!f) return null;
  const k = fdef(f).kind;
  const art = seatArt(f.id, seat.slot || 0); // 손그림 가구면 그림에 맞춘 높이
  if (art) return { x: f.x + 0.5, y: f.y + 0.5, h: art.h, dx: f.dir ? -art.dx : art.dx };
  if (k === 'tower') { const fl = TOWER_FLOOR[seat.slot] || TOWER_FLOOR[0]; return { x: f.x + 0.5, y: f.y + 0.5, h: fl.h, dx: fl.dx }; }
  if (k === 'wheel') return { x: f.x + 0.5, y: f.y + 0.5, h: 10, dx: 0 };
  return { x: f.x + 0.5, y: f.y + 0.5, h: SEAT_H[k] ?? 6, dx: 0 };
}
function goSeat(a, seat) {
  if (a.seat && a.seat.furn === seat.furn && (a.seat.slot ?? 0) === (seat.slot ?? 0)) return true;
  const f = furnBy(seat.furn);
  if (!f) return false;
  if (!a.path.length || !a.pendSeat || a.pendSeat.furn !== seat.furn) {
    a.seat = null; a.pendSeat = { furn: seat.furn, slot: seat.slot ?? 0, kind: fdef(f).kind };
    walkTo(a, f.x, f.y);
  }
  return false;
}
function leaveSeat(a) {
  if (!a.seat) return;
  a.seat = null; a.act = 'idle';
  const t = nearFree(Math.floor(a.x), Math.floor(a.y));
  a.path = [t];
}
function arrived(c, a) {
  if (a.pendSeat) { a.seat = a.pendSeat; a.pendSeat = null; const s = seatSpot(a.seat); if (s) { a.x = s.x; a.y = s.y; } }
  if (a.pendToy) {
    const t = a.pendToy; a.pendToy = null;
    const B = T.cats.behavior;
    a.act = t.kind === 'catbox' ? 'box' : 'toy'; a.toyKind = t.kind; a.actT = t.kind === 'catbox' ? rand(...B.box_sec) : rand(...B.toy_play_sec);
    if (t.kind === 'wheel' || t.kind === 'catbox') { a.seat = { furn: t.furn, slot: 0, kind: t.kind }; const s = seatSpot(a.seat); a.x = s.x; a.y = s.y; }
    a.toyFurn = t.furn;
  }
}
async function once(key, fn) {
  if (W.pending.has(key)) return;
  W.pending.add(key);
  try { await fn(); } finally { setTimeout(() => W.pending.delete(key), 400); }
}
function toyInUse(uid, me) {
  for (const [k, a] of W.actors) if (k !== me && (a.toyFurn === uid && (a.act === 'toy' || a.act === 'box') || a.pendToy?.furn === uid)) return true;
  return false;
}
// 쉼터 빈자리 (캣타워 빈 층, 소파, 침대)
function findRestSpot(c) {
  const list = [];
  for (const f of myFurn()) {
    const d = fdef(f);
    if (f.upg || !['tower', 'sofa', 'bed'].includes(d.kind)) continue;
    if (c.lv < d.cat_lv_min || c.lv > d.cat_lv_max) continue; // 레벨 범위 밖은 올리지 않음
    if (d.kind === 'tower') { const i = f.floors.findIndex(x => !x); if (i >= 0) list.push({ f, slot: i }); }
    else if (d.kind === 'sofa' && !f.seat) list.push({ f, slot: 0 });
    else if (d.kind === 'bed' && !f.bed && !f.dirty) list.push({ f, slot: 0 });
  }
  return list.length ? pick(list) : null;
}
function toyUseTile(f, kind, b) {
  if (kind === 'mouse') { // 뒤쪽 칸, 설 수 있는지 검사
    const back = f.dir ? { x: f.x - 1, y: f.y } : { x: f.x, y: f.y - 1 };
    return standable(back.x, back.y, b) ? back : null;
  }
  if (kind === 'wheel' || kind === 'catbox') return { x: f.x, y: f.y };
  // 모빌: 바로 옆의 빈 칸
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (standable(f.x + dx, f.y + dy, b)) return { x: f.x + dx, y: f.y + dy };
  return null;
}

// 내 카페 고양이 한 틱 (U03)
function updateMyCat(c, dt, now) {
  const a = actorOf(c);
  anim(a, dt);
  if (a.path.length) { stepWalk(a, dt); if (!a.path.length) arrived(c, a); return; } // 이동 중이면 이동을 이어서 봄
  if (c.state === 'sick') { if (a.seat) leaveSeat(a); a.sleep = true; return; }
  if (c.state === 'host') { a.act = 'idle'; a.toyFurn = null; if (goSeat(a, c.where)) a.sleep = false; return; }
  if (c.state === 'rest') {
    a.act = 'idle'; a.toyFurn = null;
    if (goSeat(a, c.where)) {
      a.sleepT -= dt; if (a.sleepT <= 0) { a.sleep = !a.sleep; a.sleepT = a.sleep ? rand(8, 20) : rand(3, 8); }
      const f = furnBy(c.where.furn), k = f && fdef(f).kind;
      const occ = k === 'bed' ? f.bed : k === 'tower' ? f.floors[c.where.slot] : k === 'sofa' ? f.seat : null;
      if (occ && now >= occ.endAt) once('restend' + c.uid, () => api('rest/end', { uid: f.uid, slot: c.where.slot }));
    }
    return;
  }
  // 자유
  a.sleep = false;
  if (a.act === 'toy' || a.act === 'box') {
    a.actT -= dt;
    const f = furnBy(a.toyFurn);
    if (a.actT <= 0 || !f) { a.act = 'idle'; a.toyFurn = null; if (a.seat) leaveSeat(a); }
    else if (a.act === 'toy' && a.toyKind === 'mouse') { a.flip = Math.sin(now / 300 + a.phase) > 0; }
    return;
  }
  if (a.seat) { leaveSeat(a); return; }
  a.think -= dt;
  if (a.think > 0) return;
  const B = T.cats.behavior;
  a.think = rand(...B.think_sec);
  // 쉼터 자동 예약
  if (R.canFindSeat(c) && c.health < c.maxHealth * B.rest_below_health_ratio) {
    const spot = findRestSpot(c);
    if (spot) { once('rest' + c.uid, () => api('rest/start', { uid: spot.f.uid, cat: c.uid, slot: spot.slot })); return; }
  }
  // 쥐, 모빌, 캣휠 스케줄
  const b = blockedSet();
  const actv = T.cats.activeness[c.activeness] || T.cats.activeness[0];
  for (const kind of ['mouse', 'mobile', 'wheel']) {
    if (now < a.toyNext[kind]) continue;
    const ivKey = kind === 'wheel' ? 'cat_wheel' : kind;
    a.toyNext[kind] = now + T.default.toy_interval_sec[ivKey] * 1000 * rand(0.8, 1.2);
    const toys = myFurn().filter(f => fdef(f).kind === kind && !toyInUse(f.uid, c.uid));
    for (const f of toys) {
      const t = toyUseTile(f, kind, b);
      if (!t) continue;
      a.pendToy = { furn: f.uid, kind }; walkTo(a, t.x, t.y);
      if (!a.path.length) arrived(c, a);
      return;
    }
  }
  // 캣박스 (자동 행동)
  if (Math.random() < actv.ratio * 0.25) {
    const boxes = myFurn().filter(f => fdef(f).kind === 'catbox' && !toyInUse(f.uid, c.uid));
    if (boxes.length) { const f = pick(boxes); a.pendToy = { furn: f.uid, kind: 'catbox' }; walkTo(a, f.x, f.y); return; }
  }
  // 손님 대기 위치로 서기 (문 근처)
  if (R.canHost(c) && Math.random() < 0.15) {
    const d = door(), t = nearFree(d.x, d.y);
    walkTo(a, t.x, t.y); return;
  }
  // 랜덤 칸으로 걷기
  if (Math.random() < actv.ratio + 0.2) { const t = pick(freeTiles()); if (t) walkTo(a, t.x, t.y); }
}
// 친구 카페 고양이: 따로 갱신 (걷기만)
function updateVisitCat(c, dt) {
  const a = W.actors.get(c.uid) || (() => { const t = pick(freeTiles()) || door(); const n = newActor(t.x + 0.5, t.y + 0.5); W.actors.set(c.uid, n); return n; })();
  anim(a, dt);
  if (a.path.length) { stepWalk(a, dt); if (!a.path.length) arrived(c, a); return; }
  if (a.seat) { a.sleepT -= dt; if (a.sleepT <= 0) { a.sleep = !a.sleep; a.sleepT = rand(6, 16); } return; }
  a.think -= dt;
  if (a.think <= 0) { a.think = rand(3, 7); const t = pick(freeTiles()); if (t) walkTo(a, t.x, t.y); }
}
// 다른 카페: 초기 배치만 (테이블, 침대, 캣타워, 소파)
function initOtherPlacement() {
  const c = cafe(), spots = [];
  for (const f of c.furniture) {
    const k = fdef(f).kind;
    if (k === 'tower') for (let i = 0; i < fdef(f).slots; i++) spots.push({ furn: f.uid, slot: i, kind: k });
    else if (['table', 'bed', 'sofa'].includes(k)) spots.push({ furn: f.uid, slot: 0, kind: k });
  }
  c.cats.forEach((cat, i) => {
    const s = spots[i]; if (!s) return;
    const a = newActor(0, 0); a.seat = s; const p = seatSpot(s); a.x = p.x; a.y = p.y; a.sleep = Math.random() < 0.5;
    W.actors.set(cat.uid, a);
  });
}

// ---------- 손님 (P01) ----------
// 머리 모양: 손님 모습 번호로 정함 (같은 손님은 늘 같은 머리). 그림이 없으면 sprites.js 에서 짧은 머리로
const HAIR_STYLES = ['short', 'bob', 'bun', 'long', 'cap'];
function updateGuests(dt, now) {
  const live = new Set();
  for (const f of myFurn()) {
    if (!f.host) continue;
    const key = `${f.uid}:${f.host.startAt}`;
    live.add(key);
    if (!W.guests.has(key)) {
      const d = door(), G = T.people.guest;
      const chairs = R.chairTiles(fdef(f), f.x, f.y, f.dir);
      const list = f.host.guests.map((lk, i) => {
        const g = { x: d.x + 0.5, y: d.y + 0.5, path: [], look: { body: G.body[lk.body], face: G.face[lk.face], hair: G.hair[lk.hair], cloth: G.cloth[lk.cloth], style: HAIR_STYLES[(lk.hair * 3 + lk.face * 2 + lk.cloth) % HAIR_STYLES.length], char: G.chars?.length ? G.chars[(lk.hair * 7 + lk.face * 3 + lk.cloth * 5 + lk.body) % G.chars.length] : null }, chair: chairs[i], sit: false, flip: false, delay: i * 0.8 };
        return g;
      });
      // 한 찻상의 손님끼리는 다른 캐릭터로 (같은 사람이 둘 앉아 보이지 않게)
      const CH = G.chars || [];
      for (let i = 1; i < list.length && CH.length >= list.length; i++) while (list.slice(0, i).some(q => q.look.char === list[i].look.char)) list[i].look.char = CH[(CH.indexOf(list[i].look.char) + 1) % CH.length];
      W.guests.set(key, { table: f.uid, list, leaving: false });
    }
  }
  for (const [key, grp] of W.guests) {
    if (!live.has(key) && !grp.leaving) {
      grp.leaving = true;
      const d = door();
      for (const g of grp.list) { g.sit = false; const t = g.chair ? nearFree(g.chair.x, g.chair.y) : d; g.path = [t, ...(bfs(t.x, t.y, d.x, d.y) || [d])]; }
    }
    for (const g of grp.list) {
      if (g.delay > 0) { g.delay -= dt; continue; }
      if (!grp.leaving && !g.sit && !g.path.length && g.chair) {
        const f = furnBy(grp.table);
        const near = nearFree(g.chair.x, g.chair.y);
        if (Math.abs(g.x - (g.chair.x + 0.5)) < 0.01 && Math.abs(g.y - (g.chair.y + 0.5)) < 0.01) { g.sit = true; if (f) g.flip = (f.x - g.chair.x) - (f.y - g.chair.y) < 0; }
        else { walkTo(g, near.x, near.y); g.path.push({ x: g.chair.x, y: g.chair.y }); }
      }
      if (g.path.length) stepWalk(g, dt, 1.3);
    }
    if (grp.leaving && grp.list.every(g => !g.path.length)) W.guests.delete(key);
  }
  void now;
}

// ---------- 직원 (P02), 아르바이트 (P03) ----------
export function counter() { return myFurn().find(f => fdef(f).kind === 'counter'); }
function updateStaff(dt) {
  const ct = counter();
  if (!ct) { W.staff = null; return; }
  if (!W.staff) { const t = nearFree(ct.x, ct.y); W.staff = { x: t.x + 0.5, y: t.y + 0.5, path: [], task: null, t: 0, think: 3, line: null }; }
  const s = W.staff;
  if (s.path.length) { stepWalk(s, dt, 1.6); return; }
  if (s.task) {
    const f = furnBy(s.task);
    if (!f || !f.dirty) { s.task = null; return; }
    if (s.t > 0) { s.t -= dt; s.cleaning = true; return; }
    s.cleaning = false;
    once('clean' + f.uid, () => api('table/clean', { table: f.uid }));
    s.task = null;
    const home = nearFree(ct.x, ct.y); walkTo(s, home.x, home.y);
    return;
  }
  const busy = new Set();
  const dirty = myFurn().find(f => fdef(f).kind === 'table' && f.dirty && !busy.has(f.uid));
  if (dirty) {
    s.hammer = false;
    s.task = dirty.uid; s.t = T.host.table_clean_sec;
    const near = nearFree(dirty.x, dirty.y); walkTo(s, near.x, near.y);
    return;
  }
  // 짓는 중인 가구가 있으면 그 옆에 가서 망치질 (청소가 먼저)
  const site = myFurn().find(f => f.build);
  if (site) {
    if (s.site !== site.uid) { s.site = site.uid; s.hammer = false; const near = nearFree(site.x, site.y); walkTo(s, near.x, near.y); return; }
    s.hammer = true; s.face = site.x + site.y < s.x + s.y ? -1 : 1;
    return;
  }
  if (s.site) { s.site = null; s.hammer = false; const home = nearFree(ct.x, ct.y); walkTo(s, home.x, home.y); return; }
  s.think -= dt;
  if (s.think <= 0) { // 랜덤 이동, 카운터로 돌아가기
    s.think = rand(5, 10);
    const t = Math.random() < 0.5 ? nearFree(ct.x, ct.y) : pick(freeTiles());
    if (t) walkTo(s, t.x, t.y);
  }
}
function updatePart(dt) {
  if (!S.P.part || !counter()) { W.part = null; return; }
  if (!W.part) { const d = door(); W.part = { x: d.x + 0.5, y: d.y + 0.5, path: [], think: 1 }; }
  const p = W.part;
  if (p.path.length) { stepWalk(p, dt, 1.4); return; }
  p.think -= dt;
  if (p.think <= 0) { p.think = rand(4, 9); const t = pick(freeTiles()); if (t) walkTo(p, t.x, t.y); }
}

// ---------- 자동 요청 (시간이 된 것만) ----------
function autoRequests(now) {
  for (const f of S.P.furniture) { // 자동 요청은 모든 층
    if (f.dirty && fdef(f).kind === 'bed' && now >= f.cleanEnd) once('bedclean' + f.uid, () => api('bed/clean_done', { uid: f.uid }));
  }
}

export function update(dt) {
  const now = Date.now();
  for (const [k, v] of W.wiggle) { if (v - dt <= 0) W.wiggle.delete(k); else W.wiggle.set(k, v - dt); }
  if (W.mode === 'my') {
    if (W.edit) return; // 편집 중에는 접대·요리를 진행시키지 않음
    const ids = new Set();
    for (const c of S.P.cats) { if (!R.onFloor(c)) { W.actors.delete(c.uid); continue; } ids.add(c.uid); updateMyCat(c, dt, now); }
    for (const k of W.actors.keys()) if (!ids.has(k)) W.actors.delete(k);
    updateGuests(dt, now);
    updateStaff(dt);
    updatePart(dt);
    autoRequests(now);
  } else if (W.mode === 'friend' || W.mode === 'other') {
    for (const c of cafe().cats) updateVisitCat(c, dt);
  }
  extra.update(dt, now);
}
// world2.js 에서 쓰는 걷기 도구
export const walk = { walkTo, stepWalk, nearFree, freeTiles, bfs, standable, once };

// ---------- 말풍선 ----------
const anyCartSellable = now => myFurn().find(f => fdef(f).kind === 'cart' && R.cartSellable(fdef(f), f.cart, now));
function ring(start, end, now) { return Math.max(0, Math.min(1, (now - start) / Math.max(1, end - start))); }
export function bubbles() {
  const now = Date.now(), out = [], c = cafe();
  if (!c || W.edit) return out;
  const at = (f, h) => { const p = iso(f.x + 0.5, f.y + 0.5); return { x: p.x, y: p.y - h }; };
  const B = (f, h, o) => out.push({ ...at(f, h), ...o, furn: f.uid });
  if (W.mode === 'my') {
    for (const f of c.furniture) {
      const d = fdef(f), k = d.kind, h = (HIT_H[k] || 30) + 18;
      if (f.upg) {
        if (now >= f.upg.endAt) B(f, h, { icon: '✨', tap: () => act('furn/upgrade_done', { uid: f.uid }, '강화 완료!') });
        else B(f, h, { icon: '🔨', ring: ring(f.upg.startAt, f.upg.endAt, now), tap: () => hooks.openFurn(f) });
        continue;
      }
      if (k === 'table') {
        if (f.host) {
          if (now >= f.host.endAt) B(f, h, { icon: '💰', hot: true, tap: () => endHost(f) });
          else B(f, h, { icon: d.order_icon, ring: ring(f.host.startAt, f.host.endAt, now), tap: () => hooks.openFurn(f) });
        } else if (!f.dirty) B(f, h, { icon: '☕', faint: true, tap: () => hooks.openFurn(f) });
      } else if (k === 'cart') {
        const ct = f.cart;
        if (R.cartRefillEnded(ct, now)) B(f, h, { icon: '✅', hot: true, tap: () => act('cart/refill_done', { uid: f.uid }, '진열대를 채웠어요') });
        else if (ct.phase === 'refilling') B(f, h, { icon: d.snack_icon, ring: ring(ct.refillEnd - d.refill_sec * 1000, ct.refillEnd, now), tap: () => hooks.openFurn(f) });
        else if (R.cartExpired(d, ct, now)) B(f, h, { icon: '⚠️', tap: () => hooks.openFurn(f) });
        else if (ct.phase === 'none' || R.cartEmpty(ct)) B(f, h, { icon: '🧺', faint: true, tap: () => hooks.openFurn(f) });
      } else if (k === 'oven' || k === 'dryer') {
        const done = f.slots.findIndex(s => s && now >= s.endAt);
        if (done >= 0) B(f, h, { icon: T.furniture.consumables[d.recipes[f.slots[done].recipe].item].icon, hot: true, tap: () => doneAll(f) });
        else if (f.slots.every(s => !s)) B(f, h, { icon: k === 'oven' ? '🍳' : '🧺', faint: true, tap: () => hooks.openFurn(f) });
        else { const s = f.slots.filter(Boolean).sort((a, b) => a.endAt - b.endAt)[0]; B(f, h, { icon: '⏳', ring: ring(s.startAt, s.endAt, now), tap: () => hooks.openFurn(f) }); }
        if (k === 'dryer') { const hp = f.slots.find(s => s && s.helpedBy); if (hp) out.push({ ...at(f, h + 22), label: `${hp.helpedBy} 도움`, furn: f.uid }); }
      } else if (k === 'grass') {
        if (!f.grass) B(f, h, { icon: '🌱', faint: true, tap: () => hooks.openFurn(f) });
        else if (now >= f.grass.endAt) B(f, h, { icon: '🌿', hot: true, tap: () => harvest(f) });
        else B(f, h, { icon: '💧', ring: ring(f.grass.startAt, f.grass.endAt, now), tap: () => hooks.openFurn(f) });
        if (f.grass?.helpedBy) out.push({ ...at(f, h + 22), label: `${f.grass.helpedBy} 물 줌`, furn: f.uid });
      } else if (k === 'bed' && f.dirty) {
        B(f, h, { icon: '🧹', ring: ring(f.cleanEnd - d.clean_sec * 1000, f.cleanEnd, now), tap: () => hooks.openFurn(f) });
      }
    }
    // 확장 경계
    if (S.P.expanding) {
      const b = barrierTile(), p = iso(b.x + 0.5, b.y + 0.5), e = S.P.expanding;
      if (now >= e.endAt) out.push({ x: p.x, y: p.y - 46, icon: '🏗️', hot: true, tap: () => act('expand/done', {}, '카페가 넓어졌어요!', () => hooks.after('expand')) });
      else out.push({ x: p.x, y: p.y - 46, icon: '🚧', ring: ring(e.startAt, e.endAt, now), tap: () => hooks.openFurn({ barrier: true }) });
    }
    // 직원 주머니, 아르바이트 주머니
    if (W.staff && now >= S.P.staff.pocketAt) { const p = iso(W.staff.x, W.staff.y); out.push({ x: p.x, y: p.y - 58, icon: '👛', hot: true, tap: () => act('staff/pocket', {}, null, r => hooks.notify(`직원 주머니 ${R.curIcon(r.data.currency)}+${r.data.value}`)) }); }
    if (W.part && S.P.part && now >= S.P.part.pocketAt) { const p = iso(W.part.x, W.part.y); out.push({ x: p.x, y: p.y - 58, icon: '👛', hot: true, tap: () => act('part/pocket', {}, null, r => hooks.notify(`아르바이트 주머니 ${R.curIcon(r.data.currency)}+${r.data.value}`)) }); }
    // 손님 판매 말풍선
    const cart = anyCartSellable(now);
    for (const [, grp] of W.guests) {
      const f = furnBy(grp.table);
      if (!f || !f.host || grp.leaving || now >= f.host.endAt) continue;
      const g = grp.list.find(x => x.sit);
      if (!g) continue;
      if (cart && now >= f.host.lastSaleAt + T.host.guest_sale_interval_sec * 1000) {
        const p = iso(g.x, g.y);
        out.push({ x: p.x, y: p.y - 62, icon: fdef(cart).snack_icon, hot: true, tap: () => act('guest/sell', { table: f.uid, cart: cart.uid }, null, r => hooks.notify(`간식 판매 💰+${r.data.gold} ⭐+${r.data.exp}`)) });
      }
    }
  } else if (W.mode === 'friend') {
    for (const f of c.furniture) {
      const d = fdef(f), k = d.kind, h = (HIT_H[k] || 30) + 18;
      if (k === 'dryer') {
        f.slots.forEach((s, i) => {
          if (!s) return;
          if (s.helpReq && !s.helpedBy && now < s.endAt) out.push({ ...at(f, h + i * 26), icon: '🤝', hot: true, furn: f.uid, tap: () => friendHelp('friend/help_dryer', { fid: W.fid, uid: f.uid, slot: i }) });
          else if (s.helpedBy) out.push({ ...at(f, h + i * 26), label: `${s.helpedBy} 도움`, furn: f.uid });
        });
      } else if (k === 'grass' && f.grass) {
        if (!f.grass.helpedBy && now < f.grass.endAt) B(f, h, { icon: '💧', hot: true, tap: () => friendHelp('friend/help_grass', { fid: W.fid, uid: f.uid }) });
        else if (f.grass.helpedBy) out.push({ ...at(f, h), label: `${f.grass.helpedBy} 물 줌`, furn: f.uid });
      } else if (k === 'counter') {
        if (!S.P.social.stamped[W.fid]) B(f, h, { icon: '🔖', hot: true, tap: () => act('friend/stamp', { fid: W.fid }, '도장을 찍었어요 🔖') });
        else B(f, h, { icon: '·', faint: true, tap: () => hooks.notify('오늘은 이미 도장을 찍었어요') });
      }
    }
  }
  extra.bubbles(out, { at, B, now, c });
  return out;
}
export function barrierTile() { const { w, h } = size(); return { x: w, y: Math.floor(h / 2) }; }

// ---------- 요청 도우미 ----------
export async function act(name, body, okMsg, then) {
  const r = await api(name, body);
  if (r.ok) { if (okMsg) hooks.notify(okMsg); if (then) then(r); }
  else hooks.notify(null, r);
  return r;
}
export async function endHost(f) {
  const r = await api('host/end', { table: f.uid });
  if (!r.ok) { hooks.notify(null, r); return; }
  const d = r.data, c = S.P.cats.find(x => x.uid === d.cat);
  const favName = d.fav ? T.furniture.items[d.fav]?.name : '';
  hooks.notify(`접대 끝! 💰${d.fixed}${d.overtime ? ` + 초과 ${d.overtime}` : ''}${d.bonus ? ` + 보너스 ${d.bonus}` : ''}${d.moodPct ? ` (분위기 ${d.moodPct}%` + (d.favPct ? `, 좋아하는 ${favName} ${d.favPct}%)` : ')') : d.favPct ? ` (좋아하는 ${favName} ${d.favPct}%)` : ''} · ⭐+${d.cafeExp}${c ? ` · ${c.name} 경험치 +${d.catExp}` : ''}${d.levelUp ? ' · 레벨 업!' : ''}${d.sick ? ' · 아파요!' : ''}`, null, 'coin');
  const p = iso(f.x + 0.5, f.y + 0.5);
  W.fx.push({ text: `+${d.gold}`, x: p.x, y: p.y - 50, life: 1.4 });
  if (d.fav) W.fx.push({ text: '❤', x: p.x + 14, y: p.y - 64, life: 1.6 });
}
async function doneAll(f) {
  const r = await api('cook/done_all', { uid: f.uid });
  if (!r.ok) { hooks.notify(null, r); return; }
  hooks.notify('완료! ' + r.data.items.map(it => `${T.furniture.consumables[it.item].icon}${T.furniture.consumables[it.item].name} ${it.amount}${it.helpedBy ? ` (${it.helpedBy} 도움)` : ''}`).join(', '), null, 'coin');
}
async function harvest(f) {
  const r = await api('grass/harvest', { uid: f.uid });
  if (!r.ok) { hooks.notify(null, r); return; }
  const it = r.data.items[0];
  hooks.notify(`수확! ${T.furniture.consumables[it.item].icon} ${T.furniture.consumables[it.item].name} ${it.amount}${r.data.helpedBy ? ` (${r.data.helpedBy} 물 줌)` : ''}`, null, 'coin');
}
async function friendHelp(name, body) {
  const r = await api(name, body);
  if (!r.ok) { hooks.notify(null, r); return; }
  W.cafe = r.data.cafe;
  hooks.notify(`도와줬어요!${r.data.coupon ? ` 🎟️ 쿠폰 +${r.data.coupon}` : ' (오늘 쿠폰은 다 받았어요)'}`, null, 'pet');
}

// ---------- 누르기 ----------
export function hitFurniture(w) {
  const c = cafe();
  if (!c) return null;
  const list = [];
  for (const f of c.furniture) {
    list.push({ f, x: f.x, y: f.y, h: HIT_H[fdef(f).kind] || 30 });
    for (const t of R.chairTiles(fdef(f), f.x, f.y, f.dir)) list.push({ f, x: t.x, y: t.y, h: HIT_H.chair });
  }
  list.sort((a, b) => (b.x + b.y) - (a.x + a.y));
  for (const it of list) {
    const p = iso(it.x + 0.5, it.y + 0.5);
    if (Math.abs(w.x - p.x) < TW * 0.4 && w.y < p.y + TH / 2 && w.y > p.y - TH / 2 - it.h) return it.f;
  }
  return null;
}
export function actorWorld(a) {
  const p = iso(a.x, a.y);
  if (a.seat) { const s = seatSpot(a.seat); if (s) { p.y -= s.h; p.x += s.dx; } }
  return p;
}
export function hitCat(w) {
  const list = [];
  for (const c of catsOnMap()) { const a = W.actors.get(c.uid); if (a && a.act !== 'box') list.push({ c, a, p: actorWorld(a) }); }
  list.sort((x, y) => (y.a.x + y.a.y) - (x.a.x + x.a.y));
  for (const { c, p } of list) if (Math.abs(w.x - p.x) < 15 && w.y > p.y - 36 && w.y < p.y + 4) return c;
  return null;
}
export function hitBubble(w) {
  const list = bubbles().filter(b => b.tap);
  for (const b of list) if (Math.hypot(w.x - b.x, w.y - (b.y - 3)) < 20) return b; // 그림(반지름 16, 3 위)보다 조금 넉넉히
  return null;
}
// 가구를 누름: 모드 총표에 조작이 있는 것만
export function touchFurniture(f) {
  const kind = fdef(f).kind, op = R.opFor(R.featureOf(kind), W.mode);
  if (R.featureOf(kind) === 'toy' || op === 'touch') { if (W.mode === 'my') W.wiggle.set(f.uid, 0.5); return 'touch'; } // 터치만 있음
  const ex = extra.touch(f, op); if (ex) return ex;
  if (!op) return null; // 함수가 비어 있으면 조작을 넣지 않음
  if (op === 'op') { hooks.openFurn(f); return 'op'; }
  return null; // 친구 도움·도장은 말풍선으로만
}
