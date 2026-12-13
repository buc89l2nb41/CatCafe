// 문법 검사 + 경제 로직 간단 시뮬레이션: node --experimental-vm-modules tools/check.mjs
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'game', 'v1', 'js');
let bad = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
  try { new vm.SourceTextModule(fs.readFileSync(path.join(dir, f), 'utf8'), { identifier: f }); console.log('문법 OK', f); }
  catch (e) { bad++; console.log('문법 오류', f, e.message); }
}

const S = await import(pathToFileURL(path.join(dir, 'state.js')).href);
const D = await import(pathToFileURL(path.join(dir, 'data.js')).href);
const { G } = S;
S.newGame();
console.log('새 게임: 코인', G.coins, '간식', G.treats, '가구', G.furniture.length, '고양이', G.cats.map(c => c.name).join(','));
// 콩이를 첫 방석에 앉히고 10분 흐름
G.cats[0].seat = G.furniture[0].uid;
for (let i = 0; i < 600; i++) S.accrue(1, () => true);
console.log('10분 뒤 방석 쌓인 코인', G.furniture[0].pending.toFixed(1), '(분당 10 x 분위기', S.charmMult().toFixed(2) + ')');
S.earn(Math.floor(G.furniture[0].pending));
console.log('레벨', S.cafeLevel(), '진행', S.levelProgress().toFixed(2));
// 애정
const c = G.cats[0]; let ups = 0;
for (let i = 0; i < 30; i++) if (S.addAff(c, 1)) ups++;
console.log('쓰다듬기 30번(애교쟁이) → 애정 Lv', c.lv);
// 길고양이 희귀도 분포
const cnt = { 1: 0, 2: 0, 3: 0 };
for (let i = 0; i < 10000; i++) cnt[D.PATTERN[S.rollStray().pattern].rarity]++;
console.log('길고양이 희귀도 분포(분위기 3):', cnt);
const k = S.makeKitten(G.cats[0], S.makeCat({ color: 'black', pattern: 'tuxedo' }));
console.log('새끼 예시', k.name, k.color, k.pattern);
S.ensureQuests();
console.log('오늘 할 일', G.quests.list.map(q => D.QUEST_TYPE[q.type].text(q.n)).join(' / '));
process.exit(bad ? 1 : 0);
