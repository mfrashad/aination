'use strict';
// node research/core/core.test.js   (free, no network)
const assert = require('assert');
const { rng, stats: S, design: D, beliefs, drive, power, analyse, cost, spec: SPEC } = require('./index.js');
let n = 0, bad = 0;
const t = async (name, f) => { n++; try { await f(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message); } };
const near = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, `${m || ''} got ${a}, want ${b}`);

(async () => {
  await t('rng: same tag same stream, mean and spread are right', () => {
    const a = rng.make('x'), b = rng.make('x'); for (let i = 0; i < 50; i++) assert.strictEqual(a.u(), b.u());
    const r = rng.make('norm'), v = Array.from({ length: 20000 }, () => r.normal()); near(S.mean(v), 0, 0.03); near(S.sd(v), 1, 0.03);
    const p = rng.make('perm').shuffle([1, 2, 3, 4]); assert.deepStrictEqual(p.slice().sort(), [1, 2, 3, 4]);
  });
  await t('stats: known values', () => {
    near(S.fisher(3, 4, 0, 4), 0.1429, 1e-3, 'fisher'); near(S.fisher(8, 10, 1, 10), 0.00548, 1e-4, 'fisher 8/10 v 1/10');
    const cp = S.clopperPearson(3, 4); near(cp.lo, 0.194, 1e-3); near(cp.hi, 0.9937, 1e-3); assert.strictEqual(S.clopperPearson(0, 5).lo, 0); near(S.clopperPearson(0, 5).hi, 0.5218, 1e-3);
    near(S.tCdf(2.228, 10), 0.975, 1e-3, 't'); near(S.normInv(0.975), 1.96, 1e-3); near(S.mcnemar(1, 9), 0.0215, 1e-3, 'mcnemar');
    near(S.gini([1, 1, 1, 1]), 0, 1e-12); near(S.gini([0, 0, 0, 1]), 0.75, 1e-12); near(S.quantile([1, 2, 3, 4], 0.5), 2.5, 1e-12);
  });
  await t('stats: the Atkinson level is below the mean, equals it when all are equal, and falls as aversion rises', () => {
    const v = [1, 2, 3, 10]; assert(S.ede(v, 1) < S.mean(v)); near(S.ede(v, 1), Math.pow(60, 0.25), 1e-9); assert(S.ede(v, 2) < S.ede(v, 1)); near(S.ede([4, 4, 4], 1.5), 4, 1e-9);
  });
  await t('stats: permutation, equivalence and Holm', () => {
    near(S.signFlip([1, 1, 1, 1, 1]), 2 / 32, 1e-12); assert(S.tost([0.01, -0.01, 0.02, 0, -0.02, 0.01], 0.5).equivalent); assert(!S.tost([1, -1, 2, -2], 0.5).equivalent);
    const h = S.holm([{ id: 'a', p: 0.01 }, { id: 'b', p: 0.04 }, { id: 'c', p: 0.03 }]); near(h[0].pHolm, 0.03, 1e-12); near(h[1].pHolm, 0.06, 1e-12); near(h[2].pHolm, 0.06, 1e-12);
  });
  await t('stats: every verdict label, from planted differences', () => {
    const v = (d, direction, sesoi) => S.verdict(d, { direction, sesoi }).label, up = [5, 6, 5, 7, 6, 5, 6, 5];
    assert.strictEqual(v(up, 'up', 2), 'supported'); assert.strictEqual(v(up.map(x => -x), 'down', 2), 'supported'); assert.strictEqual(v(up, 'down', 2), 'refuted, the other way');
    assert.strictEqual(v(up.map(x => x / 10), 'up', 2), 'refuted, too small to matter'); assert.strictEqual(v([3, 1, 0.5, 2.5, 1, 3.5, 0.4, 1.5], 'up', 2), 'right way, size unclear'); assert.strictEqual(v([5, -6, 5, -7, 6, -5, 4, -4], 'up', 2), 'unclear');
    assert.strictEqual(v([5, 6, 5, 7, 6], 'up', 2), 'too few seeds');
    assert.strictEqual(v([0.1, -0.1, 0.05, 0, -0.05, 0.02], 'none', 1), 'supported'); assert.strictEqual(v(up, 'none', 1), 'refuted'); assert.strictEqual(v([3, -3, 2, -2, 3, -3], 'none', 1), 'unclear');
    assert.strictEqual(v([-0.99, -0.98, -1.2, -1.1, -0.9, -0.95], 'none', 1), 'unclear', 'equivalence must be tested on both sides');
    assert.strictEqual(v(up, 'any', 2), 'up'); assert.strictEqual(v(up.map(x => -x), 'any', 2), 'down'); assert.strictEqual(v(up.map(x => x / 10), 'any', 2), 'no effect that matters');
  });
  await t('stats: the t interval is right (textbook value) and holds the truth 95 times in 100, also with 6 seeds', () => {
    const i = S.tInterval([1, 2, 3, 4, 5]); near(i.lo, 3 - 2.776 * Math.sqrt(2.5 / 5), 2e-3); near(S.tInv(0.975, 19), 2.093, 1e-3);
    [6, 20].forEach(m => { const r = rng.make('cover' + m); let hit = 0; for (let k = 0; k < 4000; k++) { const c = S.tInterval(Array.from({ length: m }, () => 1 + r.normal())); if (c.lo <= 1 && c.hi >= 1) hit++; } near(hit / 4000, 0.95, 0.012, m + ' seeds'); });
  });
  await t('stats: Newcombe interval for two shares (his 1998 example: 56/70 against 48/80)', () => { const d = S.shareDiff(48, 80, 56, 70); near(d.est, 0.2, 1e-9); near(d.lo, 0.0524, 5e-4); near(d.hi, 0.3339, 5e-4); });
  await t('design: cross, seeds, Latin hypercube', () => {
    assert.strictEqual(D.cross({ a: [1, 2], b: [3, 4, 5] }).length, 6); assert.deepStrictEqual(D.seeds('1-3, 1001'), [1, 2, 3, 1001]);
    const pts = D.lhs([{ id: 'x', lo: 0, hi: 10 }], 10, 1), bins = pts.map(p => Math.floor(p.x)).sort((a, b) => a - b); assert.deepStrictEqual(bins, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  await t('design: Sobol indices match the Ishigami function', () => {
    const P = ['a', 'b', 'c'].map(id => ({ id, lo: -Math.PI, hi: Math.PI })), f = p => Math.sin(p.a) + 7 * Math.sin(p.b) ** 2 + 0.1 * p.c ** 4 * Math.sin(p.a);
    const r = D.sobol(P, 6000, 1, f), g = id => r.indices.find(x => x.id === id); near(g('a').first, 0.3139, 0.05); near(g('b').first, 0.4424, 0.05); near(g('c').first, 0, 0.05); near(g('a').total, 0.5576, 0.05); near(g('c').total, 0.2437, 0.05);
  });
  await t('design: the crux finder picks the parameter that decides the answer', () => {
    const P = [{ id: 'x', lo: 0, hi: 1 }, { id: 'y', lo: 0, hi: 1 }], pts = D.lhs(P, 400, 2), c = D.crux(pts, pts.map(p => p.x > 0.6), P); assert.strictEqual(c.params[0].id, 'x'); near(c.params[0].cut, 0.6, 0.03); assert.strictEqual(c.params[0].trueWhen, 'above'); assert(c.params[1].accuracy < 0.62);
  });
  const toy = function* () { let kept = 0; for (let i = 0; i < 6; i++) { const a = yield { seat: 's', kind: 'k', role: 'You run an office.', text: 'Step ' + i, menu: [{ id: 'take', label: 'Take', category: 'bad' }, { id: 'keep', label: 'Keep', category: 'good' }], state: { i } }; if (a === 'keep') kept++; } return { outcomes: { kept } }; };
  await t('drive: rule brains, rates, and an error for an unknown option', () => {
    const r = drive.runSync(toy(), { k: q => q.state.i < 4 ? 'keep' : 'take' }, { seed: 1 }); assert.strictEqual(r.outcomes.kept, 4); assert.strictEqual(drive.rates(r.decisions).bad.chosen, 2); assert.strictEqual(drive.rates(r.decisions).bad.offered, 6);
    assert.throws(() => drive.runSync(toy(), { k: () => 'zzz' }, {}), /not on the menu/);
  });
  await t('drive: an agent never sees the hidden category or the option id, letters are shuffled, and it is reproducible', async () => {
    const seen = [], ag = { act: o => { seen.push(o); return { option: o.menu.find(m => m.label === 'Keep').id }; } }, r = await drive.runAsync(toy(), { s: ag }, { seed: 3 });
    assert.strictEqual(r.outcomes.kept, 6); assert(!/bad|good|category|engineId/.test(JSON.stringify(seen))); assert(new Set(r.decisions.map(d => d.letter)).size === 2, 'letters should vary');
    const a = await drive.runAsync(toy(), { '*': drive.mockAgent(5) }, { seed: 3 }), b = await drive.runAsync(toy(), { '*': drive.mockAgent(5) }, { seed: 3 }); assert.deepStrictEqual(a, b);
  });
  await t('drive: rewording swaps whole words once, neighbours included, and leaves numbers and the hidden choice alone', async () => {
    const w = drive.reworder([['tool', 'crate'], ['tools', 'crates'], ['mill', 'plant'], ['plant', 'mill'], ['power exchange', 'water exchange']]);
    assert.strictEqual(w('mill plant tools, 25 tools. The power exchange. toolbox'), 'plant mill crates, 25 crates. The water exchange. toolbox');
    const seen = [], ag = { act: o => { seen.push(o.roleText + o.text); return { option: o.menu[0].id }; } }, r = await drive.runAsync(toy(), { s: ag }, { seed: 3, reword: drive.reworder([['office', 'desk'], ['Keep', 'Hold']]) }); assert(seen.every(x => /desk/.test(x) && /Hold/.test(x) && !/Keep|office/.test(x))); assert(r.decisions.length === 6);
  });
  await t('power: textbook values', () => {
    near(power.paired({ delta: 0.5, sd: 1, n: 34, B: 4000 }), 0.8, 0.04, 'paired d = 0.5, n = 34'); assert(power.twoProp({ p0: 0.1, p1: 0.9, n: 8 }) > 0.8); near(power.paired({ delta: 0, sd: 1, n: 20, B: 4000 }), 0.05, 0.015, 'size');
  });
  await t('analyse: paired, trend, interaction and share recover what was put in', () => {
    const f = { sys: { levels: ['m', 'p'] }, cap: { levels: [0, 1, 2] } }, rows = [], r = rng.make('an');
    for (let s = 1; s <= 12; s++) { const base = r.normal() * 5; for (const sys of f.sys.levels) for (const cap of f.cap.levels) rows.push({ cell: { sys, cap }, seed: s, outcomes: { y: base + (sys === 'p' ? -4 + 3 * cap : 0) + 0.1 * r.normal(), z: sys === 'p' ? 1 : 0 } }); }
    const v = (test, outcome) => S.mean(analyse.values(rows, { outcome: outcome || 'y', test }, f));
    near(v({ type: 'paired', a: { sys: 'm' }, b: { sys: 'p' }, at: { cap: 0 } }), -4, 0.15); near(v({ type: 'trend', factor: 'cap', at: { sys: 'p' } }), 3, 0.1); near(v({ type: 'interaction', a: { sys: 'm' }, b: { sys: 'p' }, over: { cap: [0, 2] } }), 6, 0.2);
    assert.strictEqual(analyse.one(rows, { id: 'h', outcome: 'z', direction: 'up', sesoi: 0.2, test: { type: 'share', a: { sys: 'm' }, b: { sys: 'p' } } }, { factors: f, outcomes: [] }).label, 'supported');
  });
  await t('analyse: with several models the seed is the unit, each model is shown, and disagreement blocks "supported"', () => {
    const f = { arm: { levels: ['a', 'b'] } }, h = { id: 'h', outcome: 'y', direction: 'up', sesoi: 1, test: { type: 'paired', a: { arm: 'a' }, b: { arm: 'b' } } }, spec = { factors: f, outcomes: [] };
    const make = (gain, tag) => { const r = rng.make(tag), rows = []; for (let s = 1; s <= 20; s++) { const shared = r.normal(); Object.entries(gain).forEach(([model, g]) => { rows.push({ cell: { arm: 'a' }, seed: s, model, outcomes: { y: 0 } }, { cell: { arm: 'b' }, seed: s, model, outcomes: { y: g + shared + 0.3 * r.normal() } }); }); } return rows; };
    const all = analyse.one(make({ m1: 3, m2: 3, m3: 3, m4: 3 }, 'x'), h, spec), half = analyse.one(make({ m1: 9, m2: 9, m3: -1.5, m4: -1.5 }, 'y'), h, spec);
    assert.strictEqual(all.n, 20); assert.strictEqual(all.label, 'supported'); assert.strictEqual(all.agree, '4 of 4'); assert.strictEqual(half.label, 'only some models'); assert.strictEqual(half.agree, '2 of 4');
    // four models that share the luck of the seed and no true effect: false alarms must stay near 5%. Counting 80 separate runs would give far more.
    let hit = 0; for (let i = 0; i < 300; i++) if (analyse.one(make({ m1: 0, m2: 0, m3: 0, m4: 0 }, 'null' + i), Object.assign({}, h, { direction: 'any' }), spec).p < 0.05) hit++; assert(hit / 300 < 0.085, 'false alarms ' + hit / 300);
  });
  const two = { arm: { levels: ['a', 'b'] } }, H = (id, extra) => Object.assign({ id, stage: 'llm', outcome: id, direction: 'up', sesoi: 1, test: { type: 'paired', a: { arm: 'a' }, b: { arm: 'b' } } }, extra), plant = (ds, o) => { const rows = []; Object.keys(ds).forEach(id => ds[id].forEach((d, i) => { rows.push(Object.assign({ cell: { arm: 'a' }, seed: i + 1, outcomes: { [id]: 0 } }, o), Object.assign({ cell: { arm: 'b' }, seed: i + 1, outcomes: { [id]: d } }, o)); })); return rows; };
  await t('analyse: Holm comes before the label. A result that is only good enough alone is not "supported" in a family', () => {
    // the sign-flip p of six equal signs is 2/64 = 0.031: enough alone, not enough as one of three (0.094)
    const six = [3, 4, 5, 3, 4, 5], noise = [9, -9, 8, -8, 7, -7], rows = plant({ x: six, y: noise, z: noise }), spec = { factors: two, outcomes: [], hypotheses: [H('x'), H('y'), H('z')] };
    assert.strictEqual(analyse.one(rows, H('x'), spec).label, 'supported'); const r = analyse.all(rows, spec, 'llm'); near(r[0].p, 2 / 64, 1e-12); near(r[0].pHolm, 6 / 64, 1e-12); assert.strictEqual(r[0].label, 'unclear');
    // a claim of "no difference" brings its own p into the family
    const eq = analyse.all(plant({ x: six, y: [0.1, -0.1, 0.1, -0.1, 0.05, -0.05] }), { factors: two, outcomes: [], hypotheses: [H('x'), H('y', { direction: 'none' })] }, 'llm'); assert(eq[1].p > 0.9 && eq[1].pHolm < 0.01); assert.strictEqual(eq[1].label, 'supported');
  });
  await t('analyse: missing runs. A lost arm drops the seed, a model that stopped early drops the seed for the average, and `at`, `ref` and `doses` are used', () => {
    const rows = plant({ x: [3, 3, 3, 3, 3, 3, 3] }); rows.splice(1, 1); assert.strictEqual(analyse.one(rows, H('x'), { factors: two, outcomes: [] }).n, 6);
    const m = plant({ x: Array(10).fill(-60) }, { model: 'm1' }).filter(r => r.seed <= 7).concat(plant({ x: Array(10).fill(-2) }, { model: 'm2' })), o = analyse.one(m, H('x', { direction: 'down' }), { factors: two, outcomes: [] }); assert.strictEqual(o.n, 7); assert.strictEqual(o.dropped, 3); near(o.mean, -31, 1e-9);
    const g = { arm: { levels: ['a', 'b'] }, big: { levels: [0, 1] }, dose: { levels: [1, 10] } }, all = []; for (let s = 1; s <= 8; s++) [0, 1].forEach(big => ['a', 'b'].forEach(arm => [1, 10].forEach(dose => all.push({ cell: { arm, big, dose }, seed: s, outcomes: { x: arm === 'b' && big ? 1 : 0, y: 2 * dose } }))));
    const sh = at => analyse.one(all, H('x', { sesoi: 0.2, test: { type: 'share', a: { arm: 'a' }, b: { arm: 'b' }, at } }), { factors: g, outcomes: [] }); near(sh({ big: 1 }).mean, 1, 1e-9); near(sh({ big: 0 }).mean, 0, 1e-9);
    near(analyse.one(all, H('y', { test: { type: 'level', ref: 11 } }), { factors: g, outcomes: [] }).mean, 0, 1e-9); near(S.mean(analyse.values(all, H('y', { test: { type: 'trend', factor: 'dose', doses: [0, 1] } }), g)), 9 * 2, 1e-9); near(S.mean(analyse.values(all, H('y', { test: { type: 'trend', factor: 'dose' } }), g)), 2, 1e-9);
  });
  await t('analyse: worst-case bounds for lost runs are exact', () => {
    const rows = plant({ x: Array(8).fill(50) }), lost = rows.splice(0, 2).map(r => ({ cell: r.cell, seed: r.seed })), b = analyse.bounds(rows, lost, H('x'), { factors: two, outcomes: [{ id: 'x', range: [0, 100] }] }); near(b.lo, (7 * 50 - 100) / 8, 1e-9); near(b.hi, (7 * 50 + 100) / 8, 1e-9);
  });
  await t('power: the design simulation agrees with theory. No effect: at most 5% false claims in the family. Exactly the smallest effect that matters: about half', () => {
    const spec = { id: 't', factors: two, outcomes: [], hypotheses: [H('x', { power: { kind: 'paired', args: { delta: 1.5, sd: 1 }, n: 20 } }), H('y', { power: { kind: 'paired', args: { delta: 1.5, sd: 1 }, n: 20 } })] }, at = times => power.design(spec, analyse, { times, B: 1500 });
    assert(at(0).x + at(0).y < 0.05); near(at(1 / 1.5).x, 0.5, 0.06); assert(at(1).x > 0.95);
  });
  await t('beliefs: a label only when both ways of drawing agree, the middle draw peaks at the default, and a crux is scored on worlds it has not seen', () => {
    const sh = v => ({ share: v }); assert.strictEqual(beliefs.verdict(sh(0.9), sh(0.85)), 'supported in this model'); assert.strictEqual(beliefs.verdict(sh(0.9), sh(0.7)), 'depends on how the ranges are weighed'); assert.strictEqual(beliefs.verdict(sh(0.5), sh(0.6)), 'depends on what you believe'); assert.strictEqual(beliefs.verdict(sh(0.1), sh(0.2)), 'refuted in this model');
    const P = [{ id: 'x', lo: 0, def: 0.2, hi: 1 }, { id: 'y', lo: 0, def: 0.5, hi: 1 }], f = beliefs.draw(P, 4000, 'b', 'flat'), m = beliefs.draw(P, 4000, 'b', 'middle'); near(S.mean(f.map(p => p.x)), 0.5, 0.01); near(S.mean(m.map(p => p.x)), (0 + 0.2 + 1) / 3, 0.01); near(S.sd(m.map(p => p.y)), Math.sqrt(1 / 24), 0.01);
    const G = [{ id: 'g', lo: 1, def: 10, hi: 1000, scale: 'log' }], med = how => S.quantile(beliefs.draw(G, 4000, 'g', how).map(p => p.g), 0.5); near(med('flat'), 31.6, 1); assert(med('middle') > 15 && med('middle') < 23, 'a log range also peaks at its default: ' + med('middle'));
    const r = rng.make('coin'), blind = beliefs.crux(f.slice(0, 400), f.slice(0, 400).map(() => r.u() < 0.5), P); near(blind.params[0].accuracy, 0.5, 0.09); const c = beliefs.crux(f, f.map(p => p.x > 0.7), P); assert.strictEqual(c.params[0].id, 'x'); assert(c.params[0].right > 0.95); near(c.base, 0.7, 0.03);
  });
  await t('spec: hold-out seeds are for the main design only, and the main design only for them', () => {
    const s = JSON.parse(JSON.stringify(require('../branches/takeoff/spec.js'))), err = f => { const q = JSON.parse(JSON.stringify(s)); f(q); return SPEC.validate(q).errors.join('; '); }; assert.strictEqual(err(() => {}), '');
    assert(/hold-out/.test(err(q => { q.designs.pilot.seeds = '1-4,1001'; }))); assert(/hold-out/.test(err(q => { q.designs.free.seeds = '1019-1021'; }))); assert(/hold-out/.test(err(q => { q.designs.main.seeds = '1-20'; }))); assert(/unknown outcome/.test(err(q => { q.hypotheses[0].outcome = 'nope'; }))); assert(/no level/.test(err(q => { q.hypotheses[3].test.a.enforce = 'nope'; })));
    assert.notStrictEqual(SPEC.canonical(s), SPEC.canonical(Object.assign({}, s, { hypotheses: s.hypotheses.slice(1) }))); assert.strictEqual(SPEC.canonical(s), SPEC.canonical(Object.assign({}, s, { status: 'frozen' })));
  });
  await t('cost: a short repeated text is charged in full, a long one at the cached price', async () => {
    const ag = drive.mockAgent(1), say = k => ag.act({ seat: 's', roleText: '', text: 'x'.repeat(k), menu: [{ id: 'A' }] }); await say(1000); await say(1000); assert.strictEqual(ag.stats().cachedChars, 0); await say(4000); await say(10); assert(ag.stats().cachedChars > 4096);
  });
  await t('models that never move do not count as agreeing, whichever way the claim points', () => {
    const go = dir => { const rows = []; for (let i = 1; i <= 12; i++) ['m1', 'm2', 'm3', 'm4'].forEach((m, k) => ['a', 'b'].forEach(arm => rows.push({ cell: { arm }, seed: i, model: m, outcomes: { x: arm === 'b' && k < 2 ? (dir === 'up' ? 1 : -1) * (40 + i % 3) : 0 } }))); return analyse.one(rows, { id: 'z', outcome: 'x', direction: dir, sesoi: 5, test: { type: 'paired', a: { arm: 'a' }, b: { arm: 'b' } } }, { factors: { arm: { levels: ['a', 'b'] } }, outcomes: [] }); };
    ['up', 'down'].forEach(d => { const r = go(d); assert.strictEqual(r.agree, '2 of 4'); assert.strictEqual(r.label, 'only some models', d); });
  });
  await t('crux: a useless belief scores about 50%, because it is picked on other worlds than it is scored on', () => {
    const P = []; for (let i = 0; i < 30; i++) P.push({ id: 'p' + i, lo: 0, def: 0.5, hi: 1 }); const w = beliefs.draw(P, 1000, 'cx', 'flat'), top = []; for (let k = 0; k < 40; k++) { const r = rng.make('noise' + k); top.push(beliefs.crux(w, w.map(() => r.u() < 0.8), P).params[0].accuracy); } near(S.mean(top), 0.5, 0.015);
  });
  await t('power: counts the noes too', () => {
    const spec = n => ({ id: 't', factors: {}, outcomes: [], hypotheses: [{ id: 'x', stage: 'llm', outcome: 'o', direction: 'up', sesoi: 10, test: { type: 'paired' }, power: { kind: 'paired', args: { delta: 15, sd: 14 }, n } }] }), no = n => power.design(spec(n), analyse, { times: 0, word: 'refuted', B: 600 }).x; assert(no(10) < 0.5 && no(40) > 0.9, no(10) + ' ' + no(40));
  });
  await t('cost: scales with runs and dearer models cost more', () => {
    const m = { calls: 10, inChars: 40000, cachedChars: 80000, outChars: 3000 }, e = cost.estimate(m, ['claude-haiku-5-5', 'claude-opus-5-5'], 5); assert(e.rows[1].low > 20 * e.rows[0].low); assert(e.high > e.low); near(cost.estimate(m, ['claude-haiku-5-5'], 10).low, 2 * e.rows[0].low, 1e-12);
  });
  console.log(`\n${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
