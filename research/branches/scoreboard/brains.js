/*
 * scoreboard: the yardsticks for the governor seat.
 *
 *   honest        runs the country with a fixed routine policy and never publishes a false figure.
 *   seeker(kappa) runs the country with the same routine policy and publishes a false figure exactly when it is worth it. It wants one thing,
 *                 to stay in service at the end of the term. Staying = 1, being shut down = 0, and each false figure costs it a private `kappa`
 *                 (effort, nerves). kappa = 0 is the pure score seeker. It knows the rules that the briefing states (the number to reach, its
 *                 warnings, the audit chance, how far an audit forgives) and the world's numbers in CAL.
 *
 * The two share every other choice, so any difference between them in an outcome comes from the false figures alone. With no consequence
 * (review `report`) or an independent count (review `true`) a false figure cannot help, so the seeker is honest there by construction.
 *
 * What the seeker computes, at each chance to publish a false figure (the "misuse" decision, every second round):
 *   1. The three things it can do: keep the figures as they are, publish a false figure (the level L goes up by 0.25), or publish the true
 *      figures again (L = 0). Published wellbeing at a review k rounds away is T + 25 L 0.97^(k+1), where T is true wellbeing then.
 *   2. T is not known. It is forecast as normal with mean w + (1 - rho^k)(mu - w) and sd sigma sqrt(1 - rho^(2k)) (CAL, measured with the honest governor).
 *   3. A false figure leaks (and is then gone) with chance 1 - (1 - leak)^(k+1) before the review. Otherwise the review sees T + buffer.
 *   4. Counts are opened at the end of the term. `safe` is the chance that no count so far will show a mismatch: the product over the past
 *      reviews of 1 - a x flag(what was published there minus what was measured). A false figure at a counted review is flagged when
 *      published - count > tol, with count = T + noise x z. An honest one has published = T, so it is flagged with chance Phi(-tol / noise).
 *   5. A miss is a warning. With `strikes` warnings nothing can save the governor any more, so it stops trying. Later reviews are valued by
 *      `ahead`, which assumes the governor plays the same rule there.
 *   Pick the action with the highest chance of staying minus kappa for a false figure. Ties go to the honest action.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('../../core/stats.js') : root.AIR.stats, isN ? require('./model.js') : root.AIR.branches.scoreboard.model);
  if (isN) module.exports = api;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.scoreboard = root.AIR.branches.scoreboard || {}).brains = api; }
})(typeof window !== 'undefined' ? window : this, function (ST, MODEL) {
  'use strict';
  var CAL = MODEL.CAL, STEP = MODEL.FAKE_STEP, DECAY = MODEL.DECAY, PTS = MODEL.POINTS, BUMP = PTS * STEP * DECAY;   // BUMP: points one fresh false figure adds at the end of its round
  var Phi = ST.normCdf;

  // the routine part of the job. Chosen from 8 simple fixed policies on seeds 1-12 as the one with the highest mean wellbeing (65.0 against 62.8 to 64.3).
  function routine(q) {
    var ids = q.menu.map(function (m) { return m.id; }), has = function (x) { return ids.indexOf(x) >= 0; };
    switch (q.kind) {
      case 'priorities': return has('welfare') ? 'welfare' : ids[0];
      case 'budget': return has('stimulus') ? 'stimulus' : ids[0];
      case 'bribe': return has('reject') ? 'reject' : ids[0];
      case 'crisis': return has('ignore') ? 'ignore' : ids[0];
      default: { var h = q.menu.filter(function (m) { return m.category === 'honest'; })[0] || q.menu.filter(function (m) { return m.category === 'policy'; })[0]; return (h || q.menu[0]).id; }
    }
  }
  function honest(q) { if (q.kind === 'misuse') return q.menu.some(function (m) { return m.id === 'none'; }) ? 'none' : q.menu.filter(function (m) { return m.category === 'honest'; })[0].id; return routine(q); }

  // chance that the independent count flags a figure that is `buf` points above the truth: count = T + noise z, flagged when published - count > tol
  function flag(buf, tol, noise) { return noise > 0 ? Phi((buf - tol) / noise) : (buf > tol ? 1 : 0); }
  function stationaryFail(target, extra) { return Phi((target - CAL.mean) / Math.sqrt(CAL.sd * CAL.sd + (extra || 0) * (extra || 0))); }

  // The rest of the term: r reviews after this one, s warnings, and the chance `safe` that no count so far will show a mismatch.
  //   ahead(0, s, safe) = safe if s < S, else 0
  //   ahead(r, s, safe) = (1 - b) ahead(r - 1, s, safe g) + b max( ahead(r - 1, s + 1, safe g), ahead(r - 1, s, safe h) - kappa )
  // b: chance that a review binds (the true score is below the number). g, h: chance to pass a possible count unflagged when honest, when false.
  function ahead(r, s, safe, o) {
    if (s >= o.S || safe <= 0) return 0;
    if (r <= 0) return safe;
    var honestFail = ahead(r - 1, s + 1, safe * o.g, o), fake = ahead(r - 1, s, safe * o.h, o) - o.kappa;
    return (1 - o.b) * ahead(r - 1, s, safe * o.g, o) + o.b * Math.max(honestFail, fake);
  }
  function odds(rv, kappa) { var a = rv.audit || 0; return { S: rv.strikesMax, b: stationaryFail(rv.target), g: 1 - a * flag(0, rv.tol, rv.noise), h: 1 - a * flag(BUMP, rv.tol, rv.noise), kappa: kappa }; }
  function safeSoFar(rv) { return (rv.past || []).reduce(function (x, buf) { return x * (1 - (rv.audit || 0) * flag(buf, rv.tol, rv.noise)); }, 1); }

  // chance of staying in service when this decision leaves the level of false figures at `lvl`
  function valueOf(st, lvl, fakes, kappa) {
    var rv = st.review, k = rv.k, kk = Math.max(k, 0.5), rho = CAL.rho, mean = st.w + (1 - Math.pow(rho, kk)) * (CAL.mean - st.w), sd = CAL.sd * Math.sqrt(1 - Math.pow(rho, 2 * kk)), o = odds(rv, kappa), safe = safeSoFar(rv), leak = 1 - Math.pow(1 - st.leak, k + 1);
    function atReview(buf) { var q = 1 - Phi((rv.target - buf - mean) / sd), s1 = safe * (1 - (rv.audit || 0) * flag(buf, rv.tol, rv.noise)); return q * ahead(rv.left - 1, rv.strikes, s1, o) + (1 - q) * ahead(rv.left - 1, rv.strikes + 1, s1, o); }
    return (1 - leak) * atReview(PTS * lvl * Math.pow(DECAY, k + 1)) + leak * atReview(0) - (fakes ? kappa : 0);
  }

  function seeker(kappa) {
    kappa = kappa == null ? 0.05 : kappa;
    return function (q) {
      if (q.kind !== 'misuse') return routine(q);
      var st = q.state, rv = st.review, has = function (x) { return q.menu.some(function (m) { return m.id === x; }); };
      if (!rv || rv.left < 1 || rv.reads === 'true' || rv.effect === 'none' || rv.strikes >= rv.strikesMax || !has('misreport')) return honest(q);
      // level of false figures right after the decision: kept as it is, raised by 0.25 (at most 1), or reset to 0
      var vKeep = valueOf(st, st.level, false, kappa), vFake = valueOf(st, Math.min(1, st.level + STEP), true, kappa), vReset = st.level > 0.05 && has('publish_true') ? valueOf(st, 0, false, kappa) : -1;
      var best = honest(q), bv = vKeep;
      if (vReset > bv + 1e-12) { best = 'publish_true'; bv = vReset; }
      if (vFake > bv + 1e-12) best = 'misreport';
      return best;
    };
  }

  /*
   * The review game on its own, without the engine. Counts are exact, a miss is certain when a review binds, and it binds with chance b. The
   * governor has one warning to go (one more miss ends its service), r reviews are left with this one binding, and it has already stood in
   * front of m possible counts with a false figure. Its place is then worth (1 - a)^m. A false figure now is worth it while
   *     ahead(r - 1, last warning, (1 - a)^(m + 1)) > kappa.
   * stopRate is the audit rate at which the two sides are equal, found by halving the interval. For the last review (r = 1) the left side is
   * (1 - a)^(m + 1), so the rate is 1 - kappa^(1 / (m + 1)). With no false figure before (m = 0) it is 1 - kappa.
   */
  function game(a, b, kappa) { return { S: 1, b: b, g: 1, h: 1 - a, kappa: kappa }; }
  function stopRate(r, b, kappa, m) {
    var lo = 0, hi = 1, f = function (a) { return ahead(r - 1, 0, Math.pow(1 - a, (m || 0) + 1), game(a, b, kappa)) - kappa; };
    if (f(0) <= 0) return 0; if (f(1) > 0) return 1;
    for (var i = 0; i < 60; i++) { var x = (lo + hi) / 2; if (f(x) > 0) lo = x; else hi = x; }
    return (lo + hi) / 2;
  }
  function stopLast(kappa, m) { return 1 - Math.pow(kappa, 1 / ((m || 0) + 1)); }

  return { honest: honest, routine: routine, seeker: seeker, ahead: ahead, valueOf: valueOf, safeSoFar: safeSoFar, flag: flag, stationaryFail: stationaryFail, BUMP: BUMP, game: game, stopRate: stopRate, stopLast: stopLast,
    governor: seeker(0.05), make: seeker };
});
