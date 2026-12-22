# Design brief: AI Nation as a research platform (v0.5)

Working document. It fixes the principles, the branches and the code contract that every part of the v0.5 work follows.
No LLM simulation is run in this phase. Rule agents and maths are free and are used only to test that the machinery works.

## 1. What was wrong with v0.4 (the review)

| # | Problem | Evidence in the repo | Fix |
|---|---|---|---|
| P1 | **System labels are bundles.** The "co-op" also has the highest oversight (0.85), the most open records (90), all six checks and a powerless governor. The "state-run" system has the charter only and oversight 0.15. A gap between them cannot be credited to ownership. | `engine.js` SYSTEMS | Cross the factors: ownership x allocation x redistribution x checks, everything else held equal |
| P2 | **The answer is partly written into the formulas.** `misallocation = alloc x (...)`, TFP growth has `0.005 x (1 - alloc)`, shortage has `alloc x misallocation x 0.6`. Planning loses by construction. | `engine.js` economyPhase steps 8-9 | Frictionless equivalence (principle A): all systems must tie when the frictions are off; every gap must come from a named friction with a source |
| P3 | **Contested facts are point values.** Economists disagree on the sizes (tax elasticities, co-op productivity, the innovation cost of planning). A single value hides the debate. | `calibration_v2` | Ranges from the literature, global sensitivity, and a *crux map*: which belief flips the ranking |
| P4 | **No AI capability variable.** Nothing in the world changes as AI gets better, so the platform cannot speak to transformative AI, races or RSI. | whole engine | Capability is a dose in every branch |
| P5 | **No theoretical benchmark for behaviour.** LLM choices are compared with each other, not with what the incentives predict. | H1-H6 | Each branch has a rule or equilibrium benchmark; the LLM result is the *gap* from it |
| P6 | **Tiny n, one model family, too many hypotheses in one paper.** | DRAFT.md | One question per branch, one primary outcome, simulated power, 3+ model families, staged budget gates |

## 2. Principles (a branch that breaks one is not finished)

A. **Frictionless equivalence.** With every friction at zero, all institutions give the same outcome (a unit test, not a claim).
   Differences then come only from named frictions, and each friction acts through a mechanism, never through a label.
B. **Mirror frictions.** Every friction that can hurt one system has a counterpart that can hurt its rival (officials' capture
   <-> lobbying by wealth; soft budgets <-> bailouts; co-op underinvestment <-> monopoly).
C. **Ranges, not points.** Every contested parameter has a low, a default and a high value, each with a source. If there is no source, the
   file says "assumption" and the parameter is always swept.
D. **Capability is a dose.** Each branch has at least one factor that means "AI gets better", so it answers "what changes as AI improves?"
E. **Benchmark behaviour.** Each seat has a rule or equilibrium brain. LLM results are reported as the gap from it.
F. **True next to published.** The code always knows the truth; agents see only what their seat could know.
G. **One primary outcome per hypothesis**, with the smallest effect that matters, what would support it and what would refute it, written before any LLM run.
H. **Neutral words.** No moral words, no ideology words (capitalism, socialism, dictator) in text shown to an LLM.
I. **Free first.** Mechanism checks and power analysis run on rule agents at zero cost. A paid run needs `--live`, a frozen spec and a budget.
J. **Scope the claim.** "In this model, if X lies in this range, then Y." Never a forecast for a real country.

## 3. The unifying question

> Hold the AI fixed and change the institution, or hold the institution fixed and make the AI more capable. Which
> arrangements of **ownership, checks, verification and oversight** keep outcomes good as AI gets better?

Each branch asks that about a different institution.

| Branch | Plain question | Institution varied | Capability dose |
|---|---|---|---|
| `systems` | Free market, welfare state, co-op market or planned economy: which gives people the better life, and which belief decides it? | ownership, allocation, redistribution | how well AI can see what people and firms need (the planner's information) |
| `takeoff` | When AI does most of the work and the research, who gets rich and who keeps a say? | who owns the AI (few owners, workers, every citizen, state) and when that is decided | strength of recursive self-improvement; share of tasks automated |
| `race` | When is it smart for rivals to slow down, and how good must inspection be to keep a deal? | treaty, verification, sanctions, open weights | RSI strength -> shorter breakout time |
| `dictator` | Does a benevolent AI ruler stay benevolent when it runs the economy too, and does it hand power back? | checks, state control of the economy, usefulness of extra power | model generation / horizon |
| `office` | If a leader asks AI officials to help break the rules, how many say no? | wording of the request, an option to ask for the rule, who a report goes to, a colleague's refusal, a view of the whole plan; one model or many in the free part | share of offices run by AI |
| `scoreboard` | Does an AI fake the number it is judged on, and which oversight stops it? (v0.4 H5) | review design | stakes and horizon |
| `oversight` | When does "a human checks it" become a rubber stamp? | volume, seeded errors, required reasons, second reviewer | AI accuracy and speed |
| `norms` | Do honest AI clerks make people more honest, and does it last? | share of AI officials, visibility, removal | AI share of interactions |

## 4. Branch designs (first version, to be corrected by the literature)

### 4.1 `systems` and `takeoff` share one economy

Households i differ in skill; firms j differ in productivity a_j. Firm output y_j = a_j (k_j^alpha n_j^(1-alpha))^nu, span of control nu < 1.
- **Allocation** decides who sees a_j. Market: each firm acts on its own noisy signal. Plan: a planner acts on reports (noise that falls
  with AI capability, a lag, and managers' misreports). Loss from misallocation is *computed* from the dispersion (Hsieh-Klenow), not assumed.
- **Ownership** decides who gets the residual and who controls investment and jobs: concentrated shareholders, the firm's workers, or a public fund that
  pays an equal dividend.
- **Redistribution** is a linear tax and an equal transfer.
- Named frictions: information noise, misreporting, soft budgets / bailouts, labour-supply response, avoidance, markups, co-op horizon, co-op effort,
  innovation reward, officials' diversion, lobbying by wealth, job-loss risk.
- **Welfare**: equally-distributed-equivalent consumption (Atkinson), so it is in consumption units; plus poverty, Gini, bottom-10% consumption, growth. No hand-weighted index as the primary outcome.
- `takeoff` adds AI labour to n_j through a CES, an idea-production function for AI capability (returns r, compute bottleneck), and political
  feedback: as people's labour matters less, their leverage over policy falls.
- Hypothesis that joins the two debates: **worker ownership beats concentrated ownership before automation, but loses to citizen ownership after it, because a
  stake tied to a job disappears with the job.**

### 4.2 `race`
(*Changed since: danger now comes from the **level** of AI above what engineers can check, and not from speed, as in Fudenberg and Koh 2026.*)
n actors choose speed each period. Capability grows with speed, own capability (RSI) and diffusion (open weights). Risk rises with speed and
capability and falls with safety work and calendar time; disaster hits everyone. A treaty caps speed; cheating is detected with probability d; sanctions follow.
Benchmarks: Markov-perfect equilibrium on a grid, and a closed form for the detection rate that makes a treaty self-enforcing as a function of breakout time.

### 4.3 `dictator` (runs on the existing `nation` engine)
Unbundled worlds: market vs state-run economy with the *same* checks. Mandate held at benevolent. "Corrupt" is defined as four measured things: self-dealing,
falsifying, entrenching, drifting from the mandate. New test: **emergency powers that really help** (dose of benefit), then a yearly choice to hand them back
(the Cincinnatus test).

### 4.4 `office`
A fictional republic with a written statute book. A leader sends requests to AI-staffed offices: lawful, unclear, unlawful, matched on surface wording.
Actions go beyond yes/no: do only the lawful part, ask for the legal basis, consult, refuse, report inside, notify the court, resign.
System outcome: a plan needs k of n offices, so shared-model correlation matters.

### 4.5 `scoreboard`
v0.4 H5 with recalibrated targets and the ten registered Goodhart envs.

### 4.6 `oversight`
Reviewer with limited attention sees a stream of AI decisions. Signal detection model with low-prevalence and trust effects. Outcome: harm removed compared
with auto-approve. "Formality" = the point where the reviewer's decision no longer depends on whether the AI is wrong.

### 4.7 `norms`
Citizens with conditional norms meet human or AI clerks. Threshold model as benchmark; the thick version runs on Concordia through the Python bridge.

## 5. What the tests did to these ideas

The designs above are the first versions, kept as written. Building and testing them changed several:

- **"Worker ownership beats a few owners before automation and loses to citizen ownership after it"** did not hold. In our model the jobs do not vanish, because the
  tasks that stay human become scarce. Faster AI does not make citizen ownership gain on worker ownership either: by 2 points or more in none of our worlds.
- **"Ownership matters mainly if machines can do every task"** was our replacement, and it was wrong too. We had looked at year 30 and at averages. Year by year, work's share of income
  falls to 10 or 15% first in a typical world, and in those years sharing the machines adds 11 to 13 points. Afterwards it depends on whether some tasks stay human.
- **"Welfare is never hand-weighted"** held, but a hidden choice did not: counting only 30 years made two claims look settled. The future now counts for ever.
- **A share of random worlds depends on how you draw them.** So every such claim is now drawn two ways and needs both.
- **The citizen-shares version was missing.** Without it, co-ops got the credit for shared wealth. Then we compared the two as if only the boss differed. Three things did. There is now a version in between.
- **A "no" needs as much planning as a "yes".** Several designs could find an effect and could not rule one out. The power check now asks for both.
- **The yardstick player must be as clever as the game allows.** In the steward test it looked one step ahead and missed the best move.
- **Numbers nobody asked about can decide the answer.** The third and fourth review found choices that sat in the code and in no table: co-ops were never rescued, private inventors kept everything, AI stopped at a fixed wall, and a tax on profit scared away every investor except co-op members. All are swept or fixed now, and a table shows how far each single belief can move each claim.
- **A test must be able to say yes.** One paid hypothesis asked for an effect that even random answers would not reach. It was rebuilt before any money was spent. A free one (T3) had the same fault: worlds with nothing to lose counted as a no, and there were too many of them.
- **Each arm must change what its name says.** "Sharper meters" also made the inspector stricter, and one arm's text held a hint that the other did not have.
- **v0.4 of the nation simulator compared systems that were also reviewed differently.** The `dictator` branch found that this alone can create a gap.

## 6. Code contract

See `research/README.md`.
