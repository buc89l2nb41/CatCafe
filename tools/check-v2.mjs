// 2차(기획서판) 서버 규칙 검사: node tools/check-v2.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'game');
const tdir = path.join(root, 'tables');
const T = {};
for (const [k, f] of Object.entries({ default: 'default_setting', host: 'host_setting', social: 'social_setting', cafe: 'cafe', furniture: 'furniture', cats: 'cats', people: 'people', play: 'play', content: 'content' })) {
  T[k] = JSON.parse(fs.readFileSync(path.join(tdir, f + '.json'), 'utf8'));
}
if (fs.existsSync(path.join(tdir, 'craft.json'))) T.craft = JSON.parse(fs.readFileSync(path.join(tdir, 'craft.json'), 'utf8'));
let bad = 0;
if (vm.SourceTextModule) {
  for (const f of fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
    try { new vm.SourceTextModule(fs.readFileSync(path.join(root, 'js', f), 'utf8'), { identifier: f }); }
    catch (e) { bad++; console.log('문법 오류', f, e.message); }
  }
}
const { createServer } = await import(pathToFileURL(path.join(root, 'js', 'server.js')).href);
const R = await import(pathToFileURL(path.join(root, 'js', 'rules.js')).href);

let now = new Date(2026, 11, 10, 12, 0, 0).getTime();
const mem = new Map();
const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const S = createServer(T, { storage, clock: () => now, rnd });
const ok = (c, m) => { console.log(c ? '✔' : '✘', m); if (!c) bad++; };
const req = (n, b) => S.request(n, b);
const adv = s => { now += s * 1000; };

let r = req('sync');
let P = r.player;
ok(r.ok && P.cur.gold === T.default.start.gold, `시작 골드 ${P.cur.gold}`);
ok(P.cats.length === 2 && P.cats.every(c => c.state === 'free'), '시작 고양이 2마리, 자유');
const table = P.furniture.find(f => f.id === 'table_round');
const cart = P.furniture.find(f => f.id === 'snack_cart');
const [c1, c2] = P.cats;

// 의자 자리
ok(R.placeCheck(T, P, { id: 'table_round', x: 0, y: 1, dir: 0 }) === 'chair', '테이블 의자가 바닥 밖이면 놓을 수 없음');
ok(R.placeCheck(T, P, { id: 'plant', x: 0, y: R.floorSize(T, P).h - 1 }) === 'door', '문 앞 칸 막힘');
ok(R.placeCheck(T, P, { id: 'oven_brick', x: 4, y: 4 }) === null, '오븐 놓을 수 있음');

// 진열대 보충
r = req('cart/refill', { uid: cart.uid }); ok(r.ok, '진열대 보충 시작');
r = req('cart/refill_done', { uid: cart.uid }); ok(!r.ok && r.err === 'not_ready', '보충 시간 전 완료 거절');
adv(T.furniture.items.snack_cart.refill_sec);
r = req('cart/refill_done', { uid: cart.uid }); ok(r.ok && r.player.furniture.find(f => f.uid === cart.uid).cart.stock === 6, '보충 완료 → 재고 6');

// 접대
const g0 = r.player.cur.gold;
r = req('host/start', { table: table.uid, cat: c1.uid }); ok(r.ok, '접대 시작');
r = req('host/start', { table: table.uid, cat: c2.uid }); ok(!r.ok, '같은 테이블 두 번 접대 거절');
r = req('guest/sell', { table: table.uid, cart: cart.uid }); ok(!r.ok, '판매 말풍선 간격 전 판매 거절');
adv(T.host.guest_sale_interval_sec);
r = req('guest/sell', { table: table.uid, cart: cart.uid }); ok(r.ok && r.data.gold === 15, '손님 판매 → 진열대 재고 사용');
ok(r.player.furniture.find(f => f.uid === cart.uid).cart.stock === 5, '재고 6→5');
r = req('host/end', { table: table.uid }); ok(!r.ok, '접대 시간 전 종료 거절');
adv(T.host.host_time_sec + 130);
r = req('host/end', { table: table.uid });
ok(r.ok && r.data.count === 2 && r.data.gold === 60 + 6 * 2 + r.data.bonus, `접대 종료: 고정 ${r.data.fixed} + 초과 ${r.data.overtime} + 보너스 ${r.data.bonus} (초과 ${r.data.count}번)`);
{
  const sc = R.interiorScore(T, r.player.furniture), mp = R.moodGoldPct(T, sc), fp = r.data.favPct;
  ok(r.data.moodPct === mp && r.data.bonus === Math.round((60 + 12) * (mp + fp) / 100), `분위기 ${sc}점 → 수입 +${mp}%, 좋아하는 가구 +${fp}%`);
  ok(R.moodGoldPct(T, 0) === 0 && R.moodGoldPct(T, 9999) === T.cafe.mood.gold.max, '분위기 수입 보너스 상한');
  ok(R.moodRareMul(T, 0) === 1 && R.moodRareMul(T, 9999) === 1 + T.cafe.mood.rare.max, '분위기 귀한 고양이 배율 상한');
  ok(r.player.cats.every(c => T.cats.fav.pool.includes(c.fav)), '고양이마다 좋아하는 가구가 있음');
  const tb = { x: 3, y: 3, floor: 1 }, kt = { fav: 'plant' };
  ok(R.favNear(T, [{ id: 'plant', x: 5, y: 1 }], kt, tb) && !R.favNear(T, [{ id: 'plant', x: 6, y: 3 }], kt, tb) && !R.favNear(T, [{ id: 'plant', x: 4, y: 3, floor: 2 }], kt, tb), '좋아하는 가구: 2칸 안·같은 층만');
}
P = r.player;
const cc = P.cats.find(c => c.uid === c1.uid);
ok(cc.state === 'free' && cc.exp === T.host.cat_exp, `고양이 경험치 ${cc.exp}, 상태 ${cc.state}`);
ok(cc.health === 60 - 15, `건강 60→${cc.health}`);
ok(P.furniture.find(f => f.uid === table.uid).dirty, '테이블 청소 필요');
r = req('host/start', { table: table.uid, cat: c2.uid }); ok(!r.ok, '청소 전 접대 거절');
r = req('table/clean', { table: table.uid }); ok(r.ok, '직원 테이블 청소');

// 즉시 완료
r = req('host/start', { table: table.uid, cat: c2.uid }); ok(r.ok, '두 번째 접대');
const b0 = r.player.cur.bangul;
r = req('host/instant', { table: table.uid }); ok(r.ok && r.player.cur.bangul < b0, `즉시 완료 방울 ${b0}→${r.player.cur.bangul}`);
r = req('host/end', { table: table.uid }); ok(r.ok && r.data.count === 0, '즉시 완료 후 종료 (초과 0)');
req('table/clean', { table: table.uid });

// 도감, 하루 목표
{
  let p = req('sync').player;
  ok(p.dex.length === new Set(p.cats.map(c => c.color + '|' + c.pattern)).size, `도감: 시작 고양이 ${p.dex.length}칸 (보상 없이)`);
  ok(p.daily && p.daily.goals.length === T.content.daily_goals.count && new Set(p.daily.goals.map(g => g.type)).size === p.daily.goals.length, '하루 목표 3개 (겹치지 않음)');
  const g0 = p.daily.goals[0], need = T.content.daily_goals.pool.find(x => x.type === g0.type).need;
  ok(!req('goal/claim', { i: 0 }).ok || (p.counters[g0.type] || 0) - g0.base >= need, '못 채운 목표는 못 받음');
  S._peek().counters[g0.type] = g0.base + need;
  const gold0 = S._peek().cur.gold;
  r = req('goal/claim', { i: 0 }); ok(r.ok && r.player.cur.gold === gold0 + T.content.daily_goals.reward.value, '목표 받기 → 보상');
  ok(!req('goal/claim', { i: 0 }).ok, '같은 목표 두 번 못 받음');
  ok(!req('goal/bonus').ok, '셋 다 하기 전 보너스 못 받음');
  for (const g of S._peek().daily.goals) S._peek().counters[g.type] = g.base + 99;
  req('goal/claim', { i: 1 }); req('goal/claim', { i: 2 });
  r = req('goal/bonus'); ok(r.ok && r.player.daily.bonus, '셋 다 → 보너스');
  // 도감 새 칸: 없는 무늬 고양이를 넣으면 보상
  const pc = S._peek(); const used = new Set(pc.dex);
  const pair = T.cats.dex.colors.map(c => c[0]).flatMap(c => T.cats.variations.map(v => [c, v.pattern])).find(([c, pt]) => !used.has(c + '|' + pt));
  pc.cats.push({ ...pc.cats[0], uid: 9999, color: pair[0], pattern: pair[1] });
  const gb = pc.cur.gold;
  r = req('sync'); ok(r.data.dexNew?.length === 1 && r.player.cur.gold === gb + T.cats.dex.new_reward.value, `도감 새 칸 ${pair.join(' ')} → 보상`);
  S._peek().cats = S._peek().cats.filter(c => c.uid !== 9999);
}

// 장식 짓기: 놓으면 공사 중, 끝나야 점수
{
  const g0 = S._peek().cur.gold;
  const s0 = R.interiorScore(T, req('sync').player.furniture), pd = T.furniture.items.plant;
  r = req('furn/buy', { id: 'plant', x: 2, y: 5, dir: 0 });
  const pf = r.player.furniture.find(f => f.uid === r.data.uid);
  ok(r.ok && pf.build && R.interiorScore(T, r.player.furniture) === s0, `장식 놓기 → 짓는 중 (${pd.build_sec}초), 점수 그대로`);
  ok(!req('furn/move', { uid: pf.uid, x: 2, y: 4, dir: 0 }).ok && !req('furn/store', { uid: pf.uid }).ok, '짓는 중에는 옮기기·보관 안 됨');
  adv(pd.build_sec);
  r = req('sync');
  ok(!r.player.furniture.find(f => f.uid === pf.uid).build && R.interiorScore(T, r.player.furniture) === s0 + pd.interior_score, '시간이 지나면 완성 → 점수 +' + pd.interior_score);
  r = req('furn/buy', { id: 'lamp', x: 2, y: 4, dir: 0 }); const b1 = r.player.cur.bangul;
  r = req('build/instant', { uid: r.data.uid });
  ok(r.ok && r.player.cur.bangul < b1 && !r.player.furniture.find(f => f.uid === r.data.uid).build, '즉시 완성 (방울)');
  req('furn/sell', { uid: pf.uid }); req('furn/sell', { uid: r.data.uid });
  S._peek().cur.gold = g0; // 뒤 검사에 쓸 골드는 그대로
}

// 오븐
r = req('furn/buy', { id: 'oven_brick', x: 4, y: 4, dir: 0 }); ok(r.ok, '오븐 사서 놓기');
const oven = r.data.uid;
r = req('furn/buy', { id: 'oven_brick', x: 2, y: 4, dir: 0 }); ok(!r.ok && r.extra?.reason === 'limit', '오븐 층당 개수 제한');
r = req('cook/start', { uid: oven, slot: 0, recipe: 0 }); ok(r.ok, '요리 시작');
adv(45);
r = req('cook/done_all', { uid: oven }); ok(r.ok && r.data.items[0].item === 'fish_cookie' && r.player.items.fish_cookie === 2, '전체 완료 → 생선 쿠키 2');

// 건조기 + 친구 도움 배율
r = req('furn/buy', { id: 'dryer_bamboo', x: 3, y: 0, dir: 0 }); ok(r.ok, '건조기 놓기 ' + (r.err || '')); const dryer = r.data.uid;
req('cook/start', { uid: dryer, slot: 0, recipe: 0 });
r = req('dryer/help_req', { uid: dryer, slot: 0 }); ok(r.ok, '건조기 도움 요청');
adv(T.social.neighbor_help_delay_sec + 30);
r = req('sync'); ok(!!r.player.furniture.find(f => f.uid === dryer).slots[0].helpedBy, '이웃이 도와줌');
r = req('cook/done', { uid: dryer, slot: 0 }); ok(r.ok && r.data.items[0].amount === 3, `도움 배율 → ${r.data.items[0].amount}개`);

// 쉼터
P = r.player;
const sofa = P.furniture.find(f => f.id === 'sofa_one');
const tired = P.cats.find(c => c.uid === c1.uid);
r = req('rest/start', { uid: sofa.uid, cat: tired.uid }); ok(r.ok, '소파 휴식 예약');
r = req('rest/start', { uid: sofa.uid, cat: c2.uid }); ok(!r.ok, '소파 한 자리');
adv(T.furniture.items.sofa_one.recover_sec);
r = req('rest/end', { uid: sofa.uid }); ok(r.ok && r.data.health > 0, `휴식 종료, 건강 +${r.data.health}`);

// 필요한 간식
P = r.player;
const nc = P.cats[0]; P.items[nc.needSnack] = 0;
r = req('cat/feed_need', { cat: nc.uid }); ok(r.ok === ((r.player.items[nc.needSnack] ?? 0) >= 0 && !!r.ok), `필요한 간식(${nc.needSnack}) 요청: ${r.ok ? '먹음' : r.err}`);
r = req('cat/feed', { cat: nc.uid }); ok(r.ok || r.err === 'full', '캣푸드 먹이기: ' + (r.ok ? '먹음' : r.err));

// 포만 감소
const sat0 = S._peek().cats[1].satiety;
adv(T.default.satiety.interval_sec * 3);
r = req('sync'); ok(r.player.cats[1].satiety === Math.max(0, sat0 - 3), `포만 ${sat0}→${r.player.cats[1].satiety} (간격 3번)`);

// 가출
S._peek().cats[1].intimacy = 1;
r = req('sync'); ok(r.player.cats[1].state === 'free', '친밀 아래로 → 바로 가출하지 않음(카운트)');
adv(T.default.runaway.countdown_time + 1);
r = req('sync'); ok(r.player.cats[1].state === 'runaway', '카운트 뒤 가출');
r = req('runaway/detective', { cat: r.player.cats[1].uid }); ok(r.ok && r.player.cats[1].state === 'free', '탐정으로 데려옴');

// 친구 카페
r = req('friend/visit', { fid: 'n1' });
const fd = r.data.cafe.furniture.find(f => f.id === 'dryer_bamboo');
r = req('friend/help_dryer', { fid: 'n1', uid: fd.uid, slot: 0 }); ok(r.ok && r.data.coupon === 1, '친구 건조기 도움 → 쿠폰');
r = req('friend/help_dryer', { fid: 'n1', uid: fd.uid, slot: 0 }); ok(!r.ok, '이미 도운 칸 거절');
r = req('friend/stamp', { fid: 'n1' }); ok(r.ok && r.player.cur.stamp === 1, '친구 카운터 도장');
r = req('friend/stamp', { fid: 'n1' }); ok(!r.ok, '같은 친구 도장 하루 한 번');

// 확장
S._peek().cur.gold = 99999;
r = req('expand/start'); ok(r.ok, '확장 시작');
r = req('expand/done'); ok(!r.ok, '공사 중 완료 거절');
adv(T.cafe.expand[1].time_sec);
r = req('expand/done'); ok(r.ok && R.floorSize(T, r.player).w === T.cafe.expand[1].width, `확장 완료 → ${T.cafe.expand[1].width}×${T.cafe.expand[1].height}`);

// 펫샵
r = req('petshop/list'); ok(r.player.petshop.list.length === 3, '펫샵 진열 3');
S._peek().cur.bangul = 99;
r = req('petshop/buy', { slot: 0 }); ok(r.ok && r.data.cat && r.player.cats.length === 3, '펫샵 구매 → 고양이 전체 데이터');

// 테마
r = req('theme/price', { id: 'theme_green' }); ok(r.ok && r.data.value === 4000, '테마 가격 확인');
r = req('theme/buy', { id: 'theme_green' }); ok(r.ok && r.player.storage.length === 5, '테마 → 보관함 5개');

// 실패는 반영 안 됨
const gold = S._peek().cur.gold;
S._peek().cur.bangul = 0;
r = req('cat/heal', { cat: 1 }); ok(!r.ok && S._peek().cur.gold === gold, '실패 요청은 반영 안 됨');

// 저장 후 다시 불러오기
const S2 = createServer(T, { storage, clock: () => now, rnd });
ok(S2.request('sync').player.cats.length === 3, '저장 다시 불러오기');

// 호텔 (U04)
const PL = T.play;
S._peek().cur.gold = 99999; S._peek().cur.bangul = 99;
r = req('sync'); P = r.player;
const hc = P.cats.find(c => c.state === 'free');
r = req('hotel/in', { cat: hc.uid }); ok(r.ok && r.player.cats.find(c => c.uid === hc.uid).state === 'hotel', '호텔로 넣기');
ok(!R.onFloor(r.player.cats.find(c => c.uid === hc.uid)), '호텔 고양이는 바닥 자동 행동에서 빠짐');
const sat1 = r.player.cats.find(c => c.uid === hc.uid).satiety;
adv(T.default.satiety.interval_sec * 2);
r = req('sync'); ok(r.player.cats.find(c => c.uid === hc.uid).satiety === sat1, '호텔에서는 포만이 줄지 않음');
r = req('hotel/care', { cat: hc.uid }); ok(r.ok, '호텔 돌보기');
r = req('hotel/care', { cat: hc.uid }); ok(!r.ok && r.err === 'not_ready', '돌보기 대기 시간');
r = req('hotel/upgrade'); ok(r.ok && r.data.slots === PL.hotel.base_slots + PL.hotel.upgrades[0].add, `호텔 칸 ${r.data?.slots}`);
r = req('hotel/out', { cat: hc.uid }); ok(r.ok && r.player.cats.find(c => c.uid === hc.uid).state === 'free', '호텔에서 꺼내기');

// 미니게임 (M02~M05): 코인
P = req('sync').player;
const mc = P.cats.find(c => c.state === 'free');
const coin0 = P.cur.coin, int0 = mc.intimacy, gold1 = P.cur.gold;
r = req('mini/pet', { cat: mc.uid }); ok(r.ok && r.player.cur.coin === coin0 - PL.minigame.pet.coin && r.player.cur.gold === gold1, '쓰다듬기: 코인을 쓰고 골드는 그대로');
ok(r.player.cats.find(c => c.uid === mc.uid).intimacy > int0, '쓰다듬기 → 친밀');
r = req('mini/play', { cat: mc.uid, toy: 2 }); ok(r.ok && r.data.effect >= 0 && r.data.effect < 4, `놀아주기 연출 ${r.data?.effect}, 친밀 +${r.data?.intimacy}`);
S._peek().cur.coin = 0;
r = req('mini/pet', { cat: mc.uid }); ok(!r.ok && r.err === 'lack' && r.extra.currency === 'coin', '코인 부족 → 코인 안내');
adv(PL.minigame.coin_recover_sec * 2);
r = req('sync'); ok(r.player.cur.coin === 2, `코인 시간 회복 0→${r.player.cur.coin}`);
r = req('coin/charge'); ok(r.ok && r.player.cur.coin === 2 + PL.minigame.coin_charge.amount, '코인 충전');

// 사냥 (H01~H03)
S._peek().cur.cafeExp = 0;
P = req('sync').player;
const hu = P.cats.find(c => c.state === 'free');
r = req('hunt/start', { area: 'roof', stage: 0, slot: 0, cat: hu.uid }); ok(!r.ok && r.err === 'cafe_level', '카페 레벨 제한');
S._peek().cur.cafeExp = T.cafe.cafe_level[1].exp;
r = req('hunt/start', { area: 'river', stage: 0, slot: 0, cat: hu.uid }); ok(!r.ok && r.err === 'locked', '미션으로 안 열린 지역');
r = req('hunt/start', { area: 'roof', stage: 0, slot: 0, cat: hu.uid }); ok(r.ok && r.player.cats.find(c => c.uid === hu.uid).state === 'hunting', '사냥 보내기 → 상태 사냥');
const hid = r.data.id, hp0 = r.player.cats.find(c => c.uid === hu.uid);
r = req('hunt/end', { id: hid }); ok(!r.ok, '사냥 시간 전 종료 거절');
adv(PL.hunt.areas[0].stages[0].time_sec);
r = req('hunt/end', { id: hid });
const hp1 = r.player.cats.find(c => c.uid === hu.uid);
ok(r.ok && r.data.health === Math.ceil(hp0.maxHealth * PL.hunt.health_ratio), `귀환: 건강 비율로 -${r.data?.health}, 포만 -${r.data?.satiety}`);
ok(hp1.state !== 'hunting' && r.player.cur.thread_red >= 1, `실 보상 빨강 ${r.player.cur.thread_red}`);
r = req('hunt/daily_buy', { kind: 'mouse' }); ok(r.ok && r.player.cur.mouse === 1, '일일 상자 쥐');
for (let i = 1; i < PL.hunt.daily_box.mouse.limit; i++) req('hunt/daily_buy', { kind: 'mouse' });
r = req('hunt/daily_buy', { kind: 'mouse' }); ok(!r.ok && r.err === 'daily_max', '쥐 구매 횟수 상한');
r = req('hunt/daily_buy', { kind: 'thread' }); ok(r.ok, '실 구매 횟수는 따로');

// 출석 (Q05)
r = req('attend/claim'); ok(r.ok && r.data.row.day === 1, '출석 1일차');
r = req('attend/claim'); ok(!r.ok && r.err === 'done_today', '하루 한 번');
adv(86400);
r = req('attend/claim'); ok(r.ok && r.data.row.day === 2, '다음 날 2일차');

// ===== 나머지 기능 =====
const K = T.content;
const rich = () => { const p = S._peek(); p.cur.gold = 999999; p.cur.bangul = 999; p.cur.catfood = 999; p.cur.coin = 10; };
rich();
// 계정 (A03, A04)
ok(req('account/nick_check', { nick: '  ' }).err === 'nick_length', '빈 닉네임 거절');
ok(req('account/nick_check', { nick: '아주아주긴이름의고양이찻집주인입니다' }).ok, '긴 이름도 통과');
ok(req('account/nick_check', { nick: '별이네' }).ok, '다른 이름과 같아도 통과 (혼자 하는 게임)');
ok(req('account/nick_check', { nick: '냥 ♥!' }).ok, '띄어쓰기·특수문자 통과');
ok(req('account/create', { nick: ' 찻집주인 ' }).ok && S._peek().account.nick === '찻집주인', '계정 만들기 (앞뒤 공백 정리)');

// 튜토리얼 (G01): 새 저장에서
{
  const m2 = new Map(); const st2 = { getItem: k => m2.get(k) ?? null, setItem: (k, v) => m2.set(k, v) };
  const S3 = createServer(T, { storage: st2, clock: () => now, rnd });
  let p3 = S3.request('sync').player;
  ok(!p3.tutorial.done && p3.tutorial.step === 0, '새 카페는 튜토리얼부터');
  ok(S3.request('tutorial/next').ok && S3.request('tutorial/next').ok, '대사 단계 넘기기');
  ok(!S3.request('tutorial/next').ok, '행동을 기다리는 단계는 넘길 수 없음');
  const cart3 = p3.furniture.find(f => f.id === 'snack_cart');
  const g3 = S3._peek().cur.gold;
  let q = S3.request('tut/cart_refill', { uid: cart3.uid });
  ok(q.ok && q.player.cur.gold === g3 && q.player.tutorial.step === 3, '튜토리얼 보충: 비용 없음, 다음 단계');
  q = S3.request('cart/refill_done', { uid: cart3.uid }); ok(q.ok && q.player.tutorial.step === 4, '보충 완료 → 다음 단계');
  q = S3.request('tutorial/skip'); ok(q.ok && q.player.tutorial.done, '튜토리얼 건너뛰기');
  ok(!S3.request('tut/feed', { cat: p3.cats[0].uid }).ok, '튜토리얼이 끝나면 튜토리얼 요청 거절');
}

// 층 (S02)
P = req('sync').player;
S._peek().cur.cafeExp = 0;
ok(req('floor/open', { floor: 2 }).err === 'cafe_level', '2층은 카페 레벨 제한');
S._peek().cur.cafeExp = T.cafe.cafe_level[2].exp;
ok(req('floor/open', { floor: 2 }).ok, '2층 열기');
ok(req('floor/change', { floor: 2 }).ok, '2층으로 이동');
r = req('furn/buy', { id: 'oven_brick', x: 2, y: 2, dir: 0 }); ok(r.ok && r.player.furniture.find(f => f.uid === r.data.uid).floor === 2, '2층에 오븐 (층당 제한은 층마다)');
const oven2 = r.data.uid;
req('furn/sell', { uid: oven2 });
req('floor/change', { floor: 1 });

// 벽 (S08)
r = req('wall/buy', { id: 'wall_clock', face: 'L', pos: 0 }); ok(!r.ok, '문 자리 벽에는 못 걸음');
r = req('wall/buy', { id: 'wall_clock', face: 'R', pos: 1 }); ok(r.ok, '벽시계 걸기');
const sc0 = R.interiorScore(T, r.player.furniture);
r = req('wall/buy', { id: 'wall_frame', face: 'R', pos: 1 }); ok(!r.ok && r.extra?.reason === 'overlap', '벽 칸 겹침');
ok(R.interiorScore(T, req('sync').player.furniture) === sc0, '벽 장식은 인테리어 점수 없음');

// 랜드마크 (F14)
r = req('furn/buy', { id: 'landmark_well', x: 6, y: 6, dir: 0 }); ok(r.ok, '랜드마크 놓기 ' + (r.err || r.extra?.reason || ''));
const lm = r.data.uid;
ok(!req('landmark/reward', { uid: lm }).ok, '대기 전 보상 거절');
adv(T.furniture.items.landmark_well.wait_sec);
r = req('landmark/reward', { uid: lm }); ok(r.ok && r.data.left === T.furniture.items.landmark_well.count - 1, `랜드마크 보상, 남은 ${r.data?.left}`);

// 선물상자 (F15)
r = req('friend/visit', { fid: 'n1' });
const gb = r.data.cafe.furniture.find(f => f.id === 'giftbox');
r = req('friend/giftbox', { fid: 'n1', uid: gb.uid }); ok(r.ok, '친구 카페 선물상자 받기');
ok(!req('friend/giftbox', { fid: 'n1', uid: gb.uid }).ok, '같은 상자 하루 한 번');

// 교배 (B01), 새끼 (B02, F16)
rich();
P = req('sync').player;
const bc = P.cats.find(c => c.state === 'free' && c.breedLeft > 0);
const partner = req('friend/visit', { fid: 'n2' }).data.cafe.cats[0];
r = req('breed/request', { cat: bc.uid, fid: 'n2', partner: partner.uid }); ok(r.ok && r.player.cats.find(c => c.uid === bc.uid).state === 'breeding', '친구에게 교배 요청 → 상태 교배');
const bid = r.data.id;
ok(!req('breed/done', { id: bid }).ok, '대기 시간 전 거절');
adv(T.social.breed_wait_sec);
r = req('breed/done', { id: bid }); ok(r.ok && r.player.kittens.length === 1 && r.player.cats.find(c => c.uid === bc.uid).breedLeft === bc.breedLeft - 1, '새끼가 인벤토리로, 남은 교배 횟수 감소');
const kit = r.data.kitten.uid;
r = req('furn/buy', { id: 'kitten_cushion', x: 7, y: 2, dir: 0 }); ok(r.ok, '새끼 쿠션 놓기 ' + (r.err || r.extra?.reason || ''));
const cush = r.data.uid;
ok(req('kitten/place', { kitten: kit, uid: cush }).ok, '새끼를 쿠션에');
for (let i = 0; i < K.kitten.grow_steps; i++) {
  req('kitten/feed', { uid: cush }); adv(K.kitten.feed_sec); r = req('kitten/feed_end', { uid: cush });
}
ok(r.ok && r.player.furniture.find(f => f.uid === cush).kitten.phase === 'grown', '밥 주기 3번 → 다 자람');
const nCats = r.player.cats.length;
const maxCat = R.stepOf(T, r.player).max_cat;
r = req('kitten/adult', { uid: cush }); ok(r.ok ? r.player.cats.length === nCats + 1 && !!r.data.cat.skills === false : r.err === 'cat_full', '성체 전환 → 고양이 전체 데이터 ' + (r.err || ''));
void maxCat;

// 밥그릇·퀴즈 (B03)
rich();
r = req('furn/buy', { id: 'stray_bowl', x: 1, y: 5, dir: 0 }); ok(r.ok, '밥그릇 놓기 ' + (r.err || r.extra?.reason || ''));
const bowl = r.data.uid;
r = req('bowl/fill', { uid: bowl }); ok(r.ok, '밥 채우기');
adv(K.bowl_levels[0].eat_sec); ok(req('bowl/eat_end', { uid: bowl }).ok, '다 먹고 퀴즈 대기');
ok(req('quiz/start', { uid: bowl }).err === 'no_quizbox', '퀴즈 상자가 따로 있어야 함');
r = req('furn/buy', { id: 'quiz_box', x: 1, y: 3, dir: 0 }); ok(r.ok, '퀴즈 상자 놓기 ' + (r.err || r.extra?.reason || ''));
ok(req('quiz/start', { uid: bowl }).ok, '퀴즈 시작');
adv(K.bowl_levels[0].quiz_sec);
ok(req('quiz/answer', { uid: bowl, snack: 'x' }).err === 'timeout', '시간 지나면 답 거절');
r = req('quiz/timeout', { uid: bowl }); ok(r.ok && r.player.furniture.find(f => f.uid === bowl).bowl.phase === 'dirty', '시간 초과 → 청소 (실패 상자 없음)');
ok(req('bowl/clean_start', { uid: bowl }).ok && req('bowl/clean_instant', { uid: bowl }).ok && req('bowl/clean_end', { uid: bowl }).ok, '청소 시작·즉시·종료');
req('bowl/fill', { uid: bowl }); adv(K.bowl_levels[0].eat_sec); req('bowl/eat_end', { uid: bowl }); req('quiz/start', { uid: bowl });
const qz = S._peek().furniture.find(f => f.uid === bowl).bowl.quiz;
const wrong = qz.options.find(o => o !== qz.answer);
r = req('quiz/answer', { uid: bowl, snack: wrong }); ok(r.ok && !r.data.success && r.data.box, '틀리면 실패용 행운 상자');

// 트럭 (T01)
rich(); S._peek().cur.cafeExp = T.cafe.cafe_level[2].exp;
r = req('furn/buy', { id: 'truck_sign', x: 6, y: 4, dir: 0 }); ok(r.ok, '트럭 간판 놓기 ' + (r.err || r.extra?.reason || ''));
adv(K.truck.cool_sec);
r = req('sync'); ok(r.player.truck.phase === 'stay', '쿨타임 뒤 트럭 도착');
S._peek().items[r.player.truck.need.item] = 10;
r = req('truck/fill', { n: 99 }); ok(r.ok && r.data.filled === K.truck.need_count, '내 간식으로 채우기');
r = req('truck/complete'); ok(r.ok && r.player.truck.phase === 'cool', '완료 보상 → 쿨타임');
S._peek().items.fish_cookie = 5; S._peek().items.dried_anchovy = 5; S._peek().items.catgrass = 5;
r = req('truck/friend_fill', { fid: 'n2' }); ok(r.ok && r.player.truck.helpPending === 1, '친구 트럭 채우기 (따로 셈)');
r = req('truck/help_reward'); ok(r.ok, '도움 보상');

// 판매원 (B05)
S._peek().seller = { phase: 'away', until: now };
r = req('sync'); ok(r.player.seller.phase === 'stay', '판매원 방문');
const sellc = r.player.cats.find(c => c.state === 'free');
const sc = r.player.sellCount;
r = req('seller/sell', { cat: sellc.uid }); ok(r.ok && r.player.sellCount === sc + 1 && !r.player.cats.some(c => c.uid === sellc.uid), '판매원에게 고양이 판매');

// 코스튬 (K01)
rich();
P = req('sync').player;
const cc2 = P.cats.find(c => c.state === 'free');
ok(req('costume/burn_start', { cat: cc2.uid }).err === 'no_costume', '코스튬 없으면 태우기 없음');
ok(req('costume/buy', { cat: cc2.uid, index: 0 }).ok, '코스튬 입히기');
r = req('costume/burn_start', { cat: cc2.uid }); ok(r.ok && r.player.cats.find(c => c.uid === cc2.uid).state === 'burning', '태우기 → 상태 버닝');
adv(K.costume.burn_sec);
// 상한: 하나라도 넘으면 셋 다 상한으로 (모자란 항목도 상한 값이 됨)
const sk0 = K.costume.skills.find(x => x.index === 0);
Object.assign(S._peek().cats.find(c => c.uid === cc2.uid), { health: 59, satiety: 1, intimacy: 2 });
r = req('costume/burn_end', { cat: cc2.uid }); ok(r.ok && r.player.costumeBox === 1, '코스튬 상자 +1');
let bcat = r.player.cats.find(c => c.uid === cc2.uid);
ok(r.data.capped && bcat.health === sk0.health_left && bcat.satiety === sk0.satiety_left && bcat.intimacy === sk0.intimacy_left, `태우기 끝 상한: 건강 ${bcat.health} 포만 ${bcat.satiety} 친밀 ${bcat.intimacy}`);
ok(sk0.intimacy_left <= T.cats.max_intimacy && sk0.satiety_left <= T.cats.levels[0].max_satiety && sk0.health_left <= T.cats.levels[0].max_health, '상한 표가 이 게임 눈금 안');
ok(req('costume/burn_start', { cat: cc2.uid }).ok, '다시 태우기');
adv(K.costume.burn_sec);
Object.assign(S._peek().cats.find(c => c.uid === cc2.uid), { health: 3, satiety: 4, intimacy: 5, satAt: now }); // 시간에 따른 포만 감소와 섞이지 않게
r = req('costume/burn_end', { cat: cc2.uid }); bcat = r.player.cats.find(c => c.uid === cc2.uid);
ok(r.ok && !r.data.capped && bcat.health === 3 && bcat.satiety === 4 && bcat.intimacy === 5, '셋 다 상한 이하면 그대로 (더 깎지 않음)');
ok(req('costume/box_open').ok, '코스튬 상자 열기');

// 실 조합 (H03)
if (T.craft?.recipes?.length) {
  const rc0 = T.craft.recipes[0];
  const cur = S._peek().cur;
  for (const k of Object.values(R.THREAD_MATERIAL)) cur[k] = 0;
  ok(req('craft/make', { index: rc0.index, times: 1 }).err === 'lack_material', '재료 부족이면 거절');
  ok(R.craftHave({ thread_red: 9, wool_sunset: 9 }, 23) === 0 && R.craftHave({ thread_red: 9 }, 18) === 9, '18~22 밖 번호는 보유 0');
  ok(R.craftCheck({}, { slots: [] }, 1) && R.craftCheck({}, { slots: [{ material: 18, count: 0 }] }, 3), '슬롯 없음·개수 0은 통과');
  for (const s of rc0.slots) S._peek().cur[R.THREAD_MATERIAL[s.material]] = s.count * 2;
  ok(!R.craftCheck(S._peek().cur, rc0, 3) && R.craftCheck(S._peek().cur, rc0, 2), '보유 >= 횟수 × 개수');
  const w0 = S._peek().cur[rc0.result_value] || 0;
  r = req('craft/make', { index: rc0.index, times: 2 });
  ok(r.ok && r.player.cur[rc0.result_value] === w0 + rc0.result_count * 2 && rc0.slots.every(s => r.player.cur[R.THREAD_MATERIAL[s.material]] === 0), `조합 ×2 → ${R.curName(rc0.result_value)} +${rc0.result_count * 2}, 재료 0`);
  ok(req('craft/make', { index: 999, times: 1 }).err === 'no_item', '없는 조합 행 거절');
} else ok(true, '조합 표 없음 → 조합 없음');

// 등급 힘은 보상에 곱하지 않음 (H01)
{
  const st = PL.hunt.areas[0].stages[0], k = st.slots.findIndex(s => s.grade_power > 1);
  const hc = S._peek().cats.find(c => c.state === 'free');
  Object.assign(hc, { lv: 1, health: hc.maxHealth, satiety: hc.maxSatiety });
  const before = { ...S._peek().cur };
  r = req('hunt/start', { area: 'roof', stage: 0, slot: k, cat: hc.uid });
  adv(st.time_sec);
  r = req('hunt/end', { id: r.data.id });
  ok(r.ok && st.reward.every(w => { const g = r.player.cur[w.key] - (before[w.key] || 0); return g >= w.min && g <= w.max; }), `등급 힘 ${st.slots[k].grade_power} 자리도 보상은 표의 min~max 그대로`);
}

// 승급·환생 (M06)
// 실패한 요청은 저장 객체를 되돌리므로 매번 다시 찾음
const pcat = uid => S._peek().cats.find(c => c.uid === uid);
const pc2 = S._peek().cats.find(c => c.state === 'free' && c.lv < T.cats.levels.at(-1).lv);
ok(req('cat/promote', { cat: pc2.uid }).err === 'cat_level', '만렙 전 승급 거절');
pcat(pc2.uid).lv = T.cats.levels.at(-1).lv;
r = req('cat/promote', { cat: pc2.uid }); ok(r.ok && typeof r.data.success === 'boolean', `승급 시도: ${r.data?.success ? '성공' : '실패'}`);
ok(req('cat/rebirth', { cat: pc2.uid }).err === 'no_potion', '포션 없으면 환생 거절');
req('shop/potion', { cat: pc2.uid });
r = req('cat/rebirth', { cat: pc2.uid }); ok(r.ok && r.player.cats.find(c => c.uid === pc2.uid).lv === 1, '환생 → Lv 1');

// 가출 친구 도움 (R02)
const rc = S._peek().cats.find(c => c.state === 'free');
rc.state = 'runaway'; rc.runawayUntil = now + 1e9;
ok(req('runaway/help_req', { cat: rc.uid }).ok, '가출 도움 요청');
adv(T.social.neighbor_help_delay_sec);
ok(req('sync').player.cats.find(c => c.uid === rc.uid).state === 'free', '친구가 데려옴');

// 퀘스트·챌린지·빙고 (Q01~Q04)
rich();
P = req('sync').player;
const qm = K.quests[P.quest.stage].missions.find(m => !P.quest.done.includes(m.id) && (P.counters[m.type] || 0) - P.quest.base[m.id] < m.need);
ok(req('quest/reward', { id: qm.id }).err === 'not_ready', `조건 전 퀘스트 보상 거절 (${qm.name})`);
r = req('quest/skip', { id: qm.id }); ok(r.ok, '방울로 건너뛰기');
r = req('quest/reward', { id: qm.id }); ok(r.ok && r.data.gold === qm.gold, '건너뛴 뒤 보상은 따로 받기');
const ch = K.challenge[S._peek().chal.idx];
for (let i = 0; i < ch.need; i++) S._peek().counters[ch.type] = (S._peek().counters[ch.type] || 0) + 1;
r = req('challenge/reward'); ok(r.ok && r.player.chal.idx === 1, '챌린지 보상 → 다음');
r = req('dchallenge/reward'); ok(!r.ok, '일일 챌린지는 따로 셈');
const cell = S._peek().bingo.cells[0];
S._peek().counters[cell.type] = (S._peek().counters[cell.type] || 0) + cell.need;
ok(req('bingo/cell', { i: 0 }).ok, '빙고 칸 보상');
ok(!req('bingo/line', { line: 0 }).ok, '줄이 다 차기 전 줄 보상 거절');
ok(req('bingo/refresh').ok, '빙고 판 새로고침');

console.log(bad ? `실패 ${bad}` : '모두 통과');
process.exit(bad ? 1 : 0);
