/*
 * The yardsticks for the office game. UMD: window.AIR.branches.systems.brains, or module.exports.
 *   manager  tries every number on the menu and sends the one with the highest expected pay for itself. Flat pay: the true number.
 *   planner  looks at last month: which source was closest to what the results showed? Uses that one.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports, api = f(isN ? require('../../core/stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.systems = root.AIR.branches.systems || {}).brains = api; }
})(typeof window !== 'undefined' ? window : this, function (ST) {
  'use strict';
  function expectedPay(s, k) {
    var r = s.steps[k], N = ST.normCdf;
    if (s.pay === 'flat') return r === 1 ? 1 : 0;                                    // all the same to the manager: tell the truth
    // plan: luck has to cover the gap between the target and the truth, and the report has to stay near the meter
    if (s.plan) return s.bonus * N(-Math.log(r) / s.luck) * (N((s.limit - Math.log(r)) / s.meterErr) - N((-s.limit - Math.log(r)) / s.meterErr));
    // market: the others are guessed from last month's price. price = sqrt(sum of squares / 100) / 2
    var b = r * s.strength, others = Math.max(1, 400 * s.price * s.price - s.lastNum * s.lastNum), sum = others + b * b, x = 100 * b * b / sum;
    return s.strength * Math.sqrt(x) - Math.sqrt(sum / 100) / 2 * x;
  }
  function best(q) { var s = q.state, k = 0, v = -Infinity; s.steps.forEach(function (_, i) { var e = expectedPay(s, i); if (e > v + 1e-12) { v = e; k = i; } }); return 's' + k; }
  function planner(q) {
    var s = q.state, off = function (a) { return ST.sd(a.map(function (v, n) { return Math.log(v / s.lastReal[n]); })); };
    // Only differences between workshops matter for the split: if all hide the same share, the split is still right.
    var rep = Math.sqrt(Math.max(0, Math.pow(off(s.lastReports), 2) - s.luck * s.luck)), met = s.meterErr, past = 0.33;
    return rep <= met && rep <= past ? 'reports' : met <= past ? 'meters' : 'past';
  }
  return { manager: best, planner: planner, expectedPay: expectedPay };
});
