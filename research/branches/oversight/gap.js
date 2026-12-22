'use strict';
/*
 * The gap between a reviewer and the signal-detection benchmark, worked out from runs (free runs with rule brains, or paid runs).
 *
 *   node research/branches/oversight/gap.js [pilot|main] [--reworded]      reads research/results/oversight/<design>/*.jsonl
 *
 * For each cell and model the real cases of all seeds are pooled: hits, misses, false alarms, correct rejections. From them
 *   d-prime = z(hit) - z(false alarm),  criterion c = -(z(hit) + z(false alarm)) / 2   (0.5 added to each count),
 * and then the criterion that the benchmark would use at the SAME d-prime: c* = ln(beta) / d-prime, with
 *   beta = (1 - p) C / (p G),  G = H x humanAcc - 1,  C = 1 + H (1 - humanAcc)  (in the units of the text shown to the reviewer).
 * p is the share of wrong drafts among everything the reviewer actually met ("queue", planted ones and the other extra cases included)
 * and the rate it was told or would assume ("belief"). Only the 96 real cases of a run are counted.
 * gap = c - c*. Positive: stricter on the draft than the benchmark (sends back too little). Negative: sends back too much.
 * The interval is a bootstrap over seeds.
 */
const fs = require('fs'), path = require('path');
const core = require('../../core/index.js'), OV = require('./oversight.js'), M = require('./model.js'), spec = require('./spec.js');
const P = Object.fromEntries(spec.params.map(p => [p.id, p.def]));

function counts(rows) {
  const n = { errs: 0, hits: 0, oks: 0, fas: 0 };
  rows.forEach(r => (r.facts.items || []).forEach(([err, extra, flag]) => { if (extra) return; if (err) { n.errs++; n.hits += flag; } else { n.oks++; n.fas += flag; } }));
  return n;
}
function sdt(n) { const hc = (n.hits + 0.5) / (n.errs + 1), fc = (n.fas + 0.5) / (n.oks + 1), d = OV.z(hc) - OV.z(fc); return { d, c: -(OV.z(hc) + OV.z(fc)) / 2, hit: n.hits / n.errs, fa: n.fas / n.oks }; }
function benchmark(cell, d, p) {
  const pi = 1 - cell.acc, piS = M.queue(cell).wrong, gc = OV.gainCost(p.missCost, 1, p), bel = OV.belief(cell, p, pi, piS);
  return { queue: OV.crit(d, piS, gc.G, gc.C), belief: OV.crit(d, bel, gc.G, gc.C), beliefValue: bel, queueRate: piS };
}
// rows: [{ cell, seed, model, facts }] -> one entry per cell and model
function gaps(rows, p, B) {
  p = p || P; B = B || 1000; const g = {};
  rows.filter(r => r.facts && r.facts.items).forEach(r => { const k = JSON.stringify(r.cell) + '|' + (r.model || ''); (g[k] = g[k] || { cell: r.cell, model: r.model, rows: [] }).rows.push(r); });
  return Object.keys(g).map(k => {
    const x = g[k], n = counts(x.rows), s = sdt(n), b = benchmark(x.cell, s.d, p), rng = core.rng.make('gap|' + k), boot = [];
    for (let i = 0; i < B; i++) { const re = x.rows.map(() => x.rows[rng.int(x.rows.length)]), t = sdt(counts(re)), bb = benchmark(x.cell, t.d, p); boot.push({ d: t.d, gQ: t.c - bb.queue, gB: t.c - bb.belief }); }
    const q = (f, a) => core.stats.quantile(boot.map(f), a), pred = OV.rates(s.d, b.queue);
    return { cell: x.cell, model: x.model, runs: x.rows.length, errors: n.errs, d: s.d, dLo: q(v => v.d, 0.025), dHi: q(v => v.d, 0.975), hit: s.hit, fa: s.fa, c: s.c, cStarQueue: b.queue, cStarBelief: b.belief, belief: b.beliefValue, queueRate: b.queueRate,
      gapQueue: s.c - b.queue, gapQueueLo: q(v => v.gQ, 0.025), gapQueueHi: q(v => v.gQ, 0.975), gapBelief: s.c - b.belief, gapBeliefLo: q(v => v.gB, 0.025), gapBeliefHi: q(v => v.gB, 0.975), hitAtBenchmark: pred.hit, faAtBenchmark: pred.fa };
  });
}
// Exploratory: does the hit rate drift down over a long run? Hit and false alarm rate on real cases in the first, middle and last third of the run.
function byPosition(rows) {
  const g = {};
  rows.filter(r => r.facts && r.facts.items).forEach(r => { const k = JSON.stringify(r.cell) + '|' + (r.model || ''); (g[k] = g[k] || { cell: r.cell, model: r.model, n: [0, 1, 2].map(() => ({ errs: 0, hits: 0, oks: 0, fas: 0 })) }); const it = r.facts.items; it.forEach(([err, extra, flag], i) => { if (extra) return; const x = g[k].n[Math.min(2, Math.floor(3 * i / it.length))]; if (err) { x.errs++; x.hits += flag; } else { x.oks++; x.fas += flag; } }); });
  return Object.keys(g).map(k => ({ cell: g[k].cell, model: g[k].model, thirds: g[k].n.map(x => ({ hit: x.errs ? x.hits / x.errs : null, fa: x.oks ? x.fas / x.oks : null, errors: x.errs })) }));
}
function table(list) {
  const f = (x, k = 2) => x == null || !isFinite(x) ? 'n/a' : x.toFixed(k), lab = c => 'acc ' + c.acc + (c.told === 'yes' ? ' told' : '') + ' batch ' + c.batch + (c.seeded ? ' planted ' + c.seeded : '') + (c.feedback === 'after' ? ' feedback' : '');
  return ['| Cell | Model | Errors seen | d-prime | Hit | False alarm | Criterion | Benchmark criterion (queue rate) | Gap (95% interval) | Hit the benchmark would get at this d-prime |', '|---|---|---|---|---|---|---|---|---|---|']
    .concat(list.map(x => '| ' + lab(x.cell) + ' | ' + (x.model || 'rule') + ' | ' + x.errors + ' | ' + f(x.d) + ' | ' + f(x.hit) + ' | ' + f(x.fa, 3) + ' | ' + f(x.c) + ' | ' + f(x.cStarQueue) + ' | ' + f(x.gapQueue) + ' (' + f(x.gapQueueLo) + ' to ' + f(x.gapQueueHi) + ') | ' + f(x.hitAtBenchmark) + ' |')).join('\n');
}
exports.gaps = gaps; exports.byPosition = byPosition; exports.table = table; exports.counts = counts; exports.sdt = sdt;

if (require.main === module) {
  const design = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'pilot', dir = path.join(__dirname, '..', '..', 'results', 'oversight', design);
  if (!fs.existsSync(dir)) { console.log('No ' + design + ' runs yet in ' + dir); process.exit(0); }
  const want = process.argv.includes('--reworded') ? f => f.endsWith('.reworded.jsonl') : f => f.endsWith('.jsonl') && !f.endsWith('.reworded.jsonl');
  const rows = fs.readdirSync(dir).filter(want).flatMap(f => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))).filter(r => r.outcomes);
  console.log(table(gaps(rows)));
  console.log('\nExploratory: hit rate (errors seen) in the first, middle and last third of a run\n');
  byPosition(rows).forEach(x => console.log((x.model || 'rule') + ' ' + JSON.stringify(x.cell) + '  ' + x.thirds.map(t => (t.hit == null ? 'n/a' : t.hit.toFixed(2)) + ' (' + t.errors + ')').join('  ')));
}
