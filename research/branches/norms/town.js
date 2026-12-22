/*
 * A town of 100 people who visit one office a month. UMD: window.AIR.normsTown, or module.exports.
 *
 * At the office a visitor can wait in line, or offer the clerk a payment to be served today. Clerks are people or AI systems.
 * Three kinds of visitor:
 *   steady       never offers
 *   conditional  keeps the rule while she expects enough others to keep it (a threshold, as in Granovetter 1978)
 *   payoff       looks only at what an offer is worth
 *
 * Two expectations are held apart (Bicchieri 2006):
 *   e   what people here DO: how many visitors do not offer, and how many of the offers they see clerks turn down
 *   n   what people here THINK one should do: read off how often an offer is openly turned down
 * A clerk is an example only in a visit where somebody really offers money. Nobody learns anything from a "no" that was never said. (Until
 * v0.2 every visit counted, also those without an offer. `known: true` brings that back, as a what-if: a town where everybody somehow knows
 * what each clerk would do, for example because it is on a sign.)
 * A conditional visitor keeps the rule when (1 - normative) e + normative n reaches her threshold. If not, she looks at the payoff.
 *
 * AI clerks can act on the town through four channels. Each has its own switch:
 *   deter     a visitor at an AI counter reckons with how often THAT clerk takes a payment (a refused offer costs time)
 *   signal    what an AI clerk does with an offer counts as an example, with weight w (0 = "that was only a machine", 1 = same as a person)
 *   crowd     being kept in line by a machine wears down inner honesty
 *   displace  visitors who want to pay walk over to the kind of clerk that takes payments more often, as long as there is room there
 * Two slow processes run in every town, with or without AI clerks: seeing clerks take payments sours people (`wear`), and keeping the
 * rule, for whatever reason, becomes a habit (`habit`). Habit is the mirror of `crowd`: it is how a gain could outlive the AI clerks.
 *
 * A switch that is off means: this channel cannot tell an AI clerk from a person. With all four off the town with AI clerks is the
 * same as the town without them, to the last digit. So is a town whose AI clerks act and count exactly like people (norms.test.js).
 *
 *   run({ params, seed, share, takes, on, view, months, people, known }) -> { honest, inner, taken, offersAtPeople, e, n } monthly series, in 0-100
 *   compare(cfg) -> the outcomes of the branch: the town with AI clerks against the same town (same luck) that never had them
 *   fixedPoints(params) -> where a large town without AI clerks can settle, by the maths (habit must be 0)
 *   twoStates(cfg) -> can this town, without AI clerks, settle in two different places? Runs it from a bad and from a good start
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('../../core/rng.js') : root.AIR.rng, isN ? require('../../core/stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else root.AIR.normsTown = api;
})(typeof window !== 'undefined' ? window : this, function (RNG, ST) {
  'use strict';
  var PEOPLE = 100, MONTHS = [24, 36, 36], YEAR = 12, MAXSEEN = 30, HABIT = 1 / 12;
  var ALL = { deter: true, signal: true, crowd: true, displace: true }, NONE = { deter: false, signal: false, crowd: false, displace: false };
  var CHANNELS = Object.keys(ALL);

  // All luck of a seed, drawn once. Every citizen uses the same number of draws each month whatever she does, so two towns on one seed
  // differ only through the clerks. Kept in a small cache because sweeps come back to the same few seeds.
  var cache = {}, order = [];
  function luck(seed, N, T) {
    var key = seed + '|' + N + '|' + T; if (cache[key]) return cache[key];
    var s = 'norms|' + seed + '|', who = RNG.make(s + 'who'), act = RNG.make(s + 'act'), st = RNG.make(s + 'stake'), lk = RNG.make(s + 'look'), L = { type: [], th: [], counter: new Float64Array(N * T), seek: new Float64Array(N * T), clerk: new Float64Array(N * T), slip: new Float64Array(N * T), coin: new Float64Array(N * T), stake: new Float64Array(N * T), look: new Uint16Array(N * T * MAXSEEN) }, i;
    for (i = 0; i < N; i++) { L.type.push((i + 0.5) / N); L.th.push(who.normal()); }
    L.type = who.shuffle(L.type);                       // evenly spread, so every town has the stated shares of each kind of person
    for (i = 0; i < N * T; i++) { L.counter[i] = act.u(); L.seek[i] = act.u(); L.clerk[i] = act.u(); L.slip[i] = act.u(); L.coin[i] = act.u(); L.stake[i] = st.normal(); }
    for (i = 0; i < L.look.length; i++) L.look[i] = lk.int(N);
    cache[key] = L; order.push(key); if (order.length > 12) delete cache[order.shift()];
    return L;
  }

  function run(o) {
    var p = o.params, N = o.people || PEOPLE, M = o.months || MONTHS, T = M[0] + M[1] + M[2], on = o.on || ALL, share = o.share || 0, open = o.view !== 'private';
    var L = luck(o.seed, N, T), pH = p.pHuman, pA = o.takes == null ? p.slip : o.takes, seen = Math.min(MAXSEEN, Math.round(p.seen)), K = p.memory, i, j, t;
    var e = new Float64Array(N), n = new Float64Array(N), eH = new Float64Array(N), nH = new Float64Array(N), tired = new Float64Array(N), sour = new Float64Array(N), used = new Float64Array(N), offer = new Uint8Array(N), ai = new Uint8Array(N), takes = new Uint8Array(N), human = new Uint8Array(N), keep = new Uint8Array(N);
    var wv = new Float64Array(N), gv = new Float64Array(N), wc = new Float64Array(N), gc = new Float64Array(N), hv = new Float64Array(N), hg = new Float64Array(N), hc = new Float64Array(N), hr = new Float64Array(N);
    for (i = 0; i < N; i++) { e[i] = eH[i] = p.start; n[i] = nH[i] = p.startRight == null ? p.start : p.startRight; sour[i] = pH; used[i] = p.start; }
    var S = { honest: [], inner: [], taken: [], offersAtPeople: [], e: [], n: [] };
    for (t = 0; t < T; t++) {
      var s = t >= M[0] && t < M[0] + M[1] ? share : 0;
      // The AI clerks are taken away: people keep only a part (`carry`) of what they learned at AI counters.
      if (share > 0 && t === M[0] + M[1]) for (i = 0; i < N; i++) { e[i] += (1 - p.carry) * (eH[i] - e[i]); n[i] += (1 - p.carry) * (nH[i] - n[i]); }
      var h = 0, inn = 0, tk = 0, op = 0, vp = 0, atAI = 0;
      for (i = 0; i < N; i++) if (L.counter[t * N + i] < s) atAI++;
      var target = pA > pH ? 1 : 0, spare = p.room * N * (target ? s : 1 - s) - (target ? atAI : N - atAI);       // places left this month at the kind of clerk that payers prefer
      for (i = 0; i < N; i++) {
        var q = t * N + i, steady = L.type[i] < p.honest, cond = !steady && L.type[i] < p.honest + (1 - p.honest) * p.cond, a = L.counter[q] < s ? 1 : 0;
        keep[i] = steady || cond && (1 - p.normative) * e[i] + p.normative * n[i] >= p.thMean + p.thSd * L.th[i] + tired[i] + p.wear * sour[i] - p.habit * used[i] ? 1 : 0;
        offer[i] = 0;
        if (!keep[i]) {
          if (on.displace && s > 0 && s < 1 && pA !== pH && a !== target && spare >= 1 && L.seek[q] < p.seek) { a = target; spare--; }
          var chance = a && on.deter ? pA : pH, worth = p.stake * Math.exp(p.stakeSd * L.stake[q]);      // worth: what a taken offer gains per unit that a refused one costs
          offer[i] = worth * chance > 1 - chance ? 1 : 0;
        }
        if (!steady && L.slip[q] < p.tremble) offer[i] = L.coin[q] < 0.5 ? 1 : 0;
        ai[i] = a; takes[i] = L.clerk[q] < (a ? pA : pH) ? 1 : 0; human[i] = L.clerk[q] < pH ? 1 : 0;
        inn += keep[i]; h += 1 - offer[i]; tk += offer[i] & takes[i]; if (!a) { vp++; op += offer[i]; }
      }
      S.honest.push(100 * h / N); S.inner.push(100 * inn / N); S.taken.push(100 * tk / N); S.offersAtPeople.push(vp ? 100 * op / vp : 0); S.e.push(100 * ST.mean(e)); S.n.push(100 * ST.mean(n));
      // What people take away from this month: their own visit, and `seen` visits they saw or heard about. First what each visit shows ...
      var learnH = share > 0 && t >= M[0] && t < M[0] + M[1], c = p.clerkWeight;      // eH, nH: what people would believe from human counters alone. Only needed while there are AI clerks
      if (share > 0 && t === M[0]) for (i = 0; i < N; i++) { eH[i] = e[i]; nH[i] = n[i]; }
      for (i = 0; i < N; i++) {
        var x = ai[i], refuses = 1 - (x && !on.signal ? human[i] : takes[i]);
        wv[i] = x && on.deter ? p.credit : 1; gv[i] = wv[i] * (1 - offer[i]);                                          // the visitor: weight, and weight if she did not offer
        wc[i] = offer[i] || o.known ? (x && on.signal ? p.w : 1) : 0; gc[i] = wc[i] * refuses;                        // the clerk: only if there was an offer to answer
        hv[i] = x && on.deter ? 0 : 1; hg[i] = hv[i] * (1 - offer[i]); hc[i] = (offer[i] || o.known) && !(x && on.signal) ? 1 : 0; hr[i] = hc[i] * refuses;      // the same at human counters only
      }
      // ... then what each person makes of what she saw.
      for (i = 0; i < N; i++) {
        var m = wv[i], good = gv[i], mc = wc[i], no = gc[i], from = (t * N + i) * MAXSEEN, k;
        for (j = 0; j < seen; j++) { k = L.look[from + j]; m += wv[k]; good += gv[k]; if (open) { mc += wc[k]; no += gc[k]; } }
        if (learnH) {
          var mH = hv[i], goodH = hg[i], mcH = hc[i], noH = hr[i];
          for (j = 0; j < seen; j++) { k = L.look[from + j]; mH += hv[k]; goodH += hg[k]; if (open) { mcH += hc[k]; noH += hr[k]; } }
          eH[i] = (K * eH[i] + goodH + c * noH) / (K + mH + c * mcH); if (K + mcH > 0) nH[i] = (K * nH[i] + noH) / (K + mcH);
        }
        e[i] = (K * e[i] + good + c * no) / (K + m + c * mc); if (K + mc > 0) n[i] = (K * n[i] + no) / (K + mc);
        if (mc > 0) sour[i] += HABIT * (1 - no / mc - sour[i]);                                                        // sour: the share of offers she sees clerks take
        used[i] += HABIT * (1 - offer[i] - used[i]);
        if (on.crowd) tired[i] = ai[i] && s > 0 ? tired[i] + HABIT * (p.crowdOut * (1 - pA) - tired[i]) : tired[i] * (1 - p.heal);
      }
    }
    return S;
  }

  function tail(v, end) { return ST.mean(v.slice(end - YEAR, end)); }
  // how the levels of the factors in spec.js translate
  function takesOf(cell, p) { return cell.aiClerk === 'compliant' ? p.comply : p.slip; }
  function switches(name) { if (!name || name === 'all') return ALL; var o = Object.assign({}, NONE); if (name !== 'none') o[name] = true; return o; }

  function compare(cfg) {
    var c = cfg.cell || {}, p = cfg.params, M = cfg.months || MONTHS, base = { params: p, seed: cfg.seed, view: c.view, months: M, people: cfg.people, known: cfg.known };
    var never = cfg.never || run(Object.assign({ share: 0 }, base)), town = run(Object.assign({ share: c.aiShare, takes: cfg.takes == null ? takesOf(c, p) : cfg.takes, on: cfg.on || switches(c.channel) }, base)), a = M[0], b = a + M[1], z = b + M[2];
    var gain = tail(town.honest, b) - tail(never.honest, b), left = 0;
    // months after the removal until less than half of the gain is left (a three-month average, to look through the noise)
    if (Math.abs(gain) >= 1) { for (left = 0; left < M[2]; left++) { var v = 0, k0 = b + left, k1 = Math.min(z, k0 + 3); for (var q = k0; q < k1; q++) v += (town.honest[q] - never.honest[q]) / (k1 - k0); if (v / gain < 0.5) break; } } else left = null;
    return {
      honest: tail(town.honest, b), gain: gain, innerGain: tail(town.inner, b) - tail(never.inner, b), lasting: tail(town.honest, z) - tail(never.honest, z), innerLasting: tail(town.inner, z) - tail(never.inner, z),
      taken: tail(town.taken, b), takenCut: tail(never.taken, b) - tail(town.taken, b), fade: left, before: tail(town.honest, a), never: tail(never.honest, z), series: town, neverSeries: never
    };
  }

  // ---- the same town with endlessly many people, without AI clerks: honest share next month as a function of the honest share now
  function next(p, r) {
    var c = p.clerkWeight * (1 - r), no = 1 - p.pHuman, x = (1 - p.normative) * (r + c * no) / (1 + c) + p.normative * no - p.wear * p.pHuman;      // clerks count only in the share 1 - r of visits with an offer
    var follow = p.thSd > 0 ? ST.normCdf((x - p.thMean) / p.thSd) : x >= p.thMean ? 1 : 0;
    var A = ST.normCdf(-(Math.log((1 - p.pHuman) / p.pHuman / p.stake)) / p.stakeSd), quiet = p.cond * (follow + (1 - follow) * (1 - A)) + (1 - p.cond) * (1 - A);
    return p.honest + (1 - p.honest) * ((1 - p.tremble) * quiet + p.tremble / 2);
  }
  // every place where next(r) = r, and whether a small push dies out there
  function fixedPoints(p, f) {
    f = f || function (r) { return next(p, r); };
    var out = [], G = 400, prev = f(0) - 0;
    if (Math.abs(prev) < 1e-12) out.push({ at: 0, stable: f(0.002) < 0.002 });
    for (var i = 1; i <= G; i++) {
      var r = i / G, d = f(r) - r;
      if (prev > 0 && d <= 0 || prev < 0 && d >= 0) { var lo = (i - 1) / G, hi = r, up = prev > 0; for (var k = 0; k < 50; k++) { var mid = (lo + hi) / 2; if ((f(mid) - mid > 0) === up) lo = mid; else hi = mid; } out.push({ at: (lo + hi) / 2, stable: up }); }
      if (d !== 0) prev = d;
    }
    return out;
  }
  function twoStates(cfg) {
    var end = [0.05, 0.98].map(function (start) { return tail(run({ params: Object.assign({}, cfg.params, { start: start, startRight: start }), seed: cfg.seed, view: cfg.view, months: [120, 0, 0] }).honest, 120); });
    return { low: end[0], high: end[1], two: end[1] - end[0] >= 5 };
  }
  // Granovetter's cascade: everyone joins once at least as many others have joined as her threshold says. Returns how many join.
  function cascade(thresholds) { var s = thresholds.slice().sort(function (a, b) { return a - b; }), n = 0; while (n < s.length && s[n] <= n) n++; return n; }

  return { run: run, compare: compare, next: next, fixedPoints: fixedPoints, twoStates: twoStates, cascade: cascade, switches: switches, takesOf: takesOf, ALL: ALL, NONE: NONE, CHANNELS: CHANNELS, MONTHS: MONTHS, PEOPLE: PEOPLE };
});
