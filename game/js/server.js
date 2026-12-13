// 로컬 시험 서버 (DOM 없음). 결과 수치(골드, 경험치, 스탯)는 여기서만 확정합니다 (기획서 0-8).
// 화면은 request()로 요청하고, 돌아온 player 스냅샷을 보여 주기만 합니다.
import * as R from './rules.js';
import { extraHandlers, TUT_BASE } from './server2.js';

const SAVE_KEY = 'golmok-cat-teahouse-v2-server';
const clone = o => JSON.parse(JSON.stringify(o));

class Fail extends Error { constructor(code, extra) { super(code); this.code = code; this.extra = extra; } }
const fail = (code, extra) => { throw new Fail(code, extra); };

export function createServer(T, { storage = null, clock = () => Date.now(), rnd = Math.random } = {}) {
  const D = T.default, H = T.host, SO = T.social, C = T.cats, F = T.furniture;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const sec = s => s * 1000;
  let P = null;

  // ---------- 저장 ----------
  function persist() { if (storage) try { storage.setItem(SAVE_KEY, JSON.stringify(P)); } catch (e) { /* 공간 없음 */ } }
  function loadSaved() {
    if (!storage) return null;
    try { const d = JSON.parse(storage.getItem(SAVE_KEY) || 'null'); return d && d.v === 2 ? d : null; } catch (e) { return null; }
  }

  // ---------- 만들기 ----------
  function initState(def) {
    switch (def.kind) {
      case 'table': return { host: null, dirty: false };
      case 'cart': return { cart: { phase: 'none', stock: 0, refillEnd: 0, filledAt: 0 } };
      case 'oven': case 'dryer': return { slots: new Array(def.slots).fill(null) };
      case 'grass': return { grass: null };
      case 'bed': return { bed: null, dirty: false, cleanEnd: 0 };
      case 'tower': return { floors: new Array(def.slots).fill(null) };
      case 'sofa': return { seat: null };
      case 'landmark': return { lm: { left: def.count, readyAt: clock() + sec(def.wait_sec) } };
      case 'cushion': return { kitten: null };
      case 'bowl': return { bowl: { lv: 1, phase: 'empty', until: 0, hearts: 0, quiz: null } };
      default: return {};
    }
  }
  function makeFurn(st, id, x, y, dir = 0) {
    const def = F.items[id];
    return { uid: st.uid++, id, x, y, dir: dir ? 1 : 0, upg: null, floor: st.curFloor || 1, ...initState(def) };
  }
  function makeCat(st, o = {}, now) {
    const breed = C.breeds[o.breed ?? Math.floor(rnd() * C.breeds.length)];
    const variation = C.variations[o.variation ?? Math.floor(rnd() * C.variations.length)];
    const grade = o.grade || 1;
    const lv1 = C.levels[0];
    const used = new Set(st.cats.map(c => c.name));
    const pool = C.names.filter(n => !used.has(n));
    return {
      uid: st.uid++, lv: 1, exp: 0, grade, gender: o.gender || pick(['f', 'm']),
      breed: breed.index, variation: variation.index,
      color: o.color || pick(breed.look), pattern: variation.pattern, eye: o.eye ?? Math.floor(rnd() * 4),
      intimacyType: o.intimacyType ?? Math.floor(rnd() * C.intimacy_types.length), intimacy: C.start_intimacy,
      state: 'free', health: lv1.max_health, maxHealth: lv1.max_health, satiety: lv1.max_satiety, maxSatiety: lv1.max_satiety, satAt: now,
      needSnack: pick(C.need_snack_pool), skillGrade: grade, skillInfo: Math.floor(rnd() * C.skills.length),
      breedState: 'none', breedLeft: C.breed_left_default, nextGrade: Math.min(3, grade + 1),
      healthSnackLeft: 0, rebirthPotion: 0,
      name: o.name || (pool.length ? pick(pool) : pick(C.names) + st.uid), intro: '',
      activeness: o.activeness ?? Math.floor(rnd() * C.activeness.length),
      schedules: { wheel: 0, mobile: 0, mouse: 0, runaway: 0, tower: 0, sofa: 0, bed: 0 },
      where: null, runawayUntil: 0,
      fav: o.fav || (C.fav ? pick(C.fav.pool) : null), // 좋아하는 가구
    };
  }
  function fresh(now) {
    const cur = Object.fromEntries(R.CURRENCIES.map(c => [c.key, 0]));
    Object.assign(cur, D.start);
    const st = {
      v: 2, uid: 1, cur, expand: 0, expanding: null, furniture: [], storage: [], items: {}, cats: [],
      interiorClaimed: [], staff: { pocketAt: now + sec(T.cafe.staff.pocket.interval_sec) }, part: null,
      social: { day: R.dayKey(now), helped: {}, coupons: 0, stamped: {}, stamps: 0 },
      petshop: null, themes: [], nick: '나', created: now,
    };
    for (const l of D.start_layout) st.furniture.push(makeFurn(st, l.id, l.x, l.y, l.dir));
    for (const o of C.start_cats) st.cats.push(makeCat(st, o, now));
    st.neighbors = makeNeighbors(st, now);
    ensurePlay(st, now);
    st.cur.coin = T.play.minigame.coin_max;
    return st;
  }
  // 호텔·미니게임·사냥·출석 칸 (예전 저장에도 붙임)
  function ensurePlay(st, now) {
    if (!st.hotel) st.hotel = { slots: T.play.hotel.base_slots, upg: 0 };
    if (st.coinAt == null) st.coinAt = now;
    if (!st.hunts) st.hunts = [];
    if (!st.huntDaily) st.huntDaily = { day: R.dayKey(now), mouse: 0, thread: 0 };
    if (!st.attend) st.attend = { count: 0, last: '' };
    if (!st.counters) st.counters = {};
    if (C.fav) for (const c of st.cats) if (!c.fav) c.fav = pick(C.fav.pool); // 예전 저장의 고양이에게도
    if (!st.dex) { st.dex = []; st.dexClaimed = []; dexUpdate(st, true); } // 도감: 이미 있는 고양이는 보상 없이 채움
    EX.ensure(st, now);
  }

  // 하루 목표: 날마다 표의 pool에서 count개를 골라 동시에 진행 (횟수는 counters 차이로)
  function newDaily(st, day) {
    const DG = T.content.daily_goals, pool = DG.pool.slice(), goals = [];
    while (goals.length < DG.count && pool.length) {
      const g = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      goals.push({ type: g.type, base: (st.counters || {})[g.type] || 0, done: false });
    }
    return { day, goals, bonus: false };
  }
  const goalDef = g => T.content.daily_goals.pool.find(x => x.type === g.type);

  // 도감: 내 고양이의 털색|무늬를 기록. 처음 만나면 보상, 칸 수가 이정표에 닿으면 보상
  function dexUpdate(st, silent = false) {
    const DX = C.dex; if (!DX) return [];
    const got = [];
    for (const c of st.cats) {
      const k = c.color + '|' + c.pattern;
      if (st.dex.includes(k)) continue;
      st.dex.push(k); got.push(k);
      if (!silent && DX.new_reward) st.cur[DX.new_reward.currency] = (st.cur[DX.new_reward.currency] || 0) + DX.new_reward.value;
    }
    DX.milestones.forEach((m, i) => {
      if (st.dex.length >= m.count && !st.dexClaimed.includes(i)) { st.dexClaimed.push(i); if (!silent) st.cur[m.currency] = (st.cur[m.currency] || 0) + m.value; }
    });
    return got;
  }

  // ---------- 이웃 (서버 없는 시험용 친구 카페) ----------
  function makeNeighbors(st, now) {
    const mk = (fid, nick, intro, layout, cats) => {
      const n = { fid, nick, intro, expand: 1, uid: 1, furniture: [], cats: [] };
      for (const [id, x, y, dir] of layout) n.furniture.push(makeFurn(n, id, x, y, dir));
      for (const o of cats) n.cats.push(makeCat({ uid: 0, cats: n.cats }, o, now));
      n.cats.forEach((c, i) => { c.uid = 1000 + i; });
      return n;
    };
    return [
      mk('n1', '별이네', '창가 자리가 제일 인기예요', [
        ['counter_wood', 1, 0, 0], ['dryer_bamboo', 3, 0, 0], ['grass_pot', 5, 0, 0], ['table_round', 3, 3, 0],
        ['tower_basic', 7, 1, 0], ['plant', 0, 0, 0], ['lamp', 7, 6, 0], ['sofa_one', 0, 4, 0]],
        [{ breed: 1, variation: 2, grade: 2 }, { breed: 0, variation: 0 }, { breed: 2, variation: 4 }]),
      mk('n2', '호두네', '말린 간식 맛집', [
        ['counter_wood', 2, 0, 0], ['dryer_bamboo', 4, 0, 0], ['grass_pot', 0, 2, 0], ['grass_pot', 6, 0, 0],
        ['wheel', 5, 4, 0], ['shelf', 0, 0, 0], ['bed_basket', 2, 5, 0]],
        [{ breed: 2, variation: 1 }, { breed: 0, variation: 3, grade: 2 }]),
    ];
  }
  function refreshNeighbor(n, now) {
    for (const f of n.furniture) {
      const def = F.items[f.id];
      if (def.kind === 'dryer') f.slots = f.slots.map((s, i) => (s && s.endAt > now) ? s : {
        recipe: i % def.recipes.length, startAt: now, endAt: now + sec(def.recipes[i % def.recipes.length].time_sec) * 4, helpReq: true, helpReqAt: now, helpedBy: null,
      });
      if (def.kind === 'grass' && (!f.grass || f.grass.endAt <= now)) f.grass = { startAt: now, endAt: now + sec(def.grow_sec) * 4, helpedBy: null };
    }
  }

  // ---------- 재화 ----------
  function pay(key, val) {
    if (!val) return;
    if ((P.cur[key] || 0) < val) fail('lack', { currency: key, need: val, have: P.cur[key] || 0 });
    P.cur[key] -= val;
  }
  function give(key, val) { P.cur[key] = (P.cur[key] || 0) + val; }
  function addItem(id, n) {
    const inv = D.inventory;
    if (!P.items[id] && Object.keys(P.items).filter(k => P.items[k] > 0).length >= inv.consumable_slot_max) fail('inven_full');
    const before = P.items[id] || 0;
    P.items[id] = Math.min(inv.consumable_stack_max, before + n);
    return P.items[id] - before;
  }
  function catAddExp(c, n) {
    c.exp += n;
    let up = false;
    for (;;) {
      const next = C.levels.find(l => l.lv === c.lv + 1);
      if (!next || c.exp < next.exp) break;
      c.lv = next.lv; c.maxHealth = next.max_health; c.maxSatiety = next.max_satiety; up = true;
    }
    return up;
  }
  function interiorRewards() {
    const score = R.interiorScore(T, P.furniture), got = [];
    T.cafe.interior_reward.forEach((r, i) => {
      if (score >= r.score && !P.interiorClaimed.includes(i)) { P.interiorClaimed.push(i); give(r.currency, r.value); got.push(r); }
    });
    return got;
  }

  // ---------- 찾기 ----------
  const furn = uid => P.furniture.find(f => f.uid === uid) || fail('no_furniture');
  const cat = uid => P.cats.find(c => c.uid === uid) || fail('no_cat');
  const defOf = f => F.items[f.id];
  const kindOf = f => defOf(f).kind;
  const need = (cond, code = 'not_ready') => { if (!cond) fail(code); };
  function occupied(f) {
    if (f.host) return true;
    if (f.bed) return true;
    if (f.floors && f.floors.some(Boolean)) return true;
    if (f.seat) return true;
    return false;
  }
  function inProgress(f) {
    if (occupied(f) || f.dirty || f.upg || f.build) return true;
    if (f.cart && f.cart.phase === 'refilling') return true;
    if (f.slots && f.slots.some(Boolean)) return true;
    if (f.grass) return true;
    return false;
  }
  function releaseRest(c) {
    if (c.state !== 'rest' || !c.where) return;
    const f = P.furniture.find(x => x.uid === c.where.furn);
    if (f) {
      if (f.floors) f.floors[c.where.slot] = null;
      if (f.seat) f.seat = null;
      if (f.bed) { f.bed = null; f.dirty = true; f.cleanEnd = clock() + sec(defOf(f).clean_sec); }
    }
    c.state = 'free'; c.where = null;
  }
  function comeback(c) { c.state = 'free'; c.runawayUntil = 0; c.intimacy = Math.max(c.intimacy, D.runaway.comeback_intimacy); c.schedules.runaway = 0; }

  // ---------- 시간 (하트비트 때 다시 맞춤, A08). 골드는 여기서 만들지 않습니다 ----------
  function tick(now) {
    const day = R.dayKey(now);
    if (P.social.day !== day) P.social = { day, helped: {}, coupons: 0, stamped: {}, stamps: 0 };
    const S = D.satiety, RW = D.runaway;
    for (const c of P.cats) {
      if (c.state === 'hotel' || c.state === 'runaway' || c.state === 'hunting') c.satAt = now;
      else {
        const steps = Math.floor((now - c.satAt) / sec(S.interval_sec));
        if (steps > 0) { c.satiety = Math.max(0, c.satiety - steps * S.decrease); c.satAt += steps * sec(S.interval_sec); }
      }
      if (c.state === 'free') {
        if (c.intimacy < RW.intimacy_condition) {
          if (!c.schedules.runaway) c.schedules.runaway = now; // 카운트 시작 (바로 지우지 않음)
          else if (now >= c.schedules.runaway + sec(RW.countdown_time)) { c.state = 'runaway'; c.runawayUntil = now + sec(RW.basic_comeback_time_sec); c.schedules.runaway = 0; }
        } else c.schedules.runaway = 0;
      } else if (c.state === 'runaway' && now >= c.runawayUntil) comeback(c);
    }
    // 이웃이 내 건조기 도움 요청을 받아 줌, 캣그라스에 물을 줌 (시험용 흉내)
    const delay = sec(SO.neighbor_help_delay_sec);
    for (const f of P.furniture) {
      if (f.slots && kindOf(f) === 'dryer') for (const s of f.slots) if (s && s.helpReq && !s.helpedBy && now >= s.helpReqAt + delay) s.helpedBy = pick(P.neighbors).nick;
      if (f.grass && f.grass.willHelp && !f.grass.helpedBy && now >= f.grass.startAt + delay) f.grass.helpedBy = pick(P.neighbors).nick;
    }
    if (P.part && now >= P.part.until) P.part = null;
    // 공사 끝난 가구: 점수·효과가 생기고 인테리어 보상 확인
    let built = false;
    for (const f of P.furniture) if (f.build && now >= f.build.endAt) { f.build = null; built = true; }
    if (built) interiorRewards();
    // 코인 시간 회복 (M05): 최대치까지만
    const MG = T.play.minigame, rec = sec(MG.coin_recover_sec);
    if (P.cur.coin >= MG.coin_max) P.coinAt = now;
    else {
      const steps = Math.floor((now - P.coinAt) / rec);
      if (steps > 0) {
        P.cur.coin = Math.min(MG.coin_max, P.cur.coin + steps);
        P.coinAt = P.cur.coin >= MG.coin_max ? now : P.coinAt + steps * rec;
      }
    }
    if (P.huntDaily.day !== day) P.huntDaily = { day, mouse: 0, thread: 0 };
    if (T.content.daily_goals && (!P.daily || P.daily.day !== day)) P.daily = newDaily(P, day);
    EX.tick(now);
  }
  const floorCount = () => P.cats.filter(c => c.state !== 'hotel').length;
  const cafeLv = () => R.cafeLevel(T, P.cur.cafeExp).lv;
  function payCoin(v) {
    const full = P.cur.coin >= T.play.minigame.coin_max;
    pay('coin', v);
    if (full) P.coinAt = clock();
  }
  function miniCat(cu) {
    const c = cat(cu);
    need(c.state === 'free' || c.state === 'rest' || c.state === 'hotel', 'state'); // 바닥 고양이와 호텔 고양이 (M01)
    return c;
  }
  // 지역 개방: 미션 종류와 값 (H01). 표에 없는 종류는 열지 않습니다
  function areaOpen(A) {
    const m = A.mission;
    if (m.type === 'cafe_level') return cafeLv() >= m.value;
    return false;
  }
  // 슬롯의 grade_power는 표시만 합니다. 보상에 곱하지 않고, sum_power 같은 합산도 만들지 않습니다 (H01).
  // health_ratio·satiety_ratio는 이 게임의 판정이며 등급 힘과 섞지 않습니다.
  function finishHunt(h, now) {
    const HU = T.play.hunt, A = HU.areas.find(a => a.id === h.area), st = A.stages[h.stage];
    const got = [];
    for (const r of st.reward) {
      const n = r.min + Math.floor(rnd() * (r.max - r.min + 1));
      if (n > 0) { give(r.key, n); got.push({ key: r.key, amount: n }); }
    }
    const c = P.cats.find(x => x.uid === h.cat);
    let hp = 0, sat = 0, sick = false;
    if (c) {
      // 건강과 포만을 비율로 깎음 (고정 수치 아님, 키가 따로)
      hp = Math.ceil(c.maxHealth * HU.health_ratio); sat = Math.ceil(c.maxSatiety * HU.satiety_ratio);
      c.health = Math.max(0, c.health - hp); c.satiety = Math.max(0, c.satiety - sat);
      sick = c.health <= 0; c.state = sick ? 'sick' : 'free'; c.where = null; c.satAt = now;
    }
    P.hunts = P.hunts.filter(x => x !== h);
    return { rewards: got, health: hp, satiety: sat, sick, cat: c?.uid };
  }

  // ---------- 요청 ----------
  const hasCounter = () => P.furniture.some(f => kindOf(f) === 'counter');
  const H_ = {
    'sync': () => ({}),

    // 가구 (E01, E02)
    'furn/buy': ({ id, x, y, dir }, now) => {
      const def = F.items[id];
      need(def && def.shop !== false, 'no_item');
      if (def.min_cafe_level) need(cafeLv() >= def.min_cafe_level, 'cafe_level'); // 카페 레벨 제한이 확인된 기능만
      const why = R.placeCheck(T, P, { id, x, y, dir }); if (why) fail('place', { reason: why });
      pay(def.currency, def.value);
      const f = makeFurn(P, id, x, y, dir); P.furniture.push(f);
      // 공사 시간이 있는 가구는 놓은 자리에서 지어짐 (끝나야 점수·효과가 생김)
      if (def.build_sec) { f.build = { startAt: now, endAt: now + sec(def.build_sec) }; return { uid: f.uid, build: def.build_sec, rewards: [] }; }
      return { uid: f.uid, rewards: interiorRewards() };
    },
    'goal/claim': ({ i }) => {
      const g = P.daily?.goals[i] || fail('no_goal'), d = goalDef(g);
      need(!g.done && (P.counters[g.type] || 0) - g.base >= d.need);
      const rw = T.content.daily_goals.reward; g.done = true; give(rw.currency, rw.value);
      return { reward: rw };
    },
    'goal/bonus': () => {
      need(P.daily && !P.daily.bonus && P.daily.goals.every(g => g.done));
      const rw = T.content.daily_goals.all_bonus; P.daily.bonus = true; give(rw.currency, rw.value);
      return { reward: rw };
    },
    'build/instant': ({ uid }, now) => {
      const f = furn(uid); need(f.build && now < f.build.endAt);
      pay('bangul', R.instantCost(T, 'build', f.build.endAt - now));
      f.build = null;
      return { uid, rewards: interiorRewards() };
    },
    'furn/move': ({ uid, x, y, dir }) => {
      const f = furn(uid);
      if (occupied(f) || f.build) fail('place', { reason: 'busy' });
      const why = R.placeCheck(T, P, { id: f.id, x, y, dir, ignoreUid: uid, floor: R.floorOf(f) }); if (why) fail('place', { reason: why });
      f.x = x; f.y = y; f.dir = dir ? 1 : 0;
      return {};
    },
    'furn/store': ({ uid }) => {
      const f = furn(uid);
      if (inProgress(f)) fail('place', { reason: 'busy' });
      need(P.storage.length < D.inventory.furniture_slot_max, 'storage_full');
      P.furniture = P.furniture.filter(x => x !== f);
      P.storage.push({ uid: f.uid, id: f.id });
      return {};
    },
    'furn/unstore': ({ uid, x, y, dir }) => {
      const s = P.storage.find(i => i.uid === uid) || fail('no_furniture');
      const why = R.placeCheck(T, P, { id: s.id, x, y, dir }); if (why) fail('place', { reason: why });
      P.storage = P.storage.filter(i => i !== s);
      const f = makeFurn(P, s.id, x, y, dir); f.uid = s.uid; P.uid--; P.furniture.push(f);
      return { uid: f.uid, rewards: interiorRewards() };
    },
    'furn/sell': ({ uid, from }) => {
      let id;
      if (from === 'storage') { const s = P.storage.find(i => i.uid === uid) || fail('no_furniture'); id = s.id; P.storage = P.storage.filter(i => i !== s); }
      else { const f = furn(uid); if (inProgress(f)) fail('place', { reason: 'busy' }); id = f.id; P.furniture = P.furniture.filter(x => x !== f); }
      const def = F.items[id];
      give(def.sell_currency, def.sell_value);
      return { currency: def.sell_currency, value: def.sell_value };
    },
    'furn/upgrade_start': ({ uid }, now) => {
      const f = furn(uid), u = defOf(f).upgrade;
      need(u, 'no_upgrade'); if (inProgress(f)) fail('place', { reason: 'busy' });
      pay(u.currency, u.value);
      f.upg = { startAt: now, endAt: now + sec(u.time_sec) };
      return {};
    },
    'furn/upgrade_done': ({ uid }, now) => {
      const f = furn(uid);
      need(f.upg && now >= f.upg.endAt);
      const next = F.items[defOf(f).upgrade.next];
      f.id = defOf(f).upgrade.next; f.upg = null;
      if (f.slots && next.slots > f.slots.length) f.slots.push(...new Array(next.slots - f.slots.length).fill(null));
      return { id: f.id, rewards: interiorRewards() };
    },
    'furn/upgrade_instant': ({ uid }, now) => {
      const f = furn(uid); need(f.upg && now < f.upg.endAt);
      pay('bangul', R.instantCost(T, 'upgrade', f.upg.endAt - now)); f.upg.endAt = now; return {};
    },

    // 테이블 접대 (F01), 손님 (P01)
    'host/start': ({ table, cat: cu }, now) => {
      const f = furn(table), def = defOf(f), c = cat(cu);
      need(def.kind === 'table' && !f.upg && !f.host && !f.dirty, 'busy');
      need(R.canHost(c), 'state');
      need(c.lv >= def.cat_lv_min && c.lv <= def.cat_lv_max, 'cat_level');
      const lack = R.conditionLack(c, H); if (lack.length) fail('condition', { lack });
      releaseRest(c);
      const G = T.people.guest;
      const look = { body: Math.floor(rnd() * G.body.length), face: Math.floor(rnd() * G.face.length), hair: Math.floor(rnd() * G.hair.length), cloth: Math.floor(rnd() * G.cloth.length) };
      const look2 = { body: Math.floor(rnd() * G.body.length), face: Math.floor(rnd() * G.face.length), hair: Math.floor(rnd() * G.hair.length), cloth: Math.floor(rnd() * G.cloth.length) };
      f.host = { cat: c.uid, guests: [look, look2], startAt: now, endAt: now + sec(H.host_time_sec), sales: 0, lastSaleAt: now };
      c.state = 'host'; c.where = { furn: f.uid }; c.floor = R.floorOf(f);
      return {};
    },
    'guest/sell': ({ table, cart }, now) => {
      const f = furn(table), k = furn(cart), kd = defOf(k);
      need(f.host && now < f.host.endAt, 'not_hosting');
      need(now >= f.host.lastSaleAt + sec(H.guest_sale_interval_sec));
      need(kd.kind === 'cart' && R.cartSellable(kd, k.cart, now), 'cart_empty');
      k.cart.stock--; f.host.sales++; f.host.lastSaleAt = now;
      give('gold', kd.sell_gold); give('cafeExp', kd.sell_exp);
      return { gold: kd.sell_gold, exp: kd.sell_exp };
    },
    'host/instant': ({ table }, now) => {
      const f = furn(table); need(f.host && now < f.host.endAt);
      pay('bangul', R.instantCost(T, 'host', f.host.endAt - now)); f.host.endAt = now; return {};
    },
    'host/end': ({ table }, now) => {
      const f = furn(table), def = defOf(f);
      need(f.host && now >= f.host.endAt);
      const c = P.cats.find(x => x.uid === f.host.cat);
      const count = Math.min(H.overtime_max_count, Math.floor((now - f.host.endAt) / sec(H.overtime_unit_sec)));
      const base = def.gold_fixed + def.gold_overtime * count;
      // 분위기 보너스 + 좋아하는 가구 보너스 (기본 수입에 % 더하기)
      const moodPct = R.moodGoldPct(T, R.interiorScore(T, P.furniture));
      const fav = c ? R.favNear(T, P.furniture, c, f) : null;
      const favPct = fav ? C.fav.gold_pct : 0;
      const bonus = Math.round(base * (moodPct + favPct) / 100);
      const gold = base + bonus;
      give('gold', gold); give('cafeExp', H.cafe_exp);
      let up = false, sick = false;
      if (c) {
        up = catAddExp(c, H.cat_exp);
        c.health = Math.max(0, c.health - H.health_cost);
        c.satiety = Math.max(0, c.satiety - H.satiety_cost);
        if (!fav) c.intimacy = Math.max(0, c.intimacy - H.intimacy_cost); // 좋아하는 가구 곁이면 친밀이 줄지 않음
        sick = c.health <= 0;
        c.state = sick ? 'sick' : 'free'; c.where = null;
      }
      f.host = null; f.dirty = true;
      return { gold, fixed: def.gold_fixed, overtime: def.gold_overtime * count, count, bonus, moodPct, fav: fav ? fav.id : null, favPct, catExp: H.cat_exp, cafeExp: H.cafe_exp, levelUp: up, sick, cat: c?.uid };
    },
    'table/clean': ({ table }) => { const f = furn(table); need(f.dirty); f.dirty = false; return {}; },

    // 진열대 (F02)
    'cart/refill': ({ uid }, now) => {
      const f = furn(uid), def = defOf(f), k = f.cart;
      need(def.kind === 'cart' && !f.upg && k.phase !== 'refilling', 'busy');
      if (R.cartExpired(def, k, now)) fail('expired');
      need(k.phase === 'none' || k.stock < def.unit, 'full');
      pay(def.refill_currency, def.refill_cost);
      k.phase = 'refilling'; k.refillEnd = now + sec(def.refill_sec);
      return {};
    },
    'cart/refill_done': ({ uid }, now) => {
      const f = furn(uid), def = defOf(f), k = f.cart;
      need(R.cartRefillEnded(k, now));
      k.phase = 'filled'; k.stock = def.unit; k.filledAt = now;
      return { stock: k.stock };
    },
    'cart/discard': ({ uid }, now) => {
      const f = furn(uid), def = defOf(f), k = f.cart;
      need(R.cartExpired(def, k, now)); k.stock = 0; return {};
    },
    'cart/instant': ({ uid }, now) => {
      const k = furn(uid).cart; need(k.phase === 'refilling' && now < k.refillEnd);
      pay('bangul', R.instantCost(T, 'cart_refill', k.refillEnd - now)); k.refillEnd = now; return {};
    },

    // 오븐 (F03), 건조기 (F04)
    'cook/start': ({ uid, slot, recipe }, now) => {
      const f = furn(uid), def = defOf(f);
      need((def.kind === 'oven' || def.kind === 'dryer') && !f.upg, 'busy');
      need(slot >= 0 && slot < f.slots.length && !f.slots[slot], 'busy');
      const r = def.recipes[recipe] || fail('no_recipe');
      pay(r.currency, r.cost);
      f.slots[slot] = { recipe, startAt: now, endAt: now + sec(r.time_sec), helpReq: false, helpReqAt: 0, helpedBy: null };
      return {};
    },
    'cook/done': ({ uid, slot }, now) => ({ items: [finishSlot(furn(uid), slot, now)] }),
    'cook/done_all': ({ uid }, now) => {
      const f = furn(uid), items = [];
      f.slots.forEach((s, i) => { if (s && now >= s.endAt) items.push(finishSlot(f, i, now)); });
      need(items.length);
      return { items };
    },
    'cook/instant': ({ uid, slot }, now) => {
      const f = furn(uid), s = f.slots[slot]; need(s && now < s.endAt);
      pay('bangul', R.instantCost(T, kindOf(f) === 'dryer' ? 'dry' : 'oven', s.endAt - now)); s.endAt = now; return {};
    },
    'dryer/help_req': ({ uid, slot }, now) => {
      const f = furn(uid), s = f.slots[slot];
      need(kindOf(f) === 'dryer' && s && now < s.endAt && !s.helpReq);
      s.helpReq = true; s.helpReqAt = now; return {};
    },

    // 캣그라스 (F05)
    'grass/start': ({ uid }, now) => {
      const f = furn(uid), def = defOf(f); need(def.kind === 'grass' && !f.grass, 'busy');
      pay(def.seed_currency, def.seed_cost);
      f.grass = { startAt: now, endAt: now + sec(def.grow_sec), helpedBy: null, willHelp: rnd() < 0.5 };
      return {};
    },
    'grass/harvest': ({ uid }, now) => {
      const f = furn(uid), def = defOf(f); need(f.grass && now >= f.grass.endAt);
      const amount = Math.floor(def.amount * (f.grass.helpedBy ? SO.catgrass_help_rate : 1));
      const got = addItem(def.item, amount);
      const helpedBy = f.grass.helpedBy; f.grass = null;
      return { items: [{ item: def.item, amount: got }], helpedBy };
    },
    'grass/instant': ({ uid }, now) => {
      const f = furn(uid); need(f.grass && now < f.grass.endAt);
      pay('bangul', R.instantCost(T, 'catgrass', f.grass.endAt - now)); f.grass.endAt = now; return {};
    },

    // 쉼터: 침대 (F06), 캣타워 (F07), 소파 (F08). 고양이 자동 예약으로 들어옵니다
    'rest/start': ({ uid, cat: cu, slot = 0 }, now) => {
      const f = furn(uid), def = defOf(f), c = cat(cu);
      need(R.canFindSeat(c), 'state');
      need(c.lv >= def.cat_lv_min && c.lv <= def.cat_lv_max, 'cat_level');
      need(!f.upg, 'busy');
      const occ = { cat: c.uid, startAt: now, endAt: now + sec(def.kind === 'bed' ? def.sleep_sec : def.recover_sec) };
      if (def.kind === 'bed') { need(!f.bed && !f.dirty, 'busy'); f.bed = occ; slot = 0; }
      else if (def.kind === 'tower') { need(slot >= 0 && slot < f.floors.length && !f.floors[slot], 'busy'); f.floors[slot] = occ; }
      else if (def.kind === 'sofa') { need(!f.seat, 'busy'); f.seat = occ; slot = 0; }
      else fail('no_rest');
      c.state = 'rest'; c.where = { furn: f.uid, slot }; c.schedules[def.kind] = now; c.floor = R.floorOf(f);
      return {};
    },
    'rest/end': ({ uid, slot = 0 }, now) => {
      const f = furn(uid), def = defOf(f);
      const occ = def.kind === 'bed' ? f.bed : def.kind === 'tower' ? f.floors[slot] : f.seat;
      need(occ && now >= occ.endAt);
      const c = P.cats.find(x => x.uid === occ.cat);
      let gain = 0;
      if (c) { const before = c.health; c.health = Math.min(c.maxHealth, c.health + def.recover_health); gain = c.health - before; c.state = 'free'; c.where = null; }
      if (def.kind === 'bed') { f.bed = null; f.dirty = true; f.cleanEnd = now + sec(def.clean_sec); }
      else if (def.kind === 'tower') f.floors[slot] = null; else f.seat = null;
      return { cat: c?.uid, health: gain };
    },
    'rest/cancel': ({ cat: cu }) => { const c = cat(cu); need(c.state === 'rest', 'state'); releaseRest(c); return {}; },
    'bed/clean_done': ({ uid }, now) => { const f = furn(uid); need(f.dirty && now >= f.cleanEnd); f.dirty = false; return {}; },
    'bed/clean_instant': ({ uid }, now) => {
      const f = furn(uid); need(f.dirty && now < f.cleanEnd);
      pay('bangul', R.instantCost(T, 'bed_clean', f.cleanEnd - now)); f.cleanEnd = now; return {};
    },

    // 고양이 (U01~U03), 가출 (R01, R02)
    'cat/feed': ({ cat: cu }) => {
      const c = cat(cu); need(R.onFloor(c), 'state'); need(c.satiety < c.maxSatiety, 'full');
      pay('catfood', 1);
      c.satiety = Math.min(c.maxSatiety, c.satiety + C.feed.catfood_satiety);
      return {};
    },
    'cat/feed_need': ({ cat: cu }) => {
      const c = cat(cu); need(R.onFloor(c), 'state');
      need((P.items[c.needSnack] || 0) > 0, 'no_snack');
      P.items[c.needSnack]--;
      if (P.items[c.needSnack] <= 0) delete P.items[c.needSnack];
      c.satiety = Math.min(c.maxSatiety, c.satiety + C.feed.need_snack_satiety);
      c.intimacy = Math.min(C.max_intimacy, c.intimacy + C.feed.need_snack_intimacy);
      c.needSnack = pick(C.need_snack_pool);
      return { needSnack: c.needSnack };
    },
    'cat/heal': ({ cat: cu }) => {
      const c = cat(cu); need(c.state === 'sick', 'state');
      pay('bangul', D.sick_heal_bangul);
      c.health = c.maxHealth; c.state = 'free';
      return {};
    },
    'cat/rename': ({ cat: cu, name }) => { const c = cat(cu), n = String(name || '').trim(); need(n, 'empty'); c.name = n; return {}; },
    'cat/intro': ({ cat: cu, intro }) => { cat(cu).intro = String(intro || '').trim(); return {}; },
    'runaway/detective': ({ cat: cu }) => {
      const c = cat(cu); need(c.state === 'runaway', 'state');
      pay('bangul', D.runaway.detective_bangul_value); comeback(c); return {};
    },

    // 직원 (P02), 아르바이트 (P03)
    'staff/pocket': (b, now) => {
      need(hasCounter(), 'no_counter'); need(now >= P.staff.pocketAt);
      const p = T.cafe.staff.pocket; give(p.currency, p.value); P.staff.pocketAt = now + sec(p.interval_sec);
      return { currency: p.currency, value: p.value };
    },
    'part/hire': ({ index }, now) => {
      need(hasCounter(), 'no_counter'); need(!P.part, 'busy');
      const h = T.cafe.staff.part_hire.find(x => x.index === index) || fail('no_item');
      pay(h.currency, h.value);
      P.part = { index, until: now + sec(h.work_sec), pocketAt: now + sec(T.cafe.staff.part_pocket.interval_sec) };
      return {};
    },
    'part/pocket': (b, now) => {
      need(P.part && now >= P.part.pocketAt);
      const p = T.cafe.staff.part_pocket; give(p.currency, p.value); P.part.pocketAt = now + sec(p.interval_sec);
      return { currency: p.currency, value: p.value };
    },

    // 확장 (S03, S04)
    'expand/start': (b, now) => {
      need(!P.expanding, 'busy');
      const next = T.cafe.expand[P.expand + 1] || fail('max');
      pay(next.currency, next.value);
      P.expanding = { step: P.expand + 1, startAt: now, endAt: now + sec(next.time_sec) };
      return {};
    },
    'expand/done': (b, now) => {
      need(P.expanding && now >= P.expanding.endAt);
      P.expand = P.expanding.step; P.expanding = null; return { step: P.expand };
    },
    'expand/instant': (b, now) => {
      need(P.expanding && now < P.expanding.endAt);
      pay('bangul', R.instantCost(T, 'expand', P.expanding.endAt - now)); P.expanding.endAt = now; return {};
    },

    // 친구 (O01, O02)
    'friend/list': () => ({ friends: P.neighbors.map(n => ({ fid: n.fid, nick: n.nick, intro: n.intro, helped: P.social.helped[n.fid] || 0 })) }),
    'friend/visit': ({ fid }, now) => {
      const n = P.neighbors.find(x => x.fid === fid) || fail('no_friend');
      refreshNeighbor(n, now);
      return { cafe: clone(n) };
    },
    'friend/help_dryer': ({ fid, uid, slot }, now) => {
      const n = P.neighbors.find(x => x.fid === fid) || fail('no_friend');
      const f = n.furniture.find(x => x.uid === uid) || fail('no_furniture'); const s = f.slots?.[slot];
      need(s && s.helpReq && !s.helpedBy && now < s.endAt);
      helpCount(fid);
      s.helpedBy = P.nick;
      return { coupon: helperCoupon(SO.helper_coupon), cafe: clone(n) };
    },
    'friend/help_grass': ({ fid, uid }, now) => {
      const n = P.neighbors.find(x => x.fid === fid) || fail('no_friend');
      const f = n.furniture.find(x => x.uid === uid) || fail('no_furniture');
      need(f.grass && !f.grass.helpedBy && now < f.grass.endAt);
      helpCount(fid);
      f.grass.helpedBy = P.nick;
      return { coupon: helperCoupon(SO.helper_coupon), cafe: clone(n) };
    },
    'friend/stamp': ({ fid }) => {
      const n = P.neighbors.find(x => x.fid === fid) || fail('no_friend');
      need(n.furniture.some(f => F.items[f.id].kind === 'counter'), 'no_counter');
      need(!P.social.stamped[fid], 'done_today');
      need(P.social.stamps < SO.stamp_daily_charge, 'daily_max');
      need(P.cur.stamp < SO.stamp_max, 'max');
      P.social.stamped[fid] = true; P.social.stamps++; give('stamp', 1);
      return {};
    },
    'heart/charge': () => { const h = SO.heart_charge; pay(h.currency, h.value); give('heart', h.amount); return { amount: h.amount }; },
    'othercafe/visit': (b, now) => ({ cafe: makeOtherCafe(now) }),

    // 펫샵 (U07)
    'petshop/list': (b, now) => { if (!P.petshop || now >= P.petshop.until) rollPetshop(now); return {}; },
    'petshop/refresh': (b, now) => { const r = C.petshop.refresh; pay(r.currency, r.value); rollPetshop(now); return {}; },
    'petshop/buy': ({ slot }, now) => {
      need(P.petshop && now < P.petshop.until, 'expired');
      const o = P.petshop.list[slot] || fail('sold');
      need(floorCount() < R.stepOf(T, P).max_cat, 'cat_full');
      const price = C.petshop.price_by_grade[o.grade];
      pay(price.currency, price.value);
      const c = makeCat(P, o, now); P.cats.push(c);
      P.petshop.list[slot] = null;
      return { cat: clone(c) };
    },

    // 테마 (S06), 상점
    'theme/price': ({ id }) => {
      const t = T.cafe.themes.find(x => x.id === id) || fail('no_item');
      return { currency: t.currency, value: t.value, owned: P.themes.includes(id) };
    },
    'theme/buy': ({ id }) => {
      const t = T.cafe.themes.find(x => x.id === id) || fail('no_item');
      need(!P.themes.includes(id), 'owned');
      need(P.storage.length + t.items.length <= D.inventory.furniture_slot_max, 'storage_full');
      pay(t.currency, t.value);
      for (const it of t.items) P.storage.push({ uid: P.uid++, id: it.id });
      P.themes.push(id);
      return { count: t.items.length };
    },
    'shop/catfood': ({ index }) => {
      const p = D.catfood_packs[index] || fail('no_item');
      pay(p.currency, p.value); give('catfood', p.amount); return { amount: p.amount };
    },

    // 호텔 (U04). 호텔 고양이는 카페 바닥 자동 행동에 넣지 않습니다
    'hotel/in': ({ cat: cu }) => {
      const c = cat(cu); need(c.state === 'free' || c.state === 'rest', 'state');
      need(P.cats.filter(x => x.state === 'hotel').length < P.hotel.slots, 'hotel_full');
      releaseRest(c); c.state = 'hotel'; c.where = null; c.schedules.runaway = 0;
      return {};
    },
    'hotel/out': ({ cat: cu }, now) => {
      const c = cat(cu); need(c.state === 'hotel', 'state');
      need(floorCount() < R.stepOf(T, P).max_cat, 'cat_full');
      c.state = 'free'; c.satAt = now; return {};
    },
    'hotel/upgrade': () => {
      const u = T.play.hotel.upgrades[P.hotel.upg] || fail('max');
      pay(u.currency, u.value); P.hotel.slots += u.add; P.hotel.upg++;
      return { slots: P.hotel.slots };
    },
    'hotel/care': ({ cat: cu }, now) => {
      const c = cat(cu), K = T.play.hotel.care; need(c.state === 'hotel', 'state');
      need(now >= (c.careAt || 0));
      const h0 = c.health, s0 = c.satiety;
      c.health = Math.min(c.maxHealth, c.health + K.health); c.satiety = Math.min(c.maxSatiety, c.satiety + K.satiety);
      c.careAt = now + sec(K.cooldown_sec);
      return { health: c.health - h0, satiety: c.satiety - s0 };
    },

    // 미니게임 (M02~M05). 비용은 코인, 카페 밥과 다른 요청
    'mini/pet': ({ cat: cu }) => {
      const c = miniCat(cu), M = T.play.minigame.pet;
      payCoin(M.coin);
      const i0 = c.intimacy; c.intimacy = Math.min(C.max_intimacy, c.intimacy + M.intimacy);
      const up = catAddExp(c, M.cat_exp);
      return { effect: Math.floor(rnd() * M.effects.length), intimacy: c.intimacy - i0, levelUp: up };
    },
    'mini/play': ({ cat: cu, toy }) => {
      const c = miniCat(cu), M = T.play.minigame.play;
      const t = M.toys.find(x => x.index === toy) || fail('no_item');
      payCoin(M.coin);
      // 장난감별 친밀과 놀이 회복 친밀은 따로 있는 값이라 둘 다 더합니다
      const i0 = c.intimacy; c.intimacy = Math.min(C.max_intimacy, c.intimacy + t.intimacy + M.recover_intimacy);
      const up = catAddExp(c, M.cat_exp);
      return { effect: Math.floor(rnd() * M.effects.length), intimacy: c.intimacy - i0, levelUp: up };
    },
    'mini/feed': ({ cat: cu }) => {
      const c = miniCat(cu), M = T.play.minigame.feed;
      need(c.satiety < c.maxSatiety, 'full');
      payCoin(M.coin);
      const s0 = c.satiety; c.satiety = Math.min(c.maxSatiety, c.satiety + M.satiety);
      c.intimacy = Math.min(C.max_intimacy, c.intimacy + M.intimacy);
      return { satiety: c.satiety - s0 };
    },
    'coin/charge': () => {
      const h = T.play.minigame.coin_charge; pay(h.currency, h.value); give('coin', h.amount); return { amount: h.amount };
    },

    // 사냥 (H01~H03)
    'hunt/start': ({ area, stage, slot, cat: cu }, now) => {
      const HU = T.play.hunt;
      need(cafeLv() >= HU.min_cafe_level, 'cafe_level');
      const A = HU.areas.find(a => a.id === area) || fail('no_area');
      need(areaOpen(A), 'locked');
      const st = A.stages[stage] || fail('no_area'), sl = st.slots[slot] || fail('no_area');
      need(!P.hunts.some(h => h.area === area && h.stage === stage && h.slot === slot), 'busy');
      const c = cat(cu); need(c.state === 'free' || c.state === 'rest', 'state');
      need(c.lv <= sl.max_lv, 'cat_level');
      releaseRest(c); c.state = 'hunting'; c.where = null;
      const h = { id: P.uid++, area, stage, slot, cat: c.uid, startAt: now, endAt: now + sec(st.time_sec) };
      P.hunts.push(h);
      return { id: h.id };
    },
    'hunt/end': ({ id }, now) => {
      const h = P.hunts.find(x => x.id === id) || fail('no_hunt');
      need(now >= h.endAt);
      return finishHunt(h, now);
    },
    'hunt/instant': ({ id }, now) => {
      const h = P.hunts.find(x => x.id === id) || fail('no_hunt');
      need(now < h.endAt);
      pay('bangul', R.instantCost(T, 'hunt', h.endAt - now));
      return finishHunt(h, now);
    },
    'hunt/daily_buy': ({ kind }) => {
      const b = T.play.hunt.daily_box[kind] || fail('no_item');
      need(P.huntDaily[kind] < b.limit, 'daily_max'); // 쥐와 실은 횟수가 따로
      pay(b.currency, b.value); P.huntDaily[kind]++;
      give(kind === 'mouse' ? 'mouse' : b.key, b.amount);
      return { key: kind === 'mouse' ? 'mouse' : b.key, amount: b.amount };
    },
    // 실 조합 (H03): 요청은 조합 인덱스와 횟수만. 재료를 빼고 표의 결과를 준 뒤 바뀐 잔액을 돌려줌
    'craft/make': ({ index, times }) => {
      const rc = T.craft?.recipes?.find(x => x.index === index) || fail('no_item');
      need(Number.isInteger(times) && times >= 1, 'no_item');
      need(R.craftCheck(P.cur, rc, times), 'lack_material');
      need(rc.result_kind === 'currency' && R.CUR[rc.result_value], 'no_item');
      const used = [];
      for (const s of rc.slots || []) {
        if (!s.count) continue;
        const k = R.THREAD_MATERIAL[s.material];
        P.cur[k] -= times * s.count; used.push({ key: k, amount: times * s.count });
      }
      give(rc.result_value, rc.result_count * times);
      return { used, result: { key: rc.result_value, amount: rc.result_count * times } };
    },

    // 출석 (Q05). 도장(C15)과 다른 시스템
    'attend/claim': (b, now) => {
      const day = R.dayKey(now), rows = T.play.attendance;
      need(P.attend.last !== day, 'done_today');
      const row = rows[P.attend.count % rows.length];
      give(row.item, row.amount);
      P.attend.count++; P.attend.last = day;
      return { row };
    },
  };

  function finishSlot(f, slot, now) {
    const s = f.slots[slot], def = defOf(f);
    need(s && now >= s.endAt);
    const r = def.recipes[s.recipe];
    const rate = def.kind === 'dryer' && s.helpedBy ? SO.dryer_help_rate : 1;
    const got = addItem(r.item, Math.floor(r.amount * rate));
    f.slots[slot] = null;
    return { item: r.item, amount: got, helpedBy: s.helpedBy };
  }
  function helpCount(fid) {
    const n = P.social.helped[fid] || 0;
    need(n < SO.help_per_friend_daily, 'help_max');
    P.social.helped[fid] = n + 1;
  }
  function helperCoupon(v) {
    const room = Math.max(0, SO.daily_coupon_max - P.social.coupons);
    const g = Math.min(room, v);
    P.social.coupons += g; give('coupon', g);
    return g;
  }
  function rollPetshop(now) {
    // 분위기가 높을수록 ★2 이상 비중이 커짐 (cafe.json mood.rare)
    const mul = R.moodRareMul(T, R.interiorScore(T, P.furniture));
    const w = Object.fromEntries(Object.entries(C.petshop.grade_weight).map(([g, v]) => [g, +g >= 2 ? v * mul : v]));
    const PS = C.petshop, total = Object.values(w).reduce((a, b) => a + b, 0);
    const list = [];
    for (let i = 0; i < PS.display_count; i++) {
      let r = rnd() * total, grade = 1;
      for (const [g, v] of Object.entries(w)) { r -= v; if (r <= 0) { grade = +g; break; } }
      const breed = Math.floor(rnd() * C.breeds.length), variation = Math.floor(rnd() * C.variations.length);
      list.push({ breed, variation, grade, gender: pick(['f', 'm']), color: pick(C.breeds[breed].look), pattern: C.variations[variation].pattern, eye: Math.floor(rnd() * 4) });
    }
    P.petshop = { until: now + sec(PS.display_sec), list };
  }
  function makeOtherCafe(now) {
    const t = pick(T.cafe.themes);
    const n = { fid: 'other', nick: '지나가다 들른 카페', expand: 1, uid: 1, furniture: [], cats: [] };
    for (const it of t.items) n.furniture.push(makeFurn(n, it.id, it.x + 1, it.y + 1, it.dir));
    for (const [id, x, y] of [['table_round', 5, 5], ['tower_basic', 6, 1], ['sofa_one', 1, 6], ['bed_basket', 3, 6]]) n.furniture.push(makeFurn(n, id, x, y, 0));
    for (let i = 0; i < 3; i++) { const c = makeCat({ uid: 0, cats: n.cats }, {}, now); c.uid = 2000 + i; n.cats.push(c); }
    return n;
  }

  // ---------- 새 기능 (server2.js) ----------
  const X = {
    get P() { return P; }, T, R, D, C, F, SO, H_,
    sec, rnd, pick, clock, fail, need, pay, give, addItem, catAddExp, makeCat, makeFurn, furn, cat, defOf, releaseRest,
    floorCount: () => floorCount(), cafeLv: () => cafeLv(), helpCount: fid => helpCount(fid), helperCoupon: v => helperCoupon(v), comeback: c => comeback(c), clone,
  };
  const EX = extraHandlers(X);
  Object.assign(H_, EX.handlers);

  // ---------- 바깥 ----------
  function snapshot(now) { const s = clone(P); delete s.neighbors; s.serverNow = now; return s; }
  function request(name, body = {}) {
    const fn = H_[name];
    if (!fn) return { ok: false, err: 'no_api', player: snapshot(clock()) };
    const now = clock();
    tick(now);
    const before = JSON.stringify(P);
    try {
      const data = fn(body, now) || {};
      // 미션 집계: 성공한 요청 이름별 횟수 (튜토리얼 요청은 본래 이름으로도 셈)
      const base = TUT_BASE[name] || name;
      P.counters[base] = (P.counters[base] || 0) + 1;
      EX.after(name);
      const dexNew = dexUpdate(P);
      if (dexNew.length) data.dexNew = dexNew;
      persist();
      return { ok: true, data, player: snapshot(now) };
    } catch (e) {
      if (!(e instanceof Fail)) throw e;
      P = JSON.parse(before); // 실패한 요청은 반영하지 않음
      return { ok: false, err: e.code, extra: e.extra, player: snapshot(now) };
    }
  }
  function reset() { P = fresh(clock()); persist(); }

  P = loadSaved() || fresh(clock());
  if (!P.neighbors) P.neighbors = makeNeighbors(P, clock());
  ensurePlay(P, clock());
  persist();
  return { request, reset, _peek: () => P };
}
