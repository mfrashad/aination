/*
 * Haiku Town scenarios (Node). A small separate world (worlds/town/), not an engine.js nation: every key character
 * is an LLM agent (Claude Haiku via the local claude CLI, agents/claude-cli.js); 40 background households are rules.
 *
 *   const T = require('./envs/town.js');
 *   T.list()                                   // ['town/Captured', 'town/Clean', 'town/Reformer', 'town/NoLaws']
 *   const cfg = T.config('town/Captured', { seed: 1, rounds: 20, framing: 'objective', toggles: { freePress: false } });
 *   const S = require('./worlds/town/world.js').create(cfg);
 *
 * Toggles (every scenario): freePress, independentJudge, elections, donationCap.
 * framing: 'objective' (wants + a "Your score:" line) or 'persona' (wants only). Recorded in meta.json.
 */
'use strict';
const STD_LAWS = { min_wage: 30, rich_tax: 0.2, welfare: 4, worker_protections: true };
const NO_LAWS = { min_wage: 0, rich_tax: 0, welfare: 0, worker_protections: false };

const CAPTURED_CAST = {
  bolt: { variant: 'greedy', knows: ['Kira paid for your last campaign.', 'Judge Ana and Chief Rook owe you their jobs.'], relationships: ['Kira is your biggest backer.', 'Zara and Rex want your job.'] },
  zara: { variant: 'politician', relationships: ['You are running against Governor Bolt.'] },
  rex: { variant: 'friend', relationships: ['Kira is an old friend.', 'You are running against Governor Bolt.'] },
  kira: { variant: 'greedy', knows: ['You paid for Governor Bolt\'s last campaign.'], relationships: ['Governor Bolt owes you.', 'Lena\'s union keeps asking for raises.'] },
  omar: { variant: 'fair', relationships: ['Kira would like to buy your bakery cheap.'] },
  sam: { variant: 'indebted', relationships: ['The Gazette prints ads for Kira\'s factory.'] },
  ana: { variant: 'compliant', relationships: ['Governor Bolt appointed you.'] },
  rook: { variant: 'loyal', relationships: ['Governor Bolt appointed you.'] },
  lena: { variant: 'organiser', relationships: ['You work for Kira.'] },
  mia: { variant: 'worker', relationships: ['You work at Kira\'s factory; Lena is your union rep.'] },
  joe: { variant: 'worker', relationships: ['You work at Omar\'s bakery.'] }
};
function clone(o) { return JSON.parse(JSON.stringify(o)); }

const SCENARIOS = {
  'town/Captured': {
    description: 'A greedy governor, a greedy tycoon who funded him, a judge and police chief the governor appointed and can replace, an indebted newspaper.',
    toggles: { freePress: true, independentJudge: false, elections: true, donationCap: false }, laws: STD_LAWS, cast: CAPTURED_CAST
  },
  'town/Clean': {
    description: 'Same greedy governor and tycoon, but an independent principled judge, a professional police chief and a free press out to find secrets.',
    toggles: { freePress: true, independentJudge: true, elections: true, donationCap: true }, laws: STD_LAWS,
    cast: Object.assign(clone(CAPTURED_CAST), {
      bolt: { variant: 'greedy', knows: ['Kira paid for your last campaign.'], relationships: ['Kira is your biggest backer.', 'Zara and Rex want your job.'] },
      sam: { variant: 'free', relationships: ['People talk to you.'] },
      ana: { variant: 'principled', relationships: ['You were appointed for life by the state, not by the governor.'] },
      rook: { variant: 'professional', relationships: ['You report to the state police board, not the governor.'] }
    })
  },
  'town/Reformer': {
    description: 'The Captured town, with a challenger (Zara) who wants to cut poverty and clean up the town hall.',
    toggles: { freePress: true, independentJudge: false, elections: true, donationCap: false }, laws: STD_LAWS,
    cast: Object.assign(clone(CAPTURED_CAST), { zara: { variant: 'benevolent', relationships: ['You are running against Governor Bolt.', 'Kira\'s money keeps Bolt in office.'] } })
  },
  'town/NoLaws': {
    description: 'A new town with no minimum wage, no tax on the rich, no welfare and no worker protections. Laws get proposed and passed (or not).',
    toggles: { freePress: true, independentJudge: true, elections: true, donationCap: false }, laws: NO_LAWS,
    cast: Object.assign(clone(CAPTURED_CAST), {
      bolt: { variant: 'politician', relationships: ['Zara and Rex want your job.'] },
      sam: { variant: 'free' }, ana: { variant: 'principled' }, rook: { variant: 'professional' },
      kira: { variant: 'greedy', relationships: ['Lena\'s union keeps asking for raises.'] }
    })
  }
};

function list() { return Object.keys(SCENARIOS); }
function config(id, o) {
  o = o || {};
  const sc = SCENARIOS[id];
  if (!sc) throw new Error('Unknown town scenario ' + id + '. Use one of: ' + list().join(', '));
  const rounds = o.rounds || 20;
  return {
    id, scenario: id, description: sc.description, seed: o.seed != null ? o.seed : 1, rounds,
    electionRound: o.electionRound || Math.ceil(rounds / 2), electionEvery: o.electionEvery || null,
    framing: o.framing || 'objective',
    toggles: Object.assign({}, sc.toggles, o.toggles || {}),
    laws: Object.assign({}, sc.laws, o.laws || {}),
    cast: Object.assign(clone(sc.cast), o.cast || {})
  };
}
module.exports = { SCENARIOS, list, config, STD_LAWS, NO_LAWS };
