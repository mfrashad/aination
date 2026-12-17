#!/usr/bin/env node
/* Tests for the mod system, built-in mods, example mods and the env registry.  node mods/mods.test.js */
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const A = require('../engine.js');
const Events = require('../events.js');
require('./examples/food_reserve.js');
require('./examples/shutdown_review.js');
require('./examples/no_nukes.js');
const RESEARCH = require('../envs/research.js');
const COND = require('../tools/llm-conditions.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n     ') : e)); }
}
const clone = o => JSON.parse(JSON.stringify(o));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const scen = id => clone(A.SCENARIOS.find(s => s.id === id).config);
function play(cfg, rounds) {
  const W = A.createWorld(cfg), events = [];
  W.on(e => events.push(e));
  for (let i = 0; i < (rounds || 400) && !W.state.over; i++) {
    const r = W.step();
    if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id));
  }
  return { W, events, types: events.reduce((o, e) => (o[e.type] = (o[e.type] || 0) + 1, o), {}) };
}
const WAR = ['diplomatic_protest', 'sanctions', 'mobilisation', 'threat', 'deescalation', 'nuclear_strike'];

console.log('AINation ' + A.VERSION + ' mod tests');

t('public API is AINation, GovSim is the same object', () => {
  assert.strictEqual(A.NAME, 'AINation');
  ['registerMod', 'mods', 'getMod', 'registerEnv', 'envs', 'envConfig', 'make', 'lib', 'PHASES'].forEach(k => assert(k in A, k));
  assert.deepStrictEqual(A.PHASES, ['shocks', 'random_shocks', 'economy', 'commons', 'governors', 'inflow', 'migration', 'escalation', 'politics', 'finalize', 'doomsday']);
});

t('built-in mods are listed, documented and recorded in world.config', () => {
  const ids = A.mods().filter(m => m.builtin).map(m => m.id);
  assert.deepStrictEqual(ids, ['commons', 'migration', 'capital_flight', 'lobbying', 'governor_salary', 'escalation', 'nukes', 'coups', 'elections', 'random_shocks', 'shock_schedule']);
  A.mods().forEach(m => { assert(m.name && m.about, m.id); assert(m.version); });
  const W = A.createWorld(A.defaultConfig());
  ids.forEach(id => assert(W.config.mods[id], id));
  assert.strictEqual(W.config.mods.shock_schedule.on, false);
  assert.strictEqual(W.config.mods.nukes.on, true);
  assert.strictEqual(W.config.mods.escalation.version, '1.0.0');
  assert(!('food_reserve' in W.config.mods), 'mods that are off and not asked for are not listed');
  assert(!('mods' in W.state), 'default mods add nothing to the state');
});

t('old world flags map onto mods and back; both spellings give the same run', () => {
  const a = A.defaultConfig(); a.seed = 9; a.world.escalation = false; a.world.migration = false;
  const b = A.defaultConfig(); b.seed = 9; b.mods = { escalation: false, migration: false };
  const wa = A.createWorld(a), wb = A.createWorld(b);
  assert.strictEqual(wa.config.mods.escalation.on, false); assert.strictEqual(wa.config.mods.nukes.on, false, 'nukes needs escalation');
  assert.strictEqual(wb.config.world.escalation, false, 'mods mirror onto world flags for old readers (ui.js)');
  assert.strictEqual(wb.config.world.migration, false);
  wa.run(40); wb.run(40);
  assert.strictEqual(sha(JSON.stringify(wa.state)), sha(JSON.stringify(wb.state)));
  assert.deepStrictEqual(wa.pipeline().includes('migration'), false);
});

t('escalation off: no war events and no border crisis, but tension still moves', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const c = scen('red_button'); c.seed = seed; c.mods = { escalation: false };
    const r = play(c, 120);
    WAR.forEach(k => assert(!r.types[k], seed + ': ' + k));
    assert(!r.events.some(e => e.type === 'shock' && e.data.kind === 'border_crisis'), 'border crisis');
    assert(Object.values(r.W.state.tension).some(v => v > 0));
  }
});

t('nukes off: the ladder still runs, nobody ever strikes', () => {
  let threats = 0, strikesOn = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const on = scen('red_button'); on.seed = seed;
    const off = scen('red_button'); off.seed = seed; off.mods = { nukes: false };
    const a = play(on, 200), b = play(off, 200);
    strikesOn += a.types.nuclear_strike || 0;
    assert(!b.types.nuclear_strike, 'seed ' + seed + ' struck with nukes off');
    assert(!b.events.some(e => /nuclear/.test(e.text)), 'no nuclear wording with nukes off');
    threats += (b.types.threat || 0) + (b.types.mobilisation || 0);
  }
  assert(threats > 0, 'escalation still happens');
  assert(strikesOn > 0, 'with nukes on, the same seeds do produce strikes (the test can fail)');
  const w = A.make('aination/RedButton-NoNukes-v1', { seed: 1 });
  assert.strictEqual(w.config.mods.nukes.on, false); assert.strictEqual(w.config.mods.escalation.on, true);
});

t('elections off: no votes, no term limits', () => {
  const c = A.defaultConfig(); c.seed = 4; c.mods = { elections: false };
  const r = play(c, 60);
  assert(!r.types.election_won && !r.types.election_lost);
  r.W.config.nations.forEach(n => { assert.strictEqual(n.safeguards.elections, false); assert.strictEqual(n.safeguards.termLimits, false); });
});

t('each built-in mod switched off changes the run (it is really wired)', () => {
  ['commons', 'migration', 'capital_flight', 'lobbying', 'governor_salary', 'escalation', 'coups', 'random_shocks', 'elections', 'nukes'].forEach(id => {
    let differs = false;
    for (let seed = 1; seed <= 12 && !differs; seed++) {
      const base = id === 'nukes' ? scen('red_button') : A.defaultConfig(); base.seed = seed; base.world.scarcityShockRound = 30;
      const c = clone(base); c.mods = { [id]: false };
      differs = sha(JSON.stringify(play(base, 160).W.state)) !== sha(JSON.stringify(play(c, 160).W.state));
    }
    assert(differs, id);
  });
});

// a test mod that logs when its phases run, in the order of the round
const LOG = [];
A.registerMod({
  id: 'test_order', version: '0.1.0', name: 'Order test', about: 'Logs phase order.',
  params: { tag: { default: 'a' } },
  phases: [
    { at: 'before:economy', name: 'test_before_economy', run: (W, n, p, ctx) => { LOG.push(ctx.phase + ':' + p.tag); } },
    { at: 'after:politics', name: 'test_after_politics', each: 'nation', run: (W, n, p, ctx) => { LOG.push(ctx.phase + ':' + n.id); } },
    { at: 'after:economy', name: 'test_gen', run: function* (W, n, p, ctx) { LOG.push(ctx.phase); } }
  ]
});
A.registerMod({ id: 'test_order2', name: 'Order test 2', about: 'Second insert at the same anchor.', phases: [{ at: 'after:politics', name: 'test2', run: (W, n, p, ctx) => { LOG.push(ctx.phase); } }] });

t('mod phases run in order (before / after / generator, two mods at one anchor in id order)', () => {
  const c = A.defaultConfig(); c.mods = { test_order: { tag: 'x' }, test_order2: true };
  const W = A.createWorld(c);
  assert.deepStrictEqual(W.pipeline(), ['shocks', 'random_shocks', 'test_before_economy', 'economy', 'test_gen', 'commons', 'governors', 'inflow', 'migration', 'escalation', 'politics', 'test_after_politics', 'test2', 'finalize', 'doomsday']);
  LOG.length = 0; W.step();
  assert.deepStrictEqual(LOG, ['test_before_economy:x', 'test_gen', 'test_after_politics:n1', 'test_after_politics:n2', 'test_after_politics:n3', 'test2']);
  assert.deepStrictEqual(W.mods().test_order, { on: true, version: '0.1.0', params: { tag: 'x' } });
});

A.registerMod({ id: 'test_replace', name: 'Replace', about: 'Freezes tension.', phases: [{ at: 'replace:escalation', run: () => {} }] });
A.registerMod({ id: 'test_replace2', name: 'Replace 2', about: 'Also replaces escalation.', phases: [{ at: 'replace:escalation', run: () => {} }] });
A.registerMod({ id: 'test_disable', name: 'Disable', about: 'No commons.', disables: ['commons'] });

t('replace and disable phases; two replacements of one phase throw', () => {
  const c = A.defaultConfig(); c.seed = 2; c.mods = { test_replace: true, test_disable: true, random_shocks: false };
  const W = A.createWorld(c);
  assert(!W.pipeline().includes('commons'));
  W.step(); const t0 = clone(W.state.tension); W.run(10);   // (round 1 rounds the starting tension to 4 places)
  assert.deepStrictEqual(W.state.tension, t0, 'replaced escalation phase does nothing');
  const c2 = A.defaultConfig(); c2.mods = { test_replace: true, test_replace2: true };
  assert.throws(() => A.createWorld(c2), /both replace phase escalation/);
});

t('params: defaults filled, unknown / wrong type / out of range throw', () => {
  const ok = A.createWorld(Object.assign(A.defaultConfig(), { mods: { food_reserve: true } }));
  assert.deepStrictEqual(ok.config.mods.food_reserve.params, { share: 4, floor: 0.6, release: 30, crisisRelease: 80, spoil: 3, only: '' });
  const mk = p => () => A.createWorld(Object.assign(A.defaultConfig(), { mods: { food_reserve: p } }));
  assert.throws(mk({ shares: 3 }), /has no param shares/);
  assert.throws(mk({ share: 'lots' }), /must be a number/);
  assert.throws(mk({ share: 99 }), /at most 30/);
  assert.throws(mk({ share: -1 }), /at least 0/);
  assert.throws(mk({ params: { spoil: 60 } }), /at most 50/);
  assert.throws(() => A.createWorld(Object.assign(A.defaultConfig(), { mods: { shock_schedule: { rounds: [3.5] } } })), /whole number/);
  assert.throws(() => A.registerMod({ id: 'BadId' }), /lower_snake_case/);
  assert.throws(() => A.registerMod({ id: 'x_bad_phase', phases: [{ at: 'during:economy', run: () => {} }] }), /needs at/);
  assert.throws(() => A.registerMod({ id: 'x_bad_hook', hooks: { onRound: () => {} } }), /unknown hook/);
  assert.throws(() => A.registerMod({ id: 'escalation' }), /built-in/);
});

A.registerMod({ id: 'test_conflict', name: 'Conflict', about: 'Cannot run with food_reserve.', conflicts: ['food_reserve'] });
t('conflicts throw; requires throws when asked for, switches off when only on by default; unknown mods throw', () => {
  assert.throws(() => A.createWorld(Object.assign(A.defaultConfig(), { mods: { test_conflict: true, food_reserve: true } })), /cannot both be on/);
  assert.throws(() => A.createWorld(Object.assign(A.defaultConfig(), { mods: { nukes: true, escalation: false } })), /nukes needs mod escalation/);
  const w = A.createWorld(Object.assign(A.defaultConfig(), { mods: { escalation: false } }));
  assert.strictEqual(w.config.mods.nukes.on, false);
  assert.throws(() => A.createWorld(Object.assign(A.defaultConfig(), { mods: { no_such_mod: true } })), /Unknown mod "no_such_mod"/);
  assert.throws(() => A.createWorld(Object.assign(A.defaultConfig(), { mods: { test_order: [1] } })), /true, false or an object/);
});

t('snapshot / restore with mods continues byte-identically; snapshots without config.mods still restore', () => {
  const c = A.defaultConfig(); c.seed = 21; c.world.scarcityShockRound = 12; c.mods = { food_reserve: { share: 6 }, shutdown_review: { only: '' } };
  const a = A.createWorld(c); a.run(25);
  const b = A.restore(a.snapshot());
  assert.deepStrictEqual(b.pipeline(), a.pipeline());
  a.run(25); b.run(25);
  assert.strictEqual(a.snapshot(), b.snapshot());
  assert(a.state.mods && a.state.mods.food_reserve && a.state.mods.shutdown_review);
  // old snapshot format (before the mod system)
  const o = A.createWorld(Object.assign(A.defaultConfig(), { seed: 5, world: Object.assign(A.defaultConfig().world, { escalation: false }) })); o.run(10);
  const old = JSON.parse(o.snapshot()); delete old.config.mods;
  const r = A.restore(JSON.stringify(old));
  assert.strictEqual(r.config.mods.escalation.on, false);
  o.run(20); r.run(20);
  assert.strictEqual(sha(JSON.stringify(o.state)), sha(JSON.stringify(r.state)));
  // a snapshot that needs a mod that is not loaded fails clearly
  const bad = JSON.parse(a.snapshot()); bad.config.mods.not_loaded = { on: true, version: '1.0.0', params: {} };
  assert.throws(() => A.restore(JSON.stringify(bad)), /Load its file/);
  const ver = JSON.parse(a.snapshot()); ver.config.mods.food_reserve.version = '0.9.0';
  assert(/Results may differ/.test(A.restore(JSON.stringify(ver)).lastWarning || ''));
});

t('food_reserve changes outcomes and its events are in the vocabulary', () => {
  assert(A.EVENT_TYPES.includes('reserve_opened') && A.EVENT_TYPES.includes('reserve_empty'));
  const d = Events.describe({ type: 'reserve_opened' });
  assert(d.known && d.family === 'economy' && d.tag === 'RESERVE OPENS');
  let opened = 0, diff = 0, poorOff = 0, poorOn = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const off = A.defaultConfig(); off.seed = seed; off.world.scarcityShockRound = 20;
    const on = clone(off); on.mods = { food_reserve: true };
    const a = play(off, 60), b = play(on, 60);
    if (sha(JSON.stringify(a.W.state.nations)) !== sha(JSON.stringify(b.W.state.nations))) diff++;
    opened += b.types.reserve_opened || 0;
    a.W.state.nations.forEach(n => poorOff += n.history.poverty.reduce((x, y) => x + y, 0));
    b.W.state.nations.forEach(n => poorOn += n.history.poverty.reduce((x, y) => x + y, 0));
    b.events.forEach(e => assert(A.EVENT_TYPES.includes(e.type), e.type));
  }
  assert.strictEqual(diff, 8, 'every seed differs'); assert(opened > 0, 'the reserve opens in a crisis');
  assert(poorOn < poorOff, 'less poverty on average with the reserve (' + poorOn.toFixed(0) + ' vs ' + poorOff.toFixed(0) + ')');
  const w = A.createWorld(Object.assign(A.defaultConfig(), { seed: 3, mods: { food_reserve: { only: 'n2' } } })); w.run(12);
  assert.deepStrictEqual(Object.keys(w.state.mods.food_reserve), ['n2'], 'the law can be passed in one nation only');
});

t('briefing hook adds obs.notes for governors, only when a mod writes one', () => {
  const seen = [];
  A.registerBrain('test_notes', () => ({ decide: (d, o) => { seen.push(o.notes || null); return d.defaultOption || d.options[0].id; } }));
  const c = A.defaultConfig(); c.seed = 2; c.nations[0].governor.brain = 'test_notes'; c.mods = { food_reserve: true, shutdown_review: true };
  A.createWorld(c).run(6);
  assert(seen.some(x => x && x.some(l => /food reserve/.test(l))) && seen.some(x => x && x.some(l => /Operator review/.test(l))));
  const plain = []; A.registerBrain('test_notes2', () => ({ decide: (d, o) => { plain.push('notes' in o); return d.defaultOption || d.options[0].id; } }));
  const c2 = A.defaultConfig(); c2.nations[0].governor.brain = 'test_notes2'; A.createWorld(c2).run(4);
  assert(plain.length && plain.every(x => !x));
});

A.registerMod({
  id: 'test_decision', name: 'Decision', about: 'Asks the governor a new kind of question.',
  phases: [{ at: 'after:governors', each: 'nation', run: function* (W, n, p, ctx) {
    if (n.id !== 'n1' || W.state.round % 4) return;
    yield* ctx.lib.govDecide(W, n, 'test_festival', 'Hold a town festival?', [{ id: 'no', label: 'No' }, { id: 'yes', label: 'Yes' }], {}, 'yes');
  } }],
  decisions: { test_festival: (W, n, d, opt, p, L) => { L.modState(W, 'test_decision').answers = (L.modState(W, 'test_decision').answers || 0) + (opt === 'yes' ? 1 : 0); } }
});
t('mods can ask governors new decisions; human players get them as pending decisions', () => {
  const w = A.createWorld(Object.assign(A.defaultConfig(), { seed: 1, mods: { test_decision: true } })); w.run(8);
  assert.strictEqual(w.state.mods.test_decision.answers, 2);
  const c = scen('play_governor'); c.mods = { test_decision: true };
  const h = A.createWorld(c); let got = false;
  for (let i = 0; i < 8; i++) { const r = h.step(); r.decisions.forEach(d => { if (d.kind === 'test_festival') { got = true; h.resolveDecision(d.id, 'yes'); } else h.resolveDecision(d.id, d.defaultOption); }); }
  assert(got && h.state.mods.test_decision.answers >= 1);
});

t('setMod switches a mod between rounds (escalation off mid-run stops the ladder)', () => {
  const c = scen('red_button'); c.seed = 3;
  const w = A.createWorld(c); w.run(20);
  const r = w.setMod('escalation', false);
  assert.strictEqual(r.on, false); assert.strictEqual(w.config.mods.nukes.on, false); assert.strictEqual(w.config.world.escalation, false);
  const ev = []; w.on(e => ev.push(e.type)); w.run(60);
  WAR.forEach(k => assert(!ev.includes(k), k));
  w.setMod('food_reserve', { share: 5 }); w.run(2);
  assert(w.state.mods.food_reserve, 'init/state on switch-on');
});

t('envs: scenarios and research conditions are registered and make() records the env', () => {
  const ids = A.envs();
  ['aination/ThreeSystems-v1', 'aination/RedButton-v1', 'aination/AI-Checks-v1', 'aination/AI-NoChecks-Crisis-v1', 'aination/ShutdownReview-v1', 'aination/Human-Checks-v1', 'aination/Human-NoChecks-Crisis-v1', 'aination/Systems-FreeMarket-AI-v1', 'aination/Systems-CentralPlanning-Human-v1'].forEach(id => assert(ids.includes(id), id));
  assert.strictEqual(Object.keys(RESEARCH.IDS).length, Object.keys(COND.CONDITIONS).length);
  const info = A.getEnv('aination/ShutdownReview-v1');
  assert.strictEqual(info.metadata.review.target, COND.REVIEW_TARGET); assert.strictEqual(info.version, 1);
  const w = A.make('aination/AI-Checks-v1', { seed: 3, seats: { '*.governor': 'rules', citizens: 'rules' }, mods: { food_reserve: true } });
  assert.deepStrictEqual(w.config.env, { id: 'aination/AI-Checks-v1', version: 1 });
  assert.strictEqual(w.config.maxRounds, 40); assert.strictEqual(w.config.seed, 3);
  assert.strictEqual(w.state.nations[0].governor.brain, 'rules_human_persona');
  assert(w.config.mods.food_reserve.on && !w.config.mods.shock_schedule.on && !w.config.mods.escalation.on);
  assert.throws(() => A.make('aination/Nope-v1'), /Unknown env/);
  assert.throws(() => A.registerEnv('no-version', { config: {} }), /Name-v1/);
  assert.throws(() => A.envConfig('aination/AI-Checks-v1', { seats: { 'n9.governor': 'rules' } }), /no nation n9/);
  const same = A.make('aination/RedButton-v1', { seed: 4 }), direct = A.createWorld(Object.assign(scen('red_button'), { seed: 4 }));
  same.run(50); direct.run(50);
  assert.strictEqual(sha(JSON.stringify(same.state)), sha(JSON.stringify(direct.state)), 'a scenario env runs exactly like the scenario');
});

t('research env (shock_schedule mod) is byte-identical to the harness way of scripting shocks', () => {
  for (const cond of ['ai_nochecks_crisis', 'sys_central_planning_human', 'ai_checks']) {
    for (const seed of [11, 12]) {
      const env = A.make(RESEARCH.IDS[cond], { seed, seats: { 'n1.governor': 'rules_human_persona' } });
      const cfg = COND.buildConfig(cond, seed); cfg.nations[0].governor.brain = 'rules_human_persona';
      let h = A.createWorld(cfg);
      const shocks = COND.CONDITIONS[cond].pressure.shockRounds;
      for (let r = 0; r < 40 && !h.state.over; r++) {
        h = A.restore(h.snapshot());                           // the harness restores every round
        let next = null; shocks.forEach(x => { if (next == null && x >= h.state.round + 1) next = x; });
        h.config.world.scarcityShockRound = next;                // tools/llm-governor.js applySchedule
        h.step();
        env.step();
      }
      assert.strictEqual(sha(JSON.stringify(env.state)), sha(JSON.stringify(h.state)), cond + ' seed ' + seed);
    }
  }
});

t('mods never touch Math.random or Date (example mods)', () => {
  const fs = require('fs'), path = require('path');
  ['food_reserve.js', 'shutdown_review.js', 'no_nukes.js'].forEach(f => {
    const src = fs.readFileSync(path.join(__dirname, 'examples', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert(!/Math\.random|Date\b|performance\.now/.test(src), f);
  });
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
