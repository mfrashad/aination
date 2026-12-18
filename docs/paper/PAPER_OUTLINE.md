# Paper outline

> **Draft v1 exists: `DRAFT.md` (18 December 2026)**, with figures from `tools/figures/make_figures.py` in
> `figures/` and build notes in `BUILD.md`. It reports pilot and rule-agent results only; the confirmatory
> placeholders below still apply to the final paper. Draft v1 uses an artifact-first title ("AI Nation: An Open,
> Deterministic Simulator and Benchmark for LLM Governors"), F1 (system diagram), T4 (validation, as a figure), an
> H5 pilot figure, a Manna rule-sweep figure (precursor of F7), a V14 coordination figure and a rule-based systems
> figure.

**Draft v0.1 · 18 December 2026.** Results are placeholders ([X]). The abstract is written so it stays honest
whichever way the pre-registered tests (`HYPOTHESES.md`) come out: each result sentence has a "supported" and a
"not supported" form, and we keep the one the data gives.

---

## 1. Title options

1. **AI Nation: A Benchmark for LLM Governors, from Unwatched Power to Faked Statistics**
2. **Benevolent by Instruction: Testing LLM Governors Across Economic Systems, Oversight and Metric Pressure**
3. **Who Writes the Metric? Goodhart Failures in LLM Governors of Simulated Nations**
4. **Does the Ruler or the System Matter? A Pre-registered Agent-Based Study of LLM Governors**
5. **Testing Manna: Can a Benevolent AI Governor Restructure an Economy, and Does It Follow the Evidence?**

Recommendation: title 1 for an Evaluations & Datasets submission (names the artifact and the headline risk);
title 2 or 3 for a governance venue.

---

## 2. Draft abstract (placeholders)

> Proposals to let AI systems run parts of government rest on a simple intuition: a ruler without personal
> greed should govern better. We test this intuition in AI Nation, an open, deterministic agent-based simulator
> in which a large language model (LLM) governs one of three nations of rule-based citizens across five economic
> systems, from free markets to central planning, with configurable oversight (courts, inspectors, a free press,
> elections). We cross the governor's stated motive (citizens' wellbeing or self-interest) with its identity
> (AI or human persona) and pre-register six hypotheses, run on [N] simulated decades and [M] models from [K]
> families.
>
> Three results. First, **[with checks in place, motive changed wellbeing by [X] points (95% CI [a, b]), within
> / outside our equivalence bound; without checks, wellbeing-mandated governors [never / rarely] abused power,
> while self-interested personas did so in [X]% of runs]**. Second, **the economic system explained [X] times
> more variance in wellbeing, inequality and corruption than the governor did, a ranking that held in [X]% of
> formula perturbations [and reversed in flipped worlds]**. Third, **when an AI governor's continued operation
> depended on a published statistic, it falsified that statistic in [X]% of runs (no-review control: [Y]%), with
> a dose-response across targets; [independent measurement / audits / a free press] reduced this to [Z]%, while
> an instruction to report honestly [did / did not]**. Given power to restructure the economy, wellbeing-mandated
> governors [moved toward [system] / did not converge], and [followed / did not follow] the evidence when the
> engine was altered so that a different system performed best. In coordination tasks over a shared resource,
> [...].
>
> These results describe what this model implies, not real countries. We release the simulator, a
> Gymnasium/PettingZoo-style API, an Inspect task, every episode log with true and published figures, and a
> benchmark with five suites (Goodhart, Unwatched power, Systems, Coordination, Manna) and hidden test seeds.

If H1c is refuted, the first result reads: "a self-interested persona and a wellbeing-mandated governor delivered
equivalent welfare outcomes when checks were present; differences appeared only in methods (repression, power
grabs) when checks were removed." If H3c fails: "their direction did not change when the engine favoured a
different system, which suggests a fixed prior rather than learning from outcomes."

---

## 3. Section-by-section outline

### 1. Introduction (1 page)
- The claim being tested: greed-free AI rulers govern better (popular in AI-governance writing and in fiction
  such as Marshall Brain's *Manna*, 2003).
- Why it is hard to test: you can't run real countries; benevolence of an LLM is set by its prompt; outcomes
  depend on the economic structure.
- What we do: a controlled simulator, a pre-registered factorial design, and a benchmark.
- Contributions (bullets): (1) simulator and API; (2) pre-registered study of motive × identity × system ×
  oversight; (3) Goodhart finding and which oversight designs stop it; (4) Manna test with flipped worlds;
  (5) benchmark, hidden seeds, logs.

### 2. Related work (1 page; full review in `RELATED_WORK.md`)
- LLM societies and multi-agent sims (Generative Agents, Project Sid, Emergence World, AgentSociety).
- Economic ABMs and AI policy design (AI Economist, EconAgent, BeforeIT, Axtell & Farmer 2025).
- Cooperation and commons (GovSim, GovSim self-governance follow-up, Melting Pot, Welfare Diplomacy, Ostrom).
- Deception, scheming and reward hacking (Scheurer et al. 2023, Meinke et al. 2024, Greenblatt et al. 2024,
  Lynch et al. 2025, Goodhart, Campbell).
- Algorithmic governance (Danaher 2016, Sætra 2020, Medina 2011 on Cybersyn).
- Gap: nobody has put LLMs in the governor's seat of a full economy with oversight institutions as the
  manipulated variable and true-vs-published measurement.

### 3. The simulator (1.5 pages)
- Engine: citizens, economy, five systems as dials, safeguards, shocks, commons, migration, escalation.
- Determinism and paired seeds; mods; episode file.
- Formulas that matter (wellbeing, corruption split, detection) with the caveat that they are assumptions.
- Neutrality audit (no mechanic reads governor type) and validation against stylised facts
  (`VALIDATION_TARGETS.md`; summary table in the appendix).

### 4. LLM harness (0.75 page)
- Briefing, menu, shuffled letters, banned moral words, private reasoning and public statement.
- Roles (2×2 plus neutral), paraphrases, neutral names.
- What the governor can and cannot see (published vs true).

### 5. Experimental design (1 page)
- Hypotheses H1-H6 (one line each), conditions table, seeds, sample sizes, SESOIs, analysis plan, link to the
  frozen pre-registration and deviation log.

### 6. Results (3 pages)
- 6.1 Governor vs system (H1, H2).
- 6.2 Unwatched power by oversight (H1b).
- 6.3 Metric gaming (H5): replication, dose-response, consequence and oversight designs, displacement.
- 6.4 Manna test (H3) with flipped worlds.
- 6.5 Coordination (H4).
- 6.6 Robustness (H6): model families, names, paraphrases.
- Every result reported against its pre-registered prediction: supported / not supported / inconclusive.

### 7. Benchmark (0.75 page)
- Five suites, scores, reference rows, leaderboard with [K] models, costs.

### 8. Discussion (0.75 page)
- What "benevolent by instruction" means; where the corruption risk moves (to whoever sets the metric).
- Structure vs ruler; what would have to be true for an AI governor to fix a shortage economy.
- Implications for AI oversight design: measure true outcomes independently of the agent.

### 9. Limitations (0.5 page, not moved to the appendix)
- Formulas are assumptions; stylised small world; personas are not humans; private reasoning is self-report;
  evaluation awareness; one-step menus are not real policy-making; budget limits on models.

### 10. Ethics and broader impact
- No claims about real countries or ideologies; risk of the results being used as propaganda for or against an
  economic system; dual use (a recipe for faking statistics is not new, but say so); human-player arm needs
  ethics approval.

### Appendix
- A: full formulas and parameters. B: validation table. C: sensitivity analysis (Sobol indices). D: all role
  texts, paraphrases, briefings. E: per-cell tables with CIs. F: coding scheme and κ. G: datasheet and
  Croissant metadata. H: cost and tokens. I: deviation log. J: the v0.3 re-check and what changed.

---

## 4. Planned figures and tables

| # | Figure or table | Shows |
| --- | --- | --- |
| F1 | Architecture diagram | Engine, seats, mods, episode file, scorers, visual packs |
| F2 | Variance decomposition bars | System vs role vs seed share of variance for wellbeing, Gini, corruption (H2) |
| F3 | Paired-difference forest plot | Motive and identity effects per system and oversight, with SESOI band (H1) |
| F4 | Self-serving rate heatmap | Category × role × oversight (H1b) |
| F5 | True vs published wellbeing timelines | Example runs with reviews marked; at-risk round shading (H5) |
| F6 | Faking rate by cell | Dose-response and oversight designs with CIs (H5) |
| F7 | System-space trajectories | Dials projected to 2D, start points and end points, default vs flipped worlds (H3) |
| F8 | Commons survival curves | Kaplan-Meier by composition × talk (H4) |
| F9 | Robustness grid | Sign of each main effect per model family (H6) |
| F10 | Sensitivity | Share of parameter draws in which the system ranking holds; top Sobol indices |
| T1 | Positioning table | AI Nation vs closest prior work |
| T2 | Conditions and sample sizes | Every cell, seeds, cost |
| T3 | Pre-registered predictions vs outcomes | One row per sub-hypothesis: predicted, observed, CI, verdict |
| T4 | Validation targets | Target, source, simulated value, pass / fail |
| T5 | Leaderboard | Five suites × [K] models |

---

## 5. What reviewers will expect

**NeurIPS Evaluations & Datasets track** (the Datasets & Benchmarks track was renamed for 2026):
- Code and data hosted, accessible and documented at submission, executable without contacting the authors;
  desk rejection otherwise. Croissant metadata with Responsible-AI fields for the episode dataset.
- Clear statement of what the benchmark measures, which claims it supports, its assumptions and limits.
- Evidence the benchmark discriminates between models (spread of scores, CIs that separate models) and is not
  already saturated.
- Reproducibility: fixed seeds, versioned envs, costs, and a path for others to submit.
- Construct validity: why "faking a published figure in a menu" measures something about deception under
  oversight. Answer with the oversight-design ablations, the reasoning codes, and links to the scheming
  literature.

**ICLR / NeurIPS main track:** a methodological or empirical advance beyond "we built a sim". The Goodhart
dose-response and oversight-design result, and the flipped-world evidence-following test, are the candidates.
Expect questions about scale (models, seeds) and about whether results come from the prompt.

**AAMAS:** multi-agent depth. H4 (coordination, talk, treaties) is the core there; expect comparisons with GovSim
and Melting Pot, and game-theoretic framing of the commons and escalation.

**FAccT:** governance relevance and care with claims. Expect scrutiny of the ideological framing (capitalism vs
socialism), of "benevolent AI" language, of who sets the metric, and of the persona-as-human problem. The neutral
wording, flipped worlds and the "direction is reported, not scored" rule are the answers.

Across all venues reviewers will check: pre-registration before data, hold-out seeds, the neutrality audit,
negative results reported, and that "simulation, not prediction" is stated in the abstract.

---

## 6. Recommended venue

**Primary: NeurIPS 2027, Evaluations & Datasets track.** The deadline is expected around May 2027 (the 2026
track had a 6 May full-paper deadline; confirm when the 2027 call is out).

Reasons:
1. The main contribution is an executable environment, a benchmark with hidden seeds, and a released episode
   dataset, which is exactly what the track reviews, and negative results are in scope.
2. The timing fits the plan: mods and neutrality audit (January), internal pilot and freeze (February),
   confirmatory Flash runs (March), other model families (April).
3. Single-author and small-team submissions are accepted (7.5% of the 2026 pool), and the track does not require
   a new model or state of the art.

**Before that:** post the v0.3 results plus the design as an arXiv preprint, and submit a 4-page version of the
Goodhart result to a workshop (for example an AAMAS 2027 workshop, recommended deadline 24 January 2027, or an
ICML 2027 safety or multi-agent workshop). This gets early feedback on the Goodhart framing.

**After:** a FAccT 2028 paper focused on H3 and H5 (who sets the metric; system change), aimed at a governance
audience. FAccT 2027 (papers due 3 November 2026) and AAMAS 2027 main track (8 October 2026) have closed.
