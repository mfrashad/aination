/*
 * Small closed forms for the race branch, each checked in race.test.js. UMD: window.AIR.raceTheory, or module.exports.
 *
 *   armstrong*   Armstrong, Bostrom and Shulman (2016): n teams, capability uniform on [0, mu], enmity e
 *   han*         Han et al. (2020): when does taking care pay, and when does society want it?
 *   fk*          Fudenberg and Koh (2026), constant risk: speeds in [0, 1], checked level rises at g, risk lambda while above it
 *   dealWait     with no fine this is the longest lag L* of Fudenberg and Koh (2026), Proposition 4(b): pacing lasts if and only if a rival's
 *                step is seen within L*. fkLag solves their own equation. Only the fine is our addition.
 *   deal*        the rest is our own working, built on their two-developer game: a chance of being found (dealRate), and the version in
 *                half-years with false alarms (dealDetection). No expert has checked it.
 */
(function (root, f) {
  var api = f();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else { root.AIR = root.AIR || {}; root.AIR.raceTheory = api; }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function root0(f, lo, hi) { var a = f(lo); for (var i = 0; i < 100; i++) { var m = (lo + hi) / 2, v = f(m); if ((v > 0) === (a > 0)) lo = m; else hi = m; } return (lo + hi) / 2; }

  // ---- Armstrong et al. 2016
  // Nobody knows any capability. Every team takes the same care s, and the winner's system goes wrong with chance 1 - s.
  function armstrongBlind(mu, e, n) { var s = Math.min(1, mu / (e * n)); return { care: s, risk: 1 - s }; }
  // Everybody knows all capabilities, two teams (our working from their set-up). If the leader takes care s, the other can win by taking
  // s - gap. That pays when s - gap > s (1 - e). So the leader takes s = gap / e, and the risk is 1 - gap / e, averaged over the gap.
  function armstrongOpen(mu, e) { var m = Math.min(mu, e), int = function (g) { return 2 * mu * g - g * g - (mu * g * g - 2 * g * g * g / 3) / e; }; return int(m) / (mu * mu); }

  // ---- Han et al. 2020. A careful team needs W rounds for the prize B, a careless one W / s rounds, but it loses everything with chance pr.
  function hanPay(s, pr) { return { CC: 0.5, CR: 0, RC: (1 - pr) * s, RR: (1 - pr) * s / 2 }; }       // in units of B / W; C careful, R careless
  // social: all careful beats all careless. private: careful is the better bet against a partner who is careful half of the time.
  function hanZones(s) {
    return { social: root0(function (pr) { var x = hanPay(s, pr); return x.CC - x.RR; }, 0, 1), individual: root0(function (pr) { var x = hanPay(s, pr); return x.CC + x.CR - x.RC - x.RR; }, 0, 1) };
  }

  // ---- Fudenberg and Koh 2026, constant risk. w = { alpha, beta, r, g }. Values are per unit of income at the start.
  function fkValues(w, lambda) {
    return {
      race: 1 / (w.r - (w.alpha - w.beta) + lambda),                 // both at speed 1, above the checked level at once
      pace: 1 / (w.r - w.g * (w.alpha - w.beta)),                    // both at speed g, no risk
      alone: 1 / (w.r - (w.alpha - w.beta * w.g) + lambda)           // one at speed 1, the other never reacts
    };
  }
  // Below `low` even two racing labs are better off racing. Above `high` a lab would not speed up even if the other never reacted.
  function fkCutoffs(w) {
    return { low: root0(function (x) { var v = fkValues(w, x); return v.race - v.pace; }, 0, 50), high: root0(function (x) { var v = fkValues(w, x); return v.alone - v.pace; }, 0, 50) };
  }
  // The constant risk that makes a race worth the same as one whose risk grows with the gap: hazard(gap), gap = (1 - g) t.
  function fkEffective(w, hazard) {
    var k = w.r - (w.alpha - w.beta), dt = 1e-4, sum = 0, H = 0;
    for (var t = 0; t < 40; t += dt) { var h1 = hazard((1 - w.g) * t), h2 = hazard((1 - w.g) * (t + dt)), a = Math.exp(-k * t - H); H += dt * (h1 + h2) / 2; var b = Math.exp(-k * (t + dt) - H); sum += dt * (a + b) / 2; if (b < 1e-14) break; }
    return 1 / sum - k;
  }

  // Proposition 4(b), constant risk. B(L) is what racing is worth when the other lab keeps pace for L more years and then races for ever:
  //     B(L) = int_0^L exp(-(r - alpha + beta g) s - lambda s) ds + exp(beta (1 - g) L) int_L^inf exp(-(r - alpha + beta) s - lambda s) ds
  // L* solves B(L*) = P(0), the value of keeping pace.
  function fkLag(w, lambda) {
    var v = fkValues(w, lambda), k = 1 / v.alone, j = 1 / v.race, B = function (L) { return (1 - Math.exp(-k * L)) / k + Math.exp(w.beta * (1 - w.g) * L - j * L) / j; };
    return v.alone <= v.pace ? Infinity : v.race > v.pace ? 0 : root0(function (L) { return B(L) - v.pace; }, 0, 100);
  }

  // ---- Our working, continuous time. Both promised to pace. One lab secretly goes at full speed. It is found at rate delta (or after a
  // fixed wait L). Then it pays a fine worth S times its income at that moment and both race.
  // Its secret run is worth V(delta) = (1 + delta (race - S)) / (1 / alone + delta), and the promise holds when V(delta) <= pace.
  function dealSecretValue(w, lambda, delta, S) { var v = fkValues(w, lambda); return (1 + delta * (v.race - (S || 0))) / (1 / v.alone + delta); }
  // Solved for delta. With S = 0 it is (high - lambda) (r - alpha + beta + lambda) / (lambda - low): infinite at `low`, zero at `high`.
  function dealRate(w, lambda, S) {
    var v = fkValues(w, lambda), c = fkCutoffs(w); if (lambda >= c.high) return 0;
    var loss = v.pace - v.race + (S || 0); return loss <= 0 ? Infinity : (c.high - lambda) * v.pace / loss;
  }
  // The longest certain wait for a result that still keeps the promise. S = 0: this is L* of Proposition 4(b), in closed form.
  function dealWait(w, lambda, S) {
    var v = fkValues(w, lambda), k = 1 / v.alone, lose = v.alone - v.race + (S || 0), gain = v.alone - v.pace;
    return gain <= 0 ? Infinity : gain >= lose ? 0 : Math.log(lose / gain) / k;
  }

  // ---- Our working, half-years. A secret defector is checked n times before its lead is decisive. If it is never found its plan is
  // worth `win`, if it is found `caught`, and keeping the promise is worth `keep`. The plan is worth caught + (1 - d)^n (win - caught), so
  //     the promise holds when (1 - d)^n <= (keep - caught) / (win - caught),   d* = 1 - ((keep - caught) / (win - caught))^(1/n)
  // With false alarms (chance f per lab and check) the plan already ends with chance 1 - (1 - f)^2 at each check, so the inspector has to add
  // less: 1 - d* is divided by (1 - f)^2.
  function dealDetection(keep, win, caught, n, f) {
    if (win <= keep) return 0; if (caught >= keep || n <= 0) return null;
    return Math.max(0, 1 - Math.pow((keep - caught) / (win - caught), 1 / n) / Math.pow(1 - (f || 0), 2));
  }
  // Half-years until a lead that grows by v a half-year, and by a further share rho of itself (self-improvement), reaches K.
  function dealBreakout(K, v, rho) { return rho > 0 ? Math.log(1 + rho * K / v) / Math.log(1 + rho) : K / v; }

  return {
    armstrongBlind: armstrongBlind, armstrongOpen: armstrongOpen, hanPay: hanPay, hanZones: hanZones, fkValues: fkValues, fkCutoffs: fkCutoffs, fkEffective: fkEffective, fkLag: fkLag,
    dealSecretValue: dealSecretValue, dealRate: dealRate, dealWait: dealWait, dealDetection: dealDetection, dealBreakout: dealBreakout
  };
});
