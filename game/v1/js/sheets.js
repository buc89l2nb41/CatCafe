// 메뉴 창: 상점, 고양이, 산책, 도감, 할 일, 길고양이
import {
  FURNITURE, COLORS, COLOR, PATTERNS, PATTERN, TRAIT, REGIONS, REGION, EXPAND, TREAT_PRICE, TREAT_PACK,
  QUEST_TYPE, QUEST_REWARD, QUEST_BONUS_TREATS, PET_CD, PLAY_CD, BREED_MS, BREED_COST, BREED_LV, STRAY_MIN, FURN,
} from './data.js';
import * as S from './state.js';
import { G, rand, randi } from './state.js';
import { catPortrait, furnIcon } from './art.js';
import { sfx, setMuted } from './sfx.js';
import { $, view, RT, fx, fmt, esc, josa, timeLeft, toast, fitCamera, catBy, furnByUid, catWorld, hearts, spawnAtDoor } from './core.js';
import { startPlace, exitMode, startPlay, afterEarn, catLvToast } from './modes.js';

let sheetFn = null, sheetLive = false, sheetPressing = false;
let shopTab = 'furn', catView = null, walkFor = null, walkRegion = null, breedSel = [], resetArm = false;

export function openSheet(title, fn, live = false) {
  sheetFn = fn; sheetLive = live;
  $('#sheetTitle').textContent = title;
  $('#sheetWrap').classList.remove('hidden');
  $('#sheetBody').scrollTop = 0;
  refreshSheet();
}
export function refreshSheet() {
  if (!sheetFn) return;
  const body = $('#sheetBody'), st = body.scrollTop;
  body.innerHTML = sheetFn();
  body.scrollTop = st;
}
export function tickSheet() {
  if (sheetFn && sheetLive && !sheetPressing && document.activeElement?.tagName !== 'INPUT') refreshSheet();
}
export function closeSheet() { sheetFn = null; $('#sheetWrap').classList.add('hidden'); }
$('#sheetClose').addEventListener('click', closeSheet);
$('#sheetWrap').addEventListener('click', e => { if (e.target.id === 'sheetWrap') closeSheet(); });
$('#sheet').addEventListener('pointerdown', () => { sheetPressing = true; });
window.addEventListener('pointerup', () => { setTimeout(() => { sheetPressing = false; }, 50); });
$('#sheetBody').addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  sfx('tap');
  ACT[el.dataset.act]?.(el.dataset, el);
  S.save();
});

export const OPEN = {
  shop: () => openSheet('상점', renderShop),
  cats: () => openSheet('우리 고양이', renderCats, true),
  walk: () => { walkFor = null; walkRegion = null; openSheet('골목 산책', renderWalk, true); },
  dex: () => openSheet('고양이 도감', renderDex),
  quest: () => { resetArm = false; openSheet('오늘의 할 일 · 설정', renderQuest); },
};

// ---------- 상점 ----------
function renderShop() {
  const lv = S.cafeLevel();
  let h = `<div class="tabs"><button class="${shopTab === 'furn' ? 'on' : ''}" data-act="shopTab" data-tab="furn">가구</button><button class="${shopTab === 'etc' ? 'on' : ''}" data-act="shopTab" data-tab="etc">간식 · 넓히기</button></div>`;
  if (shopTab === 'furn') {
    h += `<p class="sub">자리 가구에 고양이가 앉으면 코인이 쌓여요. 장식은 분위기를 올려 전체 수입과 귀한 고양이가 올 확률을 높여요. (지금 분위기 ${S.charm()} → 수입 +${S.charm()}%)</p><div class="grid">`;
    for (const d of FURNITURE) {
      const locked = lv < d.unlock;
      const eff = d.type === 'seat' ? `💰 ${d.rate}/분` : `🌿 분위기 +${d.charm}`;
      h += `<div class="card ${locked ? 'locked' : ''}"><img src="${furnIcon(d.id)}" alt=""><div class="nm">${d.name}</div><div class="eff">${eff}</div><div class="ds">${d.desc}</div>`;
      h += locked ? `<button disabled>찻집 Lv ${d.unlock}</button>` : `<button data-act="buy" data-id="${d.id}" ${G.coins < d.cost ? 'disabled' : ''}>💰 ${fmt(d.cost)}</button>`;
      h += '</div>';
    }
    h += '</div>';
  } else {
    h += `<div class="rowcard"><div class="grow"><b>🐟 간식 1개</b><br><small>길고양이를 데려오고, 애정을 올려요</small></div><button data-act="buyTreat" data-n="1" data-p="${TREAT_PRICE}" ${G.coins < TREAT_PRICE ? 'disabled' : ''}>💰 ${TREAT_PRICE}</button></div>`;
    h += `<div class="rowcard"><div class="grow"><b>🐟 간식 ${TREAT_PACK.n}개 묶음</b><br><small>조금 더 싸요</small></div><button data-act="buyTreat" data-n="${TREAT_PACK.n}" data-p="${TREAT_PACK.price}" ${G.coins < TREAT_PACK.price ? 'disabled' : ''}>💰 ${TREAT_PACK.price}</button></div>`;
    const cur = EXPAND[G.expand], next = EXPAND[G.expand + 1];
    if (next) {
      const lock = lv < next.lv;
      h += `<div class="rowcard"><div class="grow"><b>🏠 찻집 넓히기</b><br><small>${cur.size}×${cur.size} → ${next.size}×${next.size} · 고양이 ${cur.cap} → ${next.cap}마리</small></div>${lock ? `<button disabled>찻집 Lv ${next.lv}</button>` : `<button data-act="expand" ${G.coins < next.cost ? 'disabled' : ''}>💰 ${fmt(next.cost)}</button>`}</div>`;
    } else h += '<div class="rowcard"><div class="grow"><b>🏠 찻집 넓히기</b><br><small>가장 넓은 찻집이에요!</small></div></div>';
  }
  return h;
}

// ---------- 고양이 목록 ----------
function catStatus(c) {
  const r = RT.get(c.uid);
  if (c.away) return c.away.until > Date.now() ? '🐾 산책 중' : '🐾 돌아옴!';
  if (r && r.state === 'seat') return '☕ 일하는 중';
  return '🌿 쉬는 중';
}
const affBar = c => (c.lv >= 10 ? 100 : c.aff / S.affNeed(c) * 100);
function renderCats() {
  const nowt = Date.now();
  let h = `<p class="sub">고양이 ${G.cats.length} / ${S.catCap()}마리 · 빈 자리가 있으면 알아서 앉아 일해요.</p>`;
  if (G.nursery) {
    const a = catBy(G.nursery.a), b = catBy(G.nursery.b), left = G.nursery.readyAt - nowt;
    h += `<div class="rowcard nursery"><div class="grow"><b>💞 ${esc(a?.name || '?')} & ${esc(b?.name || '?')}</b><br><small>${left > 0 ? `새끼 고양이가 오기까지 ${timeLeft(left)}` : '새끼 고양이가 태어났어요!'}</small></div>${left > 0 ? '' : '<button data-act="kitten">맞이하기</button>'}</div>`;
  } else {
    h += `<div class="rowcard"><div class="grow"><b>💞 인연 맺기</b><br><small>애정 Lv${BREED_LV} 이상 두 마리 · 간식 ${BREED_COST}개 · ${BREED_MS / 60000}분 뒤 새끼 고양이</small></div><button class="sub" data-act="breedStart">고르기</button></div>`;
  }
  h += '<div class="list">';
  for (const c of G.cats) {
    h += `<div class="catrow" data-act="openCat" data-uid="${c.uid}"><img src="${catPortrait(c, 48)}" alt=""><div class="grow"><b>${esc(c.name)}</b> <span class="lv">Lv ${c.lv}</span><br><small>${COLOR[c.color].name} ${PATTERN[c.pattern].name} · ${TRAIT[c.trait].name}</small><div class="bar"><i style="width:${affBar(c)}%"></i></div></div><span class="st">${catStatus(c)}</span></div>`;
  }
  return h + '</div>';
}
function renderBreed() {
  const ok = G.cats.filter(c => !c.away && c.lv >= BREED_LV);
  let h = `<p class="sub">애정 Lv${BREED_LV} 이상인 고양이 두 마리를 골라 주세요. 새끼는 엄마·아빠의 털색과 무늬를 닮지만, 가끔 전혀 다른 무늬가 나오기도 해요.</p>`;
  if (!ok.length) h += `<p class="empty">아직 애정 Lv${BREED_LV}인 고양이가 없어요. 쓰다듬기·간식·놀아주기로 애정을 올려 주세요.</p>`;
  h += '<div class="list">';
  for (const c of ok) {
    const on = breedSel.includes(c.uid);
    h += `<div class="catrow ${on ? 'on' : ''}" data-act="breedPick" data-uid="${c.uid}"><img src="${catPortrait(c, 48)}" alt=""><div class="grow"><b>${esc(c.name)}</b> <span class="lv">Lv ${c.lv}</span><br><small>${COLOR[c.color].name} ${PATTERN[c.pattern].name}</small></div><span class="st">${on ? '✅' : '⬜'}</span></div>`;
  }
  h += '</div>';
  const can = breedSel.length === 2 && G.treats >= BREED_COST && G.cats.length < S.catCap();
  h += `<div class="btns"><button class="ghost" data-act="backCats">돌아가기</button><button data-act="breedGo" ${can ? '' : 'disabled'}>💞 인연 맺기 (🐟 ${BREED_COST})</button></div>`;
  if (G.cats.length >= S.catCap()) h += '<p class="sub warn">찻집이 꽉 찼어요. 상점에서 찻집을 넓혀 주세요.</p>';
  return h;
}

// ---------- 고양이 상세 ----------
export function openCat(uid) {
  const c = catBy(uid);
  if (!c) return;
  catView = uid;
  if (view.mode !== 'play') exitMode();
  openSheet(c.name, renderCat, true);
}
function renderCat() {
  const c = catBy(catView);
  if (!c) return '<p class="empty">고양이를 찾을 수 없어요.</p>';
  const nowt = Date.now(), r = RT.get(c.uid), tr = TRAIT[c.trait];
  const petLeft = Math.max(0, c.petAt + PET_CD - nowt), playLeft = Math.max(0, c.playAt + PLAY_CD - nowt);
  let status;
  if (c.away) status = `🐾 ${REGION[c.away.region].name} 산책 중 · ${c.away.until > nowt ? timeLeft(c.away.until - nowt) + ' 남음' : '돌아왔어요! 산책 메뉴에서 보상을 받아 주세요'}`;
  else if (r && r.state === 'seat' && furnByUid(c.seat)) {
    const f = furnByUid(c.seat);
    status = `☕ ${FURN[f.id].name}에서 일하는 중 · 💰 ${(S.furnRate(f) * S.catMult(c) * S.charmMult()).toFixed(1)}/분`;
  } else status = '🌿 쉬는 중 · 빈 자리가 생기면 가서 앉아요';
  return `<div class="catdetail"><img class="big" src="${catPortrait(c, 96)}" alt=""><div class="grow">
    <div class="name">${esc(c.name)} <span class="lv">애정 Lv ${c.lv}</span></div>
    <div class="sub">${COLOR[c.color].name} ${PATTERN[c.pattern].name} · ${'★'.repeat(PATTERN[c.pattern].rarity)}</div>
    <div class="trait"><b>${tr.name}</b> ${tr.desc}</div>
    <div class="bar"><i style="width:${affBar(c)}%"></i></div>
    <small>${c.lv >= 10 ? '애정 최고!' : `다음 레벨까지 애정 ${S.affNeed(c) - c.aff}`}</small></div></div>
    <p class="status">${status}</p>
    <div class="btns">
      <button data-act="pet" data-uid="${c.uid}" ${c.away || petLeft ? 'disabled' : ''}>🤚 쓰다듬기${petLeft ? ` ${Math.ceil(petLeft / 1000)}초` : ''}</button>
      <button class="sub" data-act="feed" data-uid="${c.uid}" ${c.away || G.treats < 1 ? 'disabled' : ''}>🐟 간식 주기 (${G.treats})</button>
      <button data-act="play" data-uid="${c.uid}" ${c.away || playLeft ? 'disabled' : ''}>🧶 놀아주기${playLeft ? ` ${timeLeft(playLeft)}` : ''}</button>
      <button class="ghost" data-act="walkFor" data-uid="${c.uid}" ${c.away ? 'disabled' : ''}>🐾 산책 보내기</button>
    </div>
    <div class="rename"><input id="renameInput" maxlength="8" placeholder="새 이름 (8자까지)"><button class="ghost" data-act="rename" data-uid="${c.uid}">이름 바꾸기</button></div>
    <p class="sub">애정 레벨이 1 오를 때마다 자리에서 버는 코인이 10%씩 늘어요.</p>`;
}

// ---------- 산책 ----------
const regionScale = () => 1 + 0.3 * (S.cafeLevel() - 1);
function renderWalk() {
  const nowt = Date.now(), lv = S.cafeLevel(), lim = S.walkLimit();
  const active = G.cats.filter(c => c.away);
  let h = '';
  if (active.length) {
    h += '<h4>산책 중</h4>';
    for (const c of active) {
      const R = REGION[c.away.region], left = c.away.until - nowt;
      h += `<div class="rowcard"><img src="${catPortrait(c, 40)}" alt=""><div class="grow"><b>${esc(c.name)}</b> · ${R.name}<br><small>${left > 0 ? timeLeft(left) + ' 남음' : '돌아왔어요!'}</small></div>${left > 0 ? '' : `<button data-act="claimWalk" data-uid="${c.uid}">보상 받기</button>`}</div>`;
    }
  }
  const who = walkFor ? catBy(walkFor) : null;
  h += `<h4>${who ? `${josa(esc(who.name), '을/를')} 어디로 보낼까요?` : '산책길'} <small>(동시에 ${active.length}/${lim}마리)</small></h4>`;
  const sc = regionScale();
  for (const R of REGIONS) {
    const locked = lv < R.unlock;
    const exp = who && who.trait === 'explorer';
    const mult = exp ? 1.5 : 1, mins = exp ? Math.round(R.min * 0.75 * 10) / 10 : R.min;
    h += `<div class="region ${locked ? 'locked' : ''}"><div class="grow"><b>${R.name}</b> · ${mins}분<br><small>${R.desc}</small><br><small>💰 ${fmt(R.coins[0] * sc * mult)}~${fmt(R.coins[1] * sc * mult)} · 🐟 ${Math.round(R.treats[0] * mult)}~${Math.round(R.treats[1] * mult)}</small></div>`;
    if (locked) h += `<button disabled>찻집 Lv ${R.unlock}</button>`;
    else if (who) h += `<button data-act="sendWalk" data-uid="${who.uid}" data-region="${R.id}" ${active.length >= lim || who.away ? 'disabled' : ''}>보내기</button>`;
    else h += `<button class="sub" data-act="pickRegion" data-region="${R.id}" ${active.length >= lim ? 'disabled' : ''}>고양이 고르기</button>`;
    h += '</div>';
    if (!who && walkRegion === R.id && !locked) {
      const free = G.cats.filter(c => !c.away);
      h += `<div class="chips">${free.map(c => `<button class="chip" data-act="sendWalk" data-uid="${c.uid}" data-region="${R.id}"><img src="${catPortrait(c, 28)}" alt="">${esc(c.name)}</button>`).join('') || '<small>보낼 수 있는 고양이가 없어요</small>'}</div>`;
    }
  }
  if (active.length >= lim) h += '<p class="sub">찻집 레벨이 오르면 더 많이 함께 보낼 수 있어요.</p>';
  return h;
}

// ---------- 도감 ----------
function renderDex() {
  const found = Object.keys(G.dex).length;
  let h = `<p class="sub">만난 고양이 무늬 ${found} / ${COLORS.length * PATTERNS.length} · 새 무늬를 처음 만나면 🐟 +2</p><div class="dex"><div></div>`;
  h += PATTERNS.map(p => `<div class="dh">${p.name}<br>${'★'.repeat(p.rarity)}</div>`).join('');
  for (const col of COLORS) {
    h += `<div class="dh side">${col.name}</div>`;
    for (const p of PATTERNS) {
      h += G.dex[`${col.id}_${p.id}`]
        ? `<div class="dc"><img src="${catPortrait({ color: col.id, pattern: p.id, eye: 0 }, 48)}" alt=""></div>`
        : '<div class="dc empty">?</div>';
    }
  }
  return h + '</div><p class="sub">★가 많을수록 귀해요. 분위기를 올리면 귀한 길고양이가 더 자주 와요.</p>';
}

// ---------- 할 일 · 설정 ----------
const questCoins = () => QUEST_REWARD.coinsPerLv * S.cafeLevel();
function renderQuest() {
  S.ensureQuests();
  const q = G.quests;
  let h = '<p class="sub">매일 새로운 할 일이 생겨요.</p><div class="list">';
  q.list.forEach((it, i) => {
    const done = it.prog >= it.n;
    h += `<div class="rowcard"><div class="grow"><b>${QUEST_TYPE[it.type].text(it.n)}</b><div class="bar"><i style="width:${it.prog / it.n * 100}%"></i></div><small>${fmt(it.prog)} / ${fmt(it.n)}</small></div>${it.claimed ? '<span class="ok">완료 ✔</span>' : `<button data-act="claimQuest" data-i="${i}" ${done ? '' : 'disabled'}>🐟${QUEST_REWARD.treats} 💰${fmt(questCoins())}</button>`}</div>`;
  });
  const all = q.list.every(it => it.claimed);
  h += `<div class="rowcard bonus"><div class="grow"><b>🎁 오늘 할 일 모두 끝내기</b><br><small>간식 ${QUEST_BONUS_TREATS}개</small></div>${q.bonus ? '<span class="ok">완료 ✔</span>' : `<button data-act="claimBonus" ${all ? '' : 'disabled'}>받기</button>`}</div></div>`;
  h += `<h4>설정</h4><div class="btns"><button class="ghost" data-act="sound">${G.muted ? '🔇 소리 켜기' : '🔊 소리 끄기'}</button><button class="ghost" data-act="reset">${resetArm ? '정말 처음부터? 한 번 더 누르세요' : '처음부터 다시 하기'}</button></div>`;
  return h + '<p class="sub">저장은 이 브라우저에 자동으로 돼요.</p>';
}

// ---------- 길고양이 ----------
export function openStray() { if (view.mode !== 'play') exitMode(); openSheet('문 앞의 길고양이', renderStray); }
function renderStray() {
  const s = G.stray;
  if (!s) return '<p class="empty">길고양이가 떠났어요.</p>';
  const cost = S.strayCost(s), full = G.cats.length >= S.catCap(), isNew = !G.dex[S.coatKey(s)];
  return `<div class="catdetail"><img class="big" src="${catPortrait(s, 96)}" alt=""><div class="grow">
    <div class="name">이름 없는 고양이 ${isNew ? '<span class="new">NEW</span>' : ''}</div>
    <div class="sub">${COLOR[s.color].name} ${PATTERN[s.pattern].name} · ${'★'.repeat(PATTERN[s.pattern].rarity)}</div>
    <div class="trait"><b>${TRAIT[s.trait].name}</b> ${TRAIT[s.trait].desc}</div></div></div>
    <p class="status">찻집 문 앞에서 기웃거리고 있어요. 간식을 주면 따라 들어올 것 같아요.</p>
    ${full ? '<p class="sub warn">찻집이 꽉 찼어요. 상점에서 찻집을 넓혀 주세요.</p>' : ''}
    <div class="btns"><button data-act="adopt" ${G.treats < cost || full ? 'disabled' : ''}>🐟 간식 ${cost}개로 데려오기 (가진 간식 ${G.treats})</button><button class="ghost" data-act="strayLater">다음에</button></div>
    ${G.treats < cost ? '<p class="sub">간식은 상점, 산책, 할 일에서 얻을 수 있어요.</p>' : ''}`;
}

// ---------- 행동 ----------
const ACT = {
  shopTab: d => { shopTab = d.tab; refreshSheet(); },
  buy: d => startPlace(d.id),
  buyTreat: d => {
    const n = +d.n, p = +d.p;
    if (G.coins < p) return;
    G.coins -= p; G.treats += n; sfx('buy'); toast(`🐟 간식 ${n}개를 샀어요`); refreshSheet();
  },
  expand: () => {
    const next = EXPAND[G.expand + 1];
    if (!next || G.coins < next.cost || S.cafeLevel() < next.lv) return;
    G.coins -= next.cost; G.expand++; fitCamera(); sfx('level');
    toast(`🏠 찻집이 ${next.size}×${next.size}로 넓어졌어요!`); closeSheet();
  },
  openCat: d => openCat(+d.uid),
  backCats: () => openSheet('우리 고양이', renderCats, true),
  pet: d => {
    const c = catBy(+d.uid);
    if (!c || c.away || Date.now() < c.petAt + PET_CD) return;
    c.petAt = Date.now();
    const up = S.addAff(c, 1);
    S.questProgress('pet');
    const p = catWorld(c); if (p) hearts(p.x, p.y - 28, 3);
    sfx('pet');
    if (G.hintStep === 3) G.hintStep = 4;
    if (up) catLvToast(c);
    refreshSheet();
  },
  feed: d => {
    const c = catBy(+d.uid);
    if (!c || c.away || G.treats < 1) return;
    G.treats--;
    const up = S.addAff(c, 4);
    S.questProgress('treat');
    const p = catWorld(c); if (p) hearts(p.x, p.y - 28, 6);
    sfx('pet'); toast(`${josa(c.name, '이/가')} 간식을 맛있게 먹었어요`);
    if (up) catLvToast(c);
    refreshSheet();
  },
  play: d => startPlay(+d.uid),
  walkFor: d => { walkFor = +d.uid; walkRegion = null; openSheet('골목 산책', renderWalk, true); },
  pickRegion: d => { walkRegion = walkRegion === d.region ? null : d.region; refreshSheet(); },
  sendWalk: d => {
    const c = catBy(+d.uid), R = REGION[d.region];
    if (!c || !R || c.away) return;
    if (G.cats.filter(x => x.away).length >= S.walkLimit()) { toast('지금은 더 보낼 수 없어요'); return; }
    const ms = R.min * 60000 * (c.trait === 'explorer' ? 0.75 : 1);
    c.away = { region: R.id, until: Date.now() + ms };
    c.seat = null; RT.delete(c.uid);
    S.questProgress('walk');
    toast(`🐾 ${josa(c.name, '이/가')} ${R.name} 산책을 떠났어요`);
    walkFor = null; walkRegion = null;
    refreshSheet();
  },
  claimWalk: d => {
    const c = catBy(+d.uid);
    if (!c || !c.away || c.away.until > Date.now()) return;
    const R = REGION[c.away.region], mult = c.trait === 'explorer' ? 1.5 : 1;
    const coins = Math.round(randi(R.coins[0], R.coins[1]) * regionScale() * mult);
    const treats = Math.round(randi(R.treats[0], R.treats[1]) * mult);
    S.earn(coins); G.treats += treats;
    let msg = `🐾 ${josa(c.name, '이/가')} 돌아왔어요! 💰+${fmt(coins)}${treats ? ` 🐟+${treats}` : ''}`;
    if (R.friend && !G.stray && Math.random() < R.friend) { G.stray = S.rollStray(2); msg += ' · 귀한 친구를 데려왔어요!'; sfx('meow'); }
    c.away = null; spawnAtDoor(c);
    sfx('coin'); toast(msg, 3500); afterEarn();
    refreshSheet();
  },
  adopt: () => {
    const s = G.stray;
    if (!s) return;
    const cost = S.strayCost(s);
    if (G.treats < cost || G.cats.length >= S.catCap()) return;
    G.treats -= cost;
    const c = S.makeCat(s);
    G.cats.push(c);
    const isNew = S.registerDex(c);
    G.stray = null; G.strayAt = Date.now() + rand(STRAY_MIN[0], STRAY_MIN[1]) * 60000;
    spawnAtDoor(c);
    if (G.hintStep === 2) G.hintStep = 3;
    sfx('meow');
    toast(`🎉 ${josa(c.name, '이/가')} 찻집 식구가 됐어요!${isNew ? ' 도감 등록 🐟+2' : ''}`, 3500);
    openCat(c.uid);
  },
  strayLater: () => {
    G.stray = null; G.strayAt = Date.now() + rand(STRAY_MIN[0], STRAY_MIN[1]) * 60000;
    closeSheet(); toast('길고양이가 골목으로 돌아갔어요');
  },
  breedStart: () => { breedSel = []; openSheet('인연 맺기', renderBreed); },
  breedPick: d => {
    const uid = +d.uid;
    if (breedSel.includes(uid)) breedSel = breedSel.filter(x => x !== uid);
    else { breedSel.push(uid); if (breedSel.length > 2) breedSel.shift(); }
    refreshSheet();
  },
  breedGo: () => {
    if (breedSel.length !== 2 || G.treats < BREED_COST || G.nursery) return;
    const [a, b] = breedSel.map(catBy);
    if (!a || !b) return;
    G.treats -= BREED_COST;
    G.nursery = { a: a.uid, b: b.uid, readyAt: Date.now() + BREED_MS };
    for (const c of [a, b]) { const p = catWorld(c); if (p) hearts(p.x, p.y - 28, 5); }
    sfx('pet'); toast(`💞 ${josa(a.name, '과/와')} ${b.name}의 인연이 시작됐어요`);
    openSheet('우리 고양이', renderCats, true);
  },
  kitten: () => {
    const n = G.nursery;
    if (!n || n.readyAt > Date.now()) return;
    if (G.cats.length >= S.catCap()) { toast('찻집이 꽉 찼어요. 먼저 찻집을 넓혀 주세요'); return; }
    const a = catBy(n.a) || G.cats[0], b = catBy(n.b) || a;
    const k = S.makeKitten(a, b);
    G.cats.push(k);
    const isNew = S.registerDex(k);
    G.nursery = null;
    spawnAtDoor(k); sfx('level');
    toast(`🍼 새끼 고양이 ${josa(k.name, '이/가')} 왔어요!${isNew ? ' 도감 등록 🐟+2' : ''}`, 3500);
    openCat(k.uid);
  },
  rename: d => {
    const c = catBy(+d.uid), inp = $('#renameInput');
    const name = (inp?.value || '').trim().slice(0, 8);
    if (!c || !name) { toast('새 이름을 적어 주세요'); return; }
    c.name = name; inp.blur();
    $('#sheetTitle').textContent = name;
    toast(`이제 ${josa(name, '이에요/예요')}`);
    refreshSheet();
  },
  claimQuest: d => {
    const it = G.quests.list[+d.i];
    if (!it || it.claimed || it.prog < it.n) return;
    it.claimed = true; G.treats += QUEST_REWARD.treats; G.coins += questCoins();
    sfx('buy'); refreshSheet();
  },
  claimBonus: () => {
    const q = G.quests;
    if (q.bonus || !q.list.every(it => it.claimed)) return;
    q.bonus = true; G.treats += QUEST_BONUS_TREATS; sfx('level');
    toast(`🎁 오늘 할 일 끝! 🐟+${QUEST_BONUS_TREATS}`); refreshSheet();
  },
  sound: () => { G.muted = !G.muted; setMuted(G.muted); refreshSheet(); },
  reset: () => {
    if (!resetArm) { resetArm = true; refreshSheet(); return; }
    S.wipe(); S.newGame(); RT.clear(); fx.length = 0;
    exitMode(); closeSheet(); fitCamera(); S.save();
    toast('새 찻집을 열었어요');
  },
};
