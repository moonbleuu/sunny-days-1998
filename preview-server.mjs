import http from 'node:http';
import { readFile } from 'node:fs/promises';
import './build.mjs';

const dream = process.argv.includes('--dream');
const port = Number(process.env.PORT || (dream ? 4174 : 4173));
const htmlFile = new URL(dream ? '云朵来信-梦幻版-双击打开.html' : '晴时有你-双击打开.html', import.meta.url);
const server = http.createServer(async (request, response) => {
  if (request.url !== '/' && request.url !== '/index.html') {
    response.writeHead(404); response.end('Not found'); return;
  }
  try {
    const html = await readFile(htmlFile);
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(html);
  } catch {
    response.writeHead(500); response.end('Preview build not available');
  }
});
server.listen(port, '127.0.0.1', () => console.log(`预览已启动 http://127.0.0.1:${port}`));
