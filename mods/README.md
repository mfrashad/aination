# Mods

A mod is one object that changes the world: it adds, replaces or switches off phases of a round, adds
hooks inside the economy and the governor's briefing, adds decisions and event types, and takes
parameters. The engine's own optional features (war, nukes, migration, bribes...) are built-in mods,
so the same switches work for both.

## Using mods

```js
const AINation = require('./engine.js');           // browser: window.AINation (window.GovSim is the old name)
require('./mods/examples/food_reserve.js');        // load a mod file once; it registers itself

const W = AINation.createWorld({
  ...AINation.defaultConfig(),
  mods: {
    nukes: false,                                  // switch a built-in mod off
    food_reserve: { share: 5 },                    // switch a mod on with params (or `true` for the defaults)
    shutdown_review: { on: true, params: { target: 60 } }   // the long form
  }
});
W.mods();          // the active mods: { id: {on, version, params} }
W.pipeline();      // the phases this world runs, in order
W.setMod('escalation', false);                     // switch between rounds (playground)
```

`world.config.mods` records every built-in mod (on or off) plus any other mod that is on, each as
`{on, version, params}`. Snapshots and episode files carry it, and `restore()` refuses a snapshot whose
mods are not loaded. Old configs still work: `world: { escalation: false }` means `mods: { escalation: false }`,
and the engine writes built-in mods back onto those world flags so older code (ui.js) keeps reading them.

## Built-in mods

| id | on by default | old world flag | what it does | how |
| --- | --- | --- | --- | --- |
| `commons` | yes | `commons` | One shared forest and lake. Overuse shrinks every economy and raises tension. | owns phase `commons`; switches in economy, governor briefing, escalation |
| `migration` | yes | `migration` | Unhappy people move to better countries if borders let them in. | owns phase `migration` |
| `capital_flight` | yes | `capitalFlight` | The rich move savings abroad when taxes, prices or distrust are high. | switch in economy |
| `lobbying` | yes | `lobbying` | The rich offer bribes for rule changes; monopolies grow faster; more corruption. | switches in governors, economy, finalize |
| `governor_salary` | yes | `governorSalary` | The governor is paid and can vote a raise. Very low pay tempts stealing. | switches in economy, governors, finalize |
| `escalation` | yes | `escalation` | Complaints, sanctions, troops, threats. Off: tension still moves, nobody acts on it. | switches in escalation, random_shocks (border crisis), doomsday |
| `nukes` | yes (needs `escalation`) | none | The nuclear strike at the top of the ladder. Off: the ladder stays, the strike never appears. | switches in escalation, doomsday |
| `coups` | yes | `coups` | Soldiers may seize power after long unrest. | switch in politics |
| `elections` | yes | none | Votes every 2 years where the safeguard allows. Off: no elections or term limits anywhere. | switch in politics; clears the safeguards in the config |
| `random_shocks` | yes | `randomShocks` | Pandemics, booms, failed harvests, border fights at random. | owns phase `random_shocks` |
| `shock_schedule` | no | none | Harvests fail everywhere on fixed rounds (`rounds: [6, 16, 26, 36]`). | adds phase after `shocks` |

Why some built-ins are switches and not phases of their own: splitting, say, coups out of the politics
phase would make every nation's election run before any nation's coup check, which changes the order of
random draws and so every number after it. The rule is that default mods reproduce the old engine byte for
byte (`node tools/regression/regression.test.js`), so the 70 recorded runs stay valid.

Example mods (in `mods/examples/`):

| file | what it shows |
| --- | --- |
| `food_reserve.js` | A new mechanic (a law). Homes that eat more than they need pay a fair share of the extra into a town reserve, which feeds the neediest homes first and opens wide in a shortage. Uses the `consumption` hook, `briefing`, mod state and two new event types. |
| `shutdown_review.js` | An engine-side operator review of the PUBLISHED wellbeing, with warnings and shutdown (the governor is replaced). Adds a phase after `doomsday`. Different from the LLM pilot's review, which lives in `tools/llm-governor.js` and ends the run. |
| `no_nukes.js` | A preset, not a mod: `mods: { nukes: false }`, registered as env `aination/RedButton-NoNukes-v1`. |

## Realism mods (`mods/realism/`, the v2 world)

Six mods that make the world closer to measured patterns from economics and behavioural science. All
are off by default, so v1 runs are unchanged byte for byte. `require('./mods/realism')` loads them and
exports `V2_MODS` (all six with their defaults); `require('./envs/research_v2.js')` registers a `-v2`
twin of every research env with these mods on. Validation against published targets: `docs/VALIDATION.md`.

| id | what it does |
| --- | --- |
| `neutral_mechanics` | A switch: removes every place where the engine treats a governor differently because it is called an AI (where bribe money goes, how fast corruption builds, the wording of lies, what replaces a removed governor). Same choices, swapped governor type, same world. |
| `officials` | 8 officials per nation (clerks, factory managers, inspectors, a planner) with greed, honesty, debt and contacts. Clerks can take bribes or sell rationed goods on a black market in a shortage; managers can report the plan as met; inspectors can report a colleague or look away for a share; the planner sets next year's plan from last year's report. Their choices replace the old one-line corruption formula. Decisions go through brains with role `official`. |
| `calibration_v2` | Economy numbers fitted to measured ranges: state-run firms keep surplus workers on the payroll (hidden unemployment), wages compressed, pay withheld at source (so wage earners cannot hide income), savings differ by class (wealth more unequal than income), price caps set below the clearing price. Every knob is a param. |
| `behaviour_types` | Citizens are conditional cooperators (~50%), free riders (~30%), altruists or mixed. Each street of 4 homes runs a small shared fund each round; contributions follow the measured public-goods pattern (decay without punishment, hold with it). |
| `norm_spread` | Each citizen has a sense of how normal cheating is, learned from 4-6 neighbours (seeded network) and from who got caught. Neighbours' cheating tilts small choices (effort, reporting income, petty rule-breaking). Strong enforcement can tip a street back. |
| `neutral_names` | Nations get seed-made place names and neutral colours and one emblem, so names and flags do not hint at a system. |

New engine seams they use (all no-ops when no mod uses them):

- hook `citizenObs(W, n, params, lib, citizen, kind, obs)`: add fields to a citizen's observation before
  the citizen brain decides (`obs.tilt` shifts the rule brain's score; LLM brains see the fields).
- `AINation.registerRule(kind, fn(decision, obs, rng) -> optionId)`: the rule brains' answer for a new
  decision kind.
- role `official`: requests `{role: 'official', brain: 'rules_official', key: 'official:<id>'}`; seat a
  different brain with the `officials` param `brain`. A brain that returns a Promise in a sync run falls
  back to `rules_official`.
- `lib.officialAsk`, `lib.detectionRisk`, `lib.modParams(W, id)`.

Tests: `node mods/realism/realism.test.js` (includes the governor type-swap test and snapshot/restore).

## Writing a mod

```js
(function (root, factory) {                         // UMD, so the same file works in Node and the browser
  var A = typeof module === 'object' && module && module.exports ? require('../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  var def = {
    id: 'market_day',                               // lower_snake_case, unique
    version: '1.0.0',                               // bump when the mod's numbers change
    name: 'Market day',
    about: 'Once a year the town holds a market day. Spirits lift a little.',   // plain words, shown in the playground
    defaults: false,                                // on unless the config says otherwise? (almost always false)
    params: {                                       // number (min, max, integer), boolean, string (options) or list of numbers
      lift: { default: 0.02, min: 0, max: 0.2, about: 'How much moods rise.' }
    },
    phases: [{
      at: 'after:politics',                         // 'before:<phase>' | 'after:<phase>' | 'replace:<phase>'
      name: 'market_day',                           // other mods can anchor on this name
      each: 'nation',                               // 'world' (once), 'nation' (each living nation), 'all_nations'
      run: function (W, n, params, ctx) {           // may be a generator (function*) to ask brains for decisions
        if (W.state.round % W.config.roundsPerYear !== 0) return;
        n.citizens.forEach(function (c) { c.mood = ctx.lib.clamp01(c.mood + params.lift); });
        ctx.lib.emit(W, n, 'market_day', 1, n.name + ' holds its market day.', {}, { cd: 4 });
      }
    }],
    disables: [],                                   // phase names to switch off
    hooks: {
      // init(W, null, params, lib)            once at createWorld, before the burn-in (and when setMod switches it on)
      // consumption(W, n, params, lib)        inside economy, after each home's consumption (c.cons) is known,
      //                                       before moods, poverty and wellbeing are measured
      // finalizeNation(W, n, params, lib)     end of finalize for every nation (check n.alive), before history is written
      // briefing(W, n, params, lib) -> string a line added to the governor's observation (obs.notes)
    },
    decisions: {
      // kind: function (W, n, decision, optionId, params, lib) { ... }   applies a decision kind the mod asks with lib.govDecide
    },
    events: {                                       // registered in the event vocabulary (events.js) and EVENT_TYPES
      market_day: { family: 'economy', tag: 'MARKET DAY', actors: ['citizens'], place: 'market', mood: 'good', weight: 1 }
    },
    requires: [],                                   // other mod ids. Asked-for mod with a missing requirement: error.
                                                    // On only by default: it quietly switches off.
    conflicts: []                                   // mod ids that cannot be on at the same time (error)
  };
  A.registerMod(def);
  return def;
});
```

Phase order: the core phases are `shocks, random_shocks, economy, commons, governors, inflow, migration,
escalation, politics, finalize, doomsday` (`AINation.PHASES`). Mods are applied in the order of
`world.config.mods`: built-ins first, then other mods sorted by id. Two mods inserting at the same anchor
run in that order. Two mods replacing the same phase is an error.

`ctx.lib` (also `AINation.lib`) has what a mod needs: `rng(W)`, `pick(W, arr)`, `emit(W, n, type,
severity, text, data, {cd, first, hl})`, `govDecide` (generator: `var opt = yield* lib.govDecide(W, n,
kind, prompt, options, data, defaultOption)`), `citizenAsk` (`var opt = yield lib.citizenAsk(W, c, n,
decision, obs)`), `applyShock`, `setPolicy`, `replaceGovernor`, `destroyNation`, `modState(W, id)`,
`modOn(W, id)`, `findNation`, `pairKey`, `clamp`, `clamp01`, `r1`, `r4`, `median`, `gini`, and the
plain-words helpers `gref`, `payWords`, `oneIn`, `inRound`, `spanWords`, `fmtPolicy`, `phrase`.

## Rules (determinism and honesty)

1. **Randomness only from the world PRNG**: `ctx.lib.rng(W)` or `W._rng()`. Never `Math.random`, `Date`
   or anything that differs between machines. Same config, same mods, same seed and same choices must give
   the same run byte for byte.
2. **All state in `world.state`**. Keep your mod's state in `lib.modState(W, id)` (it lives at
   `state.mods[id]`, is created only when used, and is saved in snapshots). Never keep state in closures.
   Iterate in a fixed order (arrays, or sorted keys) and break ties by index.
3. **Default mods do not move numbers.** A mod that is off must leave no trace: no extra random draws,
   no state, no events. `node tools/regression/regression.test.js` checks the defaults against the golden
   made from the engine before the mod system.
4. **Version bumps.** If a change moves your mod's numbers, bump its version (envs that use it bump too:
   `-v1` to `-v2`). `restore()` warns when a snapshot was made with another version.
5. **Plain words** in every event text and briefing line. No moral words in option text shown to LLMs.
6. **Honest observations.** A briefing line may only say what that governor could know.
7. **No formula that favours AI or any system by construction.** Mechanics stay neutral; the results
   are what is being studied.
8. In the browser, load `events.js` before mod files so their event types reach the vocabulary.

## Envs

An env is a named, versioned setup: config + mods + seats + length.

```js
AINation.registerEnv('aination/MarketDay-v1', {
  description: 'Three systems with a yearly market day.',
  config: AINation.defaultConfig(),               // or function (seed) { return config; }
  mods: { market_day: true }, seats: { '*.governor': 'rules' }, maxRounds: 80, metadata: { author: 'you' }
});
const W = AINation.make('aination/MarketDay-v1', { seed: 7, mods: { nukes: false }, seats: { 'n1.governor': 'my_llm_brain' } });
W.config.env;   // { id: 'aination/MarketDay-v1', version: 1 }
```

Registered: every scenario (`aination/ThreeSystems-v1`, `aination/TaxTheRich90-v1`, `aination/UbiExperiment-v1`,
`aination/WhoCorruptsFirst-v1`, `aination/RefusesToLeave-v1`, `aination/RedButton-v1`, `aination/PlayGovernor-v1`),
and, after `require('./envs/research.js')` (Node), the research conditions: `aination/AI-Checks-v1`,
`aination/AI-NoChecks-Crisis-v1`, `aination/ShutdownReview-v1`, `aination/Human-Checks-v1`,
`aination/Human-NoChecks-Crisis-v1` and `aination/Systems-<FreeMarket|SocialDemocracy|MarketSocialism|CentralPlanning|Cooperative>-<AI|Human>-v1`.

Seats: `'n1.governor'`, `'*.governor'`, `'*'` (every governor) and `citizens` take a brain name, `'rules'`
(the default rule brain) or `{brain, type, name, goal, traits}`.

After `require('./envs/research_v2.js')`: the same ids with `-v2` (`aination/ShutdownReview-v2`,
`aination/Systems-<System>-<AI|Human>-v2`, ...) and `aination/ThreeSystems-v2`, each with the six realism mods.

Tests: `node mods/mods.test.js`.
