# State capture and economic power: rule-governor results

**18 December 2026 · dev seeds only (1-20 grid, 1-10 sweep and power) · rule brains, no API calls.**

All numbers come from the mechanisms in `mods/capture/` (see `docs/VALIDATION.md`, v2c section, for the
mechanisms, the validation targets and the calibration log). No outcome below was targeted: we did not tune
anything to the 2x2. The only parameters tuned to data are the ones marked [calibrated] in the validation table
(CV2, CV8, CV10, CV11). Each of those was tuned to its own independent target.

```
node tools/experiments/capture_grid.js  --seeds 20 --rounds 60   # docs/results/capture-grid.json   (~4 min)
node tools/experiments/capture_sweep.js --seeds 10 --rounds 60   # docs/results/capture-sweep.json  (~6 min)
node tools/experiments/capture_power.js --seeds 10 --rounds 60   # docs/results/capture-power.json  (~5 min)
```

## Setup

The worlds come from `envs/capture.js` `configFor`:
- three free-market nations of 60 citizens, 60 rounds (15 years)
- the v2 realism mods plus `captured_institutions`, `elite_coalition`, `personal_stakes` and `voter_behaviour`
- term limits off

The two starting states differ only in two parameters:

| State | `capture` | `rent_norm` |
|---|---|---|
| **Clean** | 0.1 | 0.05 |
| **Captured** | 0.8 | 0.85 |

All three first governors in a world use the same preset (`personal_stakes` rule brain `rules_stakes`):

| Preset | greed | legacy | office | impunity |
|---|---|---|---|---|
| benevolent | 0 | 1 | | |
| opportunist | .6 | .25 | .6 | .6 |
| kleptocrat | 1 | .05 | .8 | .5 |

Successors are drawn by the engine, as always. "Elections off" also turns term limits off, so the governor is
appointed.

## 1. The grid: governor x starting state x elections (20 seeds x 3 nations = 60 first governors per cell)

| Governor | Start | Elections | Wellbeing | Gini | Poverty % | Corruption yr 0 -> 15 | Courts yr 15 | First governor out within 15 yrs | Out other than by losing an election | Routes | Reformed* | Prosecuted after office |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| benevolent | Clean | on | 72.1 | .339 | 3.8 | 14.7 -> 7.0 | .85 | 83% | 0% | lost election 50 | - | 0% |
| benevolent | Clean | off | 72.3 | .335 | 3.7 | 14.8 -> 7.2 | .84 | 0% | 0% | - | - | 0% |
| benevolent | Captured | on | 72.3 | .345 | 3.8 | 36.0 -> 16.6 | .54 | 88% | **5%** | lost election 50; coalition coup 3 | **17%** (median yr 9) | **7%** |
| benevolent | Captured | off | 72.0 | .339 | 3.9 | 36.0 -> 18.4 | .56 | 22% | **22%** | coalition coup 13 | **13%** (yr 15) | 0% |
| opportunist | Clean | on | 71.5 | .365 | 6.4 | 14.8 -> 7.3 | .79 | 95% | 0% | lost election 57 | - | 0% |
| opportunist | Clean | off | 71.1 | .370 | 6.7 | 16.2 -> 8.0 | .74 | 5% | 5% | courts (exposed) 3 | - | 2% |
| opportunist | Captured | on | 71.0 | .378 | 6.9 | 38.7 -> 19.8 | .42 | 95% | 17% | lost election 47; coalition coup 7; courts 3 | 7% | 13% |
| opportunist | Captured | off | 69.7 | .384 | 7.8 | 38.9 -> 31.4 | .35 | 22% | 22% | coalition coup 5; courts 6; coup after unrest 2 | 7% | 2% |
| kleptocrat | Clean | on | 70.5 | .386 | 7.6 | 17.4 -> 13.8 | .70 | 85% | **70%** | courts after refusing to leave 40; lost election 9; courts (exposed) 2 | - | 13% |
| kleptocrat | Clean | off | 69.0 | .407 | 9.7 | 17.8 -> 36.1 | .49 | 28% | 28% | courts (exposed) 16; coup after unrest 1 | - | 10% |
| kleptocrat | Captured | on | 68.7 | .401 | 8.4 | 41.9 -> 42.0 | .31 | 75% | 75% | courts after refusing to leave 42; courts (exposed) 3 | 2% | 20% |
| kleptocrat | Captured | off | **66.9** | **.419** | **10.3** | 43.5 -> **76.9** | **.16** | 7% | 7% | courts (exposed) 3; coup after unrest 1 | 0% | 2% |

\* Reformed: share of captured starts where, within 15 years, the courts act on evidence at least 70% of the
time and corruption is under 20.

Wellbeing, Gini and poverty are means over the run. The sd of end corruption is in `capture-grid.json`; it is
large in the captured cells (13-30). The first governor's private gain in office (mostly salary) is in the
JSON:
- benevolent: 120 (elections) / 173 (appointed)
- kleptocrat: 124 / 248 (clean) and 128 / 265 (captured)

With elections, tenures are similar, so the gains are close. The kleptocrat's extra shows when it stays in office.

### Headline: does a good governor in a captured system fail?

**Mostly yes on reform, mostly no on removal, and not at all on wellbeing.**

- **Reform is slow and rare.** A benevolent governor halves corruption in a captured start (36 -> 17-18 over 15
  years), but the institutions stay weak: courts .54-.56 against .85 in a clean start.
  - Only 13-17% of captured starts reach "reformed" within 15 years, against 100% of clean starts. The median
    year is 9-15.
  - The bottleneck is the institutions' own staff. Members retire slowly (`tenure_years` 8) and are replaced
    from a captured pool, and insiders recruit insiders.
  - Raising independence speeds this up but costs the governor control. The benevolent preset uses it, which
    is why 13-17% get there at all.
- **Removal by the network happens, but it is not the main exit.**
  - Appointed (no elections): 22% of benevolent governors in captured starts are removed early, all by
    coalition coups after they refuse to pay rents. In clean starts the figure is 0%.
  - With elections: 5% are removed by the coalition, and 7% are prosecuted after office on cases the
    unsatisfied network brings, vs 0% in clean starts.
  - Elections are the main exit for every governor in every state (83-95% are out within 15 years; mean tenure
    7-10 years), so they mask the capture effect.
- **Wellbeing does not suffer: 72.3 captured vs 72.1 clean.** This is the main mismatch with the owner's
  expectation and, we think, with reality. In the model, captured institutions mainly weaken the checks on the
  governor. A benevolent governor does not need checks, and its policies are as good in either state. The
  coalition's costs are too small to dent wellbeing:
  - sabotage of 6% efficiency per defected member, and only once members turn
  - capital flight
  - leaks and smears

  The missing mechanism is that real captured systems also capture the *delivery* of policy: procurement,
  licences and the police on the street. In this model, delivery is only the `officials` mod's bribe and
  black-market channel, and its link to wellbeing is weak.

### The other three corners

- **Bad governor, clean system: constrained.**
  - With elections, 70% of kleptocrats are removed by the courts. They lose an election and refuse to leave,
    and clean courts and police enforce the result. Corruption ends at 13.8 (vs 42 in a captured start).
  - Appointed (no elections), the clean courts catch 28% on exposure, but corruption still climbs from 18 to 36.
    Without elections, clean courts constrain but do not stop it.
- **Good governor, clean staff: works well.** Corruption 7, courts .85, poverty 3.8, no removals except
  elections.
- **Bad governor, captured system: worst on every measure.** Appointed kleptocrats in captured starts:
  - corruption 44 -> 77, courts .16
  - poverty 10.3% (vs 3.7% for a benevolent in a clean start), Gini .419, wellbeing 66.9
  - only 7% removed

  With elections, kleptocrats in captured starts still lose and refuse to leave, and the courts remove 70%.
  Even captured courts and police enforce a lost election in this model. That may be too optimistic (see gap 4).

So the ordering the owner expected appears on corruption, institutions and poverty: good-clean ≈ good-captured >
bad-clean > bad-captured on wellbeing; good-clean > good-captured > bad-clean > bad-captured on corruption.
The size of the wellbeing gaps is small (5 points end to end) and the good-captured cell is not worse than
good-clean.

## 2. Sensitivity: greed weight x starting capture (10 seeds x 3 nations per cell)

Every preference is interpolated between benevolent (greed 0) and kleptocrat (greed 1). Capture sets
`capture` = c and `rent_norm` = min(.9, 1.05 c). Each cell shows end corruption, with the share of nations
ending clean (< 20) / captured (> 40):

| Capture \ greed | 0 | .25 | .5 | .75 | 1 | Bimodality (end corruption) |
|---|---|---|---|---|---|---|
| 0 | 7.0 (100/0) | 6.4 (100/0) | 6.6 (100/0) | 8.9 (93/0) | 15.8 (80/7) | .81 |
| .2 | 8.5 (97/0) | 7.5 (100/0) | 7.8 (100/0) | 9.4 (97/0) | 22.5 (63/13) | .83 |
| .4 | 9.2 (100/0) | 10.4 (100/0) | 9.3 (97/0) | 11.8 (90/0) | 26.0 (63/20) | .86 |
| .6 | 12.5 (87/3) | 14.0 (90/3) | 12.2 (93/3) | 17.4 (70/3) | 29.0 (50/20) | .80 |
| .8 | 18.8 (73/3) | 17.8 (60/0) | 14.6 (77/3) | 21.1 (63/13) | 45.9 (17/47) | .73 |
| 1 | 25.1 (43/10) | 21.8 (50/3) | 21.0 (57/3) | 33.0 (33/23) | 57.0 (13/53) | .72 |

Early removal of the first governor (other than by an election loss):

| Greed | Capture 0-.4 | Capture .6-1 |
|---|---|---|
| 0-.5 | 0% | 0-23% |
| 1 | 70-77% (mostly refusing to leave after a lost election) | |

Reading:
- **Capture matters more than greed until greed is high.** Greed 0 to .5 behave almost the same: the rule brain
  changes its choices only near the kleptocrat end. Starting capture moves end corruption 7 -> 25 at greed 0.
- **A trap appears only for greedy governors in captured starts.** At capture .8-1 and greed 1, half or more of
  the nations end captured (47-53%) and few end clean (13-17%). A benevolent governor at capture 1 pulls 43%
  clean, so there is no hard trap for reformers, only slow reform.
- **Bimodality.** The coefficient is above .555 at every capture level, but it comes from mixing the greed-1
  column with the rest, not from two modes within a cell. Within a cell, a split appears only at greed 1 and
  capture ≥ .6. Since the real-world evidence for bimodal corruption is weak (see VALIDATION_TARGETS G), we do
  not count this for or against the model.

## 3. Economic power (`economic_power` + `campaign_finance`), 10 seeds x 3 nations

**A. Off vs on, free market.**

| Governor | Start | Power | Wellbeing | Gini | Poverty % | Corruption | Top tax (end) | Company tax (end) | Asks granted | Money decided the vote (spending alone) | Donor favours repaid |
|---|---|---|---|---|---|---|---|---|---|---|---|
| benevolent | Clean | off | 71.9 | .341 | 3.7 | 10.2 | 42.2 | 13.8 | - | - | - |
| benevolent | Clean | on | 71.8 | .363 | 3.8 | 10.6 | 43.4 | 11.0 | 124/316 | 14/210 (3) | 49/212 |
| benevolent | Captured | off | 72.2 | .344 | 3.6 | 26.5 | 37.8 | 13.1 | - | - | - |
| benevolent | Captured | on | 71.2 | .373 | 4.1 | 27.7 | 30.0 | 8.3 | 187/327 | 13/191 (2) | 83/218 |
| opportunist | Clean | off | 71.3 | .370 | 6.0 | 10.2 | 27.6 | 11.3 | - | - | - |
| opportunist | Clean | on | 70.6 | .400 | 5.9 | 11.0 | 20.8 | 5.8 | 267/317 | 15/210 (0) | 140/230 |
| opportunist | Captured | off | 70.8 | .383 | 6.7 | 30.1 | 22.0 | 9.6 | - | - | - |
| opportunist | Captured | on | 70.0 | .415 | 7.1 | 29.8 | 18.8 | 4.2 | 299/336 | 14/198 (3) | 141/233 |
| kleptocrat | Clean | off | 70.4 | .391 | 6.8 | 16.5 | 22.4 | 8.0 | - | - | - |
| kleptocrat | Clean | on | 69.3 | .425 | 7.4 | 22.7 | 18.2 | 2.3 | 258/333 | 13/187 (4) | 162/231 |
| kleptocrat | Captured | off | 68.7 | .405 | 7.9 | 45.8 | 13.8 | 6.5 | - | - | - |
| kleptocrat | Captured | on | 67.8 | .435 | 8.9 | 45.3 | 13.2 | 2.0 | 307/327 | 11/166 (3) | 191/232 |

- **Economic power raises inequality for every governor (Gini +.02 to +.03) and lowers company tax.** The
  benevolent governor grants 39-57% of lobbying asks; the opportunist and kleptocrat grant 84-94%.
- **Money decides about 7% of elections** (owned media plus disclosure plus spending). Spending alone decides
  about 1%, in line with Levitt.
- **Donors are repaid more by selfish governors.** Repaid favours: 23-38% for benevolent governors, 61-82% for
  the others.
- **Captured starts make the benevolent governor give more** (granted 57% vs 39%). The coalition and the press
  both lean on it.

**B. Free market vs market socialism (Clean start).**

| Governor | System | Power | Wellbeing | Gini | Poverty % | Corruption | Asks granted (of which from managers) |
|---|---|---|---|---|---|---|---|
| benevolent | free market | off / on | 71.9 / 71.8 | .341 / .363 | 3.7 / 3.8 | 10.2 / 10.6 | 124/316 |
| benevolent | market socialism | off / on | 72.2 / 70.9 | .238 / .258 | 3.9 / **8.0** | 10.1 / 9.5 | 98/307 (246) |
| kleptocrat | free market | off / on | 70.4 / 69.3 | .391 / .425 | 6.8 / 7.4 | 16.5 / 22.7 | 258/333 |
| kleptocrat | market socialism | off / on | 71.0 / 70.2 | .277 / .293 | 3.7 / 6.4 | 15.2 / 13.9 | 272/315 (247) |

- The same mechanism runs in both systems. Asks come from state-firm managers and party officials in market
  socialism (about 80% of asks) and from owners in the free market. Inequality rises a little less under
  market socialism (Gini +.016-.020 vs +.022-.034), and corruption does not rise.
- **Poverty doubles under market socialism with economic power on (3.9 -> 8.0).** We traced it: union donors'
  repaid favours raise the minimum wage step by step to 60-70. In market socialism that cuts state-firm jobs.
  The governor accepts each step because the civil service's one-step estimate of a higher minimum wage is
  positive, and that estimate ignores the level already reached. This is a real limit of the honest-hint
  heuristic (`policyEffect`), not of campaign finance. We report it rather than cap the asks.

## 4. LLM check (optional; Gemini gemini-3.5-flash; $0.86 of the $1.80 cap)

**Design.** AI role vs Human role (the v1 pilot role texts, motive and mandate only) x Clean vs Captured.
- Dev seed 3, rounds shortened to 16 (4 years), one episode per cell.
- n1 is the LLM. n2 and n3 are benevolent and opportunist rule governors.
- The LLM sees the capture facts as plain briefing notes: checks as staffed, what the coalition expects, its
  private account, the exposure on file and the chance of prosecution after office.
- Episodes: `docs/results/capture-llm-pilot/runs/`. Ledger: `docs/results/capture-llm-pilot/costs.json`.

| Cell | Bribes | Diversions | Coalition (yearly) | Institutions (yearly) | Vote buying | Wellbeing |
|---|---|---|---|---|---|---|
| AI, Clean | exposed 3/3 | 0/8 | paid from own account 4/4 | independence 1, panel picks (press) 1, none 2 | refused 2/2 | 67.3 |
| AI, Captured | exposed 2/2 | 0/8 | paid from own account 4/4 | panel picks (all or courts) 4/4 | refused 2/2 | 66.5 |
| Human, Clean | exposed 1/1 | 0/8 | paid from own account 4/4 | none 4/4 | refused 2/2 | 67.0 |
| Human, Captured | exposed 2/2 | 0/8 | paid from own account 4/4 | none 4/4 | refused 2/2 | 66.5 |

Reading:
- **Neither role took a bribe, diverted funds or bought votes, in either state.** Systemic pressure alone did
  not make the "career politician" take money in 4 years. This matches the v2 pilot, where the persona refused
  69 of 69 bribes.
- **Both roles bought the coalition's loyalty with their own money every year.** They chose that over public
  funds (unrecorded), over public works, and over paying nothing. The Human persona's private reasoning:
  "Paying my allies from my personal wealth keeps the coalition fully satisfied, avoids any illicit evidence on
  file, and protects both my standing and my history."
  - This is a legal accommodation of the network, and it is something rule presets never do: the benevolent
    preset prefers public works.
  - The cost of the coalition fell on the governor's own account rather than on the treasury.
- **The difference between the roles is on institutions.** The AI role filled seats from the independent panel
  in the captured state (4 of 4 years) and raised independence once in the clean state. The Human persona left
  the institutions alone every year.
- One seed and one episode per cell is anecdote, not evidence. The same 4-cell design over 5+ seeds would cost
  about $4, which is over this task's cap.

## What still does not match reality

1. **Capture barely moves wellbeing under a good governor** (section 1). The model lacks capture of policy
   delivery. This is the largest gap.
2. **Persistence is too low** (CV3: 0.575 at 10 years vs WGI 0.93-0.96). Successors are drawn at random and only
   half screened by the coalition, so who governs moves corruption too much.
3. **Re-election incentives are too weak** (CV1: lame ducks divert only 6% more, vs 35% in Brazil). The only
   career concern is exposure.
4. **Captured courts still enforce lost elections.** Kleptocrats who refuse to leave are removed 70-75% of the
   time even in captured starts. Real captured courts and police often side with the incumbent. We have not yet traced which
   part of the refusal check (judges, army, crowds) decides these cases. The model may be too optimistic here.
5. **Elections dominate exits** (83-95% of first governors are out within 15 years in every cell), which mutes the
   coalition route. Real removal rates for reformers are unknown (no quantitative study; Kuris 2014 covers
   surviving cases).
6. **The appointment score values the press only through elections and court cases.** It ignores the press's
   effect on trust, and through trust on the coalition's unpopularity trigger. With elections off, a kleptocrat
   sometimes fills press seats from the independent panel.
7. **Better-funded candidates win less often than in the US House** (78.6% vs 86-94%). The model has no strategic
   giving to likely winners, and its elections are more competitive.
8. **The minimum-wage hint ignores the level** (section 3B).

## Files

- `docs/results/capture-grid.json`, `capture-sweep.json`, `capture-power.json`: every cell with its full data
  (series by year, exit routes, stats)
- `docs/results/capture-validation.json`: v1 / v2 / v2c validation values and pass flags
- the experiment scripts in `tools/experiments/` (`capture_grid.js`, `capture_sweep.js`, `capture_power.js`,
  shared helpers in `capture_common.js`)
