#!/usr/bin/env node
/* Screenshot helper for visual QA of the map packs (dev only).
 *   NODE_PATH=<dir with playwright> node tools/packs/shot.js <out.png> <path?query> [width height dpr] [waitMs] [--eval JS]
 * Starts dev-server.js on a free port, opens the page, waits, and saves a PNG. Prints console errors.
 */
'use strict';
const path = require('path'), net = require('net'), http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');

function freePort() { return new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on('error', rej); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); }); }
async function server() {
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(ROOT, 'dev-server.js'), String(port)], { cwd: ROOT, stdio: 'ignore' });
  const url = 'http://localhost:' + port;
  for (let i = 0; i < 50; i++) {
    const ok = await new Promise(r => http.get(url + '/', res => { res.resume(); r(res.statusCode === 200); }).on('error', () => r(false)));
    if (ok) return { url, stop: () => child.kill() };
    await new Promise(r => setTimeout(r, 100));
  }
  child.kill(); throw new Error('no server');
}

function launch() {
  const fs = require('fs'), mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const exe = process.env.CHROME || (fs.existsSync(mac) ? mac : undefined);
  return chromium.launch(exe ? { executablePath: exe } : {});
}
module.exports = { server, launch };

if (require.main === module) {
  (async () => {
    const a = process.argv.slice(2);
    const out = a[0], page0 = a[1] || '/', W = +(a[2] || 1280), H = +(a[3] || 800), dpr = +(a[4] || 1), wait = +(a[5] || 2500);
    const ei = a.indexOf('--eval'), js = ei >= 0 ? a[ei + 1] : null;
    const srv = await server();
    const browser = await launch();
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
    const errs = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    await page.goto(srv.url + page0);
    await page.waitForTimeout(wait);
    if (js) { await page.evaluate(js); await page.waitForTimeout(+(a[ei + 2] || 1500)); }
    await page.screenshot({ path: out });
    if (errs.length) console.log(errs.join('\n'));
    await browser.close(); srv.stop();
  })().catch(e => { console.error(e); process.exit(1); });
}
