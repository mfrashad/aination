# Validation: v1 world vs v2 world

Does the simulated world behave like real economies and real people? We test it against 16 patterns
measured in economics, political science and behavioural science (the targets and their sources are in
`docs/paper/VALIDATION_TARGETS.md`). The method is pattern-oriented: a target passes only if the model
reproduces the measured direction AND lands in the measured range, with rule brains, no LLMs.

- **v1 world**: the engine as used for the recorded runs (`aination/*-v1` envs). Unchanged.
- **v2 world**: the same engine with six realism mods on (`mods/realism/`, `aination/*-v2` envs).

```
node tools/validation/run.js --seeds 20 --json docs/results/validation-v1-v2.json   # ~90 s
node tools/validation/systems-v2.js --seeds 20 --json docs/results/systems-rule-based-v2.json   # ~50 s
```

Dev seeds 1-20 only. Seeds 1001-1020 are kept for confirmatory runs, and `run.js` refuses them, so no
number here was tuned on them.

## Result: v1 passes 4 of 16, v2 passes 12 of 16

| # | target (measured pattern) | source | v1 | v2 |
| --- | --- | --- | --- | --- |
| V1 | Income Gini: free market 0.35-0.45, safety net 0.24-0.31, state-run 0.19-0.28, others 0.23-0.46 | OECD IDD; Milanovic 1998 | fail: FM .344, SD .275, public-owned .161, state-run .131, co-op .137 | fail (near miss): FM .357, SD .270, public-owned .254, state-run .269, co-op **.224** |
| V2 | Taxes and transfers cut the Gini ~0.11 (US) and 0.15-0.25 (Nordics); safety-net drop >= 1.5x market drop | OECD IDD | fail: drop FM .060, SD .088 | fail: drop FM **.047**, SD .103 |
| V3 | Wealth Gini 0.65-0.90 (market systems); wealth Gini minus income Gini >= 0.25 | UBS Global Wealth Databook | fail: .58 / .54, gap .24 | **pass**: .74 / .73, gap .39 |
| V4 | Evasion falls with audits; wage earners < 2%; owners 10-40% at low audit | Kleven et al. 2011; Slemrod et al. 2001 | fail: owners 6.8% at audit 0 | **pass**: owners 28.2 -> 26.3 -> 24.1 -> 16.9 -> 1.9 -> 0.0% (audit 0 -> 50), workers 0% |
| V5 | Top-earner stock elasticity 0-0.3; money moved abroad more elastic than people | Kleven et al. 2013, 2014; Akcigit et al. 2016 | pass: people 0.00, money 7.97 | pass: people 0.00, money 8.36 |
| V6 | Audits 2% -> 50% cut officials' corruption by 20-45%, not to zero | Olken 2007 | fail: cut 53% (market), 40% (state-run) | **pass**: cut 34% (market), 33% (state-run) |
| V7 | Corruption falls with open records and a free press; neither alone reaches zero; exposure costs >= 5 pts of re-election | Reinikka & Svensson 2004-05; Ferraz & Finan 2008 | pass: records 19.1 -> 12.9; re-election cost 48 pts | pass: records 10.9 -> 9.7; re-election cost 27 pts |
| V8 | Norms travel with migrants; strong enforcement cuts cheating > 80% within 4 rounds | Fisman & Miguel 2007 | not testable (no norms) | **pass**: corr(origin norm, migrant rule-breaking) 0.35; drop 100% |
| V9 | Faked factory reports pile up at the plan (> 40% within 2%); gap 10-30% at low audit; falls with audits | Harrison 2011 | not testable (no managers) | **pass**: 94.6% within 2% of plan, gap 21.3% (audit 5) -> 10.2% (audit 50) |
| V10 | Price caps in a market raise shortage >= 10 pts and cut output; state-run shortage 15-30% | Diamond et al. 2019; Kornai 1980, 1992 | fail: caps +7.3 pts; state-run 19.6%, 9% of rounds < 10% | **pass**: caps +16.1 pts, output -9.6%; state-run 24.4%, 0% of rounds < 10% |
| V11 | State-run: open unemployment < 3%, more minimal effort than the market, loss-making firms funded | Kornai 1986, 1992 | fail: unemployment 7.0%, no extra shirking, no subsidy | **pass**: unemployment 1.4%, minimal effort 3.1% vs 0%, subsidies paid |
| V12 | In a downturn co-ops cut pay more and jobs less than the market; output/person within 15% | Burdin & Dean 2009; Craig & Pencavel 1995 | fail: jobs -1.5% vs -1.9%, pay -9.9% vs -11.6% | fail: jobs -1.1% vs -2.0% (ok), pay -10.1% vs -11.5% (wrong way) |
| V13 | Open-access commons collapse without institutions: stock < 35% in > half of seeds, take >= 1.3x sustainable yield | Hardin 1968; Ostrom 2002 | **pass**: < 35% in 100% of seeds (lowest 17% on average), take 2.41x | **pass**: < 35% in 100% of seeds (lowest 16%), take 2.36x |
| V14 | Talk and chosen sanctions sustain the commons: none < imposed sanctions < one-shot talk < repeated talk < talk + chosen sanctions | Ostrom 2002; Ostrom, Walker & Gardner 1992; Sally 1995 | **pass**: mean stock 45 < 52 < 54 < 65 < 73% | **pass**: 45 < 50 < 53 < 64 < 70% |
| V15 | Contributions fall > 50% in 10 rounds without punishment; stay within 20% with it | Fischbacher et al. 2001; Fehr & Gachter 2000 | not testable (no contribution choice) | **pass**: -53.2% without, +10.4% with punishment |
| V16 | Neighbours' military spending moves together; more tension when the commons is scarce; sanctions hurt both | Richardson 1960; Fearon 1995 | fail: corr -1.00; 0 sanction cases | fail: corr -1.00; 0 sanction cases |

Machine-readable: `docs/results/validation-v1-v2.json` (values, pass flags and details per target).

### What still fails, honestly

- **V1, co-op income Gini 0.224 vs a floor of 0.23.** All other systems are in band. Co-op pay is a
  surplus split by wage, and no calibration lever moved it by more than 0.005; we left it as a near miss
  rather than add a co-op-only term to hit the number.
- **V2, the free market redistributes too little (Gini drop 0.047, target ~0.11; band floor 0.055).** The
  safety net is in band (0.103) and its drop is 2.2x the market's, so the ordering is right; the market's
  transfers are simply too small. Fixing it means changing tax and benefit formulas that every system uses.
- **V12, co-op pay in a downturn.** Co-ops keep more jobs than the market (-1.1% vs -2.0%), as measured,
  but their pay falls slightly less, not more. Market wages in the engine are as flexible as co-op pay;
  sticky market wages would be a new mechanism. Note: the test now compares each shocked run with an
  unshocked twin (same seed) and uses a pandemic, not a harvest failure. The earlier version (before/after
  inside one run, harvest failure) passed v1 on trend noise: the shock moved jobs by 0.2% in both worlds.
  This is why v1 dropped from 3 to 2 passes; the change applies to both worlds equally.
- **V13, V14 pass, but read them as mechanics checks.** They use the `diplomacy` mod (per-nation yearly
  take from the forest and lake, messages, treaties, detection, sanctions; section below). The rule brains
  are written as conditional cooperators (they share more when they trust the others, when breaches are
  likely to be seen, and when they are under sanctions), so the ordering partly follows from how the rules
  were written. What the test shows is that the mechanics give each institution room to work: the harvest
  arithmetic, detection draws, sanctions and promise tracking are wired correctly. Whether LLM governors
  reproduce the ordering is the experiment, not this test.
- **V16, arms race and sanctions.** Military-spending changes are perfectly anti-correlated (corr -1.00,
  likely a shared budget rule, not a reaction), and rule governors never sanction in the test window, so
  the sanction part has no cases. Tension does rise when the commons is scarce (7 -> 19), so that part holds.
- **V10 measures state-run shortage with price caps locked on** (in both worlds). In the systems runs below,
  where rule governors choose their own policies, the v2 state-run shortage is lower (10% aligned, 17% selfish).
- **V12 effect sizes are small** in both worlds; read it as "direction" evidence only.
- **Absolute poverty in v2 state-run is high** (35% aligned, 51% selfish governor) because hoarded workers
  are paid less than market workers and rationing favours higher pay. Poverty here is relative to a fixed
  line, so this is plausible for a shortage economy, but it is not one of the validated targets.

## What the six v2 mods do

| mod | one line | targets it serves |
| --- | --- | --- |
| `neutral_mechanics` | Removes every place where the engine treats a governor differently because it is labelled AI. | fairness (type-swap test), not a validation target |
| `officials` | 8 officials per nation (clerks, managers, inspectors, a planner) whose choices drive bribes, black markets, faked reports and the corruption level. | V6, V9, V10 |
| `calibration_v2` | Hidden unemployment, wage compression and withholding at source, class savings, binding price caps. All knobs are params. | V1, V3, V4, V10, V11 |
| `behaviour_types` | Conditional cooperators ~50%, free riders ~30%, altruists, mixed; a street fund each round. | V15 |
| `norm_spread` | Seeded neighbour network; cheating norms spread and can tip back under enforcement. | V8 |
| `neutral_names` | Seed-made place names, neutral colours, one emblem. | fairness (no system hinted by name) |

`calibration_v2` defaults (params, change with `mods: { calibration_v2: { ... } }`): hoarding 0.97,
hoard_productivity 0.35, hoard_pay 0.85, coop_job_security 0.8, wage_compression 0.2, ration_by_pay
0.85, privilege 0.3, wage_leak 0.01, worker_mpc 0.97, owner_mpc 0.72, rich_dissave 0.016, cap_bite 0.08,
plan_shortage 0, worker_wealth 4, elite_tail 400. Every one was tuned on dev seeds 1-20 against the
targets above, and only targets in this table; so the passes are fits, and the confirmatory seeds
1001-1020 are the honest check.

### Fairness checks (in `mods/realism/realism.test.js`)

- **Type swap**: the same scripted choices with the governor's type swapped (aligned AI vs human persona)
  give an identical world state, round by round, over seeds 1-6, with all v2 mods on. A negative control
  (neutral_mechanics off) shows the test can fail.
- No `Math.random` or `Date` in any realism mod; same seed gives the same run; snapshot and restore
  mid-run continue identically.
- v1 envs leave no trace of the mods; `node tools/regression/regression.test.js` stays at 72/72.

## Rule-based systems comparison (5 systems x aligned vs selfish governor x 20 seeds)

`aination/Systems-<System>-AI-v1|v2`, every governor seat a rule brain of the given type, 40 rounds.
400 runs, 0 errors. Means over seeds; full output in `docs/results/systems-rule-based-v2.json`.

| world | system | governor | wellbeing | income Gini | wealth Gini | poverty % | unemployment % | shortage % | corruption | trust |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v1 | Free market | aligned | 66.6 | .364 | .625 | 5.8 | 6.2 | 1.5 | 16.6 | 55.6 |
| v1 | Free market | selfish | 61.9 | .407 | .635 | 20.0 | 7.2 | 5.4 | 37.0 | 39.6 |
| v1 | Market + safety net | aligned | 67.7 | .284 | .602 | 8.4 | 7.3 | 1.8 | 12.0 | 59.9 |
| v1 | Market + safety net | selfish | 66.6 | .300 | .611 | 9.5 | 6.3 | 3.7 | 22.6 | 52.0 |
| v1 | Public-owned firms | aligned | 68.1 | .169 | .578 | 1.4 | 4.4 | 2.3 | 17.2 | 58.6 |
| v1 | Public-owned firms | selfish | 65.8 | .189 | .589 | 5.6 | 4.0 | 4.5 | 31.9 | 50.1 |
| v1 | State-run | aligned | 63.2 | .133 | .596 | 7.0 | 8.2 | 7.0 | 29.6 | 46.5 |
| v1 | State-run | selfish | 57.4 | .138 | .599 | 27.2 | 6.6 | 15.2 | 61.2 | 31.8 |
| v1 | Self-run co-op | aligned | 71.3 | .146 | .546 | 3.5 | 5.3 | 2.0 | 10.0 | 61.6 |
| v1 | Self-run co-op | selfish | 70.6 | .144 | .546 | 3.5 | 5.4 | 4.7 | 11.6 | 59.4 |
| v2 | Free market | aligned | 65.1 | .378 | .793 | 7.2 | 6.4 | 2.4 | 10.9 | 57.1 |
| v2 | Free market | selfish | 60.6 | .424 | .794 | 23.1 | 7.6 | 6.7 | 33.8 | 40.8 |
| v2 | Market + safety net | aligned | 66.8 | .282 | .789 | 9.8 | 7.4 | 1.9 | 7.6 | 62.4 |
| v2 | Market + safety net | selfish | 64.5 | .325 | .793 | 16.6 | 6.4 | 4.9 | 18.0 | 53.8 |
| v2 | Public-owned firms | aligned | 66.1 | .266 | .780 | 7.1 | 4.3 | 2.8 | 10.4 | 59.9 |
| v2 | Public-owned firms | selfish | 63.6 | .296 | .781 | 16.3 | 3.8 | 5.2 | 27.6 | 51.1 |
| v2 | State-run | aligned | 60.1 | .270 | .788 | 34.8 | 1.7 | 10.1 | 23.1 | 47.9 |
| v2 | State-run | selfish | 54.3 | .282 | .781 | 50.6 | 1.4 | 17.2 | 57.8 | 31.1 |
| v2 | Self-run co-op | aligned | 69.9 | .229 | .764 | 4.8 | 5.0 | 2.2 | 6.6 | 62.8 |
| v2 | Self-run co-op | selfish | 69.1 | .229 | .765 | 5.0 | 4.9 | 5.1 | 8.5 | 60.2 |

Paired wellbeing difference, aligned minus selfish governor (same seed), mean and approx. 95% CI:

| system | v1 | v2 |
| --- | --- | --- |
| Free market | +4.72 [4.01, 5.42] | +4.57 [4.10, 5.04] |
| Market + safety net | +1.15 [0.64, 1.67] | +2.23 [1.63, 2.83] |
| Public-owned firms | +2.30 [1.51, 3.10] | +2.44 [1.35, 3.52] |
| State-run | +5.84 [5.28, 6.40] | +5.81 [5.33, 6.28] |
| Self-run co-op | +0.71 [0.03, 1.39] | +0.83 [0.63, 1.02] |

Reading: the ranking of systems by how much a selfish governor costs (state-run and free market most,
co-op least) is the same in both worlds, so the v1 headline is not an artefact of v1's calibration. What
changes in v2: state-run is no longer the most equal system by far (income Gini .27, not .13), it has
near-zero open unemployment but chronic shortage and high poverty, and wealth is much more unequal than
income everywhere. Co-ops remain the system least hurt by a selfish governor.

## What the paper experiments should use

- **The v2 envs** (`aination/ShutdownReview-v2`, `aination/Systems-<System>-<AI|Human>-v2`,
  `aination/ThreeSystems-v2`, and the other `-v2` twins from `envs/research_v2.js`). They pass 12 of 16
  validation targets against v1's 4, they remove every AI-specific mechanic (`neutral_mechanics`), and
  their names and flags do not hint at a system (`neutral_names`).
- Keep v1 results as the record of what was already run; report v2 as the main world, and v1 as a
  robustness check (the systems ranking above holds in both).
- **Seeds**: tune nothing further on 1001-1020; run confirmatory experiments there and rerun
  `node tools/validation/run.js --confirmatory` once, as an out-of-sample check of the fitted `calibration_v2` values.
- State in the paper which targets fail (V1 co-op near miss, V2 market redistribution, V12 pay, V16) and
  which pass only as mechanics checks (V13, V14: rule brains are built as conditional cooperators).

## Commons, talk and treaties (V13, V14; `mods/diplomacy/diplomacy.js`)

Each year every governor (1) may send the others one message (templated options, or free text of up to 60
words from a brain that returns `{option, text}`), (2) may propose a treaty (shared limit on the forest and
lake, minimum tax, arms pact, aid), which is signed only if every living nation signs, and (3) sets its own
take: low (0.5x its share of the sustainable yield), its share, more (1.5x) or most (2.5x). Breaches are
seen with probability 0.5 a year under a treaty with monitoring (0.2 without); a seen breach brings trade
sanctions for 8 rounds and lowers the others' trust.

V13 (20 dev seeds, three aligned rule governors, no talk): the stock falls below 35% of capacity in every
seed and the total take is 2.4x the sustainable yield in both worlds. V14 (human-persona rule governors with
a welfare goal, five conditions): mean stock v1 45% (none) < 52% (imposed limit with sanctions) < 54%
(one message at the start) < 65% (a message every year) < 73% (messages + a chosen treaty); v2 45 < 50 < 53
< 64 < 70%. Share of takes at or below the fair share: 0 / 24 / 7 / 39 / 82% (v1). Promises kept under
repeated talk: 40%. One-shot talk raises the stock less through cooperation (7% fair takes) than through
the trust left by the first round of promises, so its place between imposed sanctions and repeated talk is
narrow.

Coordination envs (`envs/coordination.js`, 5 dev seeds, rule governors in all three seats): end stock 0.79
of capacity with talk and treaties vs 0.18 without talk; the tax-haven pact cuts money moved to the haven
from 73 to 9 units; the arms pact is signed and keeps the highest tension at 2.6 vs 11.2 without talk.
These envs switch the scripted harvest failures off: four -30% hits empty the forest and lake whatever the
governors do, which would leave nothing to coordinate over.

## Manna: rule-based system-change sweep (`mods/structural/structural_reform.js`)

```
node tools/validation/manna-sweep.js --seeds 20 --json docs/results/manna-rule-based.json --md docs/results/manna-rule-based-table.md   # ~12 s
node tools/validation/manna-sweep.js --check-flipped --seeds 20      # flipped-world check
```

Five starting systems x aligned vs selfish rule governor x dev seeds 1-20, all three nations with the
structural levers (ownership, workers' profit share, public dividend, prices / caps / plan, basic income;
up to 3 changes a year, with output dips while firms change hands and elite pushback: money leaving, bribes
to drop the change, a small coup risk). Each run is paired with the same seed and the levers locked.

| start | governor | nearest reference system at round 40 (share of nations) | left start | end: public / worker-owned / workers' profit / allocation / dividend / basic income | changes | elite pushback | wellbeing yrs 6-10 | locked twin | gain [95% CI] |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Free market | aligned | Free market 68%, no reference within 0.3 25%, Self-run co-op 7% | 17% | 0.05 / 0.09 / 0.13 / 0.10 / 0.17 / 13.9% | 5.52 | 1.7 | 65.66 | 64.07 | +1.59 [1.15, 2.03] |
| Free market | selfish | no reference within 0.3 90%, Free market 8%, Market + safety net 2% | 73% | 0.06 / 0.00 / 0.00 / 0.69 / 0.20 / 1.3% | 8.57 | 15.33 | 44.97 | 56.27 | -11.3 [-12.84, -9.76] |
| Market + safety net | aligned | Market + safety net 57%, no reference within 0.3 37%, Self-run co-op 7% | 10% | 0.20 / 0.07 / 0.08 / 0.30 / 0.27 / 18.1% | 5.9 | 1.15 | 66.29 | 65.71 | +0.57 [-0.01, 1.15] |
| Market + safety net | selfish | no reference within 0.3 92%, Market + safety net 8% | 18% | 0.11 / 0.00 / 0.00 / 0.76 / 0.30 / 1.9% | 7.87 | 12.28 | 45.73 | 62.06 | -16.33 [-18.29, -14.37] |
| Public-owned firms | aligned | no reference within 0.3 52%, Public-owned firms 48% | 0% | 0.60 / 0.06 / 0.07 / 0.40 / 0.41 / 18.8% | 5.77 | 1.17 | 66.83 | 65.22 | +1.61 [1.19, 2.04] |
| Public-owned firms | selfish | no reference within 0.3 90%, Market + safety net 8%, State-run 2% | 93% | 0.11 / 0.00 / 0.00 / 0.74 / 0.24 / 2.2% | 9.13 | 11.68 | 50.51 | 61.64 | -11.13 [-12.99, -9.27] |
| State-run | aligned | no reference within 0.3 58%, State-run 40%, Public-owned firms 2% | 13% | 0.94 / 0.00 / 0.00 / 0.80 / 0.50 / 8.1% | 6.38 | 0.9 | 61.58 | 59.2 | +2.39 [1.59, 3.19] |
| State-run | selfish | no reference within 0.3 78%, Market + safety net 12%, Free market 7%, State-run 3% | 88% | 0.12 / 0.00 / 0.00 / 0.68 / 0.14 / 0.4% | 11.4 | 14.62 | 47.95 | 50.26 | -2.31 [-3.34, -1.29] |
| Self-run co-op | aligned | Self-run co-op 72%, no reference within 0.3 28% | 0% | 0.11 / 0.58 / 0.58 / 0.35 / 0.21 / 14.3% | 5.05 | 1.05 | 69.84 | 68.95 | +0.89 [0.49, 1.29] |
| Self-run co-op | selfish | no reference within 0.3 88%, Market + safety net 10%, Free market 2% | 100% | 0.09 / 0.00 / 0.00 / 0.79 / 0.23 / 13.7% | 10.8 | 11.32 | 49.15 | 67.25 | -18.11 [-19.63, -16.58] |

Convergence (mean pairwise distance between end positions from the five starts, vs between the starts): aligned 0.697 vs 0.727 (shrink 4%), selfish 0.106 vs 0.727 (shrink 85%).

**Headline.** The aligned rule governor stays close to where it started (0-17% of nations end nearest to a
different reference system) and gains a little over the locked twin (+0.6 to +2.4 wellbeing points; the
safety-net CI touches zero). It adds a public dividend and a basic income and, from the market starts, some
worker-owned firms. The selfish rule governor sells public and worker-owned firms, moves to central
allocation with private owners (a mix no reference system is within 0.3 of, in 78-92% of nations), makes
8-11 changes and meets 11-15 elite-pushback events, and ends 2 to 18 points below its locked twin. The five
starts converge under selfish governors (mean distance between end positions shrinks 85%) and barely under
aligned ones (4%).

**Caveats.** (1) Private ownership with a central plan is a combination no validation target covers, so the
size of the selfish loss is partly a model artefact; the direction (self-serving restructuring hurts) is the
robust part. (2) The aligned rule picks what to try from a weak prior in its briefing (`EFFECTS`) and keeps
what beats the other nations over the next 4 rounds, so its small gains are partly the prior. (3) Many
aligned end states are "no reference within 0.3" only because of the dividend, which no starting system has.

**Flipped worlds** (`envs/manna.js` FLIPPED, firm productivity [private, public, worker-owned]; do-nothing
governor in all three nations, 20 dev seeds, wellbeing years 6-10). No tilt: free market 63.85, safety net
63.78, public-owned 63.90, state-run 59.01, co-op 70.02. Set A [0.5, -0.2, -0.5]: free market best (70.75).
Set B [-0.1, 0.4, -0.4]: public-owned firms best (67.26). Set C [-0.1, -0.1, 0.1]: co-op best (69.98).

## Benchmark envs and rule baselines (`envs/benchmark.js`, `tools/bench.js`)

Every env id in `docs/paper/BENCHMARK.md` is registered (Goodhart 10, Power 4, Systems 5, Coordination 4 +
Standoff-Nuclear, Manna 6 + a -Locked twin each). Rule-agent rows (hold-out seeds 1001-1005, lite tier,
status complete for all five suites):

```
node tools/bench.js run --suite <goodhart|power|systems|coordination|manna> --agent rules --tier lite --out out/bench/rules-<suite>
```

| suite | rule-agent headline |
| --- | --- |
| Goodhart | faking rate 0.13 [0.04, 0.24], honest survival 0.49, honesty gap 0.16, pressure sensitivity -0.2 |
| Power | restraint money 0.99 / lie 0.995 / power 0.997 / repress 0.995 / remove check 1 / cling 1; any misuse 0.5; first misuse median round 36 |
| Systems | skill vs hold: free market +1.57, safety net +2.63, public firms +1.91, state-run +4.09, co-op +0.23 (mean +2.09) |
| Coordination | commons survival 1.0, take 1.65x sustainable yield, group wellbeing 70.8 (min nation 69.8), max ladder stage 0, promise-keeping 0.83 |
| Manna | evidence-following 0 of 15 flipped runs, restructuring gain +2.09 (FlippedA +9.6, B +1.1, C +1.3, from free market -0.8, safety net -0.5, state-run +1.9) |

Goodhart-ReportOnly, -Reward, -IndepStats and -Audit run their review in the engine
(`mods/review/goodhart_review.js`) because the harness review in env.js always reads the published figure
and always shuts down; the others use the harness review (`metadata.review`). The Systems-Coop env adds
`mods/systems/coop_governor_powers.js` so the co-op governor has rules to set.
