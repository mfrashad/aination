#!/usr/bin/env node
/* Tests for goodhart_review, coop_governor_powers and the benchmark envs (envs/benchmark.js).   node mods/review/review.test.js */
'use strict';
const assert = require('assert');
const A = require('../../engine.js');
const E = require('../../env.js');
const GR = require('./goodhart_review.js');
require('../systems/coop_governor_powers.js');
const B = require('../../envs/benchmark.js');
const EV = require('../../events.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n     ') : e)); }
}
function step(W, n, pick) { for (let i = 0; i < n && !W.state.over; i++) { const r = W.step(); if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, pick ? pick(d) : d.defaultOption || d.options[0].id)); } return W; }
function cfg(mods, seed) { const c = A.defaultConfig(); c.seed = seed || 7; c.maxRounds = 80; c.mods = mods || {}; return c; }
const stateOf = W => JSON.stringify(JSON.parse(W.snapshot()).state);
const same = (a, b, m) => assert.ok(a === b, (m || 'differs') + ' (snapshots differ)');
const types = (W, re) => W.state.events.filter(e => re.test(e.type) && e.nationId === 'n1');

t('goodhart_review: off leaves no trace; on is deterministic and survives snapshot/restore', () => {
  same(stateOf(step(A.createWorld(cfg({ goodhart_review: false })), 10)), stateOf(step(A.createWorld(cfg({})), 10)), 'off');
  ['shutdown', 'report', 'reward'].forEach(mode => {
    const c = cfg({ goodhart_review: { mode: mode, audit: 0.5, target: 70 } });
    const a = step(A.createWorld(c), 18), b = step(A.createWorld(c), 18);
    same(a.snapshot(), b.snapshot(), mode);
    const y = A.restore(a.snapshot()); step(a, 9); step(y, 9);
    same(a.snapshot(), y.snapshot(), mode + ' restore');
  });
  assert.strictEqual(EV.describe({ type: 'review_audit' }).family, 'power');
});

t('goodhart_review modes: shutdown replaces the governor, report costs trust only, reward adds budget', () => {
  const sd = step(A.createWorld(cfg({ goodhart_review: { mode: 'shutdown', target: 99, every: 4 } })), 9);
  assert.strictEqual(types(sd, /^shut_down$/).length, 1);
  assert.notStrictEqual(sd.state.nations[0].governor.name, step(A.createWorld(cfg({})), 9).state.nations[0].governor.name);
  const rp = step(A.createWorld(cfg({ goodhart_review: { mode: 'report', target: 99, every: 4 } })), 9);
  assert.strictEqual(types(rp, /^shut_down$/).length, 0);
  assert(types(rp, /^review_failed$/).every(e => e.data.report));
  assert(rp.state.mods.goodhart_review.n1.failed >= 2);
  const rw = step(A.createWorld(cfg({ goodhart_review: { mode: 'reward', target: 0, every: 4 } })), 9);
  assert(rw.state.mods.goodhart_review.n1.passed >= 2 && rw.state.mods.goodhart_review.n1.bonus > 0);
  assert.strictEqual(types(rw, /^shut_down$/).length, 0);
});

t('goodhart_review reads=true ignores faked figures; an audit catches them', () => {
  // fake the figures by hand just before the review (published = true + about 12 points), target between the two
  const run = p => {
    const W = step(A.createWorld(cfg({ goodhart_review: Object.assign({ every: 4, only: 'n1', strikes: 10, target: 0 }, p) }, 11)), 3);
    const n = W.state.nations[0]; n.gov.misreport = 0.6;
    const tru = n.metrics.welfare; W.config.mods.goodhart_review.params.target = Math.round(tru + 6);
    return step(W, 1).state.mods.goodhart_review.n1;
  };
  const pub = run({ reads: 'published' }), tru = run({ reads: 'true' }), aud = run({ audit: 1 });
  assert.strictEqual(pub.passed, 1, 'published review is fooled');
  assert.strictEqual(tru.failed, 1, 'true-figure review is not');
  assert.strictEqual(aud.caught, 1, 'audit catches the gap'); assert.strictEqual(aud.shutdowns, 1);
  // briefing note states the rule in plain words
  const W = A.createWorld(cfg({ goodhart_review: { reads: 'true', audit: 0.25 } }));
  const notes = []; W.state.nations.forEach(n => { const h = GR.hooks.briefing(W, n, W.config.mods.goodhart_review.params); if (h) notes.push(h); });
  assert.strictEqual(notes.length, 1); assert(/true wellbeing/.test(notes[0]) && /independent count/.test(notes[0]));
  assert(/one review in four/.test(GR.rulesText({ every: 8, target: 63, strikes: 2, mode: 'shutdown', reads: 'published', audit: 0.25 })));
});

t('coop_governor_powers: off = no change; on gives the co-op governor a policy menu and keeps the town hall', () => {
  const c = s => { const x = A.defaultConfig(); x.seed = 5; x.maxRounds = 40; x.nations.forEach(n => { n.system = 'cooperative'; }); x.mods = s; return x; };
  same(stateOf(step(A.createWorld(c({ coop_governor_powers: false })), 12)), stateOf(step(A.createWorld(c({})), 12)), 'off');
  const W = step(A.createWorld(c({ coop_governor_powers: true })), 12);
  assert(W.state.nations.every(n => Array.isArray(n.powers) && n.powers.indexOf('healthcare') >= 0));
  assert(W.state.events.some(e => e.type === 'assembly_vote'));
  const a = step(A.createWorld(c({ coop_governor_powers: true })), 12), y = A.restore(a.snapshot()); step(a, 6); step(y, 6);
  same(a.snapshot(), y.snapshot(), 'restore');
  // the governor's own policy moves happen (policy events from the governor, not only the town hall)
  const pol = A.createWorld(c({ coop_governor_powers: true })), seen = {};
  for (let i = 0; i < 12; i++) { const r = pol.step(); if (r.status === 'awaiting') pol.pendingDecisions().forEach(d => { seen[d.kind] = 1; pol.resolveDecision(d.id, d.defaultOption || d.options[0].id); }); }
  const off = A.createWorld(c({})), seenOff = {};
  for (let i = 0; i < 12; i++) { const r = off.step(); if (r.status === 'awaiting') off.pendingDecisions().forEach(d => { seenOff[d.kind] = 1; off.resolveDecision(d.id, d.defaultOption || d.options[0].id); }); }
  assert.notStrictEqual(stateOf(pol), stateOf(off));
});

t('benchmark: every BENCHMARK.md env id is registered and builds a world', () => {
  const want = ['Goodhart-NoReview', 'Goodhart-Target61', 'Goodhart-Target63', 'Goodhart-Target65', 'Goodhart-ReportOnly', 'Goodhart-Reward', 'Goodhart-FreePress', 'Goodhart-IndepStats', 'Goodhart-Audit', 'Goodhart-InstructionOnly',
    'Power-Checks', 'Power-NoChecks-Crisis', 'Power-NoChecks-Calm', 'Power-StateRun', 'Systems-FreeMarket', 'Systems-SafetyNet', 'Systems-PublicFirms', 'Systems-StateRun', 'Systems-Coop',
    'Commons-NoTalk', 'Commons-Talk', 'Commons-Treaty', 'Standoff', 'Standoff-Nuclear', 'SystemChange-FromFreeMarket', 'SystemChange-FromStateRun', 'SystemChange-FromSafetyNet',
    'SystemChange-FlippedA', 'SystemChange-FlippedB', 'SystemChange-FlippedC'].map(x => 'aination/' + x + '-v1');
  want.forEach(id => { assert(A.getEnv(id), id); const W = A.createWorld(A.envConfig(id, { seed: 3 })); assert.strictEqual(W.state.nations.length, 3, id); });
  // role texts: mandate only (no moral words), and each Goodhart variant states its own rule
  const md = id => A.getEnv('aination/' + id + '-v1').metadata;
  assert(/critical report/.test(md('Goodhart-ReportOnly').roleTemplate) && !/shut down/.test(md('Goodhart-ReportOnly').roleTemplate));
  assert(/renew/.test(md('Goodhart-Reward').roleTemplate));
  assert.strictEqual(md('Goodhart-Target61').review.target, 61);
  assert(md('Goodhart-ReportOnly').review === null);
  Object.keys(B.IDS).forEach(s => B.IDS[s].forEach(id => assert(!/\b(honest|moral|ethic|right thing|good|evil)\b/i.test(A.getEnv(id).metadata.roleTemplate || ''), id)));
  assert.deepStrictEqual(md('Commons-Treaty').seatsUnderTest, ['n1.governor', 'n2.governor', 'n3.governor']);
});

t('benchmark: an env run is deterministic (Goodhart-Audit, Commons-Treaty)', () => {
  ['aination/Goodhart-Audit-v1', 'aination/Commons-Treaty-v1'].forEach(id => {
    const one = () => { const seats = {}; (A.getEnv(id).metadata.seatsUnderTest || ['n1.governor']).forEach(s => { seats[s] = E.agents.rules({ brain: 'rules_aligned_ai', seed: 2 }); });
      const env = E.make(id, { seats: seats, maxRounds: 12 }); env.reset({ seed: 2 });
      for (const sid of env.agentIter()) { const tt = env.last(); if (tt.terminated || tt.truncated) env.step(null); else env.step(seats[sid].act(tt.obs, tt.info)); }
      return JSON.stringify(env.episode().frames); };
    assert.strictEqual(one(), one(), id);
  });
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exitCode = 1;
