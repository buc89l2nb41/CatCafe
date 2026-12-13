// 서버와 화면이 같이 쓰는 규칙 (DOM 없음). 숫자는 모두 표(T)에서 읽습니다.

// ---------- 재화 (기획서 1장) ----------
// 키가 서로 다르면 서로 다른 재화입니다. 하나로 합치지 않습니다.
export const CURRENCIES = [
  { key: 'gold', id: 'C01', name: '골드', icon: '💰' },
  { key: 'bangul', id: 'C02', name: '방울', icon: '🔔' },
  { key: 'goldBangul', id: 'C03', name: '골드방울', icon: '🛎️' },
  { key: 'coupon', id: 'C04', name: '쿠폰', icon: '🎟️' },
  { key: 'catfood', id: 'C05', name: '캣푸드', icon: '🥫' },
  { key: 'mouse', id: 'C06', name: '쥐', icon: '🐭' },
  { key: 'heart', id: 'C07', name: '하트', icon: '❤️' },
  { key: 'coin', id: 'C08', name: '코인', icon: '🪙' },
  { key: 'ticket', id: 'C09', name: '티켓', icon: '🎫' },
  { key: 'thread_red', id: 'C10', name: '빨강 실', icon: '🧵' },
  { key: 'thread_orange', id: 'C10', name: '주황 실', icon: '🧵' },
  { key: 'thread_yellow', id: 'C10', name: '노랑 실', icon: '🧵' },
  { key: 'thread_green', id: 'C10', name: '초록 실', icon: '🧵' },
  { key: 'thread_blue', id: 'C10', name: '파랑 실', icon: '🧵' },
  { key: 'wool_sunset', id: 'C11', name: '선셋 울', icon: '🧶' },
  { key: 'wool_summer', id: 'C11', name: '서머 울', icon: '🧶' },
  { key: 'wool_bluelight', id: 'C11', name: '블루라이트 울', icon: '🧶' },
  { key: 'cafeExp', id: 'C12', name: '카페 경험치', icon: '⭐' },
  { key: 'stamp', id: 'C15', name: '도장', icon: '🔖' },
];
export const CUR = Object.fromEntries(CURRENCIES.map(c => [c.key, c]));

// ---------- 실 조합 (H03, C10) ----------
// 재료 번호는 실 색입니다. 이 다섯이 아닌 번호는 보유 0으로 봅니다. 울은 여기에 넣지 않습니다.
export const THREAD_MATERIAL = { 18: 'thread_red', 19: 'thread_orange', 20: 'thread_yellow', 21: 'thread_green', 22: 'thread_blue' };
export const craftHave = (cur, material) => { const k = THREAD_MATERIAL[material]; return k ? (cur[k] || 0) : 0; };
// 슬롯마다 보유 >= 만들 횟수 × 재료 개수. 필요 개수 0인 슬롯과 슬롯이 없는 행은 통과
export function craftCheck(cur, recipe, times) {
  if (!Number.isInteger(times) || times < 1) return false;
  for (const s of recipe.slots || []) {
    if (!s.count) continue;
    if (craftHave(cur, s.material) < times * s.count) return false;
  }
  return true;
}
export const curName = k => CUR[k]?.name || k;
export const curIcon = k => CUR[k]?.icon || '';

// ---------- 모드와 조작 총표 (기획서 22장) ----------
export const MODES = { my: '내 카페', friend: '친구 카페', other: '다른 카페', petshop: '펫샵', theme: '테마 미리보기' };
// 'op' = 조작 있음, 'help' = 친구 도움, 'stamp' = 도장 요청, 'auto' = 고양이 자동,
// null = 그 모드 함수가 비어 있음(—), 키 없음 = 확인하지 않음(빈칸). 둘 다 조작을 넣지 않습니다.
export const OPS = {
  table:   { my: 'op', friend: null, other: null, petshop: null, theme: null },
  guest:   { my: 'op', friend: null, other: null, petshop: null, theme: null },
  cart:    { my: 'op', friend: null, other: null, petshop: null, theme: null },
  oven:    { my: 'op', friend: null, other: null, petshop: null, theme: null },
  dryer:   { my: 'op', friend: 'help', other: null, petshop: null, theme: null },
  grass:   { my: 'op', friend: 'help', other: null, petshop: null, theme: null },
  bed:     { my: 'op', friend: null, other: null, petshop: null, theme: null },
  tower:   { my: 'op', friend: null, other: null, petshop: null, theme: null },
  sofa:    { my: 'op', friend: null, other: null, petshop: null, theme: null },
  toy:     { my: 'auto' },
  counter: { my: 'op', friend: 'stamp', other: null, petshop: null, theme: null },
  barrier: { my: 'op', friend: null, other: null, petshop: null, theme: null },
  staff:   { my: 'op' },
  part:    { my: 'op' },
  landmark:{ my: 'op', friend: null, other: null, petshop: null, theme: null },
  giftbox: { my: 'touch', friend: 'op', other: null, petshop: null, theme: null },
  cushion: { my: 'op', friend: null, other: null, petshop: null, theme: null },
  bowl:    { my: 'op', friend: 'help', other: null, petshop: null, theme: null },
  quizbox: { my: 'op', friend: null, other: null, petshop: null, theme: null },
  truck_sign: { my: 'op', friend: 'op', other: null, petshop: null, theme: null },
  decor:   {},
};
const FEATURE_OF_KIND = {
  table: 'table', cart: 'cart', oven: 'oven', dryer: 'dryer', grass: 'grass', bed: 'bed', tower: 'tower', sofa: 'sofa',
  wheel: 'toy', mouse: 'toy', mobile: 'toy', catbox: 'toy', counter: 'counter', decor: 'decor',
  landmark: 'landmark', giftbox: 'giftbox', cushion: 'cushion', bowl: 'bowl', quizbox: 'quizbox', truck_sign: 'truck_sign',
};
export const featureOf = kind => FEATURE_OF_KIND[kind] || 'decor';
export const opFor = (feature, mode) => (OPS[feature] ? OPS[feature][mode] ?? null : null);

// ---------- 표 읽기 ----------
export const fdef = (T, id) => T.furniture.items[id];
export const stepOf = (T, P) => T.cafe.expand[P.expand];
export function floorSize(T, P) {
  const s = stepOf(T, P), f = T.default.floor;
  return { w: Math.min(s.width, f.floor_max_width), h: Math.min(s.height, f.floor_max_height) };
}
export const doorTile = (T, P) => ({ x: 0, y: floorSize(T, P).h - 1 });

export function cafeLevel(T, exp) {
  let cur = T.cafe.cafe_level[0];
  for (const l of T.cafe.cafe_level) if (exp >= l.exp) cur = l;
  return cur;
}
export function cafeLevelNext(T, exp) { return T.cafe.cafe_level.find(l => l.exp > exp) || null; }
export function catLevelRow(T, lv) { return T.cats.levels.find(l => l.lv === lv) || T.cats.levels[T.cats.levels.length - 1]; }
export function interiorScore(T, furniture) {
  return furniture.reduce((s, f) => s + (f.build ? 0 : fdef(T, f.id)?.interior_score || 0), 0); // 공사 중인 가구는 아직 점수 없음
}
// 방향 문서에서 '미룸'으로 정해 화면에서 숨기는 것
export const hiddenFeature = (T, key) => !!T.default.hidden?.features?.includes(key);
export const hiddenFurn = (T, id) => !!T.default.hidden?.furniture?.includes(id);
// 분위기의 계속 효과 (cafe.json mood). 표에 없으면 효과 없음
export function moodGoldPct(T, score) {
  const g = T.cafe.mood?.gold; if (!g) return 0;
  return Math.min(g.max, Math.floor(score / g.per));
}
export function moodRareMul(T, score) {
  const r = T.cafe.mood?.rare; if (!r) return 1;
  return 1 + Math.min(r.max, score / r.per);
}
// 좋아하는 가구가 찻상 가까이(같은 층, range칸 안) 있는지
export function favNear(T, furniture, cat, table) {
  const fv = T.cats.fav; if (!fv || !cat?.fav || !table) return null;
  const fl = table.floor || 1;
  return furniture.find(f => f.id === cat.fav && !f.build && (f.floor || 1) === fl &&
    Math.max(Math.abs(f.x - table.x), Math.abs(f.y - table.y)) <= fv.range) || null;
}
export function instantCost(T, key, remainMs) {
  const per = T.default.instant_bangul_per_hour[key];
  if (per == null) return null; // 즉시 완료 목록에 없는 대기
  return Math.max(1, Math.ceil(Math.max(0, remainMs) / 3600000 * per));
}

// ---------- 칸 (S01, E01) ----------
// 테이블은 의자 두 개(왼쪽, 오른쪽)를 만들어 냅니다. 의자는 따로 팔지 않습니다.
export function chairTiles(def, x, y, dir) {
  if (!def || def.kind !== 'table') return [];
  return dir ? [{ x, y: y - 1, side: 'L' }, { x, y: y + 1, side: 'R' }] : [{ x: x - 1, y, side: 'L' }, { x: x + 1, y, side: 'R' }];
}
export function footprint(def, x, y, dir) { return [{ x, y, main: true }, ...chairTiles(def, x, y, dir)]; }

export const REASONS = {
  out: '카페 바닥 밖이에요',
  door: '문 앞은 비워 둬야 해요',
  overlap: '다른 가구와 겹쳐요',
  chair: '의자가 놓일 칸이 막혀 있어요',
  limit: '이 층에 놓을 수 있는 개수를 넘었어요',
  table_max: '지금 넓이에서 놓을 수 있는 테이블 수를 넘었어요',
  bed_max: '지금 넓이에서 놓을 수 있는 침대 수를 넘었어요',
  busy: '사용 중이라 지금은 안 돼요',
};
export const floorOf = f => f.floor || 1;
export function placeCheck(T, P, { id, x, y, dir = 0, ignoreUid = null, floor = null }) {
  const def = fdef(T, id);
  if (!def) return 'out';
  const fl = floor || P.curFloor || 1;
  const { w, h } = floorSize(T, P), door = doorTile(T, P);
  const others = P.furniture.filter(f => f.uid !== ignoreUid && floorOf(f) === fl); // 개수 제한은 층마다
  const taken = new Map();
  for (const f of others) for (const t of footprint(fdef(T, f.id), f.x, f.y, f.dir)) taken.set(`${t.x},${t.y}`, f);
  for (const t of footprint(def, x, y, dir)) {
    if (t.x < 0 || t.y < 0 || t.x >= w || t.y >= h) return t.main ? 'out' : 'chair';
    if (t.x === door.x && t.y === door.y) return t.main ? 'door' : 'chair';
    if (taken.has(`${t.x},${t.y}`)) return t.main ? 'overlap' : 'chair';
  }
  if (ignoreUid == null) {
    const count = k => others.filter(f => fdef(T, f.id).kind === k).length;
    const lim = T.default.floor_limit;
    if (def.kind === 'table' && count('table') >= stepOf(T, P).max_table) return 'table_max';
    if (def.kind === 'bed') {
      const extra = T.cafe.expand.slice(0, P.expand + 1).reduce((s, e) => s + (e.extra_bed || 0), 0);
      if (count('bed') >= lim.bed + extra) return 'bed_max';
    } else if (lim[def.kind] != null && count(def.kind) >= lim[def.kind]) return 'limit';
  }
  return null;
}

// ---------- 고양이 상태 (U02) ----------
// 이름만 씁니다. 번호를 매기지 않습니다.
export const CAT_STATES = {
  free: '자유', host: '접대', rest: '휴식', sick: '아픔', runaway: '가출',
  breeding: '교배', hunting: '사냥', burning: '버닝', hotel: '호텔',
};
// 검사 함수는 넷이고 서로 다릅니다.
export const canFindSeat = c => c.state === 'free';                                     // 자리 찾기
export const canHost = c => c.state === 'free' || c.state === 'rest';                   // 접대 가능
export const canMove = c => c.state === 'free' || c.state === 'rest' || c.state === 'host'; // 카페 바닥에서 이동 가능
export const isHosting = c => c.state === 'host';                                       // 접대 중
export const onFloor = c => c.state === 'free' || c.state === 'rest' || c.state === 'host' || c.state === 'sick';

// 컨디션 변화 검사: 세 스탯을 각자의 문턱과 따로 비교합니다 (평균 아님)
export function conditionLack(c, H) {
  const lack = [];
  if (c.health < H.health_cost) lack.push('health');
  if (c.satiety < H.satiety_cost) lack.push('satiety');
  if (c.intimacy < H.intimacy_cost) lack.push('intimacy');
  return lack;
}
export const LACK_TEXT = { health: '건강', satiety: '포만', intimacy: '친밀' };
export const LACK_ICON = { health: '💤', satiety: '🍽️', intimacy: '💔' };

// ---------- 진열대 상태 (F02): 검사는 각각 따로 ----------
export const cartRefillEnded = (cart, now) => cart.phase === 'refilling' && now >= cart.refillEnd;
export const cartExpired = (def, cart, now) => cart.phase === 'filled' && cart.stock > 0 && now >= cart.filledAt + def.shelf_life_sec * 1000;
export const cartEmpty = cart => cart.phase === 'filled' && cart.stock <= 0;
export const cartHalf = (def, cart) => cart.phase === 'filled' && cart.stock > 0 && cart.stock <= def.unit / 2;
export function cartStateName(def, cart, now) {
  if (cart.phase === 'none') return '없음';
  if (cart.phase === 'refilling') return cartRefillEnded(cart, now) ? '보충 완료' : '보충 중';
  if (cartExpired(def, cart, now)) return '유통기한 만료';
  if (cartEmpty(cart)) return '빔';
  if (cartHalf(def, cart)) return '절반';
  return '채워짐';
}
export const cartSellable = (def, cart, now) => cart.phase === 'filled' && cart.stock > 0 && !cartExpired(def, cart, now);

export function dayKey(ms) { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
