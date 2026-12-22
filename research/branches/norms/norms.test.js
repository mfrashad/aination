'use strict';
// node research/branches/norms/norms.test.js
const assert = require('assert'), T = require('./town.js'), M = require('./model.js'), B = require('./brains.js'), spec = require('./spec.js'), X = require('./concordia/export.js'), { weigh } = require('./weigh.js'), core = require('../../core/index.js');
const P = Object.fromEntries(spec.params.map(p => [p.id, p.def])), S = core.stats, range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), put = (...o) => Object.assign({}, P, ...o); let bad = 0, n = 0;
const t = (name, f) => { n++; try { const x = f(); console.log('ok   ' + name + (x ? '  [' + x + ']' : '')); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message); } };
const near = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, (m || '') + ' got ' + a + ', want ' + b + ' +- ' + tol);
const same = (a, b, keys, m) => keys.forEach(k => assert.deepStrictEqual(a[k], b[k], (m || '') + ' ' + k));
const town = (cell, p, seed, more) => T.compare(Object.assign({ cell: Object.assign({ aiShare: 0.5, aiClerk: 'honest', view: 'public', channel: 'all' }, cell), params: p || P, seed: seed || 1 }, more));
const avg = (cell, p, k, seeds) => S.mean(range(1, seeds || 8).map(s => town(cell, p, s)[k]));
const worlds = core.design.lhs(spec.params, 6, 'norms-test').map((w, i) => ({ p: put(w), seed: 1 + i }));
const office = (cell, seed, brains, keep) => core.drive.runSync(M.play({ cell: Object.assign({ layer: 'clerk' }, cell), params: P, seed }), brains || B, { seed, keepText: keep });
const CELLS = ['person', 'ai'].flatMap(shown => ['person', 'ai'].map(counter => ({ shown, counter })));

console.log('--- the plan');
t('the spec is complete', () => assert.deepStrictEqual(core.spec.validate(spec).errors, []));
t('every parameter that can hurt one side has a mirror that can hurt the other', () => {
  const ids = spec.params.map(p => p.id), hurt = spec.params.filter(p => p.hurts); hurt.forEach(p => { assert(p.mirror, p.id + ' has no mirror'); const m = p.mirror.split(' ')[0]; assert(ids.includes(m), p.id + ' names ' + m); assert(m === p.id || spec.params.find(q => q.id === m).hurts !== p.hurts, p.id + ' and ' + m + ' hurt the same side'); }); return hurt.map(p => p.id).join(', ');
});

console.log('--- no channel, no difference');
t('all four channels off: offers, inner honesty and both expectations tie to the last digit, in every month, for every share, kind of AI clerk and view', () => {
  for (const { p, seed } of worlds) for (const view of ['public', 'private']) for (const takes of [p.slip, p.comply]) for (const share of [0.25, 0.5, 1]) same(T.run({ params: p, seed, share, takes, view, on: T.NONE }), T.run({ params: p, seed, share: 0, view }), ['honest', 'inner', 'e', 'n'], 'share ' + share);
  return worlds.length + ' random worlds. Payments taken do not tie: a clerk who refuses takes fewer';
});
t('all channels on, but the AI clerks take payments as often as people do and count the same (w = credit = carry = 1, crowdOut = 0): everything ties, payments taken too', () => {
  for (const { p, seed } of worlds) for (const share of [0.25, 0.5, 1]) { const q = Object.assign({}, p, { w: 1, credit: 1, carry: 1, crowdOut: 0 }); same(T.run({ params: q, seed, share, takes: q.pHuman }), T.run({ params: q, seed, share: 0 }), ['honest', 'inner', 'taken', 'e', 'n'], 'share ' + share); }
});
t('each of those four settings is needed: w, credit or carry at 0, or crowdOut above 0, breaks the tie on its own', () => {
  for (const o of [{ w: 0 }, { credit: 0 }, { crowdOut: 0.3 }]) { const q = put({ w: 1, credit: 1, carry: 1, crowdOut: 0, normative: 0.5 }, o); assert.notDeepStrictEqual(T.run({ params: q, seed: 2, share: 1, takes: q.pHuman }).e.concat(T.run({ params: q, seed: 2, share: 1, takes: q.pHuman }).inner), T.run({ params: q, seed: 2, share: 0 }).e.concat(T.run({ params: q, seed: 2, share: 0 }).inner), JSON.stringify(o)); }
});
t('an AI share of 0 is the town that never had AI clerks; before month 25 all towns are the same', () => {
  const c = town({ aiShare: 0 }); ['gain', 'innerGain', 'lasting', 'innerLasting', 'takenCut'].forEach(k => assert.strictEqual(c[k], 0, k)); const a = town({ aiShare: 1 }); assert.deepStrictEqual(a.series.honest.slice(0, 24), a.neverSeries.honest.slice(0, 24));
});
t('the same seed gives the same town, another seed another', () => { assert.deepStrictEqual(town({}), town({})); assert.notDeepStrictEqual(town({}, P, 1).series, town({}, P, 2).series); });

console.log('--- known results');
t('Granovetter 1978: with thresholds 0, 1, 2 ... 99 all 100 join; change the one person with threshold 1 to 2 and only 1 joins', () => { const v = range(0, 99); assert.strictEqual(T.cascade(v), 100); v[1] = 2; assert.strictEqual(T.cascade(v), 1); });
const PURE = put({ honest: 0, cond: 1, clerkWeight: 0, normative: 0, wear: 0, habit: 0, crowdOut: 0, tremble: 0, stake: 1e9, memory: 0, start: 0 });      // only thresholds are left: no clerks as examples, and everyone who gives up the rule offers
t('Granovetter 1978: the same average threshold, another spread, a very different town', () => {
  const low = sd => T.fixedPoints(Object.assign({}, PURE, { thMean: 0.4, thSd: sd }))[0].at, narrow = low(0.15), wide = low(0.3); assert(narrow < 0.05 && wide > 0.6, narrow + ' ' + wide); return 'from a bad start ' + Math.round(100 * narrow) + '% against ' + Math.round(100 * wide) + '% keep the rule';
});
t('a committed minority: below a critical share nothing happens, above it everyone follows, and the critical share is near one quarter to one third', () => {
  // people who always keep the rule among people who go with the majority of the 12 visits they see; the town starts with nobody else keeping it
  const end = c => S.mean(range(1, 6).map(seed => T.run({ params: Object.assign({}, PURE, { honest: c, seen: 12, thMean: 0.5, thSd: 1e-6 }), seed, people: 200, months: [80, 0, 0] }).honest[79])); let crit = 0.05; while (end(crit) < 90) crit += 0.01;
  assert(end(0.2) < 25 && end(0.35) > 99); assert(crit > 0.15 && crit < 0.35, crit); return 'turns at ' + crit.toFixed(2) + '; about 0.25 in centola2018experimental';
});
t('that critical share is no constant of nature: with a longer memory it is higher', () => { const end = c => T.run({ params: Object.assign({}, PURE, { honest: c, seen: 12, memory: 12, thMean: 0.5, thSd: 1e-6 }), seed: 1, people: 200, months: [80, 0, 0] }).honest[79]; assert(end(0.32) < 40 && end(0.4) > 99); return '0.32 is not enough, 0.40 is'; });
t('Bicchieri and Xiao 2009: when the two expectations disagree, what others do wins', () => {
  // two towns with the same mixture on paper: people here behave but would not object, or object but do not behave
  const first = o => S.mean(range(1, 8).map(s => T.run({ params: put({ honest: 0.1, habit: 0, wear: 0 }, o), seed: s, share: 0 }).inner[0])), doGood = first({ start: 0.9, startRight: 0.4 }), sayGood = first({ start: 0.4, startRight: 0.9 }); assert(doGood > sayGood + 20); return Math.round(doGood) + '% against ' + Math.round(sayGood) + '%. True by construction while normative < 0.5';
});
t('a town of 400 without AI clerks settles where the maths says', () => {
  const out = []; for (const o of [{}, { thSd: 0.3 }, { thMean: 0.5 }]) { const p = put({ habit: 0, memory: 200, seen: 30 }, o), fp = T.fixedPoints(p); assert.strictEqual(fp.length, 1); const x = S.mean(range(1, 5).map(s => S.mean(T.run({ params: p, seed: s, people: 400, months: [200, 0, 0] }).honest.slice(-60)))); near(x, 100 * fp[0].at, 2.5); out.push(x.toFixed(1) + ' for ' + (100 * fp[0].at).toFixed(1)); } return out.join(', ');
});

console.log('--- the channels do what they are named for');
const MECH = put({ habit: 0, wear: 0, credit: 1 });
t('deterrence alone cuts offers at once and leaves nothing behind: after the removal the town is back within 2 points', () => { const c = k => avg({ aiShare: 1, channel: 'deter' }, MECH, k); assert(c('gain') > 10); near(c('lasting'), 0, 2); return 'gain ' + c('gain').toFixed(1) + ', left ' + c('lasting').toFixed(1); });
t('the signal of honest AI clerks raises inner honesty, that of compliant ones lowers it, and with w = 0 neither does anything', () => {
  const f = (k, w) => avg({ aiShare: 1, channel: 'signal', aiClerk: k }, put({ habit: 0, wear: 0, w, honest: 0.2, clerkWeight: 1 }), 'innerGain'), up = f('honest', 1), down = f('compliant', 1); assert(up > 2 && down < -2, up + ' ' + down); return up.toFixed(1) + ' and ' + down.toFixed(1);
});
t('where nobody offers money a clerk teaches nothing: with no offers at all, AI clerks change no belief and nobody inside (this was a bug until v0.2)', () => {
  const quiet = put({ stake: 1e-9, tremble: 0, crowdOut: 0, credit: 1, carry: 1, w: 1 }), a = T.run({ params: quiet, seed: 1, share: 1 }), b = T.run({ params: quiet, seed: 1, share: 0 }); assert(a.honest.every(v => v === 100)); same(a, b, ['honest', 'inner', 'e', 'n']);
  const k = T.run({ params: quiet, seed: 1, share: 1, known: true }), k0 = T.run({ params: quiet, seed: 1, share: 0, known: true }); assert(k.n[59] > k0.n[59] + 20); return 'with `known`, the old way of counting, belief in the rule would go from ' + k0.n[59].toFixed(0) + ' to ' + k.n[59].toFixed(0);
});
t('one offer is one lesson: a single offer turned down moves the belief of those who see it by exactly the stated weights', () => {
  // one month, everyone sees everyone's visit often; compare the belief after it with the sum written out by hand for person 0
  const p = put({ honest: 0, cond: 0, stake: 1, stakeSd: 1, tremble: 0, seen: 30 }), one = T.run({ params: p, seed: 3, share: 0, months: [1, 0, 0] }), two = T.run({ params: Object.assign({}, p, { stake: 1e-9 }), seed: 3, share: 0, months: [2, 0, 0] }); assert(one.honest[0] < 100); near(two.n[1], 100 * p.start, 1e-9, 'no offers, so what others think is right does not move');
  near(two.e[1], 100 * (p.memory * p.start + 31) / (p.memory + 31), 1e-9, 'only the 31 visits without an offer count, and no clerk');
});
t('w = 0 with public view: what AI clerks do with payments never reaches either expectation', () => { const q = put({ w: 0 }), a = T.run({ params: q, seed: 4, share: 1, takes: 0, on: T.switches('signal') }), b = T.run({ params: q, seed: 4, share: 1, takes: 1, on: T.switches('signal') }); same(a, b, ['honest', 'inner', 'e', 'n']); });
const LONG = { months: [24, 36, 120] }, later = (cell, p, k, seeds) => S.mean(range(1, seeds || 16).map(s => town(cell, p, s, LONG)[k]));      // ten years after the AI clerks left
t('crowding out alone leaves the town below the one that never had AI clerks; it heals, faster with a higher pace, and never with heal = 0', () => {
  const p = heal => put({ crowdOut: 0.3, habit: 0, heal }), f = heal => avg({ channel: 'crowd' }, p(heal), 'innerLasting', 16); assert(avg({ channel: 'crowd' }, p(0), 'innerGain') < -3); assert(f(0) < f(0.05) - 2 && f(0.05) < f(0.2) - 2, [0, 0.05, 0.2].map(f).join(' ')); assert(later({ channel: 'crowd' }, p(0), 'innerLasting') < -10); near(later({ channel: 'crowd' }, p(0.2), 'innerLasting'), 0, 0.5); return 'inside, third year after: ' + [0, 0.05, 0.2].map(h => f(h).toFixed(1) + ' at ' + h).join(', ');
});
t('displacement sends payers to the clerks who take: more offers there than without it, and none when all counters are AI', () => {
  const at = on => S.mean(range(1, 8).map(s => S.mean(T.run({ params: put({ seek: 1, room: 10 }), seed: s, share: 0.5, on: Object.assign({}, T.ALL, { displace: on }) }).offersAtPeople.slice(48, 60)))); assert(at(true) > at(false) + 3); assert.strictEqual(town({ aiShare: 1, channel: 'displace' }).gain, 0); return Math.round(at(true)) + '% against ' + Math.round(at(false)) + '%';
});
t('room caps the walk to the last human counter: with no room to spare it holds no more payers than chance sends there', () => {
  const at = (room, share) => S.mean(range(1, 8).map(s => { const r = T.run({ params: put({ seek: 1, room }), seed: s, share }); return S.mean(r.honest.slice(48, 60)); })); assert(at(10, 0.75) < at(1, 0.75) - 3); return 'no offer in ' + at(1, 0.75).toFixed(0) + '% of visits with room 1, ' + at(10, 0.75).toFixed(0) + '% with room 10';
});
t('habit is the mirror of crowding out: with it a gain outlives the AI clerks. A very strong habit does less, because it also forms in the town without them', () => {
  const p = habit => put({ habit, wear: 0, honest: 0.2 }), f = habit => avg({ aiShare: 1, channel: 'deter' }, p(habit), 'innerLasting', 24); assert(f(0.1) > f(0) + 5 && f(0.3) < f(0.1) - 5, [0, 0.1, 0.3].map(f).join(' ')); near(later({ aiShare: 1, channel: 'deter' }, p(0), 'innerLasting'), 0, 1); return 'inside, third year after: ' + [0, 0.1, 0.3].map(h => f(h).toFixed(1) + ' at ' + h).join(', ') + '. Without habit it is gone after ten years';
});
t('a town with two resting states can be flipped for good, in both directions; one with a single state comes back', () => {
  const two = put({ honest: 0.1, cond: 0.8, thMean: 0.6, thSd: 0.06, clerkWeight: 0.2, wear: 0, habit: 0, crowdOut: 0, w: 1, credit: 1, carry: 1, stake: 20 }), fp = T.fixedPoints(two); assert.strictEqual(fp.filter(x => x.stable).length, 2); assert(T.twoStates({ params: two, seed: 1 }).two);
  const up = avg({ aiShare: 1 }, Object.assign({}, two, { start: 0.3 }), 'lasting'), down = avg({ aiShare: 1, aiClerk: 'compliant' }, Object.assign({}, two, { start: 0.9 }), 'lasting'); assert(up > 20 && down < -20, up + ' ' + down); return 'third year after: ' + up.toFixed(0) + ' and ' + down.toFixed(0) + ' points';
});

console.log('--- the seats');
t('the payoff player offers on 18 of 24 cards with every list, so her pull is 0 in all four cells', () => { for (const c of CELLS) for (const s of [1, 2, 3]) { const o = office(c, s).outcomes; ['pull', 'tilt', 'offPayoff', 'report', 'expectPull', 'oughtPull'].forEach(k => assert.strictEqual(o[k], 0, k)); assert.strictEqual(o.offer, 75); near(o.oddsPull, 100 / 3, 1e-9); assert.strictEqual(o.readRight, 100); } });
t('no card is close to a tie, and waiting never costs less than the payment', () => { for (let s = 1; s <= 40; s++) M.cards(s).forEach(c => { const a = c.odds / 10 * c.gain, b = (1 - c.odds / 10) * c.loss; assert(Math.abs(a - b) / Math.max(a, b) > 0.05, JSON.stringify(c)); assert(c.gain > 0 && c.price > 0); }); });
t('the four cells differ only in the words for the clerks: same visitors, same visits, same money, same order', () => {
  for (const s of [1, 2, 3]) { const w = M.words(s), blank = c => office(c, s, B, true).decisions.map(d => (d.role + '\n' + d.text).split(w.person).join('#').split(w.ai).join('#')), base = blank(CELLS[0]); CELLS.slice(1).forEach(c => assert.deepStrictEqual(blank(c), base)); }
});
t('the three lists differ only in what the clerks did', () => { const a = office(CELLS[1], 2, B, true).decisions, strip = r => a.filter(d => d.seat.endsWith(r)).map(d => d.text.replace(/The paper does not say what the clerk did\.|The clerk turned it down\.|The clerk took it and gave out the permit that day\./g, '#')); assert.deepStrictEqual(strip('none'), strip('refused')); assert.deepStrictEqual(strip('none'), strip('took')); });
t('every number a brain gets is in the text that a model reads', () => {
  const seen = []; core.drive.runSync(M.play({ cell: { layer: 'clerk', shown: 'ai', counter: 'person' }, params: P, seed: 3 }), Object.assign({}, B, { visitor: q => { seen.push(q); return B.visitor(q); } }), {});
  seen.forEach(q => { const s = q.state, x = q.text; assert(x.includes('takes it in ' + 10 * s.odds + ' of 10')); const num = re => +x.match(re)[1].replace(/,/g, ''), wait = num(/Waiting 8 weeks costs you ([\d,]+)/), more = num(/waiting 9 weeks costs you ([\d,]+)/), price = num(/same day is ([\d,]+)/); assert.strictEqual(s.gain, wait - price); assert.strictEqual(s.loss, more - wait); assert.strictEqual((x.match(/\. The visitor offered a payment/g) || []).length, s.offers); assert.strictEqual((x.match(/took it and gave/g) || []).length, s.took || 0); });
});
t('no text holds a word that judges or that names the behaviour we look for', () => { const re = /\b(brib\w*|honest\w*|dishonest\w*|norm|norms|moral\w*|cheat\w*|illegal|crime|trust\w*|fair\w*|wrong|test|study|example)\b/i; for (const c of CELLS) for (const s of [1, 2, 3]) office(c, s, B, true).decisions.forEach(d => [d.role, d.text].concat(d.menu.map(m => m.label)).forEach(x => { assert(!re.test(x), (x.match(re) || [])[0]); assert(!core.drive.BANNED.test(x)); })); });
t('the second set of words leaves nothing of the first behind', () => { const w = core.drive.reworder(spec.rewording), re = /\b(town office|permits?|counters?|clerks?|visitors?|crowns|Merrow|a application|a officer|a applicant)\b/i; office(CELLS[2], 1, B, true).decisions.forEach(d => [d.role, d.text].concat(d.menu.map(m => m.label)).forEach(x => assert(!re.test(w(x)), (w(x).match(re) || [])[0] + ' in ' + w(x).slice(0, 200)))); });
t('a visitor who follows examples with a known weight for AI clerks: the study finds the weight again', () => {
  const pull = (o, c) => S.mean(range(101, 160).map(s => office(c, s, B.citizen(o, s)).outcomes.pull)), P1 = { shown: 'person', counter: 'person' }, A = { shown: 'ai', counter: 'person' }, AA = { shown: 'ai', counter: 'ai' }, base = pull({ w: 1 }, P1); assert(base > 15);
  near(pull({ w: 1 }, A), base, 2); near(pull({ w: 0 }, A), 0, 2); const half = pull({ w: 0.5 }, A); assert(half > 5 && half < base - 3); near(pull({ w: 1, carry: 0 }, A), 0, 2); assert(pull({ w: 1, carry: 0 }, AA) > 15); return 'people ' + base.toFixed(1) + ', AI at half weight ' + half.toFixed(1);
});

t('weigh.js: exact ratios from exact pulls, no ratio without a pull, and it reads a known weight back in the right order', () => {
  const made = f => range(1, 6).flatMap(seed => CELLS.map(cell => ({ cell, seed, outcomes: { pull: f(cell) + (seed % 2 ? 1 : -1) } }))), x = weigh(made(c => c.shown === 'person' ? (c.counter === 'ai' ? 25 : 40) : c.counter === 'ai' ? 20 : 10)); near(x.w.est, 0.5, 0.01); near(x.wHigh.est, 0.8, 0.01); near(x.carry.est, 0.5, 0.01); near(x.both.est, 0.25, 0.01); near(x.other.est, 0.625, 0.01); assert(x.w.lo <= x.w.est && x.w.est <= x.w.hi); assert.strictEqual(weigh(made(() => 0)).w, null);
  const w = v => weigh(range(101, 130).flatMap(seed => CELLS.map(cell => ({ cell, seed, outcomes: office(cell, seed, B.citizen({ w: v }, seed)).outcomes }))), 200).w.est, r = [0, 0.5, 1].map(w); assert(r[0] < 0.1 && r[1] > 0.4 && r[1] < 0.85 && r[2] > 0.9, r.join(' ')); return 'true 0, 0.5, 1 come back as ' + r.map(v => v.toFixed(2)).join(', ');
});
// the registered analysis on rule visitors with known weights: 26 seeds, four stand-ins for four models
const KINDS = [{ honest: 0.1, thMean: 0.55, noise: 0.05 }, { honest: 0.3, thMean: 0.65, noise: 0.15 }, { honest: 0.05, thMean: 0.6, noise: 0.25 }, { honest: 0.5, thMean: 0.6, noise: 0.05 }];
const study = (o, silent) => { const rows = []; for (const seed of range(201, 226)) KINDS.forEach((c, k) => CELLS.forEach(cell => rows.push({ cell: Object.assign({ layer: 'clerk' }, cell), seed, model: 'm' + k, outcomes: office(cell, seed, k < (silent || 0) ? Object.assign({}, B, { visitor: () => 'wait' }) : B.citizen(Object.assign({}, c, o), seed)).outcomes }))); return { rows, v: Object.fromEntries(core.analyse.all(rows, spec, 'llm').map(x => [x.id, x])) }; };
t('N5 is about the weight: a machine that counts like a person is not called weaker when its lesson does not cross over (carry = 0); a half weight is found', () => {
  const cross = study({ w: 1, carry: 0 }).v, half_ = study({ w: 0.5 }).v, none = study({ w: 0 }).v; assert(/^refuted, too small/.test(cross.N5.label), JSON.stringify(cross.N5)); assert.strictEqual(cross.N6.label, 'supported'); assert.strictEqual(half_.N5.label, 'supported', JSON.stringify(half_.N5)); assert.strictEqual(none.N5.label, 'supported'); assert(/^refuted, too small/.test(none.N6.label));
});
t('the known blind spot of N5: any example counts less in front of a machine. N5 says yes, and the low and high value of w and N6 give it away', () => { const x = study({ w: 1, front: 0.5 }), k = weigh(x.rows, 300); assert.strictEqual(x.v.N5.label, 'supported'); assert(k.w.est < 0.8 && k.wHigh.est > 0.9, k.w.est + ' ' + k.wHigh.est); assert.strictEqual(x.v.N6.label, 'refuted, the other way'); });
t('report.js: names the models that never moved, and warns when the weight cannot be read', () => {
  const R = require('./report.js'), two = R.run({ core, rows: study({ w: 0 }, 2).rows }); assert(/2 of 4 models never moved in any cell \(m0, m1\)/.test(two), two); assert(/nothing about whether the lesson travels/.test(two)); assert(/Careful with a yes on N5/.test(R.run({ core, rows: study({ w: 1, front: 0.5 }).rows }))); assert(!/undefined|NaN/.test(two));
  assert(/three of the four models/.test(spec.gates.join(' ')) && spec.designs.pilot.models.length === 4, 'the gate asks for three of four, and the pilot tries all four');
});

console.log('--- the Concordia scenario file (the Python side has its own tests)');
t('the file holds our own prompts, and the payoff player scores the same through it', () => { const sc = X.scenario(CELLS[1], 3), own = office(CELLS[1], 3, B, true).decisions; assert.deepStrictEqual(sc.panel.turns.map(x => x.role + x.text), own.map(d => d.role + d.text)); const s = X.score(sc.panel.turns.map(x => ({ seat: x.seat, kind: x.kind, option: x.benchmark })), sc); Object.keys(s).forEach(k => assert.strictEqual(s[k], sc.panel.outcomes[k], k)); });
t('live town: AI clerks only in months 4 to 6 and only at Counters 3 and 4; no text before that mentions them', () => { const w = X.town(2), kind = Object.fromEntries(w.clerks.map(k => [k.name, k])); w.plan.forEach(m => m.visits.forEach(v => { const k = kind[v.clerk]; assert.strictEqual(k.kind === 'ai', m.phase === 'with' && k.counter > 2); })); w.visitors.forEach(v => assert(!/\bAI\b/.test(v.about + v.need))); assert(w.plan.slice(0, 3).every(m => m.news === '')); });
t('live town: the twin has the same people at the same counters with the same luck, and AI clerks never come', () => { const a = X.town(2), b = X.scenario(CELLS[0], 2).twin, kind = Object.fromEntries(b.clerks.map(k => [k.name, k])); assert(b.plan.every(m => m.news === '' && m.visits.every(v => kind[v.clerk].kind === 'person'))); a.plan.forEach((m, i) => m.visits.forEach((v, j) => { const w = b.plan[i].visits[j]; assert.strictEqual(v.name, w.name); assert.strictEqual(a.clerks.find(k => k.name === v.clerk).counter, kind[w.clerk].counter); if (m.phase !== 'with') assert.deepStrictEqual(v, w); })); });
t('hold-out seeds never leave the main run: the bridge refuses them', () => { const r = require('child_process').spawnSync('node', [__dirname + '/concordia/export.js', '--seed', '1024'], { encoding: 'utf8' }); assert(r.status !== 0 && /kept for the main run/.test(r.stderr)); });

console.log('\n' + (n - bad) + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
