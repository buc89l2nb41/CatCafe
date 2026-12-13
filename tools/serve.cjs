// 골목 고양이 찻집 — 개발용 정적 서버 (추가 설치 없이 node만으로 실행)
// 사용: node tools/serve.cjs [포트]
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', 'game');
const port = Number(process.argv[2]) || 4173;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2',
};

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  // 그림은 game/art (tools/art-build.ps1 이 inbox/art 원본을 정리해 만듦) — 게임 폴더 그대로 보여 줌
  // /__test/ 아래는 tools 폴더(자동 테스트 페이지)
  const base = p.startsWith('/__test/') ? __dirname : root;
  if (base === __dirname) p = p.slice('/__test'.length);
  const file = path.join(base, path.normalize(p));
  if (!file.startsWith(base)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('없는 파일'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log(`골목 고양이 찻집: http://localhost:${port}`));
