// 처음 눌렀을 때만 뜨는 설명 카드. 내용은 tables/content.json 의 "tips"
// 본 것은 이 브라우저에 저장 (새로 시작하면 지움). 시연(?demo)에서는 ?tips 가 있을 때만
import { T, S } from './api.js';
import { esc } from './view.js';

const KEY = 'catcafe_tips_seen';
import { qs } from './dev.js';
const off = qs.has('demo') && !qs.has('tips');
let seen = {};
try { seen = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { seen = {}; }
const queue = [];
let showing = false;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* 저장 못 해도 계속 */ } };
export function resetTips() { seen = {}; save(); }
export const tipSeen = k => !!seen[k];

// 튜토리얼이 도는 동안에는 띄우지 않음 (튜토리얼이 끝난 뒤 처음 누를 때 뜸)
function blocked() {
  const tu = S.P?.tutorial;
  return off || !S.P?.account || (tu && !tu.done);
}

export function tip(key) {
  const def = T.content?.tips?.[key];
  if (!def || seen[key] || blocked() || queue.includes(key)) return;
  queue.push(key);
  if (!showing) setTimeout(next, 120);
}

// 본 적이 있어도 다시 띄움 (더보기 → 게임 방법)
export function showTip(key) {
  if (!T.content?.tips?.[key] || queue.includes(key)) return;
  delete seen[key];
  queue.push(key);
  if (!showing) setTimeout(next, 120);
}

function next() {
  const key = queue.shift();
  if (!key) { showing = false; return; }
  if (seen[key]) return next();
  const def = T.content.tips[key];
  showing = true;
  let el = document.getElementById('tip');
  if (!el) { el = document.createElement('div'); el.id = 'tip'; document.body.appendChild(el); }
  el.className = '';
  el.innerHTML = `<div class="tipcard" role="dialog" aria-label="${esc(def.title)}">
    <div class="tiphead"><span class="tipicon">${esc(def.icon || '💡')}</span><b>${esc(def.title)}</b></div>
    <ul>${def.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
    <div class="tipbtns"><button class="tipok">알겠어요</button></div></div>`;
  const close = () => { seen[key] = 1; save(); el.className = 'hidden'; el.innerHTML = ''; setTimeout(next, 150); };
  el.querySelector('.tipok').addEventListener('click', close);
  el.onclick = e => { if (e.target === el) close(); };
}
