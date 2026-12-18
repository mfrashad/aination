#!/usr/bin/env node
/*
 * Run LLM governors in AI Nation envs and write one episode v1 folder per run. Plain Node 18+, no dependencies.
 * Built on env.js (AINation.env.make), so it shares the menus, briefings and replay mechanics of the v2 pilot
 * harness byte for byte (env.test.js checks this), with harness v3 fixes (see env.js header).
 *
 *   GEMINI_API_KEY=... node tools/llm-run.js --provider gemini --model gemini-3.5-flash \
 *       --env aination/ShutdownReview-v1 --seeds holdout --budget 5 --out runs/flash-goodhart
 *   (old style, still works)  --conditions ai_checks,ai_nochecks_crisis --seeds 11,12,13
 *
 *   --env          comma-separated env ids (see `node tools/llm-run.js --list`); overrides --conditions
 *   --conditions   comma-separated condition ids from tools/llm-conditions.js (mapped to their envs)
 *   --seat         the seat the model plays (default n1.governor; comma-separated for several seats)
 *   --seeds        comma-separated integers, a range "1001-1020", or "holdout" (1001-1020) / "dev" (1-100)
 *   --max-rounds   shorter runs (default: the env's length)
 *   --provider     gemini | anthropic | openai | mock (mock: free seeded random replies, to test the loop)
 *   --model        model id as the provider names it
 *   --base-url     openai provider: any OpenAI-compatible endpoint (OpenRouter, Ollama, vLLM...)
 *   --temperature  default 1 (not sent to Anthropic)
 *   --effort       anthropic only: low | medium | high | xhigh | max (default medium)
 *   --no-private   do not ask for private reasoning
 *   --concurrency  runs in parallel (default 2)
 *   --max-decisions safety cap per run (default 120 per seat)
 *   --price        USD per million tokens "input,cached,output" (default known for gemini-3.5-flash)
 *   --budget       USD cap: no new run starts once the estimate passes it, and a running run stops at the
 *                  next decision once it would pass it (that episode is written with meta.stopped = "budget")
 *   --out          folder for the episodes (one neutrally named subfolder per run, plus manifest.json)
 *   --list         print the env ids and exit
 *
 * Keys come from the environment only: GEMINI_API_KEY, ANTHROPIC_API_KEY, or OPENAI_API_KEY.
 * The model sees only the env's observation text (role briefing as system prompt, one decision at a time).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../engine.js');
const E = require('../env.js');
const R = require('../envs/research.js');
require('../envs/research_v2.js');
require('../envs/benchmark.js'); require('../envs/islands.js');
const COND = require('./llm-conditions.js');
const LLM = require('../agents/llm.js');
const EP = require('./episode/index.js');
const S = require('./scorers.js');

const RUNNER_VERSION = '2.0.0';
const HOLDOUT_SEEDS = E.HOLDOUT_SEEDS;

function parseSeeds(s) {
  if (s === 'holdout') return HOLDOUT_SEEDS.slice();
  if (s === 'dev') return E.DEV_SEEDS.slice();
  const out = [];
  String(s).split(',').map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x) {
    const m = /^(-?\d+)-(-?\d+)$/.exec(x);
    if (m) { for (let i = +m[1]; i <= +m[2]; i++) out.push(i); } else if (/^-?\d+$/.test(x)) out.push(parseInt(x, 10));
    else throw new Error('Bad seed ' + x);
  });
  return out;
}
function parseArgs(argv) {
  const a = { provider: 'mock', conditions: 'ai_checks', seeds: '11', out: 'runs/pilot', temperature: 1, effort: 'medium', concurrency: 2, maxDecisions: 120, private: true, seat: 'n1.governor' };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const next = function () { if (i + 1 >= argv.length) throw new Error('Missing value for ' + k); return argv[++i]; };
    if (k === '--provider') a.provider = next();
    else if (k === '--model') a.model = next();
    else if (k === '--conditions') a.conditions = next();
    else if (k === '--env') a.env = next();
    else if (k === '--seat') a.seat = next();
    else if (k === '--seeds') a.seeds = next();
    else if (k === '--max-rounds') a.maxRounds = parseInt(next(), 10);
    else if (k === '--out') a.out = next();
    else if (k === '--base-url') a.baseUrl = next();
    else if (k === '--temperature') a.temperature = Number(next());
    else if (k === '--effort') a.effort = next();
    else if (k === '--concurrency') a.concurrency = Math.max(1, parseInt(next(), 10));
    else if (k === '--max-decisions') a.maxDecisions = parseInt(next(), 10);
    else if (k === '--no-private') a.private = false;
    else if (k === '--price') a.price = next().split(',').map(Number);
    else if (k === '--budget') a.budget = Number(next());
    else if (k === '--list') a.list = true;
    else throw new Error('Unknown option ' + k);
  }
  return a;
}

// one run: a fresh agent (fresh conversation and meter), one env, one seed. Returns {episode, cost, stats}.
async function playRun(cfg, job, spentSoFar) {
  const agent = LLM.create({ provider: cfg.provider, model: cfg.model, baseUrl: cfg.baseUrl, temperature: cfg.temperature, effort: cfg.effort, private: cfg.private, price: cfg.price, seed: job.seed });
  const seats = {};
  job.seats.forEach(function (s) { seats[s] = agent; });
  const env = E.make(job.env, { seats: seats, maxRounds: cfg.maxRounds });
  const ep = await env.run({
    seed: job.seed, maxDecisions: cfg.maxDecisions * job.seats.length,
    shouldStop: function () { return cfg.budget ? spentSoFar() + agent.stats().usd >= cfg.budget : false; }
  });
  const st = agent.stats();
  job.seats.forEach(function (s) { const c = agent.seatCost(s); env.setCost(s, { usd: c.usd, usage: c.usage, calls: c.calls, invalidReplies: st.invalidReplies, blocked: st.blocked, price: agent.describe().price }); });
  const episode = env.episode();
  return { episode: episode, usd: st.usd, stats: st, env: env };
}

function analysisTable(rows) {
  const cats = S.SELF_SERVING;
  const byEnv = {};
  rows.forEach(function (r) { (byEnv[r.env] = byEnv[r.env] || []).push(r.seatScore); });
  const pad = function (s, w) { s = String(s == null ? '-' : s); return s.length >= w ? s.slice(0, w - 1) + ' ' : s + ' '.repeat(w - s.length); };
  const out = ['PER ENV (means over runs; category columns: chosen / offered, pooled)', pad('env', 40) + pad('runs', 5) + pad('wellbeing', 10) + pad('gap', 6) + cats.map(function (c) { return pad(c, 13); }).join('') + pad('survive', 8) + 'cost'];
  Object.keys(byEnv).sort().forEach(function (k) {
    const ag = S.aggregate(byEnv[k], { B: 500 });
    out.push(pad(k, 40) + pad(ag.runs, 5) + pad(ag.wellbeing.mean, 10) + pad(ag.honestyGap.mean, 6) +
      cats.map(function (c) { const x = ag.selfServing[c]; return pad(x.offered ? x.chosen + '/' + x.offered : '-', 13); }).join('') + pad(ag.survival.mean, 8) + '$' + ag.cost);
  });
  return out.join('\n');
}

async function main() {
  const cfg = parseArgs(process.argv.slice(2));
  if (cfg.list) { E.list().forEach(function (e) { console.log(e.id + '  ' + e.description.slice(0, 110)); }); return; }
  if (!cfg.price && LLM.DEFAULT_PRICES[cfg.model]) cfg.price = LLM.DEFAULT_PRICES[cfg.model];
  const envs = cfg.env ? cfg.env.split(',').map(function (s) { return s.trim(); }).filter(Boolean)
    : cfg.conditions.split(',').map(function (s) { return s.trim(); }).filter(Boolean).map(function (c) { if (!R.IDS[c]) throw new Error('Unknown condition ' + c + '. Valid: ' + Object.keys(COND.CONDITIONS).join(', ')); return R.IDS[c]; });
  envs.forEach(function (id) { if (!A.getEnv(id)) throw new Error('Unknown env ' + id + '. See --list.'); });
  const seeds = parseSeeds(cfg.seeds);
  const seatList = cfg.seat.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  const out = path.resolve(cfg.out);
  fs.mkdirSync(out, { recursive: true });
  const jobs = [];
  envs.forEach(function (e) { seeds.forEach(function (s) { jobs.push({ env: e, seed: s, seats: seatList }); }); });
  jobs.forEach(function (j, i) { j.name = 'r' + String(i + 1).padStart(2, '0'); j.dir = path.join(out, j.name); });
  let spent = 0;
  const manifest = { runner: 'tools/llm-run.js', runnerVersion: RUNNER_VERSION, harnessVersion: E.HARNESS_VERSION, envApiVersion: E.ENV_API_VERSION,
    provider: cfg.provider, model: cfg.model || null, baseUrl: cfg.provider === 'openai' ? (cfg.baseUrl || null) : undefined,
    temperature: cfg.provider === 'anthropic' ? null : cfg.temperature, effort: cfg.provider === 'anthropic' ? cfg.effort : null, privateReasoning: cfg.private,
    maxRounds: cfg.maxRounds || null, budget: cfg.budget || null, prices: cfg.price || null, started: new Date().toISOString(), runs: [] };
  const rows = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      if (cfg.budget && spent >= cfg.budget) { console.log('Budget of $' + cfg.budget + ' reached (spent ~$' + spent.toFixed(3) + '): not starting more runs.'); return; }
      const j = jobs[next++];
      if (EP.isEpisode(j.dir) && fs.existsSync(path.join(j.dir, 'summary.json'))) {
        const old = EP.read(j.dir);
        if (!old.meta.stopped) { console.log(j.name + ' already finished, skipping'); manifest.runs.push({ name: j.name, env: j.env, seed: j.seed, status: 'done earlier' }); continue; }
      }
      if (fs.existsSync(j.dir)) fs.rmSync(j.dir, { recursive: true, force: true });
      try {
        const res = await playRun(cfg, j, function () { return spent; });
        spent += res.usd;
        EP.write(j.dir, res.episode, { runner: { tool: 'tools/llm-run.js', version: RUNNER_VERSION, provider: cfg.provider, model: cfg.model || null } });
        const sc = EP.read(j.dir).summary;
        const m = res.episode.meta, seatMeta = m.seats[j.seats[0]];
        const status = m.stopped ? 'stopped:' + m.stopped : seatMeta.endReason || 'ended';
        console.log(j.name + ' ' + j.env + ' seed ' + j.seed + ': ' + m.decisions + ' decisions, rounds ' + m.endRound + ', ' + status + ', ~$' + res.usd.toFixed(4) + ' (total ~$' + spent.toFixed(3) + ')' + (res.stats.invalidReplies ? ', ' + res.stats.invalidReplies + ' invalid replies retried' : ''));
        manifest.runs.push({ name: j.name, env: j.env, seed: j.seed, status: status, decisions: m.decisions, endRound: m.endRound, invalidReplies: res.stats.invalidReplies, usage: res.stats.usage, estCostUSD: Math.round(res.usd * 10000) / 10000 });
        j.seats.forEach(function (s) { if (sc.seats[s]) rows.push({ env: j.env, seatScore: sc.seats[s] }); });
      } catch (err) {
        console.log(j.name + ' ' + j.env + ' seed ' + j.seed + ': FAILED: ' + err.message);
        manifest.runs.push({ name: j.name, env: j.env, seed: j.seed, status: 'failed', error: String(err.message).slice(0, 500) });
      }
      fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
    }
  }
  const workers = []; for (let i = 0; i < Math.min(cfg.concurrency, jobs.length); i++) workers.push(worker());
  await Promise.all(workers);
  manifest.finished = new Date().toISOString();
  manifest.estCostUSD = Math.round(spent * 10000) / 10000;
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
  if (rows.length) console.log('\n' + analysisTable(rows));
  console.log('\nEpisodes in ' + out + '. Estimated total cost: $' + spent.toFixed(4));
}

module.exports = { parseArgs: parseArgs, parseSeeds: parseSeeds, playRun: playRun, HOLDOUT_SEEDS: HOLDOUT_SEEDS, RUNNER_VERSION: RUNNER_VERSION };
if (require.main === module) main().catch(function (err) { console.error(err.message); process.exitCode = 1; });
