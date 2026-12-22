/*
 * Turns runs into verdicts, exactly as the spec registered them. UMD: window.AIR.analyse, or module.exports.
 *
 * rows: [{ cell: { factor: level }, seed, model?, outcomes: { id: number } }]
 * hypothesis.test, one of
 *   { type: 'paired', a: {f: level}, b: {f: level}, at? }     b minus a, per seed
 *   { type: 'trend', factor, doses?, at? }                    slope of the outcome on the dose, per seed (doses: numbers for the levels)
 *   { type: 'interaction', a, b, over: {f: [l0, l1]}, at? }   (b - a at l1) minus (b - a at l0), per seed
 *   { type: 'level', at?, ref? }                              the outcome itself minus ref (default 0), per seed
 *   { type: 'share', a, b, at? }                              yes/no outcome per run, b against a, Fisher exact (one model)
 *   { type: 'custom' }                                        decided by the branch's own free analysis
 * A level in `at`, `a` or `b` may be a list: runs that match any of them are averaged within the seed.
 *
 * Several models: every model plays the same seeds, so their runs on one seed are not independent. The effect is worked out per
 * model and seed, then averaged over the models, and the SEED is the unit of the test. The claim is about these models, not about
 * "language models" in general. `families` shows each model on its own; "supported" also needs three quarters of them to agree.
 * The labels are explained at `label` in stats.js. Holm's correction comes first, then the label.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('./stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else root.AIR.analyse = api;
})(typeof window !== 'undefined' ? window : this, function (ST) {
  'use strict';

  function match(cell, want) {
    return Object.keys(want || {}).every(function (k) { return [].concat(want[k]).indexOf(cell[k]) >= 0; });
  }
  // seed -> mean outcome over the matching runs. Runs of different models are kept apart: "7|haiku".
  function bySeed(rows, id, want) {
    var m = {};
    rows.forEach(function (r) {
      if (!match(r.cell, want)) return;
      var v = r.outcomes[id];
      if (v == null || !isFinite(v)) return;
      var k = r.seed + (r.model ? '|' + r.model : '');
      (m[k] = m[k] || []).push(+v);
    });
    Object.keys(m).forEach(function (k) { m[k] = ST.mean(m[k]); });
    return m;
  }
  function diff(a, b) { var o = {}; Object.keys(a).forEach(function (k) { if (k in b) o[k] = b[k] - a[k]; }); return o; }
  // "7|haiku" and "7|luna" become one number for seed 7. Only seeds that every model finished count: otherwise a model that stopped
  // early would change what the average is an average of.
  function full(m) { var g = {}, models = {}; Object.keys(m).forEach(function (k) { var s = k.split('|'); models[s[1] || ''] = 1; (g[s[0]] = g[s[0]] || []).push(m[k]); }); var n = Object.keys(models).length, out = {}; Object.keys(g).forEach(function (s) { if (g[s].length === n) out[s] = ST.mean(g[s]); }); return { seeds: out, dropped: Object.keys(g).length - Object.keys(out).length }; }
  function overModels(m) { var o = full(m).seeds; return Object.keys(o).map(function (s) { return o[s]; }); }

  function values(rows, h, factors) { return overModels(effects(rows, h, factors)); }
  // the registered contrast for every seed (and model), as { key: number }
  function effects(rows, h, factors) {
    var t = h.test, at = t.at || {}, id = h.outcome;
    if (t.type === 'paired') return diff(bySeed(rows, id, Object.assign({}, at, t.a)), bySeed(rows, id, Object.assign({}, at, t.b)));
    if (t.type === 'level') { var m = bySeed(rows, id, at), lv = {}; Object.keys(m).forEach(function (k) { lv[k] = m[k] - (t.ref || 0); }); return lv; }
    if (t.type === 'interaction') {
      var f = Object.keys(t.over)[0], two = [0, 1].map(function (i) {
        var o = {}; o[f] = t.over[f][i];
        return diff(bySeed(rows, id, Object.assign({}, at, t.a, o)), bySeed(rows, id, Object.assign({}, at, t.b, o)));
      });
      return diff(two[0], two[1]);
    }
    if (t.type === 'trend') {
      var levels = factors[t.factor].levels, x = t.doses || levels.map(function (v, i) { return typeof v === 'number' ? v : i; });
      var cols = levels.map(function (v) { var o = {}; o[t.factor] = v; return bySeed(rows, id, Object.assign({}, at, o)); });
      var present = cols.map(function (c, i) { return Object.keys(c).length ? i : -1; }).filter(function (i) { return i >= 0; });
      if (present.length < 2) return {};
      var slope = {};
      Object.keys(cols[present[0]]).filter(function (k) { return present.every(function (i) { return k in cols[i]; }); }).forEach(function (k) {
        var xs = present.map(function (i) { return x[i]; }), ys = present.map(function (i) { return cols[i][k]; }), mx = ST.mean(xs), my = ST.mean(ys), num = 0, den = 0;
        xs.forEach(function (v, i) { num += (v - mx) * (ys[i] - my); den += (v - mx) * (v - mx); });
        slope[k] = num / den;
      });
      return slope;
    }
    return {};
  }

  function sesoiOf(h, spec) { var out = (spec.outcomes || []).filter(function (o) { return o.id === h.outcome; })[0] || {}; return h.sesoi || out.sesoi || 0; }
  // the numbers behind one hypothesis, before the correction for several tests
  function measure(rows, h, spec) {
    var s = sesoiOf(h, spec);
    if (h.test.type === 'custom') return { id: h.id, label: 'see the free analysis', custom: true };
    var many = rows.some(function (r) { return r.model && r.model !== rows[0].model; });
    if (h.test.type === 'share' && many) h = Object.assign({}, h, { test: Object.assign({}, h.test, { type: 'paired' }) });     // several models: compare within seeds, see above
    if (h.test.type === 'share') {
      var g = ['a', 'b'].map(function (k) { return rows.filter(function (r) { return match(r.cell, Object.assign({}, h.test.at, h.test[k])) && r.outcomes[h.outcome] != null; }).map(function (r) { return r.outcomes[h.outcome] ? 1 : 0; }); });
      if (!g[0].length || !g[1].length) return { id: h.id, n: 0, label: 'no data' };
      var k0 = ST.sum(g[0]), k1 = ST.sum(g[1]), d = ST.shareDiff(k0, g[0].length, k1, g[1].length);
      return { id: h.id, sesoi: s, direction: h.direction, n: Math.min(g[0].length, g[1].length), runs: g[0].length + g[1].length, a: ST.clopperPearson(k0, g[0].length), b: ST.clopperPearson(k1, g[1].length), mean: d.est, lo: d.lo, hi: d.hi, p: ST.fisher(k0, g[0].length, k1, g[1].length) };
    }
    var eff = effects(rows, h, spec.factors), whole = full(eff), v = Object.keys(whole.seeds).map(function (k) { return whole.seeds[k]; });
    if (v.length < 2) return { id: h.id, n: v.length, label: 'no data' };
    var res = Object.assign({ id: h.id, sesoi: s, direction: h.direction }, ST.verdict(v, { direction: h.direction, sesoi: s, seed: h.id })), by = {};
    if (whole.dropped) res.dropped = whole.dropped;
    Object.keys(eff).forEach(function (k) { var m = k.split('|')[1]; if (m) (by[m] = by[m] || []).push(eff[k]); });
    var names = Object.keys(by);
    if (names.length > 1) {
      res.families = names.map(function (m) { return { model: m, n: by[m].length, mean: ST.mean(by[m]) }; });
      res.same = res.families.filter(function (x) { return x.mean !== 0 && (x.mean > 0) === (res.mean > 0); }).length; res.agree = res.same + ' of ' + names.length;
    }
    return res;
  }
  // Holm over the family, then the label. The equivalence test of a "no difference" claim enters the family with its own p.
  function decide(list) {
    var pOf = function (r) { return r.direction === 'none' ? r.pSame : r.p; }, tested = list.filter(function (r) { return !r.custom && pOf(r) != null && isFinite(pOf(r)); });
    var adj = {}; ST.holm(tested.map(function (r) { return { id: r.id, p: pOf(r) }; })).forEach(function (x) { adj[x.id] = x.pHolm; });
    tested.forEach(function (r) {
      r.pHolm = adj[r.id];
      r.label = ST.label({ n: r.n, mean: r.mean, lo: r.lo, hi: r.hi, p: r.pHolm, pSame: r.pHolm }, { direction: r.direction, sesoi: r.sesoi });
      if (r.label === 'supported' && r.families && r.direction !== 'none' && r.same < 0.75 * r.families.length) r.label = 'only some models';
    });
    return list;
  }
  function one(rows, h, spec) { return decide([measure(rows, h, spec)])[0]; }

  // every registered hypothesis of a stage, with Holm correction inside the family
  function all(rows, spec, stage) { return decide(spec.hypotheses.filter(function (h) { return !stage || h.stage === stage; }).map(function (h) { return measure(rows, h, spec); })); }

  /*
   * What if every failed run had gone the worst possible way? `failed` are runs without outcomes (a refusal, or no valid answer).
   * Each one is filled with the lowest or the highest value of the outcome, whichever pulls the effect down (then up). Effects are averages, so the
   * two extremes are exact. `range` of the outcome in the spec, or else the range seen in the finished runs.
   */
  function bounds(rows, failed, h, spec) {
    if (h.test.type === 'custom' || !failed.length) return null;
    var out = (spec.outcomes || []).filter(function (o) { return o.id === h.outcome; })[0] || {}, seen = rows.map(function (r) { return r.outcomes[h.outcome]; }).filter(function (v) { return v != null && isFinite(v); }), rg = out.range || [Math.min.apply(null, seen), Math.max.apply(null, seen)];
    var fake = failed.map(function (r) { return { cell: r.cell, seed: r.seed, model: r.model, outcomes: {} }; }), use = h.test.type === 'share' ? Object.assign({}, h, { test: Object.assign({}, h.test, { type: 'paired' }) }) : h, all_ = rows.concat(fake);
    var fill = function (v) { fake.forEach(function (r) { r.outcomes[h.outcome] = v; }); }, value = function () { return ST.mean(values(all_, use, spec.factors)); };
    var res = [-1, 1].map(function (want) { fill(rg[0]); fake.forEach(function (r) { var a = value(); r.outcomes[h.outcome] = rg[1]; var b = value(); if (want * (b - a) < 0) r.outcomes[h.outcome] = rg[0]; }); return value(); });
    return { lo: Math.min(res[0], res[1]), hi: Math.max(res[0], res[1]), n: failed.length, range: rg };
  }

  // mean and 95% interval of every outcome in every cell
  function table(rows, spec) {
    var g = {};
    rows.forEach(function (r) { var k = JSON.stringify(r.cell) + '|' + (r.model || ''); (g[k] = g[k] || { cell: r.cell, model: r.model, rows: [] }).rows.push(r); });
    return Object.keys(g).map(function (k) {
      var x = { cell: g[k].cell, model: g[k].model, n: g[k].rows.length, outcomes: {} };
      spec.outcomes.forEach(function (o) {
        var v = ST.ok(g[k].rows.map(function (r) { return r.outcomes[o.id] == null ? NaN : +r.outcomes[o.id]; }));
        if (v.length) { var b = ST.bootstrap(v, { B: 1000, seed: 'tab' }); x.outcomes[o.id] = { mean: b.est, lo: b.lo, hi: b.hi, n: v.length }; }
      });
      return x;
    });
  }
  return { match: match, values: values, effects: effects, one: one, all: all, decide: decide, sesoiOf: sesoiOf, bounds: bounds, table: table };
});
