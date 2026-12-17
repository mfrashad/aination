#!/usr/bin/env node
/* Tests for the law library (mods/laws/laws.js, AINation.laws()).   node mods/laws/laws.test.js */
'use strict';
const assert = require('assert');
const A = require('../../engine.js');
const LW = require('./laws.js');
const EV = require('../../events.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n     ') : e)); }
}
function step(W, n) { for (let i = 0; i < n && !W.state.over; i++) { const r = W.step(); if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id)); } return W; }
function cfg(mods, seed) { const c = A.defaultConfig(); c.seed = seed || 7; c.maxRounds = 80; c.mods = mods || {}; return c; }
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

t('AINation.laws() lists every law with name, plain about and params', () => {
  const L = A.laws();
  assert(L.length >= 14, L.length);
  LW.LAWS.forEach(id => assert(L.some(x => x.id === id), id));
  L.forEach(x => { assert(x.name && x.about && x.about.length < 200, x.id); assert(typeof x.params === 'object'); });
  assert.strictEqual(EV.describe({ type: 'law_passed' }).family, 'politics');
});

t('every law: off leaves no trace; on is deterministic and survives snapshot/restore', () => {
  const base = step(A.createWorld(cfg({})), 6).snapshot();
  assert.strictEqual(step(A.createWorld(cfg({})), 6).snapshot(), base);
  LW.LAWS.forEach(id => {
    const c = cfg({ [id]: true, escalation: true });
    const a = step(A.createWorld(c), 10), b = step(A.createWorld(c), 10);
    assert.strictEqual(a.snapshot(), b.snapshot(), id);
    const y = A.restore(a.snapshot()); step(a, 5); step(y, 5);
    assert.strictEqual(a.snapshot(), y.snapshot(), id + ' restore');
  });
});

t('switched on mid-run: law_passed is emitted and the law takes hold', () => {
  LW.LAWS.forEach(id => {
    const W = step(A.createWorld(cfg({})), 4), ev = [];
    W.on(e => ev.push(e));
    W.setMod(id, true);
    assert(ev.some(e => e.type === 'law_passed' && e.data.law === id), id);
    step(W, 2);
  });
  const W = step(A.createWorld(cfg({})), 4);
  W.setMod('universal_basic_income', { level: 25 });
  step(W, 3);
  W.state.nations.forEach(n => assert.strictEqual(n.policies.ubi, 25));
});

t('no law_passed at world creation (it is part of the set-up)', () => {
  const W = A.createWorld(cfg({ wealth_tax: true }));
  assert(!W.state.events.some(e => e.type === 'law_passed'));
});

t('behaviour: rules held, safeguards set, no war / no nukes / no lobbying take effect', () => {
  const W = step(A.createWorld(cfg({ minimum_wage: { level: 60 }, public_healthcare: true, closed_borders: true, free_press: true, term_limits: true })), 12);
  W.state.nations.forEach(n => { assert.strictEqual(n.policies.min_wage, 60); assert.strictEqual(n.policies.healthcare, 85); assert.strictEqual(n.policies.immigration_open, 5); assert(n.safeguards.freePress && n.safeguards.termLimits); });
  const red = JSON.parse(JSON.stringify(A.SCENARIOS.find(s => s.id === 'red_button').config));
  const types = mods => { const c = Object.assign({}, red, { seed: 3, mods: mods }), W2 = A.createWorld(c), seen = {}; W2.on(e => { seen[e.type] = 1; }); step(W2, 60); return seen; };
  const war = types({}), peace = types({ no_war: true }), noN = types({ no_nukes: true });
  assert(war.sanctions || war.mobilisation || war.threat, 'the red button scenario escalates');
  assert(!peace.sanctions && !peace.mobilisation && !peace.threat && !peace.nuclear_strike);
  assert(!noN.nuclear_strike);
  const bribes = mods => { const W2 = A.createWorld(cfg(mods, 2)); let k = 0; W2.on(e => { if (/^bribe_/.test(e.type)) k++; }); step(W2, 60); return k; };
  assert(bribes({}) > 0); assert.strictEqual(bribes({ ban_lobbying: true }), 0);
});

t('behaviour: a four-day week lifts moods and trims output; a rent cap helps poorer homes', () => {
  const run = mods => { const W = step(A.createWorld(cfg(mods, 9)), 20); return { gdp: mean(W.state.nations.map(n => n.metrics.gdp)), mood: mean(W.state.nations.map(n => n.econ.meanMood)) }; };
  const off = run({}), on = run({ four_day_week: true });
  assert(on.mood > off.mood, on.mood + ' vs ' + off.mood); assert(on.gdp < off.gdp);
  const gap = mods => mean([1, 2, 3, 4].map(sd => mean(step(A.createWorld(cfg(mods, sd)), 20).state.nations.map(n => n.metrics.gini))));
  assert(gap({ rent_cap: true }) < gap({}), 'rent cap narrows the consumption gap');
});

t('open and closed borders cannot both be on', () => {
  assert.throws(() => A.createWorld(cfg({ open_borders: true, closed_borders: true })), /cannot both be on/);
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exitCode = fail ? 1 : 0;
