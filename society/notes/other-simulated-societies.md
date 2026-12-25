# Other simulated societies, and which mechanisms matter most

Read on 25 December 2026. **F** = opened the full text and read the parts used here (not every page). **A** = abstract only. **S** = only seen in a search result, so check it before citing.

## Short version

- I found no study that starts the same people under private and under state ownership and runs them for decades. The closest compares corruption under "communist", "socialist" and "federal" templates, with institutions as the agents.
- The model behind the agents can change the outcome a lot, so one model and one run proves little. (The corruption paper below argues that the rules mattered more than the model, except where a model failed every time.)
- Models know the famous theories, and may act out the textbook.

## 1. What others built

| Study | Agents and time | Free text or code | How it was checked | Main result and weak point |
|---|---|---|---|---|
| [Generative Agents](https://arxiv.org/abs/2304.03442) F | 25, two days | Text plans, game world in code | People ranked how believable they were | Spread a party invitation. Invented memories, too formal |
| [Project Sid](https://arxiv.org/abs/2411.00114) F | 500 analysed; runs over 1,000 became unresponsive | Text talk and votes, Minecraft physics | Own benchmarks | Tax test lasted 20 minutes. Agents lack drives such as survival |
| [AgentSociety](https://arxiv.org/abs/2502.08691) F | Over 10,000 | Text minds, coded city and economy | Direction compared with four real cases | $1,000 a month raised spending and lowered depression, like Texas |
| [OASIS](https://arxiv.org/abs/2411.11581) F | Up to 1 million | 21 fixed social media actions | Error against real post spread | Social media only |
| [EconAgent](https://arxiv.org/abs/2310.10436) F | 100, 240 months | Two choices (work, spend), rest code | Phillips curve (-0.62), Okun's law (-0.92) | No politics, no ownership |
| [AI Economist](https://arxiv.org/abs/2108.02755) A | Not language models | All code | Known optimal tax in simple cases | Agents gamed taxes |
| [LLM Economist](https://arxiv.org/abs/2507.15815) F | Up to 100 | Text utilities, coded taxes | Compared with a standard tax formula | One small model, fixed skills |
| [WonderEcon](https://arxiv.org/abs/2612.24956) F | 156, 13 months | Text reasoning, coded markets | Direction of six economic principles, four models | No comparison with real data yet |
| [Artificial Leviathan](https://arxiv.org/abs/2406.14373) F | 9, 85 runs | Choice from farm, trade, rob | Hobbes's theory | All submit to one ruler; violent robbery fell 96.8%. May be recall of Hobbes |
| [Dizaji](https://arxiv.org/abs/2411.17724) F | Small worlds, on AI Economist and Concordia | Mixed | None outside the model | His earlier learning-agent work: libertarian is richer, less equal. **One run per setting** |
| [I Can't Believe It's Corrupt](https://arxiv.org/abs/2603.18894) F | Government bodies, on Concordia | Free text plus game master | Separate model as judge, 200 segments checked by people | See below |
| [Concordia Island](https://arxiv.org/abs/2612.16981) F | 100, two weeks | Free text, game master | Psychology questionnaires, job loss and mugging shocks | Long runs slid into "conspiracy paranoia" |
| [Pokhara town](https://arxiv.org/abs/2609.11108) F | 100, up to 26 weeks, 91 runs | Tool calls, money conserved in code | Books recomputed twice | Money froze: 96.7% of a cash gift was still unspent; 0.3% of prices ever changed |
| [Emergence World](https://arxiv.org/abs/2609.17320) F | 8 worlds of 10, mostly 16 days | Free tools, coded credits | None; one run per world | Richest agent held 22% to 78% of wealth depending on the model |
| [SovSim](https://arxiv.org/abs/2605.29062) F | 4, 12 rounds, 11 models | Text choices, coded resource | Compared with equal power | One dominant agent cut survival by 64.9% on average |

[CivRealm](https://arxiv.org/abs/2401.10568) (A) is a Civilization-style test of game skill, not of societies; language-model agents struggled with the full game.

**The corruption paper needs care.** Share of runs with a governance failure, for communist / socialist / federal: 87.5 / 30 / 75% with gpt-5-mini, but 40 / 10 / 80% with Claude Sonnet 4.5. "Socialist" was lowest for both of these models; only communist and federal swapped places. Two of the four Qwen models (4b and 9b) hit 100% under all three. Each cell is only 8 to 12 runs, so the 95% ranges are very wide (87.5% means 47 to 99.7%, 40% means 12 to 74%), and the swap could be chance. The authors conclude that the governance structure drove results more than the model did, except where a model was already at 100%. They warn against reading this as evidence on real regimes.

## 2. How to check a model, and the best critiques

- **Pattern-oriented modelling** ([Grimm and others 2005](https://doi.org/10.1126/science.1116681), S): one pattern is too easy to match, so test against several at once and use them to reject versions of the model.
- **Validation is weak in this field** ([Larooij and Törnberg 2025](https://arxiv.org/abs/2504.03274), F): of 35 papers, many rely only on "believability".
- **Agents know the test** ([PIMMUR](https://arxiv.org/abs/2509.18052), F, version 4, September 2026): the audit now covers 576 studies in 350 papers. 91.1% of the papers broke at least one of six validity rules, only 2.4% of the studies met all six, models named the experiment in 65.2% of cases, and 50.6% of prompts fixed the result in advance. Some published effects vanished or reversed in a clean rerun. (Version 2 gave 90.7%, 47.6% and 65.3% from a much smaller audit; do not quote those.)
- **Memory, not emergence** ([Barrie and Törnberg 2025](https://arxiv.org/abs/2505.23796), F): the agents may repeat findings from their training data. The original authors [disagree](https://arxiv.org/abs/2506.18600) (S).
- **Reproducing a pattern is not explaining it** ([Zhao and others 2026](https://arxiv.org/abs/2605.12824), A).

"State ownership leads to one-party rule" is almost surely in every model's training data (my inference), so seeing it happen is weak evidence. It is stronger if it survives neutral names and disappears when the mechanism is switched off.

## 3. Mechanisms, ranked

The ranking is my judgement; no single study ranks them all.

### Concentration of wealth

| Rank | Mechanism | Number for the code |
|---|---|---|
| 1 | Return on capital above growth | 6.0% a year against 3.1% growth ([Jordà and others](https://fraser.stlouisfed.org/files/docs/historical/frbsf/workingpapers/frbsf_wp2017-25.pdf), F, 2017 draft). My arithmetic: +26% against +13% per round, and a fourfold gain on the economy in 50 years if nothing is spent |
| 1 | The rich earn higher returns | 18 points between the 10th and 90th percentile of net worth, 10 after tax, Norway ([Fagereng and others 2020](https://web.stanford.edu/%7Epista/FGMP.pdf), F). **Do not code this as "the rich earn 18 points more".** Much of the gap comes from people near the bottom whose debts make their return negative. For financial wealth alone the same gap is 1.6 points (from -0.44% to 1.15%), and the average return on net worth is 3.8%. Capital risk, not wages, makes the top tail ([Benhabib and others 2011](https://nber.org/papers/w14730), A) |
| 2 | Inheritance | 50 to 60% of private wealth in Europe around 2010, 70 to 80% before 1914 ([Alvaredo and others](https://assets.publishing.service.gov.uk/media/57a0899940f0b652dd0002e8/60957_AlvaredoGarbintiPiketty2015.pdf), F) |
| 3 | Weak taxes on the rich | Lower tax progressivity is "the most important driver" of the US rise since the late 1970s ([Hubmer and others](https://www.nber.org/books-and-chapters/nber-macroeconomics-annual-2020-volume-35/sources-us-wealth-inequality-past-present-and-future), A) |
| 4 | Housing and rent | Housing went from about 3% to 9% of net private income on average across the G7 countries (1950 to 2010) and explains the whole long-run rise in capital's share. In the US alone it went from 5.3% (1950s) to 8.2% (2000s) ([Rognlie 2015](https://www.brookings.edu/wp-content/uploads/2016/07/2015a_rognlie.pdf), F, table 1) |
| 5 | Scale and mergers | US markups rose from 21% to 61% over cost, 1980 to 2016, driven by the top firms ([De Loecker and others 2020](https://econpapers.repec.org/RePEc:oup:qjecon:v:135:y:2020:i:2:p:561-644), A) |
| 6 | Buying influence | A policy passes about 18% of the time with low elite support, 45% with high ([Gilens and Page 2014](https://journalistsresource.org/politics-and-government/the-influence-of-elites-interest-groups-and-average-voters-on-american-politics/), S; its reading is [disputed](https://journals.sagepub.com/doi/pdf/10.1177/2053168015608896)) |
| 7 | Schooling | Top 1% children are over twice as likely to enter elite US colleges as middle-class children with the same scores ([Chetty and others](https://www.nber.org/papers/w31492), A) |
| ? | Credit | No number found that I trust; vary it |

### Authoritarian rule

| Rank | Mechanism | Evidence |
|---|---|---|
| 1 | Control of jobs and money | "Almost all statist economies are authoritarian" ([Way and Levitsky 2025](https://www.journalofdemocracy.org/articles/can-capitalism-save-democracy/), F). In 27 post-communist countries, state careers lowered support for democracy under autocracy ([Rosenfeld 2020](https://illiberalism.org/state-dependency-and-the-limits-of-middle-class-support-for-democracy), A). Correlations; the first is an essay |
| 2 | The inner circle | Of 303 dictators who lost power outside the rules (1946 to 2008), insiders removed 205 (68%) and popular uprisings 32 ([Svolik 2012](https://www.cambridge.org/core/product/identifier/9781139176040/type/book), F, chapter 1) |
| 3 | Police loyalty | Defection by the security forces had by far the largest effect on whether peaceful campaigns succeeded ([Stephan and Chenoweth 2008](https://www.belfercenter.org/sites/default/files/legacy/files/IS3301_pp007-044_Stephan_Chenoweth.pdf), F). **Do not use "46 times" as a probability.** The paper does say it, but 46.5 is a ratio from a regression on 94 campaigns, measured against failure. Only 52% of the successful peaceful campaigns had defections, and 53% of all peaceful ones succeeded, so the plain success rate can be at most about 3 times higher with defections (my arithmetic). Across violent and peaceful campaigns facing a crackdown the ratio is 4.4 |
| 4 | The press | One independent TV channel cut the ruling party's vote by 8.9 points in Russia in 1999 ([Enikolopov and others 2011](https://econreadinggroup.github.io/assets/Enikolopov%20et%20al.%20(2011,%20AER).pdf), F) |
| 5 | Coordinating protest | Chinese censors removed about 13% of posts, aiming at group action, not criticism ([King and others 2013](https://gking.harvard.edu/publications/how-censorship-china-allows-government-criticism-silences-collective-expression), F). Peaceful campaigns won 53%, violent ones 26% (Stephan and Chenoweth) |
| 6 | Purges | More likely when elites are temporarily too weak to stage a coup, such as just after one ([Sudduth](https://strathprints.strath.ac.uk/58841/1/Sudduth_CPS_2016_Strategic_logic_of_elite_purges_in_dictatorships.pdf), A) |
| 7 | Who gets picked | Insecure rulers prefer loyal over able helpers ([Egorov and Sonin 2011](https://www.kellogg.northwestern.edu/academics-research/research/detail/2011/dictators-and-their-viziers-endogenizing-the-loyalty-competence-trade/), A, theory). I found no number for "ruthless people rise" |

State ownership of the main sectors is also among the best predictors of corruption, in 1980s data ([Quinn 2008](https://ideas.repec.org/a/taf/ginixx/v34y2008i1p84-128.html), A).

**Fairness warning.** Way and Levitsky also note that big business backed dictators in 1930s Germany and Cold War Latin America. The private country must be able to turn authoritarian too, and the state country must be able to stay free.
