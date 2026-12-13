// 2차 바닥 위의 나머지: 새 가구 말풍선, 하람(P04)·판매원(P05)·트럭 직원(P06), 가이드 모드 손님 줄(S10), 문 열림(S08)
import { T, S, api } from './api.js';
import * as R from './rules.js';
import { iso, rand, pick } from './view.js';
import { W, setExtra, fdef, furnBy, cafe, act, getHooks, walk, door, counter, size } from './world.js';
import { HIT_H } from './art2.js';

const K = () => T.content;
const ring = (a, b, now) => Math.max(0, Math.min(1, (now - a) / Math.max(1, b - a)));
const notify = (...a) => getHooks().notify(...a);
const openFurn = f => getHooks().openFurn(f);
export const NPC = { haram: null, seller: null, truck: null, nextHaram: Date.now() + 20000, queue: [] };

// ---------- 말풍선 ----------
function bubbles(out, { at, B, now, c }) {
  if (W.mode === 'my') {
    for (const f of c.furniture) {
      const d = fdef(f), k = d.kind, h = (HIT_H[k] || 30) + 18;
      if (f.upg) continue;
      if (k === 'landmark' && f.lm) {
        if (f.lm.left <= 0) out.push({ ...at(f, h), label: '선물 끝', furn: f.uid });
        else if (now >= f.lm.readyAt) B(f, h, { icon: '🎁', hot: true, tap: () => act('landmark/reward', { uid: f.uid }, null, r => notify(`🎁 ${r.data.values.map(v => `${R.curIcon(v.currency)}${v.value}`).join(' ')} · 남은 ${r.data.left}번`, null, 'coin')) });
        else B(f, h, { icon: '⛲', ring: ring(f.lm.readyAt - d.wait_sec * 1000, f.lm.readyAt, now), tap: () => openFurn(f) });
      } else if (k === 'cushion') {
        const kt = f.kitten;
        if (!kt) B(f, h, { icon: '🧺', faint: true, tap: () => openFurn(f) });
        else if (kt.phase === 'grown') B(f, h, { icon: '⭐', hot: true, tap: () => openFurn(f) });
        else if (kt.phase === 'eating') {
          if (now >= kt.until) B(f, h, { icon: '✅', hot: true, tap: () => act('kitten/feed_end', { uid: f.uid }, '새끼가 쑥 자랐어요') });
          else B(f, h, { icon: '🍼', ring: ring(kt.until - K().kitten.feed_sec * 1000, kt.until, now), tap: () => openFurn(f) });
        } else B(f, h, { icon: '🍼', hot: true, tap: () => openFurn(f) }); // 밥 말풍선
      } else if (k === 'bowl' && f.bowl) {
        const b = f.bowl;
        if (b.phase === 'empty') B(f, h, { icon: '🥣', faint: true, tap: () => openFurn(f) });
        else if (b.phase === 'eating') {
          if (now >= b.until) walk.once('eat' + f.uid, () => api('bowl/eat_end', { uid: f.uid }));
          else B(f, h, { icon: '🐈', ring: ring(b.until - lv(f).eat_sec * 1000, b.until, now), tap: () => openFurn(f) });
        } else if (b.phase === 'quiz_wait' || b.phase === 'quiz') B(f, h, { icon: '❓', hot: true, tap: () => openFurn(f) });
        else if (b.phase === 'dirty') B(f, h, { icon: '🧹', hot: true, tap: () => act('bowl/clean_start', { uid: f.uid }, '밥그릇을 닦기 시작했어요') });
        else if (b.phase === 'cleaning') {
          if (now >= b.until) walk.once('bclean' + f.uid, () => api('bowl/clean_end', { uid: f.uid }));
          else B(f, h, { icon: '🧽', ring: ring(b.until - lv(f).clean_sec * 1000, b.until, now), tap: () => openFurn(f) });
        }
        out.push({ ...at(f, h + 24), label: '♥'.repeat(b.hearts) || '♡', furn: f.uid });
      } else if (k === 'truck_sign') {
        const t = S.P.truck;
        if (t.phase === 'stay') B(f, h, { icon: t.filled >= t.need.count ? '🎉' : '🚚', hot: true, tap: () => openFurn(f) }); // 머무는 중
        else B(f, h, { icon: '⏳', ring: ring(t.until - K().truck.cool_sec * 1000, t.until, now), faint: true, tap: () => openFurn(f) }); // 쿨타임
      } else if (k === 'bed' && S.P.breedMark && now - S.P.breedMark < 60000) {
        out.push({ ...at(f, h + 4), label: '💞 교배 완료', furn: f.uid }); // 침대의 교배 완료 표시
      }
    }
    // 판매원 말풍선
    if (NPC.seller && S.P.seller.phase === 'stay' && !R.hiddenFeature(T, 'seller')) { const p = iso(NPC.seller.x, NPC.seller.y); out.push({ x: p.x, y: p.y - 58, icon: '💼', hot: true, tap: () => getHooks().open?.('seller') }); }
  } else if (W.mode === 'friend') {
    for (const f of c.furniture) {
      const d = fdef(f), k = d.kind, h = (HIT_H[k] || 30) + 18;
      if (k === 'giftbox') {
        if (!S.P.social.gifted?.[`${W.fid}:${f.uid}`]) B(f, h, { icon: '🎁', hot: true, tap: () => friendGift(f) });
      } else if (k === 'bowl' && f.bowl) {
        if (f.bowl.phase === 'eating' && !f.bowl.helpedBy && now < f.bowl.until) B(f, h, { icon: '🤝', hot: true, tap: () => friendAct('friend/help_bowl', { fid: W.fid, uid: f.uid }, '밥그릇 대기 시간을 줄여 줬어요') });
        else if (f.bowl.helpedBy) out.push({ ...at(f, h), label: `${f.bowl.helpedBy} 도움`, furn: f.uid });
      } else if (k === 'truck_sign') {
        B(f, h, { icon: '🚚', hot: true, tap: () => friendTruck() });
      }
    }
    // 코스튬 고양이 도움
    for (const cat of c.cats) {
      if (cat.costume == null || (cat.costumeGauge || 0) >= T.social.costume_help_max) continue;
      const a = W.actors.get(cat.uid); if (!a) continue;
      const p = iso(a.x, a.y);
      out.push({ x: p.x, y: p.y - 50, icon: '🔥', hot: true, tap: () => friendAct('friend/help_costume', { fid: W.fid, cat: cat.uid }, '코스튬 게이지를 채워 줬어요') });
    }
  }
}
const lv = f => K().bowl_levels.find(l => l.lv === f.bowl.lv) || K().bowl_levels[0];
async function friendAct(name, body, msg) {
  const r = await api(name, body);
  if (!r.ok) return notify(null, r);
  if (r.data.cafe) W.cafe = r.data.cafe;
  notify(`${msg}${r.data.coupon ? ` 🎟️ 쿠폰 +${r.data.coupon}` : ''}`, null, 'pet');
}
async function friendGift(f) {
  const r = await api('friend/giftbox', { fid: W.fid, uid: f.uid });
  if (!r.ok) return notify(null, r);
  notify(`🎁 ${r.data.grade.name}: ${R.curIcon(r.data.reward.currency)} ${R.curName(r.data.reward.currency)} +${r.data.reward.value}`, null, 'coin');
}
async function friendTruck() {
  const info = await api('truck/friend_info', { fid: W.fid });
  if (!info.ok) return notify(null, info);
  const t = info.data.truck, it = T.furniture.consumables[t.need.item];
  if (t.filled >= t.need.count) return notify('이 트럭은 다 채워졌어요');
  const r = await api('truck/friend_fill', { fid: W.fid });
  if (!r.ok) return notify(null, r);
  W.cafe = r.data.cafe;
  notify(`${it.icon} ${it.name} 하나를 채워 줬어요 (${r.data.truck.filled}/${t.need.count}) · 도움 보상은 내 트럭 간판에서 받아요`, null, 'pet');
}
function touch(f, op) {
  const k = fdef(f).kind;
  if (W.mode === 'friend' && op === 'op') {
    if (k === 'giftbox') { if (!S.P.social.gifted?.[`${W.fid}:${f.uid}`]) friendGift(f); else notify('오늘은 이미 받았어요'); return 'op'; }
    if (k === 'truck_sign') { friendTruck(); return 'op'; }
  }
  return null;
}

// ---------- 인물 ----------
function newWalker(look, kind) { const d = door(); return { x: d.x + 0.5, y: d.y + 0.5, path: [], t: 0, kind, look, state: 'in', think: 1 }; }
function wander(p, dt, speed = 1.4) {
  if (p.path.length) { walk.stepWalk(p, dt, speed); return true; }
  return false;
}
function update(dt, now) {
  W.doorOpen = false;
  if (W.mode === 'my') {
    const P = S.P, ct = counter();
    // 하람: 카운터가 만들어 세움 → 걷기, 시계 보기, 밖으로
    if (!NPC.haram && ct && now >= NPC.nextHaram) NPC.haram = { ...newWalker(K().neighbor_npc.look, 'haram'), stay: K().neighbor_npc.stay_sec };
    const hm = NPC.haram;
    if (hm) {
      hm.t += dt;
      if (!wander(hm, dt)) {
        if (hm.state === 'in') { const t = pick(walk.freeTiles()); if (t) walk.walkTo(hm, t.x, t.y); hm.state = 'walk'; }
        else if (hm.state === 'walk') { hm.state = 'watch'; hm.watchT = 3; }
        else if (hm.state === 'watch') { hm.watchT -= dt; if (hm.watchT <= 0) { hm.state = hm.t > hm.stay ? 'out' : 'in'; if (hm.state === 'out') { const d = door(); walk.walkTo(hm, d.x, d.y); } } }
        else if (hm.state === 'out') { NPC.haram = null; NPC.nextHaram = now + K().neighbor_npc.interval_sec * 1000; }
      }
    }
    // 판매원: 머무는 동안 걷고 판매 말풍선
    if (P.seller.phase === 'stay' && !R.hiddenFeature(T, 'seller')) {
      if (!NPC.seller) NPC.seller = newWalker(K().seller.npc, 'seller');
      const s = NPC.seller; s.t += dt;
      if (!wander(s, dt)) { s.think -= dt; if (s.think <= 0) { s.think = rand(3, 7); const t = pick(walk.freeTiles()); if (t) walk.walkTo(s, t.x, t.y); } }
    } else if (NPC.seller) {
      const s = NPC.seller; if (s.state !== 'out') { s.state = 'out'; const d = door(); walk.walkTo(s, d.x, d.y); }
      if (!wander(s, dt)) NPC.seller = null;
    }
    // 트럭 직원: 간판 옆에 서 있음
    const sign = cafe().furniture.find(f => fdef(f).kind === 'truck_sign');
    if (P.truck.phase === 'stay' && sign) {
      if (!NPC.truck) { const t = walk.nearFree(sign.x, sign.y); NPC.truck = { x: t.x + 0.5, y: t.y + 0.5, path: [], look: K().truck.npc, t: 0 }; }
    } else NPC.truck = null;
    for (const p of [NPC.haram, NPC.seller]) if (p && nearDoor(p)) W.doorOpen = true;
    for (const [, g] of W.guests) for (const x of g.list) if (nearDoor(x) && x.delay <= 0) W.doorOpen = true;
  } else if (W.mode === 'guide') updateGuide(dt);
}
function nearDoor(p) { const d = door(); return Math.hypot(p.x - (d.x + 0.5), p.y - (d.y + 0.5)) < 1.3; }

// ---------- 가이드 모드 (S10): 닫힌 스테이지, 바깥 벽 안내 대상, 손님 묶음 ----------
export const GUIDE = { closed: true, queue: [], inside: [] };
function enter(mode) {
  NPC.haram = null; NPC.seller = null; NPC.truck = null;
  if (mode === 'guide') {
    const G = T.people.guest;
    GUIDE.closed = true; GUIDE.inside = []; GUIDE.t = 0;
    GUIDE.queue = [0, 1, 2, 3].map(i => ({ look: { body: pick(G.body), face: pick(G.face), hair: pick(G.hair), cloth: pick(G.cloth) }, i }));
  }
}
function updateGuide(dt) {
  GUIDE.t = (GUIDE.t || 0) + dt;
  if (GUIDE.closed && GUIDE.t > 1.5) GUIDE.closed = !stageOpenCheck();
  if (!GUIDE.closed && GUIDE.queue.length && GUIDE.t > 2 + GUIDE.inside.length * 1.6) {
    const g = GUIDE.queue.shift(); // 앞에서부터 꺼냄
    const w = newWalker(g.look, 'guest'); const t = pick(walk.freeTiles()); if (t) walk.walkTo(w, t.x, t.y);
    GUIDE.inside.push(w);
  }
  for (const w of GUIDE.inside) { wander(w, dt, 1.2); if (nearDoor(w)) W.doorOpen = true; }
}
// 닫힘 다시 검사: 시연에서는 잠깐 뒤 열림
function stageOpenCheck() { return GUIDE.t > 2; }

export function people() {
  const list = [];
  if (W.mode === 'my') {
    if (NPC.haram) list.push({ p: NPC.haram, look: NPC.haram.look, walk: NPC.haram.path.length > 0, icon: NPC.haram.state === 'watch' ? '⌚' : '' });
    if (NPC.seller) list.push({ p: NPC.seller, look: NPC.seller.look, walk: NPC.seller.path.length > 0, icon: '' });
    if (NPC.truck) list.push({ p: NPC.truck, look: NPC.truck.look, walk: false, icon: '🍭' });
  } else if (W.mode === 'guide') for (const w of GUIDE.inside) list.push({ p: w, look: w.look, walk: w.path.length > 0, icon: '' });
  return list;
}
// 새끼 (쿠션 위)
export function kittens() {
  if (W.mode !== 'my') return [];
  return cafe().furniture.filter(f => f.kitten).map(f => ({ f, k: f.kitten }));
}
void furnBy; void size;

setExtra({ bubbles, update, touch, enter });
