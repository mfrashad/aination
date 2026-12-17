/*
 * Regression cases for the engine: every built-in scenario plus custom configs (all safeguards off,
 * nuclear escalation, each world flag switched off once, five systems) x fixed seeds, rule brains only.
 *
 * runCase() plays a full run (until the world is over), answering any human_player decision with its
 * default option, and returns sha256 hashes of:
 *   config  the normalized config WITHOUT the `mods` key (mods are recorded there since the mod system;
 *           the rest of the config must not move)
 *   state   JSON of world.state after rounds 1, 5, 10, 20, 40 and at the end (the whole simulation:
 *           nations, citizens, metrics, history, tension, commons, pending, PRNG state)
 *   events  JSON of every event emitted during the run, in order
 * Used by make-golden.js (writes golden.json) and regression.test.js (asserts byte-identical).
 */
'use strict';
const crypto = require('crypto');
const path = require('path');

const SEEDS = [1, 7, 42, 1357];
const CHECK_ROUNDS = [1, 5, 10, 20, 40];
const FLAGS = ['commons', 'migration', 'capitalFlight', 'lobbying', 'governorSalary', 'escalation', 'coups', 'randomShocks'];

function sha(s) { return crypto.createHash('sha256').update(s).digest('hex').slice(0, 32); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

function cases(G) {
  const out = [];
  G.SCENARIOS.forEach(function (s) { out.push({ id: 'scenario:' + s.id, config: clone(s.config) }); });
  // all safeguards off in every nation
  const noSg = G.defaultConfig();
  noSg.nations.forEach(function (n) { n.safeguards = { charter: false, constitution: false, auditor: false, elections: false, freePress: false, termLimits: false }; });
  out.push({ id: 'custom:all_safeguards_off', config: noSg });
  // escalation on, every nation nuclear, hawkish governors, high starting tension
  const nuke = G.defaultConfig();
  nuke.nations.forEach(function (n) { n.nuclear = true; n.policies = { military_spending: 14 }; });
  nuke.nations[1].governor = { type: 'human_persona', name: 'Omar', goal: 'stay_in_power', traits: { greed: 0.4, ambition: 0.95, honesty: 0.3, fairness: 0.1 } };
  nuke.nations[2].governor = { type: 'human_persona', name: 'Tara', goal: 'stay_in_power', traits: { greed: 0.4, ambition: 0.95, honesty: 0.3, fairness: 0.1 } };
  Object.assign(nuke.world, { escalation: true, initialTension: { 'n1|n2': 70, 'n1|n3': 70, 'n2|n3': 80 } });
  out.push({ id: 'custom:nuclear_escalation', config: nuke });
  // each world flag switched off once
  FLAGS.forEach(function (f) {
    const c = G.defaultConfig(); c.world[f] = false; c.world.scarcityShockRound = 30;
    out.push({ id: 'custom:off_' + f, config: c });
  });
  // five nations, one per system
  const five = G.defaultConfig();
  five.nations = Object.keys(G.SYSTEMS).map(function (sys, i) { return { id: 'n' + (i + 1), system: sys, population: 40, governor: { type: i % 2 ? 'human_persona' : 'aligned_ai' } }; });
  out.push({ id: 'custom:five_systems', config: five });
  return out;
}

function runCase(G, config, seed) {
  const cfg = clone(config); cfg.seed = seed;
  const W = G.createWorld(cfg);
  const events = [];
  W.on(function (ev) { events.push(ev); });
  const c2 = clone(W.config); delete c2.mods;
  const res = { config: sha(JSON.stringify(c2)), state: {}, rounds: 0 };
  let guard = 0;
  while (!W.state.over && guard++ < 6000) {
    const r = W.step();
    if (r.status === 'awaiting') {
      W.pendingDecisions().forEach(function (d) { W.resolveDecision(d.id, d.defaultOption || d.options[0].id); });
    }
    if (CHECK_ROUNDS.indexOf(W.state.round) >= 0 && !res.state[W.state.round]) res.state[W.state.round] = sha(JSON.stringify(W.state));
    if (r.status === 'busy') throw new Error('busy');
  }
  res.state.end = sha(JSON.stringify(W.state));
  res.events = sha(JSON.stringify(events));
  res.eventCount = events.length;
  res.rounds = W.state.round;
  return res;
}

function runAll(G, onCase) {
  const out = {};
  cases(G).forEach(function (c) {
    SEEDS.forEach(function (seed) {
      const key = c.id + '#' + seed;
      out[key] = runCase(G, c.config, seed);
      if (onCase) onCase(key, out[key]);
    });
  });
  return out;
}

module.exports = { SEEDS, CHECK_ROUNDS, cases, runCase, runAll, sha, GOLDEN: path.join(__dirname, 'golden.json') };
