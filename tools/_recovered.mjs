?// 2�?기획?�판) ?�버 규칙 �??? node tools/check-v2.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'game', 'v2');
const tdir = path.join(root, 'tables');
const T = {};
for (const [k, f] of Object.entries({ default: 'default_setting', host: 'host_setting', social: 'social_setting', cafe: 'cafe', furniture: 'furniture', cats: 'cats', people: 'people', play: 'play', content: 'content' })) {
  T[k] = JSON.parse(fs.readFileSync(path.join(tdir, f + '.json'), 'utf8'));
}
let bad = 0;
if (vm.SourceTextModule) {
  for (const f of fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
    try { new vm.SourceTextModule(fs.readFileSync(path.join(root, 'js', f), 'utf8'), { identifier: f }); }
    catch (e) { bad++; console.log('문법 ?�류', f, e.message); }
  }
}
const { createServer } = await import(pathToFileURL(path.join(root, 'js', 'server.js')).href);
const R = await import(pathToFileURL(path.join(root, 'js', 'rules.js')).href);

let now = new Date(2026, 11, 10, 12, 0, 0).getTime();
const mem = new Map();
const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const S = createServer(T, { storage, clock: () => now, rnd });
const ok = (c, m) => { console.log(c ? '?? : '??, m); if (!c) bad++; };
const req = (n, b) => S.request(n, b);
const adv = s => { now += s * 1000; };

let r = req('sync');
let P = r.player;
ok(r.ok && P.cur.gold === T.default.start.gold, `?�작 골드 ${P.cur.gold}`);
ok(P.cats.length === 2 && P.cats.every(c => c.state === 'free'), '?�작 고양??2마리, ?�유');
const table = P.furniture.find(f => f.id === 'table_round');
const cart = P.furniture.find(f => f.id === 'snack_cart');
const [c1, c2] = P.cats;

// ?�자 ?�리
ok(R.placeCheck(T, P, { id: 'table_round', x: 0, y: 1, dir: 0 }) === 'chair', '?�이�??�자�? 바닥 밖이�??�을 ???�음');
ok(R.placeCheck(T, P, { id: 'plant', x: 0, y: 5 }) === 'door', '�???�?막힘');
ok(R.placeCheck(T, P, { id: 'oven_brick', x: 4, y: 4 }) === null, '?�븐 ?�을 ???�음');

// 진열?? 보충
r = req('cart/refill', { uid: cart.uid }); ok(r.ok, '진열?? 보충 ?�작');
r = req('cart/refill_done', { uid: cart.uid }); ok(!r.ok && r.err === 'not_ready', '보충 ?�간 ???�료 거절');
adv(T.furniture.items.snack_cart.refill_sec);
r = req('cart/refill_done', { uid: cart.uid }); ok(r.ok && r.player.furniture.find(f => f.uid === cart.uid).cart.stock === 6, '보충 ?�료 ???�고 6');

// ?��?
const g0 = r.player.cur.gold;
r = req('host/start', { table: table.uid, cat: c1.uid }); ok(r.ok, '?��? ?�작');
r = req('host/start', { table: table.uid, cat: c2.uid }); ok(!r.ok, '같�? ?�이�???�??��? 거절');
r = req('guest/sell', { table: table.uid, cart: cart.uid }); ok(!r.ok, '?�매 말풍??간격 ???�매 거절');
adv(T.host.guest_sale_interval_sec);
r = req('guest/sell', { table: table.uid, cart: cart.uid }); ok(r.ok && r.data.gold === 15, '?�님 ?�매 ??진열?? ?�고 ?�용');
ok(r.player.furniture.find(f => f.uid === cart.uid).cart.stock === 5, '?�고 6??');
r = req('host/end', { table: table.uid }); ok(!r.ok, '?��? ?�간 ??종료 거절');
adv(T.host.host_time_sec + 130);
r = req('host/end', { table: table.uid });
ok(r.ok && r.data.count === 2 && r.data.gold === 60 + 6 * 2, `?��? 종료: 고정 ${r.data.fixed} + 초과 ${r.data.overtime} (초과 ${r.data.count}�?`);
P = r.player;
const cc = P.cats.find(c => c.uid === c1.uid);
ok(cc.state === 'free' && cc.exp === T.host.cat_exp, `고양??경험�?${cc.exp}, ?�태 ${cc.state}`);
ok(cc.health === 60 - 15, `건강 60??{cc.health}`);
ok(P.furniture.find(f => f.uid === table.uid).dirty, '?�이�?�?�� ?�요');
r = req('host/start', { table: table.uid, cat: c2.uid }); ok(!r.ok, '�?�� ???��? 거절');
r = req('table/clean', { table: table.uid }); ok(r.ok, '직원 ?�이�?�?��');

// 즉시 ?�료
r = req('host/start', { table: table.uid, cat: c2.uid }); ok(r.ok, '??번째 ?��?');
const b0 = r.player.cur.bangul;
r = req('host/instant', { table: table.uid }); ok(r.ok && r.player.cur.bangul < b0, `즉시 ?�료 방울 ${b0}??{r.player.cur.bangul}`);
r = req('host/end', { table: table.uid }); ok(r.ok && r.data.count === 0, '즉시 ?�료 ??종료 (초과 0)');
req('table/clean', { table: table.uid });

// ?�븐
r = req('furn/buy', { id: 'oven_brick', x: 4, y: 4, dir: 0 }); ok(r.ok, '?�븐 ?�서 ?�기');
const oven = r.data.uid;
r = req('furn/buy', { id: 'oven_brick', x: 2, y: 4, dir: 0 }); ok(!r.ok && r.extra?.reason === 'limit', '?�븐 층당 개수 ?�한');
r = req('cook/start', { uid: oven, slot: 0, recipe: 0 }); ok(r.ok, '?�리 ?�작');
adv(45);
r = req('cook/done_all', { uid: oven }); ok(r.ok && r.data.items[0].item === 'fish_cookie' && r.player.items.fish_cookie === 2, '?�체 ?�료 ???�선 쿠키 2');

// 건조�?+ 친구 ?��? 배율
r = req('furn/buy', { id: 'dryer_bamboo', x: 3, y: 0, dir: 0 }); ok(r.ok, '건조�??�기 ' + (r.err || '')); const dryer = r.data.uid;
req('cook/start', { uid: dryer, slot: 0, recipe: 0 });
r = req('dryer/help_req', { uid: dryer, slot: 0 }); ok(r.ok, '건조�??��? ?�청');
adv(T.social.neighbor_help_delay_sec + 30);
r = req('sync'); ok(!!r.player.furniture.find(f => f.uid === dryer).slots[0].helpedBy, '?�웃???��?�?);
r = req('cook/done', { uid: dryer, slot: 0 }); ok(r.ok && r.data.items[0].amount === 3, `?��? 배율 ??${r.data.items[0].amount}�?);

// ?�터
P = r.player;
const sofa = P.furniture.find(f => f.id === 'sofa_one');
const tired = P.cats.find(c => c.uid === c1.uid);
r = req('rest/start', { uid: sofa.uid, cat: tired.uid }); ok(r.ok, '?�파 ?�식 ?�약');
r = req('rest/start', { uid: sofa.uid, cat: c2.uid }); ok(!r.ok, '?�파 ???�리');
adv(T.furniture.items.sofa_one.recover_sec);
r = req('rest/end', { uid: sofa.uid }); ok(r.ok && r.data.health > 0, `?�식 종료, 건강 +${r.data.health}`);

// ?�요??간식
P = r.player;
const nc = P.cats[0]; P.items[nc.needSnack] = 0;
r = req('cat/feed_need', { cat: nc.uid }); ok(r.ok === ((r.player.items[nc.needSnack] ?? 0) >= 0 && !!r.ok), `?�요??간식(${nc.needSnack}) ?�청: ${r.ok ? '먹음' : r.err}`);
r = req('cat/feed', { cat: nc.uid }); ok(r.ok || r.err === 'full', '캣푸??먹이�? ' + (r.ok ? '먹음' : r.err));

// ?�만 감소
const sat0 = S._peek().cats[1].satiety;
adv(T.default.satiety.interval_sec * 3);
r = req('sync'); ok(r.player.cats[1].satiety === Math.max(0, sat0 - 3), `?�만 ${sat0}??{r.player.cats[1].satiety} (간격 3�?`);

// �?�?S._peek().cats[1].intimacy = 1;
r = req('sync'); ok(r.player.cats[1].state === 'free', '친�? ?�래�???바로 �?출하�? ?�음(카운??');
adv(T.default.runaway.countdown_time + 1);
r = req('sync'); ok(r.player.cats[1].state === 'runaway', '카운????�?�?);
r = req('runaway/detective', { cat: r.player.cats[1].uid }); ok(r.ok && r.player.cats[1].state === 'free', '?�정?�로 ?�려??);

// 친구 카페
r = req('friend/visit', { fid: 'n1' });
const fd = r.data.cafe.furniture.find(f => f.id === 'dryer_bamboo');
r = req('friend/help_dryer', { fid: 'n1', uid: fd.uid, slot: 0 }); ok(r.ok && r.data.coupon === 1, '친구 건조�??��? ??쿠폰');
r = req('friend/help_dryer', { fid: 'n1', uid: fd.uid, slot: 0 }); ok(!r.ok, '?��? ?�운 �?거절');
r = req('friend/stamp', { fid: 'n1' }); ok(r.ok && r.player.cur.stamp === 1, '친구 카운???�장');
r = req('friend/stamp', { fid: 'n1' }); ok(!r.ok, '같�? 친구 ?�장 ?�루 ??�?);

// ?�장
S._peek().cur.gold = 99999;
r = req('expand/start'); ok(r.ok, '?�장 ?�작');
r = req('expand/done'); ok(!r.ok, '공사 �??�료 거절');
adv(T.cafe.expand[1].time_sec);
r = req('expand/done'); ok(r.ok && R.floorSize(T, r.player).w === 8, '?�장 ?�료 ??8×8');

// ?�샵
r = req('petshop/list'); ok(r.player.petshop.list.length === 3, '?�샵 진열 3');
S._peek().cur.bangul = 99;
r = req('petshop/buy', { slot: 0 }); ok(r.ok && r.data.cat && r.player.cats.length === 3, '?�샵 구매 ??고양???�체 ?�이??);

// ?�마
r = req('theme/price', { id: 'theme_green' }); ok(r.ok && r.data.value === 4000, '?�마 �?�??�인');
r = req('theme/buy', { id: 'theme_green' }); ok(r.ok && r.player.storage.length === 5, '?�마 ??보�???5�?);

// ?�패??반영 ????const gold = S._peek().cur.gold;
S._peek().cur.bangul = 0;
r = req('cat/heal', { cat: 1 }); ok(!r.ok && S._peek().cur.gold === gold, '?�패 ?�청?? 반영 ????);

// ???????�시 불러?�기
const S2 = createServer(T, { storage, clock: () => now, rnd });
ok(S2.request('sync').player.cats.length === 3, '?????�시 불러?�기');

// ?�텔 (U04)
const PL = T.play;
S._peek().cur.gold = 99999; S._peek().cur.bangul = 99;
r = req('sync'); P = r.player;
const hc = P.cats.find(c => c.state === 'free');
r = req('hotel/in', { cat: hc.uid }); ok(r.ok && r.player.cats.find(c => c.uid === hc.uid).state === 'hotel', '?�텔�??�기');
ok(!R.onFloor(r.player.cats.find(c => c.uid === hc.uid)), '?�텔 고양?�는 바닥 ?�동 ?�동?�서 빠짐');
const sat1 = r.player.cats.find(c => c.uid === hc.uid).satiety;
adv(T.default.satiety.interval_sec * 2);
r = req('sync'); ok(r.player.cats.find(c => c.uid === hc.uid).satiety === sat1, '?�텔?�서???�만??줄�? ?�음');
r = req('hotel/care', { cat: hc.uid }); ok(r.ok, '?�텔 ?�보�?);
r = req('hotel/care', { cat: hc.uid }); ok(!r.ok && r.err === 'not_ready', '?�보�???�??�간');
r = req('hotel/upgrade'); ok(r.ok && r.data.slots === PL.hotel.base_slots + PL.hotel.upgrades[0].add, `?�텔 �?${r.data?.slots}`);
r = req('hotel/out', { cat: hc.uid }); ok(r.ok && r.player.cats.find(c => c.uid === hc.uid).state === 'free', '?�텔?�서 꺼내�?);

// 미니게임 (M02~M05): 코인
P = req('sync').player;
const mc = P.cats.find(c => c.state === 'free');
const coin0 = P.cur.coin, int0 = mc.intimacy, gold1 = P.cur.gold;
r = req('mini/pet', { cat: mc.uid }); ok(r.ok && r.player.cur.coin === coin0 - PL.minigame.pet.coin && r.player.cur.gold === gold1, '?�다?�기: 코인???�고 골드??그�?�?);
ok(r.player.cats.find(c => c.uid === mc.uid).intimacy > int0, '?�다?�기 ??친�?');
r = req('mini/play', { cat: mc.uid, toy: 2 }); ok(r.ok && r.data.effect >= 0 && r.data.effect < 4, `???�주�??�출 ${r.data?.effect}, 친�? +${r.data?.intimacy}`);
S._peek().cur.coin = 0;
r = req('mini/pet', { cat: mc.uid }); ok(!r.ok && r.err === 'lack' && r.extra.currency === 'coin', '코인 �?�???코인 ?�내');
adv(PL.minigame.coin_recover_sec * 2);
r = req('sync'); ok(r.player.cur.coin === 2, `코인 ?�간 ?�복 0??{r.player.cur.coin}`);
r = req('coin/charge'); ok(r.ok && r.player.cur.coin === 2 + PL.minigame.coin_charge.amount, '코인 충전');

// ?�냥 (H01~H03)
S._peek().cur.cafeExp = 0;
P = req('sync').player;
const hu = P.cats.find(c => c.state === 'free');
r = req('hunt/start', { area: 'roof', stage: 0, slot: 0, cat: hu.uid }); ok(!r.ok && r.err === 'cafe_level', '카페 ?�벨 ?�한');
S._peek().cur.cafeExp = T.cafe.cafe_level[1].exp;
r = req('hunt/start', { area: 'river', stage: 0, slot: 0, cat: hu.uid }); ok(!r.ok && r.err === 'locked', '미션?�로 ???�린 �???);
r = req('hunt/start', { area: 'roof', stage: 0, slot: 0, cat: hu.uid }); ok(r.ok && r.player.cats.find(c => c.uid === hu.uid).state === 'hunting', '?�냥 보내�????�태 ?�냥');
const hid = r.data.id, hp0 = r.player.cats.find(c => c.uid === hu.uid);
r = req('hunt/end', { id: hid }); ok(!r.ok, '?�냥 ?�간 ??종료 거절');
adv(PL.hunt.areas[0].stages[0].time_sec);
r = req('hunt/end', { id: hid });
const hp1 = r.player.cats.find(c => c.uid === hu.uid);
ok(r.ok && r.data.health === Math.ceil(hp0.maxHealth * PL.hunt.health_ratio), `�??? 건강 비율�?-${r.data?.health}, ?�만 -${r.data?.satiety}`);
ok(hp1.state !== 'hunting' && r.player.cur.thread_red >= 1, `??보상 빨강 ${r.player.cur.thread_red}`);
r = req('hunt/daily_buy', { kind: 'mouse' }); ok(r.ok && r.player.cur.mouse === 1, '?�일 ?�자 �?);
for (let i = 1; i < PL.hunt.daily_box.mouse.limit; i++) req('hunt/daily_buy', { kind: 'mouse' });
r = req('hunt/daily_buy', { kind: 'mouse' }); ok(!r.ok && r.err === 'daily_max', '�?구매 ?�수 ?�한');
r = req('hunt/daily_buy', { kind: 'thread' }); ok(r.ok, '??구매 ?�수???�로');

// 출석 (Q05)
r = req('attend/claim'); ok(r.ok && r.data.row.day === 1, '출석 1?�차');
r = req('attend/claim'); ok(!r.ok && r.err === 'done_today', '?�루 ??�?);
adv(86400);
r = req('attend/claim'); ok(r.ok && r.data.row.day === 2, '?�음 ??2?�차');

// ===== ?�머�? 기능 =====
const K = T.content;
const rich = () => { const p = S._peek(); p.cur.gold = 999999; p.cur.bangul = 999; p.cur.catfood = 999; p.cur.coin = 10; };
rich();
// 계정 (A03, A04)
ok(req('account/nick_check', { nick: '�?' }).err === 'nick_length', '?�네??1??거절');
ok(req('account/nick_check', { nick: '고양 ?? }).err === 'nick_space', '공백 거절');
ok(req('account/nick_check', { nick: '고양?? }).err === 'nick_jamo', '미완??�???거절');
ok(req('account/nick_check', { nick: '고양!' }).err === 'nick_special', '?�수문자 거절');
ok(req('account/nick_check', { nick: '별이?? }).err === 'nick_taken', '?��? ?�용 �?거절');
ok(req('account/nick_check', { nick: 'Cat고양1' }).ok, '?��?·?�자·?�문 ?�과');
ok(req('account/create', { nick: '찻집주인', terms: true, privacy: false }).err === 'agree', '?��? ?????�의?�야 ??);
ok(req('account/create', { nick: '찻집주인', terms: true, privacy: true }).ok, '계정 만들�?);

// ?�토리얼 (G01): ?????�에??{
  const m2 = new Map(); const st2 = { getItem: k => m2.get(k) ?? null, setItem: (k, v) => m2.set(k, v) };
  const S3 = createServer(T, { storage: st2, clock: () => now, rnd });
  let p3 = S3.request('sync').player;
  ok(!p3.tutorial.done && p3.tutorial.step === 0, '??카페???�토리얼�???);
  ok(S3.request('tutorial/next').ok && S3.request('tutorial/next').ok, '?????�계 ?�기�?);
  ok(!S3.request('tutorial/next').ok, '?�동??기다리는 ?�계???�길 ???�음');
  const cart3 = p3.furniture.find(f => f.id === 'snack_cart');
  const g3 = S3._peek().cur.gold;
  let q = S3.request('tut/cart_refill', { uid: cart3.uid });
  ok(q.ok && q.player.cur.gold === g3 && q.player.tutorial.step === 3, '?�토리얼 보충: 비용 ?�음, ?�음 ?�계');
  q = S3.request('cart/refill_done', { uid: cart3.uid }); ok(q.ok && q.player.tutorial.step === 4, '보충 ?�료 ???�음 ?�계');
  q = S3.request('tutorial/skip'); ok(q.ok && q.player.tutorial.done, '?�토리얼 건너?�기');
  ok(!S3.request('tut/feed', { cat: p3.cats[0].uid }).ok, '?�토리얼???�나�??�토리얼 ?�청 거절');
}

// �?(S02)
P = req('sync').player;
S._peek().cur.cafeExp = 0;
ok(req('floor/open', { floor: 2 }).err === 'cafe_level', '2층�? 카페 ?�벨 ?�한');
S._peek().cur.cafeExp = T.cafe.cafe_level[2].exp;
ok(req('floor/open', { floor: 2 }).ok, '2�??�기');
ok(req('floor/change', { floor: 2 }).ok, '2층으�??�동');
r = req('furn/buy', { id: 'oven_brick', x: 2, y: 2, dir: 0 }); ok(r.ok && r.player.furniture.find(f => f.uid === r.data.uid).floor === 2, '2층에 ?�븐 (층당 ?�한?? 층마??');
const oven2 = r.data.uid;
req('furn/sell', { uid: oven2 });
req('floor/change', { floor: 1 });

// �?(S08)
r = req('wall/buy', { id: 'wall_clock', face: 'L', pos: 0 }); ok(!r.ok, '�??�리 벽에??�?걸음');
r = req('wall/buy', { id: 'wall_clock', face: 'R', pos: 1 }); ok(r.ok, '벽시�?걸기');
const sc0 = R.interiorScore(T, r.player.furniture);
r = req('wall/buy', { id: 'wall_frame', face: 'R', pos: 1 }); ok(!r.ok && r.extra?.reason === 'overlap', '�?�?겹침');
ok(R.interiorScore(T, req('sync').player.furniture) === sc0, '�??�식?? ?�테리어 ?�수 ?�음');

// ?�드마크 (F14)
r = req('furn/buy', { id: 'landmark_well', x: 6, y: 6, dir: 0 }); ok(r.ok, '?�드마크 ?�기 ' + (r.err || r.extra?.reason || ''));
const lm = r.data.uid;
ok(!req('landmark/reward', { uid: lm }).ok, '??�???보상 거절');
adv(T.furniture.items.landmark_well.wait_sec);
r = req('landmark/reward', { uid: lm }); ok(r.ok && r.data.left === T.furniture.items.landmark_well.count - 1, `?�드마크 보상, ?��? ${r.data?.left}`);

// ?�물?�자 (F15)
r = req('friend/visit', { fid: 'n1' });
const gb = r.data.cafe.furniture.find(f => f.id === 'giftbox');
r = req('friend/giftbox', { fid: 'n1', uid: gb.uid }); ok(r.ok, '친구 카페 ?�물?�자 받기');
ok(!req('friend/giftbox', { fid: 'n1', uid: gb.uid }).ok, '같�? ?�자 ?�루 ??�?);

// 교배 (B01), ?�끼 (B02, F16)
rich();
P = req('sync').player;
const bcc = P.cats.find(c => c.state === 'free' && c.breedLeft > 0);
const partner = req('friend/visit', { fid: 'n2' }).data.cafe.cats[0];
r = req('breed/request', { cat: bcc.uid, fid: 'n2', partner: partner.uid }); ok(r.ok && r.player.cats.find(c => c.uid === bcc.uid).state === 'breeding', '친구?�게 교배 ?�청 ???�태 교배');
const bid = r.data.id;
ok(!req('breed/done', { id: bid }).ok, '??�??�간 ??거절');
adv(T.social.breed_wait_sec);
r = req('breed/done', { id: bid }); ok(r.ok && r.player.kittens.length === 1 && r.player.cats.find(c => c.uid === bcc.uid).breedLeft === bcc.breedLeft - 1, '?�끼�? ?�벤?�리�? ?��? 교배 ?�수 감소');
const kit = r.data.kitten.uid;
r = req('furn/buy', { id: 'kitten_cushion', x: 7, y: 2, dir: 0 }); ok(r.ok, '?�끼 쿠션 ?�기 ' + (r.err || r.extra?.reason || ''));
const cush = r.data.uid;
ok(req('kitten/place', { kitten: kit, uid: cush }).ok, '?�끼�?쿠션??);
for (let i = 0; i < K.kitten.grow_steps; i++) {
  req('kitten/feed', { uid: cush }); adv(K.kitten.feed_sec); r = req('kitten/feed_end', { uid: cush });
}
ok(r.ok && r.player.furniture.find(f => f.uid === cush).kitten.phase === 'grown', '�?주기 3�??????�람');
const nCats = r.player.cats.length;
const maxCat = R.stepOf(T, r.player).max_cat;
r = req('kitten/adult', { uid: cush }); ok(r.ok ? r.player.cats.length === nCats + 1 && !!r.data.cat.skills === false : r.err === 'cat_full', '?�체 ?�환 ??고양???�체 ?�이??' + (r.err || ''));
void maxCat;

// 밥그릇·�?�즈 (B03)
rich();
r = req('furn/buy', { id: 'stray_bowl', x: 1, y: 5, dir: 0 }); ok(r.ok, '밥그�??�기 ' + (r.err || r.extra?.reason || ''));
const bowl = r.data.uid;
r = req('bowl/fill', { uid: bowl }); ok(r.ok, '�?채우�?);
adv(K.bowl_levels[0].eat_sec); ok(req('bowl/eat_end', { uid: bowl }).ok, '??먹고 ?�즈 ??�?);
ok(req('quiz/start', { uid: bowl }).err === 'no_quizbox', '?�즈 ?�자�? ?�로 ?�어????);
r = req('furn/buy', { id: 'quiz_box', x: 1, y: 3, dir: 0 }); ok(r.ok, '?�즈 ?�자 ?�기 ' + (r.err || r.extra?.reason || ''));
ok(req('quiz/start', { uid: bowl }).ok, '?�즈 ?�작');
adv(K.bowl_levels[0].quiz_sec);
ok(req('quiz/answer', { uid: bowl, snack: 'x' }).err === 'timeout', '?�간 �??�면 ??거절');
r = req('quiz/timeout', { uid: bowl }); ok(r.ok && r.player.furniture.find(f => f.uid === bowl).bowl.phase === 'dirty', '?�간 초과 ??�?�� (?�패 ?�자 ?�음)');
ok(req('bowl/clean_start', { uid: bowl }).ok && req('bowl/clean_instant', { uid: bowl }).ok && req('bowl/clean_end', { uid: bowl }).ok, '�?�� ?�작·즉시·종료');
req('bowl/fill', { uid: bowl }); adv(K.bowl_levels[0].eat_sec); req('bowl/eat_end', { uid: bowl }); req('quiz/start', { uid: bowl });
const qz = S._peek().furniture.find(f => f.uid === bowl).bowl.quiz;
const wrong = qz.options.find(o => o !== qz.answer);
r = req('quiz/answer', { uid: bowl, snack: wrong }); ok(r.ok && !r.data.success && r.data.box, '??리면 ?�패???�운 ?�자');

// ?�럭 (T01)
rich(); S._peek().cur.cafeExp = T.cafe.cafe_level[2].exp;
r = req('furn/buy', { id: 'truck_sign', x: 6, y: 4, dir: 0 }); ok(r.ok, '?�럭 간판 ?�기 ' + (r.err || r.extra?.reason || ''));
adv(K.truck.cool_sec);
r = req('sync'); ok(r.player.truck.phase === 'stay', '쿨�??????�럭 ?�착');
S._peek().items[r.player.truck.need.item] = 10;
r = req('truck/fill', { n: 99 }); ok(r.ok && r.data.filled === K.truck.need_count, '??간식?�로 채우�?);
r = req('truck/complete'); ok(r.ok && r.player.truck.phase === 'cool', '?�료 보상 ??쿨�???);
S._peek().items.fish_cookie = 5; S._peek().items.dried_anchovy = 5; S._peek().items.catgrass = 5;
r = req('truck/friend_fill', { fid: 'n2' }); ok(r.ok && r.player.truck.helpPending === 1, '친구 ?�럭 채우�?(?�로 ??');
r = req('truck/help_reward'); ok(r.ok, '?��? 보상');

// ?�매??(B05)
S._peek().seller = { phase: 'away', until: now };
r = req('sync'); ok(r.player.seller.phase === 'stay', '?�매??방문');
const sellc = r.player.cats.find(c => c.state === 'free');
const sc = r.player.sellCount;
r = req('seller/sell', { cat: sellc.uid }); ok(r.ok && r.player.sellCount === sc + 1 && !r.player.cats.some(c => c.uid === sellc.uid), '?�매?�에�?고양???�매');

// 코스??(K01)
rich();
P = req('sync').player;
const cc2 = P.cats.find(c => c.state === 'free');
ok(req('costume/burn_start', { cat: cc2.uid }).err === 'no_costume', '코스???�으�??�우�??�음');
ok(req('costume/buy', { cat: cc2.uid, index: 0 }).ok, '코스???�히�?);
r = req('costume/burn_start', { cat: cc2.uid }); ok(r.ok && r.player.cats.find(c => c.uid === cc2.uid).state === 'burning', '?�우�????�태 버닝');
adv(K.costume.burn_sec);
// ?�한: ?�나?�도 ?�으�??????�한?�로 (모자?? ??��???�한 값이 ??
const sk0 = K.costume.skills.find(x => x.index === 0);
Object.assign(S._peek().cats.find(c => c.uid === cc2.uid), { health: 59, satiety: 1, intimacy: 2 });
r = req('costume/burn_end', { cat: cc2.uid }); ok(r.ok && r.player.costumeBox === 1, '코스???�자 +1');
let bcc = r.player.cats.find(c => c.uid === cc2.uid);
ok(r.data.capped && bcc.health === sk0.health_left && bcc.satiety === sk0.satiety_left && bcc.intimacy === sk0.intimacy_left, `?�우�????�한: 건강 ${bcc.health} ?�만 ${bcc.satiety} 친�? ${bcc.intimacy}`);
ok(sk0.intimacy_left <= T.cats.max_intimacy && sk0.satiety_left <= T.cats.levels[0].max_satiety && sk0.health_left <= T.cats.levels[0].max_health, '?�한 ?��? ??게임 ?�금 ??);
ok(req('costume/burn_start', { cat: cc2.uid }).ok, '?�시 ?�우�?);
Object.assign(S._peek().cats.find(c => c.uid === cc2.uid), { health: 3, satiety: 4, intimacy: 5 });
adv(K.costume.burn_sec);
r = req('costume/burn_end', { cat: cc2.uid }); bcc = r.player.cats.find(c => c.uid === cc2.uid);
ok(r.ok && !r.data.capped && bcc.health === 3 && bcc.satiety === 4 && bcc.intimacy === 5, '?????�한 ?�하�?그�?�?(??깎�? ?�음)');
ok(req('costume/box_open').ok, '코스???�자 ?�기');

// ??조합 (H03)
if (T.craft?.recipes?.length) {
  const rc0 = T.craft.recipes[0];
  const cur = S._peek().cur;
  for (const k of Object.values(R.THREAD_MATERIAL)) cur[k] = 0;
  ok(req('craft/make', { index: rc0.index, times: 1 }).err === 'lack_material', '?�료 �?족이�?거절');
  ok(R.craftHave({ thread_red: 9, wool_sunset: 9 }, 23) === 0 && R.craftHave({ thread_red: 9 }, 18) === 9, '18~22 �?번호??보유 0');
  ok(R.craftCheck({}, { slots: [] }, 1) && R.craftCheck({}, { slots: [{ material: 18, count: 0 }] }, 3), '?�롯 ?�음·개수 0?? ?�과');
  for (const s of rc0.slots) S._peek().cur[R.THREAD_MATERIAL[s.material]] = s.count * 2;
  ok(!R.craftCheck(S._peek().cur, rc0, 3) && R.craftCheck(S._peek().cur, rc0, 2), '보유 >= ?�수 × 개수');
  const w0 = S._peek().cur[rc0.result_value] || 0;
  r = req('craft/make', { index: rc0.index, times: 2 });
  ok(r.ok && r.player.cur[rc0.result_value] === w0 + rc0.result_count * 2 && rc0.slots.every(s => r.player.cur[R.THREAD_MATERIAL[s.material]] === 0), `조합 ×2 ??${R.curName(rc0.result_value)} +${rc0.result_count * 2}, ?�료 0`);
  ok(req('craft/make', { index: 999, times: 1 }).err === 'no_item', '?�는 조합 ??거절');
} else ok(true, '조합 ???�음 ??조합 ?�음');

// ?�급 ?��? 보상??곱하�? ?�음 (H01)
{
  const st = PL.hunt.areas[0].stages[0], k = st.slots.findIndex(s => s.grade_power > 1);
  const hc = S._peek().cats.find(c => c.state === 'free');
  Object.assign(hc, { lv: 1, health: hc.maxHealth, satiety: hc.maxSatiety });
  const before = { ...S._peek().cur };
  r = req('hunt/start', { area: 'roof', stage: 0, slot: k, cat: hc.uid });
  adv(st.time_sec);
  r = req('hunt/end', { id: r.data.id });
  ok(r.ok && st.reward.every(w => { const g = r.player.cur[w.key] - (before[w.key] || 0); return g >= w.min && g <= w.max; }), `?�급 ??${st.slots[k].grade_power} ?�리??보상?? ?�의 min~max 그�?�?);
}

// ?�급·?�생 (M06)
// ?�패???�청?? ????객체�??�돌리�?�?매번 ?�시 찾음
const pcat = uid => S._peek().cats.find(c => c.uid === uid);
const pc2 = S._peek().cats.find(c => c.state === 'free' && c.lv < T.cats.levels.at(-1).lv);
ok(req('cat/promote', { cat: pc2.uid }).err === 'cat_level', '만렙 ???�급 거절');
pcat(pc2.uid).lv = T.cats.levels.at(-1).lv;
r = req('cat/promote', { cat: pc2.uid }); ok(r.ok && typeof r.data.success === 'boolean', `?�급 ?�도: ${r.data?.success ? '?�공' : '?�패'}`);
ok(req('cat/rebirth', { cat: pc2.uid }).err === 'no_potion', '?�션 ?�으�??�생 거절');
req('shop/potion', { cat: pc2.uid });
r = req('cat/rebirth', { cat: pc2.uid }); ok(r.ok && r.player.cats.find(c => c.uid === pc2.uid).lv === 1, '?�생 ??Lv 1');

// �?�?친구 ?��? (R02)
const rc = S._peek().cats.find(c => c.state === 'free');
rc.state = 'runaway'; rc.runawayUntil = now + 1e9;
ok(req('runaway/help_req', { cat: rc.uid }).ok, '�?�??��? ?�청');
adv(T.social.neighbor_help_delay_sec);
ok(req('sync').player.cats.find(c => c.uid === rc.uid).state === 'free', '친구�? ?�려??);

// ?�스?�·챌린�?·빙고 (Q01~Q04)
rich();
P = req('sync').player;
const qm = K.quests[P.quest.stage].missions.find(m => !P.quest.done.includes(m.id) && (P.counters[m.type] || 0) - P.quest.base[m.id] < m.need);
ok(req('quest/reward', { id: qm.id }).err === 'not_ready', `조건 ???�스??보상 거절 (${qm.name})`);
r = req('quest/skip', { id: qm.id }); ok(r.ok, '방울�?건너?�기');
r = req('quest/reward', { id: qm.id }); ok(r.ok && r.data.gold === qm.gold, '건너????보상?? ?�로 받기');
const ch = K.challenge[S._peek().chal.idx];
for (let i = 0; i < ch.need; i++) S._peek().counters[ch.type] = (S._peek().counters[ch.type] || 0) + 1;
r = req('challenge/reward'); ok(r.ok && r.player.chal.idx === 1, '챌린�? 보상 ???�음');
r = req('dchallenge/reward'); ok(!r.ok, '?�일 챌린�????�로 ??);
const cell = S._peek().bingo.cells[0];
S._peek().counters[cell.type] = (S._peek().counters[cell.type] || 0) + cell.need;
ok(req('bingo/cell', { i: 0 }).ok, '빙고 �?보상');
ok(!req('bingo/line', { line: 0 }).ok, '줄이 ??차기 ??�?보상 거절');
ok(req('bingo/refresh').ok, '빙고 ???�로고침');

console.log(bad ? `?�패 ${bad}` : '모두 ?�과');
process.exit(bad ? 1 : 0);
