# Branch `takeoff`: literature base

Checked 22 Dec 2026. Citation keys refer to `takeoff.bib`. A number appears here only if I saw it in an abstract, a paper I opened (PDF or HTML), or an official page. "Source" says where.

## The debate in one page

**Agreed (almost everyone).**
- Automation is a race between displacing labour and creating new tasks (acemoglu2018race, acemoglu2019automation). Displacement always lowers the labour share. New tasks raise it.
- Idea production has diminishing returns to research effort. Ideas get harder to find (bloom2020ideas: 18x more researchers than the early 1970s are needed to double chip density; abstract).
- If AI does research, a feedback loop exists. Whether it explodes depends on a ratio of elasticities (jones2026rsi, cunningham2026rsi, davidson2025quick).
- The distribution of AI ownership decides who gets the surplus. Compensation by taxes is possible in theory (korinek2017ai, abstract).

**Contested.**
1. *Does the loop explode?* Davidson & Houlden put about 60% on a software explosion that squeezes 3+ years of progress into 1 year (Forethought summary page). Cunningham et al. find the loops are "not currently strong enough" but strengthening (abstract). Tadepalli finds 49% of Monte Carlo draws explode, and the efficiency margin is on a knife-edge (abstract). Jones et al. (Anthropic Institute, 10 Dec 2026) find 69% of 216 grid cases pass AECI 300 by end 2028, and say the grid is not a probability. Ord says singular growth is harder than the economics papers imply and needs a generation time that goes to zero (abstract).
2. *Do compute limits bind?* Whitfill & Wu get compute and labour as substitutes in one specification and complements in the other (Table 1). Davidson & Houlden assume elasticity 1.
3. *Do weak links tame the growth explosion?* Jones & Tonetti say yes: with task elasticity 0.2, the explosion is delayed to about 2150 on historical patterns. Restrepo says wages converge to the opportunity cost of compute and the labour share goes to zero once everything bottleneck is automated (abstract). Korinek & Suh say it depends on the tail of task complexity (abstract).
4. *Do rulers still need workers?* Drago & Laine, Kulveit et al. and Bell & Korinek say a political feedback loop follows. The empirical resource-curse record is split: Ross finds oil exports go with authoritarian rule in 113 states 1971-97 (abstract). Haber & Menaldo find no such effect and in places a "resource blessing" (abstract). Mehlum et al. say institutions decide.
5. *Who should own AI?* Windfall clause, citizens' fund, public finance, predistribution, worker ownership. For citizen funds there is evidence. For worker ownership under automation I found no formal model (see Not verified).

## Models to build on

| # | Model | Mechanism or equation to reuse | Citation |
|---|---|---|---|
| 1 | Jones & Tonetti, task model with endogenous automation | Output is CES over tasks with sigma < 1 (weak links). Automation set grows with ideas. Gain from automating a share is finite unless sigma >= 1. | jones2026weak |
| 2 | Jones et al., RSI model | `dQ/Q = q R^lambda Q^-beta` (eq. 2). `R = F(Q K, L)` (eq. 4). Acceleration: `d ln g_Q / dt = lambda g_kappa + (lambda s_K - beta) g_Q` (eq. 6). Explosion iff `lambda s_K theta / beta > 1` (eq. 1). | jones2026rsi |
| 3 | Davidson & Houlden; Davidson compute-centric | Four parameters: speed-up f, returns r, distance to limits (OOMs), parallel-labour exponent p. Takeoff time = distance / speed. Explosion iff r times automated fraction > 1. | davidson2025quick, davidson2023compute |
| 4 | Acemoglu & Restrepo tasks | Displacement and reinstatement effects. Full automation if the rental rate of capital relative to the wage is low enough. | acemoglu2018race |
| 5 | Korinek & Suh; Restrepo | Wages in a full-automation limit: collapse (bounded task complexity) or rise (thick tail). Wage tends to the opportunity cost of compute. | korinek2024scenarios, restrepo2025missed |
| 6 | Wossnig ABM; Gabaix et al. | Wealth concentration from heterogeneous persistent returns; stock-flow-consistent agent model with a separable AI rent. | wossnig2026post, gabaix2016dynamics |

Political layer (no single model fits): Acemoglu & Robinson (2001) revolution threat that depends on the poor's opportunity cost (acemoglu2001political). Selectorate logic in bdm2003logic.

## Parameters

Elasticity `sigma` = 1/(1-rho). "assumption" means no source; always sweep.

| Parameter | Low | Default | High | Source and where | Contested? | Note |
|---|---|---|---|---|---|---|
| Task elasticity sigma (weak links) | 0.2 | 0.2 | 1.0 | jones2026weak: baseline 0.2, text p.17; cites 0.23 for software (Demirer et al. 2026, via that paper). High = assumption | Yes | sigma >= 1 gives infinite gain from partial automation. |
| Capital-labour elasticity (aggregate) | 0.3 | 0.5 | 0.9 | gechert2022capital: mean 0.9 raw, 0.3 corrected (abstract, 3,186 estimates, 121 studies). oberfield2021micro: 0.5-0.7 (search summary of Econometrica abstract). | Yes | Upper bound for sigma, per Jones-Tonetti. Piketty needs > 1; not checked. |
| Compute-labour elasticity in AI R&D | 0 | 1 | 2.6 | whitfill2025compute, Table 1: 2.583 (SE 0.341) baseline; -0.103 (SE 0.176) frontier-experiments. Robustness Tables A2-A6: 0.893 to 2.768 and -0.769 to 0.126. Default 1 is davidson2025quick's assumption. | Yes, hard | Negative estimate means "complements". Treat as sigma near 0. |
| Returns to research input lambda | 0.1 | 0.5 | 1.0 | jones2026rsi: lambda uniform on [0.1, 1]; examples at 0.5, footnote 1 and Fig. 11 notes | Yes | Same role as the "stepping on toes" exponent. |
| Ideas-harder exponent beta | assumption | from fit | assumption | jones2026rsi estimates beta = 0.75 lambda - c b0 (App. B) | Yes | Do not set alone. Use r = lambda/beta. |
| Returns to software R&D, r = lambda/beta | 0.8 | 2.4 | 7.2 | davidson2025quick publishes r_cog = r x alpha, log-uniform 0.4-3.6, median 1.2, at alpha = 0.5 (Forethought page). Our s already plays the part of alpha, so r = r_cog / 0.5. Version 0.1 of this file missed that and applied the discount twice. Chess r = 0.825 (SE 0.15): erdil2024idea Table 4. TFP aggregate r about 0.25-0.32: erdil2024idea sec. 5.1. | Yes, central | Explosion needs r x automated share > 1. |
| Parallel-labour exponent p | 0.15 | 0.3 | 0.6 | davidson2025quick: log-uniform, median 0.3 (lambda=0.6, alpha=0.5) | Yes | |
| Initial speed-up f from automating AI R&D | 2 | 8 | 32 | davidson2025quick, log-uniform | Yes | |
| Distance to effective limit (OOMs) | 6 | 11 | 16 | davidson2025quick, uniform | Yes, most uncertain per authors | |
| Compute elasticity s_K (share of research input from compute) | 0.5 | 0.75 | 0.9 | jones2026rsi: starting values 0.5, 0.75, 0.9 | Yes | Rises with capability in their "rising" case. |
| Growth of research inputs g_kappa (log per year) | 0.7 | 1.1 | 1.6 | jones2026rsi sec. 3.2: compute grows about 5x a year and researchers about 2x, so g_kappa lies between 0.7 and 1.6 | Moderate | Both inputs together, not compute alone. |
| Compute depreciation | assumption | 30%/yr | assumption | erdil2025gate (arXiv html, "about 30% per year") | Low | |
| Effective-FLOP gap from 20%-AI to AGI | assumption | about 10,000x | assumption | davidson2023compute (AF post, as fetched) | Yes | |
| Capital-task vs labour-task productivity growth gap | assumption | 4.9 pp/yr | assumption | jones2026weak, conclusion (US private business) | Moderate | Capital share 0.35, labour 0.65 (average 1950-2023, same paper). |
| Labour supply response to universal dividend | 0 | 0 on employment; +1.8 pp part-time | assumption | jones2022alaska (NBER abstract): no employment effect, part-time +1.8 pp (17%) | Moderate | Alaska is small and the dividend is modest. Do not extrapolate to a full income. |
| Policy leverage of labour share (voice feedback) | 0 | assumption | 1 | no source for a number | Yes | Ross, Haber-Menaldo and Mehlum disagree on sign and size. Sweep. |
| Return gap r - g | assumption | assumption | assumption | piketty2014capital supports the mechanism only | Yes | One secondary source gave 3.5-4.5% pre-20th century. Not confirmed. |
| Windfall levy rate / threshold | assumption | assumption | assumption | okeefe2020windfall gives the design, no number in abstract | Yes | |

## Known results to reproduce

1. **Weak-link gain (exact).** With task elasticity 0.5, automating a third of GDP "infinitely" raises GDP by 50% (1/(1-1/3)). With 0.2, the gain is 11%. Source: jones2026weak, sec. 2 text. Test the CES block against both.
2. **No-automation limit.** If s_K = 0, `g_Q` settles at `lambda g_kappa / beta`. Source: jones2026rsi, after eq. 6.
3. **Explosion boundary.** Growth explodes iff `lambda s_K / beta > 1` in the long run, i.e. `lambda > beta` when s_K tends to 1. Source: jones2026rsi eq. 12. Cross-check: `r_S f_S > 1` (davidson2025quick via jones2026rsi footnote 6).
4. **Davidson-Houlden distribution.** With their priors, P(3+ years of progress in 1 year) about 60% (57% Monte Carlo), P(10+ years in 1 year) about 20% (18%). Source: Forethought page. Use as a test of the sampler, not as truth.
5. **Compute-labour bottleneck.** With sigma < 1, more AI labour cannot lift progress beyond a compute-set ceiling. Source: whitfill2025compute (model); sign contested.
6. **Labour share in the full-automation limit.** Tends to zero, wages tend to the opportunity cost of compute, output is linear in compute and labour. Source: restrepo2025missed abstract. Under sigma = 0.2 it should instead fall only as the last tasks go (jones2026weak). Our model must reproduce both under the matching assumptions.
7. **Static automation.** Automation lowers employment and labour share. New tasks do the reverse. Source: acemoglu2018race abstract.
8. **Generation time.** Singular growth needs generation time tending to zero. Source: ord2026dynamics abstract.
9. **Both margins needed.** A software-only explosion needs both capability and efficiency margins to improve. Source: tadepalli2026efficiency abstract.
10. **Alaska.** A universal permanent dividend has no employment effect and +1.8 pp part-time. Source: jones2022alaska.

## Closest prior work and the gap

Blunt version: the *economics of takeoff* is crowded and moving fast. Building a new RSI or automation model gives no novelty. Reuse jones2026rsi and jones2026weak.

- **Agent-based, automation and ownership.** wossnig2026post is an agent-based stock-flow-consistent model with nested CES, persistent heterogeneous returns to wealth, taxes and capital mobility. It asks which fiscal instrument reaches the AI rent. **This removes novelty for "an ABM of AI, wealth concentration and taxes".** It uses rule agents and has no political feedback or LLM seats (abstract).
- **Ownership share as the welfare variable.** sharma2026growth shows welfare depends on the human ownership share (theory, no simulation).
- **LLM agents.** hu2026wage is a hybrid rule/LLM wage simulation calibrated to China, with education-subsidy policies. chiu2025aiwork simulates LLM gig workers. Neither covers ownership or voice. hadfield2025economy is a survey chapter.
- **Political feedback.** drago2025curse, kulveit2025gradual and bell2023peril are verbal arguments. sahoo2026myopia has a coupled-dynamics simulation of policy myopia (abstract), not an ownership model.
- **Public finance.** korinek2026public gives optimal-tax results, no simulation.

**The gap.** I found no work that (a) varies who owns the AI, (b) lets a capability dose change how much people matter to policy, and (c) has LLM agents make the governance choices, scored against a rule or equilibrium benchmark. Part (b) is the thinnest in the literature. Hedge: arXiv 2026 volume is high and my search was not exhaustive.

## What this changes in our design

Corrections to DESIGN_BRIEF section 4.1 for `takeoff`:

1. **Replace "AI labour enters n_j through a CES" with a task model.** Use sigma across tasks below 1, and an automation share that grows with capability. Capital-labour elasticity should fall out of it, not be set.
2. **Use the idea function `Q' / Q = q R^lambda Q^-beta`, `R = F(QK, L)`.** Parametrise by lambda, beta (or r), s_K, theta. Report the feedback ratio `lambda s_K theta / beta` for every run.
3. **Add a compute-labour elasticity** with range 0 to 2.6 and treat it as a top-3 crux.
4. **Capability dose = (s_K0, r)**, and the primary takeoff outcome = time from 20% to 100% of tasks automated (Davidson's metric).
5. **Time step.** Generation time matters (Ord). Use a step finer than the generation time, or the explosion will be hidden or invented.
6. **Fixed vs growing compute**: model compute as stock with depreciation, not a free input.
7. **Ownership block**: persistent heterogeneous returns (Gabaix, Wossnig), an AI-rent channel separate from the capital return, a citizen fund paying an equal dividend, a windfall levy with a threshold and a commitment date.
8. **Voice**: make policy leverage a function of labour share, and make its strength conditional on an institution variable (grabber vs producer friendly). Do not hard-code a resource curse. Add a revolution-threat term (acemoglu2001political) and a repression term (Ross's second channel).
9. **Worker-ownership hypothesis**: no formal literature found. Label it as a new mechanism with an assumption-based insider rule, not a literature result.
10. **Frictionless test**: with sigma = 1, no commitment problem and no voice link, all ownership regimes tie on total output. Only EDE consumption differs through distribution.

## Hypotheses worth pre-registering

**H1. Citizen fund beats concentrated ownership on EDE consumption once automated task share passes a threshold, even with the worst Alaska-type labour-supply response.** Literature direction: yes (korinek2017ai, korinek2026public, jones2022alaska). Opposite is reasonable: a fund needs a state that still answers to citizens, and drago2025curse says that state weakens.

**H2. Worker ownership beats concentrated ownership before automation and loses to citizen ownership after.** Direction: from the brief and the logic that a job-tied stake vanishes. Opposite is reasonable: worker-owners can vote to hold the capital they accumulate, and co-ops may keep employment (bonin2013cooperation; perotin2016worker is already in refs.bib). No formal source either way.

**H3. Policy responsiveness to the bottom half falls as the labour share falls, only where institutions are "grabber friendly".** Direction: bell2023peril, kulveit2025gradual, mehlum2006institutions. Opposite: haber2011resources find no resource-curse effect.

**H4. Faster takeoff (higher r) makes ex-ante commitments (windfall clause, fund) beat ex-post redistribution.** Direction: okeefe2020windfall's logic. Opposite: very large rents make ex-post taxation cheap (korinek2017ai).

**H5. With weak links (sigma = 0.2), labour share stays above its start-of-automation half until automated share is above a high threshold; with sigma >= 1 it does not.** Direction: jones2026weak. Opposite: restrepo2025missed, where the share goes to zero.

## Not verified

- Davidson, Halperin, Houlden & Korinek (Oct 2026, "When Does Automating AI Research Produce Explosive Growth?"): cited in jones2026rsi as an unpublished manuscript. No record found.
- Garicano & Imas 2026 (Substack) and the AI Futures Project model (Lifland et al. 2026): cited in jones2026rsi, not opened.
- Demirer, Musolff & Yang (2026) sigma = 0.23 for software, and Young (2025) 0.4-0.5: seen only as cited in jones2026weak.
- Oberfield & Raval 0.5-0.7: from a search summary of the Econometrica page, not the paper. The 0.7 figure belongs to the working paper.
- GATE parameter tables (Appendix D) and the "2-20x growth" headline: not read. I saw only the structure and a few values.
- Davidson 2023 numbers (about 50% under 3 years from 20% to 100%): from the Alignment Forum repost of the report, not the original PDF. Returns to software R&D in computer vision (about 1.4): secondary source only. Not used in tables.
- Korinek & Suh abstract was read in full only in part (truncated). No numbers used.
- Piketty r - g 3.5-4.5% pre-20th century: secondary (a New York Fed blog snippet).
- Gabaix et al.: abstract read via a search summary only; no numbers used.
- Hacker (2011) original "predistribution"; I cite the 2013 chapter record only.
- Ward (1958) insider mechanism ("members limit hiring to protect income per member"): from memory, record opened but text not read. Do not quote.
- Worker ownership and automation: only a University of Minnesota workshop deck and a ZEW works-council robots paper (DP 25-005) surfaced in search. Neither opened. They are not in the bib.
- Ackerman & Alstott "stakeholder society" (universal basic capital): record seen, content not.
- Jones & Tonetti was cited by Jones (2026 JEP essay) as forthcoming; I read the Nov 2026 v1.0 PDF directly. The "2025 Jones & Tonetti" in the task does not exist in what I found.
