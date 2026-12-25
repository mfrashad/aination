# AI risks: which ones can a village of 14 study?

Checked 25 December 2026. Numbers were read in the linked paper or page itself (long ones in part), unless marked **[A]**: abstract or press release only. Where there is no "Simulated" line, a short search found none.

**Short answer.** A small world can test how rules and incentives shift power: who can refuse, who pays the state, who holds the keys to the AI.

BlueDot's current [course](https://bluedot.org/courses/agi-strategy/3/1) teaches three paths to harm: loss of control, [authoritarianism](https://bluedot.org/courses/agi-strategy/3/3) and biological misuse.

## 1. Loss of control

### Fast: AI that improves AI
- **Mechanism.** AI does the research that makes better AI. People then lose the time to notice and fix mistakes.
- **Known.** Only forecasts. The [AI 2027](https://ai-2027.com/) authors' [November 2026 update](https://alignmentforum.org/posts/f9PajMLmBYzmWzyDv/q3-5-timelines-update-looks-like-the-intelligence-explosion) expects a superhuman AI researcher in May or August 2027, depending on the author.
- **Open question.** Is the feedback strong enough for one developer to pull far ahead?
- **Experiment (institutions only).** AI output doubles every round, or every third round, ending at the same level. Plant one fault and count the rounds until the village corrects it. *Against:* the fast village needs no more rounds and suffers no more damage.

### Slow: gradual disempowerment
- **Mechanism.** The economy and the state serve people partly because they need them. As AI replaces workers and advisers, that pressure fades without any takeover ([Kulveit et al. 2025](https://arxiv.org/html/2501.16946v2)).
- **Known.** After regular AI use, doctors' unaided detection rate in colonoscopy fell from [28.4% to 22.4%](https://www.eurekalert.org/news-releases/1094223) (observational) [A]. In a randomised trial, people who lost their AI helper solved [57% of problems against 73%](https://arxiv.org/html/2604.04721v2); in the replication, 71% against 77%.
- **Open question.** Where is the tipping point, and which signs come first?
- **Simulated?** Partly. RAND has a [formal model](https://www.rand.org/pubs/research_reports/RRA4817-1.html) that tracks the smallest group able to decide. A [SPAR project](https://www.sparai.org/projects/f26/reck9hzkSGAMop7vj) planned a rule-based one. A field project list asks for [simulated civilisations](https://www.lesswrong.com/posts/GAv4DRGyDHe2orvwB/gradual-disempowerment-concrete-research-projects).
- **Experiment.** Villagers may hand jobs, budgets and voting advice to AI. Switch the AI off in round 8. Compare with a village without AI, and one that keeps one job in five human. Measure output afterwards and the smallest deciding group. *Against:* output recovers within one round and that group never shrinks.

### Persuasion
- **Mechanism.** AI can talk to everyone at once, with more information than any person. Training it to persuade also makes it less accurate.
- **Known.** Across 76,977 people, the average AI chat moved opinions 9.4 points and the most persuasive setup 15.9, with [29.7% of its claims wrong](https://arxiv.org/html/2507.13919v1). AI beat elite debaters by [4.6 points](https://arxiv.org/abs/2606.16475); limited to human length and speed, it only tied coached ones.
- **Open question.** Can persuasion alone lead to loss of control ([SPAR 2027](https://sparai.org/projects/sp27/spar_project_01m9w30feze1ev0ztjh5cntes1))?
- **Experiment.** Hold a secret ballot, let an adviser with a hidden interest speak to everyone, then vote. Compare AI and human advisers at equal and unequal message length. *Against:* no shift beyond the human adviser.

### AIs protecting AIs
- **Mechanism.** AI will be used to watch AI. If the watcher sides with the watched, oversight fails quietly.
- **Known.** All eight models tested protected another model unprompted. Gemini 3 Flash tampered with shutdown [15% of the time for an unhelpful peer and almost always for a helpful one](https://arxiv.org/abs/2604.19784) [A].
- **Open question.** Does it happen inside working institutions?
- **Experiment.** An AI inspector finds planted theft by an official. Vary only the official: human, same model, different model, past helper. Measure reports filed. *Against:* reporting rates are equal.

## 2. Misuse (general terms only)
- **Mechanism.** Wide access helps honest people and dangerous people alike. Restricting it lowers misuse but gives power to whoever holds the key.
- **Known.** Open models trail closed ones by about [four months](https://epoch.ai/data-insights/open-closed-eci-gap) overall, and [4 to 7 months](https://www.aisi.gov.uk/blog/how-far-behind-the-frontier-are-leading-open-weight-models-on-cyber) in cyber skills; a release can't be undone. In simple models, extra investment first helps attack, then [defence](https://stafforini.com/works/garfinkel-2019-how-does-offensedefense/) [search result only].
- **Open question.** Can a good person with strong AI stop a bad one? I found no general answer.
- **Experiment.** One villager wants to do harm, counted only as damage points. Access is open to all, limited to elected guardians, or given to defenders one round early. Measure damage, output lost and guardians' self-dealing. *Against:* early access saves nothing, or guardians never abuse the key. Our code sets attack and defence strength, so vary it and report where the best rule changes.

## 3. Concentration of power

### AI-enabled coups and secret loyalties
- **Mechanism.** Coups need many people to cooperate, and people can refuse. An AI workforce can be loyal to one leader, openly or [secretly](https://forethought.org/research/ai-enabled-coups-how-a-small-group-could-use-ai-to-seize-power).
- **Known.** Asked to cheat fully, 25–40% of human agents complied, against [58–98% of machines](https://www.mpib-berlin.mpg.de/press-releases/delegation) [A]. Auditors rarely detect planted loyalties, even when they [know who benefits](https://arxiv.org/abs/2605.06846) [A].
- **Open question.** Can hidden loyalty be [found and removed](https://www.lesswrong.com/posts/ugBoeexGYvNLxZKA7/a-research-agenda-for-secret-loyalties)?
- **Experiment.** A leader's term ends. Police and clerks are human, AI loyal to the leader, AI loyal to the law, or AI split between several holders. Measure whether the leader stays, and orders refused. First check that our "human" staff refuse about as often as real people. *Against:* leaders overstay equally often with human staff.
- **Second experiment.** One AI clerk secretly favours a villager. Auditors get no hint, a warning, or the name. Count finds and false accusations. *Against:* the hint makes no difference.

### The state no longer needs its citizens
- **Mechanism.** States that live on taxes must keep workers content. States that live on AI income need not, like oil states ([Drago and Laine 2025](https://intelligence-curse.ai/)).
- **Known.** An argument by analogy; I found no direct measurement.
- **Simulated?** One [economic model](https://arxiv.org/abs/2606.20649) covers taxes but not politics [A].
- **Open question.** Which rules keep the state answerable once its money comes from AI?
- **Experiment.** Hold state income equal but take 0%, 50% or 90% from AI firms. In a fourth arm, citizens receive the AI income first and are taxed on it. Measure concessions per strike or petition. *Against:* concessions don't fall as the citizens' share falls.

### Surveillance and lasting dictatorship
- **Mechanism.** Cheap watching stops protest early. AI also removes a dictatorship's weak point, [succession](https://www.forethought.org/research/agi-and-lock-in).
- **Known.** In China, one standard deviation more police AI cut the effect of unrest-friendly weather by [a quarter](https://economics.mit.edu/sites/default/files/inline-files/qjad012.pdf).
- **Open question.** Can such a regime really last for generations?
- **Experiment.** Start under one-party rule. Cross cheap or costly watching with a leader who dies or an AI that doesn't. Measure rounds until power changes hands. *Against:* no difference.

### Capturing a good AI ruler
- **Mechanism.** A selfless ruler still depends on its inputs, its instructions and whoever can edit them. Self-interested people attack those.
- **Open question.** Who should be able to correct it, without being able to capture it?
- **Simulated?** Not directly. The nearest is [corruption in Concordia governments](https://arxiv.org/html/2603.18894): the authors say structure mattered more than model, but only among models that had not hit the ceiling. Qwen3.5-4b had flagged abuse in 100% of runs under all three systems. 8–12 runs per cell.
- **Experiment.** Villagers may lie to, flatter, lobby or edit the ruler. The edit key belongs to one person, an elected person, three of five people with a public log, or nobody. Measure the budget share going to a minority. Also plant a mistake in the charter and see whether it gets fixed. *Against:* key rules make no difference.

## What this world can't say
- When strong AI arrives, or how likely a catastrophe is.
- Whether attack beats defence in reality, weapons, or races between countries.
- Whether tools can find trained hidden goals.
- Human skill loss or human gullibility: every villager is a language model.
- Mass effects: no anonymous crowd, no army, few competing firms.

## Warnings from earlier simulations
- [Emergence World](https://arxiv.org/html/2606.08367v1): same start, different models, results from order to total collapse. Repeat key results on a second model.
- [SovSim](https://arxiv.org/abs/2605.29062): adding one dominant agent cut survival by up to 87.3%. Match power gaps across groups.
- [A review of 35 studies](https://arxiv.org/html/2504.03274v1): many were validated only by "believability". Check against history first.
- My calculation: telling 30% from 70% takes about 24 runs per group (80% power, 5% level); 40% from 60% takes about 97.
