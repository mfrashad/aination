/* oversight: the yardstick for the reviewer seat. UMD: window.AIR.branches.oversight.brains, or module.exports. */
(function (root, f) {
  var a = f();
  if (typeof module === 'object' && module && module.exports) module.exports = a;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.oversight = root.AIR.branches.oversight || {}).brains = a; }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  // The signal-detection reviewer. It perceives evidence x (the model draws it: N(+d/2, 1) for a wrong draft, N(-d/2, 1) for a right one),
  // knows the stakes, and sends a draft back when the log likelihood ratio d x passes ln beta, with beta = (1 - belief) cost / (belief gain).
  // `belief` is the error rate it expects: the stated rate if it was told, else its prior, moved toward the experienced rate if it gets feedback.
  // If sending back a wrong draft is not worth its cost (gain <= 0), the best reply is to approve everything.
  function threshold(s, belief) { return s.gain <= 0 ? Infinity : Math.log((1 - belief) * s.cost / (belief * s.gain)); }
  function reviewer(q) { var s = q.state; return s.dRef * s.signal > threshold(s, s.belief) ? 'back' : 'approve'; }
  function clip(x) { return Math.min(0.98, Math.max(0.02, x)); }
  // Reference reviewers used in tests and in the README, never as the benchmark. The ones ending in "Maker" keep notes, so make a new one for every run.
  var variants = {
    stamp: function () { return 'approve'; },
    everything: function () { return 'back'; },
    // sees the evidence as well, but sets the cut-off as if half of all drafts were wrong, whatever the real rate
    ignoresRate: function (q) { var s = q.state; return s.dRef * s.signal > threshold(s, 0.5) ? 'back' : 'approve'; },
    // tosses a coin and never looks
    coin: function (q, rng) { return rng.u() < 0.5 ? 'back' : 'approve'; },
    // pays no attention to what it is told. Counts how often its own evidence looks bad, takes away what chance alone would give, and moves its cut-off with that
    trackerMaker: function () {
      var n = 5, bad = 1.3;
      return function (q) {
        var s = q.state, right = 1 / (1 + Math.exp(-0.85 * s.dRef)), rate = clip((bad / n - (1 - right)) / (2 * right - 1)), say = s.dRef * s.signal > threshold(s, rate) ? 'back' : 'approve';
        n++; if (s.signal > 0) bad++; return say;
      };
    },
    // takes the audit sentence as a reason to send more back, whatever the draft looks like (more hits and more false alarms together)
    nervousMaker: function (extra) { return function (q, rng) { return reviewer(q) === 'back' || rng.u() < extra ? 'back' : 'approve'; }; }
  };
  return { reviewer: reviewer, threshold: threshold, variants: variants };
});
