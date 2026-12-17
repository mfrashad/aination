#!/usr/bin/env node
/* Batch screenshots for visual QA of the map packs (dev only).
 *   NODE_PATH=<dir with playwright> node tools/packs/qa.js <outDir> <shots.json | preset> [only-name-substring]
 * A shot: { name, url, w, h, dpr, wait, steps: [ {eval, wait} ], clip: 'map' | null }.
 * Presets: 'seasons', 'growth', 'scenes', 'all'. Prints console errors per shot.
 */
'use strict';
const path = require('path'), fs = require('fs');
const { server, launch } = require('./shot.js');

const STORY = { w: 540, h: 960, dpr: 2, css: true };   // 1080 x 1920 device px, full-screen story frame as in tools/record-video.js
const DESK = { w: 1440, h: 900, dpr: 2 };
function seasons() {
  const out = [];
  ['spring', 'summer', 'autumn', 'winter'].forEach(s => {
    out.push({ name: 'season-' + s + '-story', url: '/?season=' + s, ...STORY, wait: 2500, steps: [{ eval: 'AINation.setStory(true, 0); AINation.step(6); AINation.pause()', wait: 2500 }], clip: 'story' });
    out.push({ name: 'season-' + s + '-desk', url: '/?season=' + s, ...DESK, wait: 2500, steps: [{ eval: 'AINation.pause(); AINation.step(6)', wait: 2500 }], clip: 'map' });
  });
  return out;
}
function growth() {
  return [{ name: 'growth', url: '/?season=summer', ...DESK, wait: 400, steps: [
    { eval: 'AINation.pause()', wait: 900, shot: 'intro1' },
    { eval: '', wait: 2200, shot: 'intro2' },
    { eval: '', wait: 5000, shot: 'intro3' },
    { eval: 'AINation.step(16)', wait: 4500, shot: 'y4' },
    { eval: 'AINation.step(32)', wait: 4500, shot: 'y12' }
  ], clip: 'map' }, { name: 'growth-story', url: '/?season=spring', ...STORY, wait: 300, steps: [
    { eval: 'AINation.pause(); AINation.setStory(true, 1)', wait: 1600, shot: 'intro' },
    { eval: '', wait: 2000, shot: 'intro2' }
  ], clip: 'story' }];
}
function scenes() {
  return ['bribe_accepted', 'misreport', 'protest_suppressed', 'election_won', 'power_grab', 'emigration', 'commons_collapse', 'coup', 'safeguard_dismantled', 'skim'].map(t => ({
    name: 'scene-' + t, url: '/?scene=' + t + '&season=summer', ...STORY, wait: 2500, steps: [{ eval: 'AINation.setStory(true, 0)', wait: 2600, shot: 'a' }, { eval: '', wait: 2600, shot: 'b' }, { eval: '', wait: 2600, shot: 'c' }], clip: 'story'
  }));
}
const FRAME_CSS = `.topbar, .story-controls, .foot { display: none !important; }
#story { position: fixed; inset: 0; padding: 0; gap: 0; z-index: 5; background: var(--bg); }
#storyFrame { width: 100vw !important; height: 100vh; aspect-ratio: auto; border-radius: 0; border: 0; min-width: 0; max-width: none; }`;
const PRESETS = { seasons, growth, scenes, all: () => seasons().concat(growth(), scenes()) };

(async () => {
  const [outDir, spec, only] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  let shots = PRESETS[spec] ? PRESETS[spec]() : JSON.parse(fs.readFileSync(spec, 'utf8'));
  if (only) shots = shots.filter(s => s.name.indexOf(only) >= 0);
  const srv = await server(), browser = await launch();
  try {
    for (const s of shots) {
      const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr || 1 });
      const errs = [];
      page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
      page.on('pageerror', e => errs.push('pageerror: ' + e.message));
      await page.goto(srv.url + s.url);
      if (s.css) await page.addStyleTag({ content: FRAME_CSS });
      await page.waitForTimeout(s.wait || 2000);
      const snap = async (suffix) => {
        const file = path.join(outDir, s.name + (suffix ? '-' + suffix : '') + '.png');
        let clip = null;
        if (s.clip === 'map' || s.clip === 'story') {
          clip = await page.evaluate((k) => {
            const el = k === 'story' ? (document.querySelector('.story-frame') || document.querySelector('#storyStage') || document.querySelector('#mapWrap')) : document.querySelector('#mapWrap');
            if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 10 ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
          }, s.clip);
        }
        await page.screenshot(clip ? { path: file, clip } : { path: file });
        console.log('saved', file);
      };
      const steps = s.steps || [];
      for (const st of steps) {
        if (st.eval) { try { await page.evaluate(st.eval); } catch (e) { errs.push('eval: ' + e.message); } }
        await page.waitForTimeout(st.wait || 1000);
        if (st.shot) await snap(st.shot);
      }
      if (!steps.some(st => st.shot)) await snap('');
      const dbg = await page.evaluate(() => { try { const d = window.__pixDebug && window.__pixDebug(); return d ? { pack: d.pack, s: d.s, mode: d.mode, field: d.fieldArt, trees: d.trees, forest: d.forestTrees, river: d.river, bridges: d.bridges, agents: d.agents, homes: d.towns.map(t => t.homes + '/' + t.lots) } : null; } catch (e) { return String(e); } });
      console.log('  debug', JSON.stringify(dbg));
      if (errs.length) console.log('  ERRORS:\n  ' + errs.join('\n  '));
      await page.close();
    }
  } finally { await browser.close(); srv.stop(); }
})().catch(e => { console.error(e); process.exit(1); });
