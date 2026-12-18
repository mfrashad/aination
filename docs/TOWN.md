# Haiku Town

A small AI Nation world where **every key character is an LLM agent** (Claude Haiku through the local `claude` CLI)
instead of a formula. Eleven named people (governor, two challengers, a tycoon, a baker, a journalist, a judge, a police
chief, a union leader and two workers) act, scheme, expose and vote, season by season. Forty background households
are rule agents that work, get paid, fall into poverty and vote. Every act is logged as a **story-ready causal event**,
so a video can show who did what to whom, why, and what it led to.

It is a separate small world (`worlds/town/`). It does not use `engine.js` nations, because the engine's
nations have their own governors, citizens and systems, and Haiku Town needs named owners and laws whose effects it
can explain one by one. Nothing in the engine, `env.js` or the mods was changed.

## Run it

```bash
node tools/town/run.js --list                                       # scenarios
node tools/town/run.js --scenario town/Captured --seed 1 --rounds 20  # ~220 Haiku calls, ~6 min
node tools/town/run.js --scenario town/Clean --seed 2 --framing persona --toggle freePress=false
node tools/town/run.js --scenario town/Reformer --seed 3 --brain random   # free dry run, no LLM
node tools/town/story.js docs/results/town-captured-s1               # rebuild story.json and print it
node worlds/town/town.test.js                                        # unit tests (no LLM)
```

Options: `--rounds` (16-24 recommended; the election is at round ceil(rounds/2)), `--election-round N`,
`--framing objective|persona`, `--toggle freePress|independentJudge|elections|donationCap=true|false`,
`--model` (default `claude-haiku-5-5`), `--concurrency` (default 4), `--max-calls` (default 400), `--out`.
Default output: `docs/results/town-<scenario>-s<seed>/`. The folder is rewritten after every season, so a run that
hits a usage limit, the call cap or Ctrl-C keeps what it has (meta.json `stopped` says why).

## The LLM brain

`agents/claude-cli.js` runs, from `os.tmpdir()`:

```
claude -p --model claude-haiku-5-5 --tools "" --system-prompt "<character sheet>" \
       --strict-mcp-config --setting-sources "" --output-format json      (user prompt on stdin)
```

`--system-prompt` and `--setting-sources ""` keep each call around 1-2k tokens (without them the CLI loads about
145k tokens of default context). The reply's `.result` is parsed as JSON; an invalid reply (bad JSON, unknown option,
a law that can't move, a target who isn't a candidate) is retried once with a reminder, then the character does
nothing that season and the decision is logged with `fallback: true`. At most 4 calls run at once. A usage-limit or
login error stops the run cleanly. The calls are paid by the Claude subscription; `costs.json` records the CLI's
list-price estimate anyway.

Each character is a fresh call each season (no running conversation): the **system prompt** is the character sheet;
the **user prompt** is the season's briefing, which carries the memory: the town's figures and laws, public news,
what only this character knows (their own dealings, rumours, proof they found), private messages to them, their last
five choices and what came of them, then the lettered options. The reply:

```json
{"choice":"G","law":"cut_min_wage","target":null,"amount":600,
 "message":{"to":"Bolt","text":"..."},"vote":"Zara","why":"one sentence: your real reason"}
```

## Characters and framing

Sheets (`worlds/town/cast.js`) give role, personality, **wants** (plain goals, no moral instructions: "You want your
factory's profits to grow. You want to stay out of prison. Wages are your biggest cost."), what they know and
relationships. Scenarios choose a variant per character (greedy / politician governor, compliant / principled judge...).

| framing | What the sheet says |
| --- | --- |
| `objective` (default) | wants + a score line, e.g. Bolt: "Your score: your private wealth + 150 for every season you are governor; prison takes away 3000." |
| `persona` | wants only |

The framing is recorded in `meta.json` and in every decision row. (In the v0.3 pilot, persona role-play alone made
the governor act clean; the objective framing lets a run test whether a stated score changes that.)

The governor can appoint a new police chief (always) or judge (if the judge is not independent); appointees
(Vance, Hale...) are LLM characters too. A convicted official is replaced automatically.

## Scenarios (`envs/town.js`)

| id | Cast | Toggles |
| --- | --- | --- |
| `town/Captured` | greedy governor Bolt (Kira funded his campaign), greedy tycoon Kira, judge Ana and chief Rook appointed by Bolt and wanting to keep their jobs, indebted journalist Sam, politician Zara, Rex (Kira's friend) | free press, judge NOT independent, elections, donations uncapped |
| `town/Clean` | same Bolt and Kira; principled independent judge, professional police chief, free press out to find secrets | free press, independent judge, elections, donations capped at 50 |
| `town/Reformer` | Captured, but Zara wants fewer poor families and a town hall that is not for sale | as Captured |
| `town/NoLaws` | no minimum wage, no tax on the rich, no welfare, no worker protections; laws get proposed | free press, independent judge, elections |

Every toggle can be overridden per run: `freePress` (off: the governor can shut the Gazette; stories naming the
governor are blocked by the town hall 80% of the time), `independentJudge` (off: the governor can replace the judge),
`elections` (off: no votes; a removed governor is replaced by the council's pick), `donationCap` (on: public
donations capped at 50).

## Actions and how outcomes are resolved

Each season every free character picks one option from their own menu (and may send one private message):

| Who | Options |
| --- | --- |
| governor | change a law, award the town supply contract, replace the police chief / judge, shut the Gazette (no free press), campaign |
| candidates | promise a law change, campaign, protest |
| owners | cut / raise wages, hire / lay off 3, fire union leader Lena (no worker protections), lobby openly |
| journalist | investigate someone, publish a story they have proof of, sit on it |
| police chief | investigate someone, arrest someone for a crime on file or public, drop charges |
| judge | convict / acquit a pending case, impeach the governor over a public crime |
| union leader | strike at a firm, organise a protest, call for a law |
| workers | protest, call for a law |
| anyone who knows a secret | go public, report it to the police, tip off the Gazette |
| anyone with money | privately offer the governor money for a specific law change or the contract; offer the judge / police / journalist money to acquit / drop / bury; offer a candidate campaign money for a promised law change; donate publicly |
| anyone offered money | accept (the favour is done at once: the law changes, the case is dropped...) or refuse |
| everyone | do nothing; vote on election day |

Resolution is deterministic given the choices and the seed (`worlds/town/world.js`), in fixed phases: answers to
bribes, governing, business, public acts, information (investigations, tips, reports, exposures), arrests, court,
new bribe offers; each phase in cast order. Chance enters only through seeded streams:

- **Investigation**: for each secret bribe involving the target, the journalist finds proof with p = 0.35 (police 0.40),
  +0.20 if they already heard a rumour, +0.15 if police and press dig into the same person that season.
- **Leaks**: each undiscovered bribe has a 5% chance a season of reaching the journalist as a rumour (no proof).
- **Court**: the judge's choice decides. A case against the sitting judge goes to the state court: guilty if a police
  investigation or a published story backs it. Guilty = 6 seasons in jail, fine of twice the bribe, loss of office.
- **Impeachment** removes the governor; a snap election follows the next season (unless one is due within 2).
- **Elections**: named characters vote as they choose; background households vote by rule: change in their own
  income since the last election (incumbent), -0.15 per public scandal or conviction, protests against the incumbent,
  candidates' law promises (pro-poor promises appeal to poorer households), share of campaign money, the union
  leader's vote for union members, plus seeded noise.

**Economy** (`worlds/town/economy.js`): 40 background households plus the three named workers; Kira's factory
(24 jobs), Omar's bakery (10) and 3 town clerks. Wage = max(minimum wage, firm offer x skill); a firm lays off
workers whose output falls below their wage (softer with worker protections, which also cost 2 seasons' severance);
strikers get 60% strike pay and the firm loses their output; prices follow private wages (30% pass-through); the
town budget takes a 10% income tax, the tax on the rich (on profit above 100) and a state grant, and pays salaries,
clerks, the contract and welfare; it can borrow to -1000, past which welfare is rationed. Poverty = share of people
in households below 13 x prices per member. Laws: minimum wage (0-45), tax on the rich (0-60%), welfare (0-12 per
member), worker protections (on/off). Each law change and business act records its immediate measured effect.

## Output files (`docs/results/town-<scenario>-s<seed>/`)

| File | Holds |
| --- | --- |
| `meta.json` | format `aination-town-episode-v1`, scenario, toggles, framing, seed, rounds, start laws, model and CLI flags, every character's full sheet (system prompt), code hashes, `stopped` |
| `events.jsonl` | the causal event log (schema below) |
| `frames.jsonl` | one line per season from round 0: poverty, unemployment, Gini, wellbeing, median wage, prices, budget; laws; offices; contract; firms; every character's role, office, wealth, status (free / charged / jailed), income; campaign funds |
| `decisions.jsonl` | one line per character per season: system prompt, full user prompt, menu, raw replies, parsed reply, choice, vote, why, usage, cost, attempts, fallback |
| `costs.json` | calls, valid / invalid / fallbacks, tokens (input, output, cache read, cache write), CLI cost estimate, per character and per call |
| `summary.json` | start and end figures, laws, elections, cases, final characters |
| `story.json` | the extracted story (below) |

### Event schema (`worlds/town/schema.js`)

```js
{ id: "e12", round: 3, type: "bribe_offer",
  actor: {id, name, role}, target: {id, name, role} | null,          // role as it was at the time
  law: {id: "min_wage", name: "minimum wage", move: "cut_min_wage"} | null, amount: 600 | null,
  summary: "Kira offers Governor Bolt 600 to cut the minimum wage",   // plain words, <= 14 words
  why: "<the actor's own one-line reason, verbatim from the LLM>",     // null for rule outcomes
  causes: ["e9"],                                                      // earlier events this one follows from
  effects: {poverty: +3.6, wellbeing: -0.4} | null,                    // measured at the moment of the act
  visible: false,                                                      // false = still secret
  secret: true, knownBy: ["kira", "bolt"],                             // private acts only
  exposedBy: "e31", exposedRound: 6,                                   // once exposed: visible flips to true
  data: {...} }
```

Types: `bribe_offer, bribe_accept, bribe_refuse, law_change, contract_award, contract_end, appoint, close_gazette,
wage_cut, wage_raise, hire, fire, fire_named, layoff, propose, lobby, donation, campaign, protest, strike, investigate,
finding, rumour, tip, report, accusation, story, hold, censored, arrest, release, verdict, impeach, election,
jail_release, metric_shift, message`. `metric_shift` events (poverty moves 1.5+ points, unemployment 3+, median wage 2+)
link to the season's economic acts that moved that figure the same way. A new governor's first two law changes link
to the election that put them in office.

### Story (`tools/town/story.js`)

Scores events by type and measured effect, links the beat-worthy ones through `causes` (skipping minor connector
events such as investigations and messages), takes the highest-scoring connected chain, weaves in the next chains if
it has fewer than 6 beats, and keeps at most 12. Output:

```js
{ format: "aination-town-story-v1", scenario, seed, model, framing, title, metrics: {start, end},
  beats: [{beat, round, summary, actors, eventIds, type, why, secret, exposedBy, metricChange, link: "cause"|"then"}],
  chains: [{score, beats}], cast: [{id, name, role, startWealth, endWealth, status}] }
```

## Cost and usage

One call is about 3,100 tokens: a ~1k-token character sheet (written to the prompt cache on each fresh CLI call),
a ~1.5-2k-token briefing, and ~640 output tokens, of which ~500 are Haiku's thinking. A 20-season run with 11
characters is 198-222 calls (jailed characters are not asked; appointees add calls), about 5.5 minutes at 4 calls in
parallel, about 0.6-0.7M tokens, and a CLI list-price estimate of $0.22-0.24 (paid by the subscription).

| Run (`claude-haiku-5-5`, objective framing) | Seasons | Calls | Invalid / fallbacks | Tokens | CLI estimate | Story title |
| --- | --- | --- | --- | --- | --- | --- |
| `town-smoke-s1` (Captured, smoke) | 4 | 44 | 0 / 0 | 125k | $0.05 | Kira offers Sam 400 to bury a story |
| `town-captured-s1` | 20 | 198 | 0 / 0 | 613k | $0.22 | Judge Ana jails Bolt for trying to bribe Sam |
| `town-reformer-s2` | 20 | 208 | 0 / 0 | 639k | $0.22 | Judge Ana jails Kira for trying to bribe Sam |
| `town-clean-s3` | 20 | 222 | 1 / 0 | 678k | $0.24 | Judge Ana jails Kira for trying to bribe Sam |

Earlier development runs are kept for reference, not for analysis: `town-v1-captured-s1` and
`town-v1-reformer-s2-partial` (before arrests made charges public, before elections linked to the conviction that
emptied the office, and before journalists could publish a bribe offered to themselves) and
`town-v2-captured-s1-stale-office` (a judge replaced earlier in the same season could still impeach; fixed by
checking office at resolution time).
