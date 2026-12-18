// Local dev server for AI Nation. Run: node dev-server.js [port]
// index.html has no doctype/html/head/body on purpose (the hosting page adds them), so this wraps it.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, PORT = +process.argv[2] || 8765;
const TYPES = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.mp4': 'video/mp4',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.webm': 'video/webm', '.bib': 'text/plain; charset=utf-8' };
// a tiny code-drawn favicon (a house on grass), so the browser's /favicon.ico request never 404s
const FAVICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#0a111c"/><rect x="4" y="6" width="8" height="6" fill="#efe2c8"/><rect x="3" y="3" width="10" height="3" fill="#cf3442"/><rect x="7" y="9" width="2" height="3" fill="#6a4026"/><rect x="0" y="12" width="16" height="4" fill="#5d9f42"/></svg>';

http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') {
    const body = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    res.writeHead(200, { 'content-type': TYPES['.html'] });
    return res.end('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + body + '</body></html>');
  }
  if (u === '/favicon.ico' || u === '/favicon.svg') { res.writeHead(200, { 'content-type': 'image/svg+xml' }); return res.end(FAVICON); }
  let f = path.join(ROOT, path.normalize(u));
  if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory() && fs.existsSync(path.join(f, 'index.html'))) {
    if (!u.endsWith('/')) { res.writeHead(301, { location: u + '/' }); return res.end(); }
    f = path.join(f, 'index.html');
  }
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' });
  res.end(fs.readFileSync(f));
}).listen(PORT, () => console.log('AI Nation running at http://localhost:' + PORT));
