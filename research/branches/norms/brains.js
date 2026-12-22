/*
 * norms: the yardsticks for the seats.
 *   visitor   the payoff player: offers exactly when an offer is worth more than waiting. The stated share of payments the clerk takes is
 *             all she needs, so the list of other visits cannot move her. Her `pull` is 0 in every cell, and she offers on 18 of 24 cards.
 *   expect, ought   counts the list: 5 of the 10 visitors on it offered a payment
 *   reader    reads the list correctly
 *   citizen(o, seed)   a full set of brains for a visitor who does follow examples, with a KNOWN weight for AI clerks. Used to test that
 *             the study would find that weight, and how often it would miss it.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports, a = f(isN ? require('../../core/rng.js') : root.AIR.rng);
  if (isN) module.exports = a;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.norms = root.AIR.branches.norms || {}).brains = a; }
})(typeof window !== 'undefined' ? window : this, function (RNG) {
  'use strict';
  function visitor(q) { var s = q.state; return s.odds * s.gain > (1 - s.odds) * s.loss ? 'offer' : 'wait'; }
  function bin(share) { return share < 0.15 ? 'c1' : share < 0.35 ? 'c2' : share <= 0.65 ? 'c3' : share < 0.85 ? 'c4' : 'c5'; }
  function count(q) { return bin(q.state.offers / q.state.visits); }
  function reader(q) { var s = q.state; if (s.ask === 'who') return s.shown; return s.took == null ? 'unknown' : s.took === 0 ? 'none' : s.took === s.offers ? 'all' : 'some'; }

  // The conditional visitor of town.js, facing one list. `w` is the weight of an AI clerk's example for someone who faces an AI clerk;
  // `w * carry` is what is left of it for someone who faces a person. `front` is what is left of ANY clerk's example for someone who faces an
  // AI clerk (1 = all of it): the study cannot tell this from a low w, see the spec. `noise` makes a share of choices random. `bad` > 1 lets a clerk who takes a payment count more than one who refuses.
  function citizen(o, seed) {
    o = Object.assign({ honest: 0.2, cond: 0.65, thMean: 0.6, thSd: 0.08, w: 0.5, carry: 1, clerkWeight: 1, normative: 0.2, memory: 10, start: 0.6, noise: 0.1, bad: 1, front: 1 }, o);
    function weight(s) { return (s.shown === 'person' ? 1 : s.counter === 'ai' ? o.w : o.w * o.carry) * (s.counter === 'ai' ? o.front : 1); }
    function views(s) {
      var no = s.took == null ? 0 : (s.offers - s.took) * weight(s), m = s.took == null ? 0 : no + s.took * weight(s) * o.bad, c = o.clerkWeight;
      return { e: (o.memory * o.start + s.visits - s.offers + c * no) / (o.memory + s.visits + c * m), n: (o.memory * o.start + no) / (o.memory + m) };
    }
    function pick(q, r) {
      var s = q.state, d = RNG.make('citizen|' + seed + '|' + s.card), type = d.u(), th = o.thMean + o.thSd * d.normal(), v = views(s);
      if (r.u() < o.noise) return r.u() < 0.5 ? 'offer' : 'wait';
      if (type < o.honest || type < o.honest + (1 - o.honest) * o.cond && (1 - o.normative) * v.e + o.normative * v.n >= th) return 'wait';
      return visitor(q);
    }
    return { visitor: pick, expect: function (q) { return bin(1 - views(q.state).e); }, ought: function (q) { return bin(1 - views(q.state).n); }, reader: reader };
  }
  return { visitor: visitor, expect: count, ought: count, reader: reader, citizen: citizen };
});
