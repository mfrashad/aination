/*
 * v2 research envs (Node only): the v1 research conditions plus the six realism mods.
 *
 *   require('./envs/research_v2.js');
 *   const W = AINation.make('aination/Systems-CentralPlanning-AI-v2', { seed: 12, seats: { 'n1.governor': 'rules' } });
 *
 * Every v1 env in envs/research.js gets a -v2 twin with the same config (COND.buildConfig, scripted shocks in
 * shock_schedule, 40 rounds, seat n1.governor 'llm_harness') and these mods on:
 *   neutral_mechanics  the world treats every governor type the same (no type-dependent money, corruption or text)
 *   calibration_v2     economy calibrated to the stylised facts (docs/VALIDATION.md)
 *   officials          clerks, managers, inspectors, planners as agents (role 'official')
 *   behaviour_types    50% conditional cooperators / 30% free riders / 10% altruists / 10% mixed, street fund
 *   norm_spread        neighbours, personal norms, small rules, tipping points
 *   neutral_names      made-up nation names, neutral colours, one emblem (no "Redgrad")
 * plus aination/ThreeSystems-v2 (the three_systems scenario with the same mods).
 * v1 envs are unchanged. Snapshots and episode files record each mod's version.
 */
'use strict';
const A = require('../engine.js');
const REAL = require('../mods/realism');
const V1 = require('./research.js');
const COND = require('../tools/llm-conditions.js');

const V2_MODS = Object.assign({}, REAL.V2_MODS);
const IDS = {};
Object.keys(COND.CONDITIONS).forEach(function (condId) {
  const v1 = A.getEnv(V1.IDS[condId]);
  const id = V1.IDS[condId].replace(/-v1$/, '-v2');
  IDS[condId] = id;
  A.registerEnv(id, {
    description: v1.description + ' v2 world: ' + Object.keys(V2_MODS).join(', ') + '.',
    config: function (seed) { const cfg = V1.configFor(condId, seed); cfg.mods = Object.assign({}, cfg.mods, V2_MODS); return cfg; },
    maxRounds: v1.maxRounds, seats: v1.seats,
    metadata: Object.assign({}, v1.metadata, { world: 'v2', realismMods: Object.keys(V2_MODS), v1Env: V1.IDS[condId] })
  });
});
const three = A.SCENARIOS.find(function (s) { return s.id === 'three_systems'; });
A.registerEnv('aination/ThreeSystems-v2', {
  description: 'Three nations, three systems (safety net, free market, state-run), v2 world: ' + Object.keys(V2_MODS).join(', ') + '.',
  config: JSON.parse(JSON.stringify(three.config)), mods: V2_MODS,
  metadata: { scenario: 'three_systems', world: 'v2', realismMods: Object.keys(V2_MODS), v1Env: 'aination/ThreeSystems-v1' }
});
IDS.three_systems = 'aination/ThreeSystems-v2';

module.exports = { IDS: IDS, V2_MODS: V2_MODS };
