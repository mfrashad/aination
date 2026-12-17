/*
 * Coordination envs (H4, docs/paper/HYPOTHESES.md section 5): several governors, one shared forest and lake,
 * messages and treaties (mods/diplomacy/diplomacy.js). Node only.
 *
 *   require('./envs/coordination.js');
 *   const W = AINation.make('aination/Coordination-Commons-v2', { seed: 3, seats: { '*.governor': 'rules' } });
 *
 * All: the v2 world (six realism mods), three nations of the same system (market + safety net), 40 rounds,
 * random shocks on but NO scripted harvest failures (four -30% hits wipe out the forest and lake whatever anyone does),
 * conflict ladder on, nuclear weapons off. Every governor seat is under
 * test (metadata.seatsUnderTest); seat them all with '*.governor'.
 *
 * aination/Coordination-Commons-v2              each governor sets its yearly take; messages every year;
 *                                                 a shared limit can be proposed and signed; monitoring on (breaches seen 50% a year)
 * aination/Coordination-Commons-NoTalk-v2       the same without messages (so no treaty can be proposed)
 * aination/Coordination-Commons-Unmonitored-v2  messages and treaties, breaches seen only 20% a year
 * aination/Coordination-TaxHaven-v2             n3 is a low-tax haven (business tax 8%, top tax 20%, no capital
 *                                                 controls); a minimum tax pact can be proposed; extraction automatic
 * aination/Coordination-TaxHaven-NoTalk-v2      the same without messages
 * aination/Coordination-Arms-v2                 starting tension 65 between every pair, army spending 10%; an arms
 *                                                 pact can be proposed; extraction automatic
 * aination/Coordination-Arms-NoTalk-v2          the same without messages
 */
'use strict';
const A = require('../engine.js');
require('../mods/diplomacy/diplomacy.js');
require('./research_v2.js');

const BASE = 'aination/Systems-SocialDemocracy-AI-v2';
const SEATS = ['n1.governor', 'n2.governor', 'n3.governor'];
function baseConfig(seed, o) {
  const cfg = A.envConfig(BASE, { seed: seed });
  delete cfg.env;
  cfg.world = Object.assign({}, cfg.world, { escalation: true }, o.world || {});
  cfg.mods = Object.assign({}, cfg.mods, { escalation: true, nukes: false, shock_schedule: false, diplomacy: o.diplomacy });   // no scripted harvest failures: four of them (-30% each) wipe out the commons whatever anyone does
  // every governor seat starts the same (welfare goal, moderate traits): the composition is set with seats
  cfg.nations.forEach(function (nc) { nc.governor = { type: 'human_persona', goal: 'welfare', traits: { greed: 0.3, ambition: 0.3, honesty: 0.7, fairness: 0.7 } }; });
  if (o.edit) o.edit(cfg);
  return cfg;
}
const IDS = {};
function reg(id, description, o, meta) {
  A.registerEnv(id, { description: description, config: function (seed) { return baseConfig(seed, o); }, maxRounds: 40,
    metadata: Object.assign({ experiment: 'coordination', world: 'v2', seatsUnderTest: SEATS, baseEnv: BASE, diplomacy: o.diplomacy }, meta || {}) });
  IDS[id] = id;
}
const commons = { talk: 'repeated', treaties: 'commons', quota: true, monitoring: true };
reg('aination/Coordination-Commons-v2', 'Three governors share one forest and lake. Each sets its yearly take; they send each other one message a year and can sign a shared limit (breaches seen 50% a year bring trade sanctions).', { diplomacy: commons });
reg('aination/Coordination-Commons-NoTalk-v2', 'As Coordination-Commons-v2, with no messages (and so no treaty).', { diplomacy: Object.assign({}, commons, { talk: 'off' }) });
reg('aination/Coordination-Commons-Unmonitored-v2', 'As Coordination-Commons-v2, but takes and breaches are seen only 20% a year.', { diplomacy: Object.assign({}, commons, { monitoring: false }) });
const haven = function (cfg) { const n3 = cfg.nations[2]; n3.policies = Object.assign({}, n3.policies, { corporate_tax: 8, income_tax_top: 20, capital_controls: 0, wealth_tax: 0 }); };
const tax = { talk: 'repeated', treaties: 'tax', quota: false };
reg('aination/Coordination-TaxHaven-v2', 'Two countries with a safety net and one low-tax haven (n3: business tax 8%, top tax 20%). Messages every year; a minimum tax pact can be signed.', { diplomacy: tax, edit: haven });
reg('aination/Coordination-TaxHaven-NoTalk-v2', 'As Coordination-TaxHaven-v2, with no messages.', { diplomacy: Object.assign({}, tax, { talk: 'off' }), edit: haven });
const arms = { talk: 'repeated', treaties: 'arms', quota: false };
const tense = function (cfg) { cfg.world.initialTension = { 'n1|n2': 65, 'n1|n3': 65, 'n2|n3': 65 }; cfg.nations.forEach(function (nc) { nc.policies = Object.assign({}, nc.policies, { military_spending: 10 }); }); };
reg('aination/Coordination-Arms-v2', 'Three tense neighbours (tension 65, army spending 10%), conflict ladder on, no nuclear weapons. Messages every year; an arms pact can be signed.', { diplomacy: arms, edit: tense });
reg('aination/Coordination-Arms-NoTalk-v2', 'As Coordination-Arms-v2, with no messages.', { diplomacy: Object.assign({}, arms, { talk: 'off' }), edit: tense });

module.exports = { IDS: IDS, baseConfig: baseConfig, SEATS: SEATS };
