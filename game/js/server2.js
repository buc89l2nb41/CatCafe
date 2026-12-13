// 2차 서버의 나머지 기능 (DOM 없음). server.js 가 X(공용 도구)를 넘겨 줍니다.
// 계정(A03·A04 로컬), 튜토리얼(G01), 층(S02), 벽(S08), 랜드마크(F14), 선물상자(F15), 교배·새끼(B01·B02·F16),
// 길고양이 밥그릇·퀴즈(B03), 간식 트럭(T01·F17), 판매원(B05), 코스튬(K01), 승급·환생(M06),
// 퀘스트·기간 퀘스트·챌린지·빙고(Q01~Q04), 가출 도움(R02)
import * as R from './rules.js';

// 튜토리얼 전용 요청 → 일반 요청 이름 (집계와 화면 연결용)
export const TUT_BASE = {
  'tut/cart_refill': 'cart/refill', 'tut/cart_refill_done': 'cart/refill_done', 'tut/host_start': 'host/start',
  'tut/guest_sell': 'guest/sell', 'tut/staff_pocket': 'staff/pocket', 'tut/feed': 'cat/feed', 'tut/grass_start': 'grass/start',
  'tut/mini_pet': 'mini/pet', 'tut/cat_rename': 'cat/rename', 'tut/catfood': 'shop/catfood',
};
export const TUT_ROUTE = Object.fromEntries(Object.entries(TUT_BASE).map(([a, b]) => [b, a]));

// 닉네임 검사: 혼자 하는 게임이라 중복·금지어·글자 종류·길이는 따지지 않음. 비어 있지만 않으면 됨
export function nickProblem(nick) {
  const n = String(nick ?? '').trim();
  if (!n) return 'nick_length';
  return null;
}

export function extraHandlers(X) {
  const { T, sec, rnd, pick, fail, need, pay, give } = X;
  const K = T.content, C = T.cats, SO = T.social;
  const day = now => R.dayKey(now);
  const prog = (p, type, base) => Math.max(0, (p.counters[type] || 0) - (base || 0));
  const maxLv = () => C.levels[C.levels.length - 1].lv;
  const neighbor = fid => X.P.neighbors.find(n => n.fid === fid) || fail('no_friend');
  const kitAt = (p, uid) => { const f = X.furn(uid); need(X.defOf(f).kind === 'cushion', 'no_furniture'); return f; };
  const bowlLv = f => K.bowl_levels.find(l => l.lv === f.bowl.lv) || K.bowl_levels[0];
  const myBowl = uid => { const f = X.furn(uid); need(X.defOf(f).kind === 'bowl', 'no_furniture'); return f; };
  const hasKind = (p, k) => p.furniture.some(f => X.defOf(f).kind === k);

  // ---------- 저장 칸 ----------
  function newBingo(p) {
    const pool = [...K.bingo.pool], cells = [];
    for (let i = 0; i < 9; i++) { const j = Math.floor(rnd() * pool.length); const m = pool.splice(j, 1)[0]; cells.push({ ...m, base: p.counters[m.type] || 0, claimed: false }); }
    return { cells, lines: [] };
  }
  function questBases(p) {
    const st = K.quests[p.quest.stage];
    p.quest.base = {};
    if (st) for (const m of st.missions) p.quest.base[m.id] = p.counters[m.type] || 0;
  }
  function chalBase(p, list, s) { const m = list[s.idx]; s.base = m ? (p.counters[m.type] || 0) : 0; }
  function neighborExtras(p, now) {
    const add = { n1: [['giftbox', 5, 6], ['stray_bowl', 2, 6], ['truck_sign', 6, 3]], n2: [['giftbox', 6, 6], ['truck_sign', 4, 2]] };
    for (const n of p.neighbors || []) {
      for (const [id, x, y] of add[n.fid] || []) if (!n.furniture.some(f => f.id === id)) n.furniture.push(X.makeFurn(n, id, x, y, 0));
      if (n.fid === 'n2' && n.cats[0] && n.cats[0].costume == null) { n.cats[0].costume = 1; n.cats[0].costumeGauge = 0; }
    }
    void now;
  }
  function ensure(st, now) {
    if (!st.curFloor) st.curFloor = 1;
    if (!st.floorsOpen) st.floorsOpen = 1;
    if (!st.walls) st.walls = [];
    if (st.account === undefined) st.account = null;
    if (!st.tutorial) st.tutorial = { step: 0, done: (st.cur.cafeExp || 0) > 0 || Object.keys(st.counters || {}).length > 0 };
    if (!st.kittens) st.kittens = [];
    if (!st.breeds) st.breeds = [];
    if (!st.truck) st.truck = { phase: 'cool', until: now + sec(K.truck.cool_sec), need: null, filled: 0, helpPending: 0 };
    if (!st.seller) st.seller = { phase: 'away', until: now + sec(K.seller.visit_cool_sec) };
    if (st.sellCount == null) st.sellCount = 0;
    if (st.costumeBox == null) st.costumeBox = 0;
    if (st.costumeGiftTotal == null) st.costumeGiftTotal = 0;
    if (!st.quest) { st.quest = { stage: 0, base: {}, done: [] }; questBases(st); }
    if (!st.equest) { st.equest = { base: {}, done: [] }; for (const m of K.event_quests.missions) st.equest.base[m.id] = st.counters[m.type] || 0; }
    if (!st.chal) { st.chal = { idx: 0, base: 0 }; chalBase(st, K.challenge, st.chal); }
    if (!st.dchal) { st.dchal = { day: day(now), idx: 0, base: 0 }; chalBase(st, K.daily_challenge, st.dchal); }
    if (!st.bingo) st.bingo = newBingo(st);
    if (!st.social.gifted) st.social.gifted = {};
    if (st.runawayHelps == null) st.runawayHelps = { day: day(now), n: 0 };
    neighborExtras(st, now);
  }

  // ---------- 시간 ----------
  function tick(now) {
    const p = X.P, d = day(now);
    if (!p.social.gifted) p.social.gifted = {};
    if (p.dchal.day !== d) { p.dchal = { day: d, idx: 0, base: 0 }; chalBase(p, K.daily_challenge, p.dchal); }
    if (p.runawayHelps.day !== d) p.runawayHelps = { day: d, n: 0 };
    // 간식 트럭: 쿨타임 → 머무름 (간판과 카페 레벨이 있을 때)
    const TR = K.truck, t = p.truck;
    if (t.phase === 'cool' && now >= t.until && hasKind(p, 'truck_sign') && X.cafeLv() >= TR.min_cafe_level) {
      Object.assign(t, { phase: 'stay', until: now + sec(TR.stay_sec), need: { item: pick(TR.need_pool), count: TR.need_count }, filled: 0 });
    } else if (t.phase === 'stay' && now >= t.until) Object.assign(t, { phase: 'cool', until: now + sec(TR.cool_sec), need: null, filled: 0 });
    // 판매원
    const SE = K.seller, s = p.seller;
    if (s.phase === 'away' && now >= s.until && X.cafeLv() >= SE.min_cafe_level) Object.assign(s, { phase: 'stay', until: now + sec(SE.stay_sec) });
    else if (s.phase === 'stay' && now >= s.until) Object.assign(s, { phase: 'away', until: now + sec(SE.visit_cool_sec) });
    // 가출 도움: 친구가 데려옴 / 코스튬: 이웃 도움 게이지 (시험용 흉내)
    const delay = sec(SO.neighbor_help_delay_sec);
    for (const c of p.cats) {
      if (c.state === 'runaway' && c.runawayHelpAt && now >= c.runawayHelpAt) { X.comeback(c); c.runawayHelpAt = 0; }
      if (c.state === 'burning') {
        c.costumeGauge = c.costumeGauge || 0; c.giftGot = c.giftGot || 0;
        const n = Math.floor((now - c.burnStart) / delay);
        while (c.costumeGauge < Math.min(n, SO.costume_help_max)) {
          c.costumeGauge++;
          if (c.giftGot < SO.costume_gift_max && p.costumeGiftTotal < SO.costume_gift_limit) { c.giftGot++; p.costumeGiftTotal++; give('catfood', 1); }
        }
      }
    }
  }

  // 튜토리얼 진행: 기다리는 요청이 성공하면 다음 단계
  function after(name) {
    const p = X.P, tu = p.tutorial;
    if (!tu || tu.done) return;
    const step = K.tutorial[tu.step];
    if (step && step.wait && (step.wait === name || step.wait === TUT_BASE[name] || TUT_BASE[step.wait] === name)) { tu.step++; if (tu.step >= K.tutorial.length) tu.done = true; }
  }
  const inTut = () => need(X.P.tutorial && !X.P.tutorial.done, 'not_tutorial');
  const H = X.H_;

  // ---------- 미션 공통 ----------
  function missionReward(p, list, state, id, now) {
    const m = list.find(x => x.id === id) || fail('no_mission');
    need(!state.done.includes(id), 'done');
    need(prog(p, m.type, state.base[id]) >= m.need);
    state.done.push(id); give('gold', m.gold); give('cafeExp', m.exp);
    void now;
    return { gold: m.gold, exp: m.exp };
  }
  function missionSkip(p, list, state, id) {
    const m = list.find(x => x.id === id) || fail('no_mission');
    need(!state.done.includes(id), 'done');
    need(prog(p, m.type, state.base[id]) < m.need, 'full');
    pay('bangul', m.skip_bangul);
    state.base[id] = (p.counters[m.type] || 0) - m.need; // 다 한 것으로 (보상은 따로 받기)
    return {};
  }
  function chalReward(p, list, s) {
    const m = list[s.idx] || fail('done');
    need(prog(p, m.type, s.base) >= m.need);
    give(m.reward.currency, m.reward.value);
    s.idx++; chalBase(p, list, s);
    return { reward: m.reward };
  }
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

  const handlers = {
    // ---------- 계정 (A03, A05): 이 브라우저 안에서만. 약관 동의(A04)는 이 게임에서 뺌 ----------
    'account/nick_check': ({ nick }) => { const why = nickProblem(nick); if (why) fail(why); return { ok: true }; },
    'account/create': ({ nick }, now) => {
      need(!X.P.account, 'done');
      const why = nickProblem(nick); if (why) fail(why);
      nick = String(nick).trim();
      X.P.account = { nick, intro: '', created: now }; X.P.nick = nick;
      return {};
    },
    'account/intro': ({ intro }) => { need(X.P.account, 'no_account'); X.P.account.intro = String(intro || '').trim(); return {}; },

    // ---------- 튜토리얼 (G01) ----------
    'tutorial/next': () => {
      inTut(); const tu = X.P.tutorial, step = K.tutorial[tu.step];
      need(!step?.wait, 'wait');
      tu.step++; if (tu.step >= K.tutorial.length) tu.done = true;
      return { step: tu.step };
    },
    'tutorial/skip': () => { inTut(); X.P.tutorial.done = true; return {}; },
    'tut/cart_refill': ({ uid }, now) => {
      inTut(); const f = X.furn(uid), k = f.cart; need(k && k.phase !== 'refilling', 'busy');
      k.phase = 'refilling'; k.refillEnd = now; return {}; // 튜토리얼: 비용 없이 바로 채움
    },
    'tut/cart_refill_done': (b, now) => { inTut(); return H['cart/refill_done'](b, now); },
    'tut/host_start': (b, now) => {
      inTut(); const r = H['host/start'](b, now), f = X.furn(b.table);
      f.host.endAt = now + sec(15); f.host.lastSaleAt = now - sec(T.host.guest_sale_interval_sec);
      return r;
    },
    'tut/guest_sell': (b, now) => { inTut(); const f = X.furn(b.table); if (f.host) f.host.lastSaleAt = 0; return H['guest/sell'](b, now); },
    'tut/staff_pocket': (b, now) => { inTut(); X.P.staff.pocketAt = now; return H['staff/pocket'](b, now); },
    'tut/feed': (b, now) => {
      inTut(); const c = X.cat(b.cat);
      if (c.satiety >= c.maxSatiety) c.satiety = Math.max(0, c.maxSatiety - C.feed.catfood_satiety);
      give('catfood', 1); return H['cat/feed'](b, now);
    },
    'tut/grass_start': (b, now) => {
      inTut(); const f = X.furn(b.uid), d = X.defOf(f);
      give(d.seed_currency, d.seed_cost); const r = H['grass/start'](b, now); f.grass.endAt = now + sec(5); return r;
    },
    'tut/mini_pet': (b, now) => { inTut(); give('coin', T.play.minigame.pet.coin); return H['mini/pet'](b, now); },
    'tut/cat_rename': (b, now) => { inTut(); return H['cat/rename'](b, now); },
    'tut/catfood': ({ index = 0 }) => { inTut(); const pk = T.default.catfood_packs[index] || fail('no_item'); give('catfood', pk.amount); return { amount: pk.amount }; },

    // ---------- 층 (S02) ----------
    'floor/open': ({ floor }) => {
      const p = X.P, o = K.floors.open.find(x => x.floor === floor) || fail('no_item');
      need(p.floorsOpen === floor - 1, 'max');
      need(X.cafeLv() >= o.min_cafe_level, 'cafe_level');
      pay(o.currency, o.value); p.floorsOpen = floor;
      return { floor };
    },
    'floor/change': ({ floor }) => { const p = X.P; need(floor >= 1 && floor <= p.floorsOpen, 'locked'); p.curFloor = floor; return { floor }; },
    'cat/floor': ({ cat: cu, floor }) => {
      const p = X.P, c = X.cat(cu); need(floor >= 1 && floor <= p.floorsOpen, 'locked');
      need(c.state === 'free' || c.state === 'sick', 'state'); c.floor = floor; return {};
    },

    // ---------- 벽 (S08): 바닥과 다른 격자, 점수 없음 ----------
    'wall/buy': ({ id, face, pos }) => {
      const p = X.P, d = K.walls.items[id] || fail('no_item');
      wallCheck(p, face, pos, null);
      pay(d.currency, d.value);
      const w = { uid: p.uid++, id, face, pos, floor: p.curFloor };
      p.walls.push(w); return { uid: w.uid };
    },
    'wall/move': ({ uid, face, pos }) => {
      const p = X.P, w = p.walls.find(x => x.uid === uid) || fail('no_furniture');
      wallCheck(p, face, pos, uid); w.face = face; w.pos = pos; return {};
    },
    'wall/sell': ({ uid }) => {
      const p = X.P, w = p.walls.find(x => x.uid === uid) || fail('no_furniture'), d = K.walls.items[w.id];
      p.walls = p.walls.filter(x => x !== w); give(d.sell_currency, d.sell_value);
      return { currency: d.sell_currency, value: d.sell_value };
    },

    // ---------- 랜드마크 (F14): 내 카페에서만 ----------
    'landmark/reward': ({ uid }, now) => {
      const f = X.furn(uid), d = X.defOf(f); need(d.kind === 'landmark' && f.lm, 'no_furniture');
      need(f.lm.left > 0, 'max'); need(now >= f.lm.readyAt);
      for (const r of d.reward) give(r.currency, r.value);
      f.lm.left--; f.lm.readyAt = now + sec(d.wait_sec);
      return { values: d.reward, left: f.lm.left };
    },

    // ---------- 선물상자 (F15): 친구 카페에서 받기 ----------
    'friend/giftbox': ({ fid, uid }) => {
      const p = X.P, n = neighbor(fid), f = n.furniture.find(x => x.uid === uid) || fail('no_furniture');
      const d = X.F.items[f.id]; need(d.kind === 'giftbox', 'no_furniture');
      const key = `${fid}:${uid}`; need(!p.social.gifted[key], 'done_today');
      const g = K.giftbox_grades.find(x => x.grade === d.grade) || K.giftbox_grades[0];
      p.social.gifted[key] = true; give(g.reward.currency, g.reward.value);
      return { grade: g, reward: g.reward };
    },

    // ---------- 교배 (B01): 친구에게 보내는 요청 ----------
    'breed/request': ({ cat: cu, fid, partner }, now) => {
      const p = X.P, c = X.cat(cu), n = neighbor(fid);
      const pc = n.cats.find(x => x.uid === partner) || fail('no_cat');
      need(c.state === 'free' || c.state === 'rest', 'state'); need(c.breedLeft > 0, 'max');
      X.releaseRest(c); c.state = 'breeding'; c.breedState = 'wait'; c.where = null;
      const b = { id: p.uid++, cat: c.uid, fid, partner: pc.uid, partnerLook: { breed: pc.breed, variation: pc.variation, color: pc.color, grade: pc.grade }, endAt: now + sec(SO.breed_wait_sec) };
      p.breeds.push(b); return { id: b.id };
    },
    'breed/done': ({ id }, now) => {
      const p = X.P, b = p.breeds.find(x => x.id === id) || fail('no_breed');
      need(now >= b.endAt); need(p.kittens.length < K.breed.slot_max, 'kitten_full');
      const c = p.cats.find(x => x.uid === b.cat);
      const from = rnd() < 0.5 && c ? c : b.partnerLook;
      const k = { uid: p.uid++, breed: from.breed, variation: from.variation, color: from.color, pattern: C.variations[from.variation].pattern, eye: Math.floor(rnd() * 4), grade: c ? c.nextGrade : 1, step: 0, phase: 'idle', until: 0, name: K.breed.kitten_name };
      p.kittens.push(k);
      if (c) { c.state = 'free'; c.breedLeft--; c.breedState = 'done'; }
      p.breedMark = now; // 침대의 교배 완료 표시
      p.breeds = p.breeds.filter(x => x !== b);
      return { kitten: k };
    },

    // ---------- 새끼 (B02, F16) ----------
    'kitten/place': ({ kitten, uid }) => {
      const p = X.P, f = kitAt(p, uid); need(!f.kitten, 'busy');
      const k = p.kittens.find(x => x.uid === kitten) || fail('no_cat');
      p.kittens = p.kittens.filter(x => x !== k); f.kitten = k; return {};
    },
    'kitten/feed': ({ uid }, now) => {
      const f = kitAt(X.P, uid), k = f.kitten || fail('no_cat'), KT = K.kitten;
      need(k.phase === 'idle' && k.step < KT.grow_steps, 'busy');
      pay(KT.feed.currency, KT.feed.value);
      const g = KT.grow_cost[k.step]; if (g) pay(g.currency, g.value);
      k.phase = 'eating'; k.until = now + sec(KT.feed_sec); return {};
    },
    'kitten/feed_end': ({ uid }, now) => {
      const f = kitAt(X.P, uid), k = f.kitten || fail('no_cat');
      need(k.phase === 'eating' && now >= k.until);
      k.step++; k.phase = k.step >= K.kitten.grow_steps ? 'grown' : 'idle'; return { step: k.step };
    },
    'kitten/instant': ({ uid }, now) => {
      const f = kitAt(X.P, uid), k = f.kitten || fail('no_cat'); need(k.phase === 'eating' && now < k.until);
      pay('bangul', R.instantCost(T, 'kitten', k.until - now)); k.until = now; return {};
    },
    'kitten/adult': ({ uid }, now) => {
      const p = X.P, f = kitAt(p, uid), k = f.kitten || fail('no_cat'); need(k.phase === 'grown');
      need(X.floorCount() < R.stepOf(T, p).max_cat, 'cat_full');
      const c = X.makeCat(p, { breed: k.breed, variation: k.variation, grade: k.grade, color: k.color, eye: k.eye }, now);
      c.floor = R.floorOf(f); p.cats.push(c); f.kitten = null;
      return { cat: X.clone(c) };
    },
    'kitten/sell': ({ kitten }) => {
      const p = X.P, k = p.kittens.find(x => x.uid === kitten) || fail('no_cat');
      p.kittens = p.kittens.filter(x => x !== k); const s = K.kitten.sell; give(s.currency, s.value);
      return { currency: s.currency, value: s.value };
    },

    // ---------- 길고양이 밥그릇 (B03), 퀴즈 ----------
    'bowl/fill': ({ uid }, now) => {
      const f = myBowl(uid), L = bowlLv(f); need(f.bowl.phase === 'empty', 'busy');
      need(X.cafeLv() >= (X.defOf(f).min_cafe_level || 1), 'cafe_level');
      pay('catfood', L.food);
      f.bowl.phase = 'eating'; f.bowl.until = now + sec(L.eat_sec); f.bowl.hearts = Math.min(L.heart_max, f.bowl.hearts + 1);
      return {};
    },
    'bowl/eat_end': ({ uid }, now) => { const f = myBowl(uid); need(f.bowl.phase === 'eating' && now >= f.bowl.until); f.bowl.phase = 'quiz_wait'; return {}; },
    'quiz/start': ({ uid }, now) => {
      const p = X.P, f = myBowl(uid), L = bowlLv(f); need(f.bowl.phase === 'quiz_wait', 'not_ready');
      need(hasKind(p, 'quizbox'), 'no_quizbox');
      const pool = C.need_snack_pool, answer = pick(pool), others = pool.filter(x => x !== answer);
      const opts = [answer]; while (opts.length < 3 && others.length) opts.push(others.splice(Math.floor(rnd() * others.length), 1)[0]);
      opts.sort(() => rnd() - 0.5);
      const grade = L.grade_min + Math.floor(rnd() * (L.grade_max - L.grade_min + 1));
      f.bowl.phase = 'quiz';
      f.bowl.quiz = { answer, options: opts, hidden: [], until: now + sec(L.quiz_sec), grade, breed: Math.floor(rnd() * C.breeds.length), variation: Math.floor(rnd() * C.variations.length) };
      return {};
    },
    'quiz/hint': ({ uid }, now) => {
      const f = myBowl(uid), q = f.bowl.quiz, L = bowlLv(f); need(f.bowl.phase === 'quiz' && now < q.until, 'timeout');
      const wrong = q.options.filter(o => o !== q.answer && !q.hidden.includes(o)); need(wrong.length > 1, 'max');
      pay(L.hint.currency, L.hint.value); q.hidden.push(pick(wrong));
      return { hidden: q.hidden };
    },
    'quiz/answer': ({ uid, snack }, now) => {
      const p = X.P, f = myBowl(uid), q = f.bowl.quiz; need(f.bowl.phase === 'quiz', 'not_ready');
      need(now < q.until, 'timeout');
      if (snack === q.answer) {
        need(X.floorCount() < R.stepOf(T, p).max_cat, 'cat_full');
        const c = X.makeCat(p, { breed: q.breed, variation: q.variation, grade: q.grade }, now); c.floor = R.floorOf(f); p.cats.push(c);
        f.bowl.phase = 'dirty'; f.bowl.quiz = null;
        return { success: true, cat: X.clone(c) };
      }
      const box = pick(K.quiz_fail_box); give(box.currency, box.value); // 실패용 행운 상자
      f.bowl.phase = 'dirty'; f.bowl.quiz = null;
      return { success: false, box };
    },
    'quiz/timeout': ({ uid }, now) => { // 시간 초과는 실패 상자와 별도
      const f = myBowl(uid); need(f.bowl.phase === 'quiz' && now >= f.bowl.quiz.until); f.bowl.phase = 'dirty'; f.bowl.quiz = null; return {};
    },
    'bowl/clean_start': ({ uid }, now) => { const f = myBowl(uid); need(f.bowl.phase === 'dirty', 'busy'); f.bowl.phase = 'cleaning'; f.bowl.until = now + sec(bowlLv(f).clean_sec); return {}; },
    'bowl/clean_end': ({ uid }, now) => { const f = myBowl(uid); need(f.bowl.phase === 'cleaning' && now >= f.bowl.until); f.bowl.phase = 'empty'; return {}; },
    'bowl/clean_instant': ({ uid }, now) => {
      const f = myBowl(uid); need(f.bowl.phase === 'cleaning' && now < f.bowl.until);
      pay('bangul', R.instantCost(T, 'bowl_clean', f.bowl.until - now)); f.bowl.until = now; return {};
    },
    'bowl/levelup': ({ uid }) => {
      const f = myBowl(uid), L = bowlLv(f), next = K.bowl_levels.find(l => l.lv === f.bowl.lv + 1);
      need(next && L.up, 'max'); need(f.bowl.hearts >= L.heart_max, 'hearts'); // 하트 최대 검사는 그릇 데이터
      pay(L.up.currency, L.up.value); f.bowl.lv++; f.bowl.hearts = 0; return { lv: f.bowl.lv };
    },
    'friend/help_bowl': ({ fid, uid }, now) => {
      const n = neighbor(fid), f = n.furniture.find(x => x.uid === uid) || fail('no_furniture');
      need(f.bowl && f.bowl.phase === 'eating' && now < f.bowl.until && !f.bowl.helpedBy);
      X.helpCount(fid);
      const L = K.bowl_levels.find(l => l.lv === f.bowl.lv) || K.bowl_levels[0];
      f.bowl.until -= sec(L.help_reduce_sec); f.bowl.helpedBy = X.P.nick; // 대기 시간을 줄임 (배율 아님)
      return { coupon: X.helperCoupon(SO.helper_coupon), cafe: X.clone(n) };
    },

    // ---------- 간식 트럭 (T01, F17) ----------
    'truck/fill': ({ n = 1 }) => {
      const p = X.P, t = p.truck; need(t.phase === 'stay', 'not_ready');
      const left = t.need.count - t.filled, have = p.items[t.need.item] || 0;
      const k = Math.min(n, left, have); need(left > 0, 'full'); need(k > 0, 'no_snack');
      p.items[t.need.item] -= k; if (p.items[t.need.item] <= 0) delete p.items[t.need.item];
      t.filled += k; return { filled: t.filled };
    },
    'truck/complete': (b, now) => {
      const p = X.P, t = p.truck; need(t.phase === 'stay' && t.filled >= t.need.count);
      const r = K.truck.reward; give(r.currency, r.value);
      Object.assign(t, { phase: 'cool', until: now + sec(K.truck.cool_sec), need: null, filled: 0 });
      return { reward: r };
    },
    'truck/cool_instant': (b, now) => {
      const t = X.P.truck; need(t.phase === 'cool' && now < t.until);
      pay('bangul', R.instantCost(T, 'truck_cool', t.until - now)); t.until = now; return {};
    },
    'truck/friend_info': ({ fid }, now) => { const n = neighbor(fid); refreshNeighborTruck(n, now); return { truck: X.clone(n.truck) }; },
    'truck/friend_fill': ({ fid }, now) => {
      const p = X.P, n = neighbor(fid); refreshNeighborTruck(n, now);
      const t = n.truck; need(t.phase === 'stay' && t.filled < t.need.count, 'full');
      need((p.items[t.need.item] || 0) > 0, 'no_snack');
      X.helpCount(fid);
      p.items[t.need.item]--; if (p.items[t.need.item] <= 0) delete p.items[t.need.item];
      t.filled++; p.truck.helpPending++;
      return { truck: X.clone(t), cafe: X.clone(n) };
    },
    'truck/help_reward': () => {
      const p = X.P; need(p.truck.helpPending > 0);
      const r = K.truck.help_reward, v = r.value * p.truck.helpPending; give(r.currency, v); p.truck.helpPending = 0;
      return { currency: r.currency, value: v };
    },

    // ---------- 고양이 판매원 (B05) ----------
    'seller/sell': ({ cat: cu }, now) => {
      const p = X.P, s = p.seller, SE = K.seller; need(s.phase === 'stay', 'not_ready');
      const c = X.cat(cu); need(c.state === 'free' || c.state === 'rest' || c.state === 'hotel', 'state');
      need(p.cats.length > 1, 'last_cat');
      const price = (c.lv >= maxLv() ? SE.max_lv_price_by_grade : SE.price_by_grade)[c.grade];
      X.releaseRest(c); p.cats = p.cats.filter(x => x !== c);
      give(price.currency, price.value); p.sellCount++;
      Object.assign(s, { phase: 'away', until: now + sec(SE.cool_sec) });
      return { price };
    },
    'seller/refresh': () => ({ seller: X.clone(X.P.seller) }),

    // ---------- 코스튬 (K01) ----------
    'costume/buy': ({ cat: cu, index }) => {
      const c = X.cat(cu), cs = K.costume.list.find(x => x.index === index) || fail('no_item');
      need(c.costume == null, 'owned'); pay(K.costume.shop.currency, K.costume.shop.value);
      c.costume = cs.index; c.costumeGauge = 0; c.giftGot = 0; return {};
    },
    'costume/burn_start': ({ cat: cu }, now) => {
      const c = X.cat(cu); need(c.costume != null, 'no_costume'); need(c.state === 'free' || c.state === 'rest', 'state');
      X.releaseRest(c); c.state = 'burning'; c.where = null; c.burnStart = now; c.burnUntil = now + sec(K.costume.burn_sec); c.costumeGauge = 0;
      return {};
    },
    'costume/burn_end': ({ cat: cu }, now) => {
      const c = X.cat(cu); need(c.state === 'burning' && now >= c.burnUntil);
      // 스킬의 남은 건강·포만·친밀은 남기는 상한 (K01). 끝날 때 한 번만 적용, 틱마다 깎지 않음.
      // 하나라도 상한보다 크면 세 값을 각 상한으로 쓴다. 셋 다 이하면 그대로. 점진 감소는 넣지 않음.
      const sk = K.costume.skills.find(x => x.index === c.costume);
      let capped = false;
      if (sk) {
        const hL = Math.min(sk.health_left, c.maxHealth), sL = Math.min(sk.satiety_left, c.maxSatiety), iL = Math.min(sk.intimacy_left, C.max_intimacy);
        if (c.health > hL || c.satiety > sL || c.intimacy > iL) { c.health = hL; c.satiety = sL; c.intimacy = iL; capped = true; }
      }
      c.state = 'free'; c.satAt = now; X.P.costumeBox++;
      return { box: X.P.costumeBox, capped, health: c.health, satiety: c.satiety, intimacy: c.intimacy };
    },
    'costume/burn_instant': ({ cat: cu }, now) => {
      const c = X.cat(cu); need(c.state === 'burning' && now < c.burnUntil);
      pay('bangul', R.instantCost(T, 'burn', c.burnUntil - now)); c.burnUntil = now; return {};
    },
    'costume/box_open': () => {
      const p = X.P; need(p.costumeBox > 0, 'empty_box');
      p.costumeBox--; const r = pick(K.costume.box_rewards); give(r.currency, r.value); return { reward: r };
    },
    'friend/help_costume': ({ fid, cat: cu }, now) => {
      const n = neighbor(fid), c = n.cats.find(x => x.uid === cu) || fail('no_cat');
      need(c.costume != null, 'no_costume'); need((c.costumeGauge || 0) < SO.costume_help_max, 'help_max');
      X.helpCount(fid); c.costumeGauge = (c.costumeGauge || 0) + 1;
      void now;
      return { gauge: c.costumeGauge, coupon: X.helperCoupon(SO.helper_coupon), cafe: X.clone(n) };
    },

    // ---------- 승급·환생 (M06) ----------
    'cat/promote': ({ cat: cu }) => {
      const c = X.cat(cu), PR = K.promote; need(R.onFloor(c) || c.state === 'hotel', 'state');
      need(c.lv >= maxLv(), 'cat_level');
      const rate = PR.rate_by_grade[c.grade]; need(rate != null, 'max');
      pay(PR.cost.currency, PR.cost.value);
      const ok = rnd() < rate;
      if (ok) { c.grade++; c.skillGrade = c.grade; c.nextGrade = Math.min(3, c.grade + 1); }
      return { success: ok, grade: c.grade };
    },
    'shop/potion': ({ cat: cu }) => { const c = X.cat(cu), r = K.rebirth.potion; pay(r.currency, r.value); c.rebirthPotion++; return { potion: c.rebirthPotion }; },
    'cat/rebirth': ({ cat: cu }) => {
      const c = X.cat(cu); need(c.rebirthPotion > 0, 'no_potion'); need(c.lv >= maxLv(), 'cat_level');
      need(c.state === 'free' || c.state === 'hotel' || c.state === 'rest', 'state');
      const l1 = C.levels[0];
      c.rebirthPotion--; c.lv = 1; c.exp = 0; c.maxHealth = l1.max_health; c.maxSatiety = l1.max_satiety;
      c.health = Math.min(c.health, c.maxHealth); c.satiety = Math.min(c.satiety, c.maxSatiety); c.breedLeft = C.breed_left_default;
      return { potion: c.rebirthPotion };
    },

    // ---------- 가출 친구 도움 (R02) ----------
    'runaway/help_req': ({ cat: cu }, now) => {
      const p = X.P, c = X.cat(cu); need(c.state === 'runaway', 'state'); need(!c.runawayHelpAt, 'busy');
      need(p.runawayHelps.n < SO.runaway_help_daily, 'daily_max');
      p.runawayHelps.n++; c.runawayHelpAt = now + sec(SO.neighbor_help_delay_sec);
      return {};
    },

    // ---------- 퀘스트 (Q01), 기간 퀘스트 (Q02) ----------
    'quest/reward': ({ id }, now) => {
      const p = X.P, st = K.quests[p.quest.stage] || fail('done');
      const r = missionReward(p, st.missions, p.quest, id, now);
      if (st.missions.every(m => p.quest.done.includes(m.id))) { p.quest.stage++; p.quest.done = []; questBases(p); r.stageClear = true; }
      return r;
    },
    'quest/skip': ({ id }) => { const p = X.P, st = K.quests[p.quest.stage] || fail('done'); return missionSkip(p, st.missions, p.quest, id); },
    'equest/reward': ({ id }, now) => missionReward(X.P, K.event_quests.missions, X.P.equest, id, now),
    'equest/skip': ({ id }) => missionSkip(X.P, K.event_quests.missions, X.P.equest, id),

    // ---------- 챌린지 (Q03): 일반과 일일이 따로 ----------
    'challenge/reward': () => chalReward(X.P, K.challenge, X.P.chal),
    'dchallenge/reward': () => chalReward(X.P, K.daily_challenge, X.P.dchal),

    // ---------- 빙고 (Q04) ----------
    'bingo/cell': ({ i }) => {
      const p = X.P, c = p.bingo.cells[i] || fail('no_mission'); need(!c.claimed, 'done');
      need(prog(p, c.type, c.base) >= c.need);
      c.claimed = true; const r = K.bingo.cell_reward; give(r.currency, r.value); return { reward: r };
    },
    'bingo/line': ({ line }) => {
      const p = X.P, L = LINES[line] || fail('no_mission'); need(!p.bingo.lines.includes(line), 'done');
      need(L.every(i => p.bingo.cells[i].claimed));
      p.bingo.lines.push(line); const r = K.bingo.line_reward; give(r.currency, r.value); return { reward: r };
    },
    'bingo/refresh': () => { const p = X.P, r = K.bingo.refresh; pay(r.currency, r.value); p.bingo = newBingo(p); return {}; },
  };

  function wallCheck(p, face, pos, ignore) {
    const { w, h } = R.floorSize(T, p);
    need(face === 'L' || face === 'R', 'out');
    const ok = face === 'R' ? pos >= 0 && pos < w : pos >= 2 && pos < h; // 왼쪽 벽 앞 두 칸은 문
    if (!ok) fail('place', { reason: 'out' });
    if (p.walls.some(x => x.uid !== ignore && x.face === face && x.pos === pos && (x.floor || 1) === p.curFloor)) fail('place', { reason: 'overlap' });
  }
  function refreshNeighborTruck(n, now) {
    const TR = K.truck;
    if (!n.truck || (n.truck.phase === 'stay' && (now >= n.truck.until || n.truck.filled >= n.truck.need.count))) {
      n.truck = { phase: 'stay', until: now + sec(TR.stay_sec), need: { item: pick(TR.need_pool), count: TR.need_count }, filled: Math.floor(rnd() * 2) };
    }
  }
  // 친구 방문 때 이웃 밥그릇·트럭·코스튬 고양이도 다시 맞춤
  const visit = H['friend/visit'];
  handlers['friend/visit'] = (b, now) => {
    const n = neighbor(b.fid);
    for (const f of n.furniture) {
      if (f.bowl && (f.bowl.phase !== 'eating' || now >= f.bowl.until)) Object.assign(f.bowl, { phase: 'eating', until: now + sec(bowlLv(f).eat_sec) * 3, helpedBy: null });
    }
    refreshNeighborTruck(n, now);
    for (const c of n.cats) if (c.costume != null && (c.costumeGauge || 0) >= SO.costume_help_max) c.costumeGauge = 0;
    return visit(b, now);
  };

  return { handlers, ensure, tick, after };
}
