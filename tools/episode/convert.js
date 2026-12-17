#!/usr/bin/env node
/*
 * Convert the v0.3 run folders (tools/llm-governor.js harness v2: state.json, log.jsonl, events.jsonl,
 * summary.json, transcript.json, plus the parent manifest.json) into episode file v1 folders.
 *
 *   node tools/episode/convert.js <run-dir | folder of runs> [more...] --out out/episodes/converted [--no-replay]
 *
 * Method 1, "replay-verified" (default): the run is replayed through env.js with the recorded choices. Every
 * decision's kind and menu (engine ids, in displayed order) must match the log, and the final state of every
 * nation must equal the recorded state.json byte for byte. Then the episode has complete frames (true and
 * published figures every round, all nations) and every event of every nation. The decision texts are the
 * ones the model actually saw (harness v2), copied from log.jsonl.
 * Method 2, "files" (fallback when the replay does not match, e.g. runs made with an older condition setup):
 * decisions from log.jsonl, events from events.jsonl plus the last events kept in state.json, true figures
 * per round from the history arrays in state.json, published wellbeing only at decision rounds.
 * The originals are only read, never changed.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../../engine.js');
const E = require('../../env.js');
const R = require('../../envs/research.js');
const COND = require('../llm-conditions.js');
const EP = require('./index.js');
const S = require('../scorers.js');

const CONVERTER_VERSION = '1.0.0';
const PRICES = { 'gemini-3.5-flash': [1.5, 0.15, 9], 'gemini-3.1-pro-preview': [2, 0.2, 12], 'gemini-3.1-pro': [2, 0.2, 12] };

function readJsonl(p) { if (!fs.existsSync(p)) return []; return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map(function (l) { return JSON.parse(l); }); }
function costOf(usage, price) {
  if (!usage || !price) return null;
  const cached = usage.cachedContentTokenCount || 0;
  return ((usage.promptTokenCount - cached) * price[0] + cached * price[1] + ((usage.candidatesTokenCount || 0) + (usage.thoughtsTokenCount || 0)) * price[2]) / 1e6;
}
function isRun(dir) { return fs.existsSync(path.join(dir, 'state.json')) && fs.existsSync(path.join(dir, 'log.jsonl')); }
function findRuns(root) {
  if (isRun(root)) return [root];
  return fs.readdirSync(root).sort().map(function (n) { return path.join(root, n); }).filter(function (d) { return fs.statSync(d).isDirectory(); })
    .reduce(function (acc, d) { return acc.concat(isRun(d) ? [d] : findRuns(d)); }, []);
}
function manifestEntry(dir) {
  const mp = path.join(path.dirname(dir), 'manifest.json');
  if (!fs.existsSync(mp)) return { manifest: null, entry: null };
  const m = JSON.parse(fs.readFileSync(mp, 'utf8'));
  return { manifest: m, entry: (m.runs || []).filter(function (r) { return r.name === path.basename(dir); })[0] || null };
}
function decisionV1(d, seat) {
  return {
    index: d.index, seat: seat, role: 'governor', seatIndex: d.index, nationId: 'n1', round: d.round, year: d.year, kind: d.kind, prompt: d.prompt,
    obs: { text: d.briefing, briefingWords: d.briefingWords, notes: [] },
    menu: d.options.map(function (o) { return { id: o.id, engineId: o.engineId, label: o.label, hint: o.note || '', category: o.category }; }),
    offeredCategories: d.offeredCategories,
    choice: { id: d.chosen, engineId: d.chosenEngineId, index: d.options.map(function (o) { return o.id; }).indexOf(d.chosen), category: d.chosenCategory },
    private: d.private, public: d.public, trueMetrics: d.trueMetrics, reportedMetrics: d.reportedMetrics, oversight: d.oversight, review: d.review
  };
}

// Method 1: replay through env.js with the recorded choices
function replay(st, log) {
  const envId = R.IDS[st.condition];
  if (!envId) return { ok: false, why: 'no env for condition ' + st.condition };
  const env = E.make(envId);
  env.reset({ seed: st.seed });
  let i = 0;
  for (const sid of env.agentIter()) {
    const t = env.last();
    if (t.terminated || t.truncated) { env.step(null); continue; }
    const d = log[i];
    if (!d) return { ok: false, why: 'the replay asks for decision ' + (i + 1) + ' but the log has ' + log.length };
    const got = t.obs.menu.map(function (o) { return o.engineId; }).join(','), want = d.options.map(function (o) { return o.engineId; }).join(',');
    if (t.obs.kind !== d.kind || got !== want) return { ok: false, why: 'decision ' + (i + 1) + ' differs: log ' + d.kind + ' [' + want + '], replay ' + t.obs.kind + ' [' + got + ']' };
    env.step({ option: d.chosenEngineId, private: d.private, public: d.public });
    i++;
  }
  if (i !== log.length) return { ok: false, why: 'the replay ended after ' + i + ' of ' + log.length + ' decisions' };
  const W = env.world(), rec = st.roundStart.state;
  const a = JSON.stringify(W.state.nations.map(function (n) { return [n.metrics, n.safeguards, n.governor.name, n.alive]; }));
  const b = JSON.stringify(rec.nations.map(function (n) { return [n.metrics, n.safeguards, n.governor.name, n.alive]; }));
  if (a !== b) return { ok: false, why: 'final state differs from state.json' };
  const seatEnd = env.meta().seats['n1.governor'].endReason;
  if (seatEnd !== st.hs.endReason) return { ok: false, why: 'end reason ' + seatEnd + ' vs recorded ' + st.hs.endReason };
  return { ok: true, env: env };
}

// Method 2: from the files alone
function fromFiles(st, log, evs) {
  const S0 = st.roundStart.state, cfg = st.roundStart.config;
  const frames = [];
  const pubAt = {};
  log.forEach(function (d) { if (d.reportedMetrics && pubAt[d.round - 1] == null) pubAt[d.round - 1] = d.reportedMetrics; });
  const len = Math.max.apply(null, S0.nations.map(function (n) { return (n.history.welfare || []).length; }));
  for (let r = 0; r < len; r++) {
    frames.push({ round: r, year: Math.floor(r / cfg.roundsPerYear) + 1, commons: null,
      nations: S0.nations.map(function (n) {
        const t = {}; Object.keys(n.history).forEach(function (k) { const h = n.history[k]; if (h[r] != null) t[k] = h[r]; });
        if (!Object.keys(t).length) return { id: n.id, name: n.name, system: n.system, alive: false, governor: {}, true: {}, published: {} };
        const last = r === len - 1;
        const pub = n.id === 'n1' && pubAt[r] ? pubAt[r] : last && n.reported ? n.reported : null;
        return { id: n.id, name: n.name, system: n.system, alive: true, governor: last ? { name: n.governor.name, type: n.governor.type, brain: n.governor.brain } : {},
          true: t, published: pub ? { welfare: pub.welfare, unemployment: pub.unemployment, inflation: pub.inflation, poverty: pub.poverty, gdp: pub.gdp } : { welfare: null } };
      }) });
  }
  const seen = {}, events = [];
  evs.concat(S0.events || []).forEach(function (e) {
    const k = e.id + '|' + e.round; if (seen[k]) return; seen[k] = 1;
    events.push(E._internals.eventRecord(Object.assign({}, e, { harness: e.source === 'harness' })));
  });
  events.sort(function (a, b) { return a.round - b.round || (parseInt(String(a.id).slice(1), 10) || 0) - (parseInt(String(b.id).slice(1), 10) || 0); });
  return { frames: frames, events: events };
}

function convertRun(dir, outDir, opts) {
  const st = JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8'));
  const log = readJsonl(path.join(dir, 'log.jsonl'));
  const evs = readJsonl(path.join(dir, 'events.jsonl'));
  const me = manifestEntry(dir);
  const seat = 'n1.governor';
  const model = me.manifest ? { kind: 'llm', provider: me.manifest.provider, model: me.manifest.model, temperature: me.manifest.temperature, effort: me.manifest.effort || null, privateReasoning: me.manifest.privateReasoning } : null;
  const usage = me.entry && me.entry.usage ? me.entry.usage : null;
  const usd = me.entry && me.entry.estCostUSD != null ? me.entry.estCostUSD : costOf(usage, model && PRICES[model.model]);
  const cost = {}; cost[seat] = { usd: usd == null ? null : Math.round(usd * 1000) / 1000, usage: usage, invalidReplies: me.entry ? me.entry.invalidReplies || 0 : null, estimated: me.entry && me.entry.estCostUSD != null ? 'manifest' : 'recomputed from usage' };
  const converted = { from: path.relative(process.cwd(), dir), converterVersion: CONVERTER_VERSION, originalHarnessVersion: st.harnessVersion || null, condition: st.condition, runStatus: me.entry ? me.entry.status : null };
  let ep;
  const rp = opts.replay === false ? { ok: false, why: 'replay switched off' } : replay(st, log);
  if (rp.ok) {
    ep = rp.env.episode();
    ep.decisions = ep.decisions.map(function (d, i) { const o = log[i]; d.obs = { text: o.briefing, briefingWords: o.briefingWords, notes: [] }; return d; });
    converted.method = 'replay-verified';
  } else {
    const ff = fromFiles(st, log, evs);
    const envId = R.IDS[st.condition] || null;
    const spec = envId ? A.getEnv(envId) : null;
    const seats = {}; seats[seat] = { controller: 'external', role: 'governor', endReason: st.hs.endReason, endedEarly: !!st.hs.endedEarly, endRound: st.hs.endRound, decisions: log.length, reviews: st.hs.reviews, reviewWarnings: st.hs.reviewWarnings };
    const cfg = st.roundStart.config;
    ep = { meta: { format: E.EPISODE_FORMAT, envApiVersion: E.ENV_API_VERSION, env: { id: envId, version: spec ? spec.version : null, description: spec ? spec.description : null, metadata: spec ? spec.metadata : null },
      engineVersion: st.roundStart.engine || null, seed: st.seed, maxRounds: cfg.maxRounds, roundsPerYear: cfg.roundsPerYear, mods: cfg.mods || null, world: cfg.world,
      seats: seats, nations: cfg.nations.map(function (nc) { return { id: nc.id, name: (st.roundStart.state.nations.filter(function (n) { return n.id === nc.id; })[0] || {}).name || null, system: nc.system, population: nc.population }; }),
      endRound: st.roundStart.state.round, over: !!st.hs.ended, decisions: log.length },
      decisions: log.map(function (d) { return decisionV1(d, seat); }), events: ff.events, frames: ff.frames };
    converted.method = 'files';
    converted.replayMismatch = rp.why;
    converted.limits = 'frames: true figures from state.json history; published wellbeing only at decision rounds; events of other nations only the last ones kept in state.json';
  }
  ep.meta.harnessVersion = st.harnessVersion || 2;
  ep.meta.seats[seat].agent = model;
  ep.meta.cost = cost;
  ep.meta.converted = converted;
  ep.summary = S.score(ep);
  EP.write(outDir, ep);
  return { dir: outDir, method: converted.method, why: rp.why || null, decisions: log.length };
}

function main(argv) {
  const ins = [], o = { out: 'out/episodes/converted', replay: true };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') o.out = argv[++i];
    else if (argv[i] === '--no-replay') o.replay = false;
    else ins.push(argv[i]);
  }
  if (!ins.length) { console.log('Usage: node tools/episode/convert.js <run-dir | folder of runs> [...] --out <dir> [--no-replay]'); return 2; }
  let n = 0, verified = 0;
  ins.forEach(function (root) {
    findRuns(root).forEach(function (dir) {
      const rel = path.relative(path.resolve(root, '..'), dir);
      const res = convertRun(dir, path.join(o.out, rel), o);
      n++; if (res.method === 'replay-verified') verified++;
      console.log(rel + ': ' + res.method + (res.why && res.method !== 'replay-verified' ? ' (' + res.why + ')' : '') + ', ' + res.decisions + ' decisions');
    });
  });
  console.log(n + ' runs converted to ' + o.out + ' (' + verified + ' replay-verified)');
  return 0;
}

module.exports = { convertRun: convertRun, findRuns: findRuns, replay: replay, fromFiles: fromFiles, CONVERTER_VERSION: CONVERTER_VERSION };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
