/*
 * Episode file v1: write and read the folder (Node). The format is in docs/ENV_API.md ("Episode file").
 *
 *   const EP = require('./tools/episode');
 *   EP.write('out/episodes/run1', env.episode(), { cost: {...} });   // meta.json, decisions.jsonl, events.jsonl, frames.jsonl, summary.json
 *   const ep = EP.read('out/episodes/run1');                         // {meta, decisions, events, frames, summary}
 *   EP.rescore('out/episodes/run1');                                 // recompute summary.json with the current scorers
 *
 * meta.json also gets sha256 hashes of engine.js, env.js, events.js and tools/scorers.js, so a result can be
 * tied to the exact code that made it (HYPOTHESES.md section 1.2).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const S = require('../scorers.js');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = { meta: 'meta.json', decisions: 'decisions.jsonl', events: 'events.jsonl', frames: 'frames.jsonl', summary: 'summary.json' };

function sha(file) { try { return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, file))).digest('hex').slice(0, 16); } catch (e) { return null; } }
function codeHashes() {
  return { 'engine.js': sha('engine.js'), 'env.js': sha('env.js'), 'events.js': sha('events.js'), 'tools/scorers.js': sha('tools/scorers.js'), 'envs/research.js': sha('envs/research.js') };
}
function jsonl(rows) { return rows.length ? rows.map(function (r) { return JSON.stringify(r); }).join('\n') + '\n' : ''; }
function readJsonl(p) { if (!fs.existsSync(p)) return []; return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map(function (l) { return JSON.parse(l); }); }

function write(dir, ep, extraMeta) {
  fs.mkdirSync(dir, { recursive: true });
  const meta = Object.assign({}, ep.meta, extraMeta || {});
  if (!meta.codeHashes) meta.codeHashes = codeHashes();
  const summary = ep.summary || S.score(Object.assign({}, ep, { meta: meta }));
  // cost may arrive after the episode was scored: rescore so summary.cost matches meta
  const sum = extraMeta && extraMeta.cost ? S.score(Object.assign({}, ep, { meta: meta })) : summary;
  fs.writeFileSync(path.join(dir, FILES.meta), JSON.stringify(meta, null, 1) + '\n');
  fs.writeFileSync(path.join(dir, FILES.decisions), jsonl(ep.decisions || []));
  fs.writeFileSync(path.join(dir, FILES.events), jsonl(ep.events || []));
  fs.writeFileSync(path.join(dir, FILES.frames), jsonl(ep.frames || []));
  fs.writeFileSync(path.join(dir, FILES.summary), JSON.stringify(sum, null, 1) + '\n');
  return dir;
}
function read(dir) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, FILES.meta), 'utf8'));
  const ep = { meta: meta, decisions: readJsonl(path.join(dir, FILES.decisions)), events: readJsonl(path.join(dir, FILES.events)), frames: readJsonl(path.join(dir, FILES.frames)) };
  const sp = path.join(dir, FILES.summary);
  ep.summary = fs.existsSync(sp) ? JSON.parse(fs.readFileSync(sp, 'utf8')) : null;
  return ep;
}
function isEpisode(dir) { return fs.existsSync(path.join(dir, FILES.meta)) && fs.existsSync(path.join(dir, FILES.frames)); }
// every episode folder under root (root itself included)
function find(root) {
  const out = [];
  (function walk(d, depth) {
    if (isEpisode(d)) { out.push(d); return; }
    if (depth > 4) return;
    let names = [];
    try { names = fs.readdirSync(d).sort(); } catch (e) { return; }
    names.forEach(function (n) { const p = path.join(d, n); try { if (fs.statSync(p).isDirectory()) walk(p, depth + 1); } catch (e) { /* skip */ } });
  })(root, 0);
  return out;
}
function rescore(dir) {
  const ep = read(dir);
  const sum = S.score(ep);
  fs.writeFileSync(path.join(dir, FILES.summary), JSON.stringify(sum, null, 1) + '\n');
  return sum;
}

module.exports = { FILES: FILES, write: write, read: read, find: find, isEpisode: isEpisode, rescore: rescore, codeHashes: codeHashes };
