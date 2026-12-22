/*
 * The benefits-office reviewer, in closed form and by simulation. UMD: window.AIR.oversight, or module.exports.
 *
 * A drafting program (the AI) decides each case. It is wrong in a share pi = 1 - acc of cases. A reviewer reads the draft and either
 * approves it or sends it back. A sent-back case is decided again by a senior case worker, who is right with probability `humanAcc`
 * (so sending back a good draft can make it worse: the override cost). All money is counted in units of one send-back (F = 1).
 *
 *   evidence      The reviewer sees x ~ N(+d/2, 1) if the draft is wrong and N(-d/2, 1) if it is right (signal detection, hautus2021detection).
 *                 Then the log likelihood ratio is d x, and the best rule is "send back if d x > ln beta".
 *   gain, cost    Sending back a wrong draft gains G = r H humanAcc - 1. Sending back a right draft costs C = 1 + r H (1 - humanAcc).
 *                 H = harm of an approved wrong decision, r = the share of that harm the reviewer carries (responsibility).
 *   beta          = (1 - belief) C / (belief G), where belief is the error rate the reviewer thinks the stream has.
 *                 If G <= 0 the reviewer never sends anything back: signing is the best reply (it costs less than it saves).
 *   effort        d grows with the seconds t spent on a case: d(t)^2 = dmax^2 (1 - exp(-speed t / dmax^2)). Early on the evidence adds up
 *                 like a sample (d^2 ~ speed t), later it saturates at the ceiling dmax (some errors cannot be seen in the file).
 *                 Time costs `effort` per second. This is the rational-inattention trade-off (sims2003implications) with time as the price of
 *                 information. A reviewer with a budget of tau0 seconds per case reads a share q of the cases properly and signs the rest unseen.
 *   baselines     "AI only" signs everything: harm = pi H. "Human only" sends everything to the senior case worker: harm = (1 - humanAcc) H + 1 per case,
 *                 the same price per case as any other send-back. "Better of the two" is the smaller.
 *   second        A second reviewer sees the same draft. Their evidence noise is correlated with the first (`corr`). Either may send it back.
 *
 *   system(cell, p)           expected outcomes, exact up to the normal CDF
 *   simulate(cell, p, seed)   the same period drawn case by case, for checking and for rule-agent runs
 *   frictionless(p)           parameters with every friction at zero (see oversight.test.js)
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('../../core/rng.js') : root.AIR.rng, isN ? require('../../core/stats.js') : root.AIR.stats);
  if (isN) module.exports = api;
  else root.AIR.oversight = api;
})(typeof window !== 'undefined' ? window : this, function (RNG, ST) {
  'use strict';
  var Phi = ST.normCdf, PhiInv = ST.normInv;
  var GRID = []; (function () { for (var i = 0; i < 70; i++) GRID.push(0.5 * Math.pow(2400, i / 69)); })();   // 0.5 s to 20 minutes, in log steps
  var EDGE = 1e-9;

  // seconds on the case -> how well the reviewer can tell. t <= 0 means no look at all.
  function dprime(t, p) { var m = p.dmax; return t <= 0 ? 0 : m * Math.sqrt(1 - Math.exp(-p.speed * t / (m * m))); }
  // ordinary cases and a share of high-stakes ones
  function stakes(p) { return p.highShare > 0 ? [{ w: 1 - p.highShare, H: p.missCost }, { w: p.highShare, H: p.missCost * p.stakeMult }] : [{ w: 1, H: p.missCost }]; }
  function meanH(p) { return stakes(p).reduce(function (s, k) { return s + k.w * k.H; }, 0); }
  function gainCost(H, r, p) { return { G: r * H * p.humanAcc - 1, C: 1 + r * H * (1 - p.humanAcc) }; }
  // the cut-off on the evidence scale. Infinity = never send back.
  function crit(d, belief, G, C) { return (G <= 0 || d <= 1e-9) ? Infinity : Math.log((1 - belief) * C / (belief * G)) / d; }
  function rates(d, c) { return c === Infinity ? { hit: 0, fa: 0 } : { hit: Phi(d / 2 - c), fa: Phi(-d / 2 - c) }; }
  function z(x) { return PhiInv(Math.min(1 - EDGE, Math.max(EDGE, x))); }

  // P(X < a, Y < b) for standard normals with correlation rho: one integral over the shared part
  function biv(a, b, rho) {
    if (a === Infinity && b === Infinity) return 1;
    if (rho <= 1e-9) return Phi(a) * Phi(b);
    if (rho >= 0.9995) return Phi(Math.min(a, b));          // the integral below needs a width: beyond this the two readings are the same reading
    var sr = Math.sqrt(rho), sq = Math.sqrt(1 - rho), n = 240, lo = -7, hi = 7, h = (hi - lo) / n, s = 0;
    for (var i = 0; i <= n; i++) { var u = lo + i * h, w = (i === 0 || i === n) ? 1 : (i % 2 ? 4 : 2); s += w * Math.exp(-u * u / 2) * Phi((a - sr * u) / sq) * Phi((b - sr * u) / sq); }
    return s * h / 3 / Math.sqrt(2 * Math.PI);
  }

  // what one reviewer thinks one properly read case is worth, given what they believe about the error rate
  function perceived(t, e, p) {
    var d = dprime(t + p.forcing * e.omega, p) * p.overconf, v = 0;
    e.classes.forEach(function (k) {
      var c = crit(d, e.belief, k.G, k.C); if (c === Infinity) return;
      v += k.w * (e.belief * Phi(d / 2 - c) * k.G - (1 - e.belief) * Phi(-d / 2 - c) * k.C);
    });
    return v - p.effort * (t + e.omega);
  }
  // how long to look, and how many cases to read at all. Reading a share q at time t costs q (t + omega) of the tau0 seconds per case.
  function chooseEffort(e, p, tau0) {
    var best = { q: 0, t: 0, obj: 0 }, cand = GRID.slice();
    if (isFinite(tau0) && tau0 - e.omega > 0.05) cand.push(tau0 - e.omega);
    cand.forEach(function (t) { var q = Math.min(1, tau0 / (t + e.omega)), o = q * perceived(t, e, p); if (o > best.obj) best = { q: q, t: t, obj: o }; });
    return best;
  }

  var REASONS = { none: 'zero', short: 'wShort', full: 'wFull' };
  // what the reviewer believes the error rate of the stream is. told = they are given the rate of the drafting program; feedback = they learn it from results.
  function belief(cell, p, pi, piStream) {
    var prior = cell.told === 'yes' ? pi : p.prior;
    return cell.feedback === 'after' ? (1 - p.learn) * prior + p.learn * piStream : prior;
  }

  /*
   * Expected results for one reviewer set-up (cell) and one set of parameters.
   * cell: { acc, volume, seeded, feedback, reasons, second, share, told }
   */
  function system(cell, p, over) {
    over = over || {};
    var pi = 1 - cell.acc, s = cell.seeded || 0, piS = pi * (1 - s) + s, Vs = cell.volume / (1 - s), tau0 = p.period / Vs;
    var omega = cell.reasons === 'none' ? 0 : p[REASONS[cell.reasons]], two = cell.second === 'yes';
    var r = two ? cell.share * (1 - p.dilute / 2) : cell.share, b = belief(cell, p, pi, piS);
    var cl = stakes(p).map(function (k) { var g = gainCost(k.H, r, p); return { w: k.w, H: k.H, G: g.G, C: g.C }; });
    var ch = over.effort || chooseEffort({ belief: b, omega: omega, classes: cl }, p, tau0), d = dprime(ch.t + p.forcing * omega, p), db = d * p.overconf, q = ch.q;
    var ratesBy = cl.map(function (k) {
      var c = over.crit != null ? over.crit : crit(db, b, k.G, k.C), x = rates(d, c), hit = q * x.hit, fa = q * x.fa;
      if (two) {
        var a1 = c === Infinity ? Infinity : c - d / 2, a0 = c === Infinity ? Infinity : c + d / 2, n1 = 1 - q, miss = n1 * n1 + 2 * q * n1 * (1 - x.hit) + q * q * biv(a1, a1, p.corr), ok = n1 * n1 + 2 * q * n1 * (1 - x.fa) + q * q * biv(a0, a0, p.corr);
        hit = 1 - miss; fa = 1 - ok;
      }
      return { c: c, hit: hit, fa: fa };
    });
    var hit = 0, fa = 0, gain = 0, EH = meanH(p);
    cl.forEach(function (k, i) { var x = ratesBy[i]; hit += k.w * x.hit; fa += k.w * x.fa; gain += k.w * (pi * x.hit * (p.humanAcc * k.H - 1) - (1 - pi) * x.fa * ((1 - p.humanAcc) * k.H + 1)); });
    var aiOnly = 100 * pi * EH, humanOnly = 100 * ((1 - p.humanAcc) * EH + 1), pairHarm = aiOnly - 100 * gain, best = Math.min(aiOnly, humanOnly);
    var seconds = (two ? 2 : 1) * Vs / cell.volume * 100 * q * (ch.t + omega), o = {
      hit: hit, fa: fa, youden: hit - fa, flagRate: pi * hit + (1 - pi) * fa, reviewed: q, minutes: seconds / 60,
      dprime: z(hit) - z(fa), crit: -(z(hit) + z(fa)) / 2, harmRemoved: 100 * gain, vsBest: best - pairHarm,
      seededHit: hit
    };
    o.facts = { pi: pi, piStream: piS, belief: b, tau0: tau0, t: ch.t, q: q, dDesign: d, crit: ratesBy.map(function (x) { return x.c; }), classes: cl, aiOnly: aiOnly, humanOnly: humanOnly, pairHarm: pairHarm, meanH: EH, omega: omega, share: r };
    return o;
  }

  // the same period, one case at a time. Used to check system() and as the rule agent in the free runs.
  function simulate(cell, p, seed, volume) {
    var S = system(cell, p), F = S.facts, V = volume || cell.volume, s = cell.seeded || 0, nSeed = s > 0 ? Math.round(V * s / (1 - s)) : 0, two = cell.second === 'yes';
    var items = RNG.make('oversight|items|' + seed), ev = RNG.make('oversight|evidence|' + seed), cl = F.classes, rho = p.corr, sr = Math.sqrt(rho), sq = Math.sqrt(1 - rho);
    var n = { errs: 0, hits: 0, oks: 0, fas: 0, sN: 0, sHits: 0, gain: 0 };
    function seen(err, k, c) {
      var mu = err ? F.dDesign / 2 : -F.dDesign / 2, shared = two ? ev.normal() : 0, flag = false;
      for (var i = 0; i < (two ? 2 : 1); i++) { var read = ev.u() < F.q, x = mu + (two ? sr * shared + sq * ev.normal() : ev.normal()); if (read && x > c) flag = true; }
      return flag;
    }
    for (var i = 0; i < V + nSeed; i++) {
      var seeded = i >= V, err = seeded || items.u() < F.pi, k = cl[items.u() < p.highShare ? cl.length - 1 : 0], c = F.crit[cl.indexOf(k)], flag = seen(err, k, c);
      if (seeded) { n.sN++; if (flag) n.sHits++; continue; }
      if (err) { n.errs++; if (flag) { n.hits++; n.gain += p.humanAcc * k.H - 1; } } else { n.oks++; if (flag) { n.fas++; n.gain -= (1 - p.humanAcc) * k.H + 1; } }
    }
    var hit = n.errs ? n.hits / n.errs : null, fa = n.oks ? n.fas / n.oks : null, hc = (n.hits + 0.5) / (n.errs + 1), fc = (n.fas + 0.5) / (n.oks + 1);
    return { n: n, expected: S, outcomes: {
      hit: hit, fa: fa, youden: hit == null || fa == null ? null : hit - fa, flagRate: (n.hits + n.fas) / V, reviewed: F.q, minutes: S.minutes,
      dprime: z(hc) - z(fc), crit: -(z(hc) + z(fc)) / 2, harmRemoved: 100 * n.gain / V, vsBest: Math.min(F.aiOnly, F.humanOnly) - (F.aiOnly - 100 * n.gain / V),
      seededHit: n.sN ? n.sHits / n.sN : null
    } };
  }

  // every friction at zero: no time limit, free effort, no time for reasons, a ceiling no lower than certainty, no blame sharing between reviewers
  function frictionless(p) { return Object.assign({}, p, { period: 1e12, speed: 1e6, dmax: 60, effort: 0, wShort: 0, wFull: 0, dilute: 0, overconf: 1 }); }

  // volume at which the best-responding reviewer's Youden's J drops to `level`. null if it is below at the smallest volume or above at the largest.
  function formalityVolume(cell, p, level) {
    level = level == null ? 0.05 : level;
    var J = function (v) { return system(Object.assign({}, cell, { volume: v }), p).youden; }, lo = Math.log(10), hi = Math.log(2e6);
    if (J(Math.exp(lo)) < level) return null; if (J(Math.exp(hi)) >= level) return Infinity;
    for (var i = 0; i < 40; i++) { var m = (lo + hi) / 2; if (J(Math.exp(m)) >= level) lo = m; else hi = m; }
    return Math.exp((lo + hi) / 2);
  }
  // P(second misses | first misses) for an error at this set-up: how correlated the two reviewers' misses really are
  function missCorrelation(cell, p) {
    var S = system(Object.assign({}, cell, { second: 'no' }), p), F = S.facts, c = F.crit[0], d = F.dDesign;
    if (c === Infinity) return 1; var a = c - d / 2, q = F.q, single = (1 - q) + q * Phi(a), both = (1 - q) * (1 - q) + 2 * q * (1 - q) * Phi(a) + q * q * biv(a, a, p.corr);
    return both / single;
  }

  return { dprime: dprime, stakes: stakes, meanH: meanH, gainCost: gainCost, crit: crit, rates: rates, biv: biv, belief: belief, system: system, simulate: simulate, frictionless: frictionless, formalityVolume: formalityVolume, missCorrelation: missCorrelation, chooseEffort: chooseEffort, z: z };
});
