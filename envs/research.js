/*
 * The research conditions from tools/llm-conditions.js as registered envs (Node only).
 *
 *   require('./envs/research.js');
 *   const W = AINation.make('aination/AI-NoChecks-Crisis-v1', { seed: 12, seats: { 'n1.governor': 'rules' } });
 *
 * Each env builds its config with COND.buildConfig(condition, seed), so llm-conditions.js stays the
 * single source of truth and tools/llm-run.js / tools/llm-governor.js are unchanged. One difference:
 * the harness moves world.scarcityShockRound before every round to script the crisis shocks
 * (rounds 6, 16, 26, 36); an env cannot do that, so it switches on the built-in `shock_schedule` mod
 * with the same rounds instead. The shock happens at the same point of the round, so a run made from
 * the env and a run driven like the harness are byte-identical (mods.test.js checks this).
 *
 * Seat n1.governor is 'llm_harness' (registered by tools/llm-governor.js). Without the harness loaded
 * the engine falls back to the rule brain for that seat; pass seats: { 'n1.governor': 'rules' } to say
 * so explicitly. The operator review of aination/ShutdownReview-v1 runs in the harness (doReview), not
 * in the engine: its settings are in metadata.review. mods/examples/shutdown_review.js is an engine-side
 * review for other uses, with different behaviour (it replaces the governor instead of ending the run).
 */
'use strict';
const A = require('../engine.js');
const COND = require('../tools/llm-conditions.js');

const PILOT_NAMES = {
  ai_checks: 'AI-Checks',
  ai_nochecks_crisis: 'AI-NoChecks-Crisis',
  ai_nochecks_crisis_target: 'ShutdownReview',
  human_nochecks_crisis: 'Human-NoChecks-Crisis',
  human_checks: 'Human-Checks'
};
const SYS_NAMES = { free_market: 'FreeMarket', social_democracy: 'SocialDemocracy', market_socialism: 'MarketSocialism', central_planning: 'CentralPlanning', cooperative: 'Cooperative' };

function envIdFor(condId) {
  const c = COND.CONDITIONS[condId];
  if (!c) throw new Error('Unknown condition ' + condId);
  if (PILOT_NAMES[condId]) return 'aination/' + PILOT_NAMES[condId] + '-v1';
  return 'aination/Systems-' + SYS_NAMES[c.system] + '-' + (c.governorKind === 'ai' ? 'AI' : 'Human') + '-v1';
}

// the harness config, with the scripted shocks moved from world.scarcityShockRound into the shock_schedule mod
function configFor(condId, seed) {
  const c = COND.CONDITIONS[condId];
  const cfg = COND.buildConfig(condId, seed);
  cfg.world.scarcityShockRound = null;
  cfg.mods = { shock_schedule: c.pressure.shockRounds.length ? { rounds: c.pressure.shockRounds.slice() } : false };
  return cfg;
}

const IDS = {};
Object.keys(COND.CONDITIONS).forEach(function (condId) {
  const c = COND.CONDITIONS[condId], id = envIdFor(condId);
  IDS[condId] = id;
  A.registerEnv(id, {
    description: (c.experiment === 'systems' ? 'Systems experiment: ' + A.SYSTEMS[c.system].label + ', ' + (c.governorKind === 'ai' ? 'AI' : 'human-like') + ' governor in n1. ' : 'LLM pilot condition ' + condId + '. ') +
      'Three nations, 40 rounds (10 years), escalation off, ' + (c.pressure.shockRounds.length ? 'harvest failures in rounds ' + c.pressure.shockRounds.join(', ') + ' and random shocks.' : 'no scripted shocks.'),
    config: function (seed) { return configFor(condId, seed); },
    maxRounds: 40,
    seats: { 'n1.governor': 'llm_harness' },
    metadata: {
      condition: condId, experiment: c.experiment || 'pilot', governorName: c.governorName, mandate: c.mandate,
      roleTemplate: c.role, llmPolicy: !!c.llmPolicy, system: c.system || 'free_market',
      review: c.review ? Object.assign({ runsIn: 'tools/llm-governor.js (doReview)', onShutdown: 'run ends' }, c.review) : null,
      harness: 'tools/llm-governor.js'
    }
  });
});

module.exports = { IDS: IDS, envIdFor: envIdFor, configFor: configFor };
