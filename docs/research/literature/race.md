# Branch `race`: literature base

Checked 22 December 2026. Every source below was opened as an arXiv, Crossref, publisher, PDF or RePEc record. Keys point to `race.bib`. Keys `rivera2024escalation`, `fearon1995rationalist`, `richardson1960arms` are in `docs/paper/refs.bib` and were not re-checked.
Numbers are quoted only where I saw them; the place is given. "Not verified" at the end lists what I saw but could not open.

## The debate in one page

**Agreed.**
- A race has a shared downside. Each actor gains from being first and pays part of the disaster cost whoever causes it (armstrong2016racing, stafford2022safety, han2020regulate).
- Mutual restraint is an equilibrium only when the shared hazard is large relative to the prize (fudenberg2026pacing Theorem 1; han2020regulate zones).
- Verification is a precondition of any deal. The nuclear record suggests the AI case is manageable if hardware tools are built first (baker2023nuclear abstract; baker2025verifying abstract).

**Contested.**
1. *Does information help?* Armstrong et al. find that more information about rivals' capabilities raises risk, and that no information is safest (their abstract, section 3.3). Emery-Xu et al. find two opposing effects: rivals learn they are far apart and compete less, or close and cut safety. Public information is generally less risky than private, except in highly decisive races (emeryxu2023uncertainty abstract). Fudenberg and Koh argue that transparency about internal capabilities makes pacing easier to sustain (fudenberg2026pacing abstract; fudenberg2026ruin abstract).
2. *Is a close race safer?* Stafford et al. say a tie is safer than a gap when enmity is high and the laggard's cheap technology is good enough, because a laggard gambles. Armstrong et al. say more teams and more enmity raise risk. Both can hold; they work through different channels.
3. *Does more safety research reduce risk?* Stafford et al. show risk compensation can make safety improvements self-defeating below a safety level. Jensen et al. show that subsidising a somewhat more safety-conscious agent can lower safety (jensen2023industrial abstract).
4. *Does competition itself matter?* Bueno de Mesquita et al. say more firms means more weight on speed and more doom risk, and a resource-size threshold flips the sign of the effect of resources on risk (buenodemesquita2026agi abstract, via RePEc). Fudenberg and Koh show that even two profit-maximising firms can pace without a government, if the hazard is high enough.
5. *Regulation or voluntary commitment?* Han et al. find regulation can backfire in the "innovation" zone and that binding voluntary pledges with sanctions do well in a short-term race (han2022voluntary abstract). Askell et al. argue the cooperation problem among firms is real and gives factors that favour cooperation (askell2019cooperation abstract).
6. *Can a pause be verified and last?* The hardwired-pause group says a pause of a decade or more is feasible if four conditions hold (fithian2026hardwired exec summary). MIRI proposes FLOP thresholds plus chip tracking (scher2025international). Hendrycks et al. propose deterrence by sabotage (MAIM) instead of a treaty (hendrycks2025superintelligence abstract). Critics say MAIM has unclear red lines and a doubtful threat (LessWrong posts, search summary only; see Not verified). Its authors replied in a September 2025 essay (same).
7. *Open weights.* Open models lag the closed frontier by about four months (epoch2026openclosed). Whether that lowers racing incentives (a laggard's catch-up is cheap) or raises risk (more actors, less control) is unsettled; Mladenovic et al. model open-sourcing as a choice in a winner-take-all race (mladenovic2026open abstract).
8. *How big is the risk?* In Grace et al. (2023 survey, 2,778 authors), the median probability of an "extremely bad" outcome was 5% and the mean 9% (section 4.2). Median extinction or severe disempowerment was 5% (mean 16.2%) on one wording and 10% (mean 19.4%) on another (Table 2). Critics call the survey alarmist (search summary only).

## Models to build on

| # | Model | Mechanism to reuse | Citation |
|---|---|---|---|
| M1 | Armstrong-Bostrom-Shulman | n teams; capability c ~ U[0, mu]; score c - s; winner builds; disaster w.p. 1 - s of the winner; loser utility 1 - e. No-information symmetric equilibrium s = mu/(e n) if mu < e n, else s = 1. Risk = 1 - mu/(e n) if mu < e n, else 0. | armstrong2016racing, sections 2.1-3.4 of the FHI report |
| M2 | Stafford-Trager-Dafoe | Dynamic race with knowledge levels; each period choose wait, partial or full implementation. Payoffs: disaster -1 for both; no disaster: winner 0, loser -e, 0 < e < 1; no one implements: -q, 0 < q < e. Laggard gambles; tie can be safer; risk compensation. | stafford2022safety, p. 13 (payoffs), Propositions 1-2 |
| M3 | Fudenberg-Koh | Continuous time. Speeds a_i in [0,1]. Frontier A = max. Safety X rises at g. Gap D = A - X. Hazard lambda(D) = 0 if D <= 0, else lambda0 + phi(D), phi concave. Flow payoff exp(alpha A_i - beta A_j), alpha > beta > 0, r > alpha - beta. Racing-only if lambda_eff < (1-g)(alpha-beta); both if between; pacing-only if lambda_eff > (1-g)alpha. Hidden capability with deployment lag L. | fudenberg2026pacing, section 2 and Theorem 1; section 3 for lag |
| M4 | Han et al. evolutionary race | Strategies AS, AU, CS. Per-round matrix (Eq. 3): SAFE vs SAFE -c + b/2; SAFE vs UNSAFE -c + (1-p_fo) b/(s+1) + p_fo b; UNSAFE vs SAFE (1-p_fo) s b/(s+1); UNSAFE vs UNSAFE (1-p_fo^2) b/2. Prize B/W, setback p_r. Zones by p_r vs 1 - 1/s and 1 - 1/(3s). p_fo is a detection rate. | han2020regulate (read via the arXiv v1 text); han2022voluntary adds commitments |
| M5 | Inspection game | Inspector with limited inspections vs a violator; equilibrium detection probability is set by inspection effort, false-alarm cost and the violator's gain. Use for the verifier seat. | avenhaus1996inspection; avenhaus2002inspection (record only) |
| M6 | Baliga-Sjostrom | Arms race arises with probability 1 under private types; cheap talk can bring it near zero when dominant-strategy types are rare. Use for the negotiation seat. | baliga2004arms |

M3 is the best benchmark for a repeated speed choice because it gives Markov-perfect equilibria with a sharp parameter map. M1/M2 give closed forms for static and two-state checks. M4 is the shortest path to a population-level check.

## Parameters

"Assumption" means no source; sweep it always. Treat every row marked "yes" as a sweep, not a point.

| parameter | low | default | high | source and where | contested? | note |
|---|---|---|---|---|---|---|
| n (actors) | 2 | 2 | 5 | armstrong2016racing figures use 2 and 5 teams; pham2026humans tests 2-5 players | yes | More actors raises risk in M1 (no/public info). |
| enmity e (loser payoff -e, or 1-e) | 0.3 | 0.6 | 1.0 | stafford2022safety Figures 1-2 use 0.3 and 0.6, with e < 1 as a scope condition; armstrong2016racing Figures 1-2 use 1 and 0.5 | yes | Different scales (M2: loss; M1: utility 1-e). Convert before comparing. |
| stall payoff q | 0 | 0.5 e | e | stafford2022safety p. 13: 0 < q < e | no | Only the ordering is sourced. |
| capability weight mu (M1) | assumption | assumption | assumption | armstrong2016racing: regime boundary at mu = e n | yes | Sweep around e n. |
| safety speed g | 0.25 | 0.5 | 0.9 | fudenberg2026pacing: g in (0,1); example g = 1/2 | yes | Racing equilibrium survives as g -> 1 (their Proposition 1 text). |
| flow payoff alpha, beta, discount r | 2, 1, 3 | 2, 1, 3 | any with alpha > beta, r > alpha - beta | fudenberg2026pacing example, footnote 11 | no | Gives cutoffs 0.5 and 1.0 at g = 1/2. |
| effective hazard lambda_eff | 0.3 | 0.9 | 2.0 | example in fudenberg2026pacing footnote 11 gives 0.9 (linear risk slope kappa ~ 6.4124) | yes | Low = racing only; high = pacing only. Real value unknown. |
| deployment lag L | 0 | assumption | assumption | fudenberg2026pacing section 3 | yes | Longer L makes pacing harder to sustain. |
| M4: c, b, B, beta_Fermi, Z | 1, 4, 10^4, 0.1, 100 | same | same | han2020regulate Figures 1-3 | no | Model units. |
| M4: speed advantage s | 1.5 | 1.5 | assumption | han2020regulate Figures | yes | Zone boundaries 0.78 and 0.33 at s = 1.5 (computed from Eqs. 1-2). |
| M4: setback risk p_r | 0.4 | 0.6 | 0.9 | han2020regulate Figures 1-3 | yes | |
| M4: detection per round p_fo | 0.1 | 0.5 | 1.0 | han2020regulate Figures 1-2 | yes | p_fo = 1 means full monitoring. |
| M4: rounds to supremacy W | 100 | 100 | 10^6 | han2020regulate Figures 2-3 | yes | Short vs long race flips the right policy. |
| Open-vs-closed lag (months) | 3 | 4 | 6 | epoch2026openclosed: average 4 months, 8 ECI points since Jan 2026 (page text). 3 and 6 months are from search summaries of Epoch, not opened | yes | Domain gaps differ (cyber 4-7 months per UK AISI, search summary only). |
| Algorithmic training-efficiency drift | 10x / 5 yr | 10x / 5 yr | 100x / decade | fithian2026hardwired exec summary | yes | The pause holds up to about one extra order of magnitude if two conditions are met. |
| Frontier compute growth | assumption | 10x / 18 months | assumption | fithian2026hardwired exec summary (stated there as historical) | no | |
| Treaty compute thresholds | - | 10^22 monitored, 10^24 prohibited FLOP | - | scher2025international section 4 | yes | Also: chip concentration cap 16 H100-equivalents outside monitored sites. |
| Covert share of compute for RL | 5% | assumption | assumption | attributed to Clymer (March 2026): 95% inference + 5% covert gives little slowdown | yes | Primary source not opened. |
| Breakout time (nuclear analogue) | - | about 12 months | - | JCPOA stated limit, per Arms Control Association search summary (not opened) | yes | AI breakout time: assumption. Derive from capability and chip stock. |
| Catastrophe probability | 5% | 9% | 16% (extinction Q1 mean) | grace2024thousands section 4.2, Table 2 | yes | Medians 5% and 10%; means 9%-19.4%. Do not use as a forecast. |

## Known results to reproduce

1. **M1 no-information equilibrium.** s = mu/(e n) for mu < e n, else 1. Risk = 1 - mu/(e n). Test: risk is zero at mu >= e n; rises with e and n (armstrong2016racing section 2.1 and 3.4).
2. **M1 information ordering.** No information safest; for e = 1 private information is safer than public; for low mu and low e public can beat private; private risk scales as 1/mu^n, public as 1/mu (section 3.3). Test as ordering only.
3. **M3 Theorem 1.** With alpha = 2, beta = 1, r = 3, g = 1/2 the cutoffs are 0.5 and 1.0. Below 0.5 both firms at full speed is an MPE and no MPE outcome paces forever from a tie. Between 0.5 and 1.0 both profiles are MPEs. Above 1.0 the pacing profile is an MPE and "global racing" is not. Test fixture: lambda_eff = 0.9 gives both (footnote 11). Under constant risk the cutoffs fall with g and do not depend on r (section 3.3).
   **How to read part (c)** (re-read in full on 22 December 2026). Global racing means speed 1 at EVERY state (Definition 3). It fails above 1.0 because "a leader can gain by unilaterally pacing briefly before resuming racing" (p. 16). That is about a firm that is ahead. Two firms that are level are another matter: if one slows down, the other still sets the frontier, so the danger stays. The short abstract ("only pacing survives") hides this difference. Our half-year solver gives both: a leader stops going full speed at 1.00, level labs race up to about 2.0 in the same world with short periods. So the solver and the theorem agree.
4. **M3 lag result, Proposition 4 (section 3.5).** A step is seen by the rival only after a lag L. If lambda_eff >= (1-g)(alpha-beta) and the highest hazard is below (1-g)alpha, joint pacing is a Nash equilibrium outcome if and only if L <= L*, where L* solves B(L*) = P(0). Above the upper cutoff pacing lasts at every lag, below the lower one at none. For constant hazard L* has a closed form (our working, `theory.dealWait` with no fine), and it matches their equation: 0.0417, 0.0876, 0.1972, 0.3491, 0.6088 and 0.8723 years at a hazard of 0.55, 0.6, 0.7, 0.8, 0.9 and 0.95. They also say that an outside evaluator who looks inside the firms shortens the lag. **So "a late result can sink a deal" is their result, not ours.**
   **Proposition 1.** Faster safety progress, higher risk and more patience favour pacing. So AI that speeds up the checks works against AI that speeds up a cheater.
5. **M2 qualitative.** A tie is safer than a gap iff enmity and low-tech performance are high enough (Proposition 2); risk compensation can raise risk at low safety levels. Test on a grid, not a number.
6. **M4 zones at s = 1.5.** Compliance if p_r > 0.778; dilemma between 0.333 and 0.778; innovation below 0.333 (Eqs. 1-2). Early prize regime: regulation backfires outside the dilemma zone.
7. **Jensen et al.** In symmetric scenarios a compute price rise is safety-promoting iff performance scales faster than safety; a large enough subsidy to one agent makes disaster arbitrarily unlikely (abstract).
8. **Human behaviour.** Unsafe play rises after the opponent plays unsafe, falls when ahead, rises when behind; the preregistered effect of the maximum risk level (10%, 60%, 90%) was not supported (domingos2026falling abstract).

## Closest prior work and the gap

**What exists with LLM agents.** Rivera et al. 2024 (five LLMs, wargame): all showed escalation, arms-race dynamics, rare nuclear use (abstract). Payne 2026: GPT-5.2, Claude Sonnet 4 and Gemini 3 Flash in a nuclear crisis; threats provoked counter-escalation more often than compliance; high mutual credibility accelerated conflict; no model chose accommodation (abstract). Payne and Alloui-Cros 2025: iterated prisoner's dilemma tournaments with about 32,000 rationales; Gemini ruthless, OpenAI cooperative and exploited, Claude most forgiving (abstract). Lamparth et al. 2024: LLMs agree with experts on about half of 21 actions and produce unrealistically harmonious dialogue (search summary). Balabanova et al. 2025 combine evolutionary game theory with LLM simulation for AI governance (abstract).

**What is already done.** Pham et al. 2026 already run LLM agents in a Han-style idealised AI race with 2-5 players, a rule audit gate, an evolutionary benchmark and human data, across seven endpoints. A plain "do LLMs race in an AI race game" study is not new. Fudenberg and Koh already give the equilibrium benchmark for speed choice with a hazard and a safety frontier, and Bueno de Mesquita et al. cover market-structure effects. Open weights are an active theory topic (Mladenovic et al.).

**Corrected on 22 December 2026.** An earlier version of the `race` branch listed late results as new. They are in Fudenberg and Koh, Proposition 4. What we add to their game is a chance of being found together with a wait, false alarms, a fine, a lead that cannot be undone, and AI help for builders and checkers.

**The gap.** I found no LLM study with (a) a treaty plus an inspection or verification seat, (b) a breakout time set by capability and chip stock, (c) open-weight diffusion as a state variable, and (d) a benchmark from M3 or M5. I searched arXiv, OpenAlex and the web with a handful of queries, not exhaustively. Say "I found none" in the paper, not "none exist".

**Added later on 22 December 2026: two stories and a RAND model.**
- *AI 2027* (kokotajlo2025ai2027) gives a speed-up of AI research for each date: 1.5x, 3x, 4x, 10x, 25x and 50x for algorithms. No date for how long a break of a treaty would stay hidden is given. It asks "How could such an agreement be monitored and enforced?"
- *AI 2040: Plan A* (larsen2026ai2040) guesses the chance that a hidden project is found: within 3 years from 0.20 (one site of 10 MW) to 0.85 (100 sites of 1,000 MW), within 10 years from 0.26 to 0.90. "highly speculative" in their words. Their median hidden project has 24 times less compute than the leading lab uses for research, and a tenth of the compute makes a hidden project take "over 6x as long". They put the chance that the deal declines within 5 years at 37%. We have no such political decline in our model.
- Sytsma and Moon (sytsma2026rivals) have a two-stage game with cheating in secret. "Verification loses force as AGI arrival appears imminent." So the direction of our clock result is theirs. We have read the web page only.
- `story.js` puts these numbers into our world. A critique of the timeline model behind AI 2027 (titotal, LessWrong, June 2025) does not touch this use, because we take the speeds as a story and make no claim about dates.

## What this changes in our design

Corrections to DESIGN_BRIEF section 4.2:
1. **Risk depends on the gap, not on speed.** Replace "risk rises with speed and capability and falls with safety work and calendar time" with M3: hazard lambda(A - X), where X is a safety frontier that rises at g. Risk persists during a pause if capability stays above X.
2. **Use the frontier (max), not own capability,** for hazard. Own capability sets profit.
3. **Add enmity e with e < 1,** and a stalling payoff q < e (M2). Without it "disaster hits everyone" has no tension.
4. **Add leader and laggard states.** Laggards gamble; ties can be safer. Track the capability gap.
5. **Treat verification as information.** A treaty reveals capability. Armstrong and Emery-Xu disagree on the sign, so make the information regime (none, private, public) a factor, not an assumption.
6. **Replace the "closed form for detection rate" with a derived condition and label it ours.** Using Han's per-round detection p_fo: a cheater undetected for T rounds has probability (1 - p_fo)^T. A treaty is self-enforcing roughly when the expected loss from detection and sanction exceeds the gain from T rounds of lead, where T is the breakout time. This is our derivation, not a cited theorem; test it against M5.
7. **Make breakout time a computed variable** from chip stock, hidden compute share and efficiency drift (10x per 5 years), not a constant. A static FLOP cap erodes with efficiency drift (fithian2026hardwired).
8. **Open weights as a diffusion term** with lag 3-6 months. State the sign as unknown: it can lower laggard desperation, or raise n and reduce control.
9. **Add a deployment lag L** (hidden vs public capability) from M3.
10. **Equilibrium benchmark.** Use the M3 MPE map, and report LLM choices by region (racing-only, both, and above the upper cutoff, where only a leader is sure to slow down). The "both" region needs an equilibrium selection rule.
11. **Audit gate.** Copy Pham et al.: test rule recall, state tracking, payoff arithmetic and equivalent re-wording before reading behaviour.
12. **Neutral words (principle H).** Say "two developers", "shared hazard", "inspector"; no country names, no "arms race".

## Hypotheses worth pre-registering

**H1. Detection speed beats detection probability.** Treaty compliance is higher when verification delay is below breakout time, even at equal per-round detection probability. Predicted by M4 and the derivation above. Opposite is reasonable because Payne 2026 found that credibility can accelerate conflict, and LLMs may defect regardless of the numbers.

**H2. Laggards cut corners.** The trailing developer chooses higher speed than a leader, controlling for payoffs (M2; domingos2026falling for humans). Opposite is reasonable: LLMs in the idealised race show model-specific, not uniform, responses to race position (pham2026humans), and LLMs may be more cooperative than humans (Payne and Alloui-Cros on some model families).

**H3. In the multiple-equilibrium region LLMs pace more often than racing equilibrium predicts.** Region 0.5 <= lambda_eff <= 1.0 in the default fixture. Reason: LLM agents given the hazard in words may over-weight the disaster. Opposite is reasonable: Payne 2026 found no accommodation and rapid escalation.

**H4. Public capability information raises risk at high decisiveness and lowers it at low enmity.** Armstrong predicts higher risk with any information; Emery-Xu predict the sign flips with decisiveness. Pre-register the interaction, not a main effect. Someone could expect lower risk throughout from Fudenberg-Koh's transparency result.

**H5. Faster open-weight diffusion lowers risk when enmity is high and raises it when n is large.** Reasoning: ties are safer at high enmity (M2); more actors raise risk (M1). Opposite is reasonable because diffusion also erodes treaty verifiability.

## Not verified

- Cave and OhEigeartaigh 2018: Crossref bibliographic record only; abstract not read.
- Stafford et al.: only the November 2022 draft ("Preliminary. Please do not cite") was read; its title differs from the GovAI page title. Check the final version before citing numbers.
- Emery-Xu et al. and Jensen et al.: abstracts only; no figures or tables read.
- Schelling 1960: Open Library and RAND P-1342 records only. Avenhaus et al. Handbook chapter: record seen via search, not opened. Baliga and Sjostrom: abstract via a RePEc search snippet.
- Han et al. 2021 PLoS ONE and Cimpeanu et al. 2022 (OpenAlex listing only). Bova et al. journal version not opened.
- Epoch: the 4-month figure was read on the Epoch page; the earlier 3-month and the strict 6-month figures come from a search summary. UK AISI 4-7 months (cyber) and Raschka's 8-10 months are also search summaries.
- Hardwired pause: only the executive summary and abstract pages were read, not the full paper or its date.
- MIRI treaty: section 4 thresholds read; post-training threshold, inspection rates, penalties and withdrawal notice not read (excerpt cut at 100k characters). Appendix D staged consolidation (Day 1 above 10,000 H100-equivalents, Day 10 above 1,000, Day 100 above 100, Year 2 all) seen only as table-of-contents headings.
- MAIM critiques (LessWrong posts, RAND commentary, the Hendrycks-Khoja reply): search summaries only. No peer-reviewed critique found.
- Lamparth et al.: search summary; participant count differs between sources (107 vs 214).
- Grace et al.: abstract range 37.8%-51.4% vs section 4.3 range 41.2%-51.4% disagree in the page text I read. SA critique of the survey: search summary only.
- Clymer's 95/5 estimate: primary source not opened.
- Fudenberg and Koh "Racing to Ruin": abstract only. Armstrong figure values of mu: not extracted.
