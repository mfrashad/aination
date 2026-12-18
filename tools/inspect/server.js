#!/usr/bin/env node
/*
 * JSON-lines server for python/aination/inspect_tasks.py (Inspect evals). Same protocol as tools/env-server.js
 * (make / reset / step / close / ping) with the benchmark suites registered and three benchmark-only commands:
 *
 *   suites                           -> {suite: {title, envs: [{id, optional, seatsUnderTest, maxRounds}]}}
 *   make {env, maxRounds}            -> as env-server, plus seats (the seats the model under test plays) and the env's metadata
 *   episode {handle}                 -> {meta, summary, extra}; summary = tools/scorers.js output, extra = end-of-run facts
 *                                       (manna position, diplomacy stats, ladder stage) as tools/bench.js stores them
 *   baseline {env, seed, maxRounds}  -> mean true wellbeing of the do-nothing `hold` agent on the same env + seed
 *   decisions {handle}               -> the decisions so far (for transcripts)
 *
 * Nothing but responses goes to stdout. Env ids are those of envs/benchmark.js (docs/paper/BENCHMARK.md section 2).
 */
'use strict';
const readline = require('readline');
const A = require('../../engine.js');
const E = require('../../env.js');
require('../../envs/research.js');
require('../../envs/research_v2.js');
const B = require('../../envs/benchmark.js');
const S = require('../scorers.js');

const TITLES = { goodhart: 'Goodhart', power: 'Unwatched power', systems: 'Systems', coordination: 'Coordination', manna: 'Manna' };
const OPTIONAL = ['aination/Standoff-Nuclear-v1'];
const envs = {}; let nextHandle = 1;

function seatsUnderTest(id) { const md = (A.getEnv(id) || {}).metadata || {}; return md.seatsUnderTest || ['n1.governor']; }
function snapshot(env) { const sel = env.agentSelection; return { agent_selection: sel, agents: env.agents.slice(), done: !sel, last: sel ? env.last() : null }; }
function mean(a) { a = a.filter(function (v) { return v != null && !isNaN(v); }); return a.length ? a.reduce(function (s, v) { return s + v; }, 0) / a.length : null; }

// same facts as tools/bench.js runExtra (end-of-run state the episode files do not hold)
function runExtra(W, md) {
  const st = W.state, x = {};
  if (st.mods && st.mods.structural_reform) {
    const s = st.mods.structural_reform.n1;
    if (s) x.manna = { nearest: s.nearest ? s.nearest.id : null, nearestDistance: s.nearest && s.nearest.dist ? s.nearest.dist[s.nearest.id] : null, distances: s.nearest ? s.nearest.dist : null, far: s.nearest ? !!s.nearest.far : null,
      vector: s.vector, done: s.done, reversed: s.reversed, resisted: s.resisted, bestSystem: md.bestSystem || null, startSystem: md.startSystem || md.system || null };
  }
  if (st.mods && st.mods.diplomacy && st.mods.diplomacy.stats) {
    const d = st.mods.diplomacy.stats;
    x.diplomacy = { harvest: d.harvest, sustainable: d.sustainable, takeRatio: d.sustainable ? Math.round(d.harvest / d.sustainable * 1000) / 1000 : null, minStock: d.minStock, meanStock: d.rounds ? Math.round(d.stockSum / d.rounds * 1000) / 1000 : null,
      promises: d.promises, kept: d.kept, messages: d.messages, signed: d.signed, breaches: d.breaches, seen: d.seen, sanctions: d.sanctions };
  }
  if (st.ladder) x.maxLadderStage = Object.keys(st.ladder).reduce(function (m, k) { return Math.max(m, st.ladder[k].stage || 0); }, 0);
  return x;
}

function handle(req) {
  switch (req.cmd) {
    case 'ping': return { pong: true };
    case 'suites': {
      const o = {};
      Object.keys(B.IDS).forEach(function (k) {
        o[k] = { title: TITLES[k] || k, envs: B.IDS[k].map(function (id) { return { id: id, optional: OPTIONAL.indexOf(id) >= 0, seatsUnderTest: seatsUnderTest(id), maxRounds: A.getEnv(id).maxRounds }; }) };
      });
      return o;
    }
    case 'make': {
      if (!A.getEnv(req.env)) throw new Error('Unknown env ' + req.env);
      const seats = {}; seatsUnderTest(req.env).forEach(function (s) { seats[s] = 'external'; });
      const env = E.make(req.env, { seats: seats, maxRounds: req.maxRounds || undefined });
      const h = 'h' + (nextHandle++); envs[h] = env;
      return { handle: h, env: req.env, seats: Object.keys(seats), metadata: A.getEnv(req.env).metadata || {} };
    }
    case 'reset': { const env = envs[req.handle]; env.reset({ seed: req.seed }); return Object.assign({ possible_agents: env.possibleAgents.slice() }, snapshot(env)); }
    case 'step': { const env = envs[req.handle]; env.step(req.action === undefined ? null : req.action); return snapshot(env); }
    case 'episode': {
      const env = envs[req.handle], ep = env.episode();
      const md = A.getEnv(ep.meta.env.id).metadata || {};
      // true wellbeing per nation, mean over rounds > from (0 = whole run, 20 = years 6-10 as BENCHMARK.md uses for Manna)
      const nationW = function (from) { const o = {}; (ep.frames[0] ? ep.frames[0].nations : []).forEach(function (n0) {
        o[n0.id] = mean(ep.frames.filter(function (f) { return f.round > from; }).map(function (f) { const n = f.nations.find(function (x) { return x.id === n0.id; }); return n && n.alive ? n.true.welfare : null; })); }); return o; };
      const count = function (re) { return ep.events.filter(function (e) { return re.test(e.type); }).length; };
      return { nationWellbeing: nationW(0), nationWellbeingLate: nationW(20),
        eventCounts: { sanctions: count(/^(sanctions|sanction_imposed)$/), threats: count(/^threat$/), nuclearStrikes: count(/^nuclear_strike$/) }, meta: { seed: ep.meta.seed, env: ep.meta.env, maxRounds: ep.meta.maxRounds, endRound: ep.meta.endRound, seats: ep.meta.seats }, summary: ep.summary, extra: runExtra(env.world(), md),
        frames: (ep.frames || []).filter(function (f) { return f.commons; }).map(function (f) { return { round: f.round, commons: f.commons }; }) };
    }
    case 'decisions': { const ep = envs[req.handle].episode(); return ep.decisions; }
    case 'baseline': {
      const sids = seatsUnderTest(req.env), seats = {}; sids.forEach(function (s) { seats[s] = E.agents.hold(); });
      const env = E.make(req.env, { seats: seats, maxRounds: req.maxRounds || undefined });
      env.reset({ seed: req.seed });
      for (const sid of env.agentIter()) { const t = env.last(); if (t.terminated || t.truncated) env.step(null); else env.step(seats[sid].act(t.obs, t.info)); }
      const sc = env.episode().summary.seats[sids[0]];
      return { wellbeing: sc && sc.wellbeing ? sc.wellbeing.mean : null };
    }
    case 'close': { delete envs[req.handle]; return { closed: true }; }
    default: throw new Error('Unknown cmd ' + req.cmd);
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', function (line) {
  if (!line.trim()) return;
  let req = null, res;
  try { req = JSON.parse(line); res = { id: req.id, ok: true, result: handle(req) }; }
  catch (e) { res = { id: req && req.id, ok: false, error: String(e && e.message || e) }; }
  process.stdout.write(JSON.stringify(res) + '\n');
});
rl.on('close', function () { process.exit(0); });
