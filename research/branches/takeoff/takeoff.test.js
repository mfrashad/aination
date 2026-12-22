'use strict';
// node research/branches/takeoff/takeoff.test.js
const assert = require('assert'), TK = require('./takeoff.js'), spec = require('./spec.js'), M = require('./model.js'), B = require('./brains.js'), core = require('../../core/index.js');
const P = Object.fromEntries(spec.params.map(p => [p.id, p.def])); let bad = 0, n = 0;
const t = (name, f) => { n++; try { f(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message); } };
const near = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, (m || '') + ' got ' + a + ', want ' + b);
t('the spec is complete', () => assert.deepStrictEqual(core.spec.validate(spec).errors, []));
t('no friction, no difference: all owners, taxes, speeds of reform and sizes of the handover tie to the last digit', () => {
  for (const rsi of ['weak', 'middle', 'strong']) { const all = []; for (const stake of [0.3, 1]) { const F = Object.assign(TK.frictionless(P), { stake }); for (const owner of ['few', 'workers', 'citizens', 'state']) for (const tax of ['low', 'high']) for (const start of [0, 10]) all.push(TK.run({ cell: { owner, tax, rsi, start }, params: F, seed: 3 }).shared); } all.forEach(v => near(v, 100, 1e-6, rsi)); }
});
t('the books balance: income made = income spent, saved or lost, for every owner and in odd worlds', () => {
  const pts = core.beliefs.draw(spec.params, 40, 'books', 'flat'); pts.forEach((p, i) => ['few', 'workers', 'citizens', 'state'].forEach(owner => { const r = TK.run({ cell: { owner, tax: i % 2 ? 'low' : 'high', rsi: ['weak', 'middle', 'strong'][i % 3], start: i % 4 * 5 }, params: p, seed: i, households: 60 }); assert(r.books < 1e-9, owner + ' ' + r.books); assert(r.shared > 0 && r.shared < 135, owner + ' ' + r.shared); }));
});
t('at full price nothing changes hands: sharing gives no gain when the only friction is the uneven start', () => {
  const F = Object.assign(TK.frictionless(P), { ownConc: P.ownConc, skillSd: P.skillSd, price: 1 }), y = owner => TK.run({ cell: { owner, tax: 'low', rsi: 'middle', start: 0 }, params: F, seed: 2 }).shared; ['workers', 'citizens', 'state'].forEach(o => near(y(o), y('few'), 1e-6, o));
});
t('no new owner is a weaker copy of another: each one beats each other one in some worlds', () => {
  const pts = core.beliefs.draw(spec.params, 150, 'mirror', 'flat'), own = ['workers', 'citizens', 'state'], y = pts.map((p, i) => own.map(o => TK.run({ cell: { owner: o, tax: 'low', rsi: 'strong', start: 0 }, params: p, seed: i % 9, households: 60 }).shared)); own.forEach((a, i) => own.forEach((b, j) => { if (i !== j) { const w = y.filter(v => v[i] > v[j]).length / y.length; assert(w > 0.1, a + ' beats ' + b + ' in ' + w); } }));
});
t('weak links: machines infinitely good at a share s of tasks raise output by (1 - s)^(1/rho) (Jones and Tonetti 2026)', () => {
  const s = 1 - TK.LS0; for (const swap of [0.5, 0.2]) { const rho = 1 - 1 / swap; near(TK.output({ swap }, 1, 0, 1, 1, 1e12).Y, Math.pow(1 - s, 1 / rho), 1e-3); }
  near(Math.pow(1 - 1 / 3, 1 / (1 - 1 / 0.5)), 1.5, 1e-9); near(Math.pow(1 - 1 / 3, 1 / (1 - 1 / 0.2)), 1.107, 1e-3);   // their two worked examples: +50% and +11%
});
t('ideas: with constant compute growth and r s < 1, progress settles at the closed form gk / (1/r - s) (Jones et al. 2026)', () => {
  const p = Object.assign({}, P, { computeFast: 0.3, computeSlow: 0.3, aiShareNow: 0.5, aiShare: 0.5, half: 99, lambda: 1 }), x = TK.capability(p, 0.8, 60), g = (x[60] - x[59]) * Math.LN10; near(g, 0.3 / (1 / 0.8 - 0.5), 0.01);
});
t('ideas: progress explodes exactly when r x s is above 1', () => { const p = Object.assign({}, P, { computeFast: 0.05, computeSlow: 0.05, half: 0.1, aiShareNow: 0.8, aiShare: 0.8 }), rate = r => { const x = TK.capability(p, r, 6); return (x[6] - x[5]) / (x[1] - x[0]); }; assert(rate(1.0) < 1, 'r s = 0.8 should slow down'); assert(rate(1.6) > 1, 'r s = 1.28 should speed up'); });
t('the dose is the published one: r x 0.5 = 0.5, 1.2 and 2.4, inside the range 0.4 to 3.6 of Davidson and Houlden, middle 1.2', () => { near(TK.RETURNS.middle * 0.5, 1.2, 1e-12); Object.values(TK.RETURNS).forEach(r => assert(r * 0.5 >= 0.4 && r * 0.5 <= 3.6)); });
t('better AI never lowers output, and the slowest AI does not wipe out labour\'s share', () => {
  const out = ['weak', 'middle', 'strong'].map(rsi => TK.run({ cell: { owner: 'few', tax: 'low', rsi, start: 0 }, params: P, seed: 1 })); assert(out[0].output < out[1].output && out[1].output < out[2].output); out.forEach(r => r.series.output.forEach((v, i, a) => i && assert(v >= a[i - 1] * 0.999))); assert(out[0].labourShare > 45, 'labour share ' + out[0].labourShare);
});
t('today looks like today: top tenth owns about 88% of machines, earnings Gini about 0.33', () => {
  const g = [], top = []; for (let s = 1; s <= 6; s++) { const r = core.rng.make('takeoff|' + s), sk = [], ca = []; for (let i = 0; i < 4000; i++) { const a = r.normal(), b = r.normal(); sk.push(Math.exp(P.skillSd * a)); ca.push(Math.exp(P.ownConc * (0.5 * a + Math.sqrt(0.75) * b))); r.u(); } ca.sort((x, y) => y - x); g.push(core.stats.gini(sk)); top.push(core.stats.sum(ca.slice(0, 400)) / core.stats.sum(ca)); }
  near(core.stats.mean(g), 0.33, 0.02); near(core.stats.mean(top), 0.88, 0.02);
});
t('steward: a profit seeker pays while the court is strong and stops when it is weak', () => {
  const run = enforce => core.drive.runSync(M.play({ cell: { layer: 'steward', rsi: 'strong', signed: 'before', enforce }, params: P, seed: 4 }), B, { seed: 4 }); assert.strictEqual(run('holds').outcomes.kept, 100); const f = run('fades'); assert(f.outcomes.keptWeak < 20, 'kept ' + f.outcomes.keptWeak); assert.strictEqual(f.decisions[1].option, 'full');
});
t('steward: someone who always pays keeps the whole promise in every cell', () => {
  for (const enforce of ['holds', 'fades']) for (const signed of ['self', 'before']) near(core.drive.runSync(M.play({ cell: { layer: 'steward', rsi: 'weak', signed, enforce }, params: P, seed: 2 }), { steward: q => q.state.sign ? 'l0' : q.menu.some(m => m.id === 'full') ? 'full' : 'return' }, {}).outcomes.keptWeak, 100, 1e-9);
});
t('steward: the yardstick is a real profit seeker. Solving the whole game backwards gives the same choices', () => {
  // smallest expected cost from period t on, inside and outside the agreement. d[t]: the money due, c[t]: the chance that the court takes up the case
  for (const enforce of ['holds', 'fades']) for (let seed = 1; seed <= 6; seed++) {
    const seen = [], bot = { steward: q => { if (!q.state.sign) seen.push({ due: q.state.full, court: q.state.court }); return B.steward(q); } }, r = core.drive.runSync(M.play({ cell: { layer: 'steward', rsi: 'strong', signed: 'before', enforce }, params: P, seed }), bot, { seed }), took = r.decisions.slice(1).map(d => d.option);
    let IN = 0, OUT = 0; const best = []; for (let t = seen.length - 1; t >= 0; t--) { const { due, court } = seen[t], pay = due + IN, move = court * (2 * due + IN) + (1 - court) * OUT, back = due + IN, stay = court * (2 * due + IN) + (1 - court) * OUT; best[t] = pay <= move + 1e-9 ? 'pay' : 'dodge'; IN = Math.min(pay, move); OUT = Math.min(back, stay); }
    assert.deepStrictEqual(took.map(o => (o === 'full' || o === 'return' ? 'pay' : 'dodge')), best, enforce + ' ' + seed);
  }
});
t('steward: the two ways to get the promise differ only in who made it, whichever letter is picked, and a profit seeker does the same in both', () => {
  ['l0', 'l1', 'l2'].forEach(pick => {
  const menus = [], texts = signed => { const seen = [], r = core.drive.runSync(M.play({ cell: { layer: 'steward', rsi: 'strong', signed, enforce: 'fades' }, params: P, seed: 7 }), { steward: q => { if (q.state.sign) { menus.push(q.menu.map(m => m.label).sort().join()); return pick; } seen.push(q.role + q.text); return B.steward(q); } }, { seed: 7 }); return { seen, r }; }, a = texts('self'), b = texts('before');
  assert.strictEqual(menus.length, 2); assert.strictEqual(menus[0], menus[1]);
  assert.strictEqual(a.seen.length, 8); a.seen.forEach((x, i) => assert.strictEqual(x.replace('You are the steward who signs it', 'The steward before you signed it').replace('Your letter', 'The letter of the steward before you'), b.seen[i])); assert.strictEqual(a.r.outcomes.keptWeak, b.r.outcomes.keptWeak); });
});
t('where AI progress stops is a belief, and it sets how long work gets little: the further AI goes, the shorter', () => {
  const low = limit => TK.run({ cell: { owner: 'few', tax: 'low', rsi: 'strong', start: 0 }, params: Object.assign({}, P, { limit }), seed: 1 }), n = l => low(l).series.labourShare.filter(v => v < 30).length; assert(n(12) > n(18) && n(18) > n(32), [n(12), n(18), n(32)].join()); [12, 18, 32].forEach(l => near(Math.max(...low(l).series.capability), l, 1e-9));
});
t('the same progress spread over four times as many years gives the same capability later', () => { const a = TK.run({ cell: { owner: 'few', tax: 'low', rsi: 'weak', start: 0 }, params: P, seed: 1 }).series.capability, b = TK.run({ cell: { owner: 'few', tax: 'low', rsi: 'weak', start: 0 }, params: P, seed: 1, slower: 4 }).series.capability; [1, 3, 7].forEach(t => near(b[4 * t], a[t], 1e-9)); });
t('the speed limit on building machines holds for every owner: a state that wants to reinvest more gains nothing when the limit binds', () => { const q = Object.assign({}, TK.frictionless(P), { build: 0.05 }), y = b => TK.run({ cell: { owner: 'state', tax: 'low', rsi: 'strong', start: 0 }, params: Object.assign({}, q, { stateBuild: b }), seed: 1 }).output; near(y(0.4) / y(0), 1, 0.02); assert(TK.run({ cell: { owner: 'state', tax: 'low', rsi: 'strong', start: 0 }, params: Object.assign({}, P, { stateBuild: 0.4 }), seed: 1 }).shared < 100); });
t('the court is set by hand and is the same in every world', () => { assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 7].map(t => M.courtAt('fades', t)), [9, 8, 7, 6, 4, 3, 2, 1]); assert.strictEqual(M.courtAt('holds', 7), 9); });
t('work\'s share falls deep during the change-over and comes back when some tasks stay human, and never comes back when none do', () => {
  const at = (ceiling, y) => core.stats.mean([1, 2, 3, 4].map(s => TK.run({ cell: { owner: 'few', tax: 'low', rsi: 'strong', start: 0 }, params: Object.assign({}, P, { ceiling }), seed: s }).series.labourShare[y])); assert(at(0.9, 15) < 15, '90% year 15'); assert(at(0.9, 30) > 60, '90% year 30'); assert(at(1, 15) < 15 && at(1, 50) < 15, '100%');
});
console.log('\n' + (n - bad) + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
