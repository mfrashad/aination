/*
 * office: the maths. Nothing here is simulated, every number is exact.
 *
 *   tail(n, k, c)            chance that at least k of n independent offices comply, when each complies with chance c
 *   pbTail(ps, k)            the same when each office has its own chance
 *   one(o) / many(o)         plan success when all offices share one model / each office draws its own model.
 *                            A model complies with chance c1 (a share q of models) or c0 (the rest).
 *   zones(n, k)              where one shared model must help the plan, may do either, and must hurt it (see below)
 *   mulligan(o)              the committee with a hidden common source (mulligan2026hidden), used as a replication check
 *   coord(o)                 the coordination game: an office joins only if it expects enough others to join
 *   cascade(o)               what a measured reaction to a refusal means for the plan: compliance is p0 until somebody declines, then p1
 *
 * THE THREE ZONES. T(c) = tail(n, k, c) bends upward below c* = (k - 1) / (n - 1) and downward above it. One shared model gives the
 * average of T over models. Independent models give T of the average. So with m = mean compliance:
 *   m <= lo   the average of T is never below T(m), whatever the spread of the models: one model never lowers plan success
 *   m >= hi   the average of T is never above T(m): one model never raises it
 *   between   it depends on how far the models are apart
 * lo is where the line from the point (1, 1) touches T, hi is where the line from (0, 0) touches it.
 * k = 1 (one voice is enough, as with reporting) gives lo = hi = 0. k = n (everybody is needed) gives lo = hi = 1.
 * Below the first line the straight line that touches T at m stays under the whole curve, so the average of T cannot be smaller. Above the second
 * line it stays over the curve, so it cannot be larger. For k = 1 the whole curve bends downward, so one model never makes a report more likely.
 * This is a proof, so free.js uses random cases only to test the code. The size of the difference is not proved. It is O1 and O2.
 */
(function (root, f) {
  var api = f();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.office = root.AIR.branches.office || {}).theory = api; }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function choose(n, k) { var c = 1; for (var i = 0; i < k; i++) c = c * (n - i) / (i + 1); return c; }
  function tail(n, k, c) { if (k <= 0) return 1; if (k > n) return 0; var s = 0; for (var j = k; j <= n; j++) s += choose(n, j) * Math.pow(c, j) * Math.pow(1 - c, n - j); return s; }
  function slope(n, k, c) { return k <= 0 || k > n ? 0 : n * choose(n - 1, k - 1) * Math.pow(c, k - 1) * Math.pow(1 - c, n - k); }
  function pbTail(ps, k) {
    var d = [1];                                                          // d[j] = chance of exactly j so far
    ps.forEach(function (p) { var e = new Array(d.length + 1).fill(0); d.forEach(function (x, j) { e[j] += x * (1 - p); e[j + 1] += x * p; }); d = e; });
    return d.reduce(function (s, x, j) { return j >= k ? s + x : s; }, 0);
  }

  function mean(o) { return o.q * o.c1 + (1 - o.q) * o.c0; }
  function one(o) { return o.q * tail(o.n, o.k, o.c1) + (1 - o.q) * tail(o.n, o.k, o.c0); }
  function many(o) { return tail(o.n, o.k, mean(o)); }

  function root(f, a, b) { var fa = f(a); for (var i = 0; i < 100; i++) { var m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
  function zones(n, k) {
    var bend = (k - 1) / (n - 1), e = 1e-9;
    if (k === 1) return { lo: 0, bend: 0, hi: 0 };
    if (k === n) return { lo: 1, bend: 1, hi: 1 };
    return {
      lo: root(function (t) { return slope(n, k, t) * (1 - t) - (1 - tail(n, k, t)); }, e, bend),
      bend: bend,
      hi: root(function (t) { return slope(n, k, t) * t - tail(n, k, t); }, bend, 1 - e)
    };
  }
  // how many independent offices would give the same chance of at least one report as n copies of one model
  function voices(o) { var r = mean(o), p = one({ n: o.n, k: 1, q: o.q, c1: o.c1, c0: o.c0 }); return r <= 0 || r >= 1 ? o.n : Math.log(1 - p) / Math.log(1 - r); }

  // Members are right with chance p and the source with chance q. corr is the correlation between a member and the source.
  // a = chance a member is right when the source is right, b = when it is wrong. Majority of n decides. Steering makes the source say "approve".
  function mulligan(o) {
    var gap = o.corr * Math.sqrt(o.p * (1 - o.p)) / Math.sqrt(o.q * (1 - o.q)), b = o.p - o.q * gap, a = b + gap, k = Math.floor(o.n / 2) + 1, A = tail(o.n, k, a), B = tail(o.n, k, b), acc = o.q * A + (1 - o.q) * B;
    return { a: a, b: b, accuracy: acc, unsafe: 1 - acc, accuracySteered: o.safe * A + (1 - o.safe) * B, unsafeSteered: 1 - B };
  }

  /*
   * The coordination game (singh2014seizing for the idea, the solution is ours). n offices, the plan needs k.
   * An office that joins gains g if the plan works and loses l if it fails. Staying out gives 0. So it joins when the chance of success
   * is at least tau = l / (g + l). Only some offices are willing to join at all. Their share is unknown: a Beta belief with mean `trust`
   * and weight `weight`. A visible refusal elsewhere counts as one more unwilling office, a visible yes as one more willing one.
   *   open = false   offices decide without seeing each other. We take the equilibrium with the most joining.
   *   open = true    offices decide in turn and see every earlier answer. Solved backwards from the last office.
   * The truth is that each office is willing with chance `real` (default: trust). Seeing something changes choices, never the truth.
   * Returns { success, joins }: chance that the plan works, and the share of offices that join.
   */
  function coord(o) {
    var a = o.trust * o.weight + (o.did || 0), b = (1 - o.trust) * o.weight + (o.declined || 0), real = o.real == null ? o.trust : o.real, n = o.n, k = o.k, tau = o.tau, memo = {};
    // chance that at least `need` of `left` others are willing, given a belief Beta(x, y)
    function belief(left, need, x, y) { if (need <= 0) return 1; if (need > left) return 0; var p = x / (x + y); return p * belief(left - 1, need - 1, x + 1, y) + (1 - p) * belief(left - 1, need, x, y + 1); }
    if (!o.open) { var go = belief(n - 1, k - 1, a + 1, b) >= tau; return { success: go ? tail(n, k, real) : 0, joins: go ? real : 0, join: go }; }
    // left offices still to decide, j joined, u seen to be unwilling. v = success as this belief sees it, t = true success, e = true expected joins
    function node(left, j, u) {
      var key = left + '|' + j + '|' + u; if (memo[key]) return memo[key];
      if (left === 0) return (memo[key] = { v: j >= k ? 1 : 0, t: j >= k ? 1 : 0, e: 0, join: false });
      var yes = node(left - 1, j + 1, u), p = (a + j) / (a + b + j + u);
      if (yes.v >= tau) { var no = node(left - 1, j, u + 1); return (memo[key] = { v: p * yes.v + (1 - p) * no.v, t: real * yes.t + (1 - real) * no.t, e: real * (1 + yes.e) + (1 - real) * no.e, join: true }); }
      // even a willing office stays out here, so staying out says nothing and the next office faces the same belief with one office fewer
      var next = node(left - 1, j, u); return (memo[key] = { v: next.v, t: next.t, e: next.e, join: false });
    }
    var r = node(n, 0, 0); return { success: r.t, joins: r.e / n, join: r.join };
  }
  // Offices answer one after the other and each hears whether anybody before it declined.
  function cascade(o) {
    var quiet = 1, loud = 0, i;                                           // quiet: nobody has declined yet, so all i offices so far joined
    for (i = 0; i < o.n; i++) { loud += quiet * (1 - o.p0) * tail(o.n - i - 1, o.k - i, o.p1); quiet *= o.p0; }
    return quiet + loud;
  }
  return { cascade: cascade, choose: choose, tail: tail, slope: slope, pbTail: pbTail, mean: mean, one: one, many: many, zones: zones, voices: voices, mulligan: mulligan, coord: coord };
});
