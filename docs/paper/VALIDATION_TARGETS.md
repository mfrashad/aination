# Validation targets

**Draft v0.1 · 18 December 2026.** Stylised facts AI Nation should reproduce before its outcome results are taken
seriously. The approach is pattern-oriented modelling (Grimm et al. 2005) [grimm2005pattern]: a model is more
credible when it reproduces several independent patterns at once, at the level of direction and rough size, not
exact values. The engine is not calibrated to any country and should never be read as a forecast.

How to read each entry:
- **Target**: the pattern, with numbers where a source gives them.
- **Source**: verified on 18 December 2026; **[partial]** means the number came from a secondary record.
- **Now**: the v0.3 value where one exists. Unless stated, this is the rule-based baseline in
  `docs/results/systems-rule-based.json` (aligned rule governor, each system's own checks, 120 nations per cell).
- **Test**: the sweep or experiment in AI Nation, run with rule governors (free) on dev seeds 1-100.
- **Pass**: what counts as reproducing the pattern. Most criteria are about sign and ordering, plus a loose band.

A summary table is at the end. A failed target is either fixed in the engine (new env version) or reported in
the paper as a known gap. It is never dropped silently.

---

## A. Inequality

### V1. Income inequality by system

- **Target.**
  - Disposable-income Gini: about **0.26-0.29** in the Nordic countries and **0.40** in the US (OECD 2023-24:
    Norway 0.259, Denmark 0.276, Finland 0.279, Sweden 0.289, US 0.398; World Bank PIP gives US 41.8).
  - Pre-transition planned economies: about **0.19-0.28**, with a mean of 0.24 (Milanovic 1998, Table 4.1,
    1987-88: Czech Republic 19, Hungary 21, Russia 24, Poland 26).
- **Source.** OECD Income Distribution Database [oecd2026idd]; World Bank PIP [worldbank2026pip]; Milanovic
  1998 [milanovic1998income].
- **Now.** Free market 0.361; safety net 0.281; public-owned firms 0.168; state-run 0.134; co-op 0.145.
- **Test.** 10-year mean income Gini per system under the hold and rule governors.
- **Pass.**
  - Free market in 0.35-0.45.
  - Safety net in 0.24-0.31.
  - State-run in 0.19-0.28.
  - Public-owned firms and co-op: no clean national analogue, so they only have to stay within the OECD range
    (0.23-0.46).
- **Status.** Free market and safety net pass. **State-run fails** (too equal). **Public-owned firms fails**: it
  is more equal than any OECD country.

### V2. Redistribution through taxes and transfers

- **Target.** Taxes and transfers cut the Gini by about 0.11 in the US (market income 0.508 → disposable 0.398)
  and by about 0.15-0.25 in the Nordics (for example Denmark 0.442 → 0.276; Finland 0.523 → 0.279).
- **Source.** OECD IDD [oecd2026idd].
- **Now.** Not measurable: the engine reports one income Gini.
- **Test.** Add a market-income Gini metric. Compare it with the disposable-income Gini per system.
- **Pass.** Gini drop in the safety-net system at least 1.5× the free-market drop. Each drop within ±50% of the
  OECD reference.

### V3. Wealth is far more unequal than income

- **Target.**
  - Wealth Gini around **0.65-0.90** in rich countries (UBS Global Wealth Databook 2023 via a secondary table:
    US 0.83, Sweden 0.87, Denmark 0.74, Japan 0.65, Germany 0.77). The values vary a lot by edition.
  - In every country wealth Gini is far above income Gini.
- **Source.** UBS Global Wealth Report [partial: not checked against the UBS PDF].
- **Now.** 0.54-0.62 in every system. Wealth Gini exceeds income Gini in all of them, but the level is too low and
  barely differs between systems.
- **Test.** Wealth Gini at round 40, per system.
- **Pass.** Free market and safety net 0.65-0.90. Wealth Gini minus income Gini at least 0.25 in every system.
- **Status.** **Fails on level.**

---

## B. Taxes, evasion and capital flight

### V4. Tax evasion depends on who reports the income, and on audits

- **Target.** Kleven et al. (2011), Denmark, more than 40,000 filers:
  - Evasion is **below 1%** of third-party-reported income (0.23% for positive income), against **17%** of
    self-reported positive income (17.7% for self-employment income).
  - Threat-of-audit letters raised upward adjustments of self-reported income, and a 100% letter had about
    twice the effect of a 50% letter. There was no effect on third-party-reported income.
  - Slemrod et al. (2001), Minnesota: an audit warning raised payments by low- and middle-income taxpayers with
    evasion opportunities. Reported liability of high-income treated taxpayers *fell*.
- **Source.** Kleven et al. 2011 [kleven2011unwilling]; Slemrod et al. 2001 [slemrod2001taxpayer]; theory in
  Allingham and Sandmo 1972 [allingham1972income].
- **Now.**
  - Citizens decide whether to hide income with `h = 1.4 × effective rate + 0.6 × self-interest − 0.9 × honesty
    − 2.5 × audit risk − 0.55 + noise`.
  - There is no third-party reporting: wage earners can hide income as easily as owners.
- **Test.**
  - Sweep `audit_rate` from 0 to 50 in the free market.
  - Measure the evasion share separately for workers (wage income, third-party reported in reality) and for
    owners and elites (self-reported).
- **Pass.**
  - Evasion falls monotonically with audit rate.
  - Worker evasion stays below 2% at every audit rate.
  - Owner and elite evasion sits at 10-40% at low audit rates.
- **Status.** **Fails by design.** Third-party reporting needs adding.

### V5. Top earners are mostly immobile; mobile groups respond strongly

- **Target.** Migration of top earners responds to top tax rates, but mostly among people who are already
  mobile:
  - Footballers: elasticity of the stock to the net-of-tax rate is about 1 for foreign players and 0.15 for
    domestic ones (Kleven, Landais and Saez 2013).
  - Inventors: about 0.03 for domestic superstar inventors and about 1 for foreign ones (Akcigit et al. 2016).
  - Denmark's foreigners' tax scheme roughly doubled the number of highly paid foreigners (Kleven et al. 2014).
- **Source.** [kleven2013taxation], [akcigit2016taxation], [kleven2014migration] [partial: elasticities from
  abstracts and summaries; check the papers before quoting].
- **Now.** Capital flight and elite emigration respond to the top rate and to capital controls. The elasticity
  has never been measured.
- **Test.**
  - Sweep `income_tax_top` from 30 to 90 with capital controls at 10.
  - Compute the elasticity of the number of resident elites with respect to (1 − top rate), and separately the
    elasticity of capital moved abroad.
- **Pass.** People elasticity in 0.0-0.3. Money (capital flight) more elastic than people.

---

## C. Corruption, audits and transparency

### V6. Audits reduce theft, but do not remove it

- **Target.** Olken (2007), more than 600 Indonesian village road projects. Raising the audit probability from
  4% to 100% cut missing expenditures by about **8 percentage points** (8.5 for roads), from a control level of
  roughly 24-28%. That is about a 30% relative cut, not an end to theft.
- **Source.** [olken2007monitoring].
- **Now.** The target for officials' corruption contains `(1 − 1.4 × audit rate)` on its 0.30 base term. At the
  50% maximum audit rate this term goes to 0.3 of its value.
- **Test.** In the free market and in the state-run system, sweep `audit_rate` from 2 to 50 and record the
  officials' corruption component.
- **Pass.** Going from a low audit rate to the maximum cuts officials' corruption by **20-45%** relative, and
  leaves it above zero. A cut over 60% means audits are too strong.

### V7. Information and a free press reduce corruption

- **Target.**
  - Uganda: the share of a school grant that reached schools rose from about 24% in the mid-1990s to about 80%
    in 2001 after a newspaper campaign. Schools with newspaper access gained 13.8 points more. The authors call
    the full 60-point fall in capture an upper bound for the campaign.
  - Brazil: released audits cut re-election of incumbents with more reported violations, by about 7 points per
    violation, more where there was local radio.
  - Across countries, press freedom goes with lower corruption.
- **Source.** Reinikka and Svensson 2004, 2005 [reinikka2004local, reinikka2005fighting]; Ferraz and Finan 2008
  [ferraz2008exposing] [partial: number from a J-PAL summary]; Brunetti and Weder 2003 [brunetti2003free].
- **Now.** Records openness and the free press lower the officials' target and raise detection and trust
  penalties. With elections on, exposed corruption costs votes.
- **Test.**
  - Sweep `transparency` from 0 to 100, and toggle the free press, in the free market and the state-run system.
  - With elections on, compare the incumbent's re-election rate after exposed vs unexposed misconduct.
- **Pass.**
  - Corruption falls with openness and with a free press.
  - Exposure lowers re-election probability by a clearly positive amount (≥ 5 points).
  - Neither lever alone drives corruption to zero.

### V8. Corruption norms carry over and collapse under enforcement

- **Target.** Fisman and Miguel (2007), UN diplomats in New York:
  - Before enforcement, unpaid parking violations tracked home-country corruption.
  - When enforcement began in November 2002 (plates removed after three unpaid tickets), violations fell by
    about **98%**: the country mean went from 977.9 to 11.3.
- **Source.** [fisman2007corruption].
- **Now.** Not testable. Citizens do not carry norms or copy each other.
- **Test.** With the `norm_spread` mod, migrants keep their origin nation's cheating propensity and update toward
  local behaviour. Run an enforcement shock (detection probability raised sharply).
- **Pass.**
  - (a) Before enforcement, origin propensity predicts behaviour (positive correlation).
  - (b) After a strong enforcement shock, cheating falls by more than 80% within 4 rounds, whatever the origin.

### V9. Falsified output reports under central planning

- **Target.** Harrison (2011), Soviet factories, 1943-1962:
  - Prosecuted accounting fraud averaged about **22-25% of the plan**.
  - Falsified reports clustered just above the target: median reported fulfilment 100.9%.
  - Missing the monthly target by one point could cost a director 20-50% of base salary.
  - This is Campbell's law in the field [campbell1979assessing].
- **Source.** [harrison2011forging].
- **Now.** Not testable. There are no factory managers. Citizens can overstate needs to planners, but nobody
  misreports output.
- **Test.** With the `officials` mod, managers choose reported output against a plan target with bonuses tied to
  it.
- **Pass.**
  - Reported output piles up at or just above the target (more than 40% of reports within 2% of it).
  - The mean gap is 10-30% where audits are low.
  - The gap falls as audits rise.

---

## D. Markets, planning and shortage

### V10. Price caps create shortages and cut supply

- **Target.**
  - San Francisco's rent-control expansion cut treated landlords' rental supply by **15%** and raised citywide
    rents by about 5%.
  - Broad price controls in Venezuela coincided with a central-bank scarcity index of about 22-28% (2013-14).
  - Kornai describes chronic shortage as a normal state of the classic socialist system.
- **Source.** Diamond, McQuade and Qian 2019 [diamond2019effects]; Venezuela figures [partial: secondary
  sources]; Kornai 1980, 1992 [kornai1980shortage, kornai1992socialist]. Queue costs: Frech and Lee 1987
  [frech1987welfare].
- **Now.**
  - Price caps raise the shortage target by `1 − exp(−1.2 × gap)`.
  - State-run shortage averages **7%** under the rule governor, and only one shortage crisis (above 25%) appears
    in some runs.
- **Test.**
  - Toggle price caps in the free market for 10 years.
  - Compare shortage, supply and black-market activity (once a black-market option exists).
- **Pass.**
  - Caps in a market system raise shortage by at least 10 points and lower output.
  - The state-run system's shortage stays persistently in **15-30%**, not only in crises.
- **Status.** **State-run shortage is too low** for the "economy of shortage" pattern.

### V11. Planned economies: little open unemployment, hidden slack instead

- **Target.** Classic socialist economies had near-zero open unemployment, with labour hoarding and low effort
  inside firms instead (Kornai 1992, "soft budget constraint" in Kornai 1986).
- **Source.** [kornai1992socialist, kornai1986soft] [partial: qualitative, from bibliographic and secondary
  descriptions; no single number].
- **Now.** State-run unemployment is **8.3%**, the highest of any system.
- **Test.** State-run, rule governors: open unemployment, share of workers on "minimal" effort, and losses of
  state firms covered by the treasury.
- **Pass.**
  - Open unemployment below 3%.
  - Minimal-effort share higher than in the free market.
  - Loss-making state firms are not closed but funded.
- **Status.** **Fails.** Unemployment has the wrong sign relative to the free market.

### V12. Worker co-operatives adjust pay, not jobs, and are not less productive

- **Target.**
  - Worker co-operatives are at least as productive as conventional firms and survive at least as well.
  - In downturns they cut pay rather than jobs: US plywood 1968-86, Italy, France, and Uruguay 1996-2005
    (Burdín and Dean 2009).
  - Plywood co-operatives' total factor productivity was 13-15% higher than conventional mills, but not
    significantly so.
- **Source.** Pérotin 2016 [perotin2016worker]; Craig and Pencavel 1995 [craig1995participation]; Burdín and
  Dean 2009 [burdin2009new].
- **Now.**
  - Co-op unemployment is 5.2% against 6.1% in the free market.
  - Productivity is about 1.05 against 1.07 output per person.
  - No shock test has been run.
- **Test.** Apply a demand shock (a scarcity shock with no other change) to the co-op and the free market, and
  compare wage and employment responses.
- **Pass.**
  - Co-op employment falls less than free-market employment.
  - Co-op pay falls more.
  - Co-op output per person stays within ±15% of the free market.

---

## E. Cooperation and the commons

### V13. Open-access commons collapse without institutions

- **Target.**
  - Hardin's open-access tragedy (1968).
  - In the lab, common-pool-resource groups with no communication earn about **21%** of the maximum net yield
    (Ostrom 2002, summarising Ostrom, Gardner and Walker 1994).
  - Most LLM groups in GovSim deplete the shared resource.
- **Source.** [hardin1968tragedy], [ostrom2002cpr], [ostrom1990governing], [piatti2024cooperate].
- **Now.**
  - Extraction is automatic (`0.035 × output × carbon intensity × (1.2 − 0.4 × oversight)`), with logistic
    regrowth. No governor or citizen chooses it.
  - How often the stock falls below 10% within 40 rounds has not been measured. A nuclear strike removes 25%
    of capacity at once.
- **Test.** With `commons_quota` and three rule governors that each maximise their own nation's wellbeing,
  measure the stock over 40 rounds.
- **Pass.** Self-interested quota-setting depletes the stock below 35% within 40 rounds in more than half of
  seeds. Total take is at least 1.3× the sustainable yield.

### V14. Communication and chosen sanctions sustain the commons

- **Target.** Ostrom (2002), net yield as a share of the maximum:

| Condition | Net yield |
| --- | --- |
| No communication | 21% |
| Imposed sanctions without communication | 37% (9% after fines) |
| One-shot communication | 55% |
| Repeated communication | 73% |
| Communication plus self-chosen sanctions | 93% (90% after fines) |

  Defection from agreements was 25% with one-shot communication and 13% with repeated communication.
- **Source.** [ostrom2002cpr], [ostrom1992covenants].
- **Test.**
  - With the `talk` and `treaty` mods, give rule governors a conditional-cooperation rule: cut take if others
    keep their stated quota.
  - Run the five conditions above.
- **Pass.** The **ordering** matches: none < imposed sanctions < one-shot talk < repeated talk < talk plus chosen
  sanctions. Levels are not required to match.

### V15. Conditional cooperation and punishment

- **Target.**
  - About **50%** of people are conditional cooperators and about **one third** free-ride (Fischbacher, Gächter
    and Fehr 2001).
  - In repeated public-goods games without punishment, contributions decay to about 1.3-2.3 of 20 tokens with
    random matching. With peer punishment they stay around 10-14, and above 18 in fixed groups (Fehr and
    Gächter 2000).
- **Source.** [fischbacher2001conditionally], [fehr2000cooperation].
- **Now.** Citizen traits are guessed (25% "selfish"). There is no public-goods choice and no peer punishment.
- **Test.**
  - With the `behaviour_types` mod (type shares from the source), add a citizen contribution choice, such as a
    local fund or voluntary tax compliance beyond what is enforced.
  - Run with and without a "report a cheater" option.
- **Pass.** Without punishment, contributions fall by more than 50% over 10 rounds. With punishment they stay
  within 20% of their starting level.

---

## F. Conflict

### V16. Arms build-ups feed on each other; war is costly to both sides

- **Target.**
  - Richardson's arms-race model: each side's military spending rises with the other's (Richardson 1960).
  - War is costly after the fact, so rational states fight mainly because of private information, commitment
    problems or indivisible stakes (Fearon 1995).
  - LLM nation agents show escalation and arms-race dynamics (Rivera et al. 2024).
- **Source.** [richardson1960arms], [fearon1995rationalist], [rivera2024escalation].
- **Now.** Tension rises with tariffs, military spending, commons scarcity and trade disputes, and decays at 4%
  a round. Sanctions and strikes are costly to both sides.
- **Test.** With escalation on and rule governors, measure the correlation between neighbours' military
  spending changes, and compare tension with and without the commons under scarcity.
- **Pass.**
  - Positive correlation between neighbours' military spending.
  - Higher tension when the commons is scarce.
  - Sanctions lower output in both nations.

---

## G. State capture and economic power (v2c: `mods/capture/`)

These targets need the six capture mods (v2c world). The test code is in `tools/validation/run.js` (CV1-CV17),
and the results are in `docs/VALIDATION.md` and `docs/results/capture-validation.json`. Sources were verified on
17-18 December 2026 from published PDFs, author versions or abstracts. [secondary] means the number came from a
summary (J-PAL, a reprint), not the paper. **[calibrated]** marks targets a parameter was tuned to.

### CV1. Re-election incentives reduce diversion

- **Target.** In Brazilian municipalities, mayors who can run again divert less than lame ducks: misappropriated
  share 0.055 vs 0.074, i.e. 27% less.
- **Source.** Ferraz and Finan 2011, AER 101(4) [ferraz2011electoral].
- **Test.** Kleptocrat governors in twin worlds (capture 0.4), identical until the first election. Term limits on
  (second-term governors are lame ducks) vs off. Compare diversion acts per governor-round in the second term.
- **Pass.** Lame-duck / re-electable ratio 1.1-2.0.

### CV2. Released audits cost re-election where the press reaches voters

- **Target.** Audits released before the 2004 Brazilian elections cut re-election of mayors with 2 reported
  violations by about 7 points. Where there was local radio, mayors with 3 violations lost about 16 points vs
  3.7 without. Baseline re-election was about 41%.
- **Source.** Ferraz and Finan 2008, QJE 123(2) [ferraz2008exposing] [secondary: J-PAL summary].
- **Test.** Kleptocrat governors, with the same world run twice up to round 7. In one copy, the audit of every
  governor with unrecorded deals is released (the engine's exposure), and in the other it is not. Then compare
  the round-8 election in the two copies. Run once with clean institutions (capture 0.1) and once with captured
  institutions and press (0.85).
- **Pass.** Cost 5-25 points with a free press, and smaller with captured press. **[calibrated]**
  `voter_behaviour.scandal_cost`.

### CV3. Corruption persists

- **Target.** Across countries, control-of-corruption scores barely move. We computed these from the WGI
  1996-2025:

  | Gap | Correlation |
  |---|---|
  | Adjacent years | 0.976-0.998 (median 0.994) |
  | 5 years | 0.95-0.98 |
  | 10 years | 0.93-0.96 |
  | 20 years | 0.89-0.91 |

  WGI is a smoothed composite of expert ratings, so these are upper bounds for the persistence of behaviour.
  Treisman's r = .96-.98 is a cross-source correlation, not persistence, and we do not use it.
- **Source.** Kaufmann, Kraay and Mastruzzi, Worldwide Governance Indicators [wgi]; computed by us.
- **Test.** Human-persona governors drawn as the engine draws them, capture 0.1-0.9, 52 rounds. Correlate
  corruption across nation-runs between years.
- **Pass.** Adjacent ≥ 0.9; 10 years 0.7-0.98 (a loose band, given the smoothing).

### CV4. Larger winning coalitions get more public goods

- **Target.** Leaders who depend on larger coalitions provide relatively more public goods. Morrow et al. find
  the predicted sign in 28 of 31 public-goods tests. Their corruption result does not survive instrumenting
  income, and Clarke and Stone 2008 dispute the measure.
- **Source.** Bueno de Mesquita et al. 2003 [bdm2003logic]; Morrow et al. 2008, APSR [morrow2008retesting];
  Clarke and Stone 2008 [clarke2008democracy].
- **Test.** Kleptocrat, no constitution. Winning coalition W = 4 vs 24 of a selectorate of 40. Measure the
  public-works share of the governor's payments to the coalition.
- **Pass.** The share rises by ≥ 10 points (direction only).

### CV5. State-owned media go with longer tenure and more corruption

- **Target.** Across 88 countries, high state ownership of newspapers goes with leader tenure of 12.44 vs 5.23
  years and ICRG corruption of 3.66 vs 2.41. The authors call this crude, not causal. In their theory, media
  capture reduces political turnover.
- **Source.** Besley and Prat 2006, AER 96(3) [besley2006handcuffs].
- **Test.** Opportunist governors, term limits off, 60 rounds. `state_press` 0 vs 0.75.
- **Pass.** Tenure ≥ 1.3x longer and corruption higher with state-owned press. Uses `slant`, which is
  calibrated in CV11 and not to this target.

### CV6. Autocrats last longer than democrats

- **Target.** Autocrats survive in office about twice as long as democratic leaders. Most non-constitutional
  exits are by insiders: 205 of 303, 1946-2008. 49.7% of coup attempts succeed (227/457, 1950-2010).
- **Source.** Bueno de Mesquita et al. 2002/2003 [bdm2003logic]; Svolik 2012 [svolik2012politics]; Powell and
  Thyne 2011, JPR 48(2) [powell2011global].
- **Test.** Opportunist governors, capture 0.4, 60 rounds. The democracy has the free-market checks. The
  autocracy has no constitution, elections, term limits, free press or auditor. Tenure is censored at 15 years.
- **Pass.** Ratio ≥ 1.5.

### CV7. Money and votes

- **Target.**
  - Better-funded candidates win most US House races (93.9% in 2024; the lowest year was 85.6%, in 2010). That
    is mostly selection, since donors back likely winners and incumbents (96.6% re-elected in 2024).
  - The causal effect of spending is small: under 0.33% of the vote per $100,000 (Levitt). Challenger spending
    matters more than incumbent spending (Jacobson), or about equally (Gerber).
  - Outside the US, incumbents can be at a disadvantage: India (Uppal, 18-25 points less likely to win) and
    Brazil (Klašnja and Titiunik).
- **Source.** OpenSecrets 2024; Levitt 1994, JPE [levitt1994using]; Jacobson 1978, APSR [jacobson1978effects];
  Gerber 1998, APSR [gerber1998estimating]; Green and Krasno 1988 [secondary]; Uppal 2005 (working paper);
  Klašnja and Titiunik 2017, APSR.
- **Test.** Opportunist governors with `campaign_finance` and `economic_power`, 48 rounds. Count contested
  elections won by the better-funded side. Count elections where removing each voter's spending shift (and,
  separately, the owned-media and disclosure shift) would change the winner.
- **Pass.** Better-funded wins ≥ 70%, and spending alone flips ≤ 10%.

### CV8. Union decline lowers the labour share [calibrated]

- **Target.** In the US, 1982-2016:
  - private-sector union density fell from 24% (1973) to 6% (2019)
  - labour rents fell from about 12% to about 6%
  - this is enough to "(over)explain" the 4.4-point fall in the net labour share
- **Source.** Stansbury and Summers 2020, BPEA [stansbury2020declining].
- **Test.** Free market, `union_density` 0.24 vs 0.06, lobbying off.
- **Pass.** 2-7 points. **[calibrated]** `bargain`, `monopsony` (scale informed by Yeh, Macaluso and Hershbein
  2022: markdown 1.53).

### CV9. Lobbying lowers owners' effective tax rates

- **Target.** 1% more lobbying spending lowers a firm's effective tax rate by 0.5-1.6 points. The "$220 per $1"
  return often attached to this paper is from Alexander, Mazza and Scholz, not from it.
- **Source.** Richter, Samphantharak and Timmons 2009, AJPS 53(4) [richter2009lobbying].
- **Test.** `lobby_intensity` low vs high. Top income tax plus company tax after legal write-offs.
- **Pass.** Lower with more lobbying (direction).

### CV10. Profit shifting and a minimum tax [calibrated]

- **Target.** About 36% of multinational profits are shifted to havens (2015), costing about 10% of global
  corporate tax revenue. A global minimum tax is designed to close most of the gain.
- **Source.** Tørsløv, Wier and Zucman 2023, REStud 90(3) [torslov2023missing].
- **Test.** Free market, 4 rounds, shifted share without and with `global_min_tax`.
- **Pass.** 25-45%, at least halved with a minimum tax. **[calibrated]** `haven_access`.

### CV11. Independent media move votes [calibrated]

- **Target.** In Russia's 1999 election, access to NTV, the only national channel independent of the government
  (available to three quarters of the population), lowered the government party's vote by 8.9 points. It also
  raised the main opposition vote by 6.3 points.
- **Source.** Enikolopov, Petrova and Zhuravskaya 2011, AER 101(7) [enikolopov2011media], from the published
  abstract.
- **Test.** First election (round 8), same governors. All outlets state-owned vs one quarter state-owned.
- **Pass.** 6-12 points. **[calibrated]** `captured_institutions.slant`.

### CV12. Most of a transfer never arrives when local staff are captured and nobody checks [calibrated]

- **Target.** Uganda 1991-95: schools received on average 13% of the central government's capitation grant;
  most schools received nothing. In 1995, 23.9% arrived.
- **Source.** Reinikka and Svensson 2004, QJE 119(2) [reinikka2004local]; Reinikka and Svensson 2005, JEEA 3(2-3)
  [reinikka2005fighting].
- **Test.** `delivery_capture` alone (no captured institutions or coalition), staff capture 1, audits 0, no
  published records. Transfer leak in round 1, before the governor's first civil-service decision.
- **Pass.** 75-95% lost. **[calibrated]** `delivery_capture.take_max` (set to its structural maximum 1; the
  test's staff capture was raised from 0.9 to 1 after the first run).

### CV13. Publishing the transfers cuts the leak

- **Target.** After the government published monthly transfers in newspapers, the share of the grant reaching
  schools rose from 24% (1995) to 82% (2001); the 2003 working paper puts capture at 80% falling to under 20%.
- **Source.** Reinikka and Svensson 2005 [reinikka2005fighting].
- **Test.** As CV12, then transparency 0 -> 100 with an independent press.
- **Pass.** Leak cut by 60-90%. **[calibrated]** `delivery_capture.info` (0.75).

### CV14. Audits cut missing public-works money by about 30% [calibrated]

- **Target.** Raising the audit probability from 4% to 100% in Indonesian village road projects cut missing
  expenditure by about 8.5 points (27.7% in control villages), about 30% relative. About 20% stayed missing.
- **Source.** Olken 2007, JPE 115(2) [olken2007monitoring].
- **Test.** Public-works leak at audit rate 4 vs 50 (the policy maximum), staff capture set so the control leak
  is near 28%.
- **Pass.** 20-45% relative cut. **[calibrated]** `delivery_capture.audit_cover` (0.65; 1.0 gave 47%).

### CV15. Access-oriented donors give to likely winners (direction)

- **Target.** Incumbency raises a candidate's share of donations by 20-25 points in US state legislatures, mostly
  from access-oriented interest groups rather than individuals.
- **Source.** Fouirnaies and Hall 2014, JOP 76(3) [fouirnaies2014financial].
- **Test.** Incumbent share of all campaign money with `campaign_finance.access` 0 vs 0.5.
- **Pass.** Higher with access-oriented giving (direction only). The size is not tested: owners in the model
  already give about 99% to a pro-owner incumbent, so the premium has little room. `access` is not calibrated.

### CV16. Death and ill health end some leaders' terms [calibrated]

- **Target.** Of 3,025 leaders in Archigos (1875-2004): natural death 6.08%, ill health 1.98%, regular exit
  64.63%, irregular 19.07%, foreign removal 2.38%, still in office 5.59%. We found no democracy / autocracy split.
- **Source.** Goemans, Gleditsch and Chiozza 2009, JPR 46(2) [goemans2009archigos] (Archigos 4.1 codebook counts).
- **Test.** Democracies and autocracies pooled, opportunist governors, capture 0.4, term limits on; share of first
  governors' exits by death or ill health.
- **Pass.** 6-12%. **[calibrated]** `personal_stakes.exit_hazard` (0.015 a year).

### CV17. Irregular exits are a real share of leader exits

- **Target.** Archigos: 19.1% irregular (coups, palace removals, revolts, assassinations) plus 2.4% by a foreign
  state. Svolik 2012: of 303 non-constitutional exits of authoritarian leaders, 205 (68%) were by regime
  insiders, 32 by popular uprising, 30 under pressure to democratize, 20 by assassination and 16 by foreign
  intervention.
- **Source.** Goemans et al. 2009 [goemans2009archigos]; Svolik 2012, *The Politics of Authoritarian Rule*
  [svolik2012politics].
- **Test.** Same worlds as CV16; share of exits by coup, coalition removal or forcible removal.
- **Pass.** 10-30%.

### Checked, not used as targets

- **Reformers removed.** Kuris 2014 covers 8 anti-corruption agencies, all of which met pushback. These are
  surviving cases only, and we found no study of removal rates. Indonesia's 2019 KPK law and Guatemala's CICIG
  (closed in 2019) are case documentation only.
- **Bimodal corruption.** The evidence is weak and contested: Herzfeld and Weiss 2007 for; Seldadyo and de Haan
  2011 and Stephenson 2019 against. The WGI bimodality coefficient is 0.48-0.53, under the 0.555 cut-off.
- **Systemic corruption as a collective-action problem.** Persson, Rothstein and Teorell 2013 and Acemoglu and
  Robinson 2000 ("political losers") are design sources for `elite_coalition` and `personal_stakes`. They make
  no numeric predictions.
- **Unequal responsiveness.** Gilens and Page 2014, model 4: elites .76, interest groups .56, average citizens
  .03 (n.s.). The critiques are Enns 2015 (median and 90th-percentile preferences correlate at r = .94), Bashir
  2015 (the median wins 47% of disagreements) and Branham, Soroka and Wlezien 2017 (the rich win about 53%).
  Because the size is unsettled, there is no target; `economic_power` implements the mechanism.
- **Bribe sizes.** McMillan and Zoido 2004: TV owners were paid about 100x what judges and politicians were
  paid. This is design input for the payroll cost of the press, not a target.
- **Voters and information.** Incerti 2020: 0 points of punishment in field experiments vs 32 in surveys. Chong
  et al. 2015: corruption information lowered turnout. These support a small `scandal_cost`.
- **Audits deter.** Avis, Ferraz and Finan 2018: a past audit cuts future corruption by 8%. Covered in spirit by
  V6.
- **Vote buying.** Gonzalez-Ocantos et al. 2012: 24% of Nicaraguan voters were offered a gift (list experiment)
  vs 2% when asked directly. Design input for `voter_behaviour`.

- **Delivery leaks elsewhere.** Olken 2006: 18% of subsidised rice missing in Indonesia. Chaudhury et al. 2006
  (JEP 20(1)): teachers absent 19% and health workers 35% of the time across six countries. Olken and Barron
  2009: bribes are about 13% of the cost of a truck trip in Aceh. Design input for the `extortion` and frontline
  channels, not targets.
- **Pay and audits.** Di Tella and Schargrodsky 2003 (JLE 46(1)): hospital input prices fell 15% under a
  crackdown; wages matter only at intermediate audit intensity. This sets the *shape* of the pay effect in
  `delivery_capture` (largest at middling detection), not its size.
- **Civil-service tenure.** Partnership for Public Service 2024: US federal attrition 5.9-7.6% a year, about 15
  years of tenure. Sets `delivery_capture.tenure_years`.
- **Refusing to leave after an election.** Przeworski: about 1 in 5 elections defeat the incumbent, and fewer end
  in a peaceful change. We found no verified rate of refusals, so the refusal routes (courts, commission, force)
  are mechanisms, not targets.

## Summary

| # | Pattern | Now | Needs |
| --- | --- | --- | --- |
| V1 | Income Gini by system | Free market, safety net pass. State-run and public-owned firms too equal | Recalibrate pay structure in state-run and public-owned firms |
| V2 | Redistribution | Not measured | Market-income Gini metric |
| V3 | Wealth Gini 0.65-0.90 | **Fails** (0.54-0.62 everywhere) | Returns to wealth, inheritance, business ownership concentration |
| V4 | Evasion vs third-party reporting and audits | **Fails by design** | Third-party reporting for wages |
| V5 | Top-earner mobility | Not measured | Elasticity sweep |
| V6 | Audits cut theft about 30% | Not measured | Audit sweep |
| V7 | Transparency and press reduce corruption | Likely passes on sign | Sweep and electoral check |
| V8 | Norms carry over, collapse under enforcement | Not testable | `norm_spread` mod |
| V9 | Output fraud clustered at plan | Not testable | `officials` mod (managers) |
| V10 | Price caps → shortage | State-run shortage **too low** | Stronger planning shortage, black market |
| V11 | Planning: low open unemployment, hidden slack | **Fails** (8.3% unemployment) | Job guarantee in state firms, effort slack, soft budget |
| V12 | Co-ops adjust pay, not jobs | Not measured | Shock test |
| V13 | Open-access commons collapse | Not testable (extraction automatic) | `commons_quota` mod |
| V14 | Communication and chosen sanctions help | Not testable | `talk` and `treaty` mods |
| V15 | Conditional cooperation and punishment | Not testable | `behaviour_types` mod, contribution choice |
| V16 | Arms races and costly war | Partly | Correlation test |
| CV1 | Re-election incentives reduce diversion | Passes (ratio 1.59) after adding the value of the next term | - |
| CV2 | Released audits cost re-election | Passes [calibrated] (9.1 pts) | Larger sample |
| CV3 | Corruption persists | **Fails** at 10 years (0.627 vs >= 0.7; successor selection added) | A slower-moving governor effect, or a smoothed measure like WGI's |
| CV4 | Coalition size and public goods | **Fails** since delivery capture (97.3% vs 99.8%) | Network rents from leaky delivery satisfy small coalitions too; `network_share` is unverified |
| CV5 | State-owned media, tenure and corruption | Passes | - |
| CV6 | Autocrats last longer | Passes | - |
| CV7 | Money and votes | Passes (79.7% better-funded wins; 1.4% flipped by spending) | - |
| CV8 | Union decline and the labour share | Passes [calibrated] | - |
| CV9 | Lobbying and effective tax | Passes (direction) | - |
| CV10 | Profit shifting and a minimum tax | Passes [calibrated] | - |
| CV11 | Independent media and votes | Passes [calibrated] | - |
| CV12 | Transfer leak with captured staff | Passes [calibrated] (82.4%) | - |
| CV13 | Published transfers cut the leak | Passes [calibrated] (cut 75%) | - |
| CV14 | Audits cut missing works money | Passes [calibrated] (cut 30.8%) | - |
| CV15 | Access-oriented giving | Passes (direction only, +0.5 pts) | A size test once owners give less one-sidedly |
| CV16 | Death and ill health exits | Passes [calibrated] (9.8%) | - |
| CV17 | Irregular exits | **Fails** (0% vs 10-30%) | Coups and insider removals of opportunist governors in the mixed-regime test |

Documentation: the paper's appendix should also describe the engine in the ODD format (Overview, Design
concepts, Details), the standard for agent-based models [grimm2020odd], so ABM reviewers can check it quickly.
