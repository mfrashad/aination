# What already exists, and what we build on

Checked on 24 December 2026. We read the code of Concordia, WonderEcon, the AI Economist, the LLM Economist and GovSim, each only in the parts that matter to us. For the other projects we read the papers.

**The decision:** AI Nation runs on [Concordia](https://github.com/google-deepmind/concordia), and takes its economic rules from published projects where they exist. The first working version is in [`economy/`](../economy/README.md). Until now we had our own engine and argued against Concordia, because its game master is usually a language model that decides what happens. That was wrong: Concordia also has a game master whose every answer comes from code, and a ledger that language models can't change.

## The short version

| Project | What runs it | Who the AIs are | Who owns the firms? | Can we build on it? |
|---|---|---|---|---|
| [Concordia Island](https://arxiv.org/abs/2612.16981) (Dec 2026) | Concordia | 100 residents of a town | firms aren't modelled | **Yes, this is our base.** Apache-2.0, last change 22 Dec 2026 |
| [WonderEcon](https://arxiv.org/abs/2612.24956) (2026) | its own engine, with CAMEL for the AI calls | 140 households, 12 firms, 2 banks, a central bank and a government | households can hold shares, but we found no profit paid out to them | Yes, for its market rules and its validity check. Apache-2.0 |
| [The AI Economist](https://github.com/salesforce/ai-economist) (2020–2022) | its own engine (Foundation) | learning agents, not language models | nobody, people gather, build and trade by themselves | Yes, for its formulas. BSD-3, but the project is archived |
| [LLM Economist](https://arxiv.org/abs/2507.15815) (2025) | its own code | workers and one tax planner | there are no firms | Yes, for its planner and its population data. MIT |
| [GovSim](https://arxiv.org/abs/2404.16698) (2024) | its own code | 5 people who share a lake, a pasture or a river | nobody, it is a shared resource | Yes, for how it scores a model. MIT |
| [I Can't Believe It's Corrupt](https://arxiv.org/abs/2603.18894) (2026) | Concordia | officials in three kinds of government | there is no economy | Only the paper so far. Its result is our starting point for corruption |
| [Dizaji](https://arxiv.org/abs/2411.17724) (2024) | a changed copy of Concordia, and a changed AI Economist | 6 people under three kinds of government | nobody | Only as related work. The copy of Concordia is from 2024 |
| [Simulating a Post-Automation Economy](https://arxiv.org/abs/2606.20649) (Wossnig, 2026) | formulas only | none, 2,000 households follow formulas | households, some far more than others | Only the paper so far. It shows which taxes are worth testing |

## What each one did, and what we take from it

### Concordia and Concordia Island

- **The experiment.** 100 residents live through about 12 days. Half of them lose their job on day 6, because an AI replaced them, or have their phone stolen in a second experiment. The paper crosses five language models with three ways of deciding. Losing a job lowers life satisfaction for the rest of the run in the most detailed kind of agent. The simplest kind drops too, but is soon back to normal, as if it forgot.
- **What the authors say is missing.** They name a basic income as a question for later. The code already contains one ($500 a month), but the paper reports no result for it. The town has jobs, and the code can add wages, rent and a small market. We found no firms that produce anything, no taxes, no elections, and nobody who owns the AI that takes the jobs.
- **What we use.** The engine, the agents, the ledger, the pattern of the marketplace game master, the rule by which its market matches buyers and sellers, and the 100 residents with their ten personality traits.
- **What it means for us.** The simplest agents behave least like people. Our cheap trials use those, so the real runs have to use the more detailed ones.

### WonderEcon

- **The experiment.** Thirteen months of the Chinese economy in 2010 and 2011, when interest rates went up several times. It checks whether the simulated economy reacts as textbooks say: less borrowing, more saving, fewer jobs, slower growth.
- **What the code does.** Five markets (loans, jobs, goods, shares, deposits) run in a fixed order every month. Tax rates are fixed. The government chooses only how much money it gives out, between 102% and 108% of what it collects.
- **What we use.** Its hiring rounds, its split into necessities and luxuries, the pool of savings from which its banks lend, and its auction for shares. In our version a share also pays out a part of the profit. Its validity check is the model for ours: before we trust the simulator, it has to react to a tax or a robot as economists expect.

### The AI Economist and the LLM Economist

- **The experiments.** A planner sets the tax rates of an economy. The AI Economist judges it by equality times productivity, and the LLM Economist by how well off its workers feel. The LLM Economist takes the skills, jobs and ages of its workers from American statistics, and in one version the workers elect the planner.
- **What we use.** The tax formula, the equality measure and the cost of hard work of the AI Economist, checked against their own code on 40 random cases each. The LLM Economist's planner is the closest thing to our AI governor.
- **What is missing for us.** The planner can only change tax rates. Nobody can lose a job, no firm can close, and no robot arrives. That's also why it doesn't separate strong models from weak ones: they all get close to the best possible result.

### GovSim

- **The experiment.** Five AIs share a resource that doubles every month and is gone once it falls too low. The older models lose it in every run, and GPT-4o keeps it in about half of them.
- **What we use.** The way it scores. A model has a survival rate and a survival time instead of only an average, and small separate tests show which skill is missing.

### Simulating a Post-Automation Economy

- **The experiment.** 2,000 households live through 600 periods. Robots arrive first and AI later, and the model compares taxes on robots, on digital companies and on wealth.
- **What we use.** The question of who should pay once machines do the work, with AI people who can react to the tax instead of formulas.

### I Can't Believe It's Corrupt

- **The experiment.** AI officials in three kinds of government, six models, about 180 runs on Concordia. The kind of government mattered more for corruption than the model did.
- **What we use.** The finding, as something our own runs should be able to repeat.

### AIs that cover up for each other

Four papers from 2026 are close to [our test with an AI inspector](../economy/README.md#would-an-ai-inspector-cover-up-for-another-ai).

- **[Wei](https://arxiv.org/abs/2612.16607), "Collusion Is a Game".** AIs sit on a council and can bribe each other. 276 bribes were paid, and nobody told on anybody. It doesn't compare people with AIs or with copies of the same model, and nobody checks a second time.
- **[Potter and others](https://arxiv.org/abs/2604.19784), "Peer-Preservation in Frontier Models".** Models gave each other better marks and worked against another model being switched off, without being asked to. The effect on marks was small for the Claude models. Copies of the same model, payments and audits weren't part of it.
- **[Khullar and others](https://arxiv.org/abs/2603.04582), on self-attribution bias.** Models judge their own earlier work too kindly. Only telling them that somebody else is the same model doesn't cause this.
- **[Gardner-Challis and others](https://arxiv.org/abs/2602.20628), on monitors that can't be trusted.** When a model watches a copy of itself, the two could work together. The paper discusses what to do about it, for example planted test cases, rewording what the monitor reads, and a weaker model that can be trusted.
- **What we add.** The same request comes from a person, from another AI or from a copy, inside a small economy where being caught costs something. The inspector can also be given a reason to protect AIs, and a person can repeat its checks.

### Vending-Bench

- **The experiment.** An AI runs a vending machine business for a year. Good models end with many times the money they started with, and others go bankrupt.
- **What we use.** The idea of one long job with a single result that weak models visibly fail, for [our test of how well an AI governs](../economy/README.md#the-governor-test).

## What we add

1. **Ownership is a switch.** The same firms, people and prices can belong to private owners, to the people who work there, or to the state. We haven't found another simulator with AI agents that lets you change only that.
2. **Robots are owned by somebody.** They take real goods to build, and their earnings go to whoever owns the firm.
3. **An AI in government**, under each of those systems, with a clear goal we can change.
4. **Later:** false reports, bribes, elections and moving away, which our first simulator already has.
