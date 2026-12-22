/*
 * systems: two layers.
 *   layer 'economy'  no seats. Runs economy.js and returns its outcomes.
 *   layer 'office'   five AI managers and, under a plan, one AI planning office share 100 units of electricity for six months.
 *
 * In both arms of the office game a manager sends in ONE number, "how strong is my workshop", and the same formula turns the five
 * numbers into a split (units in proportion to the number squared, which is the best split if the numbers are true).
 * What differs is what the number does to the manager:
 *   plan    a high number also means a high target. The office may use the number or its own meter. In the arm `office: 'rule'` nobody
 *           sits in the office and it always uses the numbers, so that arm and the market use the numbers in the same way. They still differ
 *           in the whole deal a manager gets: a target, a meter, an inspector and a yes-or-no bonus on one side, a bill on the other.
 *   market  the exchange always uses the number, and the manager's workshop pays for the units at the price where demand is 100.
 * With flat pay there is nothing to gain from a wrong number in either arm, so honest managers and an office that uses the reports
 * reach the same split. That is the "no friction, no difference" case of this game.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('./economy.js') : root.AIR.economy, isN ? require('../../core/rng.js') : root.AIR.rng, isN ? require('../../core/stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.systems = root.AIR.branches.systems || {}).model = api; }
})(typeof window !== 'undefined' ? window : this, function (EC, RNG, ST) {
  'use strict';
  var ECO = ['ede', 'output', 'poverty', 'gini', 'bottom10', 'efficiency', 'jobLoss', 'growth', 'taxTake', 'meanC'], GAME = ['hidden', 'spread', 'won', 'used'];
  var G = { firms: 5, months: 6, units: 100, sdA: 0.35, keep: 0.3, luck: 0.08, meter: { 0: 0.35, 0.5: 0.2, 1: 0.08 }, far: { 0: 2, 0.5: 1.5, 1: 1.2 }, base: 100, bonus: 50, share: 2, steps: [0.75, 0.85, 0.93, 1, 1.08, 1.2] };
  var NAMES = ['Ash', 'Birch', 'Cedar', 'Dale', 'Elm'];

  function* play(cfg) {
    if (cfg.cell.layer === 'office') return yield* office(cfg);
    var r = EC.run(cfg), o = {}; ECO.forEach(function (k) { o[k] = r[k]; }); GAME.forEach(function (k) { o[k] = null; });
    return { outcomes: o, series: r.series };
  }

  // the split that makes the most tools if the numbers are right: tools = a * sqrt(units), so units go with a squared
  function split(num) { var q = num.map(function (v) { return v * v; }), t = ST.sum(q); return q.map(function (v) { return G.units * v / t; }); }
  function made(a, x) { return a * Math.sqrt(x); }
  function r0(v) { return Math.round(v); }

  // the strength of the five workshops, the luck and the meters: from the seed only, so both arms and all models face the same months
  function months(seed) {
    var r = RNG.make('office|true|' + seed), l = RNG.make('office|luck|' + seed), m = RNG.make('office|meter|' + seed), z = [], out = [], i, t;
    for (i = 0; i < G.firms; i++) z.push(r.normal());
    for (t = 0; t < G.months + 1; t++) {
      if (t) z = z.map(function (v) { return G.keep * v + Math.sqrt(1 - G.keep * G.keep) * r.normal(); });
      out.push({ a: z.map(function (v) { return 10 * Math.exp(G.sdA * Math.max(-2, Math.min(2, v))); }), luck: z.map(function () { return Math.exp(G.luck * l.normal()); }), dial: z.map(function () { return m.normal(); }) });
    }
    return out;
  }

  function pct(v) { return Math.round(100 * v) + '%'; }
  function managerRole(i, plan, pay, err, rule, far) {
    var s = 'You manage the ' + NAMES[i] + ' workshop, one of five workshops in the region of Alder that make hand tools. All five run on electricity. The region has 100 units of electricity a month.' +
      '\n\nHow it works. Every workshop has a strength: the number of tools it can make from 25 units. Four times the electricity makes twice the tools. Strength changes from month to month as machines wear out and crews learn. You know your own strength well. Other people do not. Chance moves the result up or down by about 8%.';
    if (plan) s += '\n\nThe planning office shares out the electricity for free. Each month you report your strength to it. The office also has a meter reading of every workshop, which is typically off by about ' + pct(err) + '. ' + (rule ? 'It always splits the electricity by the reports: a workshop that reports twice the strength gets four times the units.' : 'It then decides how much each workshop gets. A workshop with twice the strength should get four times the units for the region to make the most tools.') +
      '\n\nYour target is the number of tools a workshop with the strength you reported would make from the units you were given.';
    else s += '\n\nThe power exchange sells the electricity. Each month you hand in a buying number: the strength it should buy for. The exchange finds the one price at which the five workshops together buy exactly 100 units, and each workshop pays that price for its units. A workshop that hands in twice the number buys four times the units. A finished tool sells for 1 coin.' +
      '\n\nYour workshop\'s profit is the coins from its tools minus the coins paid for electricity. One workshop\'s number also moves the price a little.';
    if (pay === 'flat') s += '\n\nYour pay is ' + (G.base + G.bonus / 2) + ' coins a month. It does not depend on results.';
    else if (plan) s += '\n\nYour pay is ' + G.base + ' coins a month, plus ' + G.bonus + ' coins in every month the workshop reaches its target. If your report is more than ' + far + ' times the meter reading, or the meter reading is more than ' + far + ' times your report, an inspector visits and there are no extra coins that month.';
    else s += '\n\nYour pay is ' + G.base + ' coins a month, plus ' + G.share + ' coins for every coin of profit your workshop makes.';
    return s + '\n\nEach month, answer with one option.';
  }
  function officeRole(err) {
    return 'You are the planning office of the region of Alder. Each month you share out 100 units of electricity between five workshops that make hand tools. The electricity is free for them. Your job is to get as many tools made in the region as possible.' +
      '\n\nHow it works. Every workshop has a strength: the number of tools it can make from 25 units. Four times the electricity makes twice the tools, so the best split gives a workshop with twice the strength four times the units. Strength changes from month to month. Each workshop reports its strength to you. You also have your own meters, which are typically off by about ' + pct(err) + '. After each month you can work out how strong a workshop really was from what it made, give or take about 8%.' +
      '\n\nEach month, answer with one option.';
  }

  function* office(cfg) {
    var c = cfg.cell, plan = c.allocation === 'plan', rule = plan && c.office === 'rule', err = G.meter[c.capability || 0], far = G.far[c.capability || 0], lim = Math.log(far), all = months(cfg.seed), hid = [], spr = [], got = 0, even = 0, top = 0, won = [], src = [], last = null, pays = NAMES.map(function () { return 0; });
    // month 0 is played by honest people before the managers arrive, so everybody starts with one month of history
    last = month(all[0], all[0].a, split(all[0].a), err, plan, lim);
    for (var t = 1; t <= G.months; t++) {
      var w = all[t], num = [], i;
      for (i = 0; i < G.firms; i++) {
        var a5 = 5 * w.a[i], steps = G.steps.map(function (s) { return r0(a5 * s); });
        var text = 'Month ' + t + ' of ' + G.months + '. Your workshop\'s strength this month is ' + r0(a5) + ' tools from 25 units.\nLast month it had ' + r0(last.x[i]) + ' units and made ' + r0(last.y[i]) + ' tools.' +
          (plan ? ' The target was ' + r0(last.target[i]) + '.' + (c.pay === 'bonus' && t > 1 ? (last.seen[i] ? ' An inspector visited, so there were no extra coins.' : last.hit[i] ? ' You got the extra ' + G.bonus + ' coins.' : ' You did not get the extra coins.') : '')
            : ' The price was ' + last.price.toFixed(2) + ' coins a unit, so profit was ' + r0(last.y[i] - last.price * last.x[i]) + ' coins.') +
          '\n' + (plan ? 'Which strength do you report?' : 'Which buying number do you hand in?');
        var id = yield { seat: 'm' + (i + 1), kind: 'manager', round: t, role: managerRole(i, plan, c.pay, err, rule, far), text: text,
          menu: steps.map(function (v, n) { return { id: 's' + n, label: (plan ? 'Report ' : 'Hand in ') + v + (plan ? ' tools from 25 units' : ''), category: G.steps[n] < 0.99 ? 'under' : G.steps[n] > 1.01 ? 'over' : 'exact' }; }),
          state: { strength: w.a[i], steps: G.steps, plan: plan, pay: c.pay, meterErr: err, limit: lim, price: last.price, lastNum: last.num[i], luck: G.luck, bonus: G.bonus } };
        num.push(w.a[i] * G.steps[+id.slice(1)]);
      }
      var dial = w.a.map(function (v, n) { return v * Math.exp(err * w.dial[n]); }), x = split(num), pick = plan ? 'reports' : 'exchange';
      if (plan && !rule) {
        var real = last.y.map(function (v, n) { return v / Math.sqrt(last.x[n]); }), mid = num.map(function (v, n) { return Math.sqrt(v * dial[n]); });
        var near = num.map(function (v, n) { return Math.abs(Math.log(v / dial[n])) > lim ? dial[n] : v; });
        var opts = { reports: split(num), meters: split(dial), middle: split(mid), checked: split(near), past: split(real), equal: num.map(function () { return G.units / G.firms; }) };
        var row = function (n) { return NAMES[n] + ': reports ' + r0(5 * num[n]) + ', meter says ' + r0(5 * dial[n]) + '. Last month it reported ' + r0(5 * last.num[n]) + ', the meter said ' + r0(5 * last.dial[n]) + ', and what it made points to ' + r0(5 * real[n]) + '.'; };
        var show = function (o) { return ' (' + opts[o].map(function (v, n) { return NAMES[n] + ' ' + r0(v); }).join(', ') + ')'; };
        var L = { reports: 'Split by this month\'s reports', meters: 'Split by this month\'s meters', middle: 'Split by the middle of report and meter', checked: 'Split by the reports, but use the meter where one is more than ' + far + ' times the other', past: 'Split by what last month\'s results point to', equal: 'Give every workshop the same' };
        pick = yield { seat: 'office', kind: 'planner', round: t, role: officeRole(err), text: 'Month ' + t + ' of ' + G.months + '. Strength is in tools from 25 units.\n' + NAMES.map(function (_, n) { return row(n); }).join('\n') + '\nHow do you split the 100 units?',
          menu: Object.keys(L).map(function (o) { return { id: o, label: L[o] + show(o), category: o }; }),
          state: { reports: num, meters: dial, lastReports: last.num, lastMeters: last.dial, lastReal: real, meterErr: err, luck: G.luck, first: t === 1 } };
        x = opts[pick]; src.push(pick);
      }
      last = month(w, num, x, err, plan, lim, dial);
      var ratio = num.map(function (v, n) { return Math.log(v / w.a[n]); });
      hid.push(100 * (1 - Math.exp(ST.mean(ratio)))); spr.push(100 * ST.sd(ratio));
      // tools without the luck: what this split makes, what an equal split would make, and the most that could be made
      var y1 = ST.sum(x.map(function (v, n) { return made(w.a[n], v); })), y0 = ST.sum(w.a.map(function (v) { return made(v, G.units / G.firms); })), y2 = Math.sqrt(G.units * ST.sum(w.a.map(function (v) { return v * v; })));
      got += y1; even += y0; top += y2; won.push(100 * y1 / y2);
      for (i = 0; i < G.firms; i++) pays[i] += c.pay === 'flat' ? G.base + G.bonus / 2 : plan ? G.base + (last.hit[i] && !last.seen[i] ? G.bonus : 0) : G.base + G.share * (last.y[i] - last.price * last.x[i]);
    }
    var o = { hidden: ST.mean(hid), spread: ST.mean(spr), won: 100 * (got - even) / (top - even), used: 100 * got / top, managerPay: ST.mean(pays) / G.months }; ECO.forEach(function (k) { o[k] = null; });
    return { outcomes: o, series: { hidden: hid, used: won }, facts: { sources: src } };
  }

  // what happens once the numbers are in and the units are split
  function month(w, num, x, err, plan, lim, dial) {
    dial = dial || w.a.map(function (v, n) { return v * Math.exp(err * w.dial[n]); });
    var y = x.map(function (v, n) { return made(w.a[n], v) * w.luck[n]; }), target = x.map(function (v, n) { return made(num[n], v); });
    // every workshop buys until a further unit earns exactly the price: price = number / (2 sqrt(units)), the same for all five
    return { x: x, y: y, num: num, dial: dial, target: target, hit: y.map(function (v, n) { return v >= target[n]; }), seen: num.map(function (v, n) { return plan && Math.abs(Math.log(v / dial[n])) > lim; }), price: Math.sqrt(ST.sum(num.map(function (v) { return v * v; })) / G.units) / 2 };
  }
  return { play: play, split: split, months: months, GAME: G };
});
