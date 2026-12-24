#!/usr/bin/env node
/* Saves the pictures of tools/village/scenes.html to site/how/img/village/*.webp, four times as large and with hard pixels.
 * NODE_PATH=<dir with playwright> node tools/village/scenes.js [sheet.png] [only these, e.g. village,market] */
'use strict';
const fs = require('fs'), path = require('path'), { server, launch } = require('../packs/shot.js'), OUT = path.join(__dirname, '../../site/how/img/village');
(async () => {
  const srv = await server(), b = await launch(), p = await b.newPage({ viewport: { width: 1500, height: 1200 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(srv.url + '/tools/village/scenes.html'); await p.waitForTimeout(1200);
  if (errs.length) { console.error(errs.join('\n')); process.exitCode = 1; } if (process.argv[2]) await p.screenshot({ path: process.argv[2], fullPage: true });
  const all = await p.evaluate(() => Object.keys(window.__scenes || {}).map(id => { const c = window.__scenes[id], k = 4, o = document.createElement('canvas'); o.width = c.width * k; o.height = c.height * k; const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return { id, w: o.width, h: o.height, d: o.toDataURL('image/webp', 1) }; }));
  const only = (process.argv[3] || '').split(',').filter(Boolean); if (only.length) all.splice(0, all.length, ...all.filter(x => only.indexOf(x.id) >= 0));
  fs.mkdirSync(OUT, { recursive: true }); all.forEach(x => { fs.writeFileSync(path.join(OUT, x.id + '.webp'), Buffer.from(x.d.split(',')[1], 'base64')); }); console.log(all.map(x => x.id + ' ' + x.w + 'x' + x.h).join('\n')); await b.close(); srv.stop();
})().catch(e => { console.error(e); process.exit(1); });
