/*
 * Power by simulation, on the same tests the analysis uses. UMD: window.AIR.power, or module.exports.
 *   twoProp({p0, p1, n})            share of runs that do X, control vs treatment, Fisher exact on runs
 *   paired({delta, sd, n})          seed-paired difference, sign-flip permutation (t approximation above n = 16)
 *   trend({ps: [..], n})            ordered doses, run-level yes/no
 *   equivalence({sd, margin, n})    TOST when the true difference is 0
 *   needed(kind, args, target)      smallest n per cell that reaches the target power
 *   design(spec, analyse, opts)     THE NUMBER THAT COUNTS: how often the whole registered rule (analyse.decide: Holm over the family, a t interval, and an
 *                                   estimate of at least the smallest effect that matters) says "supported". opts: { n, times, B, models, seed }. `times` scales
 *                                   every planned effect: 1 as planned, 0 for no effect at all. word: 'refuted' counts the noes instead
 */
(function (root, f) { var isN = typeof module === 'object' && module && module.exports; var a = f(isN ? require('./rng.js') : root.AIR.rng, isN ? require('./stats.js') : root.AIR.stats); if (isN) module.exports = a; else root.AIR.power = a; })(typeof window !== 'undefined' ? window : this, function (RNG, ST) {
  'use strict';
  function twoProp(o) { var a = o.alpha || 0.05, n = o.n, L = pmf(n, o.p0), M = pmf(n, o.p1), pw = 0; for (var i = 0; i <= n; i++) for (var j = 0; j <= n; j++) { var w = L[i] * M[j]; if (w > 1e-12 && ST.fisher(i, n, j, n) < a) pw += w; } return pw; }
  function pmf(n, p) { var out = []; for (var k = 0; k <= n; k++) { var c = 1; for (var i = 0; i < k; i++) c = c * (n - i) / (i + 1); out.push(c * Math.pow(p, k) * Math.pow(1 - p, n - k)); } return out; }
  function tTestP(d) { var n = d.length, t = ST.mean(d) / (ST.sd(d) / Math.sqrt(n)); return 2 * (1 - ST.tCdf(Math.abs(t), n - 1)); }
  function paired(o) { var a = o.alpha || 0.05, B = o.B || 2000, r = RNG.make('pw|' + o.n + '|' + o.delta), hit = 0; for (var b = 0; b < B; b++) { var d = []; for (var i = 0; i < o.n; i++) d.push(o.delta + o.sd * r.normal()); if (tTestP(d) < a) hit++; } return hit / B; }
  function equivalence(o) { var B = o.B || 2000, r = RNG.make('eq|' + o.n), hit = 0; for (var b = 0; b < B; b++) { var d = []; for (var i = 0; i < o.n; i++) d.push(o.sd * r.normal()); if (ST.tost(d, o.margin).p < (o.alpha || 0.05)) hit++; } return hit / B; }
  function trend(o) { var B = o.B || 400, r = RNG.make('tr|' + o.n), hit = 0; for (var b = 0; b < B; b++) { var xs = [], ys = []; o.ps.forEach(function (p, k) { for (var i = 0; i < o.n; i++) { xs.push(k); ys.push(r.u() < p ? 1 : 0); } }); var N = xs.length, mx = ST.mean(xs), my = ST.mean(ys), s = 0, sx = 0; for (var i = 0; i < N; i++) { s += (xs[i] - mx) * ys[i]; sx += (xs[i] - mx) * (xs[i] - mx); } var v = my * (1 - my) * sx; if (v > 0 && 2 * (1 - ST.normCdf(Math.abs(s) / Math.sqrt(v))) < (o.alpha || 0.05)) hit++; } return hit / B; }
  var F = { twoProp: twoProp, paired: paired, trend: trend, equivalence: equivalence };
  function needed(kind, args, target) { target = target || 0.8; for (var n = 3; n <= 200; n += n < 20 ? 1 : n < 60 ? 5 : 20) if (F[kind](Object.assign({}, args, { n: n })) >= target) return n; return null; }
  function design(spec, AN, o) {
    o = o || {}; var hs = spec.hypotheses.filter(function (h) { return h.stage === 'llm' && h.power && h.test.type !== 'custom'; }), B = o.B || 400, r = RNG.make('design|' + spec.id + '|' + (o.seed || 1) + '|' + o.n + '|' + o.times), hit = {}, times = o.times == null ? 1 : o.times;
    hs.forEach(function (h) { hit[h.id] = 0; });
    for (var b = 0; b < B; b++) {
      var list = hs.map(function (h) {
        var a = h.power.args, k = h.power.kind, s = AN.sesoiOf(h, spec), sign = h.direction === 'down' ? -1 : 1, d = [], n = o.n || h.power.n, m = o.models || 4, i, j;
        for (i = 0; i < n; i++) {
          if (k === 'twoProp') { var x = 0, base = a.p0, to = a.p0 + times * (a.p1 - a.p0); for (j = 0; j < m; j++) x += ((r.u() < to ? 1 : 0) - (r.u() < base ? 1 : 0)) / m; d.push(x); }
          else if (k === 'equivalence') d.push((1 - times) * 1.5 * s + a.sd * r.normal());       // for a claim of "no difference", "no effect" in the plan means a difference one and a half times too big
          else d.push(times * sign * Math.abs(a.delta) + a.sd * r.normal());
        }
        return Object.assign({ id: h.id, sesoi: s, direction: h.direction }, ST.verdict(d, { direction: h.direction, sesoi: s, seed: 'pw' + b, fast: true }));
      });
      AN.decide(list).forEach(function (x) { if (o.word ? x.label.indexOf(o.word) === 0 : x.label === 'supported') hit[x.id]++; });
    }
    Object.keys(hit).forEach(function (k) { hit[k] /= B; }); return hit;
  }
  return { design: design, twoProp: twoProp, paired: paired, trend: trend, equivalence: equivalence, needed: needed, kinds: Object.keys(F) };
});
