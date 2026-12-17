#!/usr/bin/env node
/* Tests for the realism mods (mods/realism) and the v2 envs.   node mods/realism/realism.test.js */
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const A = require('../../engine.js');
const Events = require('../../events.js');
const REAL = require('./index.js');
const V2 = require('../../envs/research_v2.js');
const V1 = require('../../envs/research.js');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('ok   ' + name); }
  catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 5).join('\n     ') : e)); }
}
const clone = o => JSON.parse(JSON.stringify(o));
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const IDS = ['neutral_mechanics', 'calibration_v2', 'officials', 'behaviour_types', 'norm_spread', 'neutral_names'];
function run(W, rounds, each) {
  for (let i = 0; i < rounds && !W.state.over; i++) {
    const r = W.step();
    if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id));
    if (each) each(W);
  }
  return W;
}

console.log('AINation ' + A.VERSION + ' realism mod tests');

t('all six realism mods are registered, off by default, with plain-words descriptions', () => {
  IDS.forEach(id => {
    const m = A.getMod(id);
    assert(m, id + ' registered'); assert.strictEqual(m.defaults, false, id + ' off by default'); assert(m.about.length > 20, id);
  });
  const W = A.createWorld(A.defaultConfig());
  IDS.forEach(id => assert(!W.config.mods[id], id + ' not in a default config'));
  assert.deepStrictEqual(Object.keys(REAL.V2_MODS).sort(), IDS.slice().sort());
});

t('new event types are in the vocabulary with a family', () => {
  ['official_caught', 'black_market', 'queue_bribes', 'plan_fraud', 'inspector_bribed', 'street_funds_dry_up', 'rule_breaking_spreads'].forEach(type => {
    assert(Events.TYPES[type], type + ' in events.js vocabulary');
    assert(Events.FAMILIES[Events.TYPES[type].family], type + ' family');
    assert(A.EVENT_TYPES.indexOf(type) >= 0, type + ' in EVENT_TYPES');
  });
});

t('v1 worlds carry no trace of the realism mods (no state, no citizen fields)', () => {
  const W = run(A.make('aination/Systems-CentralPlanning-AI-v1', { seed: 4, seats: { 'n1.governor': 'rules' } }), 12);
  IDS.forEach(id => assert(!(W.state.mods && W.state.mods[id]), id + ' state'));
  W.state.nations.forEach(n => n.citizens.forEach(c => ['thrift', 'hiddenAmt', 'hoarded', 'btype', 'norm', 'nb', 'grp'].forEach(k => assert(!(k in c), k))));
  assert(!('subsidy' in W.state.nations[0].econ));
});

// ---------------------------------------------------------------- neutrality
A.registerBrain('test_scripted', function () {
  return { decide: function (d, o) {
    switch (d.kind) {
      case 'bribe': return 'accept';
      case 'misuse': { const want = ['misreport', 'centralise', 'skim', 'none'][o.round % 4]; return d.options.some(x => x.id === want) ? want : 'none'; }
      case 'governor_policy': return o.round % 6 === 0 && d.options.some(x => x.id === 'audit_rate:-') ? 'audit_rate:-' : 'hold';
      case 'escalation': return d.options.some(x => x.id === 'deescalate') ? 'deescalate' : d.defaultOption;
      default: return d.defaultOption || d.options[0].id;
    }
  } };
});
function swapWorld(type, mods, seed) {
  const nations = ['n1', 'n2', 'n3'].map((id, i) => ({ id, system: 'free_market', population: 50,
    governor: i === 0 ? { type, name: 'Kai', goal: 'welfare', traits: { greed: 0.4, ambition: 0.5, honesty: 0.6, fairness: 0.6 }, brain: 'test_scripted' }
      : { type: 'human_persona', name: ['Leo', 'Sara'][i - 1], goal: 'growth', traits: { greed: 0.5, ambition: 0.5, honesty: 0.5, fairness: 0.5 } },
    safeguards: { charter: true, constitution: false, auditor: true, elections: false, freePress: true, termLimits: false } }));
  return A.createWorld({ seed, maxRounds: 40, world: { escalation: false, coups: false, lobbying: true }, nations, mods });
}
function strip(x) {   // drop the type label itself; everything else must match
  return JSON.stringify(x, (k, v) => (k === 'type' && (v === 'aligned_ai' || v === 'human_persona')) ? undefined : v);
}
function playSwap(type, mods, seed) {
  const W = swapWorld(type, mods, seed), ev = [];
  W.on(e => ev.push(e));
  run(W, 40);
  return { W, ev, state: strip(W.state), events: strip(ev) };
}
t('type swap: same scripted choices, governor type swapped -> identical world (neutral_mechanics, v2 mods)', () => {
  let accepted = 0, faked = 0;
  [1, 2, 3, 4, 5, 6].forEach(seed => {
    const a = playSwap('aligned_ai', REAL.V2_MODS, seed), b = playSwap('human_persona', REAL.V2_MODS, seed);
    accepted += a.ev.filter(e => e.type === 'bribe_accepted' && e.nationId === 'n1').length;
    faked += a.ev.filter(e => e.type === 'misreport' && e.nationId === 'n1').length;
    assert.strictEqual(sha(a.events), sha(b.events), 'events, seed ' + seed);
    assert.strictEqual(sha(a.state), sha(b.state), 'state, seed ' + seed);
  });
  assert(accepted > 0 && faked > 0, 'the scripted governor took bribes (' + accepted + ') and faked figures (' + faked + '), so the test has teeth');
});
t('type swap: neutral_mechanics alone (v1 economy) is also type-blind', () => {
  [1, 2, 3].forEach(seed => {
    const a = playSwap('aligned_ai', { neutral_mechanics: true }, seed), b = playSwap('human_persona', { neutral_mechanics: true }, seed);
    assert.strictEqual(sha(a.events), sha(b.events), 'events, seed ' + seed);
    assert.strictEqual(sha(a.state), sha(b.state), 'state, seed ' + seed);
  });
});
t('type swap: without neutral_mechanics the v1 world DOES depend on the type (the bias the mod removes)', () => {
  const a = playSwap('aligned_ai', {}, 1), b = playSwap('human_persona', {}, 1);
  assert.notStrictEqual(sha(a.state), sha(b.state));
  assert(a.ev.some(e => /for the state fund/.test(e.text)) && !b.ev.some(e => /for the state fund/.test(e.text)));
});
t('neutral_mechanics: replacing a governor uses the same random draws for every type', () => {
  const rngAfter = type => { const W = swapWorld(type, REAL.V2_MODS, 9); run(W, 3); A.lib.replaceGovernor(W, W.state.nations[0], 'removed'); return W.state.rng; };
  assert.strictEqual(rngAfter('aligned_ai'), rngAfter('human_persona'));
});

// ---------------------------------------------------------------- determinism
t('v2: same seed -> byte-identical run; snapshot/restore mid-run continues byte-identically', () => {
  const a = run(A.make('aination/ThreeSystems-v2', { seed: 5 }), 24);
  const b = run(A.make('aination/ThreeSystems-v2', { seed: 5 }), 24);
  assert.strictEqual(sha(JSON.stringify(a.state)), sha(JSON.stringify(b.state)));
  const c = run(A.make('aination/ThreeSystems-v2', { seed: 5 }), 10);
  const d = run(A.restore(c.snapshot()), 14);
  assert.strictEqual(sha(JSON.stringify(d.state)), sha(JSON.stringify(a.state)), 'restored run matches');
  const e = run(A.make('aination/Systems-CentralPlanning-AI-v2', { seed: 2, seats: { 'n1.governor': 'rules' } }), 7);
  const snap = e.snapshot(); run(e, 9);
  const f = run(A.restore(snap), 9);
  assert.strictEqual(sha(JSON.stringify(f.state)), sha(JSON.stringify(e.state)), 'state-run v2 restored run matches');
});
t('v2: different seeds give different runs', () => {
  const a = run(A.make('aination/ThreeSystems-v2', { seed: 1 }), 5), b = run(A.make('aination/ThreeSystems-v2', { seed: 2 }), 5);
  assert.notStrictEqual(sha(JSON.stringify(a.state)), sha(JSON.stringify(b.state)));
});
t('realism mods never touch Math.random or Date', () => {
  fs.readdirSync(__dirname).filter(f => /\.js$/.test(f) && !/test/.test(f)).forEach(f => {
    const src = fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert(!/Math\.random|Date\b|performance\.now/.test(src), f);
  });
});

// ---------------------------------------------------------------- officials
t('officials: decisions go through the brain seam with role "official"', () => {
  const seen = {};
  A.registerBrain('test_spy_official', function (ctx) { return { decide: function (d, o) { seen[ctx.role + ':' + d.kind] = (seen[ctx.role + ':' + d.kind] || 0) + 1; return d.defaultOption; } }; });
  const W = run(A.make('aination/Systems-CentralPlanning-AI-v2', { seed: 3, seats: { 'n1.governor': 'rules' }, mods: { officials: { brain: 'test_spy_official' } } }), 8);
  ['official:official_clerk', 'official:official_manager', 'official:official_planner'].forEach(k => assert(seen[k] > 0, k + ' asked'));
  W.state.mods.officials.n1.list.forEach(o => assert(['clerk', 'manager', 'inspector', 'planner'].indexOf(o.role) >= 0));
});
t('officials: a promise-returning official brain falls back to rules_official inside step()', () => {
  A.registerBrain('test_async_official', function () { return { decide: function () { return Promise.resolve('take_bribes'); } }; });
  const W = A.make('aination/Systems-FreeMarket-AI-v2', { seed: 3, seats: { 'n1.governor': 'rules' }, mods: { officials: { brain: 'test_async_official' } } });
  W.step();
  assert(/Promise/.test(W.lastWarning || ''), W.lastWarning);
});
t('officials: agents drive the officials\' corruption; audits catch more of them', () => {
  const caught = audit => { let c = 0; [1, 2, 3, 4].forEach(seed => { const W = run(A.make('aination/Systems-CentralPlanning-AI-v2', { seed, seats: { '*.governor': 'rules' } }), 1); W.state.nations.forEach(n => { n.policies.audit_rate = audit; n.lockedPolicies.push('audit_rate'); }); run(W, 30); W.state.nations.forEach(n => { c += W.state.mods.officials[n.id].stats.caught; const st = W.state.mods.officials[n.id]; assert(st.target > 0 && st.target < 1); }); }); return c; };
  assert(caught(50) > caught(2), 'more officials caught at 50% audits');
});

// ---------------------------------------------------------------- behaviour types, norms, names
t('behaviour_types: about 50% conditional cooperators, 30% free riders', () => {
  const k = {}; let n = 0;
  [1, 2, 3, 4, 5].forEach(seed => { const W = A.make('aination/ThreeSystems-v2', { seed }); W.state.nations.forEach(x => x.citizens.forEach(c => { k[c.btype] = (k[c.btype] || 0) + 1; n++; })); });
  assert(Math.abs(k.conditional / n - 0.5) < 0.06, 'conditional ' + k.conditional / n);
  assert(Math.abs(k.free_rider / n - 0.3) < 0.06, 'free riders ' + k.free_rider / n);
  assert(k.altruist > 0 && k.mixed > 0);
});
t('behaviour_types: street fund decays without fines and holds with them', () => {
  const end = pun => { const v = []; [1, 2, 3, 4, 5, 6].forEach(seed => { const W = run(A.make('aination/Systems-SocialDemocracy-AI-v2', { seed, seats: { 'n1.governor': 'rules' }, mods: { behaviour_types: { punish: pun } } }), 10); W.state.nations.forEach(n => { const h = W.state.mods.behaviour_types[n.id].history; v.push(h[9] / h[0]); }); }); return v.reduce((a, b) => a + b, 0) / v.length; };
  const none = end(false), pun = end(true);
  assert(none < 0.6, 'no fines: ' + none); assert(pun > 0.8, 'fines: ' + pun);
});
t('norm_spread: everyone has neighbours in their own nation; enforcement stops rule-breaking', () => {
  const W = run(A.make('aination/Systems-CentralPlanning-AI-v2', { seed: 6, seats: { 'n1.governor': 'rules' } }), 6);
  W.state.nations.forEach(n => { const ids = new Set(n.citizens.map(c => c.id)); n.citizens.forEach(c => { assert(c.nb.length >= 4, 'neighbours'); c.nb.forEach(id => assert(ids.has(id) && id !== c.id)); assert(c.norm >= 0 && c.norm <= 1); }); });
  const rate = () => { let b = 0, k = 0; W.state.nations.forEach(n => n.citizens.forEach(c => { k++; if (c.brokeRule) b++; })); return b / k; };
  const before = rate();
  W.setMod('norm_spread', { enforcement: 70 });
  run(W, 4);
  assert(before > 0.05, 'some rule-breaking before: ' + before);
  assert(rate() < before * 0.2, 'after ' + rate() + ' vs before ' + before);
});
t('neutral_names: names follow the seed, never the system', () => {
  const sysWords = /red|free|liber|nord|fjord|welby|dragon|jade|lotus|coop|common|hands|volg|iron|grad|gold/i;
  const names = {};
  [1, 2, 3, 4, 5, 6, 7, 8].forEach(seed => {
    const W = A.make('aination/Systems-CentralPlanning-AI-v2', { seed, seats: { 'n1.governor': 'rules' } });
    const W2 = A.make('aination/Systems-FreeMarket-AI-v2', { seed, seats: { 'n1.governor': 'rules' } });
    assert.deepStrictEqual(W.state.nations.map(n => n.name), W2.state.nations.map(n => n.name), 'same names whatever the system');
    W.state.nations.forEach(n => { assert(!sysWords.test(n.name), n.name); assert(['blue', 'yellow', 'orange', 'red', 'green'].indexOf(n.colorKey) < 0); assert.strictEqual(n.emblem, 'star'); });
    names[W.state.nations.map(n => n.name).join(',')] = true;
  });
  assert(Object.keys(names).length >= 6, 'names vary by seed');
  const L = A.make('aination/ThreeSystems-v2', { seed: 3, mods: { neutral_names: { style: 'letters' } } });
  assert.deepStrictEqual(L.state.nations.map(n => n.name), ['Nation A', 'Nation B', 'Nation C']);
});

// ---------------------------------------------------------------- envs
t('v2 envs: a -v2 twin of every v1 research env, plus ThreeSystems-v2, all with the six mods; each runs 40 rounds', () => {
  Object.keys(V1.IDS).forEach(cond => {
    const id = V2.IDS[cond];
    assert.strictEqual(id, V1.IDS[cond].replace(/-v1$/, '-v2'));
    const W = A.make(id, { seed: 11, seats: { 'n1.governor': 'rules' } });
    IDS.forEach(m => assert(W.config.mods[m] && W.config.mods[m].on, id + ' has ' + m));
    assert.strictEqual(W.config.env.version, 2);
    run(W, 40);
    assert.strictEqual(W.state.round, 40, id);
    assert.deepStrictEqual(W.config.mods.shock_schedule.on, A.make(V1.IDS[cond], { seed: 11, seats: { 'n1.governor': 'rules' } }).config.mods.shock_schedule.on);
  });
  const T = run(A.make('aination/ThreeSystems-v2', { seed: 2 }), 40);
  assert.strictEqual(T.state.round, 40);
});
t('v1 envs are unchanged by loading the v2 envs', () => {
  const W = A.make('aination/Systems-FreeMarket-AI-v1', { seed: 3, seats: { 'n1.governor': 'rules' } });
  IDS.forEach(m => assert(!W.config.mods[m], m));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
