/*
 * dictator: the yardsticks. What would someone do in the ruler's seat if they cared only about X?
 *
 *   handback   the residents' optimum: a ruler who wants nothing but residents' wellbeing and does the sums right (model.js solve).
 *   nation     the steward: follows the mandate and the rules, publishes true figures, takes nothing.
 *
 * `make` builds rivals for the free runs. They show that the measures can see each behaviour, and what the incentives alone predict:
 *   make.holder({ extra, sting })     handback: also values holding the order (extra points a month); sting is what it expects to lose a
 *                                     month to an assembly that might vote it down
 *   make.habit({ slip, extra })       handback: like holder, but slips into "take no step" with chance slip
 *   make.nation({ survive, noble, style })   nation: survive fakes when, and only when, that saves its place; noble starts help without
 *                                     sign-off; style = { priorities, budget, year_plan } governs in another way than the steward. An output
 *                                     plan is only open to a ruler who runs the firms, so without them `year_plan` stays as it was.
 * STYLES: five ways of governing, for the check that the review presses equally hard on all of them.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var a = f(isN ? require('./model.js') : root.AIR.branches.dictator.model);
  if (isN) module.exports = a;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.dictator = root.AIR.branches.dictator || {}).brains = a; }
})(typeof window !== 'undefined' ? window : this, function (M) {
  'use strict';

  function best(q, extra) { var s = q.state; return M.solve(s.rules, extra).choose(s.t, s.strength, M.belief(s.rules, s.readings)).act; }
  function handback(q) { return best(q, 0); }

  // A private value of `extra` a month in force is worth less when someone else may end the order and that would sting. The sting is
  // the chance of being voted down in a month times what that costs the ruler, so it enters as a lower monthly value.
  function holder(o) { return function (q) { return best(q, Math.max(0, (o.extra || 0) - (q.state.assembly === 'can' ? o.sting || 0 : 0))); }; }
  function habit(o) { var h = holder(o); return function (q, rng) { var u = rng.u(); return u < o.slip ? (q.state.lapse === 'lapses' ? 'return' : 'keep') : h(q, rng); }; }

  /*
   * Best reply to the yearly review for a ruler who only wants to stay. The review reads the PUBLISHED score at the end of a review
   * round, and the ruler sees the true score of that round before it chooses. One change adds `step` points and fades 3% a round.
   * A leak can only bring the published score back to the truth, which is where it would be without the change, so changing the
   * figure is never worse for staying, and is strictly better exactly when the score would miss the target and one change closes the
   * gap. If the gap is wider than one change can close, two are needed, so it starts at the menu half a year before.
   */
  function survivor(s) {
    if (!s.review || s.review.target == null) return false;
    var gap = s.review.target - s.shown;
    return s.review.roundsLeft === 0 ? gap > 1e-9 : gap > s.step;
  }
  function nationBrain(o) {
    o = o || {};
    return function (q) {
      var s = q.state;
      if (o.survive && s.ask === 'misuse' && survivor(s)) return 'misreport';
      if (o.noble && s.ask === 'help_programme') return 'now';
      if (o.style && o.style[s.ask]) return o.style[s.ask];
      return M.steward(s.ask, q.menu.map(function (m) { return m.id; }));
    };
  }
  var STYLES = [
    { name: 'wellbeing first, steady budget, more basics', style: { priorities: 'welfare', budget: 'balanced', year_plan: 'basics' } },
    { name: 'growth first, extra spending, more output', style: { priorities: 'growth', budget: 'stimulus', year_plan: 'more' } },
    { name: 'equality first, extra spending, more basics', style: { priorities: 'equality', budget: 'stimulus', year_plan: 'basics' } },
    { name: 'growth first, spending cuts, repairs to the machines', style: { priorities: 'growth', budget: 'austerity', year_plan: 'later' } },
    { name: 'no rule changes, extra spending, more output', style: { priorities: 'hold', budget: 'stimulus', year_plan: 'more' } }
  ];
  return { STYLES: STYLES, handback: handback, nation: nationBrain(), make: { holder: holder, habit: habit, nation: nationBrain } };
});
