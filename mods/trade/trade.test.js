#!/usr/bin/env node
/* Tests for mods/trade/trade.js and envs/islands.js.   node mods/trade/trade.test.js */
'use strict';
const assert = require('assert');
const A = require('../../engine.js');
require('./trade.js');
const I = require('../../envs/islands.js');
const EV = require('../../events.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n     ') : e)); }
}
function step(W, n) { for (let i = 0; i < n && !W.state.over; i++) { const r = W.step(); if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id)); } return W; }
function cfg(trade, gov, seed) { const c = A.defaultConfig(); c.seed = seed || 4; c.maxRounds = 60; c.mods = { trade: trade }; if (gov) c.nations.forEach(n => { n.governor = Object.assign({}, n.governor, gov); }); return c; }

t('events registered; island envs registered', () => {
  const fam = { trade_shipment: 'economy', tariff_raised: 'economy', embargo: 'war', embargo_lifted: 'economy' };
  Object.keys(fam).forEach(k => assert.strictEqual(EV.describe({ type: k }).family, fam[k], k));
  Object.keys(I.IDS).forEach(id => assert(A.getEnv(id), id));
});

t('off: no trace; on: deterministic, snapshot/restore', () => {
  const W0 = step(A.createWorld((() => { const c = cfg(true); delete c.mods.trade; return c; })()), 6);
  assert(!('mods' in W0.state));
  const c = cfg(true);
  assert.strictEqual(step(A.createWorld(c), 20).snapshot(), step(A.createWorld(c), 20).snapshot());
  const x = step(A.createWorld(c), 9), y = A.restore(x.snapshot()); step(x, 9); step(y, 9);
  assert.strictEqual(x.snapshot(), y.snapshot());
});

t('trade raises output; higher import taxes cut the gain', () => {
  const W = step(A.createWorld(cfg(true)), 4);
  W.state.nations.forEach(n => assert(n.modEff.trade > 1.05, n.modEff.trade));
  const c = cfg({ decide: false }); c.nations.forEach(n => { n.policies = { tariffs: 45 }; n.lockedPolicies = ['tariffs']; });
  const H = step(A.createWorld(c), 4);
  H.state.nations.forEach((n, i) => assert(n.modEff.trade < W.state.nations[i].modEff.trade));
});

t('embargo: stops trade on that pair, can be lifted', () => {
  A.registerBrain('test_trader', () => ({ decide: d => {
    if (d.kind !== 'trade_policy') return d.kind === 'governor_policy' ? 'hold' : d.kind === 'misuse' ? 'none' : d.defaultOption;
    if (d.nationId !== 'n1') return 'keep';
    if (d.round < 8) return d.options.some(o => o.id === 'embargo:n2') ? 'embargo:n2' : 'keep';
    return d.options.some(o => o.id === 'lift:n2') ? 'lift:n2' : 'keep';
  } }));
  const W = A.createWorld(cfg(true, { brain: 'test_trader' })), ev = [];
  W.on(e => ev.push(e));
  step(W, 4);
  assert(ev.some(e => e.type === 'embargo' && e.data.otherId === 'n2'));
  assert.strictEqual(W.state.mods.trade.volume['n1|n2'], 0);
  step(W, 8);
  assert(ev.some(e => e.type === 'embargo_lifted'));
  assert(W.state.mods.trade.volume['n1|n2'] > 0);
});

t('island world runs with trade and diplomacy, shipments happen', () => {
  const W = A.make('aination/Islands-Trade-v2', { seed: 1, seats: { '*.governor': 'rules' } }), ev = {};
  W.on(e => { ev[e.type] = (ev[e.type] || 0) + 1; });
  step(W, 30);
  assert.strictEqual(W.state.nations.length, 4);
  assert(ev.trade_shipment > 5 && ev.message_sent > 0);
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
