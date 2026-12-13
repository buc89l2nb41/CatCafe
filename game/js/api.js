// 기획 표 읽기와 서버 요청. 화면은 여기서 받은 player(P)만 보여 줍니다.
import { createServer } from './server.js';
import { TUT_ROUTE } from './server2.js';
import { qs } from './dev.js';

const FILES = { default: 'default_setting', host: 'host_setting', social: 'social_setting', cafe: 'cafe', furniture: 'furniture', cats: 'cats', people: 'people', play: 'play', content: 'content' };
const OPTIONAL_FILES = { craft: 'craft' };
// 튜토리얼에서 지금 기다리는 요청 (없으면 null)
export function tutWait() {
  const tu = S.P?.tutorial;
  if (!tu || tu.done) return null;
  return T.content.tutorial[tu.step]?.wait || null;
}
export const T = {};
export const S = { P: null, server: null };
const listeners = [];
export const onChange = fn => listeners.push(fn);

export async function boot({ demo = false } = {}) {
  const missing = [];
  await Promise.all(Object.entries(FILES).map(async ([k, f]) => {
    try {
      const r = await fetch(new URL(`../tables/${f}.json`, import.meta.url), { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      T[k] = await r.json();
    } catch (e) { missing.push(f + '.json'); }
  }));
  // 표가 없으면 숫자를 지어내지 않고 멈춥니다 (기획서 23장)
  if (missing.length) throw new Error('기획 표가 없습니다: ' + missing.join(', '));
  // 없어도 되는 표: 없으면 그 기능의 버튼을 만들지 않습니다 (실 조합)
  await Promise.all(Object.entries(OPTIONAL_FILES).map(async ([k, f]) => {
    try { const r = await fetch(new URL(`../tables/${f}.json`, import.meta.url), { cache: 'no-cache' }); if (r.ok) T[k] = await r.json(); } catch (e) { /* 없음 */ }
  }));
  // ?all: 숨긴 기능까지 모두 보이기 (시험용, 개발 서버에서만)
  if (qs.has('all')) T.default.hidden = null;
  const memory = new Map();
  const storage = demo ? { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) } : window.localStorage;
  S.server = createServer(T, { storage });
  return api('sync');
}

// 요청: 서버 응답을 받아 P를 바꿉니다. 실패도 그대로 돌려줍니다.
export async function api(name, body = {}) {
  // 튜토리얼 전용 요청이 따로 있는 기능만, 그 단계에서 튜토리얼 요청으로 보냄
  const tw = tutWait();
  if (tw && TUT_ROUTE[name] === tw) name = tw;
  const r = S.server.request(name, body);
  S.P = r.player;
  for (const fn of listeners) fn(name, r);
  return r;
}
export function resetAll() { S.server.reset(); return api('sync'); }
