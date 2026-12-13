// 소리 (N01): 배경음과 효과음은 따로. 파일 없이 페이지에서 합성합니다.
// 공개 페이지에서는 첫 누르기 전에 시작하지 않습니다 (unlock 뒤에만 재생).
let ac = null, bgmOn = true, sfxOn = true, bgmTimer = null, bgmGain = null, step = 0;
try { const s = JSON.parse(localStorage.getItem('golmok-v2-sound') || '{}'); if (s.bgm === false) bgmOn = false; if (s.sfx === false) sfxOn = false; } catch (e) { /* */ }
const saveOpt = () => { try { localStorage.setItem('golmok-v2-sound', JSON.stringify({ bgm: bgmOn, sfx: sfxOn })); } catch (e) { /* */ } };

export function unlock() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
  if (bgmOn && !bgmTimer) bgmStart();
}
function tone(f, d, type = 'sine', v = 0.1, delay = 0, slide = 0, out = null) {
  if (!ac) return;
  const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(out || ac.destination); o.start(t0); o.stop(t0 + d + 0.03);
}
const fx = (fn) => () => { if (ac && sfxOn) fn(); };

// ---------- 배경음: 재생과 정지는 효과음과 따로 ----------
const MEL = [523, 587, 659, 784, 659, 587, 523, 440, 494, 523, 587, 523, 440, 392, 440, 494];
export function bgmStart() {
  if (!ac || bgmTimer) return;
  bgmGain = ac.createGain(); bgmGain.gain.value = 0.35; bgmGain.connect(ac.destination);
  bgmTimer = setInterval(() => {
    if (!ac || document.hidden) return;
    const f = MEL[step % MEL.length];
    tone(f, 0.42, 'triangle', 0.05, 0, 0, bgmGain);
    if (step % 4 === 0) tone(f / 2, 0.9, 'sine', 0.05, 0, 0, bgmGain);
    step++;
  }, 460);
}
export function bgmStop() { if (bgmTimer) clearInterval(bgmTimer); bgmTimer = null; if (bgmGain) { bgmGain.disconnect(); bgmGain = null; } }
export function setBgm(on) { bgmOn = on; saveOpt(); if (on) unlock(); else bgmStop(); }
export function setSfx(on) { sfxOn = on; saveOpt(); }
export const soundOpt = () => ({ bgm: bgmOn, sfx: sfxOn });

// ---------- 효과음: 상황마다 따로 ----------
export const snd = {
  cry: fx(() => { tone(620, 0.16, 'triangle', 0.08, 0, 1.35); tone(840, 0.3, 'triangle', 0.07, 0.15, 0.6); }),
  catTouch: fx(() => { tone(700, 0.1, 'triangle', 0.07, 0, 1.2); }),
  kitten: fx(() => { tone(980, 0.12, 'triangle', 0.06, 0, 1.3); tone(1180, 0.16, 'triangle', 0.05, 0.1, 0.8); }),
  miniPet: fx(() => { tone(523, 0.18, 'sine', 0.1); tone(659, 0.22, 'sine', 0.08, 0.08); }),
  miniPlay: fx(() => { [660, 880, 990].forEach((f, i) => tone(f, 0.08, 'square', 0.035, i * 0.06)); }),
  miniSnack: fx(() => { tone(300, 0.06, 'square', 0.05); tone(360, 0.06, 'square', 0.05, 0.09); }),
  mobile: fx(() => { tone(1568, 0.25, 'sine', 0.04); tone(2093, 0.3, 'sine', 0.03, 0.1); }),
  mouse: fx(() => { tone(1800, 0.05, 'square', 0.025); tone(1900, 0.05, 'square', 0.025, 0.07); }),
  catLevelUp: fx(() => { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.09, i * 0.08)); }),
  furnUpgrade: fx(() => { tone(392, 0.1, 'square', 0.05); tone(784, 0.25, 'triangle', 0.08, 0.1); }),
  cafeLevelUp: fx(() => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.09)); }),
  gold: fx(() => { tone(988, 0.08, 'square', 0.04); tone(1319, 0.14, 'square', 0.04, 0.06); }),
  get: fx(() => { tone(784, 0.1, 'triangle', 0.08); tone(1175, 0.16, 'triangle', 0.07, 0.08); }),
  notice: fx(() => { tone(880, 0.12, 'sine', 0.07); tone(880, 0.12, 'sine', 0.07, 0.18); }),
  menu: fx(() => tone(660, 0.05, 'sine', 0.05)),
  mainButton: fx(() => { tone(523, 0.08, 'triangle', 0.08); tone(784, 0.12, 'triangle', 0.07, 0.06); }),
  click: fx(() => tone(880, 0.04, 'sine', 0.05)),
  settingButton: fx(() => tone(440, 0.06, 'sine', 0.05)),
  guestEnter: fx(() => { tone(1319, 0.3, 'sine', 0.05); tone(1047, 0.4, 'sine', 0.05, 0.15); }),
  order: fx(() => { tone(587, 0.1, 'triangle', 0.06); tone(740, 0.12, 'triangle', 0.06, 0.1); }),
  orderGender: (g) => { if (!ac || !sfxOn) return; const b = g === 'f' ? 740 : 494; tone(b, 0.1, 'triangle', 0.06); tone(b * 1.25, 0.12, 'triangle', 0.06, 0.1); },
  bubbleTouch: fx(() => tone(1047, 0.05, 'sine', 0.06)),
  cleanBubble: fx(() => { tone(2000, 0.04, 'sawtooth', 0.015); tone(2200, 0.04, 'sawtooth', 0.015, 0.05); }),
  heartBubble: fx(() => { tone(880, 0.1, 'sine', 0.06); tone(1109, 0.16, 'sine', 0.06, 0.08); }),
  questReward: fx(() => { tone(659, 0.1, 'triangle', 0.07); tone(988, 0.2, 'triangle', 0.07, 0.08); }),
  questClear: fx(() => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.2, 'triangle', 0.07, i * 0.08)); }),
  giftbox: fx(() => { tone(523, 0.1, 'square', 0.04); tone(1047, 0.25, 'triangle', 0.07, 0.1); }),
  boxesDrop: fx(() => { [200, 170, 150].forEach((f, i) => tone(f, 0.08, 'triangle', 0.1, i * 0.1)); }),
  boxesOpen: fx(() => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.12, 'square', 0.035, i * 0.05)); }),
  pay: fx(() => { tone(1319, 0.08, 'square', 0.04); tone(1760, 0.18, 'square', 0.04, 0.07); }),
  stray: fx(() => { tone(500, 0.3, 'triangle', 0.07, 0, 1.4); }),
  huntCat: fx(() => { tone(330, 0.12, 'sawtooth', 0.04, 0, 1.5); tone(660, 0.2, 'triangle', 0.06, 0.12); }),
};
