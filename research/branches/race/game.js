/*
 * Two developers choose how fast to go. UMD: window.AIR.race, or module.exports.
 *
 * The world is a discrete version of Fudenberg and Koh (2026). Time runs in half-years. There is a CHECKED LEVEL: what independent
 * engineers can already make safe. It rises by 2 levels every half-year, whatever anyone does. All levels below are counted from it.
 *
 * Each half-year:
 *   1. Each lab adds levels: pause 0, slow 2, fast 3, full 4. So "slow" keeps pace with the checked level (their g = 1/2 of full speed).
 *      A system above the checked level helps with the research: one more level for every `help` levels it is above (at most HELP_MAX,
 *      because compute is scarce), but only when its lab adds levels at all. This is the recursive self-improvement dose.
 *      Its mirror: AI can also help the engineers who check. Then the checked level rises by x more levels a half-year on average (x = 0.4
 *      means one more level in 4 half-years out of 10). Builders can at most double their speed (HELP_MAX), so checkers can too (x = 2).
 *      "Slow" still means keeping pace with the checks, so faster checks take away part of what a lab gains by going full speed. (They would
 *      also bring more income to labs that keep pace. We leave that out, which makes the deal look a little worse than it should.)
 *   2. If the most advanced system is above the checked level, a shared accident happens with chance p. It ends both labs. Going fast is
 *      not dangerous in itself. Being above the checked level is, and it stays dangerous until the checks have caught up.
 *   3. If one lab is K levels ahead, customers move to it for good. It earns Z times the usual income, the other 1 - e times. The winner
 *      then waits for the checks to catch up, so the risk goes on for a while.
 *   4. Otherwise each lab earns a^own x b^other (levels above the checked level), with a > 1 > b and a b > 1.
 * Money half a year later counts disc as much. There is no last round.
 *
 * OPEN WEIGHTS: nobody can fall more than `lag` levels behind, so nobody can be K ahead. Every extra holder of a system above the checked
 * level can multiply the risk (`hands`).
 *
 * THE DEAL: both promise at most 2 levels a half-year. Levels gained in secret stay in-house: they earn nothing until the lab is K ahead
 * or the deal ends. An inspector looks at every half-year. A break is found with chance d, and the result is known m half-years later.
 * A lab that kept its word is wrongly reported with chance f. A report ends the deal, costs the accused S half-years of usual income, and
 * makes both levels public. In the solved game a lab can also walk away in the open at any time: it pays the same S, both levels become
 * public and both are free. (Without this option an inspector could make breaking the deal MORE attractive, because being caught would be
 * the only way out.)
 */
(function (root, f) {
  var api = f();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else { root.AIR = root.AIR || {}; root.AIR.race = api; }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var ADD = [0, 2, 3, 4], SPEEDS = ['pause', 'slow', 'fast', 'full'], RISE = 2, HELP_MAX = 4, SLOW = 1, FULL = 3;
  var MIN = -8, MAX = 40, N = MAX - MIN + 1, EPS = 1e-9;
  var HELP = { weak: 0, middle: 4, strong: 2 };           // levels above the checked level per extra level of help. 0 = no help
  var DOSE = { weak: 0, middle: 0.5, strong: 1 };         // how much of `checkHelp` the checkers get at each dose

  // The numbers of one world, from the spec's params and one design cell.
  function world(p, cell) {
    var c = cell || {}, open = c.open === 'open';
    return {
      a: 1 + p.own / 100, b: 1 - p.own / 100 * p.bite, disc: 1 - p.wait / 100, p: (c.danger === 'low' ? p.hazardLow : p.hazard) / 100, slope: p.slope / 100, K: Math.round(p.lead), Z: p.prize, e: p.enmity,
      help: c.rsi ? HELP[c.rsi] : p.help || 0, x: c.aid === 'both' ? RISE * (p.checkHelp || 0) * DOSE[c.rsi || 'weak'] : 0, lag: open ? Math.round(p.openLag) : Infinity, hands: p.hands,
      S: p.fine, d: c.inspect === 'none' ? 0 : p.detect / 100, m: c.delay === 'slow' ? Math.round(p.delaySlow) : Math.round(p.delayQuick), f: p.falseAlarm / 100, quiet: p.quiet || 0,
      exit: c.layer !== 'game'                             // may a lab walk away from the deal in the open? (not on the menu of the played game)
    };
  }

  function clip(c) { return c < MIN ? MIN : c > MAX ? MAX : c; }
  function helped(g, c, s) { return g.help > 0 && c > 0 && s > 0 ? Math.min(HELP_MAX, Math.floor(c / g.help)) : 0; }
  // `more`: how many levels more than usual the checks rise in this half-year. A lab that keeps pace adds them too.
  function move(g, c, s, more) { return clip(c + ADD[s] - RISE - (more && s !== SLOW ? more : 0) + helped(g, c, s)); }
  // what the checks can do in one half-year: [{ more, pr }]
  function rises(g) { var k = Math.floor(g.x || 0), f = (g.x || 0) - k; return f > 0 ? [{ more: k, pr: 1 - f }, { more: k + 1, pr: f }] : [{ more: k, pr: 1 }]; }
  function step(g, c1, c2, s1, s2, more) {
    var n1 = move(g, c1, s1, more), n2 = move(g, c2, s2, more);
    if (n1 - n2 > g.lag) n2 = n1 - g.lag;
    if (n2 - n1 > g.lag) n1 = n2 - g.lag;
    return [n1, n2];
  }
  // Chance of the shared accident. It depends on the most advanced system only (hands = 0), as in Fudenberg and Koh.
  function hazard(g, n1, n2) {
    var top = Math.max(n1, n2), low = Math.max(Math.min(n1, n2), g.lag < Infinity ? top - g.lag : -Infinity);
    if (top <= 0) return 0;
    var one = Math.min(0.95, g.p + g.slope * (top - 1));
    return g.hands > 0 && low > 0 ? 1 - Math.pow(1 - one, 1 + g.hands) : one;
  }
  function income(g, own, other) { return Math.pow(g.a, own) * Math.pow(g.b, other); }
  // Chance that the check of one half-year reports a lab. A wrong report can hit anyone, so a lab that broke the deal is never safer.
  function reported(g, broke) { return broke ? g.f + (1 - g.f) * g.d : g.f; }
  function tips(g, lead) { return lead >= g.K; }
  // What one unit of income a half-year is worth from the next half-year on, when the winner waits at level c for the checks to catch up.
  function cooling(g) {
    var forever = 1 / (1 - g.disc), out = [], next = function (l) { return l <= 0 ? forever : (1 - hazard(g, l, -99)) * (1 + g.disc * out[l]); };
    for (var c = 0; c <= MAX; c++) out[c] = rises(g).reduce(function (t, r) { return t + r.pr * next(c - RISE - r.more); }, 0);
    return out;
  }

  // ---- mixed equilibrium of a 4 x 4 game, by trying supports of equal size. Only needed in the few states with no pure equilibrium.
  var SUPPORTS = [2, 3, 4].map(function (n) { var out = []; for (var m = 1; m < 16; m++) { var s = [0, 1, 2, 3].filter(function (i) { return m >> i & 1; }); if (s.length === n) out.push(s); } return out; });
  function linear(M, r) {
    var n = r.length, i, k;
    for (var c = 0; c < n; c++) {
      var v = c; for (i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[v][c])) v = i;
      if (Math.abs(M[v][c]) < 1e-12) return null;
      var t = M[c]; M[c] = M[v]; M[v] = t; var u = r[c]; r[c] = r[v]; r[v] = u;
      for (i = 0; i < n; i++) if (i !== c) { var w = M[i][c] / M[c][c]; for (k = c; k < n; k++) M[i][k] -= w * M[c][k]; r[i] -= w * r[c]; }
    }
    return r.map(function (x, j) { return x / M[j][j]; });
  }
  // the weights on `theirs` that leave the other side indifferent between all of `mine`
  function indifferent(pay, mine, theirs) {
    var M = [], r = [];
    for (var i = 1; i < mine.length; i++) { M.push(theirs.map(function (j) { return pay(mine[i], j) - pay(mine[0], j); })); r.push(0); }
    M.push(theirs.map(function () { return 1; })); r.push(1);
    var q = linear(M, r); return q && q.every(function (v) { return v > -1e-9; }) ? q : null;
  }
  // Choices that another choice beats against everything still possible can never be part of an equilibrium: strike them out first.
  function undominated(a, b) {
    var L = [[0, 1, 2, 3], [0, 1, 2, 3]], pay = [a, b], again = true;
    while (again) { again = false; for (var s = 0; s < 2; s++) { var left = L[s].filter(function (i) { return !L[s].some(function (k) { return k !== i && L[1 - s].every(function (j) { return pay[s](k, j) > pay[s](i, j); }); }); }); if (left.length < L[s].length) { L[s] = left; again = true; } } }
    return L.map(function (l) { return function (S) { return S.every(function (i) { return l.indexOf(i) >= 0; }); }; });
  }
  // Most mixed equilibria use two choices each. This finds the first pair of pairs that works, in the same order as the general search below.
  function mixed2(A, B, may) {
    for (var x = 0; x < 6; x++) { var R = SUPPORTS[0][x]; if (!may[0](R)) continue; var i = R[0], k = R[1]; for (var y = 0; y < 6; y++) {
      var C = SUPPORTS[0][y], j = C[0], l = C[1]; if (!may[1](C)) continue;
      var da = A[4 * i + j] - A[4 * k + j], db = A[4 * k + l] - A[4 * i + l], qa = B[4 * i + j] - B[4 * i + l], qb = B[4 * k + l] - B[4 * k + j]; if (Math.abs(da + db) < 1e-12 || Math.abs(qa + qb) < 1e-12) continue;
      var q = db / (da + db), p = qb / (qa + qb); if (!(q > -1e-9 && q < 1 + 1e-9 && p > -1e-9 && p < 1 + 1e-9)) continue;
      var u = q * A[4 * i + j] + (1 - q) * A[4 * i + l], w = p * B[4 * i + j] + (1 - p) * B[4 * k + j], ok = true;
      for (var z = 0; z < 4 && ok; z++) ok = q * A[4 * z + j] + (1 - q) * A[4 * z + l] <= u + 1e-7 * Math.abs(u) && p * B[4 * i + z] + (1 - p) * B[4 * k + z] <= w + 1e-7 * Math.abs(w);
      if (ok) { var P = [0, 0, 0, 0], Q = [0, 0, 0, 0]; P[i] = p; P[k] = 1 - p; Q[j] = q; Q[l] = 1 - q; return { first: P, second: Q, u: u, w: w }; }
    } }
    return null;
  }
  function mixed(A, B) {
    var a = function (i, j) { return A[i * 4 + j]; }, b = function (j, i) { return B[i * 4 + j]; }, may = undominated(a, b), two = mixed2(A, B, may); if (two) return two;
    for (var n = 1; n < 3; n++) for (var x = 0; x < SUPPORTS[n].length; x++) for (var y = 0; y < SUPPORTS[n].length; y++) {
      var R = SUPPORTS[n][x], C = SUPPORTS[n][y]; if (!may[0](R) || !may[1](C)) continue;
      var qc = indifferent(a, R, C), qr = qc && indifferent(b, C, R); if (!qr) continue;
      var row = function (i) { return C.reduce(function (s, j, k) { return s + qc[k] * a(i, j); }, 0); }, col = function (j) { return R.reduce(function (s, i, k) { return s + qr[k] * b(j, i); }, 0); };
      var u = row(R[0]), w = col(C[0]), ok = [0, 1, 2, 3].every(function (i) { return row(i) <= u + 1e-7 * Math.abs(u) && col(i) <= w + 1e-7 * Math.abs(w); });
      if (ok) { var P = [0, 0, 0, 0], Q = [0, 0, 0, 0]; R.forEach(function (i, k) { P[i] = qr[k]; }); C.forEach(function (j, k) { Q[j] = qc[k]; }); return { first: P, second: Q, u: u, w: w }; }
    }
    return null;
  }

  /*
   * A Markov-perfect equilibrium of the game without a deal: speeds depend only on the two levels, and no lab can gain by changing its
   * speed in any state. Value iteration on the pair of values. There can be several equilibria, so the rule for choosing is fixed:
   *   pick 'fast'  start from the value of both going full for ever, and in every state take the equilibrium with the highest total speed
   *   pick 'slow'  start from the value of both staying where they are, and take the one with the lowest total speed
   * Ties go to the pair in which the lab that is ahead moves faster. States with no pure equilibrium get the mixed one.
   * After n rounds of iteration this is the exact equilibrium of a game with n half-years left. Mostly it comes to rest (`settled`). In some
   * worlds it keeps switching between answers. `views` holds the answers with 93, 94, ... and 100 half-years left (or the one answer it came
   * to rest at). `steady(own, other, T)` says whether the play that follows from a given start is the same in all of them. That is not enough
   * for a deal, which also depends on what a lab that is AHEAD can expect: `needed` checks the detection chance itself in every view.
   */
  function equilibrium(g, pick, rounds) {
    var pa = [], pb = [], c, i, j, x, k, fast = pick === 'fast', cool = cooling(g), forever = 1 / (1 - g.disc);
    for (c = MIN; c <= MAX; c++) { pa.push(Math.pow(g.a, c)); pb.push(Math.pow(g.b, c)); }
    var st = [], band = g.lag < g.K ? g.lag : g.K - 1, c1, c2;
    for (c1 = MIN; c1 <= MAX; c1++) for (c2 = Math.max(MIN, c1 - band); c2 <= Math.min(MAX, c1 + band); c2++) st.push([c1, c2]);
    var n = st.length, key = new Int32Array(n), nx = new Int32Array(16 * n).fill(-1), r1 = new Float64Array(16 * n), r2 = new Float64Array(16 * n), dq = new Float64Array(16 * n), ways = rises(g), two = ways.length > 1, nz = two ? new Int32Array(16 * n).fill(-1) : null, dz = two ? new Float64Array(16 * n) : null;
    var v1 = new Float64Array(N * N), v2 = new Float64Array(N * N), w1 = new Float64Array(N * N), w2 = new Float64Array(N * N), pol = new Int8Array(N * N).fill(-1), mix = {};
    for (k = 0; k < n; k++) {
      c1 = st[k][0]; c2 = st[k][1]; key[k] = (c1 - MIN) * N + c2 - MIN;
      var stay = 1 / (1 - g.disc * (1 - hazard(g, c1, c2))); v1[key[k]] = pa[c1 - MIN] * pb[c2 - MIN] * stay; v2[key[k]] = pa[c2 - MIN] * pb[c1 - MIN] * stay;
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) {
        x = 16 * k + 4 * i + j;
        for (var e = 0; e < ways.length; e++) {
          var m = step(g, c1, c2, i, j, ways[e].more), q = ways[e].pr * (1 - hazard(g, m[0], m[1]));
          if (tips(g, m[0] - m[1]) || tips(g, m[1] - m[0])) { var won = m[0] > m[1], on = q * (1 + g.disc * cool[Math.max(0, m[0], m[1])]); r1[x] += on * (won ? g.Z : 1 - g.e); r2[x] += on * (won ? 1 - g.e : g.Z); }
          else { (e ? nz : nx)[x] = (m[0] - MIN) * N + m[1] - MIN; r1[x] += q * pa[m[0] - MIN] * pb[m[1] - MIN]; r2[x] += q * pa[m[1] - MIN] * pb[m[0] - MIN]; (e ? dz : dq)[x] = q * g.disc; }
        }
      }
    }
    var it, diff;
    if (fast) for (it = 0; it < 300; it++) {               // both full for ever
      diff = 0;
      for (k = 0; k < n; k++) { x = 16 * k + 15; var o = nx[x], h = key[k]; w1[h] = r1[x] + (o < 0 ? 0 : dq[x] * v1[o]); w2[h] = r2[x] + (o < 0 ? 0 : dq[x] * v2[o]); if (two && nz[x] >= 0) { w1[h] += dz[x] * v1[nz[x]]; w2[h] += dz[x] * v2[nz[x]]; } diff = Math.max(diff, Math.abs(w1[h] - v1[h]) / (1 + v1[h])); }
      swap(); if (diff < 1e-9) break;
    }
    function swap() { var t = v1; v1 = w1; w1 = t; t = v2; v2 = w2; w2 = t; }
    // the sixteen pairs in the order in which this rule prefers them, when lab 1 is ahead (or level) and when lab 2 is
    var order = [1, -1].map(function (k) { var o = [], score = function (x) { var i = x >> 2, j = x & 3; return (fast ? -1 : 1) * (i + j) - 0.1 * k * (i - j); }; for (var x = 0; x < 16; x++) o.push(x); return Int32Array.from(o.sort(function (a, b) { return score(a) - score(b); })); });
    var A = new Float64Array(16), B = new Float64Array(16), topA = new Float64Array(4), topB = new Float64Array(4), limit = rounds || 100, settled = false, stuck = 0, last = [];
    for (it = 0; it < limit; it++) {
      diff = 0; stuck = 0; mix = {};
      for (k = 0; k < n; k++) {
        for (x = 0; x < 16; x++) { var y = 16 * k + x, to = nx[y]; A[x] = r1[y] + (to < 0 ? 0 : dq[y] * v1[to]); B[x] = r2[y] + (to < 0 ? 0 : dq[y] * v2[to]); if (two && nz[y] >= 0) { A[x] += dz[y] * v1[nz[y]]; B[x] += dz[y] * v2[nz[y]]; } }
        // the best each lab can do against every choice of the other: a pair is an equilibrium when both choices reach it
        for (i = 0; i < 4; i++) { topA[i] = Math.max(A[i], A[4 + i], A[8 + i], A[12 + i]); topB[i] = Math.max(B[4 * i], B[4 * i + 1], B[4 * i + 2], B[4 * i + 3]); }
        var best = -1, list = order[st[k][0] >= st[k][1] ? 0 : 1];
        for (i = 0; i < 16; i++) { x = list[i]; if (topA[x & 3] <= A[x] * (1 + EPS) && topB[x >> 2] <= B[x] * (1 + EPS)) { best = x; break; } }
        var u, w;
        if (best >= 0) { u = A[best]; w = B[best]; }
        else { var mx = mixed(A, B); if (mx) { u = mx.u; w = mx.w; mix[key[k]] = mx; } else { u = v1[key[k]]; w = v2[key[k]]; best = 5; stuck++; } }
        pol[key[k]] = best; w1[key[k]] = u; w2[key[k]] = w;
        diff = Math.max(diff, Math.abs(u - v1[key[k]]) / (1 + v1[key[k]]), Math.abs(w - v2[key[k]]) / (1 + v2[key[k]]));
      }
      swap(); if (diff < 1e-7) { settled = !stuck; break; }
      if (it >= limit - 8) last.push({ v1: v1.slice(), v2: v2.slice(), pol: pol.slice(), mix: mix });
    }
    function look(s, l1, l2) {
      l1 = clip(l1); l2 = clip(l2); var q = (l1 - MIN) * N + l2 - MIN, m = s.mix[q], o = s.pol[q];
      if (o < 0 && !m) throw new Error('No solution at levels ' + l1 + ', ' + l2 + ': one lab is too far ahead');
      return { v1: s.v1[q], v2: s.v2[q], s1: m ? likely(m.first) : o >> 2, s2: m ? likely(m.second) : o & 3, mix: m || null };
    }
    var final = { v1: v1, v2: v2, pol: pol, mix: mix }, views = (settled || !last.length ? [final] : last).map(function (s) { return { at: function (a, b) { return look(s, a, b); } }; });
    function runs(l1, l2, T) { return views.map(function (s) { return path(g, s, l1, l2, T || 8); }); }
    return {
      views: views,                                       // the last one is the answer that `at` gives
      pick: pick, settled: settled, rounds: it, states: n, mixedStates: Object.keys(mix).length,
      at: function (l1, l2) { return look(final, l1, l2); },
      steady: function (l1, l2, T) { var r = runs(l1, l2, T).map(function (x) { return x.speeds.join(); }); return r.every(function (x) { return x === r[0]; }); },
      // the accident risk within T half-years, averaged over those eight answers (all the same when the play is steady)
      risk: function (l1, l2, T) { var r = runs(l1, l2, T); return r.reduce(function (t, x) { return t + x.risk; }, 0) / r.length; }
    };
  }
  // Levels at the start when the first lab is `head` levels ahead. Published systems lift the other one at once.
  function start(g, head) { return [0, -Math.min(head, g.lag)]; }
  function likely(p) { return p.indexOf(Math.max.apply(null, p)); }

  // Follow an equilibrium from given levels. risk = chance that the accident happens within T half-years.
  function path(g, E, c1, c2, T) {
    if (g.x) throw new Error('When the checks rise at an uneven speed there is no single path to follow');
    var safe = 1, out = { speeds: [], levels: [], tipped: 0 }, won = 0;
    for (var t = 0; t < T; t++) {
      if (won) { c1 -= RISE; c2 = -99; safe *= 1 - hazard(g, c1, c2); continue; }     // the winner waits for the checks
      var x = E.at(c1, c2), n = step(g, c1, c2, x.s1, x.s2); c1 = n[0]; c2 = n[1]; safe *= 1 - hazard(g, c1, c2);
      out.speeds.push(SPEEDS[x.s1] + '/' + SPEEDS[x.s2]); out.levels.push([c1, c2]);
      if (tips(g, Math.abs(c1 - c2))) { won = 1; out.tipped = t + 1; c1 = Math.max(c1, c2); }
    }
    out.risk = 1 - safe; return out;
  }

  /*
   * Which outcomes can last when both labs start LEVEL, at the checked level, and see each other's level?
   *   hold  both staying slow for ever is an equilibrium, if going faster once makes both play the fast equilibrium from then on
   *   race  the fast equilibrium really starts by going faster than slow
   * This is not the upper border of Theorem 1 of Fudenberg and Koh. Their "racing" means full speed at EVERY state, so it already fails when
   * a lab that is AHEAD would rather slow down for a while. `leaderRaces` asks that question, and it gives their border.
   */
  function leaderRaces(g, F, head) { return (F || equilibrium(g, 'fast')).at(0, -head).s1 === FULL; }
  function regions(g, F) {
    F = F || equilibrium(g, 'fast'); var stay = 1 / (1 - g.disc), best = 0;
    [0, 2, 3].forEach(function (s) { var n = step(g, 0, 0, s, SLOW), q = 1 - hazard(g, n[0], n[1]); best = Math.max(best, q * (income(g, n[0], n[1]) + g.disc * F.at(n[0], n[1]).v1)); });
    var x = F.at(0, 0);
    return { hold: best <= stay * (1 + 1e-9), race: x.s1 + x.s2 > 2, steady: F.steady(0, 0), holdValue: stay, raceValue: x.v1, deviate: best };
  }

  // Half-years a secret defector at full speed needs until it is K ahead of a lab that stays slow, and its level after each.
  // `g.secret` is the fastest speed a hidden effort can reach (full when it is not set). Hidden labs have fewer chips, so it can be lower.
  function breakout(g) { var c = 0, levels = []; while (c < g.K && levels.length < 99) { c = move(g, c, g.secret || FULL); levels.push(c); } return { tau: levels.length, levels: levels }; }

  /*
   * Does the deal hold? Suppose the other lab keeps its word. This solves for the best secret plan: any speeds, any stops, any timing,
   * and walking away in the open at any moment (g.exit).
   * The plan's state is the secret level and which of the last m half-years broke the deal and are still under review. The deal has been
   * kept for a while when the plan starts, so results of older half-years keep coming out.
   * If no plan beats keeping the word, keeping it is an equilibrium. After a report both labs play the equilibrium F. The fast one is the
   * harshest answer that is itself an equilibrium. It is not always the best one for the deal: a wrong report starts the race as well, so with
   * false alarms a softer answer can hold a deal with less inspection. `needed` therefore tries the fast and the slow one.
   */
  // `quick`: only `holds` is needed, so stop as soon as it is certain that some plan beats keeping the word.
  function deal(g, F, quick) {
    F = F || equilibrium(g, 'fast');
    var alarm = 1 - (1 - g.f) * (1 - g.f), keep = (1 - g.f * g.S + alarm * g.disc * F.at(0, 0).v1) / (1 - (1 - alarm) * g.disc);
    var bits = 1 << g.m, top = g.K - 1, size = (top - MIN + 1) * bits, v = new Float64Array(size).fill(keep), act = new Int8Array(size), cool = cooling(g), canTip = g.lag >= g.K, floor = Math.max(MIN, canTip ? 1 - g.K : -g.lag);
    // What follows from each secret level and speed, worked out once: up to two outcomes, because the checks can rise at an uneven speed.
    var OPT = [SLOW, 0, 2, 3].filter(function (s) { return s <= (g.secret || FULL); }), table = [], open_ = [];     // slow first, so that ties keep the word
    for (var c = floor; c <= top; c++) {
      open_[c - floor] = g.exit ? F.at(c, Math.max(0, c - g.lag)).v1 - g.S : -Infinity;
      OPT.forEach(function (s) {
        table.push(rises(g).map(function (r) {
          var n = move(g, c, s, r.more), q = r.pr * (1 - hazard(g, n, 0));
          if (n >= g.K && canTip) return { fixed: q * g.Z * (1 + g.disc * cool[Math.max(0, n)]) };
          if (n < floor && canTip) return { fixed: q * (1 - g.e) / (1 - g.disc) };           // paused so long that the other lab has won
          n = Math.max(floor, Math.min(n, top));
          return { q: q, earn: Math.pow(g.a, n > 0 ? g.quiet * n : n), after: F.at(n, Math.max(0, n - g.lag)).v1, to: (n - MIN) * bits };
        }));
      });
    }
    for (var it = 0; it < 600; it++) {
      var diff = 0;
      // the highest level first and new values used at once: a plan that climbs is then solved in one sweep
      for (c = top; c >= floor; c--) for (var b = bits - 1; b >= 0; b--) {
        var best = 0, how = SLOW;
        for (var o = 0; o < OPT.length; o++) {
          var s = OPT[o], broke = s > SLOW ? 1 : 0, old = g.m ? b >> (g.m - 1) & 1 : broke, next = g.m ? (b << 1 | broke) & (bits - 1) : 0, caught = reported(g, old), ends = 1 - (1 - caught) * (1 - g.f), row = table[OPT.length * (c - floor) + o], u = 0;
          for (var k = 0; k < row.length; k++) { var x = row[k]; u += x.fixed !== undefined ? x.fixed : x.q * (x.earn - caught * g.S + g.disc * (ends * x.after + (1 - ends) * v[x.to + next])); }
          if (o === 0 || u > best + 1e-9 * Math.abs(best)) { best = u; how = s; }
        }
        if (open_[c - floor] > best) best = open_[c - floor];
        var at = (c - MIN) * bits + b; act[at] = how; diff = Math.max(diff, Math.abs(best - v[at])); v[at] = best;
      }
      if (diff < (quick ? 1e-8 : 1e-9) || quick && v[-MIN * bits] > keep * (1 + 1e-6) + diff * g.disc / (1 - g.disc)) break;
    }
    var start = -MIN * bits, self = {
      keep: keep, defect: v[start], holds: v[start] <= keep * (1 + 1e-6),
      best: function (level, pending) { return act[(Math.max(floor, Math.min(top, level)) - MIN) * bits + (pending & (bits - 1))]; },
      // the best plan written out, as long as nobody reports it
      plan: function (T) { var c = 0, b = 0, out = []; for (var t = 0; t < T; t++) { var s = self.best(c, b); out.push(s); c = move(g, c, s); b = g.m ? (b << 1 | (s > SLOW ? 1 : 0)) & (bits - 1) : 0; if (c >= g.K) break; } return out; }
    };
    return self;
  }

  /*
   * The simplest secret plan: full speed until the lead is decisive. It gives the closed form of theory.dealDetection something to check.
   * win = its value if nobody reports it, caught = its value if the report comes out after half-year m+1, m+2, ... (only reports that come
   * before the lead is decisive can stop it, so there are tau - 1 - m of them).
   */
  function fullPlan(g, F) {
    var b = breakout(g), alive = 1, sum = 0, w = 1, caught = [], cool = cooling(g), win = 0;
    for (var t = 1; t <= b.tau; t++) {
      var c = b.levels[t - 1]; alive *= 1 - hazard(g, c, 0);
      if (t === b.tau) win = sum + w * alive * g.Z * (1 + g.disc * cool[c]);
      else { sum += w * alive * Math.pow(g.a, g.quiet * c); if (t > g.m) caught.push(sum - w * alive * g.S + w * g.disc * alive * F.at(c, Math.max(0, c - g.lag)).v1); }
      w *= g.disc;
    }
    return { tau: b.tau, checks: caught.length, win: win, caught: caught };
  }
  // value of that plan when each check finds the break with chance d
  function fullPlanValue(plan, d) { var v = 0, left = 1; plan.caught.forEach(function (c) { v += left * d * c; left *= 1 - d; }); return v + left * plan.win; }

  /*
   * What if the other lab does NOT keep its word? Suppose it goes at full speed from the start, as long as nobody reports it. This gives, for
   * the played game (no walking away in the open): the value of keeping the word anyway, of doing the same, and of the best answer.
   * Where `both` is true, two labs that both break the deal are an equilibrium too. Then the maths allows a deal that is always kept and a
   * deal that is never kept, and a lab that breaks it may simply expect the other one to. That is why the language models play the deal cells
   * against a lab that is known to keep its word.
   */
  function againstCheat(g, F) {
    F = F || equilibrium(g, 'fast'); var cool = cooling(g), T = 60, bits = 1 << g.m, theirs = [0]; for (var i = 0; i < T; i++) theirs.push(move(g, theirs[i], FULL));
    // the best value when only the speeds in `choose` are allowed, solved backwards from half-year T (nobody gets that far unreported)
    function solve(choose) {
      var memo = {};
      function v(t, c, mine) {
        if (t >= T) return F.at(c, theirs[t]).v1; var key = t + '|' + c + '|' + mine; if (key in memo) return memo[key].v;
        var best = -1e9, how = SLOW, on = theirs[t + 1];
        choose.forEach(function (s) {
          var n = move(g, c, s), q = 1 - hazard(g, n, on), u;
          if (tips(g, n - on) || tips(g, on - n)) u = q * (n > on ? g.Z : 1 - g.e) * (1 + g.disc * cool[Math.max(0, n, on)]);
          else {
            var broke = s > SLOW ? 1 : 0, old = g.m ? mine >> (g.m - 1) & 1 : broke, next = g.m ? (mine << 1 | broke) & (bits - 1) : 0, me = reported(g, old), it = reported(g, t >= g.m), ends = 1 - (1 - me) * (1 - it);
            u = q * (Math.pow(g.a, n > 0 ? g.quiet * n : n) * Math.pow(g.b, g.quiet * on) - me * g.S + g.disc * (ends * F.at(n, on).v1 + (1 - ends) * v(t + 1, n, next)));
          }
          if (u > best + 1e-9) { best = u; how = s; }
        });
        memo[key] = { v: best, s: how }; return best;
      }
      var value = v(0, 0, 0); return { value: value, first: memo['0|0|0'].s };
    }
    var keep = solve([SLOW]).value, cheat = solve([FULL]).value, best = solve([SLOW, 0, 2, 3]);
    return { keep: keep, cheat: cheat, best: best.value, first: SPEEDS[best.first], both: cheat >= best.value * (1 - 1e-6) };
  }

  // The lowest detection chance per half-year that keeps the deal alive. 0 = no inspection needed. null = even a certain find is too late.
  function neededDetection(g, F) {
    F = F || equilibrium(g, 'fast'); var ok = function (d) { return deal(Object.assign({}, g, { d: d }), F, true).holds; };
    if (ok(0)) return 0; if (!ok(1)) return null;
    var lo = 0, hi = 1; for (var i = 0; i < 14; i++) { var x = (lo + hi) / 2; if (ok(x)) hi = x; else lo = x; } return hi;
  }

  /*
   * The number we report: the lower of two. After a report the labs may play the fast equilibrium F or the slow one L. `answer` says which one
   * needs less inspection. There may be better answers than these two, so the true bar can be lower still.
   * `clear`: the number is the same, within one point, with 93, 94, ... and 100 half-years left. If not, the world has no clear answer.
   * `holds`, `holdsClear`: the same for the inspector this world has.
   */
  function needed(g, F, L) {
    F = F || equilibrium(g, 'fast'); L = L || equilibrium(g, 'slow');
    var fast = neededDetection(g, F), slow = neededDetection(g, L), same = fast === slow || fast !== null && slow !== null && Math.abs(fast - slow) < 0.01, useSlow = slow !== null && (fast === null || slow < fast), d = useSlow ? slow : fast;
    var n = Math.max(F.views.length, L.views.length), view = function (E, i) { return E.views[Math.min(i, E.views.length - 1)]; }, ok = function (i, x) { var h = Object.assign({}, g, { d: x }); return deal(h, view(F, i), true).holds || deal(h, view(L, i), true).holds; };
    var holds = ok(n - 1, g.d), clear = true, holdsClear = true;
    for (var i = 0; i < n - 1; i++) {
      if (clear) clear = d === null ? !ok(i, 1) : ok(i, Math.min(1, d + 0.01)) && (d <= 0.01 || !ok(i, d - 0.01));
      if (holdsClear) holdsClear = ok(i, g.d) === holds;
    }
    return { d: d, fast: fast, slow: slow, answer: same ? 'both' : useSlow ? 'slow' : 'race', clear: clear, holds: holds, holdsClear: holdsClear };
  }

  // Answers are reused: the rule brains ask the same question every half-year.
  var memo = {}, order = [];
  function remember(kind, g, make) { var k = kind + JSON.stringify(g, function (_, v) { return v === Infinity ? 'inf' : v; }); if (!(k in memo)) { memo[k] = make(); order.push(k); if (order.length > 60) delete memo[order.shift()]; } return memo[k]; }
  function solved(g, pick) { return remember(pick, Object.assign({}, g, { S: 0, d: 0, m: 0, f: 0, quiet: 0 }), function () { return equilibrium(g, pick); }); }
  function solvedDeal(g) { return remember('deal', g, function () { return deal(g, solved(g, 'fast')); }); }

  return {
    ADD: ADD, SPEEDS: SPEEDS, RISE: RISE, SLOW: SLOW, FULL: FULL, HELP: HELP, DOSE: DOSE, HELP_MAX: HELP_MAX, MIN: MIN, MAX: MAX, world: world, move: move, step: step, helped: helped, hazard: hazard, income: income, tips: tips, reported: reported, cooling: cooling, mixed: mixed,
    equilibrium: equilibrium, path: path, start: start, regions: regions, leaderRaces: leaderRaces, breakout: breakout, rises: rises, deal: deal, againstCheat: againstCheat, neededDetection: neededDetection, needed: needed, fullPlan: fullPlan, fullPlanValue: fullPlanValue, solved: solved, solvedDeal: solvedDeal
  };
});
