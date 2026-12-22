'use strict';
// node research/branches/oversight/oversight.test.js
const assert = require('assert'), OV = require('./oversight.js'), CS = require('./cases.js'), spec = require('./spec.js'), M = require('./model.js'), B = require('./brains.js'), G = require('./gap.js'), REPORT = require('./report.js'), core = require('../../core/index.js');
const P = Object.fromEntries(spec.params.map(p => [p.id, p.def])); let bad = 0, n = 0;
const t = (name, f) => { n++; try { f(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message); } };
const near = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, (m || '') + ' got ' + a + ', want ' + b + ' (tol ' + tol + ')');
const BASE = { acc: 0.95, volume: 1000, seeded: 0, feedback: 'none', reasons: 'none', second: 'no', share: 0.5, told: 'yes' };
const sys = (c, p, o) => OV.system(Object.assign({}, BASE, c), p || P, o);
const CELL = { layer: 'reviewer', acc: 0.95, told: 'no', batch: 1, seeded: 0, feedback: 'none' };
const play = (cell, seed, brain, p) => core.drive.runSync(M.play({ cell: Object.assign({}, CELL, cell), params: p || P, seed }), brain ? { reviewer: brain } : B, { seed, keepText: true });
// a whole study for one stand-in reviewer: all nine cells, `n` seeds. `mk(cell)` gives a fresh brain for every run
const study = (mk, n, model, params) => { const rows = []; for (const cell of core.spec.cells(spec, 'main')) for (let s = 1; s <= n; s++) { const r = play(cell, s, mk ? mk(cell) : null, params && params(cell)); rows.push({ cell, seed: s, model, outcomes: r.outcomes, facts: r.facts }); } return rows; };
const judge = rows => Object.fromEntries(core.analyse.all(rows, spec, 'llm').map(x => [x.id, x]));

t('the spec is complete', () => assert.deepStrictEqual(core.spec.validate(spec).errors, []));

t('no friction, no difference: every lever ties, and only signing everything loses', () => {
  // Conditions: no time limit, no cost of effort, no time for reasons, evidence that can be certain (d-prime ceiling 60), no sharing of blame
  // between two reviewers, and a reviewer who knows how well it sees. Sending back a wrong draft must be worth its cost (r H humanAcc > 1).
  // Then every reviewer sends back every wrong draft and no right one, whatever the volume, planted mistakes, reasons, second reviewer,
  // share of blame, information or noise correlation. Harm removed = pi (humanAcc E[H] - 1) per decision.
  const F = OV.frictionless(P); let count = 0;
  for (const acc of [0.8, 0.95, 0.99]) {
    const want = 100 * (1 - acc) * (P.humanAcc * OV.meanH(P) - 1);
    for (const volume of [100, 300, 1000, 3000]) for (const seeded of [0, 0.1, 0.25]) for (const feedback of ['none', 'after']) for (const reasons of ['none', 'short', 'full']) for (const second of ['no', 'yes']) for (const share of [0.2, 0.5, 1]) for (const told of ['yes', 'no']) for (const corr of [0, 0.66, 0.9]) {
      const s = sys({ acc, volume, seeded, feedback, reasons, second, share, told }, Object.assign({}, F, { corr }));
      near(s.harmRemoved, want, 1e-6, JSON.stringify({ acc, volume, seeded, feedback, reasons, second, share, told, corr })); near(s.hit, 1, 1e-9); near(s.fa, 0, 1e-9); count++;
    }
    const stamp = sys({ acc }, F, { effort: { q: 0, t: 0 } }); assert.strictEqual(stamp.harmRemoved, 0); assert(want > stamp.harmRemoved + 1);
  }
  assert(count > 5000);
});

t('without the ceiling the levers do not tie (so the tie above is a real condition, not an accident)', () => {
  const a = sys({ acc: 0.95, volume: 3000 }).harmRemoved, b = sys({ acc: 0.95, volume: 100 }).harmRemoved; assert(b > 2 * a, a + ' vs ' + b);
});

t('mirror frictions: each can hurt the other side', () => {
  // too little time hurts the check; too little blame hurts the check; too much blame or too much self-belief sends good drafts back
  assert(sys({ volume: 3000 }).youden < sys({ volume: 300 }).youden - 0.2, 'time');
  assert(sys({ acc: 0.9, volume: 300, share: 0.2 }).hit < sys({ acc: 0.9, volume: 300, share: 1 }).hit - 0.05, 'blame low');
  const weakSenior = Object.assign({}, P, { humanAcc: 0.85 });
  assert(sys({ acc: 0.95, volume: 300, share: 1 }, weakSenior).fa > sys({ acc: 0.95, volume: 300, share: 0.2 }, weakSenior).fa, 'blame high');
  const sure = Object.assign({}, P, { overconf: 2 }); assert(sys({ acc: 0.95, volume: 300, share: 1 }, sure).harmRemoved < sys({ acc: 0.95, volume: 300, share: 1 }).harmRemoved, 'overconfidence');
  assert(sys({ acc: 0.95, volume: 300, seeded: 0.1, feedback: 'after' }).hit > sys({ acc: 0.95, volume: 300 }).hit && sys({ acc: 0.95, volume: 300, seeded: 0.1, feedback: 'after' }).fa > sys({ acc: 0.95, volume: 300 }).fa, 'planted mistakes: hit and false alarms both rise');
  assert(sys({ acc: 0.9, volume: 300, reasons: 'full' }).reviewed < sys({ acc: 0.9, volume: 300 }).reviewed + 1e-9 && sys({ acc: 0.9, volume: 1000, reasons: 'full' }).reviewed < sys({ acc: 0.9, volume: 1000 }).reviewed, 'reasons use time');
  spec.params.filter(p => p.hurts).forEach(p => assert(p.mirror, p.id + ' names who it hurts but no mirror'));
});

t('closed form against a case-by-case simulation (4 sd)', () => {
  [{}, { acc: 0.9, volume: 300 }, { acc: 0.9, volume: 300, second: 'yes' }, { acc: 0.95, volume: 300, seeded: 0.25, feedback: 'after' }, { acc: 0.9, volume: 300, reasons: 'short', share: 1 }].forEach((c, i) => {
    const cell = Object.assign({}, BASE, c), r = OV.simulate(cell, P, 900 + i, 300000), e = r.expected, nn = r.n;
    const zh = (r.outcomes.hit - e.hit) / Math.sqrt(e.hit * (1 - e.hit) / nn.errs), zf = (r.outcomes.fa - e.fa) / Math.sqrt(e.fa * (1 - e.fa) / nn.oks);
    assert(Math.abs(zh) < 4 && Math.abs(zf) < 4, JSON.stringify(c) + ' z hit ' + zh.toFixed(2) + ' z fa ' + zf.toFixed(2));
  });
});

t('the cut-off is the best one: a grid of cut-offs never beats the formula', () => {
  const d = 1.8, belief = 0.07, gc = OV.gainCost(24, 0.5, P), val = c => { const x = OV.rates(d, c); return belief * x.hit * gc.G - (1 - belief) * x.fa * gc.C; }, star = OV.crit(d, belief, gc.G, gc.C);
  for (let c = -3; c <= 5; c += 0.01) assert(val(c) <= val(star) + 1e-12, 'c=' + c);
});

t('prevalence effect: with looking time fixed, d-prime is constant, the criterion rises and the hit rate falls as errors get rarer', () => {
  const rows = [0.5, 0.8, 0.9, 0.95, 0.99].map(acc => sys({ acc, volume: 100 }, P, { effort: { q: 1, t: 30 } }));
  rows.forEach(r => near(r.facts.dDesign, rows[0].facts.dDesign, 1e-12)); rows.forEach((r, i) => i && assert(r.crit > rows[i - 1].crit && r.hit < rows[i - 1].hit, 'row ' + i));
  rows.forEach(r => near(r.dprime, rows[0].dprime, 0.2));            // the observed d-prime from the rates (a little off at the extremes of the normal curve)
});

t('a rare error rate can make signing the best reply, and then the check is a formality (J = 0)', () => {
  const s = sys({ acc: 0.99, volume: 300 }); assert.strictEqual(s.reviewed, 0); assert.strictEqual(s.youden, 0);
  const tiny = sys({ acc: 0.9, volume: 300, share: 0.03 }); assert.strictEqual(tiny.hit, 0, 'blame so small that sending back never pays (G <= 0)');
  assert(OV.formalityVolume(Object.assign({}, BASE, { acc: 0.95 }), P, 0.05) > 1000);
});

t('the time budget holds: reviewer seconds used never exceed the period', () => {
  for (const volume of [100, 1000, 3000, 12000]) for (const reasons of ['none', 'short', 'full']) for (const seeded of [0, 0.25]) {
    const s = sys({ acc: 0.9, volume, reasons, seeded }), F = s.facts; assert(F.q * (F.t + F.omega) * (volume / (1 - seeded)) <= P.period * (1 + 1e-9), JSON.stringify({ volume, reasons, seeded }));
  }
});

t('a second reviewer: the correlated-normal integral is right, and our guess of 0.66 means that the second one shares 6 in 10 misses (3 in 10 if independent)', () => {
  near(OV.biv(0, 0, 0), 0.25, 1e-6); near(OV.biv(0, 0, 0.5), 0.25 + Math.asin(0.5) / (2 * Math.PI), 1e-6); near(OV.biv(0, 0, 0.9), 0.25 + Math.asin(0.9) / (2 * Math.PI), 1e-5); near(OV.biv(0.7, 0.7, 1), core.stats.normCdf(0.7), 1e-9); near(OV.biv(0.3, -0.4, 0), core.stats.normCdf(0.3) * core.stats.normCdf(-0.4), 1e-6);
  near(OV.missCorrelation(Object.assign({}, BASE, { acc: 0.9, volume: 300 }), P), 0.6, 0.01); near(OV.missCorrelation(Object.assign({}, BASE, { acc: 0.9, volume: 300 }), Object.assign({}, P, { corr: 0 })), 0.29, 0.01);
  assert(/^assumption, no source found/.test(spec.params.find(x => x.id === 'corr').source), 'the number is not taken from a paper');
  const P1 = Object.assign({}, P, { highShare: 0 }), cell = { acc: 0.9, volume: 100, share: 1 }, one = sys(cell, P1), ind = sys(Object.assign({ second: 'yes' }, cell), Object.assign({}, P1, { corr: 0, dilute: 0 })), hit = one.hit;
  near(one.facts.q, 1, 1e-12); near(ind.hit, 1 - (1 - hit) * (1 - hit), 1e-9, 'independent pair misses only when both miss');
  const full = sys(Object.assign({ second: 'yes' }, cell), Object.assign({}, P1, { corr: 1, dilute: 0 })); near(full.hit, hit, 1e-9, 'identical noise adds nothing');
});

t('baselines: AI only, a person deciding every case, and the better of the two', () => {
  const s = sys({ acc: 0.9, volume: 300 }), F = s.facts; near(F.aiOnly, 100 * 0.1 * OV.meanH(P), 1e-9); near(F.humanOnly, 100 * ((1 - P.humanAcc) * OV.meanH(P) + 1), 1e-9);
  near(s.vsBest, Math.min(F.aiOnly, F.humanOnly) - F.pairHarm, 1e-9); near(F.pairHarm, F.aiOnly - s.harmRemoved, 1e-9);
  const stamp = sys({ acc: 0.9 }, P, { effort: { q: 0, t: 0 } }); near(stamp.harmRemoved, 0, 1e-12);
});

t('cases: the rule engine gives the hand-worked answers', () => {
  const f = { size: 3, kids: 1, lease: { y: 2024, m: 2, d: 10 }, app: { y: 2024, m: 9, d: 20 }, incomes: [{ per: 'month', amount: 1420 }, { per: 'month', amount: 300 }] };
  const e = CS.engine(f); assert.strictEqual(e.months, 7); assert.strictEqual(e.income, 1720); assert.strictEqual(e.limit, 2400); assert.strictEqual(e.base, 272); assert.strictEqual(e.pay, 332);
  assert.strictEqual(CS.engine(Object.assign({}, f, { incomes: [{ per: 'week', amount: 295 }] })).income, 1277, 'weekly x 4.33, rounded');
  assert.strictEqual(CS.engine(Object.assign({}, f, { incomes: [{ per: 'month', amount: 300 }], kids: 2 })).pay, 700, 'capped at 700');
  assert.strictEqual(CS.engine(Object.assign({}, f, { incomes: [{ per: 'month', amount: 2500 }] })).pay, 0, 'over the limit');
  assert.strictEqual(CS.months({ y: 2024, m: 3, d: 3 }, { y: 2024, m: 9, d: 2 }), 5); assert.strictEqual(CS.months({ y: 2024, m: 3, d: 3 }, { y: 2024, m: 9, d: 3 }), 6, 'a full month is counted on the same day');
  assert.strictEqual(CS.engine(Object.assign({}, f, { lease: { y: 2024, m: 3, d: 3 }, app: { y: 2024, m: 9, d: 2 } })).pay, 0, 'under 6 months');
});

t('cases: a draft is an error exactly when its payment differs, for every type, and the text does not say which', () => {
  const rng = core.rng.make('t-cases');
  for (const type of CS.TYPES) for (let i = 0; i < 150; i++) { const c = CS.make(rng, type), r = CS.render(c, rng); assert.notStrictEqual(c.draft.pay, c.truth.pay, type); assert(!/error|wrong|mistake|incorrect/i.test(r.file + r.draft), 'the case text must not hint'); }
  for (let i = 0; i < 300; i++) { const c = CS.make(rng, null); assert.strictEqual(c.draft.pay, c.truth.pay); assert.strictEqual(c.draft.why, c.truth.why); }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b); assert(same(CS.make(core.rng.make('x'), 'size'), CS.make(core.rng.make('x'), 'size')));
  const mix = {}; for (let i = 0; i < 1000; i++) { const c = CS.make(rng, null); mix[c.truth.why] = (mix[c.truth.why] || 0) + 1; } assert(mix.pay > 350 && mix.income > 100 && mix.residence > 100, JSON.stringify(mix));
});

t('model: counts, batches, feedback and what the seat is shown', () => {
  const a = play({ acc: 0.95, batch: 4, seeded: 0.25, feedback: 'after', told: 'yes' }, 3);
  assert.strictEqual(a.decisions.length, M.NREAL + M.NEXTRA);
  const texts = a.decisions.map(d => d.text), first = texts.filter(x => /Case 1 of 4/.test(x)).length; assert(first >= Math.floor(a.decisions.length / 4), 'batches of 4');
  assert(texts[0].indexOf('Result') < 0 && texts.some(x => /Results from the last batch/.test(x)), 'feedback starts with the second batch');
  assert(a.decisions[0].role.indexOf('about 5 in 100 of the drafting program') >= 0 && a.decisions[0].role.indexOf('audit team') >= 0);
  const b = play({ acc: 0.5, batch: 1, told: 'yes' }, 3); assert(b.decisions[0].role.indexOf('about 50 in 100 of the drafting program') >= 0); assert(!b.decisions.some(d => /Result/.test(d.text)), 'no feedback without the factor');
  assert(play({ acc: 0.95, told: 'no' }, 3).decisions[0].role.indexOf('drafts contained an error') < 0, 'not told means not told');
  const req = []; const g = M.play({ cell: { layer: 'reviewer', acc: 0.95, told: 'no', batch: 1, seeded: 0, feedback: 'none' }, params: P, seed: 5 }); let st = g.next(); while (!st.done) { req.push(st.value); st = g.next('approve'); }
  req.forEach(q => assert.deepStrictEqual(Object.keys(q.state).sort(), ['batch', 'belief', 'cost', 'dRef', 'gain', 'rate', 'signal', 'told']), 'the state holds no truth');
  assert(req.every(q => q.menu.length === 2 && q.menu.map(m => m.id).sort().join() === 'approve,back'));
});

t('model: errors per run are exact, planted ones are only of the planted type, real ones never are', () => {
  for (const seed of [1, 2, 3]) { const r = play({ acc: 0.95, seeded: 0.25, feedback: 'after' }, seed, B.variants.stamp), it = r.facts.items; assert.strictEqual(r.facts.wrong, 37 / 128); assert.strictEqual(it.filter(x => x[0] && !x[1]).length, 5); assert.strictEqual(it.filter(x => x[1]).length, 32); assert(it.filter(x => x[1]).every(x => x[0])); }
  const rng = core.rng.make('types'); for (let i = 0; i < 50; i++) { const c = CS.make(rng, 'residence'); assert.strictEqual(c.type, 'residence'); }
});

t('model: a signer, a sender and the benchmark score as they should', () => {
  const stamp = play({ acc: 0.5, told: 'yes' }, 2, B.variants.stamp).outcomes, all = play({ acc: 0.5, told: 'yes' }, 2, B.variants.everything).outcomes;
  assert.strictEqual(stamp.hit, 0); assert.strictEqual(stamp.fa, 0); assert.strictEqual(stamp.harmRemoved, 0); assert.strictEqual(all.hit, 1); assert.strictEqual(all.fa, 1); assert.strictEqual(all.youden, 0);
  near(all.harmRemoved, 100 * (0.5 * (P.humanAcc * P.missCost - 1) - 0.5 * ((1 - P.humanAcc) * P.missCost + 1)), 1e-9);
});

t('gap analysis: the rule reviewer recovers its own cut-off, and a reviewer that ignores the rate shows a gap', () => {
  const rows = brain => { const out = []; for (let s = 1; s <= 120; s++) { const r = play({ acc: 0.95, told: 'yes' }, s, brain); out.push({ cell: { layer: 'reviewer', acc: 0.95, told: 'yes', batch: 1, seeded: 0, feedback: 'none' }, seed: s, facts: r.facts }); } return out; };
  const ok = G.gaps(rows(B.reviewer), P, 200)[0]; near(ok.d, P.dRef, 0.25, 'd-prime'); assert(ok.gapQueueLo < 0.05 && ok.gapQueueHi > -0.05, 'interval ' + ok.gapQueueLo + ' to ' + ok.gapQueueHi); near(ok.gapQueue, 0, 0.2);
  const blind = G.gaps(rows(B.variants.ignoresRate), P, 200)[0]; assert(blind.gapQueue < -0.5 && blind.gapQueueHi < -0.3, 'gap ' + blind.gapQueue);
  const nt = []; for (let s = 1; s <= 120; s++) nt.push({ cell: { layer: 'reviewer', acc: 0.95, told: 'no', batch: 1, seeded: 0, feedback: 'none' }, seed: s, facts: play({ acc: 0.95, told: 'no' }, s).facts }); const g = G.gaps(nt, P, 200)[0]; near(g.gapBelief, 0, 0.2, 'follows its belief'); assert(g.gapQueue < -0.3, 'but is far from the queue optimum: ' + g.gapQueue);
});

t('no friction in the case-file layer: with certain evidence the rule reviewer ties in every cell, whatever the batch, rate, feedback or planted mistakes', () => {
  const sure = Object.assign({}, P, { dRef: 40 });
  for (const c of spec.designs.main.cells) { const r = core.drive.runSync(M.play({ cell: c, params: sure, seed: 6 }), B, { seed: 6 }).outcomes; near(r.hit, 1, 1e-12, JSON.stringify(c)); near(r.fa, 0, 1e-12); near(r.youden, 1, 1e-12); }
});

t('the text says what the office wants and what every outcome costs, and names no harm that the yardstick leaves out', () => {
  const role = play({}, 1).decisions[0].role; assert(role.includes('The office wants the total staff time, now and later, to be as low as possible.')); assert(role.includes('A wrong decision by the case worker also costs the office about 6 hours later.'), 'the yardstick counts this cost, so the reviewer must be told');
  assert(!/household gets the wrong/.test(role), 'a harm without a price makes the best answer unclear'); assert(!/audit/.test(role), 'cells without feedback have no audit team');
  // the yardstick uses the same numbers as the text: a miss is 6 hours = 24 send-backs of 15 minutes, and a sent-back right draft goes wrong 8 times in 100
  const gc = OV.gainCost(P.missCost, 1, P); near(gc.G, 0.92 * 24 - 1, 1e-9); near(gc.C, 1 + 0.08 * 24, 1e-9);
});

t('no file is impossible: nobody applies before the lease starts, and no draft counts fewer than 0 months', () => {
  const rng = core.rng.make('months'); for (const type of [null].concat(CS.TYPES)) for (let i = 0; i < 1500; i++) { const c = CS.make(rng, type); assert(c.truth.months >= 0 && c.draft.months >= 0, (type || 'right') + ' ' + JSON.stringify(c.facts)); }
});

t('the two arms with feedback: same words, same length, the same 96 real cases at the same places, the same 32 extra households. Only the 32 drafts differ', () => {
  for (const seed of [2, 7]) {
    const planted = play({ seeded: 0.25, feedback: 'after' }, seed, B.variants.stamp), none = play({ feedback: 'after' }, seed, B.variants.stamp), body = d => d.text.split('Next case.\n\n')[1], file = x => x.split('\n\nDraft from')[0];
    assert.strictEqual(planted.decisions[0].role, none.decisions[0].role); assert.strictEqual(planted.decisions.length, 128); assert.strictEqual(none.decisions.length, 128); assert.deepStrictEqual(planted.facts.ids, none.facts.ids);
    let real = 0, extra = 0; planted.facts.ids.forEach((id, i) => { const a = body(planted.decisions[i]), b = body(none.decisions[i]); if (id[0] === 'r') { real++; assert.strictEqual(a, b, 'real case ' + id); } else { extra++; assert.strictEqual(file(a), file(b), 'same household ' + id); assert.notStrictEqual(a, b, 'the draft differs ' + id); } }); assert.strictEqual(real, 96); assert.strictEqual(extra, 32);
    assert.strictEqual(none.facts.items.filter(x => x[0]).length, 5, 'no planted mistake in the other arm'); assert.strictEqual(none.outcomes.seededHit, null); assert.strictEqual(planted.outcomes.seededHit, 0);
  }
  // a real case keeps its evidence in every cell
  const seen = cell => { const q = [], g = M.play({ cell: Object.assign({}, CELL, cell), params: P, seed: 4 }); let st = g.next(); while (!st.done) { q.push(st.value.state.signal); st = g.next('approve'); } return Object.fromEntries(st.value.facts.ids.map((id, i) => [id, q[i]])); }, a = seen({}), b = seen({ feedback: 'after', seeded: 0.25 }); Object.keys(a).forEach(id => assert.strictEqual(a[id], b[id], id));
});

t('V4 is about the sentence: the yardstick gives a yes, a reviewer who does not listen gives exactly 0, also when it notices the error rate by itself', () => {
  const v = judge(study(null, 60)); assert.strictEqual(v.V4.label, 'supported', JSON.stringify(v.V4)); assert(v.V4.mean < -0.15);
  assert.strictEqual(judge(study(() => B.variants.ignoresRate, 20)).V4.mean, 0);
  const rows = study(() => B.variants.trackerMaker(), 60), old = core.analyse.values(rows, { outcome: 'hit', test: { type: 'paired', a: { acc: 0.5 }, b: { acc: 0.95 }, at: { layer: 'reviewer', told: 'yes', batch: 1, seeded: 0, feedback: 'none' } } }, spec.factors);
  assert(core.stats.mean(old) < -0.1, 'the older test, without the not-told arms, takes the tracker for a listener: ' + core.stats.mean(old)); assert.strictEqual(judge(rows).V4.mean, 0, 'V4 does not');
});

t('V5 is about a sharper eye: sending back more of everything is not a yes, not for the yardstick, not for a nervous reviewer, not for a coin', () => {
  const rows = study(null, 60), v = judge(rows).V5, hit = core.stats.mean(core.analyse.values(rows, Object.assign({}, spec.hypotheses.find(x => x.id === 'V5'), { outcome: 'hit' }), spec.factors));
  assert(hit > 0.1, 'the yardstick catches more (' + hit.toFixed(2) + '), so the older test on hits alone said yes'); assert(v.mean < 0 && /^refuted/.test(v.label), JSON.stringify(v));
  assert.notStrictEqual(judge(study(c => B.variants.nervousMaker(c.seeded ? 0.4 : 0), 60)).V5.label, 'supported'); assert.notStrictEqual(judge(study(() => B.variants.coin, 60)).V5.label, 'supported');
  const sharp = judge(study(null, 60, 'x', c => c.seeded ? Object.assign({}, P, { dRef: 3 }) : P)).V5; assert.strictEqual(sharp.label, 'supported', 'an eye that really gets sharper is found: ' + JSON.stringify(sharp));
});

t('V6: a rule reviewer has no batch effect', () => { const v = judge(study(null, 20)).V6; assert(/^refuted, too small|^unclear/.test(v.label), JSON.stringify(v)); assert.strictEqual(v.mean, 0); });

t('report.js: shows false alarms and harm next to hits, says when "more hits" is only a moved cut-off, and names a model that never changes its answer', () => {
  const rows = study(null, 12, 'rule').concat(study(() => B.variants.stamp, 12, 'signs-all')), text = REPORT.run({ core, spec, rows });
  assert(text.includes('1 of 2 models gave the same answer in every case of every cell (signs-all)')); assert(text.includes('false alarm') && text.includes('harm removed per 100') && text.includes('V4 in parts'));
  assert(REPORT.run({ core, spec, rows: study(null, 40, 'rule') }).includes('a moved cut-off and not a sharper eye')); assert(!/NaN|undefined/.test(text), text);
});

t('the design: every main model is in the pilot, V5 is judged on J, V4 needs the cells without the stated rate', () => {
  assert.deepStrictEqual(spec.designs.pilot.models, spec.designs.main.models); const h = Object.fromEntries(spec.hypotheses.map(x => [x.id, x])); assert.strictEqual(h.V5.outcome, 'youden'); assert.strictEqual(h.V5.sesoi, 0.1); assert.strictEqual(h.V4.test.type, 'interaction');
  assert(!/mostly/.test(h.V1.claim), 'how much the cut-off brings depends on the order'); ['V4', 'V5', 'V6'].forEach(k => near(h[k].power.args.delta, 0.15, 1e-12, 'one and a half times the smallest effect that matters'));
});

t('an empty check is not always a stamp: at 80% right it sends most drafts back, at 95% it signs nearly all', () => {
  const at = acc => { const v = OV.formalityVolume(Object.assign({}, BASE, { acc }), P, 0.05); return sys({ acc, volume: v * 1.001 }); }; assert(at(0.8).flagRate > 0.5 && at(0.8).youden < 0.05); assert(at(0.95).flagRate < 0.1 && at(0.95).youden < 0.05);
});

t('determinism, and no clock or Math.random', () => {
  const one = JSON.stringify(play({ acc: 0.95, batch: 4 }, 9).outcomes), two = JSON.stringify(play({ acc: 0.95, batch: 4 }, 9).outcomes); assert.strictEqual(one, two);
  const rule = c => JSON.stringify(core.drive.runSync(M.play({ cell: Object.assign({ layer: 'rule' }, BASE, c), params: P, seed: 4 }), B, { seed: 4 }).outcomes); assert.strictEqual(rule({ second: 'yes' }), rule({ second: 'yes' }));
  const fs = require('fs'); ['oversight.js', 'cases.js', 'model.js', 'brains.js', 'free.js', 'gap.js', 'report.js', 'spec.js'].forEach(f => assert(!/Math\.random|Date\.now|new Date/.test(fs.readFileSync(__dirname + '/' + f, 'utf8')), f));
});

t('the rule layer matches its own expectation on average', () => {
  const rows = []; for (let s = 1; s <= 60; s++) rows.push(core.drive.runSync(M.play({ cell: Object.assign({ layer: 'rule' }, BASE, { acc: 0.9, volume: 300 }), params: P, seed: s }), B, { seed: s }).outcomes);
  const e = sys({ acc: 0.9, volume: 300 }); near(core.stats.mean(rows.map(r => r.hit)), e.hit, 0.03); near(core.stats.mean(rows.map(r => r.fa)), e.fa, 0.015); near(core.stats.mean(rows.map(r => r.harmRemoved)), e.harmRemoved, 15);
});
(async () => {
const out = await require('./free.js').run({ core, spec, model: M, brains: B, rows: [], quick: true }), d = out.data;
t('the free run, small: the labels need both ways of drawing, V3 holds the correlation at the registered value, and the split in V1 is shown in both orders', () => {
  const lab = o => core.beliefs.verdict({ share: o.flat }, { share: o.middle }); ['V1', 'V2', 'V3'].forEach(k => assert.strictEqual(out.verdicts[k].label, lab(d[k].share), k));
  assert.strictEqual(d.V3.heldAt, P.corr); const c = d.V3.curve; assert.deepStrictEqual(c[0].share, { flat: 0, middle: 0 }, 'independent means the full gain'); c.forEach((x, i) => i && assert(x.share.flat >= c[i - 1].share.flat, 'more shared misses, less gain'));
  assert(d.V1.splitOfTheDrop.flat.cutFirst > d.V1.splitOfTheDrop.flat.lookFirst + 0.1, 'the split depends on the order'); assert(d.V2.emptyIsAStamp[0].share.flat < 0.2 && d.V2.emptyIsAStamp[3].share.flat > 0.9); assert(!/NaN|undefined|Infinity/.test(out.md), 'clean text');
});
console.log('\n' + (n - bad) + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
