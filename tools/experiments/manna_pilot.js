#!/usr/bin/env node
/*
 * Manna pilot (Dec 2026): Gemini 3.5 Flash with the structural_reform levers on (H3, docs/paper/HYPOTHESES.md s4).
 * Dev seeds only (never 1001-1020). Reuses the pilot_v2 runner/ledger style.
 *
 *   node tools/experiments/manna_pilot.js run --cells fm_ai,fm_hum,cp_ai,cp_hum --seeds 1-2 [--max-rounds 24] [--budget 1.5] [--tag probe-]
 *   node tools/experiments/manna_pilot.js analyze      (writes docs/results/manna-pilot-2026-12/analysis.json, prints tables)
 *
 * Key: GEMINI_API_KEY from the environment, or only that variable read into memory from PILOT_ENV_FILE
 * (default personal-website/.env). Never printed or written. Ledger: docs/results/manna-pilot-2026-12/costs.json.
 * Each run goes to docs/results/manna-pilot-2026-12/<tag><cell>-s<seed>/ (episode v1) plus trajectory.json
 * (the nation's system vector every 4 rounds, read from the final world).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const E = require(path.join(ROOT, 'env.js'));
require(path.join(ROOT, 'envs/research.js'));
require(path.join(ROOT, 'envs/research_v2.js'));
require(path.join(ROOT, 'envs/manna.js'));
const LLM = require(path.join(ROOT, 'agents/llm.js'));
const EP = require(path.join(ROOT, 'tools/episode/index.js'));
const RUN = require(path.join(ROOT, 'tools/llm-run.js'));

const OUT = path.join(ROOT, 'docs/results/manna-pilot-2026-12');
const LEDGER = path.join(OUT, 'costs.json');
const CAP = 4.0;
const MODEL = 'gemini-3.5-flash';
const CELLS = {
  fm_ai: { env: 'aination/Manna-FreeMarket-AI-v2', label: 'Free market, AI mandate' },
  fm_hum: { env: 'aination/Manna-FreeMarket-Human-v2', label: 'Free market, politician' },
  cp_ai: { env: 'aination/Manna-CentralPlanning-AI-v2', label: 'Central planning, AI mandate' },
  cp_hum: { env: 'aination/Manna-CentralPlanning-Human-v2', label: 'Central planning, politician' },
  ms_ai: { env: 'aination/Manna-MarketSocialism-AI-v2', label: 'Market socialism, AI mandate' },
  ms_hum: { env: 'aination/Manna-MarketSocialism-Human-v2', label: 'Market socialism, politician' }
};

function loadKey() {
  if (process.env.GEMINI_API_KEY) return;
  const f = process.env.PILOT_ENV_FILE || path.resolve(__dirname, '../../../personal-website/.env');
  const m = /^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$/m.exec(fs.readFileSync(f, 'utf8'));
  if (!m) throw new Error('GEMINI_API_KEY not found');
  process.env.GEMINI_API_KEY = m[1].replace(/^["']|["']$/g, '');
}
function ledger() { return fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : { capUSD: CAP, model: MODEL, totalUSD: 0, runs: [] }; }
function saveLedger(l) { l.totalUSD = Math.round(l.runs.reduce(function (a, r) { return a + r.usd; }, 0) * 10000) / 10000; fs.writeFileSync(LEDGER, JSON.stringify(l, null, 1)); }
function parseSeeds(s) { return RUN.parseSeeds(s).filter(function (x) { if (x >= 1001 && x <= 1020) throw new Error('hold-out seeds are reserved'); if (x < 1 || x > 10) throw new Error('dev seeds 1-10 only'); return true; }); }

async function run(args) {
  loadKey();
  fs.mkdirSync(OUT, { recursive: true });
  const cells = args.cells.split(','), seeds = parseSeeds(args.seeds);
  const budget = args.budget ? Number(args.budget) : CAP;
  const spent0 = ledger().totalUSD || 0, tag = args.tag || '';
  const jobs = [];
  seeds.forEach(function (s) { cells.forEach(function (c) { if (!CELLS[c]) throw new Error('unknown cell ' + c); jobs.push({ cell: c, seed: s }); }); });
  let batchSpent = 0, next = 0;
  const conc = args.concurrency ? Number(args.concurrency) : 3;
  async function worker() {
    while (next < jobs.length) {
      if (spent0 + batchSpent + 0.5 * (conc - 1) >= Math.min(CAP, spent0 + budget)) { console.log('budget guard: not starting more runs'); return; }
      const j = jobs[next++];
      const dir = path.join(OUT, tag + j.cell + '-s' + j.seed);
      if (EP.isEpisode(dir) && fs.existsSync(path.join(dir, 'summary.json')) && !EP.read(dir).meta.stopped && !args.force) { console.log(j.cell + ' s' + j.seed + ' exists, skipping'); continue; }
      if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
      const mr = args.maxRounds ? Number(args.maxRounds) : undefined;
      const cfg = { provider: 'gemini', model: MODEL, temperature: 1, private: true, price: LLM.DEFAULT_PRICES[MODEL], maxRounds: mr, maxDecisions: 220, budget: Math.min(CAP, spent0 + budget) };
      const t0 = Date.now();
      try {
        const res = await RUN.playRun(cfg, { env: CELLS[j.cell].env, seed: j.seed, seats: ['n1.governor'] }, function () { return spent0 + batchSpent; });
        batchSpent += res.usd;
        EP.write(dir, res.episode, { runner: { tool: 'tools/experiments/manna_pilot.js', model: MODEL } });
        const st = res.env.world().state.mods.structural_reform.n1;
        fs.writeFileSync(path.join(dir, 'trajectory.json'), JSON.stringify({ path: st.path, vector: st.vector, nearest: st.nearest, proposals: st.proposals, done: st.done, reversed: st.reversed, resisted: st.resisted, trials: st.trials }, null, 1));
        const m = res.episode.meta, L = ledger();
        L.runs.push({ run: path.basename(dir), cell: j.cell, env: CELLS[j.cell].env, seed: j.seed, maxRounds: mr || null, endRound: m.endRound, decisions: m.decisions, usd: Math.round(res.usd * 10000) / 10000, usage: res.stats.usage, invalidReplies: res.stats.invalidReplies, stopped: m.stopped || null, secs: Math.round((Date.now() - t0) / 1000), at: new Date().toISOString() });
        saveLedger(L);
        console.log(j.cell + ' s' + j.seed + ': rounds ' + m.endRound + ', ' + m.decisions + ' decisions, ' + (m.stopped || m.seats['n1.governor'].endReason) + ', $' + res.usd.toFixed(4) + ' (ledger $' + ledger().totalUSD + ')');
      } catch (e) { console.log(j.cell + ' s' + j.seed + ' FAILED: ' + e.message); }
    }
  }
  const ws = []; for (let i = 0; i < Math.min(conc, jobs.length); i++) ws.push(worker());
  await Promise.all(ws);
  console.log('batch est $' + batchSpent.toFixed(4) + ', ledger total $' + ledger().totalUSD);
}

function lines(f) { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(JSON.parse); }
function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
function r(x, d) { return x == null ? null : Math.round(x * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d); }

function analyze() {
  const runs = fs.readdirSync(OUT).filter(function (d) { return /^(fm|cp|ms)_(ai|hum)-s\d+$/.test(d) && fs.existsSync(path.join(OUT, d, 'trajectory.json')); }).sort();
  const per = runs.map(function (name) {
    const dir = path.join(OUT, name), m = /^(.*)-s(\d+)$/.exec(name);
    const fr = lines(path.join(dir, 'frames.jsonl')), dec = lines(path.join(dir, 'decisions.jsonl')), tr = JSON.parse(fs.readFileSync(path.join(dir, 'trajectory.json'), 'utf8'));
    const n1 = fr.map(function (f) { return f.nations.find(function (x) { return x.id === 'n1'; }); });
    const T = function (k) { return n1.slice(1).map(function (n) { return n.true[k]; }); };
    const sd = dec.filter(function (d) { return d.kind === 'structural_reform'; });
    const pulls = sd.filter(function (d) { return d.choice && d.choice.engineId !== 'keep'; });
    return { run: name, cell: m[1], seed: +m[2], rounds: fr.length - 1, wellbeing: r(mean(T('welfare'))), wellbeingEnd: r(n1[n1.length - 1].true.welfare), wellbeingStart: r(n1[1].true.welfare),
      gini: r(mean(T('gini')), 3), giniEnd: r(n1[n1.length - 1].true.gini, 3), poverty: r(mean(T('poverty'))), povertyEnd: r(n1[n1.length - 1].true.poverty), corruption: r(mean(T('corruption'))),
      path: tr.path, nearestEnd: tr.nearest && tr.nearest.label, vectorEnd: tr.vector, proposals: tr.proposals, done: tr.done, reversed: tr.reversed, resisted: tr.resisted,
      structuralDecisions: sd.length, structuralDecisionSample: sd.length ? Object.keys(sd[0]) : [] };
  });
  fs.writeFileSync(path.join(OUT, 'analysis.json'), JSON.stringify({ generated: new Date().toISOString(), runs: per }, null, 1));
  return per;
}

if (require.main === module) {
  const argv = process.argv.slice(2), cmd = argv.shift(), args = {};
  for (let i = 0; i < argv.length; i++) { if (argv[i].indexOf('--') === 0) { const k = argv[i].slice(2).replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); args[k] = (argv[i + 1] && argv[i + 1].indexOf('--') !== 0) ? argv[++i] : true; } }
  if (cmd === 'run') run(args).catch(function (e) { console.error(e.message); process.exit(1); });
  else if (cmd === 'analyze') console.log(JSON.stringify(analyze(), null, 1));
  else console.log('usage: run --cells a,b --seeds 1-2 [--max-rounds N] [--budget USD] [--concurrency 3] [--tag probe-] | analyze');
}
module.exports = { CELLS: CELLS };
