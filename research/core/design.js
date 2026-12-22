/*
 * Experimental designs. UMD: window.AIR.design, or module.exports.
 *   cross({a:[..], b:[..]})        every combination
 *   lhs(params, n, seed)           Latin hypercube over [{id, lo, hi, scale?}]
 *   sobol(params, n, seed, f)      first-order and total Sobol indices (Saltelli 2010 / Jansen), f(point) -> number
 *   crux(points, y, params)        which parameters flip a yes/no outcome: standardised mean difference + best single split
 *   seeds('1-20,1001-1020')
 */
(function (root, f) { var isN = typeof module === 'object' && module && module.exports; var a = f(isN ? require('./rng.js') : root.AIR.rng, isN ? require('./stats.js') : root.AIR.stats); if (isN) module.exports = a; else root.AIR.design = a; })(typeof window !== 'undefined' ? window : this, function (RNG, ST) {
  'use strict';
  function cross(o) { var out = [{}]; Object.keys(o).forEach(function (k) { var nx = []; out.forEach(function (c) { o[k].forEach(function (v) { var d = Object.assign({}, c); d[k] = v; nx.push(d); }); }); out = nx; }); return out; }
  function seeds(s) { if (Array.isArray(s)) return s.slice(); if (typeof s === 'number') { var a = []; for (var j = 1; j <= s; j++) a.push(j); return a; } var out = []; String(s).split(/[ ,]+/).filter(Boolean).forEach(function (p) { var m = /^(\d+)-(\d+)$/.exec(p); if (m) for (var i = +m[1]; i <= +m[2]; i++) out.push(i); else out.push(+p); }); return out; }
  function scale(p, q) { return p.scale === 'log' ? Math.exp(Math.log(p.lo) + q * (Math.log(p.hi) - Math.log(p.lo))) : p.lo + q * (p.hi - p.lo); }
  function lhs(params, n, seed) { var r = RNG.make('lhs|' + seed), cols = params.map(function () { var ix = []; for (var i = 0; i < n; i++) ix.push(i); return r.shuffle(ix).map(function (i) { return (i + r.u()) / n; }); }), pts = []; for (var i = 0; i < n; i++) { var o = {}; params.forEach(function (p, j) { o[p.id] = scale(p, cols[j][i]); }); pts.push(o); } return pts; }
  function sobol(params, n, seed, f) {
    var k = params.length, A = lhs(params, n, seed + '|A'), B = lhs(params, n, seed + '|B'), fa = A.map(f), fb = B.map(f), all = fa.concat(fb), V = ST.variance(all), out = [];
    for (var j = 0; j < k; j++) { var id = params[j].id, s1 = 0, st = 0; for (var i = 0; i < n; i++) { var c = Object.assign({}, A[i]); c[id] = B[i][id]; var fc = f(c); s1 += fb[i] * (fc - fa[i]); st += (fa[i] - fc) * (fa[i] - fc); } out.push({ id: id, first: V > 0 ? s1 / n / V : 0, total: V > 0 ? st / (2 * n) / V : 0 }); }
    return { variance: V, mean: ST.mean(all), indices: out.sort(function (a, b) { return b.total - a.total; }) };
  }
  // y: true/false per point. For each parameter: how different its mean is between the two groups (in range units), and the
  // single cut that separates them best (balanced accuracy). A crux is a parameter with high separation.
  function crux(points, y, params) {
    var share = ST.mean(y.map(Number)), rows = params.map(function (p) {
      var v = points.map(function (o) { return o[p.id]; }), t = v.filter(function (_, i) { return y[i]; }), f = v.filter(function (_, i) { return !y[i]; }), rg = p.hi - p.lo || 1;
      if (!t.length || !f.length) return { id: p.id, shift: 0, cut: null, accuracy: 0.5 };
      var best = { acc: 0.5, cut: null, above: true };
      for (var q = 1; q < 40; q++) { var c = p.lo + rg * q / 40, tp = t.filter(function (x) { return x > c; }).length / t.length, tn = f.filter(function (x) { return x <= c; }).length / f.length, acc = (tp + tn) / 2; if (acc > best.acc) best = { acc: acc, cut: c, above: true }; if (1 - acc > best.acc) best = { acc: 1 - acc, cut: c, above: false }; }
      return { id: p.id, shift: (ST.mean(t) - ST.mean(f)) / rg, cut: best.cut, trueWhen: best.above ? 'above' : 'below', accuracy: best.acc };
    });
    return { share: share, params: rows.sort(function (a, b) { return b.accuracy - a.accuracy; }) };
  }
  return { cross: cross, seeds: seeds, lhs: lhs, sobol: sobol, crux: crux, scale: scale };
});
