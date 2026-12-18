#!/usr/bin/env node
/*
 * Lab story video (docs/LAB.md section 5): the most typical seed (paired difference closest to the median), A's chain
 * and B's chain from that seed's episodes, the question as the hook and the verdict card with n.
 *
 *   node tools/lab/video.js lab/<date>-<id> [--stories-only]
 *
 * Writes story-A.json / story-B.json (tools/story/adapter.js, from the episode files) and storyboard-A.json /
 * storyboard-B.json (hook, label, verdict), then renders video-A.mp4 and video-B.mp4 with tools/story/render.js
 * when it exists. Without the renderer (or if it fails), results.json keeps video.status "pending" and this command
 * renders later. results.json, verdict.md and lab/index.json are updated after a render.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const L = require('./core.js');
const ADAPTER = path.join(ROOT, 'tools', 'story', 'adapter.js');
const RENDER = path.join(ROOT, 'tools', 'story', 'render.js');

function rel(p) { return path.relative(ROOT, p); }
function storyNation(res) { return res.seat ? res.seat.split('.')[0] : (res.nation && res.nation !== 'all' ? res.nation : 'n1'); }

function writeStories(folder, res) {
  if (!fs.existsSync(ADAPTER)) throw new Error('tools/story/adapter.js not found');
  const { fromEpisode } = require(ADAPTER);
  const t = res.test, s = res.typicalSeed;
  if (s == null) throw new Error('no complete pair, so no typical seed');
  const P = res.measures[t.primary];
  const verdict = { hypothesis: t.question, evidence: [res.words.split('. ').slice(0, 2).join('. ') + '.', 'n = ' + P.verdict.n + ' paired runs, ' + t.brain + ' brain, seed ' + s + ' shown.'], note: 'Simulation, not prediction.' };
  ['a', 'b'].forEach(arm => {
    const row = res.rows[arm].find(r => r.seed === s);
    const story = fromEpisode(path.join(ROOT, row.dir), { nation: storyNation(res) });
    story.title = t.question;
    story.label = (arm === 'a' ? 'A: ' : 'B: ') + t[arm].label + ' · ' + t.brain + ' · seed ' + s + ' · AI Nation lab';
    story.verdict = verdict;
    story.source = Object.assign({}, story.source || {}, { kind: 'episode', path: row.dir, lab: rel(folder), arm });
    const sf = path.join(folder, 'story-' + arm.toUpperCase() + '.json');
    fs.writeFileSync(sf, JSON.stringify(story, null, 1) + '\n');
    fs.writeFileSync(path.join(folder, 'storyboard-' + arm.toUpperCase() + '.json'), JSON.stringify({ story: rel(sf), hook: t.question + '\n' + (arm === 'a' ? 'A: ' : 'B: ') + t[arm].label, label: story.label, verdict }, null, 1) + '\n');
  });
  res.video = Object.assign(res.video || {}, { seed: s, stories: { a: rel(path.join(folder, 'story-A.json')), b: rel(path.join(folder, 'story-B.json')) } });
  return res.video;
}

// the renderer needs Playwright; this repo has no node_modules, so look in LAB_PLAYWRIGHT_PATH, NODE_PATH or a sibling checkout
function playwrightPath() {
  try { require.resolve('playwright', { paths: [ROOT] }); return null; } catch (e) { /* not next to the repo */ }
  const cands = [process.env.LAB_PLAYWRIGHT_PATH, path.resolve(ROOT, '..', 'personal-website', 'node_modules'), path.join(require('os').homedir(), 'gstack', 'node_modules')].filter(Boolean);
  return cands.find(d => fs.existsSync(path.join(d, 'playwright'))) || null;
}
function runRender(board, out, timeoutMs) {
  return new Promise(resolve => {
    const pw = playwrightPath(), env = Object.assign({}, process.env);
    if (pw) env.NODE_PATH = [pw, process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
    // one heavy render at a time on this machine: share the render lock the other video tools use (macOS lockf)
    const lock = process.env.LAB_RENDER_LOCK || '/tmp/cleve-brain-render.lock';
    const args = [RENDER, board, '--out', out];
    const child = fs.existsSync('/usr/bin/lockf') ? spawn('/usr/bin/lockf', [lock, process.execPath].concat(args), { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] })
      : spawn(process.execPath, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '';
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.stdout.on('data', () => {});
    child.stderr.on('data', d => { err += d; });
    child.on('close', code => { clearTimeout(timer); resolve(code === 0 && fs.existsSync(out) ? { ok: true } : { ok: false, error: 'render exit ' + code + ': ' + err.trim().split('\n').slice(-2).join(' ').slice(0, 300) }); });
    child.on('error', e => { clearTimeout(timer); resolve({ ok: false, error: e.message }); });
  });
}
async function render(folder, res, o) {
  o = o || {};
  const command = 'node tools/lab/video.js ' + rel(folder);
  if (!fs.existsSync(RENDER)) return { status: 'pending', command, error: 'tools/story/render.js not found' };
  const out = {};
  for (const arm of ['A', 'B']) {
    const mp4 = path.join(folder, 'video-' + arm + '.mp4');
    console.log('  rendering ' + rel(mp4) + ' ...');
    const r = await runRender(path.join(folder, 'storyboard-' + arm + '.json'), mp4, o.timeoutMs || 15 * 60 * 1000);
    if (!r.ok) return { status: 'pending', command, error: r.error };
    out[arm.toLowerCase()] = rel(mp4);
  }
  return { status: 'rendered', command, a: out.a, b: out.b };
}

async function main(argv) {
  const dir = argv.find(a => !a.startsWith('--'));
  if (!dir) { console.log('usage: node tools/lab/video.js lab/<date>-<id> [--stories-only]'); return 2; }
  const folder = path.resolve(ROOT, dir), rf = path.join(folder, 'results.json');
  const res = JSON.parse(fs.readFileSync(rf, 'utf8'));
  writeStories(folder, res);
  if (!argv.includes('--stories-only')) Object.assign(res.video, await render(folder, res));
  fs.writeFileSync(rf, JSON.stringify(res, null, 1) + '\n');
  const R = require('./run.js');
  fs.writeFileSync(path.join(folder, 'verdict.md'), R.verdictMd(res.test, res));
  R.reindex({});
  console.log('video: ' + res.video.status + (res.video.error ? ' (' + res.video.error + ')' : res.video.a ? ' ' + res.video.a + ', ' + res.video.b : ''));
  return 0;
}

module.exports = { writeStories, render };
if (require.main === module) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e.stack || e); process.exitCode = 1; });
