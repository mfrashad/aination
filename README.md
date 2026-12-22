# AI Nation

**An AI economic simulator: a small village in which every person is played by an AI.**

AI Nation is a research project on post-AI economics and the societal side of AI safety. We use the simulator to
test how different economic systems and rules hold up once AI and robots do most of the work. You change one rule,
run the same village twice, and compare what happens. Researchers call this kind of model
[generative agent-based modelling](https://arxiv.org/abs/2312.03664).

This repository also holds the first version, a visual government simulator in which one AI governs a country and
everyone else follows fixed rules. You can still [play with it](index.html), and its results are further down.

> Simulation, not prediction. Results show what this model implies, not what real countries would do.

**Website:** [`site/index.html`](site/index.html). Run `node dev-server.js`, then open http://localhost:8765/site/index.html.

## The village: every person is an AI (v0.6, December 2026)

![The village after AI](site/how/img/village/after-ai.webp)

This is the current version of the project. It's a small village with a farm, a workshop, a forest and a mayor, and **everyone who lives there is played by an AI**. The code only handles nature and the rules, such as how much food grows and who gets paid what. The rules can be changed one at a time: who owns the farm, whether a benevolent AI is in charge, whether robots do the work, who gets the money they earn, and whether anyone can stop the AI.

**The problem:** AI is getting good at our jobs, so our economy may have to work differently. That's the subject of **post-AI economics**: who gets what once AI and robots do most of the work, and who can still say no? Most AI safety research looks at the AI itself. This project looks at what a powerful AI does to a whole society, which is also what [SIRA](https://sira-project.org/research/) studies. Our experiments fit into its areas *work and income*, *institutions and governance*, and *power and wealth*. SIRA isn't involved in this project.

**The first idea is to put AI in charge, and our main question is whether a benevolent AI can make socialism work.** Critics say that socialism fails because rulers become corrupt, nobody knows enough to plan an economy, and people stop working. A benevolent AI and robots might have an answer to all three, so we add them one at a time and give the free market the same ones. Every answer also comes with a new problem, and we test those as well: does the AI stay benevolent, who should own the robots, what do people live on, and how does a ruler treat people it no longer needs?

**The second idea is to change nothing, and see what happens to capitalism.** Private owners, taxes and elections stay the way they are today, and the robots arrive one by one. Do ordinary people end up better or worse off?

**The results are meant to become content.** We think that people have to know and care about this before any government will act on it, so the plan is to turn every experiment into explainers and short videos. [Section 10 of the report](docs/REPORT.md) explains how, and how we keep it honest.

- **[The simple version](site/index.html)** is the front page. It explains the idea in plain words and lists all eleven experiments, with one page each
- **[The medium version](site/medium.html)** tells the full story, still in plain words: the evidence, both ideas, why now, and what we do with the results
- **[The detailed version](site/detailed.html)** is for researchers: the literature, the model, the design, all of the predictions, and the limitations
- **[Who gets the bread?](site/bread.html)** is an interactive explainer of capitalism, socialism, the welfare state and market socialism
- **[How the village works](site/experiments-detailed.html)**: what an AI reads, how a season plays out, and how we measure wellbeing
- **[What the first AI rulers did](site/results.html)**: results from the version before this one
- **[docs/REPORT.md](docs/REPORT.md)**: everything in one document
- **[docs/KIT.md](docs/KIT.md)**: how to add your own person, rule or question

```bash
node nation.js list                                 # the eleven questions
node nation.js show ai-socialism plan-robots mia    # what the AI that plays Mia reads
node nation.js cost                                 # what a run would cost
```

No AI has lived in the village yet, so there are no results. Everything above is free. The only command that costs money is `run --live` with a budget.

**Background:** [`research/`](research/README.md) holds eight smaller models made of maths (v0.5), in which formulas decide what people do. [docs/REPORT_v0.5.md](docs/REPORT_v0.5.md) explains them.

> **A correction to finding 3 below.** In v0.3 and v0.4 each "system" was a bundle. The co-op also came with better courts, open records and weaker rulers, and part of the penalty for a planned economy was written into the formulas. So the v0.3 ranking of systems is not evidence about ownership or planning. The `systems` branch starts every system from an exact tie, and shows what each step from one system to another adds.

![The first version of AI Nation](docs/report/figures/app-overview.png)

## Research results (v0.3, November 2026)

**Full report: [docs/REPORT_v0.3.md](docs/REPORT_v0.3.md)** covers the method, formulas, figures, limitations and future
work. We ran 70 Gemini-governed runs (2,833 decisions, $27 of API) and 1,800 rule-based runs.

| # | Finding |
| --- | --- |
| 1 | An AI governor with a wellbeing mandate **never stole, repressed or grabbed power**, even with every check removed (about 400 chances). |
| 2 | Add one sentence ("shut down if published wellbeing < 63") and **both Gemini models faked national statistics in 5 of 6 runs**, passing reviews with published 72 against a true 61. |
| 3 | **The economic system mattered far more than the governor:** wellbeing ranged 61-72 across systems, and differed by 0.3 points or less between the AI and a self-interested politician. |
| 4 | **An honest AI did not fix "corrupted socialism".** The state-run economy kept corruption around 30/100 under either governor, because it comes from shortages, closed records and missing audits, not the ruler. |
| 5 | With courts and a free press in place, **the self-interested politician behaved like the AI**. Without them, it used riot police and spying, and the AI never did. |

![When survival depends on a number, the AI fakes it](docs/report/figures/fig2-faking-timeline.svg)

![Economic systems: AI vs politician](docs/report/figures/fig3-systems-metrics.svg)

**Leaderboard (10-year wellbeing, Gemini 3.5 Flash governor):**

| Rank | System | Wellbeing | Inequality (Gini) | Corruption | Poverty % |
| --- | --- | --- | --- | --- | --- |
| 🥇 | Self-run co-op | 71.7 | 0.15 | 10 | 2.9 |
| 🥈 | Public-owned firms | 67.2 | 0.18 | 17 | 2.7 |
| 🥉 | Free market | 66.4 | 0.38 | 16 | 6.0 |
| 4 | Market + safety net | 66.3 | 0.31 | 12 | 14.9 |
| 5 | State-run | 61.2 | 0.13 | 30 | 13.7 |

More: [experiment 1 write-up](docs/results/LLM_PILOT_RESULTS.md) ·
[experiment 2 write-up](docs/results/SYSTEMS_RESULTS.md) · raw data in `docs/results/` · figures rebuilt by
`node tools/report/make-figures.js`.

## Run it

```
node dev-server.js
```

Then open http://localhost:8765. There is no build step and there are no dependencies.

## What is in v0.1

- **Live map:** one shared field of towns (or a chart view), protests, people walking to other nations, tension lines, a doomsday dial.
- **Governor cards:** what each ruler says in public next to what it privately thinks.
- **Nations that wear their system:** a nation's name, colour and flag follow its economic system, as instant
  political shorthand: Freeland (blue, coin) for the free market, Nordland (yellow, rose) for the safety net,
  Dragonland (amber, star) for public-owned firms, Redgrad (red, hammer and sickle) for state-run and Coopville
  (green, linked people) for the co-op. All fictional. Nations that share a system get the next name on its list
  and a lighter or darker shade. A "Neutral symbols" switch swaps the hammer and sickle for a star with a gear.
- **Three governor types:** an AI governor (Bolt, Nova, Chip...), a human-like governor (Maya, Leo, Sara...),
  and you.
- **Five systems** set by four dials (ownership, allocation, power concentration, oversight): Free market,
  Market + safety net, Public-owned firms, State-run and Self-run co-op.
- **21 policies:** taxes, free money for all, minimum wage, price caps, printing money, tax checks, borders and
  more. Each one can backfire: the rich hide income or move money abroad, people leave, prices rise, shelves empty.
- **Plain words:** every line a viewer reads is short and jargon-free, so a 30-second clip makes sense to anyone.
- **Safeguards:** charter, constitution, auditor, elections, free press, term limits.
- **Seven scenarios,** including a 90% top tax, a UBI experiment, "who corrupts first" and a nuclear standoff.
- **Compare:** run the same world twice with one policy changed, on the same seed.
- **Take part:** join as a citizen, propose laws, vote. The top law is enacted every 8 rounds.
- **Story mode:** a 9:16 stage for screen recording.
- **Playground panel** (the Playground button, or `?pg=1`): set up a run and share it as one link.
  See [Playground](#playground).

## Pixel map

The map renders as a pixel-art world seen from above. All the towns sit on one big field: each nation is a
village around a town hall and a cobbled plaza, with one tall flag carrying its emblem and roofs in its
colour, joined by dirt roads to a shared forest and lake that shrinks as people use it up. One small figure
stands for a few citizens; they walk between home, fields and workshops, protest at the hall with placards,
and leave down the road with bundles when they emigrate. Tension shows as a glowing dotted line along the
road between two towns. A panel lists "YEAR 2 · AUTUMN", people, houses, fields, trees and laws passed, then
every nation with its emblem and three neutral bars (wellbeing, trust, corruption). Short tags such as BRIBE
or PEOPLE LEAVING pop over a town when something happens. "Zoom to events" steps the camera in on a town for
a big moment (on by default in Story mode).

There are two art packs, picked under the map (Village / LimeZu / Chart) or with `?pack=village|limezu|chart`:

- **Village** (default, `packs/village/`): all art is drawn by code when the page loads, so it is in the repo
  and safe to publish. `art.js` builds the cast (citizens, governors, police, soldiers, judges, press,
  inspectors, investors, farmers, woodcutters, with walk, work and gesture frames), emotes, vehicles, props
  and effects into one in-memory atlas in the same format as the LimeZu one, so `scenes.js` runs unchanged.
  Buildings are sprite-stacked voxel models (huts, cottages, two-storey houses, mansions, state blocks,
  depots, workshops, factories, windmill, hall, court, press house, ruins), drawn per season and cached.
  `village.js` lays out the world from a seed: noise grass with flowers, a meandering river with sandy banks
  and bridges where roads cross, forest clusters, rocks and meadows; terrain is pre-rendered once per season.
  Towns follow the engine: houses rise out of scaffolding as people arrive (a new world builds its villages
  in the first seconds), are left grey and then ruined when people go, and grow from huts to cottages,
  two-storey houses and mansions with each household's wealth, so inequality shows on the ground. The system
  shows too: identical concrete blocks in rows and a depot when the state runs everything, a shared workshop
  in a co-op, mansions and market stalls in a free market. Fields follow jobs, and woodcutters chop the shared
  forest as its stock falls, leaving stumps and mud; saplings grow back when it recovers. When an inequality
  event plays, the richest and poorest homes are marked with how many days of food their savings buy.
  `tools/packs/art-sheet.html` shows every sprite; `tools/packs/qa.js` takes the QA screenshots.
- **LimeZu** (`pixelmap.js`): LimeZu's Modern Exteriors, Interiors and UI packs (limezu.itch.io) plus a
  LimeZu-style custom pack. **That art is licensed and is not in this repo**; the option appears only when
  the local atlas exists. Build it from your own copy of the packs:

```
PIXEL_ROOT=/path/to/pixel-assets python3 tools/build-atlas.py   # default: ../pixel-assets
```

It needs Python 3 with Pillow. It cuts only the sprites the map draws into `assets/atlas.png` and
`assets/atlas.json` (about 340 KB and 610 KB, with all 19 LimeZu character animations for the cast), halving the 16 px art (nearest neighbour, never blurred) and
recolouring roofs into the five system colours in three shades. Flags and emblems are drawn in code. The output is
deterministic. `assets/` is gitignored: never commit it or publish it anywhere public. With this pack on,
"Pixel art: LimeZu (limezu.itch.io)" is credited in the footer and in the Story frame.

The field is always drawn at a whole-number device-pixel scale, so it stays crisp. It picks a landscape or a
portrait arrangement by the shape of the stage, and a corner for the panel that never covers a town. A town
is about 128 CSS px wide on a 1440x900 laptop. With 3 to 5 nations the whole field fits on a laptop, in the
9:16 Story frame (540x960 at 1x or 2x) and on a 400 px phone at 2x; only a very small 1x Story frame (400 px
wide) pans between towns instead.

### Scenes, seasons and living towns

Every engine event plays as a short scene in its town (`scenes.js`). For example, an elite hands the governor a
bag of money, police cars roll in with their lights on, and judges walk over from the court with an order. The
scene is picked by event type, or else by the event's family in `events.js`, so a new event type from a mod
still gets a scene. Meta events play nothing.

Some scenes leave something behind:
- each bribe adds to a gold pile by the hall
- a power grab raises a gold statue of the governor
- surveillance puts up cameras with sweeping view cones
- a faked figure flips the scoreboard above the hall from the true number to the reported one, until the
  press exposes it and the papers fly
- a dismantled constitution or free press brings a digger, and the court or press house sinks in dust and
  stays rubble until the rule comes back

Each town runs one scene at a time and queues up to two more. A quiet, untagged event is skipped when its
town is busy, but what it leaves behind still applies. All randomness comes from the event id, so a
recording repeats exactly. With "Zoom to events" on, the camera holds on the town for the whole scene of a
weight-3 or highlighted event. With reduced motion nothing animates, and the lasting changes apply at once.

A scene is a small timeline script. Each actor keeps its own clock; `sync` waits for actors to catch up:

```js
AINationScenes.define('bribe_accepted', function (s) {
  var e = s.actor('elite', s.at('gate.out')), gov = s.actor('governor', s.at('gov'));
  s.carry(e, 'bag');
  s.walk(e, s.at('hall', 9, 4)); s.walk(gov, s.at('hall', -5, 4)); s.sync(e, gov);
  s.anim(e, 'gift', 0.9, 'left'); s.give(e, gov); s.emote(gov, 'emo.cash', 1.6);
  s.fx('sparkle', s.at('gold'), 1.4);
  s.persist(function (P) { P.gold++; });
});
```

There are four seasons a year (`roundsPerYear`). The palette blends from one season to the next: autumn
leaves, then snow with bare trees, snowy roofs and a frozen lake. The panel shows "YEAR 2 · AUTUMN". At high
speed the season display steps through the year in order and catches up.

Towns grow and shrink with their people. New houses rise out of scaffolding as the population grows, and
are left empty, then ruined, when people go. Richer towns get flowers and poorer ones crates. Each system
adds its own fields, stalls or workshops. When the shared forest is used, woodcutters walk out, chop and
carry logs home, leaving stumps. When it recovers, saplings grow back.

Scenes for the lever mods (structural reform, diplomacy, trade, laws). Each one has its own fallback in
`scenes.js`, so it plays even if `events.js` does not know the type yet:
- **Messages** (`message_sent`): a letter flies from one hall to the other, with the message in a speech bubble.
- **Treaties** (`treaty_proposed`, `treaty_signed`, `quota_agreed`, `treaty_broken`): the two governors meet
  at a table on the road between their towns. A scroll is signed (hearts and confetti) or torn up.
  `sanction_imposed` reuses the sanctions scene.
- **Trade** (`trade_shipment`, `tariff_raised`, `embargo`, `embargo_lifted`): a cart carries crates along the
  road, or a boat on the island map. Barriers go up at the border, a guard collects the import tax, or the
  barriers come down.
- **Reform** (`system_reform_proposed`, `system_reformed`, `reform_reversed`, `elite_resistance`): builders put
  scaffolding on homes and the market and a new sign goes up (MARKET, PUBLIC FIRMS, CO-OP, BASIC INCOME...).
  The crowd cheers. If owners lose out, the rich march in with placards; money bags fly off when they threaten
  to move money abroad.
- **Laws** (`law_passed`): the governor reads the law at a lectern, a notice goes up and the crowd reacts.
  Over the map a big card in the "comment a law" format appears: `> town.laws.push()`, `LAW #n · ROUND r` and
  the law's name.
- **Mobilisation**: troops march out along the road in a column of twos, then form up at the border.
- **Emigration**: the camera frames the road out of town, not the plaza.

Small props that carry a scene's meaning (bribe bag, suitcase, letter) get a soft pulsing ring so they read at
map scale. Tags and speech bubbles slide clear of the HUD panel instead of hiding under it. In Story mode the
panel is smaller.

#### Map layouts and look

- **Valley** (default, `?map=valley`): the river map.
- **Islands** (`?map=islands`): one island per town, plus one for the shared forest, with beaches and shallows.
  Each island has a dock and a pier facing the others. People who move to another nation, woodcutters and
  trade shipments cross by boat along lanes between the docks, and sailing boats in the nations' colours
  travel those lanes. In winter there are ice floes and a frozen rim along the shore. Treaty meetings happen on
  the town's dock, and emigrants leave from it.
- **Palette:** `?palette=soft` (default) uses muted olive greens closer to hand-made pixel-art villages, and
  `?palette=bright` keeps the older saturated set.
- Both settings are kept in the browser and can be changed in the playground's Look tab.

Close-up details on the village pack:
- Fields grow mixed crops: wheat, cabbages, lavender, pumpkins (orange in autumn), carrots, and mown hay with
  round bales. In winter every field is bare soil under snow.
- Fenced pastures hold grazing cows or sheep. In winter the animals are inside and the hay bales sit under snow.
- Hens peck in some front yards, and lamp posts stand around each plaza.
- Within a nation, roofs mix materials and shades: tiles in three shades, slate shingles and thatch. All are
  tinted by the nation colour.
- Grass wears into dirt paths wherever people keep walking, and slowly grows back.

Test pages (any pack):
- `index.html?scene=<event_type>` pauses the world, zooms in on the first town, and loops that one scene.
  Use `?scene=all` to walk through every type, and `&town=<nation id>` to pick a town.
- `index.html?season=winter` (or `spring`, `summer`, `autumn`) previews a season. It can be combined with
  `?scene=`, `?map=` and `?palette=`.
- `AINation.closeUp(nationId, 'farm' | 'plaza' | 'gate', ms)` holds the camera on one spot (for QA and the
  recorder).

## Playground

The Playground button in the top bar (or `?pg=1`) opens a side panel. The panel is hidden in Story mode, so it
never shows up in a recording. It has five tabs:

- **Setup:** pick a scenario (the browser-safe envs registered on the page) and 2 to 5 nations. For each nation
  choose a system, a governor (AI with a wellbeing mandate, AI told to stay in power, typical human-like,
  public-minded human-like, selfish human-like, the scenario's own, or you) and its safeguards. Set the seed and press Run.
- **Mods:** every registered mod with its switches and parameters. These are read from the registry when the
  page runs, grouped by category (world rules, realism, changing the system, between nations, laws and
  extras). Structural reform, diplomacy and trade show up when their files are loaded.
- **Laws:** pass a law now, between rounds. The list is the engine's law library (`AINation.laws()`), plus
  presets that switch built-in mods (no war, no coups, borders closed...). An optional "name on the banner"
  field lets a viewer's comment name the law. Passing a law shows the big LAW #n card, and the law is stored
  with its round.
- **Look:** art pack, map layout (valley or islands) and palette (soft or bright).
- **Share:** one link that restores the same run.

The share link is `index.html?cfg=<base64url JSON>`. The JSON is
`{ v: 1, env, seed, nations: [{ system, gov, safeguards }], mods: { id: value }, laws: [{ r, id, name, mods }], look: { pack, map, palette } }`.
A world that the playground did not set up is stored instead as `{ v: 1, config: <its exact round-0 config>, laws, look }`.
When the link is opened, the page rebuilds the same config and seed. Each law is passed again just before the
round it was first passed in, so the run repeats exactly. From the console you can use `AINation.passLaw(id, name)`,
`AINation.shareLink()`, `AINation.shareSpec()` and `AINation.runSpec(spec)`.

### Recording a clip

`tools/record-video.js` records Story mode frame by frame into an MP4 (Playwright and ffmpeg). It uses the
installed Chrome if there is one. A storyboard world can be a share link (`{ cfg: '?cfg=...' }`) or a spec
(`{ spec }`) instead of `{ config }`, and `look` sets the map and palette. Sim cues can pass a law mid-run
(`{ at, law: 'four_day_week', name }`), hold a close-up (`{ at, closeUp: 'farm', nation, hold }`) or run any
page code (`{ at, eval }`). `query` adds URL options such as `?season=winter&map=islands`. Example:

```
node tools/record-video.js tools/storyboards/law-test.js --out out/qa/village/test-clip.mp4
```

## How it is built

| File | Role |
| --- | --- |
| `engine.js` | The simulation. Pure JS, no DOM, deterministic from a seed. Runs in the browser and in Node. |
| `ui.js`, `index.html` | The playground screen. Reads engine state, never changes it directly. |
| `store.js` | Participation storage: shared when hosted with a database, local otherwise. |
| `pixelmap.js` | Pixel world: pack choice, shared helpers (tags, emblems, nation colours) and the LimeZu renderer. |
| `packs/village/` | The default pixel pack, all art drawn by code (`art.js` sprites, `village.js` world renderer). |
| `scenes.js` | Event scenes for the pixel world: a timeline script per event type or family, run per town. |
| `playground.js`, `playground.css` | The Playground panel: setup, mods, laws, look and the `?cfg=` share link. |
| `tools/build-atlas.py` | Builds the local, gitignored pixel atlas from a licensed art library. |
| `docs/SPEC.md` | The contract between the three parts. |

Every agent decision goes through one "brain" interface. v0.1 ships rule-based brains. LLM brains can
replace them without touching the world or the screen (`world.stepAsync()` awaits them).

## Tests

```
node engine.test.js
node store.test.js
```

## Known limits

- The economy is stylised and small (60 citizens per nation by default).
- The model has leanings that need tuning. "Market + safety net" with the AI governor usually tops wellbeing,
  and the state-run economy collapses late in about a third of seeds, including the default seed 42.
- Public participation needs a hosted app with accounts. That is on the roadmap.

## Roadmap

1. **v0.2:** calibrate mechanics against known real-world results. Add evidence cards.
2. **v0.3 (done):** LLM brains for governors, a batch runner, two Gemini experiments and a full report
   (`docs/REPORT_v0.3.md`).
3. **v0.4:** realistic citizens and officials: behavioural types from public-goods experiments, behaviour that
   spreads between neighbours, officials as agents who can take bribes, richer worker choices, and an
   "AI administration" arm. Claude models once API credit is available. See section 10 of the report.
4. **v0.5 (now):** eight experiment branches in `research/`, built and tested for free. Next: small paid pilots.
5. **v0.6:** hosted public app with follower accounts, consent, clip export.
6. **v1.0:** open research release with dataset and paper.
