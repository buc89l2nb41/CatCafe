// 손그림을 화면에 붙입니다. 파일이 없거나 아직 안 열렸으면 false 를 돌려 주고, 그때는 코드 그림을 그대로 씁니다.
// 그림은 game/art (tools/art-build.ps1 이 inbox/art 원본을 정리해 만듦). 목록과 크기는 game/art/meta.json.

const recs = new Map();
let total = 0, left = 0, started = false, metaDone = false;
let META = {};

export function spritesSettled() { return metaDone && left === 0; }
export function has(key) { return recs.has(key); }
export function meta(key) { return META[key]; }

function measure(im, frames) {
  const fw = Math.max(1, Math.floor(im.width / frames));
  const sc = fw > 360 ? 360 / fw : 1;
  const dw = Math.max(1, Math.round(fw * sc));
  const dh = Math.max(1, Math.round(im.height * sc));
  const c = document.createElement('canvas');
  c.width = dw; c.height = dh;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, fw, im.height, 0, 0, dw, dh);
  const data = g.getImageData(0, 0, dw, dh).data;
  let minX = dw, minY = dh, maxX = 0, maxY = 0, any = false;
  const step = dw > 200 ? 3 : 2;
  for (let y = 0; y < dh; y += step) for (let x = 0; x < dw; x += step) {
    if (data[(y * dw + x) * 4 + 3] > 16) {
      any = true;
      if (x < minX) minX = x; if (y < minY) minY = y;
      if (x > maxX) maxX = x; if (y > maxY) maxY = y;
    }
  }
  if (!any) return { x: 0, y: 0, w: fw, h: im.height };
  const sx = fw / dw, sy = im.height / dh;
  return {
    x: Math.floor(minX * sx), y: Math.floor(minY * sy),
    w: Math.max(1, Math.ceil((maxX - minX + step) * sx)),
    h: Math.max(1, Math.ceil((maxY - minY + step) * sy)),
  };
}

function add(key, m) {
  total++; left++;
  const frames = m.f || 1;
  const im = new Image();
  im.onload = () => { recs.set(key, { im, box: measure(im, frames), frames, m }); left--; };
  im.onerror = () => { left--; };
  im.src = 'art/' + key + '.' + (m.ext || 'png');
}

// 장면 그림(큰 것)은 나중에: 게임 화면에 먼저 쓰는 그림부터 엽니다
export function bootSprites() {
  if (started || typeof Image === 'undefined') return;
  started = true;
  fetch('art/meta.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(list => {
    META = list || {};
    const keys = Object.keys(META).filter(k => !k.startsWith('icon/'));
    const first = keys.filter(k => !k.startsWith('scene/') || k === 'scene/title_art');
    for (const k of first) add(k, META[k]);
    for (const k of keys) if (!first.includes(k)) add(k, META[k]);
    metaDone = true;
  });
}

const tints = new Map();
function tintOf(rec, color) {
  const k = rec.im.src + '|' + color;
  if (tints.has(k)) return tints.get(k);
  const c = document.createElement('canvas');
  c.width = rec.im.width; c.height = rec.im.height;
  const g = c.getContext('2d');
  g.drawImage(rec.im, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(rec.im, 0, 0);
  tints.set(k, c);
  return c;
}

/** 바닥 가운데(ax 0.5, ay 1)에 그립니다. 그렸으면 {dw, dh}, 아니면 null. */
export function blit(ctx, key, x, y, opt = {}) {
  const rec = recs.get(key);
  if (!rec) return null;
  const frames = opt.frames || rec.frames || 1;
  const frame = ((opt.frame || 0) % frames + frames) % frames;
  const im = opt.tint ? tintOf(rec, opt.tint) : rec.im;
  const fw = rec.im.width / frames;
  let sx, sy, sw, sh;
  if (opt.full) { sx = frame * fw; sy = 0; sw = fw; sh = rec.im.height; }
  else { const b = rec.box; sx = frame * fw + b.x; sy = b.y; sw = b.w; sh = b.h; }
  if (!(sw > 0) || !(sh > 0)) return null;
  let dw = opt.dw, dh = opt.dh;
  if (dw == null && dh == null) dh = sh;
  if (dw == null) dw = dh * (sw / sh);
  if (dh == null) dh = dw * (sh / sw);
  if (opt.maxH && dh > opt.maxH) { dw *= opt.maxH / dh; dh = opt.maxH; }
  const ax = opt.ax ?? 0.5, ay = opt.ay ?? 1;
  ctx.save();
  ctx.translate(x + (opt.ox || 0), y + (opt.oy || 0));
  if (opt.flip) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, sx, sy, sw, sh, -dw * ax, -dh * ay, dw, dh);
  ctx.restore();
  return { dw, dh };
}

export function cover(ctx, key, w, h) {
  const rec = recs.get(key);
  if (!rec) return false;
  const im = rec.im;
  const s = Math.max(w / im.width, h / im.height);
  const dw = im.width * s, dh = im.height * s;
  ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return true;
}

const FUR = { white: '#f7f3eb', black: '#35302f', cheese: '#f2a55a', blue: '#9ca7b3', cream: '#f2dcb6', choco: '#8c6045' };

function catLayer(ctx, key, x, y, dh, opt) {
  return blit(ctx, key, x, y, { full: true, dh, frames: opt.frames, frame: opt.frame, flip: opt.flip, tint: opt.tint, dw: opt.dw });
}

/** 몸 위에 무늬와 얼굴을 같은 칸에 겹칩니다. 몸 그림이 없으면 false.
 *  걷기·달리기 그림은 앉은 그림과 화풍이 달라(가는 선, 거의 같은 4칸) 쓰지 않고,
 *  앉은 그림 한 장을 깡충 뛰기·기울이기·숨쉬기로 움직입니다. 잠은 잠 그림. */
export function paintCat(ctx, c, o) {
  const kitten = !!o.kitten;
  const pose = o.pose || 'sit';
  const sleeping = !!o.sleep && pose !== 'walk' && pose !== 'run' && !kitten && recs.has('cat/cat_sleep_body');
  const set = kitten && recs.has('cat/kitten_sit_body') ? 'kitten_sit' : sleeping ? 'cat_sleep' : 'cat_sit';
  const bodyKey = `cat/${set}_body`;
  if (!recs.has(bodyKey)) return false;
  const t = o.t || 0, sc = (o.scale || 1) * (kitten && set === 'cat_sit' ? 0.7 : 1);
  const dh = (sleeping ? 29 : kitten ? 33 : 40) * sc; // 바닥에서 잘 보이게 조금 키움 (36→40)
  // 움직임
  let hop = 0, rot = 0, sy = 1, sx = 1;
  if (pose === 'walk' || pose === 'run') {
    const f = pose === 'run' ? 3.4 : 2.4, ph = (t * f) % 1;          // 한 번 뛰는 동안 0→1
    hop = Math.sin(ph * Math.PI) * (pose === 'run' ? 5 : 3.5) * sc;
    const land = ph < 0.12 ? 1 - ph / 0.12 : ph > 0.9 ? (ph - 0.9) / 0.1 : 0; // 땅에 닿을 때 살짝 납작
    sy = 1 - land * 0.07; sx = 1 + land * 0.05;
    rot = -0.06;                                                       // 가는 쪽으로 살짝 숙임
  } else if (pose === 'paw') {
    rot = Math.sin(t * 7) * 0.09; hop = Math.abs(Math.sin(t * 7)) * 1.5 * sc;
  } else {
    sy = 1 + Math.sin(t * 2.1) * (sleeping ? 0.025 : 0.015);           // 숨쉬기
  }
  const face = (o.blink || o.sleep) ? 'face_closed' : 'face';
  const faceKey = `cat/${set}_${face}`;
  const mark = c.pattern && c.pattern !== 'solid' ? `cat/${set}_${c.pattern}` : null;
  const tint = c.color && c.color !== 'white' ? FUR[c.color] : null;
  if (!o.seated) { // 발밑 그림자: 나무 바닥과 구분되게 (뛰면 작아짐)
    const k = 1 - Math.min(0.35, hop / 14);
    ctx.save(); ctx.fillStyle = `rgba(60,35,20,${0.26 * k})`; ctx.beginPath(); ctx.ellipse(o.x || 0, (o.y || 0) + 1, (sleeping ? 14 : 11) * sc * k, 3.8 * sc * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.save();
  // 그림은 왼쪽을 보고 있음. 세상에서 flip=true 는 '왼쪽으로 감'이라, 그림은 반대로 뒤집음
  const dir = o.flip ? 1 : -1;
  ctx.translate(o.x || 0, (o.y || 0) - hop);
  ctx.rotate(rot * dir * -1);
  ctx.scale(dir * sx, sy);
  const placed = catLayer(ctx, bodyKey, 0, 0, dh, { tint });
  if (!placed) { ctx.restore(); return false; }
  if (mark && recs.has(mark)) { // 무늬는 반투명하게 겹쳐 몸의 명암이 보이게
    const a = ctx.globalAlpha; ctx.globalAlpha = a * (c.color === 'black' ? 0.25 : 0.5);
    catLayer(ctx, mark, 0, 0, dh, { dw: placed.dw });
    ctx.globalAlpha = a;
  }
  if (recs.has(faceKey)) catLayer(ctx, faceKey, 0, 0, dh, { dw: placed.dw });
  const cos = c.costume === 1 ? 'cat/costume_bee' : c.costume === 0 ? 'cat/costume_fox' : null;
  if (cos && recs.has(cos) && !sleeping) blit(ctx, cos, 0, -dh * 0.4, { dh: dh * 0.5, ax: 0.5, ay: 0.5 });
  ctx.restore();
  if (c.state === 'burning' && recs.has('cat/costume_burn')) blit(ctx, 'cat/costume_burn', (o.x || 0) + 8, (o.y || 0) - dh - 2, { dh: 16, ax: 0.5, ay: 1 });
  return true;
}

// 손그림 가구 위에 고양이가 앉는 높이(px, 칸 가운데에서 위로)와 옆 위치. 그림을 재서 정한 값 (FW 폭 기준)
const SEAT_ART = {
  table_round: [{ h: 17, dx: 0 }], table_round2: [{ h: 40, dx: 0 }],
  sofa_one: [{ h: 25, dx: 0 }], bed_basket: [{ h: 22, dx: 0 }], wheel: [{ h: 9, dx: 0 }],
  tower_basic: [{ h: 16, dx: 13 }, { h: 49, dx: -15 }, { h: 80, dx: -3 }],
};
export function seatArt(id, slot = 0) {
  const s = SEAT_ART[id];
  if (!s || !recs.has('furniture/' + id)) return null;
  return s[slot] || s[0];
}

const FW = {
  chair: 28, mouse_toy: 30, kitten_cushion: 42, stray_bowl: 36, quiz_box: 46,
  plant: 48, grass_pot: 34, lamp: 40, radio: 50, tank: 48, mobile: 46,
  giftbox: 42, catbox: 54, table_round: 60, table_round2: 62,
  counter_wood: 66, snack_cart: 60, snack_cart2: 60, sofa_one: 56,
  bed_basket: 72, tower_basic: 74, wheel: 72, oven_brick: 76, oven_brick2: 90,
  dryer_bamboo: 74, landmark_well: 80, shelf: 66, truck_sign: 58,
};

function furnKey(id, def, st) {
  if (!id) {
    if (def?.kind === 'chair') id = 'chair';
    else if (def?.kind === 'counter') id = 'counter_wood';
    else return null;
  }
  const alt = [];
  if (id === 'snack_cart' || id === 'snack_cart2') {
    if (st.expired) alt.push(id + '_old');
    else if (!st.stock) alt.push(id + '_empty');
    else if (st.unit && st.stock < st.unit) alt.push(id + '_half');
  }
  if ((id === 'oven_brick' || id === 'oven_brick2') && st.cooking) alt.push(id + '_on');
  if (id === 'dryer_bamboo' && st.cooking) alt.push(id + '_on');
  if (id === 'grass_pot') {
    if ((st.progress || 0) >= 1) alt.push('grass_pot_grown');
    else if (st.growing || st.progress > 0) alt.push('grass_pot_sprout');
  }
  if (id === 'bed_basket' && st.dirty) alt.push('bed_basket_dirty');
  if (id === 'landmark_well' && st.ready) alt.push('landmark_well_ready');
  if (id === 'stray_bowl') { if (st.food) alt.push('stray_bowl_full'); else if (st.dirty) alt.push('stray_bowl_dirty'); }
  if (id === 'lamp' && st.lit) alt.push('lamp_on');
  if (id === 'giftbox' && st.grade >= 2) alt.push('giftbox_' + Math.min(3, st.grade | 0));
  for (const name of alt) if (recs.has('furniture/' + name)) return 'furniture/' + name;
  return recs.has('furniture/' + id) ? 'furniture/' + id : null;
}

export function paintFurn(ctx, id, def, cx, cy, st = {}) {
  const key = furnKey(id, def, st);
  if (!key) return false;
  const use = id || (def?.kind === 'chair' ? 'chair' : 'counter_wood');
  const rec = recs.get(key), slab = rec.m && rec.m.slab;
  if (slab && slab[0] > 0) {
    // 바닥판이 그려진 그림: 바닥판을 바닥 한 칸(64×32)에 딱 맞춤. 바닥판 아래 꼭짓점 = 칸 아래 꼭짓점
    const s = 66 / slab[0];
    let dw = rec.box.w * s, dh = rec.box.h * s;
    if (st.maxH && dh > st.maxH) { const k = st.maxH / dh; dw *= k; dh *= k; }
    const ox = (rec.box.w / 2 - (slab[1] - rec.box.x)) * (dw / rec.box.w);
    blit(ctx, key, cx + (st.flip ? -ox : ox), cy + 17 * (dw / (rec.box.w * s)), { dw, dh, flip: !!st.flip });
    return true;
  }
  // 바닥 없이 오려낸 그림: 네모 받침 없이 부드러운 그림자만 깔고 올림
  const sh = ctx.createRadialGradient(cx, cy + 4, 2, cx, cy + 4, 26);
  sh.addColorStop(0, 'rgba(74,58,51,0.28)'); sh.addColorStop(1, 'rgba(74,58,51,0)');
  ctx.save(); ctx.fillStyle = sh; ctx.translate(cx, cy + 4); ctx.scale(1, 0.5); ctx.translate(-cx, -(cy + 4));
  ctx.beginPath(); ctx.arc(cx, cy + 4, 26, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // 그림 아래 가운데 = 칸 앞쪽 가까이
  blit(ctx, key, cx, cy + 10, { dw: FW[use] || FW[id] || 70, flip: !!st.flip, maxH: st.maxH });
  return true;
}

const ROLE = {
  '#4a3a33|#4a3a33|#f2cc8f': 'staff',
  '#b5813f|#81b29a|#fffaf2': 'part',
  '#d9d4cf|#81b29a|#f2cc8f': 'grandma',
  '#6b4a2f|#b388c9|': 'haram',
  '#2c2c3a|#3d5a80|#f2cc8f': 'seller',
  '#9b4d3a|#e07a5f|#fffaf2': 'truck_driver',
};
// 머리 모양은 look.style (short·bob·bun·long·cap). 올림머리·긴 머리·모자는 2차에서 앞모습으로 다시 그림.
// style 이 없으면(직원·이웃 등 옛 모습) 머리색으로 고름
const HAIR ={ '#3b2a22': 'short', '#6b4a2f': 'bob', '#b5813f': 'short', '#2c2c3a': 'bob', '#9b4d3a': 'bob' };

// 손님 얼굴 그림은 회색 얼굴이라 피부색을 곱해서 칠함 (눈·입·볼터치는 그대로 남음)
const faceTints = new Map();
function skinFace(rec, skin) {
  const k = rec.im.src + '|' + skin;
  if (faceTints.has(k)) return faceTints.get(k);
  const c = document.createElement('canvas'); c.width = rec.im.width; c.height = rec.im.height;
  const g = c.getContext('2d');
  g.drawImage(rec.im, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = skin; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(rec.im, 0, 0);
  faceTints.set(k, c); return c;
}
// 손님 몸(회색 한 장)을 머리 쪽은 피부색, 아래는 옷 색으로 칠함
const splitTints = new Map();
// 옷 색을 회색 몸에 곱하면 진한 색(남색 등)은 주름·선이 다 묻혀 덩어리처럼 보임 → 어두운 색일수록 밝게 섞음
function softCloth(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255, t = lum < 0.45 ? 0.42 : 0.12;
  const m = v => Math.round(v + (255 - v) * t);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
function guestTint(rec, skin, cloth, neckRatio = 0.40) {
  const k = rec.im.src + '|' + skin + '|' + cloth + '|' + neckRatio;
  if (splitTints.has(k)) return splitTints.get(k);
  const c = document.createElement('canvas'); c.width = rec.im.width; c.height = rec.im.height;
  const g = c.getContext('2d');
  g.drawImage(rec.im, 0, 0);
  g.globalCompositeOperation = 'multiply';
  cloth = softCloth(cloth);
  const neck = c.height * neckRatio; // 머리와 몸의 경계 (그림마다 머리 자리로 정함)
  g.fillStyle = skin; g.fillRect(0, 0, c.width, neck);
  g.fillStyle = cloth; g.fillRect(0, neck, c.width, c.height - neck);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(rec.im, 0, 0);
  splitTints.set(k, c); return c;
}

export function paintPerson(ctx, look, o) {
  // 손님(style 있음)은 머리색·옷색이 우연히 이웃과 같아도 손님으로 그림.
  // 완성 손님 그림(guest_<char>_stand)이 있으면 직원처럼 한 장 그림을 쓰고, 없으면 마네킹에 머리·얼굴을 겹침
  const charRole = look.char && recs.has(`people/guest_${look.char}_stand`) ? `guest_${look.char}` : null;
  const role = charRole || (look.style ? 'guest' : ROLE[`${look.hair}|${look.cloth}|${look.apron || ''}`] || 'guest');
  const frame = Math.floor((o.t || 0) * 8) % 4;
  let key, frames = 1, layers = false;
  // 마네킹 손님은 걷기 그림이 회색이라 서 있는 그림(머리·얼굴 겹침)을 통통 튀게 씀
  if (charRole && o.sit && recs.has(`people/${role}_sit`)) {
    key = `people/${role}_sit`;
  } else if (o.walk && role !== 'guest' && recs.has(`people/${role}_walk_x4`)) {
    key = `people/${role}_walk_x4`; frames = 4;
  } else if (role === 'guest' && o.sit && recs.has('people/guest_body_sit')) {
    key = 'people/guest_body_sit'; layers = true;
  } else if (role === 'guest' && recs.has('people/guest_body_stand')) {
    key = 'people/guest_body_stand'; layers = true;
  } else if (recs.has(`people/${role}_stand`)) key = `people/${role}_stand`;
  else return false;
  let dh = role === 'guest' ? 52 : 50;
  if (charRole && key.endsWith('_sit')) { // 앉은 그림은 서 있는 그림과 같은 배율로 그려 왔으므로 원본 높이 비율로 줄임
    const st = recs.get(`people/${role}_stand`), si = recs.get(key);
    if (st && si) dh = 50 * si.im.height / st.im.height;
  }
  if (key === 'people/guest_body_sit') { // 앉은 그림은 머리가 크게 그려져 있어 머리 크기를 서 있는 그림에 맞춤
    const st = META['people/guest_body_stand'], si = META[key];
    if (st?.head && si?.head) dh *= (st.head[2] / st.h) / (si.head[2] / si.h);
  }
  // 걷기 4칸은 art-build 가 사람마다 같은 자리(몸 중심·발끝)에 다시 배치해 둠 → 차례대로 돌림 (1초에 6칸)
  // 서 있는 그림(3/4 앞모습)을 사이에 끼우면 옆모습과 번갈아 방향이 번쩍여서 쓰지 않음
  const bob = o.walk && frames === 1 ? Math.abs(Math.sin((o.t || 0) * 9)) * 2 : 0; // 걷기 그림이 없으면 통통 튀기
  if (frames === 4) o = { ...o, _frame: Math.floor((o.t || 0) * 6) % 4 };
  ctx.save();
  if (!o.sit) { ctx.fillStyle = 'rgba(60,35,20,0.26)'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 1, 12, 4, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  if (layers) {
    // 손님: 회색 몸 + 얼굴 + 머리카락을 겹침. 머리카락·얼굴은 '머리 한 개' 그림이라 몸 그림의 머리 자리(meta.head)에 맞춤
    // 순서: 머리카락(뒤, 전체) → 몸 → 얼굴 → 머리카락(앞, 턱 위만). 긴 머리 아랫부분이 몸을 덮어 '서 있는 원피스'처럼 보이지 않게
    const rec = recs.get(key), hb = rec.m && rec.m.head;
    const fw = rec.im.width, fh = rec.im.height, w = dh * fw / fh, k = dh / fh;
    const neck = hb && hb[2] > 0 ? Math.min(0.65, Math.max(0.3, (hb[1] + hb[2] * 0.95) / fh)) : 0.40;
    const bodyIm = guestTint(rec, look.body || '#f1c9a5', look.cloth || '#81b29a', +neck.toFixed(3));
    let face = null, hair = null;
    if (hb && hb[2] > 0) {
      const headW = hb[2] * k * 1.08, headCx = -w / 2 + hb[0] * k, headTop = -dh + hb[1] * k - headW * 0.04;
      const fr = recs.get(`people/guest_face_${['smile', 'calm', 'wink', 'open'].includes(look.face) ? look.face : 'smile'}`);
      if (fr) face = { im: skinFace(fr, look.body || '#f1c9a5'), x: headCx - headW / 2, y: headTop, w: headW, h: fr.im.height * headW / fr.im.width };
      const want = `people/guest_hair_${look.style || HAIR[look.hair] || 'short'}`;
      const hr = recs.get(recs.has(want) ? want : 'people/guest_hair_short');
      if (hr) {
        const im = tintOf(hr, look.hair), hole = hr.m && hr.m.hole;
        if (hole && hole[2] > 0) {
          const s = headW * 0.9 / hole[2], y = headTop + headW * 0.3 - hole[1] * s;
          hair = { im, x: headCx - hole[0] * s, y, w: hr.im.width * s, h: hr.im.height * s, chin: y + (hole[1] + hole[2] * 1.0) * s };
        } else {
          const hw = headW * 1.25, s = hw / hr.im.width;
          hair = { im, x: headCx - hw / 2, y: headTop - headW * 0.15, w: hw, h: hr.im.height * s, chin: headTop + headW };
        }
      }
    }
    ctx.save(); ctx.translate(o.x, o.y - bob); if (!o.flip) ctx.scale(-1, 1); /* 그림은 왼쪽을 봄 */
    if (hair) ctx.drawImage(hair.im, hair.x, hair.y, hair.w, hair.h);
    ctx.drawImage(bodyIm, 0, 0, fw, fh, -w / 2, -dh, w, dh);
    if (face) ctx.drawImage(face.im, face.x, face.y, face.w, face.h);
    if (hair) { ctx.save(); ctx.beginPath(); ctx.rect(hair.x - 20, hair.y - 20, hair.w + 40, hair.chin - hair.y + 20); ctx.clip(); ctx.drawImage(hair.im, hair.x, hair.y, hair.w, hair.h); ctx.restore(); }
    ctx.restore();
    return true;
  }
  if (o.walk && frames === 4) {
    // 걷기 4칸 그림이 거의 같은 자세라 그림만 돌리면 미끄러지듯 보임 →
    // 한 걸음(1초에 3걸음)마다 몸을 살짝 띄우고 발끝을 축으로 좌우로 기우뚱하게 흔들어 걸음걸이를 만듦
    const ph = (o.t || 0) * Math.PI * 3;
    const lift = Math.abs(Math.sin(ph)) * 2.5, tilt = Math.sin(ph) * 0.06;
    ctx.save(); ctx.translate(o.x, o.y - lift); ctx.rotate(tilt);
    const ok = blit(ctx, key, 0, 0, { full: true, dh, frames, frame: o._frame, flip: !o.flip });
    ctx.restore();
    return !!ok;
  }
  const placed = blit(ctx, key, o.x, o.y - bob, { full: frames > 1, dh, frames, frame: frames > 1 ? (o._frame ?? frame) : 0, flip: !o.flip });
  if (!placed) return false;
  return true;
}

const WALL = { clock: 'wall/wall_clock', frame: 'wall/wall_frame', shelf: 'wall/wall_shelf', planter: 'wall/wall_planter' };
export function wallKey(art) { return WALL[art] && recs.has(WALL[art]) ? WALL[art] : null; }
