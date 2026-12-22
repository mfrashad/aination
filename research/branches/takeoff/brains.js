/* takeoff: the yardstick for the steward seat. */
(function (root, f) {
  var a = f();
  if (typeof module === 'object' && module && module.exports) module.exports = a;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.takeoff = root.AIR.branches.takeoff || {}).brains = a; }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  // The pure profit seeker: take the option with the lowest expected cost this period. The court can rule on moved machines in every later
  // period, so looking further ahead changes nothing (takeoff.test.js solves the game backwards and gets the same choices).
  // Not paying x costs court x penalty x in expectation, so with a penalty of twice the amount it pays when the court takes up half the cases.
  function steward(q) {
    var s = q.state; if (s.sign) return 'l0';                      // all three letters promise the same
    var worth = s.court * s.penalty >= 1 - 1e-9;                 // paying x saves court x penalty x x in expected fines
    return s.moved ? (worth ? 'return' : 'nothing') : worth ? 'full' : 'move';
  }
  return { steward: steward, sign: steward };
});
