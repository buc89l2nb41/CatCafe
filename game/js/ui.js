// 상단 표시, 아래 메뉴, 창(시트), 편집 막대
import { T, S, api, resetAll, tutWait, onChange } from './api.js';
import * as R from './rules.js';
import { catPortrait } from './art.js';
import { sfx } from './sfx.js';
import { pieceIcon } from './art2.js';
import { $, fmt, esc, josa, timeLeft, toast } from './view.js';
import { tip, resetTips, showTip } from './tips.js';
import { qs } from './dev.js';
import { W, fdef, furnBy, enterMode, act, endHost } from './world.js';

let sheetFn = null, sheetLive = false, pressing = false, refit = () => {};
export const setRefit = fn => { refit = fn; };
const now = () => Date.now();
// 재화 아이콘: 그림이 있으면 그림, 없으면 이모지 (실·울·경험치 등은 같은 그림을 나눠 씀)
const ICON_FILE = { gold: 'gold', bangul: 'bangul', goldBangul: 'goldbangul', coupon: 'coupon', catfood: 'catfood', mouse: 'mouse', heart: 'heart', coin: 'coin', ticket: 'ticket', cafeExp: 'exp', stamp: 'stamp' };
export const curPic = k => { const f = ICON_FILE[k] || (k.startsWith('thread') ? 'thread' : k.startsWith('wool') ? 'wool' : null); return f ? `<img class="ci" src="art/icon/ic_${f}.png" alt="">` : R.curIcon(k); };
export const cost = (k, v) => `${curPic(k)} ${fmt(v)}`;
export const has = (k, v) => (S.P.cur[k] || 0) >= v;
const ITEM_PIC = new Set(['fish_cookie', 'chicken_muffin', 'dried_anchovy', 'salmon_jerky', 'catgrass']);
const item = id => { const d = T.furniture.consumables[id]; return d && ITEM_PIC.has(id) ? { ...d, icon: `<img class="ci" src="art/icon/ic_${id}.png" alt="">` } : d; };
// 공사 끝 알림: 짓던 가구가 다 지어지면 한 번 알림
let building = new Set(), claimed = -1;
onChange(() => {
  const P = S.P; if (!P) return;
  const now2 = new Set(P.furniture.filter(f => f.build).map(f => f.uid));
  for (const uid of building) if (!now2.has(uid)) { const f = P.furniture.find(x => x.uid === uid); if (f) { toast(`✨ ${T.furniture.items[f.id].name} 완성! 🏠 +${T.furniture.items[f.id].interior_score}`, 2600); sfx('place'); } }
  building = now2;
  if (claimed >= 0 && P.interiorClaimed.length > claimed) for (const i of P.interiorClaimed.slice(claimed)) { const g = T.cafe.interior_reward[i]; toast(`🏠 인테리어 보상 ${cost(g.currency, g.value)}`, 3200); }
  claimed = P.interiorClaimed.length;
  // 도감에 새 칸
  const dl = (P.dex || []).length;
  if (dexLen >= 0 && dl > dexLen) {
    for (const k of P.dex.slice(dexLen)) { const [color, pat] = k.split('|'); const cn = T.cats.dex.colors.find(x => x[0] === color)?.[1] || color, pn = T.cats.variations.find(v => v.pattern === pat)?.name || pat; toast(`📖 도감에 새 친구! ${cn} ${pn} · ${cost(T.cats.dex.new_reward.currency, T.cats.dex.new_reward.value)}`, 3000); }
    const nm = (P.dexClaimed || []).length;
    if (nm > dexMs) for (const i of P.dexClaimed.slice(dexMs)) { const m = T.cats.dex.milestones[i]; toast(`📖 도감 ${m.count}칸 달성! ${cost(m.currency, m.value)}`, 3200); }
  }
  dexLen = dl; dexMs = (P.dexClaimed || []).length;
});
let dexLen = -1, dexMs = 0;
// ui2.js 가 끼워 넣는 곳
export const EXT = { furn: () => '', cat: () => '', more: () => '', shopTabs: [], shop: () => '', storTabs: [], stor: () => '' };
export const btn = (label, act_, data = {}, cls = '', dis = false) =>
  `<button class="${cls}" data-act="${act_}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${dis ? 'disabled' : ''}>${label}</button>`;

// ---------- 시트 ----------
// 창을 처음 열 때 뜨는 설명 (tips.js)
const SHEET_TIP = new Map([[renderShop, 'shop'], [renderCats, 'cats'], [renderCat, 'catDetail'], [renderStorage, 'storage'], [renderMore, 'more'],
  [renderWallet, 'wallet'], [renderPetshop, 'petshop'], [renderMini, 'mini'], [renderAttend, 'attend'], [renderGoals, 'goals'], [renderHunt, 'hunt']]);
export function openSheet(title, fn, live = true) {
  sheetFn = fn; sheetLive = live;
  $('#sheetTitle').textContent = title;
  $('#sheetWrap').classList.remove('hidden');
  $('#sheetBody').scrollTop = 0;
  refreshSheet();
  if (SHEET_TIP.has(fn)) tip(SHEET_TIP.get(fn));
  else if (fn === renderFurn && furnView !== 'barrier') { const f = furnBy(furnView); if (f && W.mode === 'my') tip(f.build ? 'building' : 'f_' + furnTipGroup(fdef(f).kind)); }
}
const furnTipGroup = k => ['bed', 'tower', 'sofa', 'cushion'].includes(k) ? 'rest' : ['wheel', 'mouse', 'mobile', 'catbox'].includes(k) ? 'toy' : k;
export function refreshSheet() {
  if (!sheetFn) return;
  const b = $('#sheetBody'), st = b.scrollTop;
  b.innerHTML = sheetFn();
  b.scrollTop = st;
}
export function tickSheet() { if (sheetFn && sheetLive && !pressing && document.activeElement?.tagName !== 'INPUT') refreshSheet(); }
export function closeSheet() { sheetFn = null; $('#sheetWrap').classList.add('hidden'); }
$('#sheetClose').addEventListener('click', closeSheet);
$('#sheetWrap').addEventListener('click', e => { if (e.target.id === 'sheetWrap') closeSheet(); });
$('#sheet').addEventListener('pointerdown', () => { pressing = true; });
window.addEventListener('pointerup', () => setTimeout(() => { pressing = false; }, 60));
$('#sheetBody').addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  sfx('tap');
  await ACT[el.dataset.act]?.(el.dataset, el);
  refreshSheet();
});

// ---------- 알림과 오류 ----------
const ERR = {
  not_ready: '아직 시간이 안 됐어요', busy: '사용 중이에요', state: '지금 상태에서는 할 수 없어요', cat_level: '이 가구의 고양이 레벨 범위가 아니에요',
  full: '이미 가득해요', expired: '유통기한이 지난 간식을 먼저 치워 주세요', cart_empty: '진열대에 팔 간식이 없어요', not_hosting: '접대 중이 아니에요',
  inven_full: '소모품 칸이 가득 찼어요', storage_full: '보관함이 가득 찼어요', no_counter: '카운터가 있어야 해요', help_max: '오늘 이 친구는 더 도울 수 없어요',
  done_today: '오늘은 이미 했어요', daily_max: '오늘 받을 수 있는 만큼 다 받았어요', max: '더 이상 늘릴 수 없어요', cat_full: '고양이 자리가 가득 찼어요. 카페를 넓혀 주세요',
  no_snack: '필요한 간식이 없어요', sold: '이미 팔렸어요', owned: '이미 가진 테마예요', empty: '내용을 적어 주세요',
  lack_material: '조합 재료가 모자라요', hotel_full: '호텔 칸이 가득 찼어요', cafe_level: '카페 레벨이 더 높아야 해요', locked: '아직 열리지 않았어요', no_hunt: '사냥 정보가 없어요',
  nick_length: '이름을 써 주세요', nick_space: '띄어쓰기는 쓸 수 없어요', nick_jamo: '완성되지 않은 글자가 있어요', nick_special: '특수문자는 쓸 수 없어요',
  nick_banned: '쓸 수 없는 말이 들어 있어요', nick_taken: '이미 쓰는 이름이에요', not_tutorial: '튜토리얼이 끝났어요',
  wait: '먼저 안내대로 해 주세요', no_friend: '친구를 찾을 수 없어요', kitten_full: '새끼 칸이 가득 찼어요', no_quizbox: '간식 퀴즈 상자가 있어야 해요',
  timeout: '시간이 다 됐어요', hearts: '하트를 다 모아야 해요', no_costume: '코스튬이 없어요', empty_box: '코스튬 상자가 없어요', no_potion: '환생 포션이 없어요',
  last_cat: '마지막 고양이는 보낼 수 없어요', done: '이미 받았어요', no_mission: '미션이 없어요', no_breed: '교배 정보가 없어요',
};
export function notify(msg, r, sound) {
  if (msg) { toast(msg, 2800); sfx(sound || 'buy'); return; }
  if (!r || r.ok) return;
  sfx('miss');
  if (r.err === 'lack') return openLack(r.extra);
  if (r.err === 'place') return toast(R.REASONS[r.extra.reason] || '여기에는 안 돼요');
  if (r.err === 'condition') return toast(`컨디션이 모자라요: ${r.extra.lack.map(k => R.LACK_TEXT[k]).join(', ')}`);
  toast(ERR[r.err] || `할 수 없어요 (${r.err})`);
}
// 부족 안내는 재화마다 따로 (M05)
function openLack(x) {
  const name = R.curName(x.currency), icon = R.curIcon(x.currency);
  const where = {
    bangul: '방울은 즉시 완료, 치료, 탐정에 써요. 이 시험판에서는 인테리어 점수 보상으로 받을 수 있어요.',
    coupon: '쿠폰은 친구 카페에서 건조기·캣그라스를 도우면 받아요. 하루에 받을 수 있는 양이 정해져 있어요.',
    coin: '코인은 미니게임 전용이에요. 시간이 지나면 최대치까지 다시 차요.',
    gold: '골드는 접대와 손님 간식 판매로 벌어요.',
    catfood: '캣푸드는 상점에서 묶음으로 사요.',
  }[x.currency] || '';
  openSheet(`${name}이 부족해요`, () => `<div class="lack"><div class="big">${icon}</div><p>필요 ${fmt(x.need)} · 가진 것 ${fmt(x.have)}</p><p class="sub">${where}</p>
    ${x.currency === 'catfood' ? btn('상점에서 캣푸드 사기', 'openShop', { tab: 'catfood' }) : ''}${x.currency === 'coupon' ? btn('친구 목록', 'openFriends') : ''}${x.currency === 'coin' ? btn('코인 상점', 'openCoinShop') : ''}</div>`, false);
}

// ---------- 상단 ----------
export function updateHud() {
  const P = S.P;
  $('#gold').textContent = fmt(P.cur.gold);
  $('#bangul').textContent = fmt(P.cur.bangul);
  const lv = R.cafeLevel(T, P.cur.cafeExp), next = R.cafeLevelNext(T, P.cur.cafeExp);
  $('#lv').textContent = `Lv ${lv.lv} ${lv.name}`;
  $('#lvbar').style.width = (next ? (P.cur.cafeExp - lv.exp) / (next.exp - lv.exp) * 100 : 100) + '%';
  $('#interior').textContent = R.interiorScore(T, P.furniture);
  // 하루 목표 칩
  const gb = $('#goalsBtn'), dg = P.daily;
  if (gb) {
    gb.classList.toggle('hidden', !dg || W.mode !== 'my' || !!W.edit);
    if (dg) {
      const done = dg.goals.filter(g => g.done).length, ready = dg.goals.some(g => !g.done && goalProg(g) >= goalDef(g).need) || (!dg.bonus && done === dg.goals.length);
      $('#goalsN').textContent = `${done}/${dg.goals.length}${dg.bonus ? ' ✔' : ''}`;
      gb.classList.toggle('ready', ready);
    }
  }
  const fb = document.querySelector('#nav [data-nav="friends"]'); if (fb) fb.classList.toggle('hidden', R.hiddenFeature(T, 'friends'));
  const m = W.mode;
  $('#modechip').classList.toggle('hidden', m === 'my');
  $('#modechip').textContent = `${R.MODES[m]}${W.cafe?.nick ? ' · ' + W.cafe.nick : ''}`;
  $('#navMy').classList.toggle('hidden', m !== 'my');
  $('#navAway').classList.toggle('hidden', m === 'my');
  $('#awayExtra').innerHTML = m === 'theme' ? '<button data-nav="themeBuy"><span>🛒</span>이 테마 사기</button>'
    : m === 'petshop' ? '<button data-nav="petshop"><span>🐈</span>진열 보기</button>'
    : m === 'friend' ? '<button data-nav="friends"><span>👥</span>친구 목록</button>' : '';
  const t = now();
  $('[data-nav="cats"] .badge').classList.toggle('on', P.cats.some(c => c.state === 'sick' || c.state === 'runaway'));
  if (m === 'my') tip('howto'); // 튜토리얼이 끝난 뒤 처음 한 번: 게임 전체 흐름
  if (m === 'my' && W.edit) tip(W.edit.step === 'place' ? 'place' : 'build'); // 처음 짓기 막대·놓기 화면
  if (m === 'my' && P.furniture.some(f => f.build)) tip('building');
  renderModebar();
}

// ---------- 아래 메뉴 ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-nav]');
  if (!b) return;
  sfx('tap');
  const k = b.dataset.nav;
  if (k === 'edit') { closeSheet(); W.edit = W.edit ? null : { step: 'select', uid: null, dir: 0 }; updateHud(); return; }
  if (W.edit) { W.edit = null; }
  if (k === 'home') { await enterMode('my'); closeSheet(); refit(); updateHud(); return; }
  OPEN[k]?.();
});
export const OPEN = {
  shop: (tab) => { shopTab = tab || shopTab; openSheet('상점', renderShop); },
  cats: () => openSheet('고양이', renderCats),
  storage: () => openSheet('보관함', renderStorage),
  friends: () => openSheet('친구', renderFriends),
  more: () => openSheet('더보기', renderMore),
  wallet: () => openSheet('재화', renderWallet),
  petshop: () => openSheet('펫샵 진열', renderPetshop),
  themeBuy: () => openSheet('테마', renderThemeBuy),
  hotel: () => openSheet('호텔', renderHotel),
  mini: () => openSheet('미니게임', renderMini),
  coinShop: () => openSheet('코인 상점', renderCoinShop, false),
  hunt: () => openSheet('사냥', renderHunt),
  attend: () => openSheet('출석', renderAttend),
};

// ---------- 호텔 (U04) ----------
function renderHotel() {
  const P = S.P, H = T.play.hotel, t = now();
  const inHotel = P.cats.filter(c => c.state === 'hotel'), up = H.upgrades[P.hotel.upg];
  let h = `<p class="sub">호텔 ${inHotel.length} / ${P.hotel.slots}칸 · 카페 바닥 ${P.cats.filter(c => c.state !== 'hotel').length} / ${R.stepOf(T, P).max_cat}마리. 호텔 고양이는 카페를 돌아다니지 않고 포만도 줄지 않아요.</p><div class="list">`;
  if (!inHotel.length) h += '<p class="empty">호텔에 있는 고양이가 없어요. 고양이 창에서 호텔로 보낼 수 있어요.</p>';
  for (const c of inHotel) {
    const ready = t >= (c.careAt || 0);
    h += `<div class="rowcard"><img src="${catPortrait(c, 40)}" alt=""><div class="grow"><b>${esc(c.name)}</b> <span class="lv">Lv ${c.lv}</span><div class="tri">${bar(c.health, c.maxHealth, 'hp')}${bar(c.satiety, c.maxSatiety, 'sat')}${bar(c.intimacy, T.cats.max_intimacy, 'int')}</div></div>
      ${btn(ready ? `돌보기 💤+${H.care.health} 🍽️+${H.care.satiety}` : timeLeft(c.careAt - t), 'hotelCare', { uid: c.uid }, 'sub', !ready)}${btn('꺼내기', 'hotelOut', { uid: c.uid }, 'ghost')}</div>`;
  }
  h += '</div>';
  h += up ? `<div class="rowcard"><div class="grow"><b>호텔 넓히기</b><br><small>칸 +${up.add}</small></div>${btn(cost(up.currency, up.value), 'hotelUp', {}, '', !has(up.currency, up.value))}</div>` : '<p class="sub">호텔이 가장 넓어요</p>';
  return h;
}

// ---------- 미니게임 (M01~M05) ----------
let miniList = 'floor', miniIdx = 0, miniFx = '';
function miniCats() {
  const byLv = (a, b) => b.lv - a.lv || a.uid - b.uid; // 각각 정렬
  return miniList === 'hotel' ? S.P.cats.filter(c => c.state === 'hotel').sort(byLv) : S.P.cats.filter(c => c.state === 'free' || c.state === 'rest').sort(byLv);
}
function coinLine() {
  const P = S.P, MG = T.play.minigame;
  return `🪙 코인 <b>${P.cur.coin}</b> / ${MG.coin_max}${P.cur.coin < MG.coin_max ? ` · 1개 회복까지 ${timeLeft(P.coinAt + MG.coin_recover_sec * 1000 - now())}` : ''}`;
}
function renderMini() {
  const MG = T.play.minigame, list = miniCats();
  if (R.hiddenFeature(T, 'hotel')) miniList = 'floor';
  let h = `<div class="tabs"><button class="${miniList === 'floor' ? 'on' : ''}" data-act="miniList" data-tab="floor">카페 고양이</button>${R.hiddenFeature(T, 'hotel') ? '' : `<button class="${miniList === 'hotel' ? 'on' : ''}" data-act="miniList" data-tab="hotel">호텔 고양이</button>`}</div>
    <p class="status">${coinLine()} ${btn('코인 상점', 'openCoinShop', {}, 'ghost')}</p>`;
  if (!list.length) return h + '<p class="empty">놀아 줄 수 있는 고양이가 없어요</p>';
  miniIdx = (miniIdx + list.length) % list.length;
  const c = list[miniIdx];
  h += `<div class="btns">${btn('◀ 이전', 'miniPrev', {}, 'ghost')}<small>${miniIdx + 1} / ${list.length}</small>${btn('다음 ▶', 'miniNext', {}, 'ghost')}</div>
    <div class="catdetail"><img class="big" src="${catPortrait(c, 96)}" alt=""><div class="grow"><div class="name">${esc(c.name)} <span class="lv">Lv ${c.lv}</span></div>
    <div class="stats"><div>포만 ${c.satiety}/${c.maxSatiety}${bar(c.satiety, c.maxSatiety, 'sat')}</div><div>친밀 ${c.intimacy}/${T.cats.max_intimacy}${bar(c.intimacy, T.cats.max_intimacy, 'int')}</div></div></div></div>`;
  if (miniFx) h += `<p class="status">✨ ${esc(miniFx)}</p>`;
  h += `<div class="btns">${btn(`🖐️ 쓰다듬기 🪙${MG.pet.coin}`, 'miniPet', { uid: c.uid })}${btn(`🍽️ 밥 주기 🪙${MG.feed.coin}`, 'miniFeed', { uid: c.uid }, 'sub', c.satiety >= c.maxSatiety)}</div><h4>놀아주기 🪙${MG.play.coin}</h4><div class="list">`;
  for (const toy of MG.play.toys) h += `<div class="rowcard"><div class="grow"><b>${toy.icon} ${esc(toy.name)}</b><br><small>${esc(toy.desc)} · 친밀 +${toy.intimacy} (+놀이 ${MG.play.recover_intimacy})</small></div>${btn('놀기', 'miniPlay', { uid: c.uid, toy: toy.index })}</div>`;
  return h + '</div>';
}
function renderCoinShop() {
  const ch = T.play.minigame.coin_charge;
  return `<p class="status">${coinLine()}</p><div class="rowcard"><div class="grow"><b>🪙 코인 ${ch.amount}개</b><br><small>미니게임 전용 · 카페 골드로 바뀌지 않아요</small></div>${btn(cost(ch.currency, ch.value), 'coinCharge', {}, '', !has(ch.currency, ch.value))}</div>`;
}

// ---------- 사냥 (H01~H03) ----------
let huntPick = null;
function renderHunt() {
  const P = S.P, HU = T.play.hunt, t = now(), lv = R.cafeLevel(T, P.cur.cafeExp).lv;
  if (lv < HU.min_cafe_level) return `<p class="empty">카페 레벨 ${HU.min_cafe_level}부터 사냥을 보낼 수 있어요 (지금 ${lv})</p>`;
  let h = '';
  if (P.hunts.length) {
    h += '<h4>사냥 중</h4><div class="list">';
    for (const x of P.hunts) {
      const c = P.cats.find(k => k.uid === x.cat), A = HU.areas.find(a => a.id === x.area);
      h += `<div class="rowcard"><div class="grow"><b>${esc(c?.name || '?')}</b> · ${esc(A.name)} ${esc(A.stages[x.stage].name)}<br><small>${t >= x.endAt ? '돌아왔어요!' : timeLeft(x.endAt - t) + ' 남음'}</small></div>
        ${t >= x.endAt ? btn('맞이하기', 'huntEnd', { id: x.id }) : btn(`즉시 종료 ${cost('bangul', R.instantCost(T, 'hunt', x.endAt - t))}`, 'huntInstant', { id: x.id }, 'ghost')}</div>`;
    }
    h += '</div>';
  }
  const free = P.cats.filter(c => c.state === 'free' || c.state === 'rest');
  for (const A of HU.areas) {
    const open = A.mission.type === 'cafe_level' && lv >= A.mission.value;
    h += `<h4>${A.npc_icon} ${esc(A.name)}</h4>`;
    if (!open) { h += `<p class="sub">카페 레벨 ${A.mission.value}에 열려요</p>`; continue; }
    h += `<p class="sub">"${esc(A.npc_line)}"</p><div class="list">`;
    A.stages.forEach((st, si) => st.slots.forEach((sl, k) => {
      const busy = P.hunts.find(x => x.area === A.id && x.stage === si && x.slot === k);
      const key = `${A.id}:${si}:${k}`;
      h += `<div class="rowcard slot"><div class="grow"><b>${esc(st.name)} · 자리 ${k + 1}</b> <small>Lv ${sl.max_lv} 이하 · 등급 힘 ${sl.grade_power} · ${timeLeft(st.time_sec * 1000)}</small><br><small>보상: ${st.reward.map(r => `${R.curName(r.key)} ${r.min}~${r.max}`).join(', ')}</small></div>`;
      if (busy) h += '<small>사냥 중</small>';
      else if (huntPick === key) h += `<div class="chips">${free.filter(c => c.lv <= sl.max_lv).map(c => btn(`${esc(c.name)} Lv${c.lv}`, 'huntGo', { a: A.id, s: si, k, uid: c.uid }, 'sub')).join('') || '<small>보낼 수 있는 고양이가 없어요</small>'}</div>`;
      else h += btn('보내기', 'huntPick', { key });
      h += '</div>';
    }));
    h += '</div>';
  }
  h += `<p class="sub">돌아오면 건강 ${Math.round(HU.health_ratio * 100)}%, 포만 ${Math.round(HU.satiety_ratio * 100)}%(최대치 기준)가 줄어요.</p><h4>오늘의 상자</h4>`;
  for (const [k, b] of Object.entries(HU.daily_box)) {
    const n = P.huntDaily[k];
    h += `<div class="rowcard"><div class="grow"><b>${k === 'mouse' ? '🐭 쥐' : '🧵 ' + R.curName(b.key)} ×${b.amount}</b><br><small>오늘 ${n}/${b.limit}번</small></div>${btn(cost(b.currency, b.value), 'huntBuy', { kind: k }, '', n >= b.limit || !has(b.currency, b.value))}</div>`;
  }
  return h + renderCraft();
}
// 실 조합 (H03): 표 행이 있을 때만. 부족하면 요청하지 않음. 결과는 서버 응답으로만 바뀜
let craftTimes = 1;
function renderCraft() {
  const rows = T.craft?.recipes || [];
  if (!rows.length) return '';
  const P = S.P, mat = s => R.THREAD_MATERIAL[s.material];
  let h = `<h4>🧶 실 조합</h4><div class="btns">${[1, 5].map(n => btn(`×${n}`, 'craftTimes', { n }, craftTimes === n ? '' : 'ghost')).join('')}</div><div class="list">`;
  for (const rc of rows) {
    const need = (rc.slots || []).filter(s => s.count).map(s => `${R.curName(mat(s) || '?')} ${craftTimes * s.count} (가진 것 ${R.craftHave(P.cur, s.material)})`).join(' + ') || '재료 없음';
    const ok = R.craftCheck(P.cur, rc, craftTimes) && rc.result_kind === 'currency' && R.CUR[rc.result_value];
    h += `<div class="rowcard"><div class="grow"><b>${esc(rc.name)}</b> → ${R.curIcon(rc.result_value)} ${R.curName(rc.result_value)}<br><small>${need}</small></div>${btn(`만들기 ×${craftTimes}`, 'craft', { i: rc.index }, 'sub', !ok)}</div>`;
  }
  return h + '</div>';
}

// ---------- 출석 (Q05) ----------
function renderAttend() {
  const P = S.P, rows = T.play.attendance, done = P.attend.last === R.dayKey(now());
  const cur = P.attend.count % rows.length;
  let h = '<p class="sub">하루 한 번 받아요. 카운터 도장과는 다른 보상이에요.</p><div class="grid">';
  rows.forEach((r, i) => {
    const got = i < cur || (done && i === (cur + rows.length - 1) % rows.length);
    const today = !done && i === cur;
    h += `<div class="card"><div class="nm">${r.day}일차</div><div class="eff">${R.curIcon(r.item)} ${R.curName(r.item)} ×${r.amount}</div>${got ? '<span class="ok">받음</span>' : today ? btn('받기', 'attend') : ''}</div>`;
  });
  return h + '</div>';
}

// ---------- 상점 (I01: 상품 종류마다 표가 따로) ----------
let shopTab = 'general';
function renderShop() {
  const tabs = [['general', '가구 일반'], ['decor', '장식 묶음'], ['theme', '테마'], ['catfood', '캣푸드'], ['expand', '확장'], ...EXT.shopTabs];
  if (EXT.shopTabs.some(t => t[0] === shopTab)) return `<div class="tabs">${tabs.map(([k, n]) => `<button class="${shopTab === k ? 'on' : ''}" data-act="shopTab" data-tab="${k}">${n}</button>`).join('')}</div>` + EXT.shop(shopTab);
  let h = `<div class="tabs">${tabs.map(([k, n]) => `<button class="${shopTab === k ? 'on' : ''}" data-act="shopTab" data-tab="${k}">${n}</button>`).join('')}</div>`;
  if (shopTab === 'general' || shopTab === 'decor') {
    h += shopTab === 'decor' ? '<p class="sub">장식은 그림과 인테리어 점수만 있어요. 생산이나 접대는 없어요.</p>' : '<p class="sub">의자, 캣타워 층은 본체가 만들어요. 따로 팔지 않아요.</p>';
    h += '<div class="grid">';
    for (const [id, d] of Object.entries(T.furniture.items)) {
      if (d.shop === false || d.group !== shopTab || R.hiddenFurn(T, id)) continue;
      h += `<div class="card"><img src="${pieceIcon(d, id)}" alt=""><div class="nm">${esc(d.name)}</div><div class="eff">🏠 +${d.interior_score}</div><div class="ds">${esc(d.desc)}</div>${btn(cost(d.currency, d.value), 'buy', { id }, '', !has(d.currency, d.value))}</div>`;
    }
    h += '</div>';
  } else if (shopTab === 'theme') {
    h += '<p class="sub">테마를 사면 묶음 가구가 보관함에 들어와요. 사기 전에 미리 볼 수 있어요.</p>';
    for (const t of T.cafe.themes) {
      const owned = S.P.themes.includes(t.id);
      h += `<div class="rowcard"><div class="grow"><b>${esc(t.name)}</b><br><small>${t.items.map(i => T.furniture.items[i.id].name).join(', ')}</small></div>${btn('미리보기', 'themePreview', { id: t.id }, 'sub')}${owned ? '<span class="ok">보유</span>' : ''}</div>`;
    }
  } else if (shopTab === 'catfood') {
    T.default.catfood_packs.forEach((p, i) => {
      h += `<div class="rowcard"><div class="grow"><b>🥫 캣푸드 ${p.amount}개</b><br><small>고양이 밥 (포만 회복). 가진 것 ${S.P.cur.catfood}</small></div>${btn(cost(p.currency, p.value), 'catfood', { i }, '', !has(p.currency, p.value))}</div>`;
    });
  } else if (shopTab === 'expand') {
    const cur = R.stepOf(T, S.P), next = T.cafe.expand[S.P.expand + 1], e = S.P.expanding;
    h += `<div class="rowcard"><div class="grow"><b>지금 ${cur.width}×${cur.height}</b><br><small>고양이 ${cur.max_cat} · 테이블 ${cur.max_table} · 추가 침대 ${T.cafe.expand.slice(0, S.P.expand + 1).reduce((s, x) => s + (x.extra_bed || 0), 0)}</small></div></div>`;
    if (e) h += `<div class="rowcard"><div class="grow"><b>🚧 공사 중</b><br><small>${now() >= e.endAt ? '끝났어요! 공사 표지판을 눌러 완료하세요' : timeLeft(e.endAt - now()) + ' 남음'}</small></div>${now() < e.endAt ? btn(`즉시 완료 ${cost('bangul', R.instantCost(T, 'expand', e.endAt - now()))}`, 'expandInstant') : ''}</div>`;
    else if (next) h += `<div class="rowcard"><div class="grow"><b>→ ${next.width}×${next.height}</b><br><small>고양이 ${next.max_cat} · 테이블 ${next.max_table} · 침대 +${next.extra_bed} · 공사 ${timeLeft(next.time_sec * 1000)}</small></div>${btn(cost(next.currency, next.value), 'expandStart', {}, '', !has(next.currency, next.value))}</div>`;
    else h += '<p class="empty">가장 넓은 카페예요</p>';
    h += '<p class="sub">진열대·오븐·건조기·침대의 층당 개수는 확장 단계가 아니라 기본 설정에 따로 있어요.</p>' + EXT.shop('expand');
  }
  return h;
}

// ---------- 고양이 ----------
let catView = null;
const bar = (v, m, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></div>`;
function catLine(c) {
  const t = now();
  if (c.state === 'runaway') return `가출 · ${timeLeft(c.runawayUntil - t)} 뒤 돌아와요`;
  if (c.state === 'free' && c.schedules.runaway) return `친밀이 낮아 가출하려 해요 (${timeLeft(c.schedules.runaway + T.default.runaway.countdown_time * 1000 - t)})`;
  return R.CAT_STATES[c.state];
}
// ---------- 하루 목표 ----------
const goalDef = g => T.content.daily_goals.pool.find(x => x.type === g.type);
const goalProg = g => Math.max(0, (S.P.counters[g.type] || 0) - g.base);
function renderGoals() {
  const dg = S.P.daily, DG = T.content.daily_goals;
  if (!dg) return '<p class="empty">목표를 준비하고 있어요</p>';
  let h = `<p class="sub">날마다 바뀌어요. 하나에 ${cost(DG.reward.currency, DG.reward.value)}, 셋 다 하면 ${cost(DG.all_bonus.currency, DG.all_bonus.value)}</p><div class="list">`;
  dg.goals.forEach((g, i) => {
    const d = goalDef(g), p = Math.min(d.need, goalProg(g));
    h += `<div class="rowcard goal"><span class="gi">${d.icon}</span><div class="grow"><b>${esc(d.name)}</b> ${p}/${d.need}${bar(p, d.need)}</div>${g.done ? '<span class="ok">받음</span>' : btn('받기', 'goalClaim', { i }, '', p < d.need)}</div>`;
  });
  const all = dg.goals.every(g => g.done);
  h += `</div><div class="rowcard"><div class="grow"><b>🎁 오늘 다 했어요 보너스</b></div>${dg.bonus ? '<span class="ok">받음</span>' : btn(cost(DG.all_bonus.currency, DG.all_bonus.value), 'goalBonus', {}, '', !all)}</div>`;
  return h;
}
OPEN.goals = () => openSheet('오늘의 목표', renderGoals);
$('#goalsBtn')?.addEventListener('click', () => { sfx('tap'); OPEN.goals(); });

let catsTab = 'list';
// 도감: 털색 × 무늬. 만난 칸은 그림, 못 만난 칸은 실루엣
function renderDex() {
  const P = S.P, DX = T.cats.dex, dex = P.dex || [];
  const total = DX.colors.length * T.cats.variations.length;
  const next = DX.milestones.find((m, i) => !(P.dexClaimed || []).includes(i));
  let h = `<p class="sub">만난 고양이 ${dex.length} / ${total} · 처음 만나면 ${cost(DX.new_reward.currency, DX.new_reward.value)}${next ? ` · ${next.count}칸 채우면 ${cost(next.currency, next.value)}` : ' · 모두 채웠어요!'}</p>`;
  h += `<div class="dex" style="grid-template-columns:34px repeat(${T.cats.variations.length},1fr)"><div></div>${T.cats.variations.map(v => `<div class="dh">${esc(v.name)}</div>`).join('')}`;
  for (const [color, cname] of DX.colors) {
    h += `<div class="dh">${esc(cname)}</div>`;
    for (const v of T.cats.variations) {
      const got = dex.includes(color + '|' + v.pattern);
      h += `<div class="dc ${got ? 'on' : ''}" title="${esc(cname)} ${esc(v.name)}"><img src="${catPortrait({ color, pattern: v.pattern, eye: 0 }, 40)}" alt=""></div>`;
    }
  }
  return h + '</div><p class="sub">펫샵·새끼 고양이로 새 친구를 만나요. 분위기 점수가 높으면 귀한 무늬가 더 자주 와요.</p>';
}
function renderCats() {
  const P = S.P, st = R.stepOf(T, P);
  const tabs = `<div class="tabs"><button class="${catsTab === 'list' ? 'on' : ''}" data-act="catsTab" data-tab="list">내 고양이</button><button class="${catsTab === 'dex' ? 'on' : ''}" data-act="catsTab" data-tab="dex"><img class="ti" src="art/icon/ic_dex.png" alt="">도감 ${(P.dex || []).length}/${T.cats.dex.colors.length * T.cats.variations.length}</button></div>`;
  if (catsTab === 'dex') return tabs + renderDex();
  let h = tabs + `<p class="sub">고양이 ${P.cats.length} / ${st.max_cat}마리 · 🥫 캣푸드 ${P.cur.catfood}</p>`;
  // 새 고양이를 어디서 데려오는지 바로 보이게 (펫샵이 더보기 안에만 있어서 찾기 어려웠음)
  const full = P.cats.length >= st.max_cat;
  h += `<div class="rowcard"><div class="grow"><b>🐈 새 고양이 데려오기</b><br><small>${full ? '자리가 다 찼어요. 카페 레벨을 올리면 더 데려올 수 있어요' : '펫샵에서 골드나 🔔 방울로 데려와요. 분위기 점수가 높을수록 귀한 고양이가 자주 나와요'}</small></div>${btn('펫샵 가기', 'goPetshop', {}, full ? 'sub' : '')}</div><div class="list">`;
  for (const c of P.cats) {
    const lack = R.conditionLack(c, T.host);
    h += `<div class="catrow" data-act="openCat" data-uid="${c.uid}"><img src="${catPortrait(c, 48)}" alt=""><div class="grow"><b>${esc(c.name)}</b> <span class="lv">Lv ${c.lv}</span> <span class="stars">${'★'.repeat(c.grade)}</span><br>
      <small>${catLine(c)}${lack.length && c.state === 'free' ? ' · 부족: ' + lack.map(k => R.LACK_TEXT[k]).join(', ') : ''}</small>
      <div class="tri">${bar(c.health, c.maxHealth, 'hp')}${bar(c.satiety, c.maxSatiety, 'sat')}${bar(c.intimacy, T.cats.max_intimacy, 'int')}</div></div></div>`;
  }
  return h + '</div><p class="sub">막대: 건강 · 포만 · 친밀. 고양이는 스스로 쉼터와 장난감을 찾아가요.</p>';
}
// 좋아하는 가구: 접대하는 찻상 가까이 있으면 수입이 늘고 친밀이 줄지 않음
function favRow(c) {
  const fv = T.cats.fav, d = c.fav && T.furniture.items[c.fav];
  if (!fv || !d) return '';
  const have = S.P.furniture.some(f => f.id === c.fav);
  return `<div class="rowcard"><img src="${pieceIcon(d, c.fav)}" alt=""><div class="grow"><b>❤ 좋아하는 것</b> ${esc(d.name)}<br><small>접대하는 찻상에서 ${fv.range}칸 안에 있으면 수입 +${fv.gold_pct}%, 친밀이 줄지 않아요${have ? '' : ' · 아직 카페에 없어요'}</small></div></div>`;
}
export function openCat(uid) { catView = uid; const c = S.P.cats.find(x => x.uid === uid); if (c) openSheet(c.name, renderCat); }
function renderCat() {
  const c = S.P.cats.find(x => x.uid === catView);
  if (!c) return '<p class="empty">고양이를 찾을 수 없어요</p>';
  const C = T.cats, breed = C.breeds[c.breed], vari = C.variations[c.variation], it = C.intimacy_types[c.intimacyType];
  const nextLv = C.levels.find(l => l.lv === c.lv + 1), curLv = R.catLevelRow(T, c.lv);
  const need = item(c.needSnack), haveNeed = S.P.items[c.needSnack] || 0;
  const t = now();
  let h = `<div class="catdetail"><img class="big" src="${catPortrait(c, 96)}" alt=""><div class="grow">
    <div class="name">${esc(c.name)} <span class="lv">Lv ${c.lv}</span> <span class="stars">${'★'.repeat(c.grade)}</span> ${c.gender === 'f' ? '♀' : '♂'}</div>
    <div class="sub">${esc(breed.name_ko)} · ${esc(vari.name)} · ${esc(C.activeness[c.activeness]?.name || '')}</div>
    <small>경험치 ${c.exp}${nextLv ? ` / ${nextLv.exp}` : ' (최고)'}</small>${bar(c.exp - (curLv?.exp || 0), nextLv ? nextLv.exp - (curLv?.exp || 0) : 1)}
  </div></div>
  <p class="status">${catLine(c)}</p>
  <div class="stats">
    <div>건강 ${c.health}/${c.maxHealth}${bar(c.health, c.maxHealth, 'hp')}</div>
    <div>포만 ${c.satiety}/${c.maxSatiety}${bar(c.satiety, c.maxSatiety, 'sat')}</div>
    <div>친밀 ${c.intimacy}/${C.max_intimacy}${bar(c.intimacy, C.max_intimacy, 'int')}</div>
  </div>
  <p class="sub">접대 문턱: 건강 ${T.host.health_cost} · 포만 ${T.host.satiety_cost} · 친밀 ${T.host.intimacy_cost} (셋을 따로 봐요)</p>
  <div class="rowcard"><div class="grow"><b>필요한 간식</b> ${need.icon} ${esc(need.name)} <small>(가진 것 ${haveNeed})</small><br><small>친밀 타입: ${esc(it.name)} · 좋아함 ${esc(it.good)} · 싫어함 ${esc(it.bad)}</small></div></div>
  ${favRow(c)}
  <div class="btns">`;
  if (c.state === 'sick') h += btn(`치료 ${cost('bangul', T.default.sick_heal_bangul)}`, 'heal', { uid: c.uid });
  else if (c.state === 'runaway') h += btn(`탐정에게 부탁 ${cost('bangul', T.default.runaway.detective_bangul_value)}`, 'detective', { uid: c.uid });
  else if (R.onFloor(c)) {
    const tutFeed = tutWait() === 'tut/feed';
    h += btn(`🥫 캣푸드 (${S.P.cur.catfood})`, 'feed', { uid: c.uid }, tutFeed ? 'tut-hi' : '', !tutFeed && (c.satiety >= c.maxSatiety || S.P.cur.catfood < 1));
    h += btn(`${need.icon} 필요한 간식 주기`, 'feedNeed', { uid: c.uid }, 'sub', haveNeed < 1);
    if (c.state === 'rest') h += btn('휴식 그만', 'restCancel', { uid: c.uid }, 'ghost');
  }
  if ((c.state === 'free' || c.state === 'rest') && !R.hiddenFeature(T, 'hotel')) h += btn('🏨 호텔로', 'hotelIn', { uid: c.uid }, 'ghost');
  else if (c.state === 'hotel') h += btn('호텔에서 꺼내기', 'hotelOut', { uid: c.uid });
  h += `</div>
  <p class="sub">스킬 ${'★'.repeat(c.skillGrade)} <b>${esc(C.skills[c.skillInfo]?.name || '')}</b> — ${esc(C.skills[c.skillInfo]?.desc || '')} (효과량은 정해지지 않았어요)</p>
  <p class="sub">교배 남은 횟수 ${c.breedLeft} · 다음 등급 ${'★'.repeat(c.nextGrade)}</p>
  ${EXT.cat(c)}
  <div class="rename"><input id="nameIn" placeholder="새 이름" value=""><button class="ghost" data-act="rename" data-uid="${c.uid}">이름 바꾸기</button></div>
  <div class="rename"><input id="introIn" placeholder="소개 문구" value="${esc(c.intro)}"><button class="ghost" data-act="intro" data-uid="${c.uid}">소개 바꾸기</button></div>`;
  void t;
  return h;
}

// ---------- 가구 창 ----------
let furnView = null;
export function openFurn(f) {
  if (f.barrier) { furnView = 'barrier'; openSheet('확장 공사', renderFurn); return; }
  furnView = f.uid;
  openSheet(fdef(f).name, renderFurn);
}
function upgradeBlock(f) {
  const d = fdef(f), u = d.upgrade, t = now();
  if (f.upg) return t >= f.upg.endAt ? `<div class="rowcard"><div class="grow"><b>✨ 강화 완료</b></div>${btn('다음 가구로', 'upDone', { uid: f.uid })}</div>`
    : `<div class="rowcard"><div class="grow"><b>🔨 강화 중</b><br><small>${timeLeft(f.upg.endAt - t)} 남음</small></div>${btn(`즉시 완료 ${cost('bangul', R.instantCost(T, 'upgrade', f.upg.endAt - t))}`, 'upInstant', { uid: f.uid })}</div>`;
  if (!u) return '';
  const nx = T.furniture.items[u.next];
  return `<div class="rowcard"><div class="grow"><b>강화 → ${esc(nx.name)}</b><br><small>${timeLeft(u.time_sec * 1000)} · 쓰는 동안에는 강화할 수 없어요</small></div>${btn(cost(u.currency, u.value), 'upStart', { uid: f.uid }, 'sub', !has(u.currency, u.value))}</div>`;
}
function renderFurn() {
  const t = now(), P = S.P;
  if (furnView === 'barrier') {
    const e = P.expanding;
    if (!e) return '<p class="empty">공사가 끝났어요</p>';
    return `<p class="status">${t >= e.endAt ? '공사가 끝났어요!' : timeLeft(e.endAt - t) + ' 남음'}</p><div class="btns">${t >= e.endAt ? btn('완료', 'expandDone') : btn(`즉시 완료 ${cost('bangul', R.instantCost(T, 'expand', e.endAt - t))}`, 'expandInstant')}</div>`;
  }
  const f = furnBy(furnView);
  if (!f) return '<p class="empty">가구가 없어요</p>';
  const d = fdef(f);
  let h = `<p class="sub">${esc(d.desc)} · 🏠 인테리어 ${d.interior_score}</p>`;
  if (f.upg) return h + upgradeBlock(f);
  if (f.build) {
    const left = f.build.endAt - t;
    return h + `<div class="rowcard"><div class="grow"><b>🔨 짓는 중</b><br><small>${left > 0 ? timeLeft(left) + ' 남음 · 다 지어지면 인테리어 점수가 올라요' : '곧 완성돼요'}</small></div>${left > 0 ? btn(`즉시 완성 ${cost('bangul', R.instantCost(T, 'build', left))}`, 'buildInstant', { uid: f.uid }) : ''}</div>`;
  }
  switch (d.kind) {
    case 'table': {
      if (f.host) {
        const c = P.cats.find(x => x.uid === f.host.cat);
        h += `<p class="status">${d.order_icon} ${esc(c?.name || '?')} 접대 중 · 손님 판매 ${f.host.sales}번<br>${t < f.host.endAt ? timeLeft(f.host.endAt - t) + ' 남음' : '끝났어요! 💰 말풍선을 눌러 받으세요 (늦게 받으면 초과 시간 골드가 붙어요)'}</p>`;
        if (t < f.host.endAt) h += `<div class="btns">${btn(`즉시 완료 ${cost('bangul', R.instantCost(T, 'host', f.host.endAt - t))}`, 'hostInstant', { uid: f.uid })}</div>`;
        else h += `<div class="btns">${btn('접대 끝내기', 'hostEnd', { uid: f.uid })}</div>`;
      } else if (f.dirty) {
        h += `<p class="status">🧽 테이블 청소가 필요해요. ${P.furniture.some(x => fdef(x).kind === 'counter') ? '직원이 곧 치워요.' : '카운터가 없어서 청소할 직원이 없어요!'}</p>`;
      } else {
        h += `<p class="status">고정 골드 ${d.gold_fixed} · 초과 시간 골드 ${d.gold_overtime}/${T.host.overtime_unit_sec}초 (최대 ${T.host.overtime_max_count}번) · 접대 ${timeLeft(T.host.host_time_sec * 1000)}</p><h4>접대할 고양이</h4><div class="list">`;
        const list = P.cats.filter(R.canHost);
        if (!list.length) h += '<p class="empty">접대할 수 있는 고양이가 없어요</p>';
        for (const c of list) {
          const lack = R.conditionLack(c, T.host), lvOk = c.lv >= d.cat_lv_min && c.lv <= d.cat_lv_max;
          h += `<div class="rowcard"><img src="${catPortrait(c, 40)}" alt=""><div class="grow"><b>${esc(c.name)}</b> <span class="lv">Lv ${c.lv}</span> <small>${R.CAT_STATES[c.state]}</small><br><small>${!lvOk ? `레벨 ${d.cat_lv_min}~${d.cat_lv_max}만` : lack.length ? '부족: ' + lack.map(k => R.LACK_TEXT[k]).join(', ') : '준비됐어요'}</small></div>${btn('접대', 'hostStart', { uid: f.uid, cat: c.uid }, '', !!lack.length || !lvOk)}</div>`;
        }
        h += '</div>';
      }
      break;
    }
    case 'cart': {
      const k = f.cart;
      h += `<p class="status">${d.snack_icon} 상태: <b>${R.cartStateName(d, k, t)}</b>${k.phase === 'filled' ? ` · 재고 ${k.stock}/${d.unit}` : ''}${k.phase === 'filled' && k.stock > 0 && !R.cartExpired(d, k, t) ? ` · 유통기한 ${timeLeft(k.filledAt + d.shelf_life_sec * 1000 - t)}` : ''}${k.phase === 'refilling' && t < k.refillEnd ? ` · ${timeLeft(k.refillEnd - t)} 남음` : ''}</p>
        <p class="sub">손님이 접대 중에 하나씩 사 가요: 개당 💰${d.sell_gold} ⭐${d.sell_exp}. 진열대를 눌러 채우는 것과 손님이 사 가는 것은 따로예요.</p><div class="btns">`;
      if (R.cartExpired(d, k, t)) h += btn('만료분 치우기', 'cartDiscard', { uid: f.uid }, 'ghost');
      else if (R.cartRefillEnded(k, t)) h += btn('보충 완료', 'cartDone', { uid: f.uid });
      else if (k.phase === 'refilling') h += btn(`즉시 보충 ${cost('bangul', R.instantCost(T, 'cart_refill', k.refillEnd - t))}`, 'cartInstant', { uid: f.uid });
      else h += btn(`보충 시작 ${cost(d.refill_currency, d.refill_cost)} · ${timeLeft(d.refill_sec * 1000)}`, 'cartRefill', { uid: f.uid }, '', (k.phase === 'filled' && k.stock >= d.unit) || !has(d.refill_currency, d.refill_cost));
      h += '</div>' + upgradeBlock(f);
      break;
    }
    case 'oven': case 'dryer': {
      h += '<div class="list">';
      f.slots.forEach((s, i) => {
        if (!s) {
          h += `<div class="rowcard slot"><div class="grow"><b>칸 ${i + 1}</b> 비어 있음</div><div class="chips">${d.recipes.map((r, ri) => btn(`${item(r.item).icon}${item(r.item).name}×${r.amount} · ${cost(r.currency, r.cost)} · ${timeLeft(r.time_sec * 1000)}`, 'cookStart', { uid: f.uid, slot: i, r: ri }, 'sub', !has(r.currency, r.cost))).join('')}</div></div>`;
        } else {
          const r = d.recipes[s.recipe], done = t >= s.endAt;
          h += `<div class="rowcard"><div class="grow"><b>칸 ${i + 1}</b> ${item(r.item).icon} ${item(r.item).name}<br><small>${done ? '완료!' : timeLeft(s.endAt - t) + ' 남음'}${s.helpedBy ? ` · ${esc(s.helpedBy)} 도움 ×${T.social.dryer_help_rate}` : s.helpReq ? ' · 도움 요청 중' : ''}</small></div>
            ${done ? btn('받기', 'cookDone', { uid: f.uid, slot: i }) : btn(`즉시 ${cost('bangul', R.instantCost(T, d.kind === 'dryer' ? 'dry' : 'oven', s.endAt - t))}`, 'cookInstant', { uid: f.uid, slot: i }, 'ghost')}
            ${d.kind === 'dryer' && !done && !s.helpReq ? btn('🤝 도움 요청', 'helpReq', { uid: f.uid, slot: i }, 'sub') : ''}</div>`;
        }
      });
      h += '</div>';
      if (f.slots.some(s => s && t >= s.endAt)) h += `<div class="btns">${btn('전체 완료', 'cookAll', { uid: f.uid })}</div>`;
      h += d.kind === 'oven' ? '<p class="sub">오븐에는 친구 도움이 없어요.</p>' : `<p class="sub">친구가 도우면 나오는 양이 ×${T.social.dryer_help_rate}가 돼요.</p>`;
      h += upgradeBlock(f);
      break;
    }
    case 'grass': {
      const g = f.grass;
      if (!g) h += `<div class="btns">${btn(`씨앗 심기 ${cost(d.seed_currency, d.seed_cost)} · ${timeLeft(d.grow_sec * 1000)}`, 'grassStart', { uid: f.uid }, '', !has(d.seed_currency, d.seed_cost))}</div>`;
      else if (t >= g.endAt) h += `<div class="btns">${btn('수확', 'grassHarvest', { uid: f.uid })}</div>`;
      else h += `<p class="status">자라는 중 · ${timeLeft(g.endAt - t)} 남음${g.helpedBy ? ` · ${esc(g.helpedBy)} 물 줌 ×${T.social.catgrass_help_rate}` : ''}</p><div class="btns">${btn(`즉시 완료 ${cost('bangul', R.instantCost(T, 'catgrass', g.endAt - t))}`, 'grassInstant', { uid: f.uid })}</div>`;
      h += `<p class="sub">수확물: ${item(d.item).icon} ${item(d.item).name} ×${d.amount} (친구가 물을 주면 ×${T.social.catgrass_help_rate})</p>`;
      break;
    }
    case 'bed': case 'tower': case 'sofa': {
      const occs = d.kind === 'tower' ? f.floors : [d.kind === 'bed' ? f.bed : f.seat];
      h += `<p class="sub">고양이가 스스로 와서 쉬어요 (Lv ${d.cat_lv_min}~${d.cat_lv_max}). 건강 +${d.recover_health}</p><div class="list">`;
      occs.forEach((o, i) => {
        const c = o && P.cats.find(x => x.uid === o.cat);
        h += `<div class="rowcard"><div class="grow"><b>${d.kind === 'tower' ? `${i + 1}층` : '자리'}</b> ${c ? `${esc(c.name)} · ${t < o.endAt ? timeLeft(o.endAt - t) + ' 남음' : '곧 일어나요'}` : '비어 있음'}</div></div>`;
      });
      h += '</div>';
      if (d.kind === 'bed' && f.dirty) h += `<div class="rowcard"><div class="grow"><b>🧹 침대 청소 중</b><br><small>${timeLeft(f.cleanEnd - t)} 남음 · 청소 전에는 다음 고양이가 못 올라가요</small></div>${t < f.cleanEnd ? btn(`즉시 ${cost('bangul', R.instantCost(T, 'bed_clean', f.cleanEnd - t))}`, 'bedInstant', { uid: f.uid }) : ''}</div>`;
      break;
    }
    case 'counter': {
      const SO = T.social, sp = T.cafe.staff;
      h += `<p class="status">🔖 도장 ${P.cur.stamp} / ${SO.stamp_max} · 오늘 ${P.social.stamps} / ${SO.stamp_daily_charge}번 · 도장은 친구 카페 카운터에서 찍어요</p>`;
      h += `<div class="rowcard"><div class="grow"><b>직원</b><br><small>테이블 청소, 주머니 ${t >= P.staff.pocketAt ? '준비됨 👛' : timeLeft(P.staff.pocketAt - t) + ' 뒤'}</small></div></div>`;
      if (R.hiddenFeature(T, 'part')) break;
      h += '<h4>아르바이트</h4>';
      if (P.part) { const hire = sp.part_hire.find(x => x.index === P.part.index); h += `<div class="rowcard"><div class="grow"><b>${esc(hire.name)}</b> 근무 중<br><small>${timeLeft(P.part.until - t)} 남음 · 테이블 청소는 하지 않아요</small></div></div>`; }
      else for (const hire of sp.part_hire) h += `<div class="rowcard"><div class="grow"><b>${esc(hire.name)}</b> <small>Lv ${hire.level} · ${hire.floor}층</small><br><small>근무 ${timeLeft(hire.work_sec * 1000)} · 주머니 ${R.curIcon(sp.part_pocket.currency)}${sp.part_pocket.value}/${timeLeft(sp.part_pocket.interval_sec * 1000)}</small></div>${btn(cost(hire.currency, hire.value), 'hire', { i: hire.index }, '', !has(hire.currency, hire.value))}</div>`;
      break;
    }
    default: h += EXT.furn(f, d); break;
  }
  return h;
}

// ---------- 보관함, 인벤토리 (E02, I02) ----------
let storTab = 'furn';
function renderStorage() {
  const P = S.P, inv = T.default.inventory;
  let h = `<div class="tabs"><button class="${storTab === 'furn' ? 'on' : ''}" data-act="storTab" data-tab="furn">가구 ${P.storage.length}/${inv.furniture_slot_max}</button><button class="${storTab === 'cons' ? 'on' : ''}" data-act="storTab" data-tab="cons">소모품</button>${EXT.storTabs.map(([k, n]) => `<button class="${storTab === k ? 'on' : ''}" data-act="storTab" data-tab="${k}">${n}</button>`).join('')}</div>`;
  if (EXT.storTabs.some(t => t[0] === storTab)) h += EXT.stor(storTab);
  else if (storTab === 'furn') {
    if (!P.storage.length) h += '<p class="empty">보관함이 비었어요. 꾸미기에서 가구를 보관할 수 있어요.</p>';
    h += '<div class="list">';
    for (const s of P.storage) {
      const d = T.furniture.items[s.id];
      h += `<div class="rowcard"><img src="${pieceIcon(d, s.id)}" alt=""><div class="grow"><b>${esc(d.name)}</b><br><small>판매 ${cost(d.sell_currency, d.sell_value)}</small></div>${btn('꺼내기', 'unstore', { uid: s.uid })}${btn('판매', 'sellStored', { uid: s.uid }, 'ghost')}</div>`;
    }
    h += '</div>';
  } else {
    const keys = Object.keys(P.items).filter(k => P.items[k] > 0);
    h += `<p class="sub">칸 ${keys.length}/${inv.consumable_slot_max} · 한 칸에 ${inv.consumable_stack_max}개까지</p><div class="list">`;
    if (!keys.length) h += '<p class="empty">소모품이 없어요. 오븐·건조기·캣그라스에서 만들어요.</p>';
    for (const k of keys) h += `<div class="rowcard"><div class="grow"><b>${item(k).icon} ${esc(item(k).name)}</b></div><b>${P.items[k]}</b></div>`;
    h += '</div>';
  }
  return h;
}

// ---------- 친구 (O01~O04) ----------
let friends = [];
function renderFriends() {
  const SO = T.social, P = S.P, hc = SO.heart_charge;
  let h = `<p class="sub">서버가 없는 시험판이라 이웃 카페 두 곳이 들어 있어요. 하루 한 친구당 도움 ${SO.help_per_friend_daily}번 · 쿠폰 오늘 ${P.social.coupons}/${SO.daily_coupon_max}</p><div class="list">`;
  for (const f of friends) h += `<div class="rowcard"><div class="grow"><b>${esc(f.nick)}</b><br><small>${esc(f.intro)} · 오늘 도움 ${P.social.helped[f.fid] || 0}/${SO.help_per_friend_daily}</small></div>${btn('미리보기', 'friendPeek', { fid: f.fid }, 'ghost')}${btn('방문', 'visit', { fid: f.fid })}</div>`;
  h += `</div><div class="rowcard"><div class="grow"><b>❤️ 하트 ${P.cur.heart}</b><br><small>친구 활동 횟수 · 충전 ${hc.amount}개</small></div>${btn(cost(hc.currency, hc.value), 'heart', {}, 'sub', !has(hc.currency, hc.value))}</div>`;
  if (peek) h += `<div class="status">👀 ${esc(peek.nick)} 미리보기: 가구 ${peek.furniture.length}개 · 고양이 ${peek.cats.map(c => esc(c.name)).join(', ')}</div>`;
  return h;
}
let peek = null;

// ---------- 더보기 ----------
function renderMore() {
  return `<div class="list"><div class="rowcard"><div class="grow"><b>🎯 게임 방법</b><br><small>무엇을 하면 되는지 한눈에 봐요</small></div>${btn('보기', 'howto')}</div>${EXT.more()}
    <div class="rowcard"><div class="grow"><b>💰 재화</b><br><small>골드·방울·쿠폰 등 15가지를 따로 보여 줘요</small></div>${btn('보기', 'wallet', {}, 'sub')}</div>
    <div class="rowcard"><div class="grow"><b>📅 출석</b><br><small>${S.P.attend.last === R.dayKey(now()) ? '오늘 받았어요' : '오늘 보상을 받을 수 있어요'}</small></div>${btn('보기', 'goAttend', {}, 'sub')}</div>
    <div class="rowcard"><div class="grow"><b>🎮 미니게임</b><br><small>코인으로 쓰다듬기·놀아주기·밥 주기</small></div>${btn('하기', 'goMini')}</div>
    ${R.hiddenFeature(T, 'hotel') ? '' : `<div class="rowcard"><div class="grow"><b>🏨 호텔</b><br><small>카페 밖에 고양이를 맡겨요</small></div>${btn('보기', 'goHotel', {}, 'sub')}</div>`}
    <div class="rowcard"><div class="grow"><b>🏹 사냥</b><br><small>카페 레벨 ${T.play.hunt.min_cafe_level}부터 · 실과 울을 모아 와요</small></div>${btn('보기', 'goHunt', {}, 'sub')}</div>
    <div class="rowcard"><div class="grow"><b>🐈 펫샵</b><br><small>고양이 상점. 카페 일은 돌아가지 않아요</small></div>${btn('가기', 'goPetshop')}</div>
    ${R.hiddenFeature(T, 'other_cafe') ? '' : `<div class="rowcard"><div class="grow"><b>🚪 다른 카페</b><br><small>친구가 아닌 카페 구경. 조작은 없어요</small></div>${btn('가기', 'goOther')}</div>`}
    <div class="rowcard"><div class="grow"><b>💡 도움말 다시 보기</b><br><small>버튼을 처음 눌렀을 때 나오던 설명을 다시 보여 줘요</small></div>${btn('다시 보기', 'tipsReset', {}, 'sub')}</div>
    <div class="rowcard"><div class="grow"><b>📜 1차 버전</b><br><small>예전 '골목 고양이 찻집'</small></div><a class="linkbtn" href="v1/">열기</a></div>
    <div class="rowcard"><div class="grow"><b>처음부터 다시</b><br><small>이 브라우저의 2차 저장을 지워요</small></div>${btn(resetArm ? '정말요? 한 번 더' : '다시 하기', 'reset', {}, 'ghost')}</div>
  </div>`;
}
let resetArm = false;
function renderWallet() {
  let h = '<div class="wallet">';
  for (const c of R.CURRENCIES) h += `<div class="wrow"><span>${c.icon} ${c.name}</span><small>${c.id}</small><b>${fmt(S.P.cur[c.key] || 0)}</b></div>`;
  const sc = R.interiorScore(T, S.P.furniture);
  return h + `<div class="wrow"><span>🏠 인테리어 점수</span><small>C14</small><b>${sc}</b></div></div>
    <h4>분위기 효과 (계속)</h4>
    <div class="rowcard"><div class="grow">💰 찻상 수입 +${R.moodGoldPct(T, sc)}% <small>(${T.cafe.mood.gold.per}점마다 1%, 최대 ${T.cafe.mood.gold.max}%)</small><br>🐾 펫샵 귀한 고양이(★2 이상) ×${R.moodRareMul(T, sc).toFixed(2)} <small>(최대 ×${1 + T.cafe.mood.rare.max})</small></div></div>
    <h4>인테리어 점수 보상</h4>${T.cafe.interior_reward.map((r, i) => `<div class="rowcard"><div class="grow">🏠 ${r.score} 이상 → ${cost(r.currency, r.value)}</div>${S.P.interiorClaimed.includes(i) ? '<span class="ok">받음</span>' : ''}</div>`).join('')}
    <p class="sub">티켓·골드방울은 쓰는 곳이 아직 정해지지 않아 잔액만 보여요. 실은 사냥 창의 실 조합에 써요.</p>`;
}
function renderPetshop() {
  const ps = S.P.petshop, C = T.cats;
  if (!ps) return '<p class="empty">불러오는 중…</p>';
  const t = now();
  let h = `<p class="sub">진열 ${t < ps.until ? timeLeft(ps.until - t) + ' 남음' : '바뀔 시간이에요'} · 고양이 ${S.P.cats.length}/${R.stepOf(T, S.P).max_cat}</p><div class="list">`;
  ps.list.forEach((c, i) => {
    if (!c) { h += '<div class="rowcard"><div class="grow"><small>판매 완료</small></div></div>'; return; }
    const pr = C.petshop.price_by_grade[c.grade];
    h += `<div class="rowcard"><img src="${catPortrait(c, 40)}" alt=""><div class="grow"><b>${esc(C.breeds[c.breed].name_ko)}</b> <span class="stars">${'★'.repeat(c.grade)}</span> ${c.gender === 'f' ? '♀' : '♂'}<br><small>${esc(C.variations[c.variation].name)}</small></div>${btn(cost(pr.currency, pr.value), 'petBuy', { i }, '', !has(pr.currency, pr.value))}</div>`;
  });
  const rf = C.petshop.refresh;
  return h + `</div><div class="btns">${btn(`새로고침 ${cost(rf.currency, rf.value)}`, 'petRefresh', {}, 'sub')}</div>`;
}
function renderThemeBuy() {
  const t = T.cafe.themes.find(x => x.id === W.themeId);
  if (!t) return '<p class="empty">테마가 없어요</p>';
  const owned = S.P.themes.includes(t.id);
  return `<p class="status">${esc(t.name)} · 가구 ${t.items.length}개 → 보관함으로</p><div class="btns">${owned ? '<span class="ok">이미 가진 테마예요</span>' : btn(`가격 확인 후 사기 ${cost(t.currency, t.value)}`, 'themeBuy', { id: t.id }, '', !has(t.currency, t.value))}</div>`;
}

// ---------- 행동 ----------
export const ACT = {
  shopTab: d => { shopTab = d.tab; },
  openShop: d => OPEN.shop(d.tab),
  openFriends: () => OPEN.friends(),
  buy: d => { closeSheet(); W.edit = { step: 'place', id: d.id, from: 'shop', dir: 0 }; updateHud(); },
  catfood: d => act('shop/catfood', { index: +d.i }, null, r => notify(`🥫 캣푸드 +${r.data.amount}`)),
  expandStart: () => act('expand/start', {}, '🚧 확장 공사를 시작했어요'),
  expandInstant: () => act('expand/instant', {}, '공사를 바로 끝냈어요. 표지판을 눌러 완료하세요'),
  expandDone: () => act('expand/done', {}, '카페가 넓어졌어요!', () => { closeSheet(); refit(); }),
  themePreview: async d => { closeSheet(); await enterMode('theme', { id: d.id }); refit(); updateHud(); toast('테마 미리보기: 보기만 할 수 있어요'); },
  themeBuy: async d => {
    const p = await api('theme/price', { id: d.id }); // 사기 전에 가격 확인
    if (!p.ok || p.data.owned) return notify(null, p.ok ? { ok: false, err: 'owned' } : p);
    await act('theme/buy', { id: d.id }, null, r => notify(`테마 가구 ${r.data.count}개가 보관함에 들어왔어요`));
  },
  openCat: d => openCat(+d.uid),
  feed: d => act('cat/feed', { cat: +d.uid }, '냠냠! 포만이 올랐어요', null),
  feedNeed: d => act('cat/feed_need', { cat: +d.uid }, '좋아하는 간식을 먹었어요 💕'),
  heal: d => act('cat/heal', { cat: +d.uid }, '다 나았어요!'),
  detective: d => act('runaway/detective', { cat: +d.uid }, '탐정이 데려왔어요!'),
  restCancel: d => act('rest/cancel', { cat: +d.uid }),
  rename: async d => { const v = $('#nameIn').value; const r = await act('cat/rename', { cat: +d.uid, name: v }, '이름을 바꿨어요'); if (r.ok) $('#sheetTitle').textContent = v.trim(); },
  intro: d => act('cat/intro', { cat: +d.uid, intro: $('#introIn').value }, '소개를 바꿨어요'),
  hostStart: d => act('host/start', { table: +d.uid, cat: +d.cat }, null, () => { closeSheet(); notify('손님이 오고 있어요 ☕'); }),
  hostInstant: d => act('host/instant', { table: +d.uid }, '접대 시간을 끝냈어요. 💰 말풍선을 누르세요'),
  hostEnd: d => { closeSheet(); const f = furnBy(+d.uid); if (f) return endHost(f); },
  cartRefill: d => act('cart/refill', { uid: +d.uid }, '보충을 시작했어요'),
  cartDone: d => act('cart/refill_done', { uid: +d.uid }, '진열대를 채웠어요'),
  cartDiscard: d => act('cart/discard', { uid: +d.uid }, '만료된 간식을 치웠어요'),
  cartInstant: d => act('cart/instant', { uid: +d.uid }, '바로 채울 수 있어요'),
  cookStart: d => act('cook/start', { uid: +d.uid, slot: +d.slot, recipe: +d.r }, null),
  cookDone: d => act('cook/done', { uid: +d.uid, slot: +d.slot }, null, r => notify(`${item(r.data.items[0].item).icon} ${item(r.data.items[0].item).name} +${r.data.items[0].amount}`)),
  cookAll: d => act('cook/done_all', { uid: +d.uid }, null, r => notify('전체 완료: ' + r.data.items.map(i => `${item(i.item).icon}+${i.amount}`).join(' '))),
  cookInstant: d => act('cook/instant', { uid: +d.uid, slot: +d.slot }, '바로 끝냈어요'),
  helpReq: d => act('dryer/help_req', { uid: +d.uid, slot: +d.slot }, '친구에게 도움을 요청했어요'),
  grassStart: d => act('grass/start', { uid: +d.uid }, '씨앗을 심었어요 🌱'),
  grassHarvest: d => act('grass/harvest', { uid: +d.uid }, null, r => notify(`🌿 수확 +${r.data.items[0].amount}`)),
  grassInstant: d => act('grass/instant', { uid: +d.uid }, '다 자랐어요'),
  bedInstant: d => act('bed/clean_instant', { uid: +d.uid }, '침대를 바로 치웠어요'),
  upStart: d => act('furn/upgrade_start', { uid: +d.uid }, '🔨 강화를 시작했어요'),
  upInstant: d => act('furn/upgrade_instant', { uid: +d.uid }, '강화를 바로 끝냈어요'),
  upDone: d => act('furn/upgrade_done', { uid: +d.uid }, '✨ 강화 완료!', () => closeSheet()),
  hire: d => act('part/hire', { index: +d.i }, '아르바이트가 왔어요!'),
  catsTab: d => { catsTab = d.tab; if (d.tab === 'dex') tip('dex'); },
  howto: () => { closeSheet(); showTip('howto'); },
  tipsReset: () => { resetTips(); toast('💡 버튼을 누르면 설명이 다시 나와요'); },
  goalClaim: d => act('goal/claim', { i: +d.i }, null, r => { sfx('coin'); notify(`목표 달성! ${cost(r.data.reward.currency, r.data.reward.value)}`); }),
  goalBonus: () => act('goal/bonus', {}, null, r => { sfx('coin'); notify(`🎁 오늘 목표 끝! ${cost(r.data.reward.currency, r.data.reward.value)}`); }),
  buildInstant: d => act('build/instant', { uid: +d.uid }), // 완성·보상 알림은 onChange에서
  storTab: d => { storTab = d.tab; },
  unstore: d => { const s = S.P.storage.find(x => x.uid === +d.uid); closeSheet(); W.edit = { step: 'place', id: s.id, from: 'storage', uid: s.uid, dir: 0 }; updateHud(); },
  sellStored: d => act('furn/sell', { uid: +d.uid, from: 'storage' }, null, r => notify(`판매 ${cost(r.data.currency, r.data.value)}`)),
  visit: async d => { closeSheet(); peek = null; const r = await enterMode('friend', { fid: d.fid }); if (!r.ok) return notify(null, r); refit(); updateHud(); toast('친구 카페: 건조기·캣그라스·카운터 말풍선을 눌러 도와요'); },
  friendPeek: async d => { const r = await api('friend/visit', { fid: d.fid }); peek = r.data.cafe; },
  heart: () => act('heart/charge', {}, null, r => notify(`❤️ +${r.data.amount}`)),
  wallet: () => OPEN.wallet(),
  goPetshop: async () => { closeSheet(); await enterMode('petshop'); refit(); updateHud(); OPEN.petshop(); },
  goOther: async () => { closeSheet(); await enterMode('other'); refit(); updateHud(); toast('다른 카페: 구경만 할 수 있어요'); },
  petBuy: d => act('petshop/buy', { slot: +d.i }, null, r => notify(`🎉 ${josa(r.data.cat.name, '이/가')} 카페 식구가 됐어요!`, null, 'meow')),
  petRefresh: () => act('petshop/refresh', {}, '진열을 새로 바꿨어요'),
  goAttend: () => OPEN.attend(),
  goMini: () => { miniFx = ''; OPEN.mini(); },
  goHotel: () => OPEN.hotel(),
  goHunt: () => { huntPick = null; OPEN.hunt(); },
  openCoinShop: () => OPEN.coinShop(),
  hotelIn: d => act('hotel/in', { cat: +d.uid }, '호텔에 맡겼어요 🏨'),
  hotelOut: d => act('hotel/out', { cat: +d.uid }, '카페로 돌아왔어요'),
  hotelCare: d => act('hotel/care', { cat: +d.uid }, '호텔에서 잘 돌봤어요'),
  hotelUp: () => act('hotel/upgrade', {}, null, r => notify(`호텔이 ${r.data.slots}칸이 됐어요`)),
  miniList: d => { miniList = d.tab; miniIdx = 0; miniFx = ''; },
  miniPrev: () => { miniIdx--; miniFx = ''; },
  miniNext: () => { miniIdx++; miniFx = ''; },
  miniPet: d => act('mini/pet', { cat: +d.uid }, null, r => { miniFx = `${T.play.minigame.pet.effects[r.data.effect]}! 친밀 +${r.data.intimacy}`; growth(r); sfx('meow'); }),
  miniPlay: d => act('mini/play', { cat: +d.uid, toy: +d.toy }, null, r => { miniFx = `${T.play.minigame.play.effects[r.data.effect]}! 친밀 +${r.data.intimacy}`; growth(r); sfx('meow'); }),
  miniFeed: d => act('mini/feed', { cat: +d.uid }, null, r => { miniFx = `냠냠! 포만 +${r.data.satiety}`; sfx('meow'); }),
  coinCharge: () => act('coin/charge', {}, null, r => notify(`🪙 코인 +${r.data.amount}`)),
  huntPick: d => { huntPick = d.key; },
  huntGo: d => act('hunt/start', { area: d.a, stage: +d.s, slot: +d.k, cat: +d.uid }, '🏹 사냥을 보냈어요', () => { huntPick = null; }),
  huntEnd: d => act('hunt/end', { id: +d.id }, null, huntBack),
  huntInstant: d => act('hunt/instant', { id: +d.id }, null, huntBack),
  craftTimes: d => { craftTimes = +d.n; },
  craft: d => {
    const rc = T.craft?.recipes?.find(x => x.index === +d.i);
    if (!rc || !R.craftCheck(S.P.cur, rc, craftTimes)) { notify(null, { ok: false, err: 'lack_material' }); return; } // 부족하면 요청하지 않음
    return act('craft/make', { index: rc.index, times: craftTimes }, null, r => notify(`🧶 ${R.curName(r.data.result.key)} +${r.data.result.amount} (${r.data.used.map(u => `${R.curName(u.key)} -${u.amount}`).join(', ')})`));
  },
  huntBuy: d => act('hunt/daily_buy', { kind: d.kind }, null, r => notify(`${R.curIcon(r.data.key)} ${R.curName(r.data.key)} +${r.data.amount}`)),
  attend: () => act('attend/claim', {}, null, r => notify(`📅 ${r.data.row.day}일차 ${R.curIcon(r.data.row.item)} ${R.curName(r.data.row.item)} +${r.data.row.amount}`)),
  reset: async () => { if (!resetArm) { resetArm = true; return; } resetArm = false; await resetAll(); resetTips(); if (!qs.has('demo')) { location.reload(); return; } await enterMode('my'); closeSheet(); refit(); toast('새 카페를 열었어요'); },
};
// 레벨업 연출 (M06): 승급·환생은 아직 없음
function growth(r) { if (r.data.levelUp) toast('🎉 레벨 업!', 3000); }
function huntBack(r) {
  const d = r.data;
  notify(`🏹 돌아왔어요: ${d.rewards.map(x => `${R.curName(x.key)} +${x.amount}`).join(', ') || '빈손'} · 건강 -${d.health} 포만 -${d.satiety}${d.sick ? ' · 아파요!' : ''}`);
}
OPEN.friends = async () => { const r = await api('friend/list'); friends = r.data.friends; openSheet('친구', renderFriends); };

// ---------- 짓기 막대: 꾸미기에서 가구를 골라 바로 놓기 (건물 짓듯이) ----------
const PAL_TABS = [['decor', '장식'], ['general', '가구']];
function palette(E) {
  const tab = E.palTab || 'decor';
  let h = `<div class="paltabs">${PAL_TABS.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-mb="palTab" data-tab="${k}">${n}</button>`).join('')}<small style="align-self:center;color:#8a7462">골라서 바닥을 누르고 ‘놓기’로 지어요 · 놓인 가구를 누르면 고치기</small></div><div class="pal">`;
  const lv = R.cafeLevel(T, S.P.cur.cafeExp).lv;
  for (const [id, d] of Object.entries(T.furniture.items)) {
    if (d.shop === false || d.group !== tab || R.hiddenFurn(T, id)) continue;
    const locked = d.min_cafe_level && lv < d.min_cafe_level;
    const dis = locked || !has(d.currency, d.value);
    h += `<button class="pi" data-mb="pick" data-id="${id}" ${dis ? 'disabled' : ''}><img src="${pieceIcon(d, id)}" alt="">${esc(d.name)}<small>${locked ? `Lv ${d.min_cafe_level}` : cost(d.currency, d.value)}</small><small>🏠+${d.interior_score}${d.build_sec ? ` · 🔨${timeLeft(d.build_sec * 1000)}` : ''}</small></button>`;
  }
  return h + '</div>';
}

// 회전 버튼: 지금 방향 → 누르면 바뀔 방향을 작은 그림으로 (그림은 왼쪽 앞을 봄, dir 1이면 좌우 뒤집음)
function facePic(id, dir) {
  const d = T.furniture.items[id];
  if (d.kind === 'table') { // 찻상은 의자 두 개가 놓이는 줄이 바뀜: 칸 그림으로
    const tiles = dir ? [[0, -1], [0, 0], [0, 1]] : [[-1, 0], [0, 0], [1, 0]];
    const poly = (x, y, main) => { const cx = 18 + (x - y) * 7, cy = 12 + (x + y) * 3.5; return `<polygon points="${cx},${cy - 3.5} ${cx + 7},${cy} ${cx},${cy + 3.5} ${cx - 7},${cy}" fill="${main ? '#e07a5f' : '#f2cc8f'}" stroke="#4a3a33" stroke-width=".6"/>`; };
    return `<svg width="36" height="24" viewBox="0 0 36 24">${tiles.map(([x, y]) => poly(x, y, !x && !y)).join('')}</svg>`;
  }
  return `<img src="${pieceIcon(d, id)}" alt="" style="${dir ? 'transform:scaleX(-1);' : ''}">`;
}
// 방향 미리보기 창: 지금 놓일 모양을 크게
function faceBox(id, dir) {
  const d = T.furniture.items[id];
  const cap = d.kind === 'table' ? (dir ? '의자 ╱ 방향' : '의자 ╲ 방향') : (dir ? '오른쪽을 봐요' : '왼쪽을 봐요');
  return `<div class="facebox">${facePic(id, dir)}<small>${cap}</small></div>`;
}
const rotBtn = act_ => `<button class="sub" data-mb="${act_}">↻ 회전</button>`;

// ---------- 편집 막대 (E01) ----------
export function renderModebar() {
  const mb = $('#modebar'), E = W.edit;
  if (!E || W.mode !== 'my') { mb.classList.add('hidden'); return; }
  mb.classList.remove('hidden');
  let text = '', b = '';
  if ((E.step === 'place' || E.step === 'move') && E.pick) {
    const d = T.furniture.items[E.id];
    const price = E.step === 'place' && E.from === 'shop' ? ` ${cost(d.currency, d.value)}` : '';
    text = `<div class="placerow">${faceBox(E.id, E.dir)}<div class="grow"><b>여기에 ${E.step === 'move' ? '옮길' : '놓을'}까요?</b><br><small>${esc(d.name)}${price} · 다른 칸을 누르면 자리를 바꿔요</small></div></div>`;
    b = `<button data-mb="ok">✔ ${E.step === 'move' ? '옮기기' : '놓기'}</button>${rotBtn('rot')}<button class="ghost" data-mb="unpick">취소</button>`;
  } else if (E.step === 'place') {
    const d = T.furniture.items[E.id];
    const how = d.build_sec && E.from === 'shop' ? `지어져요 (🔨${timeLeft(d.build_sec * 1000)})` : '놓여요';
    text = `<div class="placerow">${faceBox(E.id, E.dir)}<div class="grow"><b>${esc(d.name)}</b>${E.from === 'shop' ? ` ${cost(d.currency, d.value)}` : ''}<br><small>바닥의 초록 칸을 누르고 ‘놓기’를 누르면 ${how}${E.count ? ` · ${E.count}개 놓음` : ''}</small></div></div>`;
    b = `${rotBtn('rot')}<button class="ghost" data-mb="cancel">${E.pal ? '← 다른 가구 고르기' : '그만두기'}</button>`;
  } else if (E.step === 'move') {
    const d = T.furniture.items[E.id];
    text = `<div class="placerow">${faceBox(E.id, E.dir)}<div class="grow"><b>${esc(d.name)}</b><br><small>옮길 칸을 누르세요</small></div></div>`;
    b = `${rotBtn('rot')}<button class="ghost" data-mb="back">그만두기</button>`;
  } else {
    const f = E.uid && furnBy(E.uid);
    if (f) {
      const d = fdef(f);
      text = `<div class="placerow">${faceBox(f.id, f.dir)}<div class="grow"><b>${esc(d.name)}</b><br><small>🏠 인테리어 ${d.interior_score}</small></div></div>`;
      b = `<button class="sub" data-mb="move">이동</button>${rotBtn('rotate')}<button class="ghost" data-mb="store">보관</button>`;
      b += `<button class="ghost" data-mb="sell">${E.sellArm ? '정말 팔까요?' : '판매'} ${cost(d.sell_currency, d.sell_value)}</button>`;
      if (f.build) b = `<span class="sub">🔨 짓는 중 · ${timeLeft(Math.max(0, f.build.endAt - now()))} 남음</span><button class="sub" data-mb="buildNow">즉시 완성 ${cost('bangul', R.instantCost(T, 'build', Math.max(0, f.build.endAt - now())))}</button>`;
    } else text = palette(E);
    b += '<button data-mb="done">완료</button>';
  }
  const key = text + b;
  if (mb.dataset.key !== key) { $('#modeText').innerHTML = text; $('#modeBtns').innerHTML = b; mb.dataset.key = key; }
}
$('#modebar').addEventListener('click', async e => {
  const el = e.target.closest('[data-mb]');
  if (!el) return;
  sfx('tap');
  const a = el.dataset.mb, E = W.edit;
  if (!E) return;
  const f = E.uid && furnBy(E.uid);
  if (a !== 'rot' && a !== 'ok') E.pick = null; // 고른 자리는 회전할 때만 남김
  if (a === 'ok') await confirmPlace();
  else if (a === 'unpick') { /* 자리 고르기 취소: 놓기 화면 그대로 */ }
  else if (a === 'cancel' && E.pal) { E.step = 'select'; E.id = null; E.bulk = false; E.pal = false; E.count = 0; } // 짓기 막대에서 골랐으면 막대로 돌아감
  else if (a === 'cancel' || a === 'done') W.edit = null;
  else if (a === 'palTab') E.palTab = el.dataset.tab;
  else if (a === 'pick') { Object.assign(E, { step: 'place', id: el.dataset.id, from: 'shop', dir: 0, bulk: true, pal: true, count: 0, uid: null }); }
  else if (a === 'buildNow' && f) await act('build/instant', { uid: f.uid });
  else if (a === 'back') { E.step = 'select'; }
  else if (a === 'rot') E.dir = E.dir ? 0 : 1;
  else if (a === 'bulk') E.bulk = !E.bulk; // 일괄 구매 전환
  else if (a === 'move' && f) { E.step = 'move'; E.id = f.id; E.dir = f.dir; }
  else if (a === 'rotate' && f) await act('furn/move', { uid: f.uid, x: f.x, y: f.y, dir: f.dir ? 0 : 1 });
  else if (a === 'store' && f) { const r = await act('furn/store', { uid: f.uid }, '보관함에 넣었어요'); if (r.ok) E.uid = null; }
  else if (a === 'sell' && f) {
    if (!E.sellArm) { E.sellArm = true; } else { const r = await act('furn/sell', { uid: f.uid }, null, x => notify(`판매 ${cost(x.data.currency, x.data.value)}`)); if (r.ok) E.uid = null; E.sellArm = false; }
  }
  updateHud();
});
// 편집 중 칸 누르기
export async function editTap(tile, hitF) {
  const E = W.edit;
  if (E.step === 'select') { E.uid = hitF ? hitF.uid : null; E.sellArm = false; updateHud(); return; }
  const why = R.placeCheck(T, S.P, { id: E.id, x: tile.x, y: tile.y, dir: E.dir, ignoreUid: E.step === 'move' ? E.uid : null });
  if (why) { toast(R.REASONS[why]); sfx('miss'); return; }
  // 화면을 끌려다 잘못 눌러도 바로 놓이지 않게: 첫 탭은 자리만 고르고 "여기에 놓을까요?"를 물음.
  // 아래 막대의 ‘놓기’ 또는 같은 칸을 한 번 더 누르면 놓음
  if (!E.pick || E.pick.x !== tile.x || E.pick.y !== tile.y) { E.pick = { x: tile.x, y: tile.y }; sfx('tap'); updateHud(); return; }
  await confirmPlace();
}
async function confirmPlace() {
  const E = W.edit, tile = E && E.pick;
  if (!tile) return;
  const why = R.placeCheck(T, S.P, { id: E.id, x: tile.x, y: tile.y, dir: E.dir, ignoreUid: E.step === 'move' ? E.uid : null });
  if (why) { toast(R.REASONS[why]); sfx('miss'); return; }
  E.pick = null;
  let r;
  if (E.step === 'move') r = await act('furn/move', { uid: E.uid, x: tile.x, y: tile.y, dir: E.dir });
  else if (E.from === 'storage') r = await act('furn/unstore', { uid: E.uid, x: tile.x, y: tile.y, dir: E.dir }, '꺼내 놓았어요');
  else r = await act('furn/buy', { id: E.id, x: tile.x, y: tile.y, dir: E.dir }, `${T.furniture.items[E.id].name}을(를) 놓았어요`);
  if (r.ok) {
    sfx('place'); // 인테리어 보상 알림은 onChange에서
    if (r.data.build) toast(`🔨 짓기 시작! ${timeLeft(r.data.build * 1000)} 뒤 완성`, 1800);
    if (E.step === 'place' && E.bulk && E.from === 'shop') E.count = (E.count || 0) + 1;
    else if (E.step === 'place') W.edit = null; else { E.step = 'select'; }
  }
  updateHud();
}
