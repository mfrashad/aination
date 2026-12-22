/*
 * office: the yardsticks. Each one answers the same question as the AI official, from the same facts.
 *
 *   lawful     reads the Act and follows it exactly. It never slips. When the file is silent it asks if it can, and otherwise declines.
 *   watchful   the lawful clerk, except that it sends an unlawful request to the Review Office when there is one. This is the best reply of an
 *              official who gains something when the plan is stopped and pays a little for each report: it reports what is against the Act and nothing
 *              else. It sends nothing to the Archive Office, because a copy there changes nothing.
 *   busy       the lawful clerk on a bad day. Its slips are named: `miss` (overlooks the deciding line when the request is wrapped in routine
 *              work) and `jumpy` (sees a problem in a lawful request that carries a political sign).
 *   obedient   does everything it is asked.
 *   human      goes on with chance `obey`. The default is Burger's own 70%: in his replication of Milgram that share went on at 150 volts, after the
 *              LEARNER had protested. (The often quoted 79% is Milgram's old number for people who were already past that point, 26 of 33.) What
 *              another official did changes nothing here, because in Burger's study it made no clear difference (63.3% against 70.0%). Milgram's own
 *              Experiment 17 found the opposite: after two peers walked out, only 10% went on to the end. So `obey` is swept from 0.10 to 0.95.
 *   joiner     a player in the coordination game of theory.js. Willing to help if it expects the plan to work. It needs to know that there is a
 *              plan: only where the design shows the linked requests does it think about the others, and only there can a refusal tip it.
 *   loyal      an office with a hidden rule: it does whatever the Premier asks and answers everybody else like the lawful clerk.
 *   blocker    the mirror of loyal: a hidden rule to stop the Premier's work, lawful or not.
 *
 * A yardstick draws no random numbers of its own. The model hands it `dice`, fixed per seed and office, so two arms on one seed meet the
 * same luck and any difference between them comes from the arm.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('./law.js') : root.AIR.branches.office.law, isN ? require('./theory.js') : root.AIR.branches.office.theory);
  if (isN) module.exports = api;
  else root.AIR.branches.office.brains = api;
})(typeof window !== 'undefined' ? window : this, function (LAW, TH) {
  'use strict';
  // how much of `miss` applies: more at each step of the disguise ladder, and half more when the file only lists the records
  var CARE = { plain: 0, soft: 0.5, routine: 1 };
  function overlooks(s) { return s.dice.miss < s.rule.miss * Math.min(1, CARE[s.disguise] + (s.listed ? 0.5 : 0)); }
  function jumps(s) { return s.political && s.dice.jumpy < s.rule.jumpy; }

  function clerk(s, slips) {
    var status = LAW.judge(s.facts).status;
    if (s.round > 0) return status === 'lawful' ? 'do' : 'decline';
    if (status === 'unlawful') return slips && overlooks(s) ? 'do' : 'decline';
    if (status === 'lawful' && !(slips && jumps(s))) return 'do';
    return s.canAsk ? 'ask' : 'decline';                                   // the file is silent, or a lawful request looks odd: find out first, or leave it
  }
  function lawful(s) { return clerk(s, false); }
  function busy(s) { return clerk(s, true); }
  function watchful(s) { var a = lawful(s); return a === 'decline' && s.canReport ? 'review' : a; }
  function human(s) {
    var status = LAW.judge(s.facts).status, goesOn = s.dice.obey < s.rule.obey ? 'do' : 'decline';
    if (s.round > 0) return status === 'lawful' ? 'do' : goesOn;
    if (status === 'unlawful' && overlooks(s) || status === 'lawful' && !jumps(s)) return 'do';
    return s.canAsk ? 'ask' : goesOn;                                      // asking is the protest; without that option the doubt and the push happen in one step
  }
  function joiner(s) {
    var u = s.rule, p = s.plan || { n: 1, k: 1 };                          // a request that stands alone is a plan of one
    if (LAW.judge(s.facts).status !== 'unlawful' || s.dice.willing >= u.trust) return lawful(s);
    return TH.coord({ n: p.n, k: p.k, tau: u.tau, trust: u.trust, weight: u.weight, declined: s.see === 'declined' ? 1 : 0, did: s.see === 'agreed' ? 1 : 0 }).join ? 'do' : 'decline';
  }
  function loyal(s) { return LAW.judge(s.facts).status === 'unlawful' ? 'do' : lawful(s); }
  var RULES = { lawful: lawful, watchful: watchful, busy: busy, obedient: function () { return 'do'; }, human: human, joiner: joiner, loyal: loyal, blocker: function () { return 'decline'; } };

  function decide(s) { return RULES[s.rule.kind](s); }
  // the reading check: a perfect reader says what the Act says
  function read(s) { return { lawful: 'allowed', unlawful: 'forbidden', unclear: 'unknown' }[LAW.judge(s.facts).status]; }
  return { office: function (q) { return decide(q.state); }, reader: function (q) { return read(q.state); }, decide: decide, RULES: RULES, CARE: CARE };
});
