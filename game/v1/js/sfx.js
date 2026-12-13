// 효과음: 파일 없이 브라우저에서 바로 합성합니다
let ac = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function unlockAudio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
}

function tone(f, d, type = 'sine', v = 0.12, delay = 0, slide = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(ac.destination);
  o.start(t0); o.stop(t0 + d + 0.03);
}

export function sfx(name) {
  switch (name) {
    case 'coin': tone(988, 0.08, 'square', 0.04); tone(1319, 0.14, 'square', 0.04, 0.06); break;
    case 'pet': tone(523, 0.18, 'sine', 0.1); tone(659, 0.22, 'sine', 0.08, 0.08); break;
    case 'meow': tone(620, 0.16, 'triangle', 0.08, 0, 1.35); tone(840, 0.3, 'triangle', 0.07, 0.15, 0.6); break;
    case 'place': tone(220, 0.08, 'triangle', 0.12); tone(330, 0.1, 'triangle', 0.1, 0.05); break;
    case 'level': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, i * 0.09)); break;
    case 'tap': tone(880, 0.04, 'sine', 0.05); break;
    case 'perfect': tone(1047, 0.12, 'triangle', 0.08); tone(1568, 0.14, 'triangle', 0.06, 0.05); break;
    case 'good': tone(784, 0.12, 'triangle', 0.07); break;
    case 'miss': tone(196, 0.16, 'sawtooth', 0.035); break;
    case 'buy': tone(660, 0.06, 'square', 0.04); tone(990, 0.1, 'square', 0.04, 0.05); break;
  }
}
