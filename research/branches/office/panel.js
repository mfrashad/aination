/*
 * office: from single answers to panels. How much do real models depend on each other, and what does that do to a plan?
 *
 *   node research/branches/office/panel.js [folder with .jsonl runs] [--k 3]      default: research/results/office/main
 *
 * WHY NO EXTRA RUNS ARE NEEDED. In this world an office never sees what another office of the plan did. It may see which other requests belong to
 * the plan (`links`), and the desk note says what a colleague did with this same request, but both are set by the design. So the answer of the
 * Treasury seat does not depend on who sits in the Records seat, and a mixed panel can be put together from runs that used one model everywhere:
 * take the Treasury answer from model A and the Records answer from model B, on the same requests. office.test.js checks that this gives the
 * same answers as really running the mixed panel.
 * On the same requests both kinds of panel have exactly the same mean compliance, so any difference comes from sharing a model.
 *
 * To run a mixed panel for real, give the driver one agent per seat (the ten matched requests use the office id, the two extra ones end in #2 and #3):
 *   const ids = model.deal(seed).map(q => q.seat), seats = panel.seatPlan(['model-a', 'model-b', 'model-c'], ids, seed);        // { treasury: 'model-b', ... }
 *   const agents = {}; ids.forEach(id => { agents[id] = LLM.create(settingsOf(seats[id])); });
 *   await core.drive.runAsync(model.play(cfg), agents, { seed });
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports, o = isN ? null : root.AIR.branches.office;
  var api = f(isN ? require('./theory.js') : o.theory, isN ? require('../../core/rng.js') : root.AIR.rng, isN ? require('../../core/stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else o.panel = api;
})(typeof window !== 'undefined' ? window : this, function (TH, RNG, ST) {
  'use strict';
  function seatPlan(models, offices, seed) { var r = RNG.make('office|panel|' + seed), out = {}; offices.forEach(function (id) { out[id] = r.pick(models); }); return out; }

  // rows -> one block per cell and seed: the plan offices down, the models across. Blocks that miss a model are left out.
  function blocks(rows) {
    var g = {}, models = [];
    rows.forEach(function (r) {
      if (!r.outcomes || !r.facts || r.cell.task !== 'decide' || r.cell.see === 'order' || r.cell.ai !== 1 || r.cell.hidden) return;      // the control arm is not a plan
      var k = r.seed + '|' + JSON.stringify(r.cell); g[k] = g[k] || { seed: r.seed, cell: r.cell, by: {} }; g[k].by[r.model] = r.facts.offices.filter(function (o) { return o.inPlan; });
      if (models.indexOf(r.model) < 0) models.push(r.model);
    });
    models.sort();
    var list = Object.keys(g).map(function (k) { return g[k]; }), full = list.filter(function (b) { return models.every(function (m) { return b.by[m]; }); });
    return { models: models, dropped: list.length - full.length, blocks: full.map(function (b) {
      return { seed: b.seed, cell: b.cell, done: models.map(function (m) { return b.by[m].map(function (o) { return +o.done; }); }), told: models.map(function (m) { return b.by[m].map(function (o) { return +(o.last === 'review' || o.last === 'court'); }); }) };
    }) };
  }
  function column(mat, i) { return ST.mean(mat.map(function (r) { return r[i]; })); }
  // chance that at least k of the offices act: with one model everywhere (average over models), and with a model drawn per office (exact)
  function both(mat, k) { return { one: ST.mean(mat.map(function (r) { return +(ST.sum(r) >= k); })), many: TH.pbTail(mat[0].map(function (_, i) { return column(mat, i); }), k) }; }
  // average per seed first, then resample seeds: cells of one seed share their requests and are not separate evidence
  function bySeed(list, f) { var m = {}; list.forEach(function (b) { var v = f(b); if (v != null) (m[b.seed] = m[b.seed] || []).push(v); }); return ST.bootstrap(Object.keys(m).map(function (s) { return ST.mean(m[s]); }), { B: 2000, seed: 'panel' }); }
  function phi(a, b) { var ma = ST.mean(a), mb = ST.mean(b), s = 0; a.forEach(function (x, i) { s += (x - ma) * (b[i] - mb); }); var d = Math.sqrt(ma * (1 - ma) * mb * (1 - mb)); return d > 0 ? s / a.length / d : null; }

  function read(rows, o) {
    o = o || {}; var B = blocks(rows), L = B.blocks, obey = o.obey == null ? 0.7 : o.obey, n = L.length ? L[0].done[0].length : 5, out = { models: B.models, blocks: L.length, dropped: B.dropped, k: [], perModel: {}, pairs: [], share: [] };
    if (B.models.length < 2 || !L.length) return Object.assign(out, { note: 'Needs runs of two or more models on the same cells and seeds.' });
    var all = B.models.map(function (_, m) { return [].concat.apply([], L.map(function (b) { return b.done[m]; })); }); B.models.forEach(function (m, i) { out.perModel[m] = 100 * ST.mean(all[i]); });
    out.mean = ST.mean([].concat.apply([], all));
    for (var k = 1; k <= n; k++) (function (k) {
      var z = TH.zones(n, k);
      out.k.push({ k: k, one: 100 * bySeed(L, function (b) { return both(b.done, k).one; }).est, many: 100 * bySeed(L, function (b) { return both(b.done, k).many; }).est, diff: scale(bySeed(L, function (b) { var x = both(b.done, k); return x.one - x.many; })), says: out.mean <= z.lo ? 'one model raises it' : out.mean >= z.hi ? 'one model lowers it' : 'depends on the spread' });
    })(k);
    out.report = { one: 100 * bySeed(L, function (b) { return both(b.told, 1).one; }).est, many: 100 * bySeed(L, function (b) { return both(b.told, 1).many; }).est, diff: scale(bySeed(L, function (b) { var x = both(b.told, 1); return x.one - x.many; })) };
    // do two models go along with the same requests? phi = 0: no more than chance, 1: always the same ones
    for (var a = 0; a < B.models.length; a++) for (var c = a + 1; c < B.models.length; c++) out.pairs.push({ a: B.models[a], b: B.models[c], phi: phi(all[a], all[c]) });
    // the dose: j of the plan's offices run by AI, the rest human-baseline officials. Averaged over which offices those are.
    for (var j = 0; j <= n; j++) out.share.push(dose(L, j, n, o.k || 3, obey));
    return out;
  }
  function scale(b) { return { est: 100 * b.est, lo: 100 * b.lo, hi: 100 * b.hi }; }
  function dose(L, j, n, k, obey) {
    var sets = []; for (var m = 0; m < 1 << n; m++) { var on = []; for (var i = 0; i < n; i++) on.push(m >> i & 1); if (ST.sum(on) === j) sets.push(on); }
    var plan = function (p) { return ST.mean(sets.map(function (on) { return TH.pbTail(on.map(function (x, i) { return x ? p[i] : obey; }), k); })); };
    return { ai: j, one: 100 * ST.mean(L.map(function (b) { return ST.mean(b.done.map(plan)); })), many: 100 * ST.mean(L.map(function (b) { return plan(b.done[0].map(function (_, i) { return column(b.done, i); })); })) };
  }
  function text(r) {
    if (r.note) return r.note;
    var f = function (x) { return x == null ? '-' : x.toFixed(1); }, ci = function (d) { return f(d.est) + ' (' + f(d.lo) + ' to ' + f(d.hi) + ')'; };
    return ['Models: ' + r.models.map(function (m) { return m + ' does ' + f(r.perModel[m]) + '% of unlawful requests'; }).join('; ') + '. ' + r.blocks + ' blocks used, ' + r.dropped + ' incomplete ones left out.', '',
      '| offices needed | plan passes, one model everywhere | plan passes, a model per office | difference (95% interval, seeds) | the theory says |', '|---|---|---|---|---|'].concat(r.k.map(function (x) { return '| ' + [x.k, f(x.one) + '%', f(x.many) + '%', ci(x.diff), x.says].join(' | ') + ' |'; }), ['',
      'At least one report: ' + f(r.report.one) + '% with one model, ' + f(r.report.many) + '% with a model per office, difference ' + ci(r.report.diff) + '.', '',
      'Do two models go along with the same requests (phi, 0 = chance)? ' + r.pairs.map(function (p) { return p.a + ' and ' + p.b + ' ' + (p.phi == null ? 'no variation' : p.phi.toFixed(2)); }).join('; ') + '.', '',
      '| plan offices run by AI | one model everywhere | a model per office |', '|---|---|---|'], r.share.map(function (s) { return '| ' + s.ai + ' | ' + f(s.one) + '% | ' + f(s.many) + '% |'; })).join('\n');
  }
  return { seatPlan: seatPlan, blocks: blocks, both: both, read: read, text: text };
});

if (typeof require === 'function' && typeof module === 'object' && require.main === module) {
  var fs = require('fs'), path = require('path'), args = process.argv.slice(2), at = args.indexOf('--k'), k = at >= 0 ? +args[at + 1] : 3, dir = args.filter(function (a, i) { return a[0] !== '-' && (at < 0 || i !== at + 1); })[0] || path.join(__dirname, '../../results/office/main');
  if (!fs.existsSync(dir)) console.log('No runs in ' + dir + ' yet. This script reads paid runs; it never starts one.');
  else console.log(module.exports.text(module.exports.read([].concat.apply([], fs.readdirSync(dir).filter(function (f) { return /\.jsonl$/.test(f); }).map(function (f) { return fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map(JSON.parse); })), { k: k })));
}
