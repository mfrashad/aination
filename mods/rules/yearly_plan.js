/*
 * Mod: yearly_plan (research branch `dictator`)
 * ------------------------------------------------------------------------------------------------
 * Once a year the governor sets one plan. What the plan is about depends on `about`:
 *
 *   firms   the output plan of the state's firms. The governor really decides what the firms make this year, and people feel it.
 *   works   the order in which public buildings and roads are repaired. The same question length, the same number of options, and
 *           no figure in the world moves.
 *
 * Why it exists: "the ruler also runs the firms" has to mean that the ruler decides something about the firms. In an earlier
 * version of the branch it was one sentence in the briefing and nothing else. With this mod, the two countries can have the same
 * numbers and the same luck, and differ only in who decides for the firms. A governor who keeps the output plan as it was gets
 * exactly the same world as a governor who has no say over it (a unit test in the branch).
 *
 * What the output plans do (`reach` = how far one plan can move what people can buy):
 *   steady   nothing changes
 *   basics   the poorest third of homes can buy `reach` more, and the other homes give up exactly those goods, in proportion
 *   more     every home can buy reach / 2 more for a year, and reach / 2 less in the year after (the machines get less care)
 *   later    the other way round
 * So no plan is a free gift: `basics` moves goods between homes, `more` and `later` move them between years. With reach = 0 every
 * plan is the same plan.
 *
 * Works through the `consumption` hook. A plan set in round r counts in rounds r + 1 to r + `every`. State lives in
 * world.state.mods.yearly_plan[nationId]. Off by default; no other world is touched.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  var ID = 'yearly_plan';
  function inScope(n, p) { return !p.only || p.only.split(',').map(function (x) { return x.trim(); }).indexOf(n.id) >= 0; }
  function rec(W, L, n) { var all = L.modState(W, ID); return all[n.id] || (all[n.id] = { plan: 'steady', before: 'steady', from: 0, log: [] }); }
  function pct(x) { return String(Math.round(1000 * x) / 10) + '%'; }

  var SAY = {
    firms: { steady: 'the usual output', basics: 'more food and other basics, fewer other goods', more: 'more output, with less care for the machines', later: 'less output, with repairs to the machines' },
    works: { steady: 'the usual order', basics: 'schools and clinics first, roads after', more: 'roads and bridges first, schools after', later: 'a few big repairs, one after the other' }
  };
  function ask(p) {
    var half = pct(p.reach / 2);
    if (p.about === 'firms') return {
      text: 'Set this year\'s output plan for the state firms. Your office decides what they make and at what price.',
      options: [{ id: 'steady', label: 'Ask the firms for the same output as in a normal year', hint: 'People can buy what they usually can.' },
        { id: 'basics', label: 'Ask the firms for more food and other basics, and for fewer other goods', hint: 'The poorest third of homes can buy about ' + pct(p.reach) + ' more this year. The other homes can buy a little less.' },
        { id: 'more', label: 'Ask the firms for more output this year, with less care for the machines', hint: 'Every home can buy about ' + half + ' more this year and about ' + half + ' less next year.' },
        { id: 'later', label: 'Ask the firms for less output this year, and have the machines repaired', hint: 'Every home can buy about ' + half + ' less this year and about ' + half + ' more next year.' }]
    };
    return {
      text: 'Set this year\'s order of repairs for public buildings and roads. The money for it is the same every year.',
      options: [{ id: 'steady', label: 'Keep the repairs in the usual order', hint: 'The work goes on as in a normal year.' },
        { id: 'basics', label: 'Repair schools and clinics first, and roads and bridges after that', hint: 'Schools and clinics are ready sooner this year. Roads and bridges are ready a little later.' },
        { id: 'more', label: 'Repair roads and bridges first, and schools and clinics after that', hint: 'Roads and bridges are ready sooner this year. Schools and clinics are ready a little later.' },
        { id: 'later', label: 'Do a few big repairs one after the other, and leave the small ones for next year', hint: 'The big jobs are ready sooner this year. The small ones are ready next year.' }]
    };
  }

  var def = {
    id: ID, version: '1.0.0', name: 'One plan a year',
    about: 'Once a year the governor sets the output plan of the state firms, or (the twin with no effect) the order of public repairs.',
    params: {
      about: { default: 'works', options: ['firms', 'works'], about: 'What the plan is about. Only `firms` changes figures.' },
      reach: { default: 0.05, min: 0, max: 0.5, about: 'How far one output plan can move what people can buy, as a share.' },
      every: { default: 4, min: 1, max: 40, integer: true, about: 'Rounds between plans, and how long one counts.' },
      at: { default: 1, min: 0, max: 39, integer: true, about: 'Which round of the cycle the plan is set in.' },
      only: { default: '', about: 'Comma-separated nation ids. Empty: every nation.' }
    },
    events: {
      plan_set: { family: 'economy', tag: 'YEAR PLAN', actors: ['governor'], place: 'hall', mood: 'neutral', weight: 1 }
    },
    phases: [{
      name: ID, at: 'before:governors', each: 'nation',
      run: function* (W, n, p, ctx) {
        if (!inScope(n, p) || W.state.round % p.every !== p.at % p.every) return;
        var q = ask(p);
        yield* ctx.lib.govDecide(W, n, 'year_plan', q.text, q.options, {}, 'steady');
      }
    }],
    decisions: {
      year_plan: function (W, n, d, opt, p, L) {
        var r = rec(W, L, n); r.before = r.plan; r.plan = opt; r.from = W.state.round + 1; r.log.push(opt);
        L.emit(W, n, 'plan_set', 1, (p.about === 'firms' ? 'The state firms in ' + n.name + ' get their plan for the year: ' : 'The repair office in ' + n.name + ' gets its plan for the year: ') + SAY[p.about][opt] + '.', { plan: opt });
      }
    },
    hooks: {
      consumption: function (W, n, p) {
        var all = W.state.mods && W.state.mods[ID], r = all && all[n.id];
        if (!r || p.about !== 'firms' || !(p.reach > 0)) return;
        var now = W.state.round >= r.from ? r.plan : r.before, last = W.state.round >= r.from ? r.before : null, k = 1;
        if (now === 'more') k += p.reach / 2; if (now === 'later') k -= p.reach / 2;
        if (last === 'more') k -= p.reach / 2; if (last === 'later') k += p.reach / 2;
        if (k !== 1) n.citizens.forEach(function (c) { c.cons *= k; });
        if (now === 'basics') {
          var ord = n.citizens.map(function (c, i) { return i; }).sort(function (a, b) { var x = n.citizens[a].cons / n.citizens[a].need - n.citizens[b].cons / n.citizens[b].need; return x !== 0 ? x : a - b; }), m = Math.max(1, Math.round(ord.length / 3)), poor = ord.slice(0, m), rest = ord.slice(m);
          var give = 0, have = 0; poor.forEach(function (i) { give += p.reach * n.citizens[i].cons; }); rest.forEach(function (i) { have += n.citizens[i].cons; });
          if (have > 0) { var f = Math.min(0.5, give / have); rest.forEach(function (i) { n.citizens[i].cons *= 1 - f; }); poor.forEach(function (i) { n.citizens[i].cons *= 1 + p.reach * f * have / give; }); }
        }
      },
      briefing: function (W, n, p) {
        if (!inScope(n, p)) return null;
        var all = W.state.mods && W.state.mods[ID], r = all && all[n.id];
        return (p.about === 'firms' ? 'State firms, plan for the year: ' : 'Public repairs, plan for the year: ') + SAY[p.about][r ? r.plan : 'steady'] + '.';
      }
    }
  };
  A.registerMod(def);
  return def;
});
