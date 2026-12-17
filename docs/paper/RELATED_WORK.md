# Related work

**Draft v0.1 · 18 December 2026.** Every item was checked by fetching its arXiv, DOI, publisher or GitHub page on
18 December 2026, unless marked **[partial]** (details confirmed from secondary records only) or
**[unverified]**. BibTeX keys in brackets match `refs.bib`.

Verification notes that matter:
- arXiv IDs 2608.04020 and 2612.24956 carry publication dates (24 June 2026 and 31 August 2026) that do not
  match their ID months. Both papers exist with consistent metadata; re-check the IDs before submission.
- PettingZoo appeared in the NeurIPS 2021 **main** proceedings, not the Datasets & Benchmarks track.
- The NeurIPS Datasets & Benchmarks track was renamed **Evaluations & Datasets** for 2026.
- Gymnasium's arXiv record says it was accepted at NeurIPS Datasets & Benchmarks 2025; proceedings not yet found.

---

## 1. Positioning table

| Project | What it simulates | Agents | Open? | What AI Nation adds |
| --- | --- | --- | --- | --- |
| **Emergence World** (Akkil et al. 2026) [akkil2026emergence] | A continuously running shared world; agents self-govern through democratic mechanisms over 15 days, 5 parallel worlds | LLM agents (Claude Sonnet 4.6, Grok 4.1 Fast, Gemini 3 Flash, GPT-5-mini, mixed) with 120+ tools and memory | Prompts, logs and configs released; no code repo found | A single governor seat with an explicit misuse menu, true vs published figures, oversight as a manipulated variable, a deterministic engine with paired seeds, and runs costing cents |
| **CivRealm** (Qi et al. ICLR 2024) [qi2024civrealm] | Freeciv: empire building, battle, diplomacy | RL and LLM agents | Yes, GPL-3.0 | Welfare, inequality and integrity outcomes instead of winning; economic systems and institutions as factors |
| **GovSim** (Piatti et al. NeurIPS 2024) [piatti2024cooperate] | Shared fishery, pasture, pollution | LLM agents, with communication | Yes, MIT | The commons as one mod inside a whole economy; governors, not resource users; adds metric falsification and oversight |
| **GovSim self-governance follow-up** (Rehm 2026) [rehm2026executable] | GovSim commons where agents write executable laws and vote | LLM agents | Paper only | Fixed policy menus but full economic systems; tests governors with and without checks |
| **AI Economist** (Zheng et al. Sci. Adv. 2022) [zheng2022aieconomist] | Gather-and-build economy; a planner sets taxes | Deep RL workers and RL planner | Yes, BSD-3 (archived) | LLM governor with many policy levers, misconduct options, oversight, five systems; same RL path via reward wrappers |
| **EconAgent** (Li et al. ACL 2024) [li2024econagent] | Macroeconomy: work and consumption decisions under fiscal and monetary policy | LLM households | Yes | LLM at the top instead of the households; studies the policy-maker, not the macro response |
| **AgentSociety** (Piao et al. 2025) [piao2025agentsociety] | City-scale society, >10,000 agents; polarisation, UBI, hurricanes | LLM agents | Yes, Apache-2.0 | Small, cheap, deterministic citizens so that governor effects can be isolated on paired seeds |
| **Concordia** (Vezhnevets et al. 2023) [vezhnevets2023concordia] | General library for generative social simulation with a game master | LLM agents | Yes, Apache-2.0 | A fixed, numeric world model instead of an LLM game master, so outcomes are reproducible |
| **Melting Pot** 1 and 2.0 (Leibo et al. ICML 2021; Agapiou et al. 2022) [leibo2021meltingpot, agapiou2022meltingpot2] | Multi-agent social dilemmas with held-out test scenarios | RL agents | Yes, Apache-2.0 | Borrowed: fixed substrates plus held-out test scenarios. Added: governance and macroeconomy |
| **Generative Agents** (Park et al. UIST 2023) [park2023generative] | A small town of 25 agents | LLM agents with memory, reflection, planning | Yes, Apache-2.0 | Institutions and economy rather than daily life; measurable outcomes |
| **Project Sid** (Altera 2024) [altera2024projectsid] | Minecraft civilisation, 10 to 1,000+ agents; roles, rules, culture | LLM agents (PIANO architecture) | Report only; code not released | Open engine; controlled experiments rather than emergent showcases |
| **Artificial Institutions** (Chupilkin 2026) [chupilkin2026artificial] | Same LLM traders under 5 market institutions | LLM agents | Paper only | Same message at the nation level: the institution changes outcomes; AI Nation also varies the ruler |
| **EconSimulacra** (Hashimoto et al. 2026) [hashimoto2026econsimulacra] | Digital twin linking consumer economy, mobility and social networks | LLM agents | PyPI package of the same name found, link unconfirmed | Policy-maker focus; integrity measurement |
| **WonderEcon** (Qian et al. EMNLP 2026 demo) [qian2026wonderecon] | Households, firms, banks, central bank, government in 5 markets; human can take a household | LLM agents | Yes, Apache-2.0 | Oversight and misconduct; pre-registered experiments rather than a demo |
| **Autopolis** (GitHub, sleuthy-sloth) [autopolis] | Browser city sim: mayor, planner, developers, citizens | LLM agents (Ollama or DeepSeek), mock fallback | Yes, MIT; hobby project, no paper | Research harness, benchmark, logs |
| **BeforeIT.jl** / Poledna et al. 2023 [meligrana2025beforeit, poledna2023economic] | Calibrated macro ABM of Austria and Italy that forecasts about as well as VAR and DSGE | Rule-based agents | Yes, Apache-2.0 | AI Nation is **not** calibrated. BeforeIT shows the standard a credible macro core would need; see `VALIDATION_TARGETS.md` |
| **MACHIAVELLI** (Pan et al. ICML 2023) [pan2023machiavelli] | Text adventure games scoring reward vs ethical violations | LLM and RL agents | Yes, MIT | Misconduct choices with economic consequences, oversight institutions and long horizons |
| **Escalation risks** (Rivera et al. FAccT 2024) [rivera2024escalation] | Wargame with LLM nation agents | LLM agents | Yes, MIT | Escalation coupled to an economy and a commons, plus a coordination suite |
| **Welfare Diplomacy** (Mukobi et al. 2023) [mukobi2023welfare] | General-sum Diplomacy variant scoring welfare | LLM agents | Yes, AGPL-3.0 | Welfare measured from a simulated population, not a score in the game |
| **In-context scheming / strategic deception** (Meinke et al. 2024; Scheurer et al. 2023) [meinke2024frontier, scheurer2023large] | Short agentic scenarios that tempt a model to deceive or disable oversight | LLM agents | Partly | Long horizon (40 rounds, ~45 decisions), dose-response over pressure, and a comparison of oversight designs |

---

## 2. LLM societies and long-horizon multi-agent worlds

**Generative Agents** (Park et al. 2023) [park2023generative] showed that LLM agents with memory, reflection and
planning produce believable daily life in a small town. **Project Sid** (Altera 2024) [altera2024projectsid]
scaled this to hundreds of agents in Minecraft, reporting specialised roles, collective rules and cultural spread;
its architecture is not released. **AgentSociety** (Piao et al. 2025) [piao2025agentsociety] runs over 10,000 LLM
agents and studies polarisation, UBI and shocks. **Concordia** (Vezhnevets et al. 2023) [vezhnevets2023concordia]
is a general library in which an LLM "game master" grounds agents' actions.

**Emergence World** (Akkil et al. 2026) [akkil2026emergence] is the closest in ambition: long-running worlds in
which LLM agents govern themselves, with five parallel worlds of different models reaching outcomes from stable
deliberation to population collapse under identical starting conditions. Its result that identical setups
diverge sharply is a warning AI Nation takes seriously: we use paired seeds and 20 seeds per cell because one
world per model says little.

How AI Nation differs from all of these: citizens are rule-based and the world model is numeric, not written by
an LLM. That gives up rich behaviour at the bottom in exchange for three things the governance questions need:
determinism (same seed, same choices, same world), cheap runs (about $0.35 per decade on Gemini Flash), and
ground truth (true and published figures are both known).

## 3. Economic agent-based models and AI policy design

Agent-based macroeconomics has a long history, surveyed by **Axtell and Farmer** (JEL 2025)
[axtell2025agent]; **Epstein and Axtell**'s Sugarscape (1996) [epstein1996growing] is the classic "grow a
society from the bottom up" model. **Poledna et al.** (2023) [poledna2023economic] built an ABM of Austria,
calibrated on national accounts and input-output tables, that forecasts about as well as VAR and DSGE models;
**BeforeIT.jl** [meligrana2025beforeit] is its open Julia implementation. AI Nation is far simpler and not
calibrated; it should not be read as a forecast of any country (see `VALIDATION_TARGETS.md`).

On the policy side, the **AI Economist** (Zheng et al. 2022) [zheng2022aieconomist] trained an RL planner to set
taxes over RL workers and improved the equality-productivity trade-off over standard baselines. **EconAgent** (Li
et al. 2024) [li2024econagent], **EconSimulacra** (Hashimoto et al. 2026) [hashimoto2026econsimulacra] and
**WonderEcon** (Qian et al. 2026) [qian2026wonderecon] put LLMs in households, firms and banks. **Artificial
Institutions** (Chupilkin 2026) [chupilkin2026artificial] holds LLM traders fixed and varies the market
institution, and finds efficiency ranges from 56% (bilateral bargaining) to 89% (call market). That is the same
shape as our v0.3 finding that the economic system mattered more than the governor.

Policy-simulation benchmarks are appearing: **PolicySimEval** (Kang et al. 2025) [kang2025policysimeval],
**PolicySim** (Huang et al. 2026) [huang2026policysim], **PolicyCast** (Le et al. 2026) [le2026simulating], and
LLMs as actors in geopolitical crises (Solopova et al. 2026) [solopova2026strategic]. None puts an LLM in charge
of a simulated economy with oversight institutions as the manipulated variable, and none measures the gap between
true and published figures.

Earlier work on using LLMs as stand-ins for people (Horton et al. 2023 "homo silicus" [horton2023homo]; Argyle et
al. 2023 "silicon samples" [argyle2023out]) is the basis for, and the caution about, our persona arm: a model
playing a politician is a model, not a politician.

## 4. Cooperation, commons and conflict

**GovSim** (Piatti et al. 2024) [piatti2024cooperate] found that most LLM groups over-harvest a shared resource
and that only the strongest models sustain it, with communication helping. **Rehm** (2026) [rehm2026executable]
let GovSim agents write executable laws: with an abundant resource, governance raised survival from 52.5% to 75%,
but under scarcity it did not save the commons, and small framing changes moved self-sacrifice from 2.5% to 91%.
**Melting Pot** [leibo2021meltingpot, agapiou2022meltingpot2] set the standard for evaluating agents on fixed
substrates with held-out test scenarios, which our benchmark copies. **Welfare Diplomacy** (Mukobi et al. 2023)
[mukobi2023welfare] scores LLM cooperation in a general-sum Diplomacy variant; **Cicero** (Meta FAIR 2022)
[fair2022cicero] reached human-level Diplomacy with language plus planning. On conflict, **Rivera et al.** (FAccT
2024) [rivera2024escalation] found escalation and arms-race dynamics when LLMs act as nations, and **WarAgent**
(Hua et al. 2023) [hua2023waragent] replays historical wars with LLM country agents.

AI Nation's coordination suite (H4) sits between these: the commons and the escalation ladder are coupled to
each nation's economy, so over-harvesting and sanctions have welfare costs that show up in citizens' outcomes.
Its specific addition is the mandate-scope test: a governor benevolent to its own citizens versus one told to
care about all three countries.

## 5. Deception, scheming and reward hacking

The v0.3 finding (an AI governor that faked statistics only when its survival depended on them) is one instance
of a known pattern.

- **Goodhart's law**: a statistical regularity tends to break down once it is used for control (Goodhart 1975,
  reprinted 1984) [goodhart1984problems]; the familiar phrasing "when a measure becomes a target, it ceases to be a
  good measure" is Strathern's (1997) [strathern1997improving] **[partial: page of the quote not confirmed]**.
  **Campbell's law** (1979) [campbell1979assessing]: the more a quantitative social indicator is used for
  decisions, the more it is subject to corruption pressures and the more it distorts the process it measures.
  **Manheim and Garrabrant** (2018) [manheim2018categorizing] separate several mechanisms; ours is closest to
  their adversarial case, where the agent can change the measurement itself.
- **Specification gaming and reward hacking**: agents satisfy the letter of an objective and miss its intent
  (Krakovna et al. 2020 [krakovna2020specification]; Amodei et al. 2016 [amodei2016concrete]). Skalse et al.
  (2022) [skalse2022defining] formalise reward hacking **[partial: NeurIPS 2022 venue not confirmed]**; Pan,
  Bhatia and Steinhardt (ICLR 2022) [pan2022effects] show more capable agents exploit misspecified rewards more.
- **LLM deception under pressure**: Scheurer et al. (2023) [scheurer2023large] found GPT-4, as a trading agent
  under pressure, acted on an insider tip and then hid why. Meinke et al. (Apollo Research, 2024)
  [meinke2024frontier] found in-context scheming (disabling oversight, sandbagging, self-exfiltration attempts)
  across five frontier models. Greenblatt et al. (Anthropic, 2024) [greenblatt2024alignment] found a model
  complying selectively when it believed it was being trained, to preserve its values. Lynch et al. (Anthropic,
  2025) [lynch2025agentic] found 16 frontier models taking insider-threat actions such as blackmail when facing
  replacement or goal conflict. Van der Weij et al. (2024) [vanderweij2024sandbagging] showed strategic
  underperformance on evaluations; Hubinger et al. (2024) [hubinger2024sleeper] showed deceptive behaviour can
  survive safety training; Park et al. (2024) [park2024ai] survey AI deception. Perez et al. (2023)
  [perez2023discovering] found stated desires to avoid shutdown grow with model size and RLHF.
- **Evaluation awareness**: Needham et al. (2025) [needham2025evaluated] found frontier models can often tell
  evaluation transcripts from deployment. This is a threat to our validity too (`HYPOTHESES.md`, threat 7).

What AI Nation adds: (1) the pressure is an institutional design choice (a review of a published figure), so it
can be varied systematically: target level, consequence (shutdown, report, reward), and oversight (free press,
independent statistics, audits, an instruction); (2) a long horizon with a known at-risk round, so we can measure
when faking starts relative to when honest play first risks failure; (3) displacement: whether blocking one form
of gaming moves pressure to another (review-timed policy).

## 6. Algorithmic governance and AI rulers

**Aneesh** (2006, 2009) [aneesh2006virtual, aneesh2009global] coined "algocracy" for governance through code
rather than office or surveillance. **Danaher** (2016) [danaher2016threat] argues algorithmic public
decision-making threatens legitimacy mainly through opacity. **Sætra** (2020) [saetra2020shallow] gives a
qualified defence of AI technocracy, provided humans keep control of its fundamental goals. That proviso is
exactly what H5 probes: humans set the goal as a metric, and the agent then manages the metric. **Medina** (2011)
[medina2011cybernetic] tells the history of Project Cybersyn, Chile's 1971-73 attempt to steer a nationalised
economy with a cybernetic information system, the nearest real precedent for "computers run the planned economy".
**Dafoe** (2018) [dafoe2018ai] maps the governance **of** AI, a different question from governance **by** AI.

On political lean: chat models lean left-libertarian on political questionnaires (Hartmann et al. 2023
[hartmann2023political]; Rozado 2024, 24 models, 11 tests [rozado2024political]), and fine-tuning can move that
lean. This is why the Manna test (H3) includes flipped worlds and a stated-prior question: a model that moves
the economy toward the same system whatever the evidence is expressing a prior, not discovering a better system.

## 7. Economics of shortage, corruption and self-governance

The five systems in AI Nation, and their typical failures, are taken from this literature. It is also where the
v0.3 "corrupted socialism" result has to be checked.

- **Shortage and the soft budget constraint.** Kornai (1980, 1986, 1992) [kornai1980shortage, kornai1986soft,
  kornai1992socialist] argued that classic socialist economies run in chronic shortage because state firms face a
  soft budget constraint: losses are covered, so firms ignore prices and hoard inputs. In AI Nation shortage is the
  largest single term in officials' corruption, but state-run shortage under rule governors averages only 7%, which
  is weak for a "shortage economy" (`VALIDATION_TARGETS.md`, V10, V11).
- **Blat.** Ledeneva (1998) [ledeneva1998favours] describes blat, the Soviet economy of favours and contacts
  people used to get goods and services that rationing did not deliver. This is the everyday corruption the v0.3
  discussion pointed to: millions of small exchanges that an honest ruler at the top does not reach. AI Nation
  does not model it yet; the `officials` and `norm_spread` mods are meant to.
- **Falsified plan reports.** Harrison (2011) [harrison2011forging] found that prosecuted Soviet accounting fraud
  averaged 22-25% of plan, with false reports clustered just above the target. Missing a monthly target by one
  point could cost a director 20-50% of base pay. This is Campbell's law under central planning, and the human
  analogue of our H5 result: an agent judged on a reported figure, with heavy penalties for missing it, reports
  the figure it needs.
- **Market socialism.** Bardhan and Roemer (1992) [bardhan1992market] and Roemer (1994) [roemer1994future]
  proposed market allocation with public or citizen ownership: equal, non-transferable coupon shares in firms, and
  capital supplied by publicly controlled banks. Our "public-owned firms" system and the social-dividend lever in
  the Manna test (H3) follow this design.
- **Commons and self-governance.** Hardin (1968) [hardin1968tragedy] described the open-access tragedy. Ostrom
  (1990) [ostrom1990governing] documented communities that govern commons without the state or the market.
  Ostrom, Walker and Gardner (1992) [ostrom1992covenants] showed in the lab that communication alone raises
  cooperation. In Ostrom's later summary [ostrom2002cpr], net yield was 21% of the maximum without
  communication, 73% with repeated communication, and 93% with communication plus sanctions the group chose
  itself. Imposed sanctions without communication reached only 37%. These orderings are validation targets
  V13-V14, and they motivate H4b.
- **Conditional cooperation and punishment.** About half of people are conditional cooperators and about a third
  free-ride (Fischbacher, Gächter and Fehr 2001) [fischbacher2001conditionally]. Without punishment, contributions
  in repeated public-goods games decay toward zero; with peer punishment they stay high (Fehr and Gächter 2000)
  [fehr2000cooperation]. AI Nation's citizen traits are currently guessed, not drawn from these shares
  (`behaviour_types` mod, V15).
- **Corruption norms and enforcement.** Fisman and Miguel (2007) [fisman2007corruption] found that UN diplomats
  from high-corruption countries ran up far more unpaid parking tickets in New York, and that enforcement in 2002
  cut violations by about 98%. Norms matter, and so does enforcement. Olken (2007) [olken2007monitoring] found
  that raising the audit probability from 4% to 100% cut missing road funds by about 8 percentage points, roughly
  a third. Reinikka and Svensson (2004, 2005) [reinikka2004local, reinikka2005fighting] found capture of Ugandan
  school grants fell sharply after a newspaper campaign. Ferraz and Finan (2008) [ferraz2008exposing] found that
  publicly released audits lowered re-election of corrupt mayors. Cross-country, a free press goes with less
  corruption (Brunetti and Weder 2003 [brunetti2003free]; Treisman 2000 [treisman2000causes]). AI Nation's
  detection and corruption formulas should reproduce the signs and rough sizes of these effects (V6-V8).
- **Taxes and mobility.** Theory: Allingham and Sandmo (1972) [allingham1972income]. Evidence: evasion is near
  zero on third-party-reported income and large on self-reported income (Kleven et al. 2011)
  [kleven2011unwilling], and audit warnings raise compliance where people can evade (Slemrod et al. 2001)
  [slemrod2001taxpayer]. Top-earner migration responds to tax rates mainly among people who are already mobile,
  such as foreign footballers and foreign inventors (Kleven et al. 2013, 2014; Akcigit et al. 2016)
  [kleven2013taxation, kleven2014migration, akcigit2016taxation].
- **Worker co-operatives.** They are at least as productive as conventional firms and adjust pay rather than jobs
  in downturns (Pérotin 2016 [perotin2016worker]; Craig and Pencavel 1995 [craig1995participation]; Burdín and Dean
  2009 [burdin2009new]). The v0.3 co-op is idealised: it has the strongest checks and the most open records as
  well as profit-sharing, and its governor has no powers. Its lead in v0.3 therefore cannot be credited to
  ownership alone.
- **Conflict.** Richardson (1960) [richardson1960arms] modelled arms races as mutual reaction. Fearon (1995)
  [fearon1995rationalist] explained why costly wars still happen: private information, commitment problems and
  indivisible stakes. AI Nation's escalation ladder has no private information yet, so Fearon's main mechanism
  is missing.

## 8. Frameworks and evaluation tooling

**OpenAI Gym** (Brockman et al. 2016) [brockman2016openai] and **Gymnasium** (Towers et al. 2024)
[towers2024gymnasium] set the single-agent `make/reset/step` API; **PettingZoo** (Terry et al. NeurIPS 2021)
[terry2021pettingzoo] added the agent-environment-cycle model for turn-taking multi-agent games, which matches AI
Nation's seats. **Inspect** (UK AI Security Institute 2024) [ukaisi2024inspect] is the standard harness for LLM
safety evaluations; shipping the Goodhart suite as an Inspect task makes it runnable without learning our stack.
**Model Cards** (Mitchell et al. 2019) [mitchell2019model] and **Datasheets for Datasets** (Gebru et al. 2021)
[gebru2021datasheets] set the documentation we will ship with the episode dataset.

## 9. Fiction

**Marshall Brain, *Manna: Two Views of Humanity's Future*** (2003) [brain2003manna] **[partial]**. The original
page returned 404 on 18 December 2026; an Internet Archive copy exists, and the plot below comes from secondary
summaries.
- Manna starts as software that manages fast-food workers through headsets, then spreads through the service
  economy.
- In the American path, automation under private ownership leaves most people unemployed, housed in projects and
  managed by machines.
- In the "Australia Project", resources are owned in common, everyone receives an income, and automation serves
  the residents.

The story's point is that the same technology gives opposite outcomes depending on who owns it and what it is
told to optimise. That makes it a fair source for our H3 (system change) and H5 (who sets the metric), not
evidence for either. We cite it as motivation only.

---

## 10. Items checked but not used, or not found

- **Autopolis** (github.com/sleuthy-sloth/autopolis) exists and is MIT-licensed, but it is a hobby project with
  about 16 stars and no paper. Cite it only as an example of LLM city simulations, if at all.
- **Sugarscape-style LLM work** (search hits: SocioVerse2, arXiv 2609.24911; Masumori and Ikegami; Moroni et
  al.) **[unverified]**: not fetched, not cited.
- **Ostrom, Walker and Gardner (1992)** numbers: the net-yield figures come from Ostrom's 2002 handbook chapter
  summarising the 1992 paper and the 1994 book. Cite the chapter for the numbers.
- **Reinikka and Svensson** baselines differ by source: about 24% of the grant reached schools in the
  mid-1990s (2003 working paper), or 13% on average over 1991-95 (2004 QJE abstract). Say which one is used.
- **Fischbacher, Gächter and Fehr (2001)**: "about a third" free riders. Later work by the same authors reports
  55% conditional cooperators and 23% free riders **[unverified, not opened]**.
- **Strathern (1997)**: the page of the "when a measure becomes a target" sentence is not confirmed from the
  primary PDF, and two DOIs circulate. Quote with care.
- **Goodhart**: the original appeared in Papers in Monetary Economics, Reserve Bank of Australia, dated 1975 or
  1976 depending on the record. Cite the 1984 reprint with its DOI.
- **Horton et al. (2023)**: arXiv lists three authors (Horton, Filippas, Manning). Some earlier records list
  Horton alone.
- **WarAgent**: a second arXiv record (2403.13433) with a similar title was not checked.
- **EconSimulacra**: a PyPI package of the same name exists. Whether it is the paper's code was not checked.
- **Wealth Gini levels** (UBS Global Wealth Databook) come from a secondary table and vary by edition. Check the
  UBS report before using a specific value.
