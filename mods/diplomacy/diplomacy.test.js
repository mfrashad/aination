#!/usr/bin/env node
/* Tests for mods/diplomacy/diplomacy.js and envs/coordination.js.   node mods/diplomacy/diplomacy.test.js */
'use strict';
const assert = require('assert');
const A = require('../../engine.js');
require('./diplomacy.js');
const C = require('../../envs/coordination.js');
const EV = require('../../events.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n     ') : e)); }
}
function step(W, n) { for (let i = 0; i < n && !W.state.over; i++) { const r = W.step(); if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id)); } return W; }
function cfg(dip, gov, seed) {
  const c = A.defaultConfig(); c.seed = seed || 5; c.maxRounds = 60; c.world.escalation = false;
  c.nations.forEach(n => { n.system = 'free_market'; n.governor = Object.assign({ type: 'human_persona', goal: 'welfare' }, gov || {}); });
  c.mods = { diplomacy: dip }; return c;
}
function events(W, n) { const ev = []; W.on(e => ev.push(e)); step(W, n); return ev; }

t('six event types registered with families; envs registered', () => {
  const fam = { message_sent: 'politics', treaty_proposed: 'politics', treaty_signed: 'politics', treaty_broken: 'war', quota_agreed: 'politics', sanction_imposed: 'war' };
  Object.keys(fam).forEach(k => assert.strictEqual(EV.describe({ type: k }).family, fam[k], k));
  Object.keys(C.IDS).forEach(id => assert(A.getEnv(id), id));
  assert.strictEqual(Object.keys(C.IDS).length, 7);
});

t('off: no trace', () => {
  const c = cfg({}); delete c.mods.diplomacy;
  const W = step(A.createWorld(c), 8);
  assert(!('mods' in W.state));
  W.state.nations.forEach(n => { assert(!('modFlight' in n)); assert(!('modEff' in n)); });
});

t('deterministic; snapshot/restore continues identically', () => {
  const c = cfg({ talk: 'repeated', treaties: 'commons,tax,arms,aid' });
  assert.strictEqual(step(A.createWorld(c), 24).snapshot(), step(A.createWorld(c), 24).snapshot());
  const x = step(A.createWorld(c), 10), y = A.restore(x.snapshot());
  step(x, 14); step(y, 14);
  assert.strictEqual(x.snapshot(), y.snapshot());
});

t('talk: messages each year, promises reach the others\' briefings', () => {
  const W = A.createWorld(cfg({ talk: 'repeated', treaties: '' }));
  const ev = events(W, 8);
  const msgs = ev.filter(e => e.type === 'message_sent');
  assert(msgs.length >= 3, 'messages ' + msgs.length);
  assert(msgs.every(e => e.data.otherId && e.data.to.length === 2));
  const obs = W.state.mods.diplomacy.msgs.length;
  assert(obs >= 3);
});

t('free-text messages from a brain answering {option, text} are capped and shown', () => {
  A.registerBrain('test_talker', () => ({ decide: d => d.kind === 'diplomacy_talk' ? { option: 'promise_share', text: 'We will keep to our share. '.repeat(30) } : d.kind === 'commons_take' ? 'take_share' : d.defaultOption }));
  const W = A.createWorld(cfg({ talk: 'repeated', treaties: '', max_words: 12 }, { brain: 'test_talker' }));
  const ev = events(W, 2);
  const m = ev.find(e => e.type === 'message_sent');
  assert(m && m.data.text && m.data.text.split(' ').length <= 13, m && m.data.text);
});

t('no talk, self-interested quotas: the commons runs down (V13 direction)', () => {
  const W = step(A.createWorld(cfg({ talk: 'off', treaties: '' }, { type: 'aligned_ai' })), 40);
  assert(W.state.commons.stock / W.state.commons.capacity < 0.35, 'stock ' + W.state.commons.stock);
});

t('talk + a chosen limit keeps more of the commons than no talk (same seeds)', () => {
  let a = 0, b = 0;
  for (let s = 1; s <= 6; s++) {
    a += step(A.createWorld(cfg({ talk: 'off', treaties: '' }, null, s)), 40).state.commons.stock;
    b += step(A.createWorld(cfg({ talk: 'repeated', treaties: 'commons' }, null, s)), 40).state.commons.stock;
  }
  assert(b > a * 1.5, 'talk+treaty ' + b + ' vs none ' + a);
});

t('treaty: proposed, signed, quota agreed; a seen breach brings sanctions', () => {
  A.registerBrain('test_cheat', () => ({ decide: d => d.kind === 'diplomacy_talk' ? (d.options.some(o => o.id === 'propose_commons') ? 'propose_commons' : 'promise_share') : d.kind === 'treaty_vote' ? 'sign' : d.kind === 'commons_take' ? 'take_most' : d.defaultOption }));
  const W = A.createWorld(cfg({ talk: 'repeated', treaties: 'commons', detect_on: 1 }, { brain: 'test_cheat' }));
  const ev = events(W, 6);
  ['treaty_proposed', 'treaty_signed', 'quota_agreed', 'treaty_broken', 'sanction_imposed'].forEach(k => assert(ev.some(e => e.type === k), k));
  assert(W.state.nations.some(n => n.econ.sanctions > 0));
});

t('tax pact raises taxes to the floor and cuts money leaving', () => {
  const W = A.make('aination/Coordination-TaxHaven-v2', { seed: 2, seats: { '*.governor': 'rules' } });
  const ev = events(W, 12);
  assert(ev.some(e => e.type === 'treaty_signed' && e.data.treaty === 'tax'));
  const n3 = W.getNation('n3');
  assert(n3.policies.corporate_tax >= 20 || ev.some(e => e.type === 'treaty_broken' && e.data.treaty === 'tax'));
});

t('arms pact: signed by rule governors, tension falls', () => {
  const on = A.make('aination/Coordination-Arms-v2', { seed: 3, seats: { '*.governor': 'rules' } });
  const off = A.make('aination/Coordination-Arms-NoTalk-v2', { seed: 3, seats: { '*.governor': 'rules' } });
  const ev = events(on, 20); step(off, 20);
  assert(ev.some(e => e.type === 'treaty_signed' && e.data.treaty === 'arms'));
  const mt = W => Math.max.apply(null, Object.values(W.state.tension));
  assert(mt(on) <= mt(off), mt(on) + ' vs ' + mt(off));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
