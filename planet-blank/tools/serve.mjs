import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), port = process.env.PORT || 5173;
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', json: 'application/json' };
http.createServer(async (q, s) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root + path.sep)) return s.writeHead(403).end();
  try { const d = await readFile(f); s.writeHead(200, { 'content-type': (T[f.split('.').pop()] || 'text/plain') + (/\.(png)$/.test(f) ? '' : '; charset=utf-8') }).end(d); } catch { s.writeHead(404).end('nicht gefunden'); }
}).listen(port, '127.0.0.1', () => console.log('Planet Blank laeuft: http://localhost:' + port));
