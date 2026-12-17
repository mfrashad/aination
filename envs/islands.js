/*
 * Island trade envs (world F2 in docs/plans/LOOP.md): several island nations, each best at one thing, trading
 * by ship (mods/trade/trade.js) and talking (mods/diplomacy/diplomacy.js). Node only.
 *
 *   require('./envs/islands.js');
 *   const W = AINation.make('aination/Islands-Trade-v2', { seed: 3, seats: { '*.governor': 'rules' } });
 *
 * aination/Islands-Trade-v2        4 islands (free market, safety net, co-op, public-owned firms; best at food,
 *                                  tools, timber, food), v2 world, 60 rounds. Trade on (import taxes, embargoes),
 *                                  messages every year, arms and aid pacts possible, each island sets its take
 *                                  from the shared forest and fishing grounds; conflict ladder on, no nuclear weapons.
 * aination/Islands-Trade-Peace-v2  the same with the conflict ladder off (war optional)
 * aination/Islands-Trade-Five-v2   5 islands (adds a state-run island), war on
 * metadata.world = 'islands' so a visual pack can draw sea and harbours.
 */
'use strict';
const A = require('../engine.js');
const REAL = require('../mods/realism');
require('../mods/trade/trade.js');
require('../mods/diplomacy/diplomacy.js');

const SYSTEMS = ['free_market', 'social_democracy', 'cooperative', 'market_socialism', 'central_planning'];
function config(count, war) {
  return function (seed) {
    const c = A.defaultConfig();
    c.seed = seed; c.maxRounds = 60;
    c.world = Object.assign(c.world, { escalation: war, randomShocks: true });
    c.nations = SYSTEMS.slice(0, count).map(function (sys, i) {
      return { id: 'n' + (i + 1), system: sys, population: 60, nuclear: false,
        governor: i % 2 === 0 ? { type: 'aligned_ai', goal: 'welfare' } : { type: 'human_persona' }, policies: {}, safeguards: {} };
    });
    c.mods = Object.assign({}, REAL.V2_MODS, {
      escalation: war, nukes: false,
      trade: { specialties: 'food,goods,wood' },
      diplomacy: { talk: 'repeated', treaties: 'arms,aid', quota: true }
    });
    return c;
  };
}
const IDS = {};
[['aination/Islands-Trade-v2', 4, true, '4 islands that trade by ship, talk once a year and share fishing grounds and forests; conflict ladder on, no nuclear weapons.'],
 ['aination/Islands-Trade-Peace-v2', 4, false, '4 trading islands with the conflict ladder off.'],
 ['aination/Islands-Trade-Five-v2', 5, true, '5 trading islands (adds a state-run island); conflict ladder on, no nuclear weapons.']].forEach(function (e) {
  A.registerEnv(e[0], { description: e[3], config: config(e[1], e[2]), maxRounds: 60, metadata: { world: 'islands', islands: e[1], war: e[2], realismMods: Object.keys(REAL.V2_MODS), mods: ['trade', 'diplomacy'] } });
  IDS[e[0]] = e[0];
});
module.exports = { IDS: IDS };
