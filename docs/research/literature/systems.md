# Literature base: `systems` branch

Compiled 22 Dec 2026. Every source was opened as a real record (Crossref, OpenAlex, arXiv page, SSRN/NBER/RePEc page, or the PDF). Keys refer to `systems.bib`, or to `docs/paper/refs.bib` when marked (refs). A number appears only where I saw it; the place is given.

## The debate in one page

**Agreed.**
- Plants differ a lot in productivity, and gaps in marginal products cost aggregate TFP. A model with span of control (decreasing returns at the plant) and distortions gives large losses (Restuccia and Rogerson 2008: 30 to 50 percent, abstract).
- Planned economies had weak growth after controlling for inputs. Easterly and Fischer (1995, abstract): Soviet growth 1960-89 was "the worst in the world" after controls, with falling marginal product of capital and roughly constant TFP growth.
- When prices were opened at transition, most East German firms could not cover costs: firms with 8 percent of the labour force were viable (Akerlof et al. 1991, abstract).
- Soft budgets weaken price response and efficiency (Kornai 1986, in refs; Kornai, Maskin, Roland 2003). Decentralised credit can add discipline but over-weights short-term returns (Dewatripont and Maskin 1995, abstract).
- Taxable income responds to tax rates, mostly through timing and avoidance, not real effort (Saez, Slemrod, Giertz 2012, conclusion).

**Contested.**
- *How much of measured dispersion is true misallocation.* Hsieh and Klenow (2009) find TFP gains of 86 to 115 percent in China and 100 to 128 percent in India from equalising TFPR (Table 4), and the same exercise gives 31 to 43 percent for the US. Bils, Klenow, Ruane (2021, abstract) say measurement error cuts the potential gain by 20 percent in India and 60 percent in the US. Haltiwanger, Kulick, Syverson (2018, abstract) say the method confuses demand shifts with distortions. Both are real criticisms. Neither shows that distortions are zero.
- *Worker ownership.* Doucouliagos (1995, abstract; 43 studies) finds positive links with productivity for profit sharing, worker ownership and participation, and a negative link for mandated codetermination. O'Boyle et al. (2016, abstract; 102 samples, 56,984 firms) find a small positive effect with little sign of publication bias. Fakhfakh et al. (2012) find French co-ops as productive or more. Jäger et al. (2019, 2021) find zero or small effects of board codetermination. Theory (Furubotn and Pejovich 1973) predicts underinvestment. I found no study in this set that shows an underinvestment penalty. Selection into ownership form is the usual objection.
- *Markups.* De Loecker et al. (2020, abstract): aggregate markup 21 percent above marginal cost in 1980, 61 percent "now". Basu (2019, abstract): methods "cannot determine whether markups have been stable or whether they have risen modestly".
- *Innovation under systems.* Kornai (2010, abstract) argues capitalism gives strong dynamism incentives and that socialist systems produced mainly military novelty. Acemoglu, Robinson, Verdier (2017, abstract) argue inequality raises entrepreneurial effort and that "cuddly" countries free-ride on "cutthroat" leaders. I did not find a verified direct critique of ARV in this pass.
- *Politics.* Shleifer and Vishny (1994) model politicians extracting subsidies and bribes from public firms. Gilens and Page (2014, abstract; 1,779 issues) find economic elites and business groups have independent influence and average citizens little. Enns (2015) and Gilens's reply (2015) dispute the inference. Bardhan and Roemer (refs) argue market socialism can be made workable; Roemer (1994, refs) gives a design.
- *Does AI weaken the knowledge argument?* Brynjolfsson and Hitzig (2025): AI makes local knowledge more alienable and raises processing capacity, so the best place for decisions can move toward headquarters. Zou (2025, abstract), Boettke and Candela (2023), Martinelli (2024, abstract) say the problem remains: knowledge is tacit and produced by market action, and planners face truthful revelation and metric gaming. Gmeiner and Harper (2022) say AI turns socialism into a public-choice problem. Simulation work splits: a synthetic benchmark finds the planner wins (Salguero 2026, with design choices the author says favour the planner); an LLM labour-market paper finds markets beat an LLM planner when costs are private (Liu et al. 2026).

## Models to build on

1. **Hsieh and Klenow 2009 (hsieh2009misallocation).** Aggregate output is a Cobb-Douglas of industries, each a CES (elasticity sigma) of plants; plant output is A_si K^a L^(1-a). Wedges on output (tau_Y) and capital (tau_K) give TFPR_si proportional to (1+tau_K)^a / (1-tau_Y). Gain from equalising TFPR: Y/Y_eff = prod_s [ sum_i (A_si/A_s x TFPR_s/TFPR_si)^(sigma-1) ]^(theta_s/(sigma-1)) (eq. 4.4). With joint log-normality, log TFP_s = (1/(sigma-1)) log(sum_i A_si^(sigma-1)) - (sigma/2) var(log TFPR_si) (eq. 2.16). Their Appendix A says a Lucas span-of-control model gives a similar expression, so our nu < 1 plants can use it. Reuse: the loss from the dispersion of marginal products, computed, not assumed.
2. **Restuccia and Rogerson 2008 (restuccia2008policy).** Plant f(s,k,n) = s k^alpha n^gamma, alpha+gamma = 0.85 (alpha = 0.283, gamma = 0.567; calibration paragraph and fn. 9); plant-specific tax tau enters profit as (1-tau) s k^alpha n^gamma - wn - rk - c_f. Reuse: span of control, and distortions that are idiosyncratic and do not need to be aggregate.
3. **Brynjolfsson and Hitzig 2025 (brynjolfsson2025ai).** Property-rights model (slides, 18 Sep 2025): an entrepreneur E holds an information asset, headquarters H holds a physical asset, non-contractible investments x_i with convex cost c(x_i), joint surplus V(x_E, x_H), 50/50 bargaining. If E owns both: FOC_E is (1/2)V_E + g'_E = c'(x_E). If H owns both (possible only when the information asset is alienable): FOC_H adds g'_H. AI raises alienability. Reuse: one parameter, how alienable local knowledge is, that AI moves. It is the formal home of our "capability dose".
4. **Weitzman 1980 (weitzman1980ratchet) and 1974 (weitzman1974prices).** Ratchet: current performance sets next period's target, so the enterprise weighs a higher reward now against a harder target later (abstract). Prices vs quantities: under cost uncertainty the instrument choice depends on the relative slopes of marginal benefit and marginal cost (rule read from secondary sources; see Not verified). Reuse: misreports become a choice that responds to the ratchet weight, not a noise term.
5. **Dewatripont and Maskin 1995 (dewatripont1995credit).** Adverse selection lets bad projects get funded; after sunk costs a lender refinances; a decentralised credit system can commit not to refinance, which deters bad projects but over-weights short-term returns (abstract). Reuse: a bailout probability and its mirror, short-termism under hard budgets.
6. **Atkinson 1970 (atkinson1970measurement).** Welfare = equally-distributed-equivalent consumption, W = (mean of c^(1-e))^(1/(1-e)). The value of e is a judgement; sweep it.

Also the Lange and Lerner market-socialist rule (lange1936economic, lerner1934economic) is the frictionless benchmark: if the planner sets price equal to marginal cost and adjusts by excess demand, it equals the market when information is perfect. This is the equivalence test (principle A).

## Parameters

| parameter | low | default | high | source and where | contested? | note |
|---|---|---|---|---|---|---|
| span of control nu = alpha+gamma | 0.75 | 0.85 | 0.95 | Restuccia-Rogerson 2008, calibration paragraph, fn. 9 (0.85 only) | yes | low/high are assumption |
| plant substitution elasticity sigma | 2 | 3 | 5 | Hsieh-Klenow 2009, Sec. 4: "sigma of 3, conservatively at the low end"; China 2005 gain 87% at 3, 184% at 5; India 1994 128% to 230% | yes | low is assumption |
| sd of log TFPR, market-like | 0.41 | 0.45 | 0.49 | HK 2009, Table 2, US 1987/1977/1997 | no | measured, includes error |
| sd of log TFPR, distorted | 0.63 | 0.69 | 0.74 | HK 2009, Table 2, China 1998-2005, India 1987-94 | yes | measured, includes error |
| noise share of measured misallocation gain | 0 | 0.2 | 0.6 | Bils-Klenow-Ruane 2021 abstract: -20% India, -60% US | yes | sets measured vs true loss |
| planner report noise sd (AI dose) | assumption | assumption | assumption | none | yes | sweep 0 to 0.5; AI lowers it |
| ratchet weight on target setting | 0 | assumption | 1 | Weitzman 1980 (mechanism only) | yes | no estimate found |
| info alienability lambda | 0 | assumption | 1 | Brynjolfsson-Hitzig 2025 (qualitative) | yes | AI raises it |
| bailout probability, soft budget | 0 | assumption | 0.9 | Kornai 1986 (refs): "subjective probability"; no number | yes | apply to state and market firms |
| elasticity of taxable income | 0.12 | 0.25 | 0.40 | Saez et al. 2012, Sec. 5 "best available estimates range from 0.12 to 0.40", midpoint 0.25 | yes | top 1% 0.5 (fn. 72) |
| Hicksian labour supply, intensive | 0.15 | 0.33 | 0.5 | Chetty 2012 abstract: 0.33 | yes | low/high assumption |
| Hicksian labour supply, extensive | 0.1 | 0.25 | 0.4 | Chetty 2012 abstract: 0.25 | yes | low/high assumption |
| Frisch elasticity | micro | micro | macro | Chetty et al. 2011 abstract: micro "an order of magnitude smaller" than macro needs | yes | no number seen |
| share of ETI that is avoidance/timing | assumption | assumption | assumption | Saez et al. 2012: no compelling evidence of real top responses | yes | base-broadening cuts it |
| Atkinson aversion e | 0.5 | 1 | 2 | assumption | yes | value judgement |
| co-op TFP multiplier | -5% | 0% | +5% | signs: Doucouliagos 1995 (+), O'Boyle 2016 (small +), Jäger 2021 (0) | yes | bounds assumption |
| co-op dissolution hazard ratio | 0.71 | 0.71 | 1.0 | Burdin 2014 abstract: hazard 29% lower | yes | Uruguay only |
| co-op/worker-owner investment horizon | assumption | assumption | assumption | Furubotn-Pejovich 1973 theory; Jäger 2019: capital formation not lower under codetermination | yes | |
| markup mu | 1.0 | 1.2 | 1.61 | De Loecker et al. 2020 abstract: 21% (1980), 61% (now) | yes | Basu 2019 disputes trend |
| innovation reward elasticity | assumption | assumption | assumption | ARV 2017, Kornai 2010 (qualitative) | yes | |
| officials' diversion / subsidy to public firms | assumption | assumption | assumption | Shleifer-Vishny 1994 (qualitative) | yes | mirror: lobbying weight |
| lobbying weight of wealth | 0 | assumption | assumption | Gilens-Page 2014 (qualitative) | yes | Enns 2015 disputes |
| tax-to-GDP target, US | 25.3 | 25.5 | 25.5 | OECD SDMX, 2023, 2024: 25.27, 25.45 | no | |
| tax-to-GDP target, Nordics | 39.0 | 42.2 | 44.0 | OECD SDMX 2024: Norway 39.00, Sweden 40.80, Finland 42.22, Denmark 43.99 | no | OECD press release gives Denmark 45.2 for 2024; series revised or defined differently |

## Known results to reproduce

1. **Closed form, HK eq. 2.16.** With sigma = 3 and sd(log TFPR) = 0.49, the gain exp(sigma/2 x var) - 1 is about 43% (my arithmetic from Table 2; HK Table 4 gives 42.9% for US 1997). The log-normal formula under-predicts China 2005 (about 81% vs 86.6%) and India 1994 (about 96% vs 127.5%). Test tolerance: match within a few points in the log-normal case only.
2. **Sigma sensitivity.** China 2005 gain 87% at sigma 3, 184% at 5; India 1994 128% to 230% (HK Sec. 4).
3. **Measurement error.** Adding classical noise to revenue and inputs must raise measured dispersion without changing true loss; a Bils-Klenow-Ruane correction should lower measured gain by 20% (India-like) to 60% (US-like).
4. **Restuccia-Rogerson.** Plant-level distortions with the same technology distribution lower output and TFP by 30 to 50% (abstract); a model with nu = 0.85 should reach this order for large distortion variance.
5. **Soviet allocative loss.** Desai and Martin (1983, abstract): interbranch loss 3 to 4% up to 10% of efficient factor use, rising over time. A planner with bad signals should lie in or above this band, not far above.
6. **Transition shock.** At world prices only firms with 8% of employment were viable (Akerlof et al. 1991, abstract). A stress test: switch a planned economy's prices to market prices and count viable firms.
7. **Tax response.** At ETI 0.25 the marginal excess burden per dollar raised is $0.195 for an across-the-board increase and $0.339 for a top-1% increase (Saez et al. 2012, Sec. 5); with an ETI of 0.5 at the top 1% the top figure is $0.678 (fn. 72).
8. **Tax/GDP.** Calibrated redistribution should hit 25.5% (US) and 39.0 to 44.0% (Nordic) as targets (OECD table above).
9. **Co-op survival.** Co-op dissolution hazard about 29% below conventional (Burdin 2014).
10. **Soft budget.** Decentralised credit with commitment removes refinancing of bad projects (Dewatripont and Maskin 1995); with no sunk-cost refinancing the gap should vanish.

## Closest prior work and the gap

- **Planner versus market, simulated.** Salguero (2026, arXiv 2606.19214): a computational planner, an agent-based market and a meta-market on input-output networks with welfare loss as the outcome; the planner wins everywhere. The abstract says design choices (information asymmetries, incomplete markets, simplified institutions) favour the planner. Not LLM agents, no ownership, no redistribution.
- **LLM planner versus markets.** Liu et al. (2026, arXiv 2608.23867): an LLM allocator is a bottleneck and manipulable ("a single inserted preference nearly doubles a favored agent's task share"); a market with VCG-style payments beats it. This is task allocation among LLM agents, not an economy of households.
- **LLM agents and fiscal policy.** LLM Economist (Karten et al. 2025): up to 100 worker agents, a planner proposes tax schedules, converging near Stackelberg equilibria and raising welfare relative to Saez tax solutions. Taxes only. The AI Economist (Zheng et al. 2022, refs) also holds institutions fixed.
- **LLM institutions.** Chupilkin (2026, arXiv 2608.04020): same LLM agents, five market rules; call market 88.6%, posted-offer and posted-bid about 66%, continuous double auction 71.5%, bilateral bargaining 56.4% of efficient surplus. Shows LLM outcomes depend on the institution but is silent on ownership and allocation systems.
- **Macro LLM simulators.** SimCity (Feng et al. 2025) and Eco3S (Wei et al. 2026) have government and firm agents; I saw no system comparison in their abstracts. EconSimulacra is already in refs.
- **Planning theory with agents.** Martinelli (2024) is an agent-environment argument, not a calibrated simulation. Brynjolfsson-Hitzig is a formal model with no simulation.

**What kills novelty.** The claim "planner versus market in an agent simulation" is no longer new (Salguero 2026, Liu 2026). The claim "AI changes the knowledge argument" has a formal model (Brynjolfsson and Hitzig) and an AI-and-markets model (Berggren 2026; abstract not seen). **What remains.** I found no work that (a) crosses ownership, allocation and redistribution with every friction named and sourced, (b) includes worker ownership and a social dividend next to a planner, (c) uses Atkinson welfare, and (d) reports a crux map of which contested parameter flips the ranking. Claim only that, scoped to "in this model".

## What this changes in our design

Corrections to DESIGN_BRIEF section 4.1 for this branch.
1. **Do not compute loss from observed dispersion alone.** The brief says loss is "computed from the dispersion (Hsieh-Klenow)". Measured TFPR dispersion mixes true wedges, measurement error and demand shifts. Keep true wedges and a measurement-noise parameter apart; report both measured and true loss (BKR 2021; HKS 2018).
2. **Split the planner's information problem into three.** Observation noise (AI lowers), strategic misreport driven by the ratchet (AI does not lower directly), and objective-function or political capture. Brief section 4.1 treats "managers' misreports" as exogenous noise. Make them a best response to the target rule (Weitzman 1980). Then the capability dose acts on the first channel and on verification cost only.
3. **Add alienability.** Add the Brynjolfsson-Hitzig parameter lambda: share of local knowledge that can be codified. The dose should move lambda and processing capacity, not just noise.
4. **Mirror the soft budget.** Give the market the same bailout channel ("too big to fail") and give hard budgets the short-termism cost (Dewatripont and Maskin).
5. **Frictionless test.** With zero noise, zero ratchet, zero bailout, zero markup, zero diversion and lambda = 1, planner, market and market socialism must tie (Lange-Lerner). Then switch each friction on alone.
6. **Split tax response into real and avoidance.** ETI 0.12 to 0.40 is mostly timing and avoidance; real labour response is a separate parameter set by Chetty's Hicksian values. A base-broadening policy should cut only the avoidance part.
7. **Co-op defaults are neutral.** Set the TFP multiplier to 0 with signed sweeps, not a penalty. Evidence for underinvestment is theory, not data, in this set.
8. **Add a market-power friction** with mu between 1.0 and 1.61, flagged contested.
9. **Welfare.** Keep the Atkinson EDE and sweep e at 0.5, 1, 2. Report Gini and bottom-10% separately.

## Hypotheses worth pre-registering

1. **Planner catch-up has a ceiling.** Predicted (Weitzman 1980, Hurwicz, Zou 2025, Boettke and Candela 2023): when misreports respond to a ratchet, the welfare gap planner minus market stays negative at zero observation noise. Opposite is reasonable: Brynjolfsson-Hitzig and Salguero expect cheaper processing and codification to close it, and if AI can audit reports the ratchet loses force. Refutation: the gap reaches zero at some lambda below 1.
2. **Measured and true misallocation rank systems differently.** Predicted (BKR 2021): at a noise share of 0.2 to 0.6, the system with the highest measured TFPR dispersion is not the one with the highest true loss in at least some cells. Opposite: HK-style measures track true loss closely if wedges dominate the variance.
3. **Worker ownership is neutral on output, better on job stability.** Predicted: TFP difference within +/-5% and dissolution hazard ratio near 0.71 (O'Boyle 2016, Fakhfakh 2012, Burdin 2014). Opposite: underinvestment theory (Furubotn and Pejovich) predicts lower capital and slower growth, especially with a short horizon.
4. **Optimal linear tax rate is positive across the ETI range.** Predicted: with ETI 0.12 to 0.40 and Atkinson e = 1, the EDE-maximising rate is above zero and falls as the avoidance share rises. Opposite: at ETI 0.5 for the top, or with a high Frisch response, the rate falls near zero. This is the crux most likely to flip with e.
5. **Soft budgets cost more under public ownership, but hard budgets cost innovation.** Predicted (Kornai; Dewatripont and Maskin): the efficiency loss from bailouts is larger when the owner is the state. Opposite: when innovation reward is high, hard budgets that block refinancing lose more growth than bailouts do.

## Not verified

- Acemoglu, Project Syndicate column "AI Central Planning Versus Decentralization" (June 2023): seen only in search results; his arguments here come from a search summary.
- Rey, "Hayek Displaced: Can AI Solve the Socialist Calculation Problem?" (SSRN 7091139, July 2026): seen in a search listing; not opened and no Crossref record.
- Berggren 2026, Public Choice: the record exists (Crossref) but I could not read the abstract; its model description from a search snippet is not used.
- Goldfarb's discussion of Brynjolfsson-Hitzig: reported by a search summary only. The chapter PDF was blocked (403); the model was read from the slides.
- Weitzman 1974 sign rule (prices preferred when marginal benefit is flatter than marginal cost): taken from secondary descriptions (an NBER paper by Weitzman, w24218, via search), not from the 1974 article.
- Lange-Lerner equivalence and Ward-Vanek: Lange 1936 and Lerner 1934 records opened, text not read. Ward 1958 and Vanek 1970 not found in Crossref.
- Mises 1920 and Hayek 1945: only reprint records opened.
- Barreto and Whitesell (1992): record opened; a search snippet says US and Soviet allocative losses differ little. Not read.
- O'Boyle 2016: the abstract shows "(= 0.04)" with the symbol dropped. I read it as a meta-analytic effect size, but did not confirm which.
- Traina 2018 and Enns 2015: records exist, abstracts not seen; what they argue is not used.
- Cockshott and Cottrell (1993), Hodgson (2019), Craig and Pencavel 1992 AER, Magentic Marketplace (arXiv 2510.25779), WonderEcon (arXiv 2612.24956), and a GitHub repo "agent-economy": seen in search listings only.
- OECD Denmark 2024: SDMX gives 43.99, a press release snippet says 45.2. Not reconciled.
