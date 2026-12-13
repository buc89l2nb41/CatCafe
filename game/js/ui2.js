// 2차 화면의 나머지 창: 새 가구, 고양이 추가 메뉴, 퀘스트·챌린지·빙고, 교배·새끼, 판매원, 코스튬, 벽, 층, 프로필, 소리
import { T, S, api } from './api.js';
import * as R from './rules.js';
import { catPortrait } from './art.js';
import { $, esc, timeLeft, toast, josa } from './view.js';
import { W, act, enterMode, fdef } from './world.js';
import { openSheet, closeSheet, notify, OPEN, ACT, EXT, btn, cost, has, openCat, updateHud } from './ui.js';
import { setBgm, setSfx, soundOpt, snd } from './sound.js';

const now = () => Date.now();
const K = () => T.content;
const item = id => T.furniture.consumables[id];
const row = (title, sub, right = '') => `<div class="rowcard"><div class="grow"><b>${title}</b>${sub ? `<br><small>${sub}</small>` : ''}</div>${right}</div>`;
const maxLv = () => T.cats.levels[T.cats.levels.length - 1].lv;
const stars = n => '★'.repeat(n);
let refit = () => {};

export function install(o = {}) {
  refit = o.refit || refit;
  R.MODES.guide = '가게 앞';

  // ---------- 더보기 ----------
  EXT.more = () => {
    const P = S.P, tu = P.tutorial;
    return [
      tu && !tu.done ? row('📖 튜토리얼 진행 중', `${tu.step + 1} / ${K().tutorial.length}단계`, btn('건너뛰기', 'tutSkip', {}, 'ghost')) : '',
      row('🗒️ 퀘스트', '퀘스트·기간 퀘스트·챌린지·빙고', btn('보기', 'goQuest')),
      row('💞 교배·새끼', `친구 고양이와 교배 · 새끼 ${P.kittens.length}/${K().breed.slot_max}`, btn('보기', 'goBreed', {}, 'sub')),
      R.hiddenFeature(T, 'seller') ? '' : row('💼 고양이 판매원', P.seller.phase === 'stay' ? `지금 와 있어요 · ${timeLeft(P.seller.until - now())} 남음` : `카페 레벨 ${K().seller.min_cafe_level}부터 · 다음 방문까지 ${timeLeft(P.seller.until - now())}`, btn('보기', 'goSeller', {}, 'sub')),
      R.hiddenFeature(T, 'costume') ? '' : row('🧥 코스튬', `코스튬 상자 ${P.costumeBox}개`, btn('보기', 'goCostume', {}, 'sub')),
      row('🖼️ 벽 꾸미기', `벽에 건 것 ${P.walls.filter(w => (w.floor || 1) === (P.curFloor || 1)).length}개 · 인테리어 점수는 없어요`, btn('보기', 'goWalls', {}, 'sub')),
      R.hiddenFeature(T, 'guide') ? '' : row('🚪 가게 앞 보기', '손님이 줄 서서 들어오는 모습 (보기만)', btn('가기', 'goGuide', {}, 'sub')),
      row('👤 프로필', P.account ? `${esc(P.account.nick)} · ${esc(P.account.intro || '소개 없음')}` : '계정 없음', btn('고치기', 'goProfile', {}, 'sub')),
      row('🔊 소리', `배경음 ${soundOpt().bgm ? '켬' : '끔'} · 효과음 ${soundOpt().sfx ? '켬' : '끔'}`, btn('배경음', 'bgmToggle', {}, 'ghost') + btn('효과음', 'sfxToggle', {}, 'ghost')),
      row('🎬 오프닝 다시 보기', '', btn('보기', 'replayOpening', {}, 'ghost')),
    ].join('');
  };

  // ---------- 상점: 벽, 층 ----------
  EXT.shopTabs.push(['wall', '벽']);
  EXT.shop = tab => {
    const P = S.P;
    if (tab === 'expand') {
      const o = K().floors.open.find(x => x.floor === P.floorsOpen + 1);
      let h = '<h4>층</h4>';
      h += row(`지금 ${P.floorsOpen}층까지`, `보고 있는 층: ${P.curFloor}층`, P.floorsOpen > 1 ? btn('층 이동', 'floorNext', {}, 'sub') : '');
      if (o) h += row(`${o.floor}층 열기`, `카페 레벨 ${o.min_cafe_level}부터 · 층마다 가구 개수 제한이 따로예요`, btn(cost(o.currency, o.value), 'floorOpen', { f: o.floor }, '', !has(o.currency, o.value)));
      return h;
    }
    if (tab === 'wall') {
      let h = '<p class="sub">벽은 바닥과 다른 칸이에요. 벽 장식은 그림만 있고 인테리어 점수가 없어요.</p><div class="list">';
      for (const [id, d] of Object.entries(K().walls.items)) {
        h += row(`${d.kind === 'wall_decor' ? '🖼️' : '🪴'} ${esc(d.name)}`, d.kind === 'wall_decor' ? '벽 장식' : '벽 물건', wallPick === id ? '' : btn(cost(d.currency, d.value), 'wallPick', { id }, '', !has(d.currency, d.value)));
        if (wallPick === id) h += `<div class="chips">${wallSlots().map(s => btn(`${s.face === 'R' ? '오른쪽' : '왼쪽'} 벽 ${s.pos + 1}`, 'wallBuy', { id, face: s.face, pos: s.pos }, 'sub')).join('') || '<small>빈 벽 칸이 없어요</small>'}</div>`;
      }
      return h + '</div>';
    }
    return '';
  };

  // ---------- 보관함: 새끼 ----------
  EXT.storTabs.push(['kitten', '새끼']);
  EXT.stor = () => {
    const P = S.P;
    let h = `<p class="sub">새끼 ${P.kittens.length}/${K().breed.slot_max} · 새끼 쿠션에 올려 키워요</p><div class="list">`;
    if (!P.kittens.length) h += '<p class="empty">새끼가 없어요. 친구 고양이와 교배하면 생겨요.</p>';
    const cushions = P.furniture.filter(f => fdef(f).kind === 'cushion' && !f.kitten);
    for (const k of P.kittens) {
      h += `<div class="rowcard slot"><img src="${catPortrait(k, 40)}" alt=""><div class="grow"><b>${esc(k.name)}</b> <span class="stars">${stars(k.grade)}</span><br><small>${esc(T.cats.breeds[k.breed].name_ko)}</small></div>${btn(`판매 ${cost(K().kitten.sell.currency, K().kitten.sell.value)}`, 'kitSell', { k: k.uid }, 'ghost')}
        <div class="chips">${cushions.map(c => btn(`쿠션(${c.x},${c.y})에 올리기`, 'kitPlace', { k: k.uid, uid: c.uid }, 'sub')).join('') || '<small>빈 새끼 쿠션이 없어요</small>'}</div></div>`;
    }
    return h + '</div>';
  };

  // ---------- 가구 창 ----------
  EXT.furn = (f, d) => {
    const t = now(), P = S.P;
    switch (d.kind) {
      case 'landmark': {
        const lm = f.lm;
        let h = `<p class="status">남은 선물 ${lm.left} / ${d.count}번 · ${lm.left <= 0 ? '선물이 끝났어요' : t >= lm.readyAt ? '선물이 준비됐어요!' : timeLeft(lm.readyAt - t) + ' 뒤'}</p>`;
        h += `<p class="sub">한 번에 ${d.reward.map(r => cost(r.currency, r.value)).join(' · ')}</p>`;
        if (lm.left > 0 && t >= lm.readyAt) h += `<div class="btns">${btn('받기', 'lmReward', { uid: f.uid })}</div>`;
        return h + '<p class="sub">랜드마크 보상은 내 카페에서만 받아요.</p>';
      }
      case 'giftbox': return '<p class="status">내 카페에서는 눌러 보기만 해요. 친구 카페의 선물상자를 받을 수 있어요.</p>';
      case 'cushion': {
        const k = f.kitten, KT = K().kitten;
        if (!k) {
          let h = '<p class="status">비어 있어요. 보관함의 새끼를 올려요.</p><div class="list">';
          for (const x of P.kittens) h += row(`${esc(x.name)} ${stars(x.grade)}`, esc(T.cats.breeds[x.breed].name_ko), btn('올리기', 'kitPlace', { k: x.uid, uid: f.uid }));
          return h + '</div>';
        }
        let h = `<div class="catdetail"><img class="big" src="${catPortrait(k, 80)}" alt=""><div class="grow"><div class="name">${esc(k.name)} <span class="stars">${stars(k.grade)}</span></div><small>성장 ${k.step} / ${KT.grow_steps}</small></div></div><div class="btns">`;
        if (k.phase === 'grown') h += btn('어른 고양이로', 'kitAdult', { uid: f.uid });
        else if (k.phase === 'eating') h += t >= k.until ? btn('밥 다 먹음', 'kitFeedEnd', { uid: f.uid }) : `<span class="sub">${timeLeft(k.until - t)} 남음</span>${btn(`즉시 성장 ${cost('bangul', R.instantCost(T, 'kitten', k.until - t))}`, 'kitInstant', { uid: f.uid }, 'ghost')}`;
        else { const g = KT.grow_cost[k.step]; h += btn(`밥 주기 ${cost(KT.feed.currency, KT.feed.value)}${g && g.value ? ` + ${cost(g.currency, g.value)}` : ''}`, 'kitFeed', { uid: f.uid }); }
        return h + '</div>';
      }
      case 'bowl': return renderBowl(f, d);
      case 'quizbox': {
        const b = P.furniture.find(x => x.bowl);
        return `<p class="status">길고양이가 밥을 다 먹으면 여기서 간식 퀴즈가 열려요.</p>${b ? `<div class="btns">${btn('밥그릇 보기', 'openFurnUid', { uid: b.uid })}</div>` : '<p class="sub">길고양이 밥그릇이 있어야 해요.</p>'}`;
      }
      case 'truck_sign': return renderTruck();
      default: return '';
    }
  };

  // ---------- 고양이 창 추가 ----------
  EXT.cat = c => {
    const P = S.P, t = now();
    let h = '<div class="btns">';
    if (c.state === 'free' || c.state === 'rest') h += btn('💞 교배 요청', 'breedPick', { uid: c.uid }, 'ghost', c.breedLeft <= 0);
    if (P.floorsOpen > 1 && (c.state === 'free' || c.state === 'sick')) for (let fl = 1; fl <= P.floorsOpen; fl++) if ((c.floor || 1) !== fl) h += btn(`${fl}층으로`, 'catFloor', { uid: c.uid, f: fl }, 'ghost');
    if (c.state === 'runaway') h += btn(`🤝 친구에게 찾아 달라기 (오늘 ${P.runawayHelps.n}/${T.social.runaway_help_daily})`, 'runHelp', { uid: c.uid }, 'sub', !!c.runawayHelpAt);
    if (!R.hiddenFeature(T, 'seller') && P.seller.phase === 'stay' && (c.state === 'free' || c.state === 'rest' || c.state === 'hotel')) h += btn('💼 판매원에게 보내기', 'goSeller', {}, 'ghost');
    h += '</div>';
    // 코스튬
    const CS = K().costume;
    if (c.costume == null) { if (!R.hiddenFeature(T, 'costume')) h += `<div class="rowcard slot"><div class="grow"><b>🧥 코스튬</b><br><small>입히면 태우기를 할 수 있어요</small></div><div class="chips">${CS.list.map(x => btn(`${esc(x.name)} ${cost(CS.shop.currency, CS.shop.value)}`, 'cosBuy', { uid: c.uid, i: x.index }, 'sub', !has(CS.shop.currency, CS.shop.value))).join('')}</div></div>`; }
    else {
      const cs = CS.list.find(x => x.index === c.costume), sk = CS.skills.find(x => x.index === c.costume);
      let r = '';
      if (c.state === 'burning') r = t >= c.burnUntil ? btn('태우기 끝', 'cosEnd', { uid: c.uid }) : btn(`즉시 ${cost('bangul', R.instantCost(T, 'burn', c.burnUntil - t))}`, 'cosInstant', { uid: c.uid }, 'ghost');
      else if (c.state === 'free' || c.state === 'rest') r = btn(`태우기 ${timeLeft(CS.burn_sec * 1000)}`, 'cosBurn', { uid: c.uid });
      h += row(`🧥 ${esc(cs.name)}`, `${c.state === 'burning' ? `태우는 중 ${t < c.burnUntil ? timeLeft(c.burnUntil - t) + ' 남음' : '끝!'} · 친구 도움 ${c.costumeGauge || 0}/${T.social.costume_help_max} · ` : ''}스킬 ${esc(sk?.name || '')}: 태우기가 끝나면 남기는 상한 — 건강 ${sk?.health_left} · 포만 ${sk?.satiety_left} · 친밀 ${sk?.intimacy_left} (하나라도 넘으면 셋 다 상한으로 맞춰요)`, r);
    }
    // 승급·환생
    if (c.lv >= maxLv()) {
      const PR = K().promote, rate = PR.rate_by_grade[c.grade];
      h += row('⬆️ 승급', rate != null ? `성공 확률 ${Math.round(rate * 100)}% · 실패해도 비용은 써요` : '가장 높은 등급이에요', rate != null ? btn(cost(PR.cost.currency, PR.cost.value), 'promote', { uid: c.uid }, '', !has(PR.cost.currency, PR.cost.value)) : '');
    }
    const RB = K().rebirth.potion;
    h += row('🧪 환생 포션', `가진 것 ${c.rebirthPotion}개 · 최고 레벨에서 Lv 1로 돌아가요`, btn(`사기 ${cost(RB.currency, RB.value)}`, 'potion', { uid: c.uid }, 'ghost', !has(RB.currency, RB.value)) + (c.lv >= maxLv() && c.rebirthPotion > 0 ? btn('환생', 'rebirth', { uid: c.uid }) : ''));
    return h;
  };

  // ---------- 창 ----------
  Object.assign(OPEN, {
    quest: () => openSheet('퀘스트', renderQuest),
    breed: () => openSheet('교배·새끼', renderBreed),
    seller: () => openSheet('고양이 판매원', renderSeller),
    costume: () => openSheet('코스튬', renderCostume),
    walls: () => openSheet('벽 꾸미기', renderWalls),
    profile: () => openSheet('프로필', renderProfile, false),
  });

  // ---------- 행동 ----------
  Object.assign(ACT, {
    tutSkip: () => act('tutorial/skip', {}, '튜토리얼을 건너뛰었어요'),
    goQuest: () => OPEN.quest(), goBreed: () => { breedCat = null; breedFid = null; OPEN.breed(); }, goSeller: () => OPEN.seller(), goCostume: () => OPEN.costume(),
    goWalls: () => OPEN.walls(), goProfile: () => OPEN.profile(),
    goGuide: async () => { closeSheet(); await enterMode('guide'); refit(); updateHud(); toast('가게 앞: 보기만 할 수 있어요'); },
    bgmToggle: () => { setBgm(!soundOpt().bgm); },
    sfxToggle: () => { setSfx(!soundOpt().sfx); },
    replayOpening: () => { closeSheet(); window.__intro?.opening(); },
    floorOpen: d => act('floor/open', { floor: +d.f }, `${d.f}층을 열었어요!`),
    floorNext: () => floorNext(),
    wallPick: d => { wallPick = d.id; },
    wallBuy: d => act('wall/buy', { id: d.id, face: d.face, pos: +d.pos }, '벽에 걸었어요', () => { wallPick = null; }),
    wallMove: d => act('wall/move', { uid: +d.uid, face: d.face, pos: +d.pos }, '옮겼어요', () => { wallMoving = null; }),
    wallMovePick: d => { wallMoving = +d.uid; },
    wallSell: d => act('wall/sell', { uid: +d.uid }, null, r => notify(`판매 ${cost(r.data.currency, r.data.value)}`)),
    kitSell: d => act('kitten/sell', { kitten: +d.k }, null, r => notify(`새끼를 보냈어요 ${cost(r.data.currency, r.data.value)}`)),
    kitPlace: d => act('kitten/place', { kitten: +d.k, uid: +d.uid }, '새끼를 쿠션에 올렸어요 🍼', () => snd.kitten()),
    kitFeed: d => act('kitten/feed', { uid: +d.uid }, '냠냠, 밥을 먹어요'),
    kitFeedEnd: d => act('kitten/feed_end', { uid: +d.uid }, '쑥 자랐어요'),
    kitInstant: d => act('kitten/instant', { uid: +d.uid }, '바로 자랐어요'),
    kitAdult: d => act('kitten/adult', { uid: +d.uid }, null, r => { closeSheet(); notify(`🎉 ${josa(r.data.cat.name, '이/가')} 어른 고양이가 됐어요!`, null, 'meow'); }),
    lmReward: d => act('landmark/reward', { uid: +d.uid }, null, r => { snd.giftbox(); notify(`🎁 ${r.data.values.map(v => cost(v.currency, v.value)).join(' ')} · 남은 ${r.data.left}번`); }),
    bowlFill: d => act('bowl/fill', { uid: +d.uid }, '밥을 채웠어요. 길고양이가 올 거예요', () => snd.stray()),
    quizStart: d => act('quiz/start', { uid: +d.uid }, '간식 퀴즈 시작! 원하는 간식을 골라요'),
    quizHint: d => act('quiz/hint', { uid: +d.uid }, '힌트: 아닌 간식 하나를 지웠어요'),
    quizAnswer: d => act('quiz/answer', { uid: +d.uid, snack: d.s }, null, r => {
      if (r.data.success) { snd.stray(); notify(`🎉 정답! ${josa(r.data.cat.name, '이/가')} 카페 식구가 됐어요`, null, 'meow'); }
      else notify(`아쉬워요… 행운 상자 ${cost(r.data.box.currency, r.data.box.value)}`);
    }),
    quizTimeout: d => act('quiz/timeout', { uid: +d.uid }, '길고양이가 떠났어요'),
    bowlClean: d => act('bowl/clean_start', { uid: +d.uid }, '밥그릇을 닦기 시작했어요', () => snd.cleanBubble()),
    bowlCleanInstant: d => act('bowl/clean_instant', { uid: +d.uid }, '바로 닦았어요'),
    bowlCleanEnd: d => act('bowl/clean_end', { uid: +d.uid }, '깨끗해졌어요'),
    bowlUp: d => act('bowl/levelup', { uid: +d.uid }, null, r => notify(`밥그릇 Lv ${r.data.lv}!`, null, 'level')),
    openFurnUid: d => { const f = S.P.furniture.find(x => x.uid === +d.uid); if (f) window.__openFurn?.(f); },
    truckFill: d => act('truck/fill', { n: +d.n }, null, r => notify(`트럭을 채웠어요 (${r.data.filled})`)),
    truckDone: () => act('truck/complete', {}, null, r => { snd.get(); notify(`🚚 고마워요! ${cost(r.data.reward.currency, r.data.reward.value)}`); }),
    truckInstant: () => act('truck/cool_instant', {}, '트럭이 곧 와요'),
    truckHelp: () => act('truck/help_reward', {}, null, r => notify(`도움 보상 ${cost(r.data.currency, r.data.value)}`)),
    breedPick: d => { breedCat = +d.uid; breedFid = null; OPEN.breed(); },
    breedCat: d => { breedCat = +d.uid; },
    breedFid: async d => { breedFid = d.fid; const r = await api('friend/visit', { fid: d.fid }); breedCats = r.ok ? r.data.cafe.cats : []; },
    breedGo: d => act('breed/request', { cat: breedCat, fid: breedFid, partner: +d.p }, '💞 교배 요청을 보냈어요', () => { breedCat = null; breedFid = null; }),
    breedDone: d => act('breed/done', { id: +d.id }, null, () => { snd.kitten(); notify('🍼 새끼가 태어났어요! 보관함 → 새끼', null, 'meow'); }),
    catFloor: d => act('cat/floor', { cat: +d.uid, floor: +d.f }, `${d.f}층으로 옮겼어요`),
    runHelp: d => act('runaway/help_req', { cat: +d.uid }, '친구들이 찾아 나섰어요'),
    sellerSell: d => { if (sellArm !== +d.uid) { sellArm = +d.uid; return; } sellArm = null; return act('seller/sell', { cat: +d.uid }, null, r => { snd.pay(); notify(`판매원에게 보냈어요 ${cost(r.data.price.currency, r.data.price.value)}`); }); },
    sellerRefresh: () => act('seller/refresh', {}, '판매원 일정을 다시 확인했어요'),
    cosBuy: d => act('costume/buy', { cat: +d.uid, index: +d.i }, '코스튬을 입혔어요 🧥'),
    cosBurn: d => act('costume/burn_start', { cat: +d.uid }, '🔥 태우기 시작'),
    cosEnd: d => act('costume/burn_end', { cat: +d.uid }, null, r => { snd.boxesDrop(); const x = r.data; notify(`코스튬 상자를 얻었어요!${x.capped ? ` 스킬 상한으로 맞춤: 건강 ${x.health} · 포만 ${x.satiety} · 친밀 ${x.intimacy}` : ''}`); }),
    cosInstant: d => act('costume/burn_instant', { cat: +d.uid }, '바로 끝났어요'),
    cosOpen: () => act('costume/box_open', {}, null, r => { snd.boxesOpen(); notify(`상자에서 ${cost(r.data.reward.currency, r.data.reward.value)}`); }),
    promote: d => act('cat/promote', { cat: +d.uid }, null, r => {
      if (r.data.success) { snd.catLevelUp(); showGrowth('승급 성공!', `등급 ${stars(r.data.grade)}`, 'ok'); }
      else showGrowth('승급 실패', '다음에 다시 해 봐요', 'fail');
    }),
    potion: d => act('shop/potion', { cat: +d.uid }, '환생 포션을 샀어요'),
    rebirth: d => act('cat/rebirth', { cat: +d.uid }, null, () => showGrowth('환생!', 'Lv 1부터 다시 시작해요', 'rebirth')),
    qTab: d => { questTab = d.tab; },
    qReward: d => act(d.ev ? 'equest/reward' : 'quest/reward', { id: d.id }, null, r => { if (r.data.stageClear) snd.questClear(); else snd.questReward(); notify(`💰 +${r.data.gold} ⭐ +${r.data.exp}${r.data.stageClear ? ' · 단계 완료!' : ''}`); }),
    qSkip: d => act(d.ev ? 'equest/skip' : 'quest/skip', { id: d.id }, '건너뛰었어요. 보상을 받으세요'),
    qGo: d => { closeSheet(); OPEN[d.go]?.(); },
    chReward: d => act(d.daily ? 'dchallenge/reward' : 'challenge/reward', {}, null, r => { snd.questReward(); notify(`챌린지 보상 ${cost(r.data.reward.currency, r.data.reward.value)}`); }),
    bCell: d => act('bingo/cell', { i: +d.i }, null, r => notify(`빙고 칸 ${cost(r.data.reward.currency, r.data.reward.value)}`)),
    bLine: d => act('bingo/line', { line: +d.l }, null, r => { snd.questClear(); notify(`빙고! ${cost(r.data.reward.currency, r.data.reward.value)}`); }),
    bRefresh: () => act('bingo/refresh', {}, '새 빙고 판'),
    saveIntro: () => act('account/intro', { intro: $('#introP').value }, '소개를 바꿨어요'),
  });

  // 층 버튼
  const fb = $('#floorBtn');
  if (fb) fb.addEventListener('click', () => floorNext());
  setInterval(() => { if (fb && S.P) { fb.classList.toggle('hidden', !(S.P.floorsOpen > 1) || W.mode !== 'my'); fb.textContent = `${S.P.curFloor || 1}F`; } }, 400);
}

async function floorNext() {
  const P = S.P, next = (P.curFloor || 1) % P.floorsOpen + 1;
  const r = await act('floor/change', { floor: next }, `${next}층`);
  if (r.ok) { await enterMode('my'); refit(); updateHud(); }
}

// 성장 연출 (M06): 레벨업·승급 성공·승급 실패·환생이 각각 따로
function showGrowth(title, sub, kind) {
  const el = document.createElement('div');
  el.className = `growth ${kind}`;
  el.innerHTML = `<div class="gbox"><div class="gicon">${kind === 'ok' ? '🌟' : kind === 'fail' ? '💧' : '🔄'}</div><b>${esc(title)}</b><small>${esc(sub)}</small><button>닫기</button></div>`;
  el.querySelector('button').addEventListener('click', () => el.remove());
  document.body.appendChild(el);
}

// ---------- 벽 ----------
let wallPick = null, wallMoving = null;
function wallSlots(ignore = null) {
  const P = S.P, { w, h } = R.floorSize(T, P), fl = P.curFloor || 1, list = [];
  const taken = (face, pos) => P.walls.some(x => x.uid !== ignore && x.face === face && x.pos === pos && (x.floor || 1) === fl);
  for (let i = 0; i < w; i++) if (!taken('R', i)) list.push({ face: 'R', pos: i });
  for (let i = 2; i < h; i++) if (!taken('L', i)) list.push({ face: 'L', pos: i });
  return list;
}
function renderWalls() {
  const P = S.P, fl = P.curFloor || 1, mine = P.walls.filter(x => (x.floor || 1) === fl);
  let h = `<p class="sub">${fl}층 벽 · 왼쪽 벽 앞 두 칸은 문이라 비워요. 새로 걸려면 상점 → 벽.</p><div class="list">`;
  if (!mine.length) h += '<p class="empty">아직 건 것이 없어요</p>';
  for (const x of mine) {
    const d = K().walls.items[x.id];
    h += `<div class="rowcard slot"><div class="grow"><b>${esc(d.name)}</b> <small>${x.face === 'R' ? '오른쪽' : '왼쪽'} 벽 ${x.pos + 1}</small></div>${btn('옮기기', 'wallMovePick', { uid: x.uid }, 'sub')}${btn(`판매 ${cost(d.sell_currency, d.sell_value)}`, 'wallSell', { uid: x.uid }, 'ghost')}
      ${wallMoving === x.uid ? `<div class="chips">${wallSlots(x.uid).map(s => btn(`${s.face === 'R' ? '오른쪽' : '왼쪽'} ${s.pos + 1}`, 'wallMove', { uid: x.uid, face: s.face, pos: s.pos }, 'sub')).join('')}</div>` : ''}</div>`;
  }
  return h + `</div><div class="btns">${btn('상점에서 사기', 'openShop', { tab: 'wall' })}</div>`;
}

// ---------- 밥그릇·퀴즈 ----------
function renderBowl(f, d) {
  const b = f.bowl, t = now(), L = K().bowl_levels.find(l => l.lv === b.lv) || K().bowl_levels[0];
  const next = K().bowl_levels.find(l => l.lv === b.lv + 1);
  let h = `<p class="status">밥그릇 Lv ${b.lv} · 하트 ${'♥'.repeat(b.hearts)}${'♡'.repeat(Math.max(0, L.heart_max - b.hearts))} · 오는 길고양이 ${stars(L.grade_min)}~${stars(L.grade_max)}</p>`;
  const PH = { empty: '비어 있어요', eating: '길고양이가 먹는 중', quiz_wait: '퀴즈를 기다려요', quiz: '간식 퀴즈 중', dirty: '청소가 필요해요', cleaning: '닦는 중' };
  h += `<p class="sub">${PH[b.phase]}${b.until && (b.phase === 'eating' || b.phase === 'cleaning') && t < b.until ? ` · ${timeLeft(b.until - t)} 남음` : ''}${b.helpedBy ? ` · ${esc(b.helpedBy)} 도움` : ''}</p><div class="btns">`;
  if (b.phase === 'empty') h += btn(`밥 채우기 🥫 ${L.food}`, 'bowlFill', { uid: f.uid }, '', (S.P.cur.catfood || 0) < L.food);
  else if (b.phase === 'quiz_wait') h += btn('퀴즈 시작', 'quizStart', { uid: f.uid });
  else if (b.phase === 'dirty') h += btn('청소 시작', 'bowlClean', { uid: f.uid });
  else if (b.phase === 'cleaning') h += t >= b.until ? btn('청소 끝', 'bowlCleanEnd', { uid: f.uid }) : btn(`즉시 ${cost('bangul', R.instantCost(T, 'bowl_clean', b.until - t))}`, 'bowlCleanInstant', { uid: f.uid }, 'ghost');
  h += '</div>';
  if (b.phase === 'quiz' && b.quiz) {
    const q = b.quiz, left = q.until - t;
    h += `<div class="quiz"><p class="status">${stars(q.grade)} 길고양이가 먹고 싶은 간식은? ⏱ ${left > 0 ? timeLeft(left) : '시간 끝'}</p><div class="chips">`;
    h += q.options.map(o => btn(`${item(o).icon} ${esc(item(o).name)}`, 'quizAnswer', { uid: f.uid, s: o }, '', q.hidden.includes(o) || left <= 0)).join('');
    h += `</div><div class="btns">${left > 0 ? btn(`힌트 ${cost(L.hint.currency, L.hint.value)}`, 'quizHint', { uid: f.uid }, 'sub', !has(L.hint.currency, L.hint.value)) : btn('떠나보내기', 'quizTimeout', { uid: f.uid }, 'ghost')}</div></div>`;
  }
  if (next && L.up) h += row(`밥그릇 Lv ${next.lv}로`, `하트 ${L.heart_max}개를 모으면 올릴 수 있어요`, btn(cost(L.up.currency, L.up.value), 'bowlUp', { uid: f.uid }, '', b.hearts < L.heart_max || !has(L.up.currency, L.up.value)));
  void d;
  return h + '<p class="sub">친구가 도우면 먹는 시간이 줄어요.</p>';
}

// ---------- 트럭 ----------
function renderTruck() {
  const P = S.P, tr = P.truck, TR = K().truck, t = now();
  let h = `<p class="status">🚚 ${esc(TR.name)} · ${tr.phase === 'stay' ? `머무는 중 ${timeLeft(tr.until - t)} 남음` : `다음 방문까지 ${timeLeft(tr.until - t)}`}</p>`;
  if (R.cafeLevel(T, P.cur.cafeExp).lv < TR.min_cafe_level) h += `<p class="sub">카페 레벨 ${TR.min_cafe_level}부터 트럭이 와요</p>`;
  if (tr.phase === 'stay') {
    const it = item(tr.need.item), have = P.items[tr.need.item] || 0;
    h += row(`${it.icon} ${esc(it.name)} ${tr.filled} / ${tr.need.count}`, `가진 것 ${have}`, tr.filled >= tr.need.count ? btn(`완료 ${cost(TR.reward.currency, TR.reward.value)}`, 'truckDone') : btn('하나 채우기', 'truckFill', { n: 1 }, 'sub', have < 1) + btn('모두 채우기', 'truckFill', { n: 99 }, '', have < 1));
  } else h += `<div class="btns">${btn(`즉시 부르기 ${cost('bangul', R.instantCost(T, 'truck_cool', tr.until - t))}`, 'truckInstant', {}, 'ghost')}</div>`;
  if (tr.helpPending) h += row(`🤝 친구 트럭을 ${tr.helpPending}번 도왔어요`, '', btn(`도움 보상 ${cost(TR.help_reward.currency, TR.help_reward.value * tr.helpPending)}`, 'truckHelp'));
  return h + '<p class="sub">친구 카페의 트럭 간판을 누르면 내 간식으로 채워 줄 수 있어요.</p>';
}

// ---------- 교배 ----------
let breedCat = null, breedFid = null, breedCats = [];
function renderBreed() {
  const P = S.P, t = now();
  let h = '';
  if (P.breeds.length) {
    h += '<h4>기다리는 중</h4><div class="list">';
    for (const b of P.breeds) { const c = P.cats.find(x => x.uid === b.cat); h += row(`${esc(c?.name || '?')} 💞`, t >= b.endAt ? '끝났어요!' : timeLeft(b.endAt - t) + ' 남음', t >= b.endAt ? btn('새끼 맞이하기', 'breedDone', { id: b.id }) : ''); }
    h += '</div>';
  }
  h += `<h4>교배 요청 (친구에게)</h4><p class="sub">대기 ${timeLeft(T.social.breed_wait_sec * 1000)} · 새끼는 보관함 → 새끼로 와요 · 새끼 쿠션에서 키워요</p>`;
  const mine = P.cats.filter(c => (c.state === 'free' || c.state === 'rest') && c.breedLeft > 0);
  h += `<div class="chips">${mine.map(c => btn(`${esc(c.name)} (남은 ${c.breedLeft})`, 'breedCat', { uid: c.uid }, breedCat === c.uid ? '' : 'sub')).join('') || '<small>교배할 수 있는 고양이가 없어요</small>'}</div>`;
  if (breedCat) {
    h += `<div class="chips">${['n1', 'n2'].map(fid => btn(P.neighbors?.find?.(n => n.fid === fid)?.nick || (fid === 'n1' ? '별이네' : '호두네'), 'breedFid', { fid }, breedFid === fid ? '' : 'sub')).join('')}</div>`;
    if (breedFid) h += `<div class="list">${breedCats.map(c => `<div class="rowcard"><img src="${catPortrait(c, 40)}" alt=""><div class="grow"><b>${esc(c.name)}</b> <span class="stars">${stars(c.grade)}</span><br><small>${esc(T.cats.breeds[c.breed].name_ko)}</small></div>${btn('요청', 'breedGo', { p: c.uid })}</div>`).join('')}</div>`;
  }
  return h;
}

// ---------- 판매원 ----------
let sellArm = null;
function renderSeller() {
  const P = S.P, s = P.seller, SE = K().seller, t = now();
  let h = `<p class="status">${s.phase === 'stay' ? `💼 판매원이 와 있어요 · ${timeLeft(s.until - t)} 뒤 떠나요` : `다음 방문까지 ${timeLeft(s.until - t)}`} · 지금까지 ${P.sellCount}마리 보냄</p>
    <p class="sub">카페 레벨 ${SE.min_cafe_level}부터 · 알림 시각 ${SE.notify_hours.map(x => x + '시').join(', ')} · 최고 레벨 고양이는 방울 가격이에요</p>`;
  if (s.phase === 'stay') {
    h += '<div class="list">';
    for (const c of P.cats.filter(c => c.state === 'free' || c.state === 'rest' || c.state === 'hotel')) {
      const pr = (c.lv >= maxLv() ? SE.max_lv_price_by_grade : SE.price_by_grade)[c.grade];
      h += `<div class="rowcard"><img src="${catPortrait(c, 40)}" alt=""><div class="grow"><b>${esc(c.name)}</b> <span class="lv">Lv ${c.lv}</span> <span class="stars">${stars(c.grade)}</span></div>${btn(sellArm === c.uid ? '정말 보낼까요?' : cost(pr.currency, pr.value), 'sellerSell', { uid: c.uid }, sellArm === c.uid ? '' : 'ghost')}</div>`;
    }
    h += '</div>';
  }
  return h + `<div class="btns">${btn('새로고침', 'sellerRefresh', {}, 'ghost')}</div>`;
}

// ---------- 코스튬 ----------
function renderCostume() {
  const P = S.P, t = now();
  let h = row(`📦 코스튬 상자 ${P.costumeBox}개`, '태우기가 끝나면 생겨요', btn('열기', 'cosOpen', {}, '', P.costumeBox < 1));
  h += `<p class="sub">친구 선물 받은 수 ${P.costumeGiftTotal}/${T.social.costume_gift_limit} (고양이마다 ${T.social.costume_gift_max}까지)</p><div class="list">`;
  const list = P.cats.filter(c => c.costume != null);
  if (!list.length) h += '<p class="empty">코스튬을 입은 고양이가 없어요. 고양이 창에서 입힐 수 있어요.</p>';
  for (const c of list) h += `<div class="rowcard" data-act="openCat" data-uid="${c.uid}"><img src="${catPortrait(c, 40)}" alt=""><div class="grow"><b>${esc(c.name)}</b> · ${esc(K().costume.list.find(x => x.index === c.costume)?.name || '')}<br><small>${c.state === 'burning' ? (t < c.burnUntil ? `태우는 중 ${timeLeft(c.burnUntil - t)}` : '끝! 고양이 창에서 받아요') : R.CAT_STATES[c.state]}</small></div></div>`;
  return h + '</div>';
}
ACT.openCat = ACT.openCat || (d => openCat(+d.uid));

// ---------- 퀘스트·챌린지·빙고 ----------
let questTab = 'q';
function missionRows(list, state, ev) {
  const P = S.P;
  return list.map(m => {
    const done = state.done.includes(m.id), p = Math.min(m.need, Math.max(0, (P.counters[m.type] || 0) - (state.base[m.id] || 0)));
    const right = done ? '<span class="ok">받음</span>' : p >= m.need ? btn(`받기 💰${m.gold}`, 'qReward', { id: m.id, ev: ev ? 1 : '' }) : btn('바로가기', 'qGo', { go: m.shortcut }, 'ghost') + btn(`건너뛰기 🔔${m.skip_bangul}`, 'qSkip', { id: m.id, ev: ev ? 1 : '' }, 'ghost', !has('bangul', m.skip_bangul));
    return row(`${esc(m.name)} ${p}/${m.need}`, esc(m.tip), right);
  }).join('');
}
function chalRow(list, s, daily) {
  const P = S.P, m = list[s.idx];
  if (!m) return `<p class="empty">${daily ? '오늘 챌린지를 다 했어요' : '챌린지를 다 했어요'}</p>`;
  const p = Math.min(m.need, (P.counters[m.type] || 0) - s.base);
  return row(`${esc(K().challenge_types[m.type] || m.type)} ${p}/${m.need}`, `${s.idx + 1}/${list.length}번째 · 보상 ${cost(m.reward.currency, m.reward.value)}`, btn('받기', 'chReward', { daily: daily ? 1 : '' }, '', p < m.need));
}
function renderQuest() {
  const P = S.P, tabs = [['q', '퀘스트'], ['e', '기간 한정'], ['c', '챌린지'], ['b', '빙고']];
  let h = `<div class="tabs">${tabs.map(([k, n]) => `<button class="${questTab === k ? 'on' : ''}" data-act="qTab" data-tab="${k}">${n}</button>`).join('')}</div>`;
  if (questTab === 'q') {
    const st = K().quests[P.quest.stage];
    h += st ? `<h4>${P.quest.stage + 1}단계 · ${esc(st.name)}</h4><div class="list">${missionRows(st.missions, P.quest, false)}</div>` : '<p class="empty">모든 퀘스트를 마쳤어요</p>';
  } else if (questTab === 'e') {
    h += `<h4>${esc(K().event_quests.name)}</h4><div class="list">${missionRows(K().event_quests.missions, P.equest, true)}</div>`;
  } else if (questTab === 'c') {
    h += `<h4>챌린지</h4>${chalRow(K().challenge, P.chal, false)}<h4>일일 챌린지</h4>${chalRow(K().daily_challenge, P.dchal, true)}`;
  } else {
    const B = P.bingo;
    h += '<div class="bingo">';
    B.cells.forEach((c, i) => {
      const p = Math.min(c.need, (P.counters[c.type] || 0) - c.base);
      h += `<div class="bcell ${c.claimed ? 'on' : ''}"><b>${esc(c.name)}</b><small>${p}/${c.need}</small>${c.claimed ? '✔' : btn('받기', 'bCell', { i }, 'sub', p < c.need)}</div>`;
    });
    h += '</div>';
    const LN = ['1줄', '2줄', '3줄', '왼쪽 세로', '가운데 세로', '오른쪽 세로', '대각선 ↘', '대각선 ↙'];
    const LI = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const ready = LI.map((l, i) => i).filter(i => !B.lines.includes(i) && LI[i].every(j => B.cells[j].claimed));
    h += `<div class="chips">${ready.map(i => btn(`${LN[i]} 빙고 받기`, 'bLine', { l: i })).join('')}</div>`;
    h += `<div class="btns">${btn(`판 새로고침 ${cost(K().bingo.refresh.currency, K().bingo.refresh.value)}`, 'bRefresh', {}, 'ghost')}</div>`;
  }
  return h;
}

// ---------- 프로필 (A05) ----------
function renderProfile() {
  const a = S.P.account;
  if (!a) return '<p class="empty">계정이 없어요</p>';
  return `<p class="status">${esc(a.nick)}</p><div class="rename"><input id="introP" placeholder="소개 문구" value="${esc(a.intro || '')}"><button class="ghost" data-act="saveIntro">소개 바꾸기</button></div><p class="sub">닉네임 규칙은 소개 문구에 쓰지 않아요.</p>`;
}
