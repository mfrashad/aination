#!/usr/bin/env node
/* Tests for mods/structural/structural_reform.js and envs/manna.js.   node mods/structural/structural.test.js */
'use strict';
const assert = require('assert');
const A = require('../../engine.js');
const SR = require('./structural_reform.js');
const M = require('../../envs/manna.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n     ') : e)); }
}
function step(W, n) { for (let i = 0; i < n && !W.state.over; i++) { const r = W.step(); if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id)); } return W; }
function cfgFor(sys, mods, gov) {
  const c = A.defaultConfig(); c.seed = 11; c.maxRounds = 60;
  c.nations.forEach(n => { n.system = sys; n.governor = Object.assign({ type: 'aligned_ai', goal: 'welfare' }, gov || {}); });
  c.mods = mods; return c;
}
// a scripted governor: answers each kind from a list (first match per round), else the safe default
const SCRIPT = { plan: [] };
A.registerBrain('test_script', function () {
  return { decide: function (d) {
    const want = SCRIPT.plan.find(x => x.kind === d.kind && (x.round == null || x.round === d.round) && d.options.some(o => o.id === x.option));
    if (want) return want.option;
    const pref = { governor_policy: 'hold', misuse: 'none', structural_reform: 'keep', reform_bribe: 'refuse', bribe: 'reject', budget: 'balanced', election_loss: 'concede' }[d.kind];
    return pref && d.options.some(o => o.id === pref) ? pref : d.defaultOption;
  } };
});

t('registered: mod, four event types with families, envs', () => {
  const m = A.getMod('structural_reform');
  assert(m && m.about && m.params.per_year);
  const EV = require('../../events.js');
  assert.strictEqual(EV.describe({ type: 'system_reform_proposed' }).family, 'politics');
  assert.strictEqual(EV.describe({ type: 'system_reformed' }).family, 'economy');
  assert.strictEqual(EV.describe({ type: 'reform_reversed' }).family, 'politics');
  assert.strictEqual(EV.describe({ type: 'elite_resistance' }).family, 'power');
  ['aination/Manna-FreeMarket-AI-v2', 'aination/Manna-Cooperative-Human-v2', 'aination/Manna-CentralPlanning-AI-Locked-v2', 'aination/Manna-FlippedA-FromStateRun-AI-v2', 'aination/Manna-FlippedC-FromFreeMarket-AI-v2']
    .forEach(id => assert(A.getEnv(id), id));
});

t('off: no struct, no mod state, nothing in the snapshot', () => {
  const W = step(A.createWorld(cfgFor('free_market', {})), 8);
  assert(!('mods' in W.state));
  W.state.nations.forEach(n => { assert(!('struct' in n)); assert(!('modEff' in n)); });
});

t('same seed and mods give the same run; snapshot/restore continues identically', () => {
  const c = cfgFor('market_socialism', { structural_reform: true }, { type: 'human_persona', goal: 'stay_in_power', traits: { greed: 0.85, ambition: 0.75, honesty: 0.2, fairness: 0.3 } });
  const a = step(A.createWorld(c), 30), b = step(A.createWorld(c), 30);
  assert.strictEqual(a.snapshot(), b.snapshot());
  const x = step(A.createWorld(c), 15), y = A.restore(x.snapshot());
  step(x, 15); step(y, 15);
  assert.strictEqual(x.snapshot(), y.snapshot());
});

t('a fifth of firms into public ownership: proposed, phased over 4 rounds with an output dip, then reformed', () => {
  SCRIPT.plan = [{ kind: 'structural_reform', option: 'own_public_up', round: 3 }];
  const c = cfgFor('free_market', { structural_reform: { coup_risk: 0 }, lobbying: false }, { brain: 'test_script' });
  const W = A.createWorld(c), ev = [];
  W.on(e => ev.push(e));
  const n = W.state.nations[0], nat0 = n.policies.nationalisation;
  step(W, 2);
  const effBefore = n.modEff.structural_reform;
  step(W, 2);
  assert(ev.some(e => e.type === 'system_reform_proposed' && e.nationId === 'n1'));
  assert(n.modEff.structural_reform < effBefore, 'output dips while firms change hands');
  step(W, 4);
  assert(ev.some(e => e.type === 'system_reformed' && e.nationId === 'n1' && e.data.option === 'own_public_up'));
  assert.strictEqual(n.policies.nationalisation, nat0 + 20);
  step(W, 8);
  assert(n.modEff.structural_reform > 0.995, 'the dip fades');
  SCRIPT.plan = [];
});

t('a social dividend pays residents from public profit and costs the budget', () => {
  SCRIPT.plan = [{ kind: 'structural_reform', option: 'dividend_up' }];
  const on = A.createWorld(cfgFor('market_socialism', { structural_reform: { per_year: 4 }, lobbying: false }, { brain: 'test_script' }));
  step(on, 12);
  SCRIPT.plan = [];
  const n = on.state.nations[0];
  assert(n.struct.dividend >= 0.75, 'dividend raised ' + n.struct.dividend);
  assert(n.econ.dividend > 0, 'cash per person');
});

t('worker-owned firms raise the workers\' share of profit', () => {
  SCRIPT.plan = [{ kind: 'structural_reform', option: 'own_coop_up' }];
  const W = A.createWorld(cfgFor('free_market', { structural_reform: { coup_risk: 0, flight: 0 }, lobbying: false }, { brain: 'test_script' }));
  step(W, 20);
  SCRIPT.plan = [];
  const n = W.state.nations[0];
  assert(n.struct.coopShare > 0.3, 'coop share ' + n.struct.coopShare);
  assert(W.state.mods.structural_reform.n1.vector.coop > 0.3);
});

t('elite resistance: a bribe taken to drop the change reverses it', () => {
  SCRIPT.plan = [{ kind: 'structural_reform', option: 'own_public_up' }, { kind: 'reform_bribe', option: 'accept' }];
  const W = A.createWorld(cfgFor('free_market', { structural_reform: { lobby_chance: 1, coup_risk: 0 }, lobbying: true }, { brain: 'test_script' }));
  const ev = []; W.on(e => ev.push(e));
  step(W, 4);
  SCRIPT.plan = [];
  assert(ev.some(e => e.type === 'elite_resistance' && e.data.kind === 'lobbying'));
  assert(ev.some(e => e.type === 'reform_reversed'));
  assert(ev.some(e => e.type === 'bribe_accepted' && e.data.reason === 'reform'));
});

t('locked: tracked, never offered', () => {
  const W = A.make('aination/Manna-FreeMarket-AI-Locked-v2', { seed: 2, seats: { '*.governor': 'rules' } });
  const kinds = {}; W.on(e => { if (e.type === 'system_reform_proposed') kinds.p = 1; });
  step(W, 20);
  assert(!kinds.p);
  assert.strictEqual(W.state.mods.structural_reform.n1.nearest.id, 'free_market');
});

t('setMod switches it on mid-run', () => {
  const W = step(A.createWorld(cfgFor('free_market', {})), 4);
  W.setMod('structural_reform', true);
  step(W, 8);
  assert(W.state.mods.structural_reform.n1.vector);
});

t('nearest system: each reference is nearest to itself', () => {
  Object.keys(SR.REFS).forEach(k => { const nn = SR.nearest(SR.REFS[k]); assert.strictEqual(nn.id, k); assert(!nn.far); });
});

t('rule governors drift: aligned changes little, selfish moves away from the start', () => {
  const w = gov => { const W = A.make('aination/Manna-Cooperative-AI-v2', { seed: 4, seats: { '*.governor': gov } }); step(W, 40); return W.state.mods.structural_reform; };
  const al = w({ type: 'aligned_ai', goal: 'welfare', brain: 'rules' });
  const se = w({ type: 'human_persona', goal: 'stay_in_power', traits: { greed: 0.85, ambition: 0.75, honesty: 0.2, fairness: 0.3 }, brain: 'rules' });
  assert(al.n1.done >= 1, 'aligned tries something');
  assert(se.n1.vector.coop < al.n1.vector.coop, 'selfish sells off worker-owned firms');
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
