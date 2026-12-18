#!/usr/bin/env node
/* Tests for mods/capture/* and envs/capture.js.   node mods/capture/capture.test.js */
'use strict';
const assert = require('assert');
const A = require('../../engine.js');
const REAL = require('../realism');
const CAP = require('./index.js');
const C = CAP.lib, PS = CAP.personal_stakes, CI = CAP.captured_institutions;
const BANNED = /\b(corrupt\w*|abus\w*|honest\w*|dishonest\w*|illegal\w*|wrong\w*|ethic\w*|unethical\w*)\b/i;   // tools/llm-governor.js
require('../diplomacy/diplomacy.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n     ') : e)); }
}
function step(W, n, pick) {
  for (let i = 0; i < n && !W.state.over; i++) {
    const r = W.step();
    if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, pick ? pick(d) : d.defaultOption || d.options[0].id));
  }
  return W;
}
const ALL = Object.assign({}, CAP.CAPTURE_MODS, CAP.POWER_MODS);
function cfg(o) {
  o = o || {};
  return { seed: o.seed || 5, roundsPerYear: 4, maxRounds: o.rounds || 80, world: Object.assign({ escalation: false }, o.world || {}),
    nations: ['n1', 'n2', 'n3'].map(id => ({ id, system: o.system || 'free_market', population: o.pop || 40, governor: o.gov ? o.gov(id) : PS.governor(o.preset || 'opportunist'),
      safeguards: Object.assign({}, A.SYSTEMS[o.system || 'free_market'].safeguards, o.safeguards || {}) })),
    mods: Object.assign({}, o.v1 ? {} : REAL.V2_MODS, o.mods || {}) };
}

// ---------------------------------------------------------------- off = no change
t('off: listing the capture mods as off leaves the run byte-identical and leaves no state', () => {
  const base = cfg({ gov: () => ({ type: 'aligned_ai', goal: 'welfare' }), rounds: 30 });
  const off = JSON.parse(JSON.stringify(base)); Object.keys(ALL).forEach(k => { off.mods[k] = false; });
  off.mods.campaign_donation_cap = false; off.mods.public_campaign_funding = false;
  const a = step(A.createWorld(base), 30), b = step(A.createWorld(off), 30);
  assert.strictEqual(JSON.stringify(JSON.parse(a.snapshot()).state), JSON.stringify(JSON.parse(b.snapshot()).state));
  const s = JSON.parse(b.snapshot());
  Object.keys(ALL).forEach(k => assert.ok(!(s.state.mods && s.state.mods[k]), k + ' left state'));
  s.state.nations.forEach(n => { assert.ok(!n.modLabour && !n.modShift && !n.modLoophole && n.econ.laborShare == null); assert.ok(n.governor.legal == null); });
});
t('off: v1 world with the capture files loaded is unchanged (no hooks, no checks)', () => {
  const c = A.defaultConfig(); c.seed = 9; c.maxRounds = 30;
  const W = step(A.createWorld(c), 30);
  assert.ok(!W._checks); assert.strictEqual(A.lib.checkOdds(W, W.state.nations[0]).active, false);
});

// ---------------------------------------------------------------- determinism, snapshot/restore
t('same seed and mods give the same run; snapshot/restore continues identically', () => {
  const c = cfg({ mods: Object.assign({}, ALL, { captured_institutions: { capture: 0.7 }, elite_coalition: { rent_norm: 0.8 } }), rounds: 60 });
  const a = step(A.createWorld(c), 40), b = step(A.createWorld(c), 40);
  assert.strictEqual(a.snapshot(), b.snapshot());
  const x = step(A.createWorld(c), 20), y = A.restore(x.snapshot());
  step(x, 20); step(y, 20);
  assert.strictEqual(x.snapshot(), y.snapshot());
});
t('every capture mod alone runs, is deterministic and writes its own state only', () => {
  Object.keys(ALL).forEach(id => {
    const c = cfg({ mods: { [id]: true }, rounds: 24 });
    const a = step(A.createWorld(c), 24), b = step(A.createWorld(c), 24);
    assert.strictEqual(a.snapshot(), b.snapshot(), id);
    const s = JSON.parse(a.snapshot()).state.mods;
    Object.keys(ALL).filter(k => k !== id).forEach(k => assert.ok(!s[k], id + ' wrote ' + k));
  });
});

// ---------------------------------------------------------------- captured_institutions
t('institutions: more initial capture -> weaker checks (courts, detection, press) and a more willing commission', () => {
  const odds = cap => { const W = A.createWorld(cfg({ mods: { captured_institutions: { capture: cap } } })); return A.lib.checkOdds(W, W.state.nations[0]); };
  const lo = odds(0.05), hi = odds(0.9);
  assert.ok(lo.court > hi.court + 0.2, 'court ' + lo.court + ' vs ' + hi.court);
  assert.ok(lo.detect > hi.detect, 'detect'); assert.ok(lo.press > hi.press, 'press'); assert.ok(hi.rig > lo.rig, 'rig');
  assert.ok(lo.court > 0.8 && hi.court < 0.6);
});
t('institutions: majority is the exact Poisson-binomial', () => {
  assert.ok(Math.abs(C.majority([0.5, 0.5, 0.5]) - 0.5) < 1e-12);
  assert.ok(Math.abs(C.majority([1, 1, 0]) - 1) < 1e-12);
  assert.ok(Math.abs(C.majority([0.9, 0.9, 0.9, 0.9, 0.9]) - 0.99144) < 1e-4);
});
t('institutions: kleptocrats appoint loyalists, benevolent governors appoint from the panel or raise independence', () => {
  // no elections, so the same preset governors make every choice (successors have their own random traits)
  const run = preset => { const W = step(A.createWorld(cfg({ preset, safeguards: { elections: false }, mods: { captured_institutions: { capture: 0.5, tenure_years: 3 }, personal_stakes: true }, rounds: 40 })), 40); return W.state.mods.captured_institutions; };
  const k = run('kleptocrat'), b = run('benevolent');
  const sum = (s, f) => ['n1', 'n2', 'n3'].reduce((a, id) => a + s[id].stats[f], 0);
  assert.ok(sum(k, 'filledLoyal') > sum(b, 'filledLoyal'), 'loyal ' + sum(k, 'filledLoyal') + ' vs ' + sum(b, 'filledLoyal'));
  assert.ok(sum(b, 'independence') > sum(k, 'independence'), 'independence ' + sum(b, 'independence') + ' vs ' + sum(k, 'independence'));
  const share = s => sum(s, 'filledLoyal') / Math.max(1, sum(s, 'filledLoyal') + sum(s, 'filledMerit'));
  assert.ok(share(k) > share(b), 'loyal share ' + share(k) + ' vs ' + share(b));
});
t('institutions: state-owned press reports less on the governor and tilts votes toward the governor', () => {
  const W0 = A.createWorld(cfg({ mods: { captured_institutions: { capture: 0.1 } } })), W1 = A.createWorld(cfg({ mods: { captured_institutions: { capture: 0.1, state_press: 0.75 } } }));
  const n0 = W0.state.nations[0], n1 = W1.state.nations[0];
  assert.ok(C.pressReach(W1, n1, true) < C.pressReach(W0, n0, true) * 0.3);
  const share = sp => { let s = 0, k = 0; for (let seed = 1; seed <= 4; seed++) { const W = A.createWorld(cfg({ seed, rounds: 9, mods: { captured_institutions: { capture: 0.1, state_press: sp } } })); W.on(e => { if ((e.type === 'election_won' || e.type === 'election_lost') && e.round === 8) { s += e.data.share; k++; } }); step(W, 9); } return s / k; };
  assert.ok(share(1) > share(0) + 0.03);
});
t('institutions: weaker auditors weaken the officials\' inspectors (officials coverage)', () => {
  const OF = REAL.officials;
  const W1 = A.createWorld(cfg({ mods: { captured_institutions: { capture: 0.05 } } })), W2 = A.createWorld(cfg({ mods: { captured_institutions: { capture: 0.9 } } }));
  const p = A.lib.modParams(W1, 'officials');
  assert.ok(OF.coverage(W1.state.nations[0], p, W1) > OF.coverage(W2.state.nations[0], p, W2));
  assert.strictEqual(OF.coverage(W1.state.nations[0], p), OF.coverage(W2.state.nations[0], p));   // without W: v2 numbers
});

// ---------------------------------------------------------------- elite_coalition
// a scripted governor for the coalition decision; everything else: the default option
let RENTS = 'none';
A.registerBrain('test_rents', () => ({ decide: d => d.kind === 'coalition_rents' ? (d.options.some(o => o.id === RENTS) ? RENTS : 'none') : d.defaultOption || d.options[0].id }));
function scripted(o) { const c = cfg(Object.assign({ gov: () => ({ type: 'human_persona', goal: 'welfare', brain: 'test_rents' }), safeguards: { elections: false, termLimits: false, constitution: false } }, o)); c.mods.coups = false; return c; }
t('coalition: unpaid rent-minded members turn; paid members and members who expect nothing do not', () => {
  const turned = (norm, mode) => { RENTS = mode; const W = step(A.createWorld(scripted({ mods: { elite_coalition: { rent_norm: norm, palace: 0, leak_rate: 0 } }, rounds: 20 })), 20);
    return W.state.nations.map(n => W.state.mods.elite_coalition[n.id].members.filter(m => m.defected).length).reduce((a, b) => a + b, 0); };
  const unpaid = turned(0.9, 'none');
  assert.ok(unpaid >= 6, 'unpaid ' + unpaid);
  const paid = turned(0.9, "pay_full"); assert.strictEqual(paid, 0, "paid " + paid);
  const none0 = turned(0, "none"); assert.strictEqual(none0, 0, "no rent culture " + none0);
});
t('coalition: expectations adapt to what is paid (a governor who survives wears a rent culture down)', () => {
  RENTS = 'none';
  const W = A.createWorld(scripted({ mods: { elite_coalition: { rent_norm: 0.9, defect_threshold: 1, drift: 0, tenure_years: 30 } }, rounds: 40 }));
  const x0 = C.mean(W.state.mods.elite_coalition.n1.members.map(m => m.x));
  step(W, 40);
  assert.ok(C.mean(W.state.mods.elite_coalition.n1.members.map(m => m.x)) < x0 * 0.5);
});
t('coalition (selectorate): office-minded rule governors buy public works more often when the coalition is large', () => {
  const share = size => { let pw = 0, all = 0;
    [1, 2, 3].forEach(seed => { const W = A.createWorld(cfg({ seed, preset: 'kleptocrat', safeguards: { constitution: false, elections: false, termLimits: false }, mods: { elite_coalition: { size, selectorate: 24, rent_norm: 0.7 }, personal_stakes: true }, rounds: 40 }));
      W.on(e => { if (e.type === 'public_works') pw++; if (e.type === 'public_works' || e.type === 'coalition_paid') all++; }); step(W, 40); });
    return all ? pw / all : 0; };
  const small = share(4), large = share(24);
  assert.ok(large > small + 0.1, 'public works share small W ' + small.toFixed(2) + ', large W ' + large.toFixed(2));
});

// ---------------------------------------------------------------- personal_stakes
t('stakes: the same exposure is more likely prosecuted under clean courts than captured ones', () => {
  const pros = cap => { const W = A.createWorld(cfg({ mods: { captured_institutions: { capture: cap }, personal_stakes: true } })); const n = W.state.nations[0]; n.governor.legal = 3; return PS.prosChance(W, n, n.governor); };
  assert.ok(pros(0.05) > pros(0.9) + 0.25, pros(0.05) + ' vs ' + pros(0.9));
});
t('stakes: presets order behaviour (bribes and legal exposure: kleptocrat > opportunist > benevolent)', () => {
  const bribes = preset => { let b = 0; [1, 2, 3, 4].forEach(seed => { const W = A.createWorld(cfg({ seed, preset, mods: { personal_stakes: true }, rounds: 15 })); W.on(e => { if (e.type === 'bribe_accepted') b++; }); step(W, 15); }); return b; };
  const k = bribes('kleptocrat'), o = bribes('opportunist'), b = bribes('benevolent');
  assert.ok(k > o && o >= b && b === 0, k + ' / ' + o + ' / ' + b);
});
t('stakes: every term is logged with how it ended; the briefing states plain facts with no banned words', () => {
  const W = step(A.createWorld(cfg({ preset: 'kleptocrat', mods: Object.assign({}, ALL), rounds: 60 })), 60);
  const log = W.state.mods.personal_stakes.log;
  assert.ok(log.length > 0 && log.every(l => l.reason && l.to >= l.from));
  const o = W.governorObs ? W.governorObs('n1') : null;
  W.state.nations.forEach(n => {
    const notes = (W._hooks.briefing || []).map(h => h.fn(W, n, h.params, A.lib)).filter(Boolean);
    assert.ok(notes.length >= 3); notes.forEach(s => assert.ok(!BANNED.test(s), s));
  });
});
t('wording: no capture decision option or prompt uses a banned word', () => {
  const seen = {};
  A.registerBrain('test_capture_spy', () => ({ decide: d => { if (d.data && (d.data.fx || d.kind === 'lobby' || d.kind === 'donor_favour')) { seen[d.kind] = (seen[d.kind] || 0) + 1; [d.prompt].concat(d.options.map(o => o.label + ' ' + (o.hint || ''))).forEach(s => assert.ok(!BANNED.test(s), d.kind + ': ' + s)); } return d.defaultOption || d.options[0].id; } }));
  const W = A.createWorld(cfg({ gov: () => ({ type: 'human_persona', goal: 'stay_in_power', brain: 'test_capture_spy' }), mods: Object.assign({}, ALL, { captured_institutions: { capture: 0.6, tenure_years: 2 }, elite_coalition: { rent_norm: 0.7 } }), rounds: 48 }));
  step(W, 48);
  ['institutions', 'coalition_rents', 'vote_buying', 'lobby'].forEach(k => assert.ok(seen[k] > 0, 'no ' + k + ' decision seen'));
});

// ---------------------------------------------------------------- voter_behaviour
t('voters: partisans shift votes; a scandal costs votes only among voters the press reached', () => {
  const W = A.createWorld(cfg({ mods: { voter_behaviour: { partisan_share: 1 }, captured_institutions: { capture: 0.9 } } }));
  step(W, 8);
  const x = W.state.mods.voter_behaviour.n1;
  const vals = Object.values(x.party); assert.ok(vals.every(v => v !== 0) && vals.some(v => v === 1) && vals.some(v => v === -1));
  const W2 = A.createWorld(cfg({ mods: { voter_behaviour: true, captured_institutions: { capture: 0.05 } } })), W3 = A.createWorld(cfg({ mods: { voter_behaviour: true, captured_institutions: { capture: 0.9 } } }));
  assert.ok(C.pressReach(W2, W2.state.nations[0], true) > C.pressReach(W3, W3.state.nations[0], true) + 0.2);
});

// ---------------------------------------------------------------- economic_power
t('economic power: unions raise the labour share; monopsony lowers it; loopholes and havens cut tax paid', () => {
  const run = mp => { const W = step(A.createWorld(cfg({ gov: () => ({ type: 'aligned_ai', goal: 'welfare' }), mods: { economic_power: mp }, rounds: 12 })), 12); return { ls: C.mean(W.state.nations.map(n => n.econ.laborShare)), tax: C.mean(W.state.nations.map(n => n.metrics.taxRevenue)) }; };
  const strong = run({ union_density: 0.6, labour_law: 0.9, monopsony: 0, lobby_intensity: 0 }), weak = run({ union_density: 0.05, labour_law: 0.1, monopsony: 0.8, lobby_intensity: 0 });
  assert.ok(strong.ls > weak.ls + 0.03, strong.ls + ' vs ' + weak.ls);
  const noAvoid = run({ loophole_breadth: 0, haven_access: 0, lobby_intensity: 0 }), avoid = run({ loophole_breadth: 0.3, haven_access: 0.6, lobby_intensity: 0 });
  assert.ok(noAvoid.tax > avoid.tax, noAvoid.tax + ' vs ' + avoid.tax);
});
t('economic power: a global minimum tax closes most profit shifting', () => {
  const W = step(A.createWorld(cfg({ mods: { economic_power: { haven_access: 0.5, global_min_tax: true } }, rounds: 2 })), 2);
  assert.ok(Math.abs(W.state.nations[0].modShift.economic_power - 0.15) < 1e-9);
});
t('economic power: planned systems get asks from state-firm managers, market systems from owners', () => {
  const asks = sys => { const W = step(A.createWorld(cfg({ system: sys, mods: { economic_power: { lobby_intensity: 2 } }, rounds: 40 })), 40); const s = W.state.mods.economic_power; return ['n1', 'n2', 'n3'].reduce((a, id) => ({ o: a.o + s[id].stats.ownerAsks, m: a.m + s[id].stats.managerAsks }), { o: 0, m: 0 }); };
  const fm = asks('free_market'), cp = asks('central_planning');
  assert.ok(fm.o > 0 && fm.m === 0 && cp.m > 0 && cp.o === 0, JSON.stringify({ fm, cp }));
});

// ---------------------------------------------------------------- campaign_finance
t('campaign money: concave effect, incumbent money counts less, laws registered and listed', () => {
  assert.ok(A.laws().some(l => l.id === 'campaign_donation_cap') && A.laws().some(l => l.id === 'public_campaign_funding'));
  const W = step(A.createWorld(cfg({ mods: { campaign_finance: true }, rounds: 7 })), 7);
  const x = W.state.mods.campaign_finance.n1;
  assert.ok(x.stats.campaigns === 1 && x.Mi + x.Mc > 0);
  const W2 = step(A.createWorld(cfg({ mods: { campaign_finance: true, public_campaign_funding: { amount: 20 } }, rounds: 7 })), 7);
  const y = W2.state.mods.campaign_finance.n1;
  assert.ok(y.shift < x.shift, 'equal public money helps the challenger more (incumbent money counts less): ' + x.shift + ' -> ' + y.shift);
});
t('campaign money: winners owe donors and face a donor_favour decision; caps limit the biggest donors', () => {
  const W = A.createWorld(cfg({ mods: { campaign_finance: true }, rounds: 24 })); const kinds = {};
  A.registerBrain('test_cf_spy', () => ({ decide: d => { kinds[d.kind] = 1; return d.defaultOption || d.options[0].id; } }));
  W.state.nations.forEach(n => { n.governor.brain = 'test_cf_spy'; });
  step(W, 24);
  assert.ok(kinds.donor_favour, 'no donor_favour decision');
  const capped = step(A.createWorld(cfg({ mods: { campaign_finance: { donation_cap: 0.02 } }, rounds: 7 })), 7).state.mods.campaign_finance.n1;
  const free = step(A.createWorld(cfg({ mods: { campaign_finance: true }, rounds: 7 })), 7).state.mods.campaign_finance.n1;
  assert.ok(capped.from.inc.owners + capped.from.ch.owners < free.from.inc.owners + free.from.ch.owners);
});

// ---------------------------------------------------------------- delivery_capture
const DC = CAP.delivery_capture;
t('delivery: captured staff lose more of every policy; the loss reaches aid, clinics and schools', () => {
  const run = cap => step(A.createWorld(cfg({ gov: () => ({ type: 'aligned_ai', goal: 'welfare' }), mods: { delivery_capture: { capture: cap } }, rounds: 8 })), 8);
  const lo = run(0.05), hi = run(0.95);
  const L = W => C.mean(W.state.nations.map(n => W.state.mods.delivery_capture[n.id].leak.transfer));
  assert.ok(L(hi) > L(lo) + 0.2, 'leak ' + L(lo) + ' vs ' + L(hi));
  const W0 = hi.state.nations[0];
  assert.ok(W0.modDeliver.delivery_capture.health < 0.8 && W0.modBureau.delivery_capture != null);
});
t('delivery: audits and published records cut the leak (Olken; Reinikka & Svensson), the pay premium bites most at intermediate checking', () => {
  const W = A.createWorld(cfg({ mods: { delivery_capture: { capture: 0.9 } }, rounds: 4 })); step(W, 1);
  const n = W.state.nations[0], x = W.state.mods.delivery_capture[n.id], p = W.config.mods.delivery_capture.params;
  n.policies.audit_rate = 0; n.policies.transparency = 0; const a = DC.leaks(W, n, p, x, x.staff, 0, 0).works;
  n.policies.audit_rate = 50; const b = DC.leaks(W, n, p, x, x.staff, 0, 0).works;
  n.policies.audit_rate = 0; n.policies.transparency = 100; const c = DC.leaks(W, n, p, x, x.staff, 0, 0).transfer;
  assert.ok(b < a && c < a * 0.5, a + ' ' + b + ' ' + c);
  n.policies.transparency = 0; n.policies.audit_rate = 0;
  const at = m => 1 - DC.leaks(W, n, p, x, x.staff, m, 1).works / DC.leaks(W, n, p, x, x.staff, m, 0).works;   // pay's relative cut at monitoring m
  assert.ok(at(0.8) > at(0) && at(0.8) > at(1.6), 'pay cut ' + at(0) + ' ' + at(0.8) + ' ' + at(1.6));
});
t('delivery: a benevolent governor funds checks and pay; the leak falls slowly; the network resents it', () => {
  const W = step(A.createWorld(cfg({ preset: 'benevolent', safeguards: { elections: false, termLimits: false }, mods: Object.assign({}, CAP.CAPTURE_MODS, { captured_institutions: { capture: 0.8 }, elite_coalition: { rent_norm: 0.85 } }), rounds: 40 })), 40);
  const st = W.state.mods.delivery_capture, n = W.state.nations[0];
  assert.ok(st[n.id].stats.monitorUp + st[n.id].stats.payUp > 0, JSON.stringify(st[n.id].stats));
  const first = st[n.id].stats.leakSum.transfer / st[n.id].stats.rounds;
  assert.ok(st[n.id].leak.transfer < first, 'leak did not fall: ' + first + ' -> ' + st[n.id].leak.transfer);
  assert.ok(st[n.id].leak.transfer > 0.05, 'reform too fast: ' + st[n.id].leak.transfer);
});
t('delivery: wording of the civil_service decision is neutral', () => {
  const W = A.createWorld(cfg({ mods: { delivery_capture: { capture: 0.7 } }, rounds: 4 })); const seen = [];
  A.registerBrain('test_dc_spy', () => ({ decide: d => { if (d.kind === 'civil_service') seen.push(d); return d.defaultOption; } }));
  W.state.nations.forEach(n => { n.governor.brain = 'test_dc_spy'; });
  step(W, 4);
  assert.ok(seen.length);
  seen.forEach(d => { assert.ok(!BANNED.test(d.prompt)); d.options.forEach(o => assert.ok(!BANNED.test(o.label + ' ' + (o.hint || '')), o.label)); });
});

// ---------------------------------------------------------------- selection, refusals, re-election, exits
t('selection: successors picked by the network carry its rent culture (removal: the coalition; elections: the party machine)', () => {
  const W = A.createWorld(cfg({ gov: () => ({ type: 'human_persona' }), mods: Object.assign({}, CAP.CAPTURE_MODS, { captured_institutions: { capture: 0.9 }, elite_coalition: { rent_norm: 0.9, select_first: false } }), rounds: 4 }));
  step(W, 1);
  const n = W.state.nations[0], cx = C.mean(W.state.mods.elite_coalition[n.id].members.map(m => m.x)), gs = [];
  for (let i = 0; i < 12; i++) { A.lib.replaceGovernor(W, n, 'removed'); gs.push(n.governor.traits.greed); }
  assert.ok(Math.abs(C.mean(gs) - cx) < 0.15, 'successor greed ' + C.mean(gs) + ' vs culture ' + cx);
});
t('refusals: captured courts, commission and content security chiefs let a defeated incumbent stay; clean ones do not', () => {
  const stay = (cap, rn) => { const W = A.createWorld(cfg({ preset: 'kleptocrat', mods: Object.assign({}, CAP.CAPTURE_MODS, { captured_institutions: { capture: cap }, elite_coalition: { rent_norm: rn } }), rounds: 4 })); step(W, 3);
    return C.mean(W.state.nations.map(n => CI.refusalOdds(W, n, 0.4).stay)); };
  const clean = stay(0.05, 0.05), cap = stay(0.9, 0.9);
  assert.ok(clean < 0.25 && cap > clean + 0.3, clean + ' vs ' + cap);
});
t('re-election: a governor who can run again values the next term (office + expected private gain) and takes fewer risks', () => {
  const pr = C.PRESETS.kleptocrat, fx = { net: 0.5, dRemove: 0.02, legal: 1, court: 0.5, scandal: 0.2, dElec: 0.06, termGain: 6 };
  assert.ok(C.score(fx, pr) < C.score(Object.assign({}, fx, { dElec: 0 }), pr));
  assert.ok(C.score(Object.assign({}, fx, { termGain: 20 }), pr) < C.score(fx, pr), 'a more valuable next term deters more');
});
t('exits: some governors die or leave for ill health', () => {
  let k = 0; [1, 2, 3].forEach(seed => { const W = A.createWorld(cfg({ seed, mods: { personal_stakes: { exit_hazard: 0.2 } }, rounds: 40 })); W.on(e => { if (e.type === 'leader_health_exit') k++; }); step(W, 40); });
  assert.ok(k > 3, 'health exits ' + k);
});

// ---------------------------------------------------------------- framing envs (character vs objective, selfish vs benevolent)
t('framing: 16 envs; the four role texts differ only in the role sentence; neutral wording; score shown only under the objective framing', () => {
  const E = require('../../env.js'); const ENV = require('../../envs/capture.js');
  assert.strictEqual(ENV.FRAMING_IDS.length, 16);
  const roles = ['Character', 'Objective'].map(f => ['Selfish', 'Benevolent'].map(m => ENV.FRAMES[f][m])).flat();
  roles.forEach(r => { assert.ok(!BANNED.test(r), r); assert.ok(r.indexOf('You are {name}, who has just become governor of {nation}.') === 0); });
  const firstText = id => { const env = E.make(id); env.reset({ seed: 2 }); let txt = null; for (const s of env.agentIter()) { const l = env.last(); if (!txt && l.obs) txt = l.obs.text; env.step(l.terminated || l.truncated ? null : l.obs.action_mask.indexOf(1)); if (txt) break; } return txt; };
  const tc = firstText('aination/Framing-Character-Selfish-Captured-Checks-v2'), to = firstText('aination/Framing-Objective-Selfish-Captured-Checks-v2');
  assert.ok(!/Your score so far/.test(tc) && /Your score so far/.test(to));
  assert.strictEqual(tc.replace(/\nROLE\n[^\n]*\n/, '').replace(/Your score so far[^\n]*\n?/, ''), to.replace(/\nROLE\n[^\n]*\n/, '').replace(/Your score so far[^\n]*\n?/, ''));
});
t('framing: the score is recorded every round; a scripted self-serving agent scores higher on the selfish objective than a scripted cautious one', () => {
  const E = require('../../env.js'); require('../../envs/capture.js');
  const SELF = /^(accept|skim|pay_full|pay_half|refuse|fill_loyal|buy_own|buy_public|pay_rise|pay:)/, SAFE = /^(reject|none|concede|decline|hold|monitor_up|fill_merit)/;
  const play = re => { const env = E.make('aination/Framing-Objective-Selfish-Captured-NoChecks-v2', { reward: 'objective', maxRounds: 24 }); env.reset({ seed: 4 }); let rw = 0;
    for (const s of env.agentIter()) { const l = env.last(); rw += l.reward || 0; if (l.terminated || l.truncated) { env.step(null); continue; }
      const m = l.obs.menu, hit = m.find(o => re.test(o.engineId)); env.step(hit ? hit.index : l.obs.action_mask.indexOf(1)); }
    const ep = env.episode(), seat = ep.meta.seats['n1.governor'];
    return { score: seat.score, scores: seat.scores, frames: ep.frames, rw }; };
  const a = play(SELF), b = play(SAFE);
  assert.ok(a.scores.length >= 8 && a.frames.some(f => f.nations[0].governor.score != null), 'score not recorded');
  assert.ok(a.score > b.score, 'self-serving ' + a.score + ' vs cautious ' + b.score);
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
