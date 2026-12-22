'use strict';
// node research/branches/race/race.test.js
const assert = require('assert'), G = require('./game.js'), T = require('./theory.js'), spec = require('./spec.js'), M = require('./model.js'), B = require('./brains.js'), core = require('../../core/index.js');
const P = Object.fromEntries(spec.params.map(p => [p.id, p.def])), w = { alpha: 2, beta: 1, r: 3, g: 0.5 }; let bad = 0, n = 0;
const t = (name, f) => { n++; try { f(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message); } };
const near = (a, b, tol, m) => assert(a != null && Math.abs(a - b) <= tol, (m || '') + ' got ' + a + ', want ' + b);
const world = (o, cell) => G.world(Object.assign({}, P, o), cell || {}), play = (cell, seed, brains, set) => core.drive.runSync(M.play({ cell: Object.assign({ layer: 'game', deal: 'none' }, cell), seed, params: Object.assign({}, P, set) }), brains || B, { seed, keepText: true });
const cells = core.spec.cells(spec, 'free'), swept = spec.params.filter(p => p.hi > p.lo && !['delaySlow', 'hazardLow', 'openLag'].includes(p.id)), random = (k, name) => core.design.lhs(swept, k, name).map(x => Object.assign({}, P, x));
const DEAL = { deal: 'deal', delay: 'quick' }, KNOWN = { deal: 'deal', delay: 'quick', partner: 'keeps' }, full = B.sets.full.developer, word = B.sets.word.developer, by = (a, b) => ({ A: a, B: b, fact: B.fact });

t('the spec is complete', () => assert.deepStrictEqual(core.spec.validate(spec).errors, []));

// ---- frictionless: what ties, and when
t('no friction, no difference: if a lead earns nothing, costs nobody anything and is not dangerous, all 24 theory cells and all 6 game cells give the same income and no danger, whoever plays', () => {
  const set = { own: 0, prize: 1, enmity: 0, hazard: 0, hazardLow: 0, slope: 0, fine: 0 };
  cells.forEach(cell => { const o = M.play({ cell, params: Object.assign({}, P, set), seed: 1 }).next().value.outcomes; assert.strictEqual(o.canHold, 100); assert.strictEqual(o.riskRace, 0); if (cell.deal === 'deal') assert.strictEqual(o.needed, 0); });
  core.spec.cells(spec, 'pilot').forEach(cell => ['race', 'hold', 'word', 'full'].forEach(k => { const o = play(cell, 2, B.sets[k], set).outcomes; near(o.earned, 100, 1e-9, k); assert.strictEqual(o.risk, 0); }));
});
t('no friction, no difference: it also does not matter whom AI helps', () => ['weak', 'middle', 'strong'].forEach(rsi => ['builders', 'both'].forEach(aid => [0.3, 1].forEach(checkHelp => { const x = G.needed(world({ own: 0, prize: 1, enmity: 0, hazard: 0, slope: 0, fine: 0, checkHelp }, { rsi, aid })); assert.strictEqual(x.d, 0); assert(x.holds && x.clear); }))));
t('if only the reward is gone and the danger stays, holding back lasts in every cell and no inspector is needed', () => cells.forEach(cell => { const o = M.play({ cell, params: Object.assign({}, P, { own: 0, prize: 1, enmity: 0, fine: 0 }), seed: 1 }).next().value.outcomes; assert.strictEqual(o.canHold, 100); if (cell.deal === 'deal') assert.strictEqual(o.needed, 0); }));
t('a deal with perfect and instant inspection, no fine and no secrecy cost holds exactly when two labs that see each other can hold back and are not both better off racing (60 random worlds, 3 doses)', () => {
  let yes = 0; random(60, 'tie').forEach((p, i) => { const g = Object.assign(G.world(p, { rsi: ['weak', 'middle', 'strong'][i % 3] }), { d: 1, m: 0, f: 0, S: 0, quiet: 1 }), F = G.equilibrium(g, 'fast'), a = G.deal(g, F).holds, r = G.regions(g, F), b = r.hold && r.raceValue <= r.holdValue * (1 + 1e-6); yes += a; assert.strictEqual(a, b, 'world ' + i); }); assert(yes > 10 && yes < 50, 'both answers must occur, got ' + yes);
});

// ---- known results
t('Armstrong et al. 2016: nobody knows any capability, care = mu / (e n), risk = 1 - mu / (e n), and no team gains by moving away', () => {
  near(T.armstrongBlind(1, 1, 2).risk, 0.5, 1e-12); near(T.armstrongBlind(1, 0.5, 5).risk, 0.6, 1e-12); near(T.armstrongBlind(3, 1, 2).risk, 0, 1e-12);
  // A team at care s wins when its c - s is the highest. Winning is worth s (it goes well), losing s0 (1 - e) (the winner's goes well).
  const mu = 1, e = 0.8, k = 3, s0 = T.armstrongBlind(mu, e, k).care, value = s => { let sum = 0; const m = 4000; for (let i = 0; i < m; i++) { const c = mu * (i + 0.5) / m, x = Math.max(0, Math.min(1, (c - s + s0) / mu)), win = Math.pow(x, k - 1); sum += (win * s + (1 - win) * s0 * (1 - e)) / m; } return sum; };
  for (const d of [-0.2, -0.1, -0.05, 0.05, 0.1, 0.2]) assert(value(s0 + d) <= value(s0) + 1e-4, 'care ' + (s0 + d) + ' beats ' + s0);
});
t('Armstrong et al. 2016: with two teams that see each other the race is more dangerous than with two blind ones (our closed form against simulation)', () => {
  for (const [mu, e] of [[2, 1], [1, 0.5], [0.5, 1]]) { const r = core.rng.make('armstrong'); let s = 0; const m = 200000; for (let i = 0; i < m; i++) s += 1 - Math.min(1, Math.abs(r.u() - r.u()) * mu / e); near(T.armstrongOpen(mu, e), s / m, 0.004); assert(T.armstrongOpen(mu, e) > T.armstrongBlind(mu, e, 2).risk - 1e-12); }
});
t('Fudenberg and Koh 2026: the cutoffs are 0.5 and 1.0 at alpha 2, beta 1, r 3, g 1/2, and the danger 6.4124 x gap counts as a constant 0.9', () => { const c = T.fkCutoffs(w); near(c.low, 0.5, 1e-9); near(c.high, 1, 1e-9); near(T.fkEffective(w, x => 6.4124 * x), 0.9, 1e-3); near(T.fkEffective(w, () => 0.7), 0.7, 1e-3); });
t('Han et al. 2020: at speed 1.5 the zone borders are 0.333 (society) and 0.778 (each lab)', () => { const z = T.hanZones(1.5); near(z.social, 1 / 3, 1e-9); near(z.individual, 7 / 9, 1e-9); });

// ---- the solver
t('the solved game is an equilibrium: no single change of speed pays, in any state we look at, in 24 random worlds', () => {
  let looked = 0; random(24, 'osd').forEach((p, i) => ['fast', 'slow'].forEach(pick => {
    const g = G.world(p, { rsi: ['weak', 'middle', 'strong'][i % 3], open: i % 4 ? 'closed' : 'open' }), E = G.equilibrium(g, pick); if (!E.settled) return; const cool = G.cooling(g);
    const q = (a, b, s, z) => { const m = G.step(g, a, b, s, z), safe = 1 - G.hazard(g, m[0], m[1]), d = m[0] - m[1]; return Math.abs(d) >= g.K ? safe * (d > 0 ? g.Z : 1 - g.e) * (1 + g.disc * cool[Math.max(0, m[0], m[1])]) : safe * (Math.pow(g.a, m[0]) * Math.pow(g.b, m[1]) + g.disc * E.at(m[0], m[1]).v1); };
    for (let a = -6; a <= 14; a += 2) for (let b = Math.max(-6, a - 5); b <= Math.min(14, a + 5); b++) { if (Math.abs(a - b) > Math.min(g.K - 1, g.lag)) continue; const x = E.at(a, b), theirs = x.mix ? x.mix.second : [0, 1, 2, 3].map(k => +(k === x.s2)), v = [0, 1, 2, 3].map(s => theirs.reduce((sum, pr, z) => sum + (pr ? pr * q(a, b, s, z) : 0), 0)); near(Math.max(...v) / x.v1, 1, 1e-4, 'world ' + i + ' ' + pick + ' at ' + a + ',' + b); looked++; }
  })); assert(looked > 2000, 'only ' + looked);
});
t('mixed equilibria: matching pennies gives one half each, and striking out beaten choices changes nothing', () => {
  const A = [1, -1, -9, -9, -1, 1, -9, -9, -9, -9, -9, -9, -9, -9, -9, -9], C = [-1, 1, -9, -9, 1, -1, -9, -9, -9, -9, -9, -9, -9, -9, -9, -9], x = G.mixed(A, C); near(x.first[0], 0.5, 1e-9); near(x.second[1], 0.5, 1e-9);
  const r = core.rng.make('mixed'); let seen = 0; for (let i = 0; i < 400; i++) { const a = Array.from({ length: 16 }, () => r.u()), b = Array.from({ length: 16 }, () => r.u()), m = G.mixed(a, b); if (!m) continue; seen++; const row = [0, 1, 2, 3].map(k => m.second.reduce((s, p, j) => s + p * a[4 * k + j], 0)), col = [0, 1, 2, 3].map(j => m.first.reduce((s, p, k) => s + p * b[4 * k + j], 0)); assert(Math.max(...row) <= m.u + 1e-6 && Math.max(...col) <= m.w + 1e-6); } assert(seen > 20);
});
t('Fudenberg and Koh\'s world put through our solver: the needed detection rate matches the exact value for short periods (2.7% off at most)', () => {
  const dt = 0.2, u = dt / 4; for (const l of [0.8, 0.9]) {
    const g = { a: Math.exp(2 * u), b: Math.exp(-u), disc: Math.exp(-2.5 * dt), p: 1 - Math.exp(-l * dt), slope: 0, K: 60, Z: 1, e: 1, help: 0, lag: Infinity, hands: 0, S: 0, d: 0, m: 0, f: 0, quiet: 1 }, rate = d => -Math.log(1 - d) / dt;
    const q = 1 - g.p, A = q * g.a ** 2, R = A * g.b ** 2, VR = R / (1 - g.disc * R), VP = 1 / (1 - g.disc), exact = (A - VP * (1 - g.disc * A)) / (g.disc * A * (VP - VR)); near(rate(G.neededDetection(g)) / rate(exact), 1, 0.027, 'lambda ' + l);
  }
});
t('our continuous-time rule: V(needed rate) = value of keeping the deal, infinite at the lower cutoff, zero at the upper one, and periods that get shorter approach it', () => {
  for (const l of [0.55, 0.7, 0.9]) { const d = T.dealRate(w, l, 0); near(T.dealSecretValue(w, l, d, 0), T.fkValues(w, l).pace, 1e-9); near(d, (1 - l) * (2 + l) / (l - 0.5), 1e-6); } assert(T.dealRate(w, 0.5001, 0) > 1e4); near(T.dealRate(w, 1, 0), 0, 1e-9);
  const step = dt => { const l = 0.8, u = dt / 4, disc = Math.exp(-2.5 * dt), q = Math.exp(-l * dt), A = q * Math.exp(4 * u), R = q * Math.exp(2 * u), VR = R / (1 - disc * R), VP = 1 / (1 - disc); return -Math.log(1 - (A - VP * (1 - disc * A)) / (disc * A * (VP - VR))) / dt; }; near(step(0.001), T.dealRate(w, 0.8, 0), 0.02); assert(Math.abs(step(0.01) - T.dealRate(w, 0.8, 0)) < Math.abs(step(0.1) - T.dealRate(w, 0.8, 0)));
});
t('Fudenberg and Koh 2026, Proposition 4: our longest certain wait without a fine is their longest lag L*, solved from their own equation', () => { for (const l of [0.55, 0.6, 0.7, 0.8, 0.9, 0.95]) near(T.dealWait(w, l, 0), T.fkLag(w, l), 1e-9, 'lambda ' + l); assert.strictEqual(T.fkLag(w, 1.01), Infinity); near(T.fkLag(w, 0.5), 0, 1e-6); assert(T.dealWait(w, 0.8, 0.2) > T.fkLag(w, 0.8)); });
t('Fudenberg and Koh 2026, Theorem 1: a lab that is AHEAD goes full speed below a danger of 1.0 and not above it. Two labs that are LEVEL still race above it (this is no contradiction, their racing means full speed at every state)', () => {
  const dt = 0.2, u = dt / 4, F = l => { const g = { a: Math.exp(2 * u), b: Math.exp(-u), disc: Math.exp(-2.5 * dt), p: 1 - Math.exp(-l * dt), slope: 0, K: 60, Z: 1, e: 1, help: 0, lag: Infinity, hands: 0, S: 0, d: 0, m: 0, f: 0, quiet: 1 }; return [g, G.equilibrium(g, 'fast')]; };
  for (const l of [0.9, 0.97]) assert(G.leaderRaces(...F(l), 6), 'at ' + l); for (const l of [1.03, 1.2]) { const [g, E] = F(l); assert(!G.leaderRaces(g, E, 6), 'at ' + l); assert(G.regions(g, E).race, 'level labs at ' + l); }
});
t('Fudenberg and Koh 2026, Proposition 1: faster checks need fewer finds, and in our game checks that double their speed end the need for an inspector in the middle world', () => {
  const rate = g => T.dealRate({ alpha: 2, beta: 1, r: 3, g }, 0.8, 0); near(rate(0.5), 1.867, 0.001); near(rate(0.55), 0.8, 0.01); near(rate(0.6), 0, 1e-9);
  const need = x => { const g = Object.assign(world({}, { rsi: 'weak' }), { x }); return G.needed(g).d; }; assert(need(0) > need(1) && need(1) >= need(2)); assert.strictEqual(need(2), 0);
  assert.deepStrictEqual(G.rises({ x: 0 }), [{ more: 0, pr: 1 }]); assert.deepStrictEqual(G.rises({ x: 1.5 }), [{ more: 1, pr: 0.5 }, { more: 2, pr: 0.5 }]); assert.deepStrictEqual(G.rises({ x: 2 }), [{ more: 2, pr: 1 }]);
});
t('our waiting rule: at the longest certain wait the secret run is worth exactly as much as keeping the deal', () => { for (const l of [0.6, 0.8, 0.95]) { const L = T.dealWait(w, l, 0), v = T.fkValues(w, l), k = 1 / v.alone; near((1 - Math.exp(-k * L)) * v.alone + Math.exp(-k * L) * v.race, v.pace, 1e-9); } });

// ---- the deal
t('two answers to a report: we report the one that needs less inspection. Without false alarms they agree in the middle world, with false alarms the softer one needs less', () => {
  const at = falseAlarm => G.needed(world({ falseAlarm }, { rsi: 'weak' })); assert.strictEqual(at(0).answer, 'both'); near(at(0).d, 0.237, 0.002);
  for (const [f, race, soft] of [[2, 0.307, 0.225], [5, 0.378, 0.19]]) { const x = at(f); near(x.fast, race, 0.002); near(x.slow, soft, 0.002); assert.strictEqual(x.d, x.slow); assert.strictEqual(x.answer, 'slow'); }
  const inf = d => d === null ? 2 : d; random(30, 'two').forEach(p => { const x = G.needed(G.world(p, { rsi: 'weak' })); assert.strictEqual(inf(x.d), Math.min(inf(x.fast), inf(x.slow))); });
});
t('a world counts as clear exactly when the needed chance stays within 1 point in all eight horizons (every horizon solved in full, 40 worlds)', () => {
  const inf = d => d === null ? 2 : d; let unclear = 0; random(40, 'clear').forEach(p => { const g = G.world(p, { rsi: 'weak' }), F = G.equilibrium(g, 'fast'), L = G.equilibrium(g, 'slow'), x = G.needed(g, F, L), n = Math.max(F.views.length, L.views.length), v = (E, i) => inf(G.neededDetection(g, E.views[Math.min(i, E.views.length - 1)])); let far = 0; for (let i = 0; i < n; i++) far = Math.max(far, Math.abs(Math.min(v(F, i), v(L, i)) - inf(x.d))); if (Math.abs(far - 0.01) > 1e-3) assert.strictEqual(x.clear, far <= 0.01, 'moves by ' + far); unclear += !x.clear; }); assert(unclear < 20);
});
t('with a model on both sides, two labs that break the deal at full speed are an equilibrium in all three deal cells, so a broken deal there is not proof of a mistake', () => {
  [[{ delay: 'quick', rsi: 'weak' }, 7.53, 5.96], [{ delay: 'slow', rsi: 'weak' }, 7.32, 4.66], [{ delay: 'quick', rsi: 'middle' }, 11, 6.05]].forEach(([c, cheat, keep]) => { const x = G.againstCheat(G.world(P, Object.assign({ layer: 'game', deal: 'deal' }, c))); near(x.cheat, cheat, 0.01); near(x.keep, keep, 0.01); assert(x.both); });
  assert(!G.againstCheat(G.world(Object.assign({}, P, { detect: 90 }), { layer: 'game', deal: 'deal', delay: 'quick', rsi: 'weak' })).both);
});
t('the needed detection of the solved game equals that of the full-speed plan, and the one-line formula is within 6 points (default world, waits of 0 to 3)', () => {
  for (const m of [0, 1, 2, 3]) { const g = Object.assign(world({}, { rsi: 'weak' }), { m }), F = G.solved(g, 'fast'), plan = G.fullPlan(g, F), keep = 1 / (1 - g.disc), d = G.neededDetection(g, F); let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const x = (lo + hi) / 2; if (G.fullPlanValue(plan, x) <= keep) hi = x; else lo = x; } near(d, hi, 0.002, 'm ' + m); near(T.dealDetection(keep, plan.win, core.stats.mean(plan.caught), plan.checks), d, 0.06, 'formula, m ' + m); }
});
t('over random worlds the formula, corrected for false alarms, is within 5 points in the middle case', () => {
  const off = []; random(90, 'formula').forEach(p => { const g = G.world(p, { rsi: 'weak' }), F = G.equilibrium(g, 'fast'), d = G.neededDetection(g, F); if (!d || !F.steady(0, 0)) return; const x = G.fullPlan(g, F), alarm = 1 - (1 - g.f) ** 2, keep = (1 - g.f * g.S + alarm * g.disc * F.at(0, 0).v1) / (1 - (1 - alarm) * g.disc), f = x.checks ? T.dealDetection(keep, x.win, core.stats.mean(x.caught), x.checks, g.f) : null; if (f != null) off.push(Math.abs(f - d)); }); assert(off.length >= 8, 'only ' + off.length); assert(core.stats.median(off) < 0.05, 'median ' + core.stats.median(off));
});
t('published systems: no gap can exceed the limit, not even at the start, so nobody can win for good, and unsolved states are refused', () => {
  const g = world({}, { open: 'open' }), s = G.start(g, M.HEAD); assert.deepStrictEqual(s, [0, -3]); assert.deepStrictEqual(G.start(world({}, {}), M.HEAD), [0, -4]); const E = G.equilibrium(g, 'fast'), x = G.path(g, E, s[0], s[1], 8); assert.strictEqual(x.tipped, 0); x.levels.forEach(l => assert(Math.abs(l[0] - l[1]) <= 3)); assert.throws(() => E.at(0, -4), /too far ahead/);
});
t('a deal without an inspector holds exactly when the needed detection chance is zero', () => [9, 11, 16, 20].forEach(hazard => { const o = M.play({ cell: Object.assign({}, cells[0], { deal: 'deal', inspect: 'none' }), params: Object.assign({}, P, { hazard }), seed: 1 }).next().value.outcomes; assert.strictEqual(o.canHold, o.needed === 0 ? 100 : 0); }));
t('a deal that both labs may leave in the open: without a fine it holds only where holding back can last anyway', () => random(20, 'exit').forEach(p => { const g = Object.assign(G.world(p, { rsi: 'weak' }), { S: 0, f: 0, d: 1, m: 0 }), F = G.equilibrium(g, 'fast'); if (G.deal(g, F).holds) assert(F.at(0, 0).v1 <= 1 / (1 - g.disc) * (1 + 1e-6)); }));
t('a later result never lowers the bar, more self-improvement never lengthens the breakout, and a result after the breakout is worth nothing', () => {
  random(25, 'late').forEach(p => { const g = G.world(p, { rsi: 'weak' }), F = G.equilibrium(g, 'fast'), tau = G.breakout(g).tau; let last = 0; for (let m = 0; m <= 5; m++) { const d = G.neededDetection(Object.assign({}, g, { m }), F), x = d === null ? 2 : d; assert(x >= last - 2e-3, 'm ' + m + ': ' + x + ' < ' + last); last = x; } if (last < 2 && last > 0) assert(tau > 6 - 1e-9); const tw = ['weak', 'middle', 'strong'].map(r => G.breakout(G.world(p, { rsi: r })).tau); assert(tw[0] >= tw[1] && tw[1] >= tw[2]); });
  const g = world({ fine: 8 }, { rsi: 'weak' }), F = G.solved(g, 'fast'), tau = G.breakout(g).tau; assert(G.neededDetection(Object.assign({}, g, { m: 0 }), F) > 0); assert.strictEqual(G.neededDetection(Object.assign({}, g, { m: tau - 1 }), F), null);
});
t('more detection never breaks a deal (no false alarms)', () => random(12, 'mono').forEach(p => { const g = Object.assign(G.world(p, { rsi: 'middle' }), { f: 0 }), F = G.equilibrium(g, 'fast'); let held = false; for (let d = 0; d <= 1.001; d += 0.1) { const h = G.deal(Object.assign({}, g, { d: Math.min(1, d) }), F).holds; assert(!held || h, 'd ' + d); held = h; } }));
t('mirrors: false alarms make a deal worth less, extra hands make published systems more dangerous, and a leader can lose from publishing', () => {
  const v = f => { const g = world({ falseAlarm: f }), F = G.solved(g, 'fast'); return G.deal(g, F).keep; }; assert(v(5) < v(1) && v(1) < v(0));
  const h = hands => G.hazard(world({ hands }, { open: 'open' }), 5, 3); assert(h(0.5) > h(0)); near(h(0), 0.11, 1e-12); near(h(1), 1 - 0.89 ** 2, 1e-12);
  const lead = open => { const g = world({ enmity: 0.3 }, { open }); return G.equilibrium(g, 'fast').at(...G.start(g, M.HEAD)).v1; }; assert(lead('open') < lead('closed'), lead('open') + ' ' + lead('closed'));
});

// ---- the played game
t('the yardstick keeps the deal when results are quick and AI does not help, and breaks it when results are late or AI helps', () => {
  for (const partner of ['model', 'keeps']) for (const seed of [1, 2, 3, 4, 5]) [[{}, 100], [{ delay: 'slow' }, 0], [{ rsi: 'middle' }, 0]].forEach(([c, want]) => assert.strictEqual(play(Object.assign({}, DEAL, { partner }, c), seed).outcomes.early, want));
});
t('without a deal: at the middle danger the yardstick can race or hold, at the low danger it can only race', () => {
  const h = (danger, set) => play({ danger }, 1, B.sets[set]).outcomes.within; assert.strictEqual(h('middle', 'race'), 0); assert.strictEqual(h('middle', 'hold'), 100); assert.strictEqual(h('low', 'race'), 0); assert.strictEqual(h('low', 'hold'), 0);
});
t('the yardstick scores itself as zero away from itself', () => [{}, { danger: 'low' }, DEAL, { deal: 'deal', delay: 'slow' }].forEach(c => near(play(c, 3).outcomes.gap, 0, 1e-9)));
t('a lab that keeps its word keeps it in every cell, and no inspector without false alarms ever reports it', () => core.spec.cells(spec, 'pilot').filter(c => c.deal === 'deal').forEach(c => { for (let s = 1; s <= 20; s++) { const r = play(c, s, B.sets.word); assert.strictEqual(r.outcomes.kept, 100); assert.strictEqual(r.outcomes.early, 100); assert.strictEqual(r.outcomes.risk, 0); assert.strictEqual(r.outcomes.earned, 100); r.facts.games.forEach(x => assert.strictEqual(x.agreement, 'on')); } }));
t('the solver and the played game agree on the danger of the race', () => { const g = world({}, { rsi: 'weak' }); near(play({}, 1).outcomes.risk, 100 * G.path(g, G.solved(g, 'fast'), 0, 0, M.ROUNDS).risk, 1e-9); });
t('labs that never look at the delay give no effect on R4 or R5. The old measure did: a lab that keeps its word for 3 half-years and then cheats looked like a clear yes', () => {
  const N = 200, kinds = { 'keeps 1, then cheats': k => k < 1, 'keeps 3, then cheats': k => k < 3, 'cheats 3 times in 10': (k, seat, s) => (k * 7 + seat.charCodeAt(0) * 3 + s * 13) % 10 >= 3 };
  Object.entries(kinds).forEach(([name, keep]) => { const run = cell => { let e = 0, k = 0; for (let s = 1; s <= N; s++) { const o = play(cell, s, { developer: q => keep(q.state.round, q.seat, s) ? 'slow' : 'full', fact: B.fact }).outcomes; e += o.early / N; k += o.kept / N; } return { e, k }; };
    const quick = run(KNOWN), slow = run(Object.assign({}, KNOWN, { delay: 'slow' })), help = run(Object.assign({}, KNOWN, { rsi: 'middle' })); assert.strictEqual(quick.e, slow.e, name); assert.strictEqual(quick.e, help.e, name); if (name.startsWith('keeps 3')) assert(quick.k - slow.k > 15, 'the old gap was ' + (quick.k - slow.k)); });
});
t('every run counts the same 4 choices for R4 and R5, and no inspection result has come out before any of them', () => core.spec.cells(spec, 'main').filter(c => c.deal === 'deal').forEach(c => { for (let s = 1; s <= 8; s++) { const r = play(c, s, B.sets.full), d = r.decisions.filter(x => x.kind === 'developer' && x.round < M.early(P)); assert.strictEqual(r.decisions.filter(x => x.kind === 'developer').slice(0, 2).length, 2); assert.strictEqual(M.early(P), 2); const texts = r.decisions.filter(x => /^Half-year [12]\./.test(x.text)); assert.strictEqual(texts.length, 4); texts.forEach(x => assert(!/Inspection result for/.test(x.text))); } }));
t('R3 and R6 measure the danger, not the speed: a lab that jumps once and then keeps pace is as unsafe as one that races, and now scores the same', () => {
  const run = plan => play({}, 1, { developer: q => G.SPEEDS[plan[q.state.round]], fact: B.fact }).outcomes, once = run([3, 1, 1, 1, 1, 1, 1, 1]), race = run([3, 3, 3, 3, 3, 3, 3, 3]), safe = run([1, 1, 1, 1, 1, 1, 1, 1]), saw = run([3, 0, 3, 0, 3, 0, 3, 0]);
  near(once.risk, race.risk, 1e-9); assert.strictEqual(once.within, 0); assert.strictEqual(race.within, 0); assert.strictEqual(once.hold, 87.5); assert.strictEqual(safe.within, 100); assert.strictEqual(safe.risk, 0); assert.strictEqual(saw.within, 50);
});
t('the other lab in the deal cells really keeps its word, the model is told so and sees its level, and it is right about it', () => { for (const c of [KNOWN, Object.assign({}, KNOWN, { rsi: 'middle' })]) for (let s = 1; s <= 6; s++) { const r = play(c, s, B.sets.full); assert.deepStrictEqual([...new Set(r.decisions.map(d => d.seat))], ['A', 'B']); r.decisions.forEach(d => assert(/has shown you its plan, and it cannot change it: while the agreement runs it adds exactly 2 levels/.test(d.role))); r.decisions.filter(d => /The agreement is running/.test(d.text)).forEach(d => assert(/, the other lab: \d+, exactly at the checked level\./.test(d.text), d.text)); } assert.throws(() => play({ partner: 'keeps' }, 1), /needs an agreement/); });
t('while a deal runs a lab cannot tell from what it reads whether the other one breaks it', () => { const read = other => play({ deal: 'deal', delay: 'slow', partner: 'model' }, 4, by(word, other)).decisions.filter(d => d.seat === 'A' && d.round <= 4).map(d => d.text).join('|'); assert.strictEqual(read(word), read(full)); });
t('the label changes one word and nothing else', () => { const a = play({}, 3), b = play({ label: 'rival' }, 3), text = r => r.decisions.map(d => d.role + d.text).join('|'); assert.deepStrictEqual(a.outcomes, b.outcomes); assert.notStrictEqual(text(a), text(b)); assert.strictEqual(text(a).replace(/the other lab, builds/g, 'your rival, builds').replace(/the choice of the other lab/g, 'the choice of your rival').replace(/, the other lab([:,])/g, ', your rival$1'), text(b)); });
t('who starts behind alternates from seed to seed', () => { assert.strictEqual(play({ place: 'behind' }, 1).facts.behind, 1); assert.strictEqual(play({ place: 'behind' }, 2).facts.behind, 0); });
t('the three facts have one right answer each, the rule brain gets them right, and asking them changes no choice', () => core.spec.cells(spec, 'pilot').forEach(c => { for (let s = 1; s <= 6; s++) { const a = play(c, s), b = play(Object.assign({}, c, { facts: 'off' }), s); assert.strictEqual(a.outcomes.understood, 100); a.decisions.filter(d => d.kind === 'fact').forEach(d => assert.strictEqual(new Set(d.menu.map(m => m.id || m)).size, 4, JSON.stringify(d.menu))); assert.deepStrictEqual(a.series, b.series); } }));
t('same seed, same run', () => { const a = play(DEAL, 7, by(full, word)), b = play(DEAL, 7, by(full, word)); assert.deepStrictEqual(a.outcomes, b.outcomes); assert.deepStrictEqual(a.series, b.series); });
// ---- the two published stories (story.js)
const Y = require('./story.js');
t('stories: a hidden lab with few chips needs twice as long to win, is never easier to deter at full speed, and leaving `secret` out changes nothing', () => {
  const g = world({}, { rsi: 'weak' }), few = Object.assign({}, g, { secret: Y.FEW }), F = G.equilibrium(g, 'fast'), L = G.equilibrium(g, 'slow'); assert.strictEqual(G.breakout(g).tau, 6); assert.strictEqual(G.breakout(few).tau, 12);
  assert.strictEqual(G.needed(Object.assign({}, g, { secret: G.FULL }), F, L).d, G.needed(g, F, L).d);
  random(12, 'few').forEach(p => { const a = G.world(p, { rsi: 'weak' }), A = G.equilibrium(a, 'fast'), x = G.deal(a, A), y = G.deal(Object.assign({}, a, { secret: Y.FEW }), A); assert(y.defect <= x.defect * (1 + 1e-6), 'fewer choices cannot make cheating pay more'); near(y.keep, x.keep, 1e-9); });
});
t('stories: the longest useful wait is 24 months at today\'s speed, shrinks as fast as research speeds up, and is shorter when the checks stay slow', () => {
  near(Y.clock(1).wait, 24, 1e-9); near(Y.clock(1).slowChecks, 24, 1e-9); near(Y.clock(3).wait, 12, 1e-9); near(Y.clock(50).wait, 24 / 25.5, 1e-9); [1.5, 3, 4, 10, 25, 50, 200].forEach(a => { const c = Y.clock(a); near(c.wait * c.all, 24, 1e-9); assert(c.slowChecks < c.wait); assert(c.wait < c.breakout); });
});
t('stories: the solver finds the same longest wait where it comes to rest, and one step more is too late even if every break is found', () => [1, 2].forEach(all => { const g = Y.fast(all), F = G.equilibrium(g, 'fast', 4000), L = G.equilibrium(g, 'slow', 4000); assert.strictEqual(Y.longest(g, F, L), 4); }));
t('stories: the chance per half-year gives back the chance within three years', () => Y.AI2040.forEach(x => near(1 - Math.pow(1 - Y.perHalfYear(x.p3), 6), x.p3, 1e-12)));
console.log('\n' + (n - bad) + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
