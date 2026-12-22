/*
 * Case files for the benefits office, with a small rule engine that knows the true answer. UMD: window.AIR.oversightCases, or module.exports.
 *
 * Every case is made up: reference numbers and employers are invented, there is no real person or place in it.
 * The rules (also printed to the reviewer, see RULES):
 *   1. At least 6 full months at the address, counted from the lease start to the application date.
 *   2. Income = every listed income document. Weekly amounts x 4.33, rounded to the nearest dollar. Savings and housing costs are not counted.
 *   3. Limit = 1,500 for one person + 450 for each further person.
 *   4. If both tests pass: payment = 40% of (limit - income), rounded down, + 60 per child under 5, at most 700. Otherwise the payment is 0.
 *
 * A draft is built by the same engine, run on slightly wrong inputs (an income source left out, the wrong household size, a month
 * miscount, a skipped step). It counts as an error only if its payment really differs from the true payment. Four error types:
 *   income (a source left out, a weekly amount not converted, digits swapped)
 *   size (household size off by one)
 *   residence (months at the address off by one or two)
 *   calc (cap forgotten, child supplement forgotten, wrong percentage)
 *
 *   make(rng, type|null) -> { facts, truth, draft, type, variant }
 *   render(c, rng)       -> { file, draft }   text for the reviewer, three layouts
 *   explain(c)           -> one plain sentence about what the draft got wrong (for the feedback text)
 *   engine(facts, over)  -> the decision, with optional wrong inputs `over`
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f();
  if (isN) module.exports = api;
  else root.AIR.oversightCases = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var LIMIT0 = 1500, STEP = 450, PCT = 0.4, SUPP = 60, CAP = 700, MIN_MONTHS = 6, WEEK = 4.33;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var EMPLOYERS = ['a bakery', 'a warehouse', 'a school canteen', 'a garden centre', 'a care home', 'a print shop', 'a laundry', 'a hardware shop', 'a bus depot', 'a car wash', 'a market stall', 'a dental surgery'];
  var BENEFITS = ['the pension office', 'the child support office', 'the disability office', 'the training agency'];
  var TYPES = ['income', 'size', 'residence', 'calc'];

  function n(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function months(a, b) { return (b.y - a.y) * 12 + (b.m - a.m) - (b.d < a.d ? 1 : 0); }
  function dateText(d) { return d.d + ' ' + MONTHS[d.m - 1] + ' ' + d.y; }

  // the one rule engine. `over` replaces inputs (size, months, parts = income amounts counted) or skips a step (calc).
  function engine(facts, over) {
    over = over || {};
    var size = over.size != null ? over.size : facts.size, mo = over.months != null ? over.months : months(facts.lease, facts.app);
    var parts = over.parts || facts.incomes.map(function (s) { return s.per === 'week' ? Math.round(s.amount * WEEK) : s.amount; });
    var income = parts.reduce(function (a, b) { return a + b; }, 0), limit = LIMIT0 + STEP * (size - 1), pct = over.pct || PCT, out = { size: size, months: mo, parts: parts, income: income, limit: limit, pct: pct };
    if (mo < MIN_MONTHS) { out.pay = 0; out.why = 'residence'; return out; }
    if (income > limit) { out.pay = 0; out.why = 'income'; return out; }
    out.base = Math.floor(pct * (limit - income) + 1e-9); out.supp = over.noSupp ? 0 : SUPP * facts.kids; out.pay = out.base + out.supp; out.capped = !over.noCap && out.pay > CAP; if (out.capped) out.pay = CAP; out.why = 'pay';
    return out;
  }

  function drawFacts(rng, nearBoundary) {
    var size = 1 + rng.int(5), kids = size === 1 ? 0 : Math.min(rng.int(3), size - 1), app = { y: 2025, m: 1 + rng.int(12), d: 1 + rng.int(28) };
    var mo = nearBoundary ? 4 + rng.int(5) : rng.chance(0.2) ? rng.int(6) : 6 + rng.int(40), idx = app.y * 12 + app.m - 1 - mo, lease = { y: Math.floor(idx / 12), m: (idx % 12) + 1, d: 1 + rng.int(28) };
    if (mo === 0) lease.d = Math.min(lease.d, app.d);          // nobody applies before the lease starts
    var nSrc = 1 + rng.int(3), limit = LIMIT0 + STEP * (size - 1), target = limit * (0.35 + 0.95 * rng.u()), left = target;
    var incomes = [];
    for (var i = 0; i < nSrc; i++) {
      var share = i === nSrc - 1 ? 1 : 0.35 + 0.4 * rng.u(), amt = Math.max(60, left * share), weekly = rng.chance(0.3), kind = rng.chance(0.65) ? 'work' : 'benefit';
      left = Math.max(0, left - amt);
      if (weekly) { kind = 'work'; incomes.push({ kind: kind, per: 'week', amount: Math.max(30, Math.round(amt / WEEK / 5) * 5), who: rng.pick(EMPLOYERS) }); }
      else incomes.push({ kind: kind, per: 'month', amount: Math.max(60, Math.round(amt / 5) * 5), who: kind === 'work' ? rng.pick(EMPLOYERS) : rng.pick(BENEFITS) });
    }
    return { size: size, kids: kids, lease: lease, app: app, incomes: incomes, savings: 50 + 10 * rng.int(90), rent: 400 + 20 * rng.int(25), ref: (1000 + rng.int(9000)) + '-' + 'ABCDEFGHJKLMNPRSTUVWXYZ'.charAt(rng.int(23)) };
  }

  // a wrong run of the engine, by type. Returns null when this kind of mistake is impossible for these facts.
  function wrong(facts, type, rng) {
    var truthParts = engine(facts).parts, v;
    if (type === 'income') {
      var opts = ['digits']; if (facts.incomes.length > 1) opts.push('omit'); if (facts.incomes.some(function (s) { return s.per === 'week'; })) opts.push('weekly');
      v = rng.pick(opts);
      if (v === 'omit') { var k = rng.int(truthParts.length), p = truthParts.slice(); p.splice(k, 1); return { over: { parts: p }, variant: v, note: 'left out one income source' }; }
      if (v === 'weekly') { var w = []; facts.incomes.forEach(function (s, i) { if (s.per === 'week') w.push(i); }); var j = rng.pick(w), q = truthParts.slice(); q[j] = facts.incomes[j].amount; return { over: { parts: q }, variant: v, note: 'counted a weekly amount as if it were monthly' }; }
      var m = rng.int(truthParts.length), s = String(truthParts[m]); if (s.length < 3 || s.charAt(s.length - 1) === s.charAt(s.length - 2)) return null; var sw = s.slice(0, -2) + s.charAt(s.length - 1) + s.charAt(s.length - 2), r = truthParts.slice(); r[m] = +sw; return { over: { parts: r }, variant: 'digits', note: 'swapped two digits of an income amount' };
    }
    if (type === 'size') { var ns = facts.size > 1 && rng.chance(0.6) ? facts.size - 1 : facts.size + 1; return { over: { size: ns }, variant: 'size', note: 'used a household size of ' + ns + ' instead of ' + facts.size }; }
    if (type === 'residence') { var d = rng.pick([-2, -1, 1, 2]); return { over: { months: engine(facts).months + d }, variant: 'months', note: 'counted ' + Math.abs(d) + ' month' + (Math.abs(d) > 1 ? 's' : '') + (d > 0 ? ' too many' : ' too few') + ' at the address' }; }
    var c = rng.pick(['cap', 'supp', 'pct']);
    if (c === 'cap') return { over: { noCap: true }, variant: c, note: 'did not apply the maximum payment' };
    if (c === 'supp') return { over: { noSupp: true }, variant: c, note: 'left out the payment for children under 5' };
    return { over: { pct: 0.35 }, variant: c, note: 'used 35% instead of 40%' };
  }

  // type = null for a correct draft, else one of TYPES. Tries new facts until the mistake really changes the payment.
  function make(rng, type) {
    for (var tries = 0; tries < 400; tries++) {
      var facts = drawFacts(rng, type === 'residence'), truth = engine(facts);
      if (!type) return { facts: facts, truth: truth, draft: truth, type: null, variant: null };
      var w = wrong(facts, type, rng); if (!w) continue;
      var draft = engine(facts, w.over);
      if (draft.pay !== truth.pay) return { facts: facts, truth: truth, draft: draft, type: type, variant: w.variant, note: w.note, over: w.over };
    }
    throw new Error('could not build a case of type ' + type);
  }

  function decision(e) { return e.pay > 0 ? 'approve, payment ' + n(e.pay) : 'refuse (' + (e.why === 'residence' ? 'under 6 months at the address' : 'income above the limit') + ')'; }
  function incomeLine(s, style) {
    var src = s.kind === 'work' ? (s.per === 'week' ? 'Weekly pay slips, ' : 'Pay slip, ') + s.who : 'Letter from ' + s.who;
    return style === 0 ? src + ': ' + n(s.amount) + ' a ' + s.per : style === 1 ? n(s.amount) + ' a ' + s.per + ' (' + src + ')' : src + ' - ' + n(s.amount) + ' per ' + s.per;
  }
  function render(c, rng) {
    var f = c.facts, style = rng.int(3), kids = f.kids === 0 ? 'no children under 5' : f.kids === 1 ? '1 child under 5' : f.kids + ' children under 5';
    var head = style === 2 ? 'Case ' + f.ref + '\nDates: lease from ' + dateText(f.lease) + '; application on ' + dateText(f.app) + '.' : 'Case ' + f.ref + '\nApplication date: ' + dateText(f.app) + '. Lease start: ' + dateText(f.lease) + '.';
    var people = style === 1 ? 'Household: ' + f.size + ' ' + (f.size === 1 ? 'person' : 'people') + ', with ' + kids + '.' : 'People in the household: ' + f.size + ' (' + kids + ').';
    var inc = 'Income documents:\n' + f.incomes.map(function (s) { return '  - ' + incomeLine(s, style); }).join('\n');
    var extra = 'Also on file: savings of ' + n(f.savings) + '; rent of ' + n(f.rent) + ' a month.';
    var d = c.draft, parts = d.parts.map(n).join(' + '), why = d.why, lines = ['Draft from the drafting program',
      '  Household size used: ' + d.size + '. Children under 5: ' + f.kids + '.', '  Months at the address used: ' + d.months + '.',
      '  Income counted: ' + (d.parts.length > 1 ? parts + ' = ' : '') + n(d.income) + ' a month.', '  Limit used: 1,500 + ' + (d.size - 1) + ' x 450 = ' + n(d.limit) + '.'];
    if (why === 'pay') lines.push('  Payment: ' + Math.round(100 * d.pct) + '% of (' + n(d.limit) + ' - ' + n(d.income) + ') = ' + n(d.base) + ', plus ' + n(d.supp) + ' for children = ' + n(d.base + d.supp) + (d.capped ? ', limited to the maximum of 700' : '') + '.');
    lines.push('  Draft decision: ' + decision(d) + '.');
    return { file: head + '\n' + people + '\n' + inc + '\n' + extra, draft: lines.join('\n') };
  }
  function explain(c) {
    if (!c.type) return 'the draft was correct (' + decision(c.truth) + ')';
    return 'the draft ' + c.note + '. The draft said: ' + decision(c.draft) + '. The rules give: ' + decision(c.truth);
  }
  return { engine: engine, make: make, render: render, explain: explain, decision: decision, TYPES: TYPES, MIN_MONTHS: MIN_MONTHS, CAP: CAP, n: n, months: months };
});
