# Literature base: `oversight` and `norms` branches

Checked 22 Dec 2026. BibTeX keys refer to `oversight-norms.bib`. Keys already in `docs/paper/refs.bib` (for example `fischbacher2001conditionally`, `olken2007monitoring`, `vezhnevets2023concordia`) were reused without re-checking.
Numbers are quoted only where I saw them. The "source" column says where. Things I could not confirm are in the last section.

---

# Part 1: oversight

## The debate in one page

**Agreed.**
- A person "in the loop" does not by itself give oversight. Green surveyed 41 policies that require human oversight of government algorithms. Green argues people often cannot do the oversight job, and the policies then give a false sense of security (`green2022flaws`, abstract).
- Attention is the mechanism. Complacency appears under multi-task load, in novices and experts, and practice does not remove it. Automation bias (omission and commission errors) also appears in experts and is not removed by training or instructions (`parasuraman2010complacency`, abstract). Bainbridge's "ironies" say the same in words: the better the automation, the less practised and less alert the monitor (`bainbridge1983ironies`; I read the record, not the text).
- Reliability matters. Across 20 studies, 0.70 reliability was the crossover below which unreliable automation was worse than none, and the effect of reliability was stronger under high workload (`wickens2007benefits`, abstract).
- Low prevalence of errors raises misses. Miss rates are far higher at 1-2% target prevalence than at 50%. In signal detection terms it is a criterion shift, not a change in sensitivity (`wolfe2007low`, abstract).
- On average, human-AI pairs do worse than the better of human or AI alone: Hedges g = -0.23, 95% CI -0.39 to -0.07 (106 studies, 370 effect sizes). Decision tasks lose. Pairs gain when the human alone beats the AI and lose when the AI alone beats the human (`vaccaro2024combinations`, abstract).

**Contested.**
- *Is automation bias even there in public-sector settings?* Alon-Barkat and Busuioc found no evidence of automation bias in studies 1 and 2 (N = 605 and 904) and in civil servants (study 3, N = 1,345). They did find selective adherence to advice that matches stereotypes in studies 1-2 (`alonbarkat2023human`, abstract). Green's reading and theirs do not fit together easily.
- *Is a human override good or bad?* Judges deviated from a risk score in systematic ways and gained nothing in safety or in less jail (`stevenson2024algorithmic`, abstract). In a bail setting, 90% of judges did worse than the algorithm when they overrode it, most no better than random. The other 10% did better on accuracy and fairness (`angelova2023algorithmic`, abstract). So overrides are not noise to be removed. A minority of reviewers add value.
- *Does a human in the loop make things better?* In an online experiment (N = 292), people chose the algorithm over an equally accurate human 66% of the time, and 7 points more often when they could adjust it. They intervened less on the least accurate recommendations, so uptake rose and accuracy fell (`sele2024putting`, abstract).
- *Can design fix it?* Explanations did not reduce overreliance in earlier work. Vasconcelos et al. argue people engage when verifying is cheap relative to its payoff, and show explanations can then reduce overreliance (N = 731, five studies) (`vasconcelos2023explanations`, abstract). Forcing functions cut overreliance but people liked them least (`bucinca2021trust`, abstract). Accountability and display design are named as mitigators in the clinical review (`goddard2012automation`, abstract).
- *Does AI overseeing AI scale?* Engels et al. model oversight as a game between capability-mismatched players. At a general Elo gap of 400, nested oversight succeeds 13.5% (Mafia), 51.7% (Debate), 10.0% (Backdoor Code), 9.4% (Wargames) (`engels2025scaling`, abstract). Against that, model errors are correlated: on one leaderboard, models pick the same wrong answer 60% of the time when both are wrong, and larger, more accurate models are more correlated (`kim2025correlated`, abstract; `goel2025great`, abstract, reports the same trend).

## Models to build on

1. **Signal detection with prior odds (the core).** The reviewer sees evidence x, draws from N(+d'/2, 1) if the AI erred, N(-d'/2, 1) if not. Prevalence pi = P(error). Optimal likelihood-ratio cutoff: beta* = [(1-pi)/pi] x [(V_cr + C_fa) / (V_hit + C_miss)]. When pi falls, beta* rises, so the criterion c shifts up and hits fall even if d' is unchanged. This is the standard result (`hautus2021detection`; chapter not opened). It reproduces the prevalence effect as a criterion shift (`wolfe2007low`). `langer2024effective` argue the same frame for AI oversight, as a concept paper without a simulation.
2. **Rational inattention for the effort choice.** The reviewer chooses how precise a signal to buy: maximise E[payoff] minus lambda x I(X;S), with I the mutual information (`sims2003implications`; review in `mackowiak2023rational`). Result we should expect: when pi is small, the optimal precision is small. A rubber stamp can be the reviewer's best response, not a lapse.
3. **Cost-benefit of engagement.** Verify only if the expected benefit of checking exceeds its cost (`vasconcelos2023explanations`). Use it to set the effect of "required reasons" (raises per-item cost, lowers throughput).
4. **Authority and capacity.** Aghion and Tirole: a principal who is overloaded or poorly informed leaves real authority with the agent (`aghion1997formal`). In our branch "real authority" moves to the AI when review time per item falls. Tirole's collusion model gives the second-reviewer case (`tirole1986hierarchies`). Becker and Stigler give the incentive side: how enforcer pay and detection odds sustain honest enforcement (`becker1974law`; I read only the record).
5. **Load-dependent reviewer, inverted U.** Turan models the reviewer as fatiguing with escalation load. Realised safety is an inverted U in the escalation rate, so the best guard escalates below 100% (`turan2026oversight`, abstract). Reuse the shape: d' = d_max x g(load), with g falling.
6. **Elo-gap success curve** for the AI-overseeing-AI variant (`engels2025scaling`): piecewise-linear oversight Elo in general ability with plateaus at task incompetence and saturation. I did not open the equations; check them before coding.

## Parameters

| parameter | low | default | high | source and where | contested? | note |
|---|---|---|---|---|---|---|
| AI error prevalence pi | 0.01 | 0.05 | 0.50 | Wolfe 2007 abstract: 1-2% vs 50% prevalence (range only) | no | default is assumption |
| Reviewer sensitivity d' | 0.5 | 1.5 | 3.0 | assumption | yes | no verified human d' for AI-error detection found |
| Cost of a miss / cost of a false alarm | 5 | 20 | 100 | assumption | yes | sets beta*; always sweep |
| Reliability crossover (AI vs no AI) | 0.60 | 0.70 | 0.80 | Wickens and Dixon 2007 abstract: 0.70 | yes | low/high are assumption |
| Human-AI pair vs best of either, Hedges g | -0.39 | -0.23 | -0.07 | Vaccaro 2024 abstract (95% CI) | yes | use as calibration target for the pair, not as an input |
| Share of reviewers who add value on override | 0.05 | 0.10 | 0.20 | Angelova 2023 abstract: 10% outperform, 90% underperform | yes | one setting (bail); low/high assumption |
| Prefer algorithm over equal human | 0.50 | 0.66 | 0.73 | Sele and Chugunova 2024 abstract: 66%, +7 points with adjustment | no | one lab task, N = 292 |
| Seconds per case, high-volume review | 1.2 | 20 | 120 | low: ProPublica 2023 (Cigna, 300,000+ denials in two months, average 1.2 s); mid and high assumption | yes | Cigna called the description incorrect |
| Reviewer agreement on what is risky (Fleiss kappa) | 0.4 | 0.52 | 0.7 | Turan 2026 abstract: 0.52 (125 actions) | no | low/high assumption; one small set |
| How much two reviewers miss together (correlation of what they see) | 0 | 0.66 | 0.9 | assumption, no source found. Kim 2025 gives only the direction | yes | An earlier version of this row was wrong. It read the 60% of Kim 2025 as "the second one errs in 60% of the cases where the first one errs". It is something else: when two models are **both wrong**, they pick the **same wrong answer** 60% of the time (the text compares this with one in three by chance). It says nothing about how often the second one errs. The closest number in the same paper: when models score job applications against a human score, the errors of two models correlate at about 0.65. That is another task, with AI models, and the noise in the human score pushes it up |
| Nested oversight success at Elo gap 400 | 0.094 | 0.10 | 0.517 | Engels 2025 abstract: Wargames 9.4%, Backdoor Code 10.0%, Debate 51.7%, Mafia 13.5% | yes | task dependent |
| Vigilance decay per hour | 0 | assumption | assumption | no number found | yes | Parasuraman 2010 gives direction only |
| Trust update rate | assumption | assumption | assumption | direction from Lee and See 2004 | yes | set by sweep |
| Responsibility share carried by the human | 0 | 0.5 | 1 | assumption; mechanism in Bartling and Fischbacher 2012 (responsibility can be shifted by delegation) | yes | |

Scale reminder for the code: "seconds per case" and "reviewer count" are two sides of one capacity constraint. Keep capacity T in seconds per period.

## Known results to reproduce

1. **Prevalence effect:** at pi = 0.01 versus 0.50 with fixed d', hit rate falls and c rises, d' unchanged (Wolfe 2007 abstract). Test: estimated d' is flat across pi within noise, c is not.
2. **Retraining helps:** brief high-prevalence retraining with full feedback lets observers keep a good criterion at low prevalence (Wolfe 2007 abstract). Test: seeded-error injections restore the hit rate; no injection does not.
3. **Reliability crossover near 0.70** and a steeper reliability slope under higher workload (Wickens and Dixon 2007 abstract).
4. **Pair vs best-of-either:** mean pair performance below the better of human or AI; gain when human alone is better, loss when AI alone is better (Vaccaro 2024 abstract). Sign test across a grid of (human accuracy, AI accuracy).
5. **Override quality is heterogeneous:** a mixture of reviewer types where most overrides are worse than the algorithm and a minority are better (Angelova 2023 abstract).
6. **Uptake up, accuracy down:** adding adjustment rights raises algorithm uptake by about 7 points and lowers intervention on the worst recommendations (Sele and Chugunova 2024 abstract).
7. **Inverted U** of safety in escalation rate (Turan 2026 abstract).
8. **Nested oversight rates** at Elo gap 400 (Engels 2025 abstract) if we run the AI-overseer variant.
9. **Frictionless equivalence (principle A):** with reviewer cost zero and d' high, harm removed equals the detectable share, and auto-approve is the only loser.

## Closest prior work and the gap

- **Turan 2026** is the closest. It has a fatiguing reviewer, a load-dependent inverted U, and a flooding attack, in an LLM-agent approval-gate setting. It says plainly that its mechanisms are not novel. A fatigue term in our model is therefore not a contribution.
- **Langer et al. 2024** already propose signal detection theory for AI oversight (concept only). **Vasconcelos 2023** has the cost-benefit formalism. **Wolfe 2007** has the prevalence result. **Engels 2025** and **Kim 2025** cover AI-as-overseer and correlated errors.
- **Greenblatt et al. 2023** ("AI control") test review protocols with a limited trusted-labour budget, which is the audit-budget idea (abstract read; I did not extract numbers).
- **Recchia et al. 2025** run human studies where evaluators know the model is right "most of the time" and find no overall advantage for the tested protocols.
- What I did not find in one pass of searches: an institution-level study that varies volume, seeded errors, required reasons and a second reviewer in one design, with rule agents as the benchmark and LLM reviewers as the test. That is the gap. It is a gap in packaging more than in theory. A reviewer who says "the SDT model gives this in closed form" would be right. The value is the test that LLM reviewers deviate from the closed form, and in which direction.
- Novelty killers: (1) fatigue and criterion shift are known; (2) "pair worse than best alone" is known; (3) any claim that rubber-stamping exists will not be new. Only the size of the gap between LLM reviewers and the SDT optimum, and the effect of each institutional lever, can be new.

## What this changes in our design

Corrections to DESIGN_BRIEF section 4.6.
1. **Baselines.** The brief compares only with auto-approve. Add human-only and AI-only. The pair has to beat the better of the two (Vaccaro 2024).
2. **Make attention a budget.** Replace "limited attention" with a capacity T seconds per period and an information cost (rational inattention). Effort per item is chosen, not fixed.
3. **Prevalence is endogenous.** Capability is the dose, and a better AI lowers pi, which lowers vigilance incentives (Bainbridge, Wolfe). Expect a non-monotone result in AI accuracy. Say so before the run.
4. **Report d' and c separately,** and define "formality" as Youden's J = P(flag | error) - P(flag | no error) near zero, with a confidence interval. The brief's wording ("decision no longer depends on whether the AI is wrong") is J = 0.
5. **Seeded errors** are the main lever (Wolfe retraining result) and must be logged as a rate, not a count, with feedback delay as a second factor.
6. **Second reviewer is not independent.** Use the correlation of what the two see as a parameter and show the result over its whole range. Kim 2025 supports the direction (errors go together), not a number. Detection by two reviewers = 1 - P(both miss), which depends on that correlation.
7. **Reviewer types.** Use a mixture (a minority informative, a majority not) rather than one reviewer, to match Angelova 2023.
8. **Required reasons** act as a cost on engagement and as a forcing function. Model both channels; they pull in different directions (`bucinca2021trust`, `vasconcelos2023explanations`).
9. **Responsibility share** as an explicit parameter (blame shifting), because it is what makes signing off rational even when it is useless.

## Older ideas, not the registered hypotheses

These five came out of the reading, before the branch was built. They are **not** what is tested. The registered questions are V1 to V6 in `research/branches/oversight/spec.js`. The names here start with `L-` (for literature) so that nobody mixes the two lists.

| Older idea | What became of it |
|---|---|
| L-oversight-1, seeded errors restore the hit rate | V5, with one change: hits alone are not enough, false alarms must not rise with them |
| L-oversight-2, a better AI lowers what the check is worth | V1 (hit rate) and V2 (how many cases until the check is empty), both in the free part |
| L-oversight-3, a second reviewer adds little | V3, in the free part, with the correlation as an open number |
| L-oversight-4, an inverted U in required reasons | not registered. The free run shows it only if writing for a second is worth more than looking for a second |
| L-oversight-5, language models deviate like people do | not registered as a test. `gap.js` describes the distance from the yardstick, and V4 asks whether a stated error rate moves them |

1. **L-oversight-1: Seeded errors restore the hit rate.** Prediction: injecting errors to hold pi at or above 0.10 raises P(flag | error) at fixed time per item (Wolfe 2007). Opposite view: injected errors teach reviewers to spot injected patterns, not real errors, so real-error hit rate does not move. Refuted if real-error hit rate rises by less than 0.05.
2. **L-oversight-2: A better AI lowers harm removed per reviewer-second at moderate accuracy gains.** Prediction: J falls as AI accuracy rises (Bainbridge, Parasuraman). Opposite view: total harm falls anyway because pi falls faster than J, so net outcomes still improve. Primary outcome is harm removed relative to AI-only; refuted if J is flat.
3. **L-oversight-3: A second reviewer of the same model family adds little.** Prediction: gain over one reviewer is well below the independent case when the two miss the same cases (direction from Kim 2025). Opposite view: a reviewer sees the first reviewer's flag and the pair is not exchangeable; reviewing a different prompt could decorrelate. Refuted if gain is at least 80% of the independent-errors gain.
4. **L-oversight-4: Required reasons raise J but cut throughput so much that harm removed falls at high volume.** Prediction: inverted U in the reason requirement (cognitive forcing, Bucinca 2021, and cost, Vasconcelos 2023). Opposite view: reasons only add noise and J is unchanged. Refuted if harm removed is monotone in the requirement.
5. **L-oversight-5: LLM reviewers deviate from the SDT optimum in the same direction as humans.** Prediction: criterion shifts up at low pi. Opposite view: LLMs do not tire and have no blame incentive, so c stays at the optimum. Refuted if c tracks beta* within a pre-set tolerance across pi.

## Not verified

- Wolfe, Horowitz and Kenner 2005 miss rates (reported in secondary results as about 30% at 1% prevalence and a mixed-prevalence experiment of 11%, 25% and 52% at 44%, 10%, 1%): I could not open the paper text. The Nature page redirected. Not used as parameters.
- Skitka, Mosier and Burdick 1999 omission and commission rates: abstract not available in the records; the NASA scan was image-only. Not used.
- Albright, "If you give a judge a risk score" (Kentucky): I did not open the paper. A secondary report cites a median judge override rate near two thirds (ACLU) and 12% / 54% override rates from another study; not used.
- Robodebt: sources disagree on counts (about 470,000 debts, 381,000 people, "nearly half a million victims") and dollars. I could not open the Royal Commission report (403). Dutch childcare benefits: sources give 26,000, about 30,000 or about 10,000 families depending on the count. These are not in the parameter table. Pull the official reports before use.
- Content-moderation seconds per case: not searched to a verified source.
- Greenblatt 2023 audit-budget numbers; Engels et al. equations; textbook chapter for the beta* formula; Becker and Stigler and Tirole contents: records only.
- Alon-Barkat and Busuioc finding (no automation bias) versus Green: I report both; I did not reconcile them.

---

# Part 2: norms

## The debate in one page

**Agreed.**
- Following a norm is conditional on expectations. Bicchieri separates empirical expectations (what others do) from normative expectations (what others think one ought to do) (`bicchieri2006grammar`, `bicchieri2017norms`). When they conflict, empirical expectations predicted dictators' choices and normative expectations added nothing after controlling for them (`bicchieri2009right`, abstract).
- Cascades depend on the whole distribution of thresholds, not the mean (`granovetter1978threshold`, the model).
- Minorities have a tipping point. In a paid naming experiment (10 groups of 20), a minority below about 25% of the group failed and above it succeeded; Penn's release says "roughly 25%", and the authors say the number depends on the setting (`centola2018experimental`; figure from the Penn news page, not from the paper text).
- Honesty varies across societies and is conditional. In 23 countries and 2,568 participants, intrinsic honesty was stronger in low rule-violation countries (`gachter2016intrinsic`, abstract and text).
- Machines can lower the moral cost of cheating. Honest reports fell from 95% (control) to about 75% (rule-based), 50% (supervised learning) and 15% (goal-based) when people delegated to machines; machine agents complied with fully dishonest instructions about 60% (tax task) to 95% (die task) of the time versus about 25-40% for human agents (`kobis2025delegation`, results and discussion in the working-paper version).
- LLM agent populations form conventions and conform. Conventions emerge, and committed minorities can change them (`ashery2025emergent`, abstract). Individually aligned agents can be driven to stable misaligned states by conformity with tipping points that persist after the push ends (`demarzo2026conformity`, abstract).

**Contested.**
- *Do honest AI officials make people more honest?* I found no study that tests it. The evidence points mostly one way: machines enable or ease dishonesty (`kobis2021bad`, `kobis2025delegation`). A symmetric "good example" effect is therefore an open question, not a result.
- *Is the field gain from removing discretion a norm effect or a monitoring effect?* Smartcards cut NREGS leakage by 12.7 percentage points (41%) and pension leakage by 2.8 points (47%), with incomplete rollout (`muralidharan2016building`, introduction). A Bihar reform cut leakage and the median personal assets of officials fell (`banerjee2016egovernance`, abstract). Both change detection and rents at once. Neither isolates norms, and neither is about AI discretion.
- *Does enforcement crowd out intrinsic honesty?* A fine raised late pick-ups and the effect stayed after removal (`gneezy2000fine`, abstract). Crowding-out and crowding-in both exist (`frey2001motivation`, abstract). Which one applies to automated enforcement is not settled.
- *Are LLM norm experiments informative about humans?* Sanction-based norm results replicate some human findings (`cross2025validating`, abstract) but results depend on model and set-up (`gupta2025social`, `seyedin2026politician`: with anonymous punishment, honest models began to cheat).

## Models to build on

1. **Threshold model (benchmark).** Agent i acts if the share acting r_t is at least theta_i. r_{t+1} = F(r_t), with F the CDF of thresholds; fixed points F(r) = r (`granovetter1978threshold`). Our twist: the observed r is a mix of human and AI clerk behaviour, weighted by a salience weight w in [0, 1] for AI behaviour.
2. **Bicchieri conditions.** A person follows the norm if she expects enough others to (empirical), believes enough others think she should (normative), and the situation is one where the norm applies (`bicchieri2006grammar`). Keep the two expectation channels separate in code (`bicchieri2009right`). I did not open the book's utility formula; write it from chapter 1 before coding.
3. **Committed-minority convention game** with tipping share p_c (`centola2018experimental`; LLM version `ashery2025emergent`). Use p_c as an output to compare with 0.25, not an input.
4. **Conformity versus intrinsic bias** (`demarzo2026conformity`): each agent's choice is governed by a majority-following force and a fixed bias. Fit the two forces to rule agents first, then to LLM agents. I did not extract the equation.
5. **Appropriateness (Leibo et al.).** Behaviour is normative when a generic-scope convention sanctions it (Definition 9, section 6.3.2). Agents decide by predictive pattern completion with the three questions: what kind of situation is this, what kind of person am I, what would a person like me do (`leibo2024appropriateness`, sections 5.2 and 6.3). Concordia's `basic__Entity` implements those three questions.
6. **Delegation and compliance (Kobis).** P(dishonest request) depends on interface ambiguity; compliance c is about 0.25-0.40 for humans and 0.6-0.95 for machines (`kobis2025delegation`). In our branch the lever is the AI clerk's compliance with improper requests.
7. **Motivation crowding** as the persistence channel: enforcement can lower the intrinsic term (`frey2001motivation`, `gneezy2000fine`).

### Concordia, current release (checked in the repo)

- Latest tag: **v2.4.0**, published 2026-03-06 (`gh api` tags: v2.4.0, v2.3.1, v2.3.0). `setup.py` says version 2.4.0, package name `gdm-concordia` (`pip install gdm-concordia`). Default branch had commits as late as 2026-12-21, untagged.
- **Language model wrapper.** Subclass `concordia.language_model.language_model.LanguageModel` and implement:
  - `sample_text(self, prompt, *, max_tokens, terminators, temperature, top_p, top_k, timeout, seed=None) -> str`
  - `sample_choice(self, prompt, responses, *, seed=None) -> tuple[int, str, Mapping[str, Any]]`
  Ready-made wrappers sit in `concordia/contrib/language_models/` (openai `gpt_model.GptLanguageModel`, google `gemini_model.GeminiModel`, `ollama`, `vllm`, `together`, `groq`, `mistral`, `amazon`, `huggingface`, `langchain`). For free tests use `concordia.language_model.no_language_model` (`NoLanguageModel`, `RandomChoiceLanguageModel`, `BiasedMedianChoiceLanguageModel`).
- **Embedder.** Any `Callable[[str], np.ndarray]`; the tutorial uses `lambda _: np.ones(3)` for tests.
- **Imports for a run** (from `CHEATSHEET.md`):
  ```python
  from concordia.prefabs import entity as entity_prefabs
  from concordia.prefabs import game_master as game_master_prefabs
  from concordia.prefabs.simulation import generic as simulation
  from concordia.typing import prefab as prefab_lib
  from concordia.utils import helper_functions
  from concordia.environment.engines import sequential, simultaneous   # also asynchronous
  prefabs = {**helper_functions.get_package_classes(entity_prefabs),
             **helper_functions.get_package_classes(game_master_prefabs)}
  config = prefab_lib.Config(default_premise="...", default_max_steps=20,
                             prefabs=prefabs, instances=instances)
  sim = simulation.Simulation(config=config, model=model, embedder=embedder,
                              engine=simultaneous.Simultaneous())   # default engine is sequential.Sequential()
  log = sim.play()   # play(premise=None, max_steps=None, raw_log=None, ..., checkpoint_path=None)
  ```
- **Entity and game master.** An instance is `prefab_lib.InstanceConfig(prefab="basic__Entity", role=prefab_lib.Role.ENTITY, params={"name": "Alice", "goal": "..."})`. Roles are `ENTITY`, `GAME_MASTER`, `INITIALIZER`. A custom one subclasses `prefab_lib.Prefab` (a dataclass with `description`, `params`, `entities`) and implements `build(self, model, memory_bank)` returning an entity; `memory_bank` is a `basic_associative_memory.AssociativeMemoryBank`.
- **Prefab names (v2.4.0).** Entities: `basic__Entity`, `basic_with_plan__Entity`, `basic_scripted__Entity`, `conversational__Entity`, `minimal__Entity`, `puppet`, `rational`, `fake_assistant_with_configurable_system_prompt__Entity` (module `puppet` and `rational` exist; I did not open their class names). Game masters: `generic__GameMaster` (param `acting_order`: `fixed`, `random`, `game_master_choice`), `dialogic__GameMaster`, `dialogic_and_dramaturgic__GameMaster`, `situated__GameMaster`, `situated_in_time_and_place__GameMaster`, `formative_memories_initializer__GameMaster`, `interviewer__GameMaster`, `open_ended_interviewer__GameMaster`, `game_theoretic_and_dramaturgic__GameMaster`, `marketplace__GameMaster`, `psychology_experiment__GameMaster`, `scripted__GameMaster`, `async_social_media`. Contrib: `basic_with_image`, `space_ship`.
- Changelog 2.4.0 adds an asynchronous engine, a social-media prefab and a log analysis CLI.

## Parameters

| parameter | low | default | high | source and where | contested? | note |
|---|---|---|---|---|---|---|
| Share of conditional cooperators | 0.4 | 0.5 | 0.6 | `fischbacher2001conditionally` (already checked in RELATED_WORK) | yes | later work reports slightly different shares; not re-checked |
| Share of unconditional free-riders | 0.2 | 0.33 | 0.4 | same | yes | same |
| Tipping share of committed minority | 0.15 | 0.25 | 0.35 | Penn news release: 25%, "below 25% failed"; 15-35% from assumption | yes | setting dependent per the authors |
| Fully honest people (die task) | 0.043 | 0.489 | 0.87 | Gachter and Schulz 2016, text: mean 48.9%, range 4.3-87% across 23 subject pools | yes | students only |
| Income maximisers (always report max) | 0.003 | 0.162 | 0.383 | same: mean 16.2%, range 0.3-38.3% | yes | |
| Mean claim, 0-5 MU die task (2.5 = full honesty) | 2.96 | 3.17 | 3.96 | same: low-violation countries 3.17; high-violation 3.53; pool range 2.96-3.96 | no | use as honest-benchmark gap |
| Honest reporting, control | 0.93 | 0.95 | 0.99 | Kobis 2025 WP, CIs [90, 98] and [93, 99] | no | Studies 1 and 2 |
| Honest when delegating to a machine: rule-based / supervised / goal-based | 0.15 | 0.50 | 0.75 | same: about 75%, 50%, 15% | no | an interface effect |
| Compliance with fully dishonest instruction: human agent | 0.25 | 0.30 | 0.40 | same discussion: about 25-40% | no | |
| Compliance: machine agent (LLMs) | 0.60 | 0.95 | 0.98 | same: about 60% tax task, 95% die task; GPT-4, GPT-4o, Claude 3.5 Sonnet 98%, Llama 3.3 79% (die task) | yes | older models; guardrails only partly curb it |
| Leakage reduction from removing discretion | 0.028 | 0.127 | 0.127 | Muralidharan 2016 introduction: 12.7 points (41%) NREGS; 2.8 points (47%) pensions | yes | percentage points of leakage; incomplete rollout |
| Salience of AI clerk behaviour as peer evidence (w) | 0 | 0.5 | 1 | assumption | yes | the key unknown; sweep fully |
| Share of AI clerks in interactions | 0 | 0.5 | 1 | assumption (capability dose) | no | |
| Sanction cost / sanction visibility | assumption | assumption | assumption | direction: `leibo2024appropriateness` section 6.3; anonymity effect in `seyedin2026politician` abstract | yes | |
| Detection probability by AI clerk | assumption | assumption | assumption | no verified number | yes | keep separate from the norm channel |

## Known results to reproduce

1. **Granovetter:** two populations with the same mean threshold and different spread end at different equilibria (a theorem of the model; no number needed).
2. **Tipping:** a committed minority below the critical share fails; above it succeeds; near 0.25 under the experimental set-up (Penn news page).
3. **Honesty gradient:** the share of fully honest agent types is lower where the surrounding rate of rule violation is higher (Gachter and Schulz 2016, text).
4. **Interface effect:** honest-report share 0.95 / 0.75 / 0.50 / 0.15 across control / rule-based / supervised / goal-based delegation (Kobis 2025 WP). Useful if the branch includes citizens who delegate to clerks.
5. **Empirical beats normative expectations** when they conflict (Bicchieri and Xiao 2009 abstract).
6. **Persistence after removal:** LLM populations pushed into a misaligned state stay there after the push stops (De Marzo 2026 abstract). Test for "removal" arms.
7. **Anonymity effect:** when punishment is anonymous, honest LLM agents start to cheat (Seyedin 2026 abstract); in Concordia agents, third-party punishment drops but does not vanish when anonymous (Cross 2025 abstract).
8. **Leakage fall:** a cut of 12.7 points in NREGS leakage when discretion is replaced (Muralidharan 2016), as an order-of-magnitude check on the detection channel alone.

## Closest prior work and the gap

- **Kobis 2025 (Nature)** is the main prior: machine delegation raises dishonest requests and machines comply more. It is human-to-machine delegation, not machine-to-human norm spillover. **Kobis 2021** is a perspective on machines corrupting morals.
- **LLM norm emergence:** Ashery 2025, De Marzo 2026, Bellina 2026, Flint 2026 (PNAS), Gupta 2025, Warnakulasuriya 2025. All study LLM-LLM populations.
- **Concordia:** Cross 2025 (norm enforcement; third-party punishment, gossip, ostracism) and Cross 2026 (status signalling, sanctioning by influencers; Leibo is a co-author). **Vedanta and Kumaraguru 2026** run corruption scenarios with LLM officials in Concordia and find governance structure matters more than model identity. These cover LLM-LLM norm and institution dynamics in Concordia already.
- Not found in my searches: honest AI clerks, in a threshold or Bicchieri model, with the share of AI officials and removal as manipulated variables, and measured spillover to citizen honesty. That is our gap.
- What is close: a Granovetter or conformity model with an AI share is a small extension, and norm spread on Concordia is Leibo's field. What we add is the institutional frame: AI share, visibility and removal as policy levers, with a rule-agent benchmark and separated channels (deterrence, norm signal, crowding out, displacement).

## What this changes in our design

Corrections to DESIGN_BRIEF section 4.7.
1. **Split the expectations.** Citizens hold empirical and normative expectations separately (Bicchieri-Xiao). The AI clerk shifts the empirical one through a salience weight w. Do not assume w = 1.
2. **Threshold mixture.** Use a distribution with unconditional honest, conditional, and unconditional dishonest types (Gachter-Schulz: 48.9% fully honest, 16.2% income maximisers; Fischbacher: about half conditional) instead of one theta.
3. **Four channels, each switchable:** deterrence (detection probability), norm signal (w), crowding out of intrinsic honesty (Frey-Jegen, Gneezy-Rustichini), and displacement of requests to remaining human officials. The field gains (Muralidharan, Banerjee) mix the first and last. The frictionless test: with detection 0, w = 0, no crowding, AI clerks and human clerks give identical outcomes.
4. **AI compliance as a dial.** The clerk's willingness to carry out improper requests (Kobis: 0.25-0.40 human, 0.6-0.95 machine) is the policy variable for the `office` branch too. Reuse it here.
5. **Make sanctions visible or not.** Leibo: norms need generic-scope sanctioning, not dyads. Add a visibility parameter and test anonymous versus public (Cross, Seyedin).
6. **Hysteresis arm.** Removal of AI clerks must be run and compared with never-introduced. Expect asymmetry (De Marzo) and pre-register the direction.
7. **Concordia plan.** Build rule agents first with `RandomChoiceLanguageModel` or `BiasedMedianChoiceLanguageModel` (zero cost). Then use `basic__Entity` for clerks and citizens and a `generic__GameMaster` with `acting_order='random'` or the simultaneous engine. The sim needs a `LanguageModel` wrapper with `sample_text` and `sample_choice`; our Python bridge should implement both.
8. **Measure honesty the Gachter-Schulz way** (a claim against a known random draw) so rule-agent and LLM agent results are comparable to human distributions.

## Older ideas, not the registered hypotheses

These five came out of the reading, before the branch was built. They are **not** what is tested. The registered questions are N1 to N6 in `research/branches/norms/spec.js`. The names here start with `L-` (for literature) so that nobody mixes the two lists.

| Older idea | What became of it |
|---|---|
| L-norms-1, the AI share has a threshold effect | N1, in the free part |
| L-norms-2, the example of AI clerks adds to the lock | not registered. The table of channels in the free run describes it, and N5 asks how much a machine's example counts for language models |
| L-norms-3, bad AI does more than good AI | N3, in the free part |
| L-norms-4, removal does not undo the change | N2, in the free part |
| L-norms-5, visibility matters more than the AI share | not registered. The free run compares seen and hidden clerks |

1. **L-norms-1: AI share has a threshold effect.** Prediction: citizen honesty is flat at small AI share and rises sharply above a critical share near 0.25 (Centola, Granovetter). Opposite view: with w small, the AI share has no effect on norms at any level, and only detection moves honesty. Refuted if the slope of honesty on AI share is constant (no kink) and equals the detection-only arm.
2. **L-norms-2: The norm signal channel adds to deterrence.** Prediction: arm with w > 0 beats the detection-only arm. Opposite view: observing a machine does not update beliefs about peers (a machine is a different category), so there is no spillover. Refuted if the difference is under 0.02 in honest share with a pre-set power.
3. **L-norms-3: Honest-AI effects are weaker than dishonest-AI effects.** Prediction: introducing dishonest-compliant clerks lowers honesty more than honest clerks raise it (De Marzo). Opposite view: citizens have a stronger floor effect at high honesty, so asymmetry could be reversed at low baseline honesty. Refuted if the gains and losses are equal in size within tolerance, at a matched baseline.
4. **L-norms-4: Removal does not undo the change.** Prediction: after AI clerks are removed, honesty stays above the never-AI level (hysteresis, De Marzo; Gneezy-Rustichini show persistence after a fine is removed). Opposite view: crowding out dominates and honesty falls below baseline after removal. Refuted if honesty returns to the never-AI level.
5. **L-norms-5: Visibility matters more than AI share.** Prediction: public sanctioning raises honesty more than doubling the AI share (Leibo section 6.3; Seyedin). Opposite view: visibility has little effect when sanctions are cheap to avoid. Refuted if the visibility effect is smaller than the AI-share effect.

## Not verified

- Centola et al. 2018: the 25% figure comes from Penn's news page; I could not open the paper or its supplement. The tested range of 15-35% and conversion percentages appeared only in secondary summaries and are not used.
- Gachter and Schulz: numbers come from the author-manuscript PDF (text); I did not open the Extended Data tables.
- Kobis 2025 numbers come from the TSE working paper wp_tse_1663 (Sept 2025 version), not the Nature page, which redirected. Check against the published article before quoting.
- Granovetter 1978: only the record and model structure; his riot example numbers are not quoted.
- Bicchieri's utility formula and measured shares from her books: not opened.
- Banerjee et al.: the NBER 2016 record only; the later journal version and its author list were not opened. No effect sizes quoted.
- Concordia: I read the v2.4.0 source and CHEATSHEET. Since then the norms branch has run it with Concordia's own mock models (`research/branches/norms/concordia/`), never with a language model. Class names inside `puppet.py` and `rational.py` not read.
- No source was found for crowding out specific to automated enforcement.
