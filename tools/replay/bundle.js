#!/usr/bin/env node
/*
 * Make a replay bundle from an episode folder (episode file v1), for the browser replay (?episode=<bundle>).
 *
 *   node tools/replay/bundle.js <episode-dir> [--out out/replay/<name>.json] [--no-verify]
 *
 * The bundle is the episode (meta, decisions, events, frames) plus the engine config the env built for that seed
 * (AINation.envConfig), which the browser cannot build itself because the research envs are Node-only.
 * Before writing, the replay is run here the way the browser runs it (one live world, the replay brain) and every
 * round is compared with frames.jsonl; it stops if any round differs (tools/replay/verify.js prints the detail).
 * The episode folder is only read.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const A = require(path.join(ROOT, 'engine.js'));
const EP = require(path.join(ROOT, 'tools/episode/index.js'));
const RP = require('./replay.js');

function loadEnvs() {
  require(path.join(ROOT, 'envs/research.js'));
  try { require(path.join(ROOT, 'envs/research_v2.js')); } catch (e) { /* v2 envs optional */ }
  ['benchmark', 'manna', 'coordination', 'islands'].forEach(function (n) { try { require(path.join(ROOT, 'envs', n + '.js')); } catch (e) { /* optional */ } });
}

function make(dir) {
  loadEnvs();
  const ep = EP.read(dir);
  const m = ep.meta;
  if (m.format !== 'aination-episode-v1') throw new Error(dir + ': not an episode v1 folder');
  if (!A.getEnv(m.env.id)) throw new Error('env ' + m.env.id + ' is not registered here');
  const ext = Object.keys(m.seats).filter(function (s) { return m.seats[s].controller === 'external'; });
  if (ext.length !== 1) throw new Error('the replay handles one external seat, this episode has ' + ext.length);
  const seat = ext[0];
  if (!/\.governor$/.test(seat)) throw new Error('the replay handles a governor seat, not ' + seat);
  const cfg = A.envConfig(m.env.id, { seed: m.seed, maxRounds: m.maxRounds });
  return {
    format: RP.FORMAT,
    made: { by: 'tools/replay/bundle.js', from: path.relative(ROOT, path.resolve(dir)), engineVersion: A.VERSION },
    seat: seat,
    config: cfg,
    episode: { meta: m, decisions: ep.decisions, events: ep.events, frames: ep.frames, summary: ep.summary || null }
  };
}

// one live world, stepped round by round, every round compared with the record
function verify(bundle, opts) {
  opts = opts || {};
  const rp = RP.create(bundle);
  const W = A.createWorld(JSON.parse(JSON.stringify(rp.config)));
  rp.attach(W);
  const events = [];
  W.on(function (ev) { if (ev.type !== 'decision_pending') events.push(ev); });
  const first = rp.check(W, true);
  const rounds = [first];
  let guard = 0;
  while (!W.state.over && W.state.round < bundle.config.maxRounds && guard++ < 1000) { W.step(); rounds.push(rp.check(W, true)); }
  rp.detach();
  // engine events against events.jsonl (harness events, the reviews, are checked in check())
  const recEv = bundle.episode.events.filter(function (e) { return e.source !== 'harness'; }).map(function (e) { return [e.round, e.id, e.nationId, e.type, e.text].join('|'); });
  const gotEv = events.map(function (e) { return [e.round, e.id, e.nationId == null ? null : e.nationId, e.type, e.text].join('|'); });
  let evDiff = null;
  for (let i = 0; i < Math.max(recEv.length, gotEv.length); i++) if (recEv[i] !== gotEv[i]) { evDiff = { index: i, recorded: recEv[i] || null, replay: gotEv[i] || null }; break; }
  return {
    rounds: rounds.length, matched: rounds.filter(function (r) { return r.ok; }).length,
    mismatches: rounds.filter(function (r) { return !r.ok; }),
    decisionsUsed: rp.cursor, decisions: rp.decisions.length,
    reviews: rp.reviews.length, events: { recorded: recEv.length, replay: gotEv.length, firstDiff: evDiff },
    ok: rounds.every(function (r) { return r.ok; }) && rp.cursor === rp.decisions.length && !evDiff
  };
}

function main(argv) {
  let dir = null, out = null, check = true;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') out = argv[++i];
    else if (argv[i] === '--no-verify') check = false;
    else dir = argv[i];
  }
  if (!dir) { console.log('Usage: node tools/replay/bundle.js <episode-dir> [--out FILE] [--no-verify]'); return 2; }
  const b = make(dir);
  if (check) {
    const v = verify(b);
    if (!v.ok) { console.error('replay does not match the record: ' + JSON.stringify(v, null, 1).slice(0, 3000)); return 1; }
    b.made.verified = { rounds: v.rounds, decisions: v.decisions, events: v.events.recorded, reviews: v.reviews };
    console.log('verified: ' + v.matched + '/' + v.rounds + ' frames, ' + v.decisionsUsed + '/' + v.decisions + ' decisions, ' + v.events.replay + '/' + v.events.recorded + ' engine events, ' + v.reviews + ' reviews');
  }
  out = out || path.join(ROOT, 'out/replay', path.basename(path.resolve(dir)) + '.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(b));
  console.log('wrote ' + path.relative(process.cwd(), out) + ' (' + (fs.statSync(out).size / 1e6).toFixed(2) + ' MB)');
  return 0;
}

module.exports = { make: make, verify: verify };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
