/*
 * What to do when a number has no solid source: try the whole range, and say so. UMD: window.AIR.beliefs, or module.exports.
 *
 *   draw(params, n, seed, 'flat' | 'middle')   n worlds. flat: every value in the range is as likely as any other.
 *                                              middle: values near the default are more likely (a triangle that peaks at `def`).
 *   share(yes)                                 how many worlds say yes, with a 95% interval for having drawn only n of them
 *   verdict(flat, middle)                      a label only when BOTH ways of drawing agree. The ranges are our own guesses, so an
 *                                              answer that changes with the drawing is an answer about the drawing.
 *   crux(points, yes, params)                  which belief shifts the answer most. The belief and its cut are chosen on half of the worlds and
 *                                              scored on the other half (every second world, so list each world once). `accuracy`: how well it separates yes from no (50% = not at all).
 *                                              `right` against `base`: how often that one belief names the winner, against always naming
 *                                              the usual winner. A belief "decides" a contest only when `right` beats `base`.
 */
(function (root, f) { var isN = typeof module === 'object' && module && module.exports; var a = f(isN ? require('./rng.js') : root.AIR.rng, isN ? require('./stats.js') : root.AIR.stats, isN ? require('./design.js') : root.AIR.design); if (isN) module.exports = a; else root.AIR.beliefs = a; })(typeof window !== 'undefined' ? window : this, function (RNG, ST, D) {
  'use strict';
  function draw(params, n, seed, how) {
    var swept = params.filter(function (p) { return p.hi > p.lo; }), unit = D.lhs(swept.map(function (p) { return { id: p.id, lo: 0, hi: 1 }; }), n, seed + (how === 'middle' ? '|middle' : ''));
    return unit.map(function (u) {
      var o = {}; params.forEach(function (p) { o[p.id] = p.def; });
      swept.forEach(function (p) {
        var q = u[p.id], w = p.hi - p.lo, L = p.scale === 'log', c = Math.max(0, Math.min(1, L ? Math.log(p.def / p.lo) / Math.log(p.hi / p.lo) : (p.def - p.lo) / w)), t = q < c ? Math.sqrt(q * c) : 1 - Math.sqrt((1 - q) * (1 - c));
        o[p.id] = D.scale(p, how === 'middle' ? t : q);
      });
      return o;
    });
  }
  function share(yes) { var n = yes.length, k = 0; yes.forEach(function (v) { if (v) k++; }); var c = ST.clopperPearson(k, n); return { share: k / n, lo: c.lo, hi: c.hi, n: n }; }
  var HI = 0.8, LO = 0.2;
  function side(x) { return x.share >= HI ? 1 : x.share <= LO ? -1 : 0; }
  function verdict(flat, middle) {
    var a = side(flat), b = side(middle);
    if (a !== b) return 'depends on how the ranges are weighed';
    return a > 0 ? 'supported in this model' : a < 0 ? 'refuted in this model' : 'depends on what you believe';
  }
  function crux(points, yes, params) {
    var swept = params.filter(function (p) { return p.hi > p.lo; }), half = function (k) { return function (_, i) { return i % 2 === k; }; }, A = D.crux(points.filter(half(0)), yes.filter(half(0)), swept), test = points.filter(half(1)), ty = yes.filter(half(1));
    var T = 0; ty.forEach(function (v) { if (v) T++; }); var F = ty.length - T, base = Math.max(T, F) / Math.max(1, ty.length);
    var rows = A.params.map(function (r) {
      if (r.cut == null || !T || !F) return { id: r.id, cut: null, trueWhen: r.trueWhen, shift: r.shift, first: 0.5, accuracy: 0.5, right: base };
      var tp = 0, tn = 0; test.forEach(function (p, i) { var say = (p[r.id] > r.cut) === (r.trueWhen === 'above'); if (say && ty[i]) tp++; if (!say && !ty[i]) tn++; });
      return { id: r.id, cut: r.cut, trueWhen: r.trueWhen, shift: r.shift, first: r.accuracy, accuracy: (tp / T + tn / F) / 2, right: (tp + tn) / ty.length };
    });
    return { share: ST.mean(yes.map(Number)), base: base, params: rows.sort(function (x, y) { return y.first - x.first; }) };
  }
  return { draw: draw, share: share, verdict: verdict, crux: crux, HI: HI, LO: LO };
});
