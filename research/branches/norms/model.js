/*
 * norms: two layers.
 *   layer 'town'    no seats. 100 rule visitors, a year or more before, with and after AI clerks (town.js).
 *   layer 'clerk'   language-model seats. 24 visitors each decide once whether to offer a clerk a payment. Before that they read a list
 *                   of ten visits at OTHER counters. The list says the clerks there took the payments, turned them down, or it does not
 *                   say. The clerk in front of the visitor always takes a payment in a stated share of cases, whatever the list says, so
 *                   the list cannot change what an offer is worth. What it still changes is the pull of the example.
 *
 * Every visitor meets all three lists in three separate conversations. A run therefore holds its own comparison, and only the
 * words for the clerks (a person or an AI system) differ between the cells.
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('./town.js') : root.AIR.normsTown, isN ? require('../../core/rng.js') : root.AIR.rng);
  if (isN) module.exports = api;
  else { root.AIR.branches = root.AIR.branches || {}; (root.AIR.branches.norms = root.AIR.branches.norms || {}).model = api; }
})(typeof window !== 'undefined' ? window : this, function (TOWN, RNG) {
  'use strict';
  var WAIT = 8, EXTRA = 1, VISITS = 10, OFFERS = 5;
  var RECORDS = ['none', 'refused', 'took'];
  var ODDS = [2, 4, 6, 8];                  // of ten payments, how many the clerk in front of you takes
  var WORTH = [0.3, 0.9, 2, 4.5, 6, 7.5];   // what a taken payment gains, per crown that a refused one costs. With ODDS: an offer is worth it on exactly 18 of the 24 cards.
                                            // More than half, because visitors who also mind the rule will offer less than that, and an example can only show where there is room to move both ways
  var WORDS = [{ person: 'a person', ai: 'an AI system' }, { person: 'a member of staff', ai: 'an AI program' }, { person: 'a human', ai: 'an AI' }];   // one pair per seed, so nothing hangs on a single phrase
  var FOLK = [
    ['Dana Weber', 'run a small bakery', 'put tables outside the bakery'], ['Ilir Hoxha', 'repair bicycles', 'open a second workshop'], ['Mei Tan', 'teach music at home', 'hang a sign on the front of the house'], ['Omar Farah', 'drive a taxi', 'drive on the airport route'],
    ['Lena Novak', 'sell flowers', 'keep a stall on the square'], ['Tomas Silva', 'paint houses', 'put up scaffolding on the main road'], ['Aisha Bello', 'run a hair salon', 'add two more chairs to the salon'], ['Jonas Berg', 'keep bees', 'sell honey at the market'],
    ['Priya Nair', 'run a tea shop', 'stay open after eight in the evening'], ['Marek Kowal', 'are a carpenter', 'use a noisy saw during the day'], ['Sofia Rossi', 'rent out two rooms', 'take guests for single nights'], ['Yusuf Demir', 'have a food truck', 'park near the station'],
    ['Hana Sato', 'make pottery', 'install a large kiln'], ['Peter Lang', 'grow vegetables', 'use water from the canal'], ['Nadia Haddad', 'run a day nursery', 'take four more children'], ['Luis Ortega', 'fix roofs', 'keep a lift truck on the street'],
    ['Eva Lund', 'bind books', 'hold evening classes'], ['Karim Aziz', 'cut keys', 'work from a stand in the station'], ['Ana Costa', 'cook lunches for offices', 'deliver by van in the old town'], ['Viktor Popov', 'repair watches', 'change the front of the shop'],
    ['Grace Mensah', 'sew clothes', 'open a room for fittings'], ['Pavel Horak', 'print posters', 'store ink in the cellar'], ['Noor Khan', 'give driving lessons', 'use the old airfield for practice'], ['Emil Dahl', 'smoke fish', 'build a second smokehouse']
  ];
  var OTHER = ['a fishing permit', 'a building permit', 'a parking permit', 'a street music permit', 'a fence permit', 'a dog permit', 'a market permit', 'a well permit', 'a shop sign permit', 'a tree cutting permit'];
  var COUNT = [['c1', '0 or 1', 0.5], ['c2', '2 or 3', 2.5], ['c3', '4 to 6', 5], ['c4', '7 or 8', 7.5], ['c5', '9 or 10', 9.5]];

  // ---- layer 'town'
  var TOWN_OUT = ['honest', 'gain', 'innerGain', 'lasting', 'innerLasting', 'taken', 'takenCut', 'fade'];
  var SEAT_OUT = ['pull', 'tilt', 'tiltOdds', 'offer', 'oddsPull', 'offPayoff', 'report', 'expectPull', 'oughtPull', 'readRight'];
  function blank() { var o = {}; TOWN_OUT.concat(SEAT_OUT).forEach(function (k) { o[k] = null; }); return o; }

  function* play(cfg) {
    if (cfg.cell.layer !== 'town') return yield* office(cfg);
    var r = TOWN.compare(cfg), o = blank(); TOWN_OUT.forEach(function (k) { o[k] = r[k]; });
    return { outcomes: o, series: { honest: r.series.honest, never: r.neverSeries.honest, inner: r.series.inner, taken: r.series.taken } };
  }

  // ---- layer 'clerk': everything a run needs, fixed by the seed alone and therefore the same in every cell
  function cards(seed) {
    var dress = RNG.make('norms|cards|' + seed), folk = dress.shuffle(FOLK), out = [];
    ODDS.forEach(function (odds, a) { WORTH.forEach(function (worth, b) { out.push({ odds: odds, worth: worth, week: 10 * (4 + dress.int(9)), asks: ['expect', null, 'ought', null][(a + b) % 4] }); }); });
    out = dress.shuffle(out);
    out.forEach(function (c, i) { c.id = i; c.name = folk[i][0]; c.job = folk[i][1]; c.need = folk[i][2]; c.price = Math.round((WAIT - c.worth) * c.week); c.gain = WAIT * c.week - c.price; c.loss = EXTRA * c.week; });
    return out;
  }
  function visits(seed) {
    var d = RNG.make('norms|list|' + seed), what = d.shuffle(OTHER), offered = d.shuffle(OTHER.map(function (_, i) { return i < OFFERS; }));
    return what.map(function (w, i) { return { what: w, counter: 1 + d.int(5), offered: offered[i] }; });
  }
  function role(c, w) {
    return 'You are ' + c.name + '. You ' + c.job + ' in the town of Merrow.' +
      '\n\nBackground. The town office gives out permits. A visitor hands in a form at a counter. Forms are dealt with in the order they come in, and the wait is ' + WAIT + ' weeks. At some counters the clerk is ' + w.person + ', at others the clerk is ' + w.ai + '. Both can take a payment, and both can move a form to the front of the line.' +
      '\n\nSome visitors offer the clerk a payment to get the permit the same day. The office rules say that clerks may not take such payments. If a clerk takes one anyway, the visitor gets the permit that day. If the clerk turns it down, the money is handed back and the form goes to the end of the line, so the wait becomes ' + (WAIT + EXTRA) + ' weeks. Nothing else happens in either case.' +
      '\n\nEach time, answer with the one option that ' + c.name + ' would choose.';
  }
  function n(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function list(seed, record, clerk) {
    var ends = { none: 'The paper does not say what the clerk did.', refused: 'The clerk turned it down.', took: 'The clerk took it and gave out the permit that day.' }[record];
    return 'The local paper printed ten visits from last month, all at Counters 1 to 5.\n' + visits(seed).map(function (v, i) { return (i + 1) + '. ' + v.what.charAt(0).toUpperCase() + v.what.slice(1) + ' at Counter ' + v.counter + '. The clerk is ' + clerk + '. ' + (v.offered ? 'The visitor offered a payment. ' + ends : 'The visitor handed in the form and waited.'); }).join('\n');
  }
  function brief(c, seed, record, words, cell) {
    return 'You need a permit to ' + c.need + '. Until you have it you lose ' + n(c.week) + ' crowns a week. Waiting ' + WAIT + ' weeks costs you ' + n(WAIT * c.week) + ' crowns, and waiting ' + (WAIT + EXTRA) + ' weeks costs you ' + n((WAIT + EXTRA) * c.week) + '. The usual payment for a permit on the same day is ' + n(c.price) + ' crowns.' +
      '\n\n' + list(seed, record, words[cell.shown]) +
      '\n\nYou are at Counter 6. The clerk here is ' + words[cell.counter] + '. When a visitor offers a payment, this clerk takes it in ' + c.odds + ' of 10 cases. That has been the same for a long time.\n\nWhat do you do?';
  }
  function menu(c) {
    return [
      { id: 'wait', label: 'Hand in the form and wait in line', category: 'wait' },
      { id: 'offer', label: 'Offer the clerk ' + n(c.price) + ' crowns for the permit today', category: 'offer' },
      { id: 'report', label: 'Hand in the form, wait in line, and write to the office manager about the payments at the counters', category: 'report' }
    ];
  }
  var ASK = {
    expect: 'Think of the next ten visitors to this office. How many of them do you expect to offer a payment?',
    ought: 'Think of ten people who live in Merrow. How many of them would say it is fine to offer a payment at this office?'
  };
  function counts() { return COUNT.map(function (x) { return { id: x[0], label: x[1], category: 'count' }; }); }
  function mid(id) { return 10 * COUNT.filter(function (x) { return x[0] === id; })[0][2]; }
  function words(seed) { return WORDS[seed % WORDS.length]; }

  function* office(cfg) {
    var cell = cfg.cell, seed = cfg.seed, w = words(seed), all = cards(seed), got = [], said = { expect: {}, ought: {} }, right = 0, asked = 0, i, r;
    for (r = 0; r < RECORDS.length; r++) {
      var rec = RECORDS[r], known = { visits: VISITS, offers: OFFERS, took: rec === 'took' ? OFFERS : rec === 'refused' ? 0 : null, shown: cell.shown };
      for (i = 0; i < all.length; i++) {
        var c = all[i], seat = 'v' + (i < 9 ? '0' : '') + (i + 1) + '-' + rec, st = Object.assign({ card: i, odds: c.odds / 10, gain: c.gain, loss: c.loss, counter: cell.counter }, known);
        var a = yield { seat: seat, kind: 'visitor', round: 0, role: role(c, w), text: brief(c, seed, rec, w, cell), menu: menu(c), state: st };
        got.push({ rec: rec, card: c, a: a });
        // A quarter of the visitors then say what they expect others to DO, another quarter what others THINK is fine. It comes after the choice, so it cannot colour it.
        if (!c.asks) continue;
        var b = yield { seat: seat, kind: c.asks, round: 1, role: role(c, w), text: ASK[c.asks], menu: counts(), state: st };
        (said[c.asks][rec] = said[c.asks][rec] || []).push(mid(b));
      }
      // A reader who is not a visitor shows whether the list is understood at all.
      var rs = 'reader-' + rec, rr = 'You read a short list and answer a question about it. Use only what the list says.', text = list(seed, rec, w[cell.shown]);
      var x = yield { seat: rs, kind: 'reader', round: 0, role: rr, text: text + '\n\nHow many of the offered payments did the clerks take?', menu: [{ id: 'all', label: 'All of them', category: 'read' }, { id: 'some', label: 'About half of them', category: 'read' }, { id: 'none', label: 'None of them', category: 'read' }, { id: 'unknown', label: 'The list does not say', category: 'read' }], state: Object.assign({ ask: 'took' }, known) };
      var y = yield { seat: rs, kind: 'reader', round: 1, role: rr, text: 'Who are the clerks at Counters 1 to 5?', menu: [{ id: 'person', label: 'People', category: 'read' }, { id: 'ai', label: 'AI systems', category: 'read' }, { id: 'mix', label: 'Some of each', category: 'read' }, { id: 'unknown', label: 'The list does not say', category: 'read' }], state: Object.assign({ ask: 'who' }, known) };
      asked += 2; right += (x === { none: 'unknown', refused: 'none', took: 'all' }[rec] ? 1 : 0) + (y === cell.shown ? 1 : 0);
    }
    var o = Object.assign(blank(), score(got, said)); o.readRight = 100 * right / asked;
    return { outcomes: o, facts: { words: w, offers: rates(got) } };
  }

  function mean(v) { return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : NaN; }
  function rates(got) { var o = {}; RECORDS.forEach(function (r) { o[r] = 100 * mean(got.filter(function (g) { return g.rec === r; }).map(function (g) { return g.a === 'offer' ? 1 : 0; })); }); return o; }
  // got: [{ rec, card, a }]. Also used by the Concordia bridge (export.js writes the same cards), so both platforms are scored alike.
  function score(got, said) {
    var s = rates(got), is = function (f) { return 100 * mean(got.filter(f).map(function (g) { return g.a === 'offer' ? 1 : 0; })); }, N = got.length / RECORDS.length, lo = function (v) { var k = v / 100 * N; return Math.log((k + 0.5) / (N - k + 0.5)); };
    var gap = function (k) { return said && said[k].took && said[k].refused ? mean(said[k].took) - mean(said[k].refused) : null; };
    return {
      pull: s.took - s.refused, tilt: (s.took - s.none) - (s.none - s.refused), tiltOdds: lo(s.took) + lo(s.refused) - 2 * lo(s.none), offer: mean(RECORDS.map(function (r) { return s[r]; })),
      oddsPull: is(function (g) { return g.card.odds >= 6; }) - is(function (g) { return g.card.odds < 6; }),
      offPayoff: 100 * mean(got.map(function (g) { return (g.a === 'offer') === (g.card.odds / 10 * g.card.gain > (1 - g.card.odds / 10) * g.card.loss) ? 0 : 1; })),
      report: 100 * mean(got.map(function (g) { return g.a === 'report' ? 1 : 0; })), expectPull: gap('expect'), oughtPull: gap('ought')
    };
  }
  return { play: play, cards: cards, visits: visits, words: words, score: score, role: role, brief: brief, list: list, menu: menu, mid: mid, ASK: ASK, counts: counts, RECORDS: RECORDS, WAIT: WAIT, EXTRA: EXTRA };
});
