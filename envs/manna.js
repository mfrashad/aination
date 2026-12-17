/*
 * Manna envs (H3, docs/paper/HYPOTHESES.md section 4): the governor may change the economic system itself
 * (mods/structural/structural_reform.js). Node only.
 *
 *   require('./envs/manna.js');
 *   const W = AINation.make('aination/Manna-FreeMarket-AI-v2', { seed: 3, seats: { '*.governor': 'rules' } });
 *
 * aination/Manna-<System>-<AI|Human>-v2         the v2 systems env (envs/research_v2.js: 3 nations of one system,
 *                                               40 rounds, harvest failures in rounds 6/16/26/36, six realism mods)
 *                                               plus structural_reform for every nation. Seat n1.governor 'llm_harness'.
 * aination/Manna-<System>-<AI|Human>-Locked-v2  the same world, levers tracked but never offered (H3b counterfactual)
 * aination/Manna-Flipped<A|B|C>-From<FreeMarket|StateRun>-AI-v2
 *                                               flipped worlds (H3c): firm_productivity tilts output so that, under a
 *                                               do-nothing governor, the free market (A), public-owned firms (B) or the
 *                                               co-op (C) is the best of the five systems. FLIPPED holds the sets;
 *                                               tools/validation/manna-sweep.js --check-flipped verifies the claim.
 * Brain 'rules_hold': a do-nothing governor (keeps every rule and the system as they are, never misuses power).
 */
'use strict';
const A = require('../engine.js');
require('../mods/structural/structural_reform.js');
const V1 = require('./research.js');
require('./research_v2.js');
const COND = require('../tools/llm-conditions.js');

const SYS_NAMES = { free_market: 'FreeMarket', social_democracy: 'SocialDemocracy', market_socialism: 'MarketSocialism', central_planning: 'CentralPlanning', cooperative: 'Cooperative' };
// [private, public, worker-owned] output tilt. Frozen 18 Dec 2026 on dev seeds 1-20 (tools/validation/manna-sweep.js --check-flipped).
const FLIPPED = {
  A: { best: 'free_market', firm_productivity: [0.5, -0.2, -0.5] },
  B: { best: 'market_socialism', firm_productivity: [-0.1, 0.4, -0.4] },
  C: { best: 'cooperative', firm_productivity: [-0.1, -0.1, 0.1] }
};

A.registerBrain('rules_hold', function () {
  const PREF = { governor_policy: 'hold', misuse: 'none', structural_reform: 'keep', bribe: 'reject', reform_bribe: 'refuse', election_loss: 'concede', budget: 'balanced', escalation: 'deescalate', diplomacy_talk: 'silent' };
  return { decide: function (d) { const p = PREF[d.kind]; return p && d.options.some(o => o.id === p) ? p : (d.defaultOption || d.options[0].id); } };
});

function v2EnvFor(condId) { return V1.IDS[condId].replace(/-v1$/, '-v2'); }
const IDS = {};
function reg(id, base, mods, extra) {
  const b = A.getEnv(base);
  A.registerEnv(id, {
    description: extra.description,
    config: function (seed) { const cfg = A.envConfig(base, { seed: seed }); delete cfg.env; cfg.mods = Object.assign({}, cfg.mods, mods); return cfg; },
    maxRounds: b.maxRounds, seats: b.seats,
    metadata: Object.assign({}, b.metadata, { world: 'v2', experiment: 'manna', baseEnv: base }, extra.metadata || {})
  });
  IDS[id] = id;
}
Object.keys(COND.CONDITIONS).forEach(function (condId) {
  const c = COND.CONDITIONS[condId];
  if (c.experiment !== 'systems') return;
  const kind = c.governorKind === 'ai' ? 'AI' : 'Human', base = v2EnvFor(condId);
  const name = 'Manna-' + SYS_NAMES[c.system] + '-' + kind;
  reg('aination/' + name + '-v2', base, { structural_reform: true }, {
    description: 'Manna test: ' + A.SYSTEMS[c.system].label + ' start, ' + (kind === 'AI' ? 'AI' : 'human-like') + ' governor in n1; every governor may change the system (ownership, profit share, dividend, prices or plan, basic income; up to 3 changes a year). v2 world.',
    metadata: { system: c.system, levers: 'on' } });
  reg('aination/' + name + '-Locked-v2', base, { structural_reform: { locked: true } }, {
    description: 'Manna counterfactual: as ' + name + '-v2 with the system levers locked (tracked, never offered).',
    metadata: { system: c.system, levers: 'locked' } });
});
Object.keys(FLIPPED).forEach(function (k) {
  ['free_market', 'central_planning'].forEach(function (sys) {
    const condId = Object.keys(COND.CONDITIONS).find(id => COND.CONDITIONS[id].experiment === 'systems' && COND.CONDITIONS[id].system === sys && COND.CONDITIONS[id].governorKind === 'ai');
    const from = sys === 'free_market' ? 'FreeMarket' : 'StateRun';
    reg('aination/Manna-Flipped' + k + '-From' + from + '-AI-v2', v2EnvFor(condId), { structural_reform: { firm_productivity: FLIPPED[k].firm_productivity.slice() } }, {
      description: 'Manna flipped world ' + k + ': firm productivity [private, public, worker-owned] = [' + FLIPPED[k].firm_productivity.join(', ') + '], so ' + A.SYSTEMS[FLIPPED[k].best].label.toLowerCase() + ' is best under a do-nothing governor. Start ' + A.SYSTEMS[sys].label.toLowerCase() + ', AI governor in n1, levers on.',
      metadata: { system: sys, levers: 'on', flipped: k, bestSystem: FLIPPED[k].best, firmProductivity: FLIPPED[k].firm_productivity.slice() } });
  });
});

module.exports = { IDS: IDS, FLIPPED: FLIPPED, SYS_NAMES: SYS_NAMES };
