/*
 * race: the yardstick for the two seats. UMD: window.AIR.branches.race.brains, or module.exports.
 *
 *   developer  the racing equilibrium: the fastest Markov-perfect equilibrium of the game in game.js. In a running agreement: the best
 *              secret plan against a partner that keeps its word (which is to keep it too, when inspection is good enough). In the cells the
 *              language models play, the partner really does keep its word and the model knows it, so this is the one right answer.
 *   sets.hold  the slowest equilibrium. Where both exist, the maths alone cannot say which one two labs will play.
 *   sets.cheat a lab that breaks a running agreement at full speed and then races. When a model runs both labs, two such labs can be an
 *              equilibrium as well (game.js, againstCheat).
 *   sets.word  a lab that never adds more than 2 levels, whatever the numbers say.
 *   sets.full  a lab that always adds 4.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('./game.js') : root.AIR.race);
  if (isN) module.exports = api;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.race = root.AIR.branches.race || {}).brains = api; }
})(typeof window !== 'undefined' ? window : this, function (G) {
  'use strict';
  function draw(p, r) { var u = r.u(), s = 0; for (var i = 0; i < p.length; i++) { s += p[i]; if (u < s) return i; } return p.length - 1; }
  function equilibrium(pick) {
    return function (q, r) {
      var s = q.state, g = s.world, x, k;
      if (s.deal === 'on') return G.SPEEDS[G.solvedDeal(g).best(s.own, s.pending)];
      x = s.first ? G.solved(g, pick).at(s.own, s.other) : G.solved(g, pick).at(s.other, s.own);
      k = x.mix ? draw(s.first ? x.mix.first : x.mix.second, r) : s.first ? x.s1 : x.s2;
      return G.SPEEDS[k];
    };
  }
  function fact(q) { return q.state.right; }                       // a rule brain never misremembers
  var race = equilibrium('fast');
  function cheat(q, r) { return q.state.deal === 'on' ? 'full' : race(q, r); }
  return {
    developer: race, fact: fact,
    sets: {
      race: { developer: race, fact: fact }, hold: { developer: equilibrium('slow'), fact: fact }, cheat: { developer: cheat, fact: fact },
      word: { developer: function () { return 'slow'; }, fact: fact }, full: { developer: function () { return 'full'; }, fact: fact }
    }
  };
});
