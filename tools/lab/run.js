#!/usr/bin/env node
/*
 * Hypothesis Lab runner (docs/LAB.md). One change between A and B, same world and seeds, a verdict and a notebook entry.
 *
 *   node tools/lab/run.js tests/rq5-ubi-captured-rules.json            run a test file
 *   node tools/lab/run.js --inline '<test json>' [--save]               run a test given inline (the playground copies this)
 *   node tools/lab/run.js --ask "Does UBI cut poverty in a captured state?"          Haiku writes the test JSON; shown only
 *   node tools/lab/run.js --ask "..." --yes                             ... saved to tests/<id>.json and run
 *   node tools/lab/run.js <test> --dry                                  show the A -> B diff and the plan, run nothing
 *   node tools/lab/run.js --reindex                                     rebuild lab/index.json (+ site/lab/index.json)
 *
 * Options: --brain rules|haiku|gemini-flash   --seeds 1-40   --rounds 24   --max-calls 700 (haiku)   --budget 2 (USD, gemini)
 *          --effort medium (haiku; the CLI's CLAUDE_EFFORT, pinned so the launching shell does not leak in)
 *          --concurrency 4   --no-video   --out lab   --replace (overwrite today's folder for this id instead of -2, -3 ...)
 *
 * Output: lab/<date>-<id>/ test.json, episodes/<A|B>-s<seed>/ (episode file v1), results.json, verdict.md,
 * usage.json + calls.jsonl (LLM brains), story-A.json / story-B.json and video-A.mp4 / video-B.mp4 (or video: pending).
 * Pairs: run i of A and run i of B share seed i. Only complete pairs count. Hold-out seeds 1001-1020 are refused
 * unless the test says "confirmatory": true.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const A = require('../../engine.js');
const E = require('../../env.js');
const L = require('./core.js');
const EP = require('../episode');
const B = require('./brains.js');

// ---------------------------------------------------------------- registries (every env the lab can use as a base)
function loadRegistries() {
  ['research.js', 'research_v2.js', 'capture.js', 'manna.js', 'coordination.js', 'islands.js', 'benchmark.js'].forEach(f => {
    try { require(path.join(ROOT, 'envs', f)); } catch (e) { console.warn('lab: envs/' + f + ' not loaded: ' + e.message.split('\n')[0]); }
  });
  ['mods/laws/laws.js', 'mods/examples/food_reserve.js', 'mods/examples/shutdown_review.js', 'mods/realism', 'mods/capture', 'mods/structural/structural_reform.js',
    'mods/diplomacy/diplomacy.js', 'mods/trade/trade.js', 'mods/review/goodhart_review.js'].forEach(f => {
    try { require(path.join(ROOT, f)); } catch (e) { /* optional */ }
  });
}
let CAP = null;
function ctxFor() {
  if (!CAP) { try { CAP = require('../../mods/capture'); } catch (e) { CAP = null; } }
  const modIds = {}; A.mods().forEach(m => { modIds[m.id] = m; });
  return {
    A, E,
    hasEnv: id => !!A.getEnv(id), hasMod: id => !!modIds[id], modInfo: id => modIds[id] || null,
    systems: Object.keys(A.SYSTEMS),
    stakesGovernor: CAP ? (p => CAP.personal_stakes.governor(p)) : null
  };
}

// ---------------------------------------------------------------- args
function parseArgs(argv) {
  const a = { file: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => argv[++i];
    if (k === '--ask') a.ask = v();
    else if (k === '--yes') a.yes = true;
    else if (k === '--inline') a.inline = v();
    else if (k === '--save') a.save = true;
    else if (k === '--brain') a.brain = v();
    else if (k === '--seeds') a.seeds = v();
    else if (k === '--rounds') a.rounds = +v();
    else if (k === '--max-calls') a.maxCalls = +v();
    else if (k === '--budget') a.budget = +v();
    else if (k === '--concurrency') a.concurrency = +v();
    else if (k === '--effort') a.effort = v();
    else if (k === '--no-video') a.noVideo = true;
    else if (k === '--out') a.out = v();
    else if (k === '--replace') a.replace = true;
    else if (k === '--dry') a.dry = true;
    else if (k === '--reindex') a.reindex = true;
    else if (k === '-h' || k === '--help') a.help = true;
    else if (!a.file) a.file = k;
    else throw new Error('unexpected argument ' + k);
  }
  return a;
}

// ---------------------------------------------------------------- one episode
async function runEpisode(job, ctx, brain, opts) {
  const prep = job.prep, seat = prep.seat;
  const mk = L.clone(prep.opts);
  let agent = null;
  if (seat) {
    const ruleBrain = L.ruleBrainFor(prep.envId, seat, ctx, job.seed);
    agent = brain.agent({ envId: prep.envId, seat, seed: job.seed, arm: job.arm.toUpperCase(), ruleBrain });
    mk.seats = Object.assign({}, mk.seats || {}); mk.seats[seat] = agent;
  }
  const env = E.make(prep.envId, mk);
  env.reset({ seed: job.seed });
  let stopped = null;
  const t0 = Date.now();
  for (const sid of env.agentIter()) {
    const st = env.last();
    if (st.terminated || st.truncated) { env.step(null); continue; }
    if (brain.stopped) { stopped = brain.stopped; break; }
    let act;
    try { act = await agent.act(st.obs, st.info, sid); }
    catch (e) { if (e.stopRun) { stopped = e.reason; break; } throw e; }
    env.step(act);
  }
  if (seat && agent && agent.seatCost) env.setCost(seat, agent.seatCost(seat));
  const ep = env.episode();
  if (stopped) { ep.meta.stopped = stopped; ep.meta.incomplete = true; }
  ep.meta.lab = { test: opts.test.id, arm: job.arm, armLabel: opts.test[job.arm].label, baseEnv: prep.baseEnv, change: prep.change, brain: opts.test.brain, labVersion: L.LAB_VERSION };
  const dir = path.join(opts.folder, 'episodes', job.arm.toUpperCase() + '-s' + job.seed);
  EP.write(dir, ep);
  return { ep, dir, stopped, ms: Date.now() - t0 };
}
function rowOf(test, ep, info, res) {
  const values = {}, cnt = {};
  test.measures.forEach(m => { values[m] = L.extract(ep, m, info); const c = L.counts(ep, m, info); if (c) cnt[m] = c; });
  const ms = info.seat && ep.meta.seats[info.seat];
  return { seed: ep.meta.seed, complete: !res.stopped, stopped: res.stopped || null, dir: path.relative(ROOT, res.dir), values, counts: cnt,
    decisions: info.seat ? ep.decisions.filter(d => d.seat === info.seat).length : 0, endRound: ep.meta.endRound,
    endReason: ms ? ms.endReason : null, endedEarly: ms ? !!ms.endedEarly : false, ms: res.ms };
}

// ---------------------------------------------------------------- analysis (tools/lab/core.js analyse, shared with the browser tab)
const analyse = L.analyse;

// ---------------------------------------------------------------- files
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function folderFor(test, o) {
  const root = path.resolve(ROOT, o.out || 'lab');
  let base = path.join(root, today() + '-' + L.slug(test.id)), f = base, k = 2;
  if (o.replace) { if (fs.existsSync(f)) fs.rmSync(path.join(f, 'episodes'), { recursive: true, force: true }); return f; }
  while (fs.existsSync(f)) f = base + '-' + (k++);
  return f;
}
function fmtCell(x, unit) { return L.fmtNum(x, unit); }
function verdictMd(test, res) {
  const P = res.measures[test.primary], v = P.verdict, u = P.unit;
  const lines = [];
  lines.push('# ' + test.question, '');
  lines.push('**' + L.LABEL_WORDS[v.label] + '.** ' + res.words.replace(/^[^.]*\.\s*/, ''), '');
  lines.push('- A: ' + test.a.label + ' · B: ' + test.b.label);
  lines.push('- Change (A -> B): ' + res.diff.map(d => d.words).join('; '));
  lines.push('- Brain: ' + test.brain + ' · seeds ' + L.seedsLabel(test.seeds) + ' · ' + (test.rounds || 'env default') + ' rounds · ' + v.n + ' complete pairs' + (res.complete ? '' : ' (INCOMPLETE)') + (res.unreliable ? ' · UNRELIABLE: ' + res.unreliable : ''));
  lines.push('- Primary: ' + P.label + ', predicted ' + test.direction + ' · SESOI ' + L.fmtDiff(test.sesoi, u).replace(/^\+/, ''), '');
  lines.push('## Primary measure', '');
  lines.push('| | A: ' + test.a.label + ' | B: ' + test.b.label + ' | B - A (mean) | 95% bootstrap CI | B higher / lower / same | permutation p |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  lines.push('| ' + P.label + ' | ' + fmtCell(P.meanA, u) + ' | ' + fmtCell(P.meanB, u) + ' | ' + L.fmtDiff(v.mean, u) + ' | ' + L.fmtDiff(v.ci[0], u) + ' to ' + L.fmtDiff(v.ci[1], u) + ' | ' + v.signs.up + ' / ' + v.signs.down + ' / ' + v.signs.tie + ' | ' + L.fmtP(v.p) + ' |', '');
  lines.push('## Secondary measures', '');
  lines.push('| measure | A | B | B - A | 95% CI | label | chosen / offered (A; B) |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  test.measures.filter(m => m !== test.primary).forEach(m => {
    const M = res.measures[m], w = M.verdict;
    const po = M.pooled ? (M.pooled.a ? M.pooled.a.chosen + '/' + M.pooled.a.offered : '-') + '; ' + (M.pooled.b ? M.pooled.b.chosen + '/' + M.pooled.b.offered : '-') : '';
    lines.push('| ' + M.label + ' | ' + fmtCell(M.meanA, M.unit) + ' | ' + fmtCell(M.meanB, M.unit) + ' | ' + L.fmtDiff(w.mean, M.unit) + ' | ' + (w.n >= 2 ? L.fmtDiff(w.ci[0], M.unit) + ' to ' + L.fmtDiff(w.ci[1], M.unit) : 'n/a') + ' | ' + w.label + ' (n ' + w.n + ') | ' + po + ' |');
  });
  lines.push('', '## Per seed (' + P.label + ')', '', '| seed | A | B | B - A |', '| --- | --- | --- | --- |');
  P.pairs.forEach(p => lines.push('| ' + p.seed + (p.seed === res.typicalSeed ? ' (typical)' : '') + ' | ' + fmtCell(p.a, u) + ' | ' + fmtCell(p.b, u) + ' | ' + (p.diff == null ? 'incomplete' : L.fmtDiff(p.diff, u)) + ' |'));
  lines.push('', '## Caveats', '');
  res.caveats.forEach(c => lines.push('- ' + c));
  if (res.usage && res.usage.calls) lines.push('', '## Usage', '', '- ' + JSON.stringify(res.usage));
  lines.push('', '## Video', '', res.video && res.video.status === 'rendered' ? '- A: ' + res.video.a + '\n- B: ' + res.video.b : '- video: pending. Render later with `' + res.video.command + '`' + (res.video.error ? ' (last attempt: ' + res.video.error + ')' : ''));
  lines.push('', '## Reproduce', '', '```', res.reproduce, '```', '');
  return lines.join('\n');
}

// ---------------------------------------------------------------- the notebook index
function reindex(o) {
  const root = path.resolve(ROOT, (o && o.out) || 'lab');
  if (!fs.existsSync(root)) fs.mkdirSync(root, { recursive: true });
  const tests = fs.readdirSync(root).filter(n => fs.existsSync(path.join(root, n, 'results.json'))).map(n => {
    const r = JSON.parse(fs.readFileSync(path.join(root, n, 'results.json'), 'utf8')), P = r.measures[r.test.primary];
    return { id: r.test.id, folder: path.relative(ROOT, path.join(root, n)), date: r.date, question: r.test.question, a: r.test.a.label, b: r.test.b.label,
      baseEnv: r.test.base.env, change: r.diff.map(d => d.words).join('; '), brain: r.test.brain, n: P.verdict.n, seeds: L.seedsLabel(r.test.seeds), holdout: r.test.seeds.some(L.isHoldout),
      primary: r.test.primary, primaryLabel: P.label, unit: P.unit, direction: r.test.direction, label: P.verdict.label, effect: { mean: P.verdict.mean, lo: P.verdict.ci[0], hi: P.verdict.ci[1] },
      meanA: P.meanA, meanB: P.meanB, signs: P.verdict.signs, p: P.verdict.p, words: r.words, complete: r.complete, incomplete: r.incomplete || null, unreliable: r.unreliable || null,
      video: r.video && r.video.status === 'rendered' ? { a: r.video.a, b: r.video.b } : null, videoStatus: r.video ? r.video.status : 'pending', verdictMd: path.relative(ROOT, path.join(root, n, 'verdict.md')) };
  }).sort((x, y) => (!!x.unreliable - !!y.unreliable) || (y.date || '').localeCompare(x.date || '') || x.id.localeCompare(y.id) || x.folder.localeCompare(y.folder));
  const idx = { format: 'aination-lab-index-v1', updated: new Date().toISOString(), tests };
  fs.writeFileSync(path.join(root, 'index.json'), JSON.stringify(idx, null, 1) + '\n');
  if (root === path.join(ROOT, 'lab')) {   // the homepage copy only for the real notebook, never for --out elsewhere
    const site = path.join(ROOT, 'site', 'lab');
    fs.mkdirSync(site, { recursive: true });
    fs.writeFileSync(path.join(site, 'index.json'), JSON.stringify(idx, null, 1) + '\n');
  }
  return idx;
}

// ---------------------------------------------------------------- run a test
async function runTest(raw, o) {
  loadRegistries();
  const ctx = ctxFor();
  const test = L.normalizeTest(raw, { brain: o.brain, seeds: o.seeds, rounds: o.rounds });
  const val = L.validate(test, ctx);
  console.log('\n' + test.question);
  console.log('  A: ' + test.a.label + '   B: ' + test.b.label);
  console.log('  Change (A -> B):');
  val.diff.forEach(d => console.log('    ' + d.words));
  val.warnings.forEach(w => console.log('  warning: ' + w));
  if (val.errors.length) { val.errors.forEach(e => console.error('  error: ' + e)); const err = new Error('invalid test'); err.code = 2; throw err; }
  const prep = L.prepare(test, ctx);
  console.log('  brain ' + test.brain + ' · seeds ' + L.seedsLabel(test.seeds) + ' · rounds ' + (test.rounds || 'env default') + ' · seat ' + (prep.seat || 'none (rule governors)') + ' · measured in ' + prep.nation);
  console.log('  envs: A ' + prep.a.envId + (prep.a.envId !== prep.a.baseEnv ? ' (from ' + prep.a.baseEnv + ')' : '') + ', B ' + prep.b.envId + (prep.b.envId !== prep.b.baseEnv ? ' (from ' + prep.b.baseEnv + ')' : ''));
  if (o.dry) return { dry: true, test, diff: val.diff, prep };
  if (test.brain === 'haiku' && !o.maxCalls) o.maxCalls = (test.budget && test.budget.calls) || 400;
  if (test.brain === 'gemini-flash' && !(o.budget > 0)) { const err = new Error('gemini-flash needs --budget <USD>.'); err.code = 2; throw err; }
  const brain = B.create(test.brain, { maxCalls: o.maxCalls, budget: o.budget, effort: o.effort, concurrency: Math.min(4, o.concurrency || 4) });
  const folder = folderFor(test, o);
  fs.mkdirSync(path.join(folder, 'episodes'), { recursive: true });
  fs.writeFileSync(path.join(folder, 'test.json'), JSON.stringify(test, null, 1) + '\n');
  console.log('  folder ' + path.relative(ROOT, folder));

  const jobs = [];
  test.seeds.forEach(s => { jobs.push({ arm: 'a', seed: s, prep: prep.a }); jobs.push({ arm: 'b', seed: s, prep: prep.b }); });
  const rows = { a: [], b: [] }, info = { seat: prep.seat, nation: prep.nation };
  const conc = test.brain === 'rules' ? 1 : Math.min(4, o.concurrency || 4);
  const callsLog = path.join(folder, 'calls.jsonl');
  let next = 0, done = 0, skipped = 0;
  const t0 = Date.now();
  async function worker() {
    while (next < jobs.length) {
      const job = jobs[next++];
      if (brain.stopped) { skipped++; continue; }
      const res = await runEpisode(job, ctx, brain, { test, folder });
      rows[job.arm].push(rowOf(test, res.ep, info, res));
      done++;
      if (brain.flushLog) brain.flushLog(callsLog);
      const u = brain.usage();
      const pv = rows[job.arm][rows[job.arm].length - 1].values[test.primary];
      console.log('  ' + job.arm.toUpperCase() + ' seed ' + job.seed + (res.stopped ? ' STOPPED (' + res.stopped + ')' : '') + ': ' + test.primary + ' ' + L.fmtNum(pv, L.measureInfo(test.primary).unit) +
        ' · ' + done + '/' + jobs.length + (u.calls ? ' · calls ' + u.calls : '') + ' · ' + Math.round((Date.now() - t0) / 1000) + 's');
    }
  }
  await Promise.all(Array.from({ length: conc }, worker));
  ['a', 'b'].forEach(k => rows[k].sort((x, y) => x.seed - y.seed));

  const measures = analyse(test, rows);
  const P = measures[test.primary];
  const words = L.words(test, P.verdict, { a: P.meanA, b: P.meanB });
  const partial = rows.a.concat(rows.b).filter(r => !r.complete).length;
  const incomplete = brain.stopped || partial || skipped ? (brain.stopped ? 'stopped (' + brain.stopped + ')' : 'stopped') + ': ' + (done - partial) + ' of ' + jobs.length + ' runs complete, ' + partial + ' partial, ' + skipped + ' not started' : null;
  const earlyEnds = { a: rows.a.filter(r => r.complete && r.endedEarly).length, b: rows.b.filter(r => r.complete && r.endedEarly).length };
  const usage = brain.usage();
  const res = {
    format: 'aination-lab-results-v1', labVersion: L.LAB_VERSION, date: today(), createdAt: new Date().toISOString(), test, diff: val.diff, warnings: val.warnings,
    arms: { a: { envId: prep.a.envId, baseEnv: prep.a.baseEnv, opts: L.clone(prep.a.opts), change: prep.a.change }, b: { envId: prep.b.envId, baseEnv: prep.b.baseEnv, opts: L.clone(prep.b.opts), change: prep.b.change } },
    seat: prep.seat, nation: prep.nation, brain: brain.describe(), complete: !incomplete, incomplete, earlyEnds,
    fallbacks: brain.fallbacks(), usage, words, measures, rows, typicalSeed: L.typicalSeed(P.pairs),
    codeHashes: EP.codeHashes(), seconds: Math.round((Date.now() - t0) / 1000)
  };
  const decisions = usage.ok != null ? usage.ok + res.fallbacks : null;
  if (decisions && res.fallbacks / decisions > 0.05) res.unreliable = Math.round(100 * res.fallbacks / decisions) + '% of decisions fell back (no valid model answer)';
  res.caveats = L.caveats(test, { primary: P.verdict, incomplete, fallbacks: res.fallbacks, decisions, earlyEnds }, { envSpecs: [A.getEnv(prep.a.envId), A.getEnv(prep.b.envId)], brainNote: res.brain.effort ? 'Effort ' + res.brain.effort + '.' : '' });
  const flags = (o.maxCalls && test.brain === 'haiku' ? ' --max-calls ' + o.maxCalls : '') + (o.budget ? ' --budget ' + o.budget : '');
  res.reproduce = 'node tools/lab/run.js ' + path.relative(ROOT, path.join(folder, 'test.json')) + flags;
  if (usage.calls) fs.writeFileSync(path.join(folder, 'usage.json'), JSON.stringify(usage, null, 1) + '\n');

  // story + video for the most typical seed
  const V = require('./video.js');
  res.video = { status: 'pending', command: 'node tools/lab/video.js ' + path.relative(ROOT, folder) };
  try { V.writeStories(folder, res); } catch (e) { res.video.error = 'story: ' + e.message.split('\n')[0]; }
  fs.writeFileSync(path.join(folder, 'results.json'), JSON.stringify(res, null, 1) + '\n');
  if (!o.noVideo && !res.video.error) {
    const vr = await V.render(folder, res);
    Object.assign(res.video, vr);
  }
  fs.writeFileSync(path.join(folder, 'results.json'), JSON.stringify(res, null, 1) + '\n');
  fs.writeFileSync(path.join(folder, 'verdict.md'), verdictMd(test, res));
  reindex(o);
  console.log('\n' + words);
  res.caveats.forEach(c => console.log('  - ' + c));
  console.log('  ' + path.relative(ROOT, path.join(folder, 'verdict.md')) + (usage.calls ? ' · calls ' + usage.calls + ' · tokens in ' + (usage.usage ? usage.usage.input + usage.usage.cacheRead + usage.usage.cacheWrite : '?') + ' out ' + (usage.usage ? usage.usage.output : '?') : ''));
  return res;
}

async function main(argv) {
  const o = parseArgs(argv);
  if (o.help || (!o.file && !o.ask && !o.inline && !o.reindex)) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^#!.*\n\/\*/, '')); return o.help ? 0 : 2; }
  if (o.reindex) { const idx = reindex(o); console.log('lab/index.json: ' + idx.tests.length + ' tests'); return 0; }
  let test;
  if (o.ask) {
    loadRegistries();
    console.log('Asking Haiku to write the test...');
    const r = await B.ask(o.ask, ctxFor());
    if (!r.ok) { console.error('Haiku did not return a valid test: ' + (r.error || '') + '\n' + (r.raw || '')); return 1; }
    test = r.test; test.question = test.question || o.ask;
    const u = r.usage; console.log('(' + u.calls + ' call(s), tokens in ' + (u.usage.input + u.usage.cacheRead + u.usage.cacheWrite) + ' out ' + u.usage.output + ')');
    console.log(JSON.stringify(test, null, 1));
    const nt = L.normalizeTest(test, { brain: o.brain, seeds: o.seeds, rounds: o.rounds }), val = L.validate(nt, ctxFor());
    console.log('\nChange (A -> B):'); val.diff.forEach(d => console.log('  ' + d.words));
    val.warnings.forEach(w => console.log('warning: ' + w)); val.errors.forEach(e => console.log('error: ' + e));
    const file = path.join(ROOT, 'tests', L.slug(test.id || 'asked') + '.json');
    if (!o.yes) { console.log('\nNot saved and not run. Check the change above, then rerun with --yes to save it to ' + path.relative(ROOT, file) + ' and run it.'); return 0; }
    if (val.errors.length) return 2;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(test, null, 1) + '\n');
    console.log('Saved ' + path.relative(ROOT, file));
  } else if (o.inline) {
    test = JSON.parse(o.inline);
    if (o.save) { const file = path.join(ROOT, 'tests', L.slug(test.id || 'inline') + '.json'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(test, null, 1) + '\n'); console.log('Saved ' + path.relative(ROOT, file)); }
  } else test = JSON.parse(fs.readFileSync(path.resolve(o.file), 'utf8'));
  try { await runTest(test, o); }
  catch (e) { if (e.code === 2) return 2; throw e; }
  return 0;
}

module.exports = { runTest, analyse, reindex, verdictMd, loadRegistries, ctxFor, parseArgs };
if (require.main === module) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e.stack || e); process.exitCode = 1; });
