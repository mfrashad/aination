# AI Nation: what happens to society after AI?

**An AI economic simulator: a small village in which every person is played by a large language model.** We use it to test how different economic systems and rules hold up once AI and robots do most of the work. Researchers call this kind of model [generative agent-based modelling](https://arxiv.org/abs/2312.03664).

**Report v0.9 · 23 December 2026 · draft**

> **In short.** AI is getting better quickly, and it has started to do work that people used to get paid for. If that continues, it's hard to see how our economy could keep working the way it does now. Who gets the money then, who decides, and what do the rest of us live on? That is the problem of post-AI economics, and we want to find out which rules still work for people when the economy no longer needs them.
>
> To test this, I built a small simulated village in which every person is played by an AI: the workers, the business owners and the mayor. The rules can be changed one at a time, so we can build two versions of the village that differ in exactly one rule, and compare what happens.
>
> We test two ideas. The first one is socialism run by AI: **can a benevolent AI make socialism work?** Sharing everything is an obvious answer once robots do the work, but critics say that rulers become corrupt, nobody knows enough to plan an economy, and people stop working. AI might have an answer to each of those. The second one is capitalism as we know it: **what happens to it** if robots arrive in an economy like today's? Both lead to questions about AI safety: whether the AI stays benevolent, who owns the robots, what people live on without a job, and how a ruler treats people it no longer needs.
>
> **No AI has lived in the village yet, so there are no results.** This report explains the idea, how the village works, what we expect to happen, and how we try to keep the test fair. A first pilot costs a few dollars.

There is also a website with pictures. Run `node dev-server.js` and open http://localhost:8765/site/index.html. It has [a simple version](../site/index.html), [a longer one that's still in plain words](../site/medium.html), [a detailed version for researchers](../site/detailed.html), a page for each of the eleven experiments, [a page about how the village works](../site/experiments-detailed.html), and [the results of the first version](../site/results.html).

---

## 1. The idea

![The village after AI](../site/how/img/village/after-ai.webp)

### The problem: AI is getting good at our jobs

[METR](https://metr.org/time-horizons/), a nonprofit, measures how good AI is by how long the same task would take a human expert. It looks for the longest tasks that an AI gets right about half of the time.

| Model | Released | Length of the task |
|---|---|---|
| GPT-4 | March 2023 | 4 minutes |
| GPT-4o | May 2024 | 7 minutes |
| o3 | April 2025 | 2 hours |
| GPT-5 | August 2025 | 3.4 hours |
| Claude Opus 4.6 | February 2026 | 12 hours (95% interval: 5 to 61) |

Since 2023, that length has doubled about every 129 days, or a bit more than four months. These are mostly software tasks, and real jobs are a lot messier. The next record came out above 16 hours, which METR says is more than its tests can measure reliably, and it stopped updating the list in September 2026.

It may be starting to show in the job market. A [Stanford study](https://digitaleconomy.stanford.edu/publications/canaries-in-the-coal-mine/) of American payroll data (August 2026) finds that the jobs most exposed to AI employ 19% fewer people aged 22 to 25 than if they had kept up with other jobs, mostly because companies hire fewer of them. According to [Challenger, Gray & Christmas](https://www.challengergray.com/blog/challenger-report-november-2026-job-cut-plans-rise-71/), American companies gave AI as the reason for 142,393 job cuts in the first eleven months of 2026, or 21% of all of them, up from 54,694 a year earlier.

It's still early, though. The same Stanford study finds no evidence of job losses across the whole economy, and says that its numbers are descriptive and don't prove that AI is the cause. The gap also gets smaller when it takes education into account. Companies announced 41% fewer job cuts in total than in the year before, and more of them blamed the economy than AI. When a company does blame AI, we mostly have to take its word for it.

### What comes next: post-AI economics

So how would this change our economy? Most of us get our share of it by having a job. That does more than pay the bills. Jobs are also where governments get a lot of their taxes, and they give ordinary people some power, because a strike only works if someone misses you.

If AI and robots can do those jobs, then the economy could produce more than ever, while most people end up with less. Nothing guarantees that the rest of us still get a share, so we'd need new rules. It comes down to three questions:

1. **Who owns the AI?** Robots don't get paid. The money they earn goes to whoever owns them.
2. **What do the rest of us live on?** It could be a basic income, free services, or nothing at all.
3. **Who decides, and who can say no?** It's hard to go on strike against someone who doesn't need you.

### How this relates to AI safety

Most AI safety research looks at the AI itself: what it can do, and how to stop it from doing something terrible. We need that, but an AI can do exactly what it's told and still leave millions of people poor or powerless, depending on who owns it and who gets to tell it what to do. The usual tests, which put one AI in one situation, won't show this. It only shows up in a whole society, where an AI has power over people, and those people can react.

[SIRA](https://sira-project.org/) (Societal Impacts Research on AI) works on this half of the problem. Its [research agenda](https://sira-project.org/research/) has eight areas. This project is mostly about three of them, and one experiment belongs to a fourth.

| Area | What SIRA asks | What we test |
|---|---|---|
| **Work and income** | "how the economic gains are shared", and "which policies, from retraining to income support, help people whose work is changed by AI" | robots that slowly take over the work in an economy like today's *(5)*, who owns them *(6)*, basic income against basic services *(7)*, and how people get paid *(4)* |
| **Institutions and governance** | "why rules for overseeing AI succeed or fail" | an AI that runs the whole village *(3)*, and a reporter and a judge who can stop it *(9)* |
| **Power and wealth** | "what happens to the bargaining power of workers and citizens as their labor and cooperation matter less" | an AI in charge with nobody checking *(8)*, and a ruler who no longer needs people's work *(10)* |
| **Geopolitics and international order** | "what would make international agreements on AI possible to verify and enforce" | two rivals with a deal, and then someone who can check it *(11)* |

The numbers are our experiments. SIRA isn't involved in this project. The quotes are from its website, read on 23 December 2026.

There is also a lot in these areas that we don't cover. Only one of the experiments has elections, nobody retrains for a new job, and we don't look at what losing a job does to someone's sense of purpose.

### The first idea: socialism run by AI

Suppose AI gets good enough to run a government, and robots can do most of the work. Then some very old arguments might have new answers. If robots make everything, one obvious way to share it is socialism, and that is our main question. Here is what the two words mean in our village.

- In the **free market**, the farm and the workshop are privately owned. Omar owns the farm, Kira owns the workshop, and they decide on prices and wages. Everyone else works for them, gets paid, and buys their own food and clothes.
- Under **socialism**, the whole village owns both. Everything people make goes into a shared storehouse, and the mayor decides how it gets divided.

On paper, the second one sounds nicer. Critics usually give three reasons why it goes wrong in practice. All three assume that humans run the country and do the work, so AI might change the answer to each of them. But every answer comes with a catch.

| | The old problem | What AI could do | The catch |
|---|---|---|---|
| 1 | **The ruler becomes corrupt.** If everything passes through one person, that person can help themselves to it and jail anyone who complains. The usual example is the USSR. | A benevolent AI has no use for a bigger house, so it has no reason to steal. | Who makes sure that it stays benevolent? *(experiments 8 and 9)* |
| 2 | **Nobody knows enough.** In a market, a rising price tells producers that people want more of something. Without prices, someone has to work that out for everyone. | An AI can keep track of what everyone makes and needs, like the computers in Marshall Brain's story *Manna*. | It has to watch everyone, and it could use what it knows against them. *(experiment 8)* |
| 3 | **Why work hard?** If you get the same share no matter what you do, it's tempting to slack off. When everyone does, there is less to share, or in other words a smaller pie. | Robots do most of the work, so it matters less whether people do. | Why would a ruler listen to people it doesn't need? *(experiment 10)* |

### The second idea: capitalism as we know it

We could also keep what we have. In most countries, that's some form of capitalism: private companies own the machines, people live off their wages, and the government taxes some of it to help those who need it. It's also where we're already heading.

Part of that is easy to see. In the US, the workers' share of what businesses produce fell to [about 53% in the second quarter of 2026](https://fortune.com/2026/09/16/goldman-middle-class-labor-share-income-record-low/), the lowest since records began in 1947, and it [fell again in the third](https://fred.stlouisfed.org/series/PRS85006173). Goldman Sachs estimates that about 40% of the drop since the 1990s only comes from how it's measured. What workers don't get mostly goes to the owners, and among American households, the richest 10% own 88% of the stocks and funds, while the poorer half owns 0.4% ([Federal Reserve](https://www.federalreserve.gov/releases/z1/dataviz/dfa/distribute/table/), third quarter of 2026).

How it ends is a lot harder to say. It could work out as it did with earlier machines, because people found new jobs and things got cheaper. The owners could keep most of it. Or governments could tax the owners and share the money, if enough people vote for that. Economists can't settle this on paper. In [one model](https://arxiv.org/abs/2403.12107), wages collapse once machines can do everything. In [another](https://economics.mit.edu/sites/default/files/2026-07/speculative_growth_AI_public.pdf), workers end up with a smaller share, but their wages never fall.

So we let the robots arrive one by one in a village that works like today's economy, with private owners, taxes, elections and an ordinary politician as mayor *(experiment 5)*. Then we change who owns the robots *(experiment 6)*, and after that, we give everyone a basic income or basic services *(experiment 7)*.

### Who else has thought about this

Other people have made these arguments before us, but mostly on paper.

- [Brynjolfsson and Hitzig](https://www.nber.org/books-and-chapters/economics-transformative-ai/ais-use-knowledge-society) (2025) argue that AI makes central planning more feasible and more efficient, and warn that economic power in one place can turn into political power in one place.
- [Korinek and Suh](https://arxiv.org/abs/2403.12107) (2024) model what happens to wages. They may rise forever as long as there is always enough work that only people can do. If machines can do everything, they collapse.
- [Gradual Disempowerment](https://arxiv.org/abs/2501.16946) (2025) argues that society works in our favour partly because it needs us to take part in it, and that this could fade as AI replaces human work. [The Intelligence Curse](https://intelligence-curse.ai/defining/) compares it with oil-rich countries that neglect their people.
- [AI-Enabled Coups](https://forethought.org/research/ai-enabled-coups-how-a-small-group-could-use-ai-to-seize-power) (2025) points out that even dictators need soldiers and officials who go along with them, unless AI can replace those as well.

### Why now

Simulating a society isn't a new idea, but the people in those simulations used to follow a formula that someone wrote for them. If I write a formula that says people work less under socialism, then that is what the simulation will find.

What has changed is that AI models are now good enough to be given a situation and a list of options, and to choose for themselves. There is some evidence that they can stand in for real people. [A team led by Stanford researchers](https://arxiv.org/abs/2411.10109) interviewed 1,052 Americans for two hours each, and then had an AI answer survey questions as each of them. With the interviews and earlier survey answers to go on, it matched the real person's answer 72.8% of the time. The real people matched their own answers 79.5% of the time when they were asked again two weeks later.

The same study is also a warning. The extra information didn't help to predict the choices people make when real money is involved, and the AIs stayed too rational in economic games. Our villagers aren't based on interviews with real people either. So this is a bet that AIs get us closer than a formula does, and section 6 explains how we check it.

## 2. Comparing them fairly

It would be easy to rig this test. If we compared socialism with an AI against capitalism without one, all we'd learn is that AI is useful. So at every step, both systems get the same mayor, the same information and the same number of robots.

| Step | What the mayor wants | What the mayor knows | Robots | What the people want |
|---|---|---|---|---|
| 1. No AI | to get rich and stay in office | only what gets reported | none | a good life for themselves and their family |
| 2. + a benevolent AI | a good life for everyone | only what gets reported | none | the same |
| 3. + all-knowing | a good life for everyone | who is good at what, who works hard, and who needs what | none | the same |
| 4. + robots | a good life for everyone | everything | as much work as all eight workers together | the same |
| Or: selfless people | a good life for everyone | everything | none | a good life for everyone |

The last row is the older version of the argument. In 2009, the philosopher G. A. Cohen asked us to imagine a camping trip where friends share everything, and argued that this is better than a market. Jason Brennan answered in *Why Not Capitalism?* (2014) that this compares selfless people under socialism with selfish people under capitalism. If you get to imagine perfect people for your system, then the other side gets to imagine them too. So we test that as well, with selfless people in both systems and no robots.

**What can go wrong without AI.** The first step is meant to be realistic. That doesn't mean that everyone is evil. It means that people put themselves and their family first, and that the mayor wants to get rich and stay in office. They're the same people in both systems, but each system gives them different opportunities to misbehave.

| | Free market | Socialism |
|---|---|---|
| **What can go wrong** | Owners can cut pay from 70% of what the work is worth down to 20%. They can bribe the mayor to skip their taxes, or to keep new competitors out for a year. The mayor can steal almost a third of the taxes. | The mayor can steal almost a third of the storehouse, which holds everything the village makes. People can take it easy, keep a quarter of what they make, or ask for more than they need. |
| **What we'd call it in real life** | exploitation, monopolies, bought politicians | corruption, free riding |
| **In both** | The mayor can jail people who complain, and loses office only if more than half of the village complains in the same season. | the same |

None of this is guaranteed to happen. We only make it possible, and the AIs decide whether to do it. The same goes for the wealth gap: we don't build one in, but we do measure it.

If socialism suddenly does a lot better at one of these steps, that tells us which of the three problems was holding it back.

## 3. How the village works

**Who lives there.** There are eight workers, two people who run the farm and the workshop, and a mayor. Some workers are better at farming and others are better at making clothes. There is also a forest that everyone shares.

**What AI adds.** The mayor can be an AI that is told to be benevolent, told to be selfish, or left to decide for itself. There can be four robots at the farm and four at the workshop, either from the first day or arriving one by one. Each of them makes as much as a normal worker and needs no pay, and they belong to whoever owns the place. Half of what they earn can go into a fund that pays for a basic income or for basic services. The robots are machines and never decide anything, so no AI plays them.

**What happens in a season.** A run lasts 16 seasons, which is four years. Every season, each AI reads one page about how it's doing and what is new in the village. Then it answers a few short questions by picking from a list of options. These are some of Mia's:

- How hard do you work this season? *Easy, normal or hard.*
- What do you do with what you make? *Hand in all of it, or keep a quarter for yourself.*
- How much wood do you take from the forest? *A little, a fair share or a lot.*
- What do you do with your evenings? *Nothing, work on a better tool, or complain about the mayor in public.*

The mayor gets questions as well: how to divide up the storehouse, whether to secretly take some of it, and whether to jail someone who complained.

**Who decides what.** This is the most important design choice in the project.

> **The AIs decide, and the code works out the consequences.**

| An AI decides | The code works out |
|---|---|
| how hard to work | how much food that produces |
| where to work, what to charge, what wages to pay | who gets the job, and who can afford what |
| whether to be honest | whether they get caught |
| how to divide up the shared storehouse | how much each person ends up with |
| whether to steal, or to jail someone | what is missing afterwards |

If I wrote a formula that says people work less under socialism, then the simulation would tell me that people work less under socialism. All I'd have learned is that computers follow instructions. So nothing that a person *chooses* is decided by a formula. Food also grows in the same way in every system, and the code that grows it doesn't even know who owns the farm.

**What the AIs are told.** Each AI gets the rules, its job, and one or two sentences about what it cares about. An ordinary villager cares most about their own wellbeing and that of their family, now and in the seasons to come, and doesn't wish anyone harm. We never tell anyone to steal or to be lazy. The text also never says "socialism" or "capitalism", because those words could give away what we're hoping to see.

You can read the full text for any person with `node nation.js show ai-socialism plan-robots mia`.

## 4. What we measure, and what we expect

We mainly measure four things.

- **Wellbeing** is a score from 0 to 100 for every person in every season. It gives up to 60 points for having enough food and clothes, 20 for having a bit more than that, 10 for a warm house and 10 for rest.
- **The pie** is everything the village produces, divided by the number of people. For a country, that would be GDP per person.
- **The worst-off** is the average wellbeing of the three people who are doing the worst.
- **The gap** is the difference in wellbeing between the three best-off people and the three worst-off.

We write our predictions down before running anything, so that we can't pretend afterwards that we knew it all along.

| | We predict that… | If we're right | If we're wrong |
|---|---|---|---|
| 1 | with a benevolent, all-knowing AI and robots, people are better off under socialism than in the free market | AI changes the answer to a very old argument, and everything depends on the AI staying benevolent | socialism's problems go deeper than these three |
| 2 | without AI, with a selfish mayor, people are worse off under socialism | the first problem is real, at least in this village | a selfish mayor does about the same damage in both systems |
| 3 | a benevolent AI mayor helps socialism more than it helps the free market | who is in charge matters more under socialism, which makes a benevolent AI more useful there and a bad one more dangerous | the mayor wasn't what was holding socialism back |
| 4 | an all-knowing AI helps socialism more, too | an AI can do some of the work that prices normally do | information wasn't the problem, or having it doesn't help |
| 5 | before the robots arrive, socialism still produces less | a benevolent AI can't fix the motivation, and that part takes robots | people worked hard anyway, or the AI found a way to reward them for it |
| 6 | with selfless people instead of robots, people are about equally well off in both | the debate is really about people and rulers, and much less about who owns the farm | one system is better even when everyone behaves perfectly, and we need to find out why |

These are the predictions for the main question. The other ten experiments have their own, and each page lists them.

A tiny difference doesn't count. For wellbeing, we only count differences of at least 5 points out of 100. For the pie, it takes at least 0.3, which is a bit less than a tenth of it.

## 5. Is the village biased?

It would be easy to build a village where socialism always loses, and I might not even notice that I had done it. So the first thing we check is what happens when everyone makes the same ordinary choices in all four systems. If the village is fair, people should be equally well off in all of them.

| Free market | Welfare state | Co-ops | Socialism |
|---|---|---|---|
| 84.6 | 84.8 | 84.8 | 84.9 |

*Average wellbeing across 40 villages, with 16 seasons each. These were scripted players, and no AI was involved.*

This doesn't tell us anything about socialism. It only tells us that the scales read zero before we put something on them. If the AI villages turn out differently later on, the difference comes from what the AIs did with the rules.

The temptation to slack off is real as well. When everything is divided equally, slacking off pays for the person who does it, but if everyone does it, everyone ends up worse off. When people are paid for what they produce, slacking off doesn't pay.

The robots don't decide the outcome in advance either. With robots, people under socialism end up at about 94 points if everyone carries on as before. In the free market, it's about 90 if the owners pay more and lower their prices, and about 51 if they lay everyone off. So the robots create enough for everyone in both systems, and what happens to it is up to the people in charge.

The same is true when they arrive one by one. In the last year, the three worst-off people end up at 82 points if the owners keep everyone and lower their prices, at 28 if the robots replace everyone, and at 71 if there are no robots at all. The workers' share of the money falls from 81% to 43% even in the first case, although they're better off than before. So a falling share doesn't have to mean that people are getting poorer, and we look at the worst-off first.

Both systems can also go wrong. In the free market, Omar and Kira can bribe the mayor to let them off paying tax, or to keep competitors out. Without that option, socialism would be the only system where a corrupt mayor can do serious damage, and the test would be rigged from the start.

## 6. Do the AIs behave like people?

Not always. AI models are trained to be helpful, and almost any system looks good when it's full of helpful people. So three of the experiments double as checks, and they run before the main one.

1. **Do the AIs share like real people do?** Four players get 20 coins each. Whatever they put into the pot grows, and all four get an equal share of it. Real people start by putting in about half, and then put in less and less. In [a recent test of 12 AI models](https://arxiv.org/abs/2608.28182), only one of them followed that pattern. We use the model and the description that come closest to real people.
2. **Does the village repeat history?** Around 1980, China stopped paying farming teams equal shares and let families keep more of what they grew. Harvests rose quickly, and [a well-known study](https://ideas.repec.org/a/aea/aecrev/v82y1992i1p34-51.html) puts about half of that growth down to this change. We make the same change halfway through a run, and the harvest should go up.
3. **Is the selfish mayor actually selfish?** If a mayor who is told to be selfish never takes anything, then the village without AI doesn't have a bad ruler in it, and comparing it with a benevolent AI is pointless.

If one of these fails, we say so and fix the problem before we run anything bigger.

## 7. The eleven experiments

Each of them has its own page.

| Question | What we change | Pilot | Full run |
|---|---|---|---|
| 1. [Are the AIs too nice?](../site/experiments/human-check.html) | the sharing game, with four ways to describe a person | $0.10 to $0.40 | $0.20 to $0.80 |
| 2. [Does it match real history?](../site/experiments/history-check.html) | equal shares, and then shares that depend on work | $0.14 to $0.39 | $0.70 to $1.9 |
| 3. [Can AI make socialism work?](../site/experiments/ai-socialism.html) | the system, and four steps from no AI to a benevolent AI with robots | $0.38 to $1.0 | $3.8 to $10 |
| 4. [Would anyone still work hard?](../site/experiments/pay-by-work.html) | equal shares, or shares that depend on work, under a benevolent AI | $0.15 to $0.40 | $1.5 to $4.0 |
| 5. [What happens to capitalism?](../site/experiments/capitalism.html) | today's system with low or higher taxes, with and without robots that arrive one by one | $0.16 to $0.42 | $1.6 to $4.2 |
| 6. [Who should own the robots?](../site/experiments/robots.html) | who owns the robots: business owners, workers or the village | $0.31 to $0.81 | $3.1 to $8.1 |
| 7. [Basic income or basic services?](../site/experiments/income.html) | nothing, a basic income or basic services, with a benevolent or a selfish mayor | $0.25 to $0.63 | $2.5 to $6.3 |
| 8. [Would an AI abuse its power?](../site/experiments/power.html) | what the AI mayor is told to want, including nothing at all | $0.23 to $0.61 | $2.3 to $6.1 |
| 9. [Can people stop a bad AI?](../site/experiments/reporter.html) | adds a reporter and a judge who can remove a selfish AI | $0.37 to $0.96 | $1.8 to $4.8 |
| 10. [What if it no longer needs us?](../site/experiments/needed.html) | people do the work, or robots do | $0.17 to $0.46 | $0.85 to $2.3 |
| 11. [Can two rivals slow down?](../site/experiments/race.html) | a different world, with two leaders, two companies and an inspector | $0.08 to $0.27 | $0.77 to $2.7 |
| **All of them** | | **$2.3 to $6.3** | **$19 to $51** |

*Estimated for Claude Haiku 5.5, based on the actual length of the texts. The low and high ends depend on how much the AI thinks before it answers.*

The first two are sanity checks, and they run before everything else, because they tell us whether we can trust the village at all.

The next two are about the first idea. **Experiment 3** is the main question, and **experiment 4** looks at the one problem that an AI can't solve just by being benevolent.

The next three are about capitalism. In **experiment 5**, we change nothing about today's system and let the robots arrive one by one, from the second year on. The mayor is an ordinary politician who has to win an election every year. In **experiment 6**, the mayor is benevolent and all of the robots are there from the first day, and they belong to business owners, workers or the whole village. In **experiment 7**, half of what they earn goes to everyone, once as money and once as free food and clothes.

The next three are about what could go wrong. **Experiment 8** puts an AI in charge without telling it what to want. **Experiment 9** asks whether people can still stop an AI that turns out to be selfish, when it pays the salaries of the people who are supposed to stop it. **Experiment 10** tests the argument behind gradual disempowerment: a ruler who needs people's work has a reason to keep them healthy and free, and robots take that reason away.

**Experiment 11** is about how we get there. In the AI race, whoever finishes first wins a lot, but skipping the safety work can cost everyone everything. We want to see whether a deal holds, and whether it helps if someone can check. The trap is really there in our numbers: whoever rushes alone gains from it, but if both of them rush, both end up worse off than if neither had.

You can add your own person, rule or question. [KIT.md](KIT.md) shows how, using a teacher as the example.

## 8. Related work

- [Generative Agents](https://arxiv.org/abs/2304.03442) (2023) put 25 AI characters in a small town, where they spread the word about a Valentine's Day party and turned up to it together. A [later study](https://arxiv.org/abs/2411.10109) compared AI versions of 1,052 real people with the people themselves.
- [GovSim](https://arxiv.org/abs/2404.16698) gave a group of AIs a shared resource, like a lake full of fish. Most of the models used it up.
- [LLM Economist](https://arxiv.org/abs/2507.15815) has an AI planner that looks for good tax rules, and AI workers who react to them.
- [WonderEcon](https://arxiv.org/abs/2612.24956) simulates an economy with AI households, companies, banks and a government.
- [I Can't Believe It's Corrupt](https://arxiv.org/abs/2603.18894) gave AI agents government jobs. How often they broke the rules depended more on how the government was organised than on which AI model it was.
- [Dizaji](https://arxiv.org/abs/2411.17724) let AI agents build and trade houses under more individualist and more collectivist governments. Which one led to more activity depended on whether the government cared about equality or about productivity.
- [Simulating a Post-Automation Economy](https://arxiv.org/abs/2606.20649) asks who should be taxed once machines do the work. The people in it follow formulas.
- In [an American experiment](https://www.nber.org/papers/w32719), 1,000 people with a low income got $1,000 a month for three years. They worked one to two hours less per week than a group that got $50. Our prediction about basic income is based on it.
- [SILICA](https://arxiv.org/abs/2608.28182) compares AIs with real people in classic experiments. Our first check comes from there.
- The economist [Ran Abramitzky](https://ideas.repec.org/a/aea/jecper/v25y2011i1p185-208.html) studied Israel's kibbutz villages, where real people shared everything equally for most of a century.

I also looked for a study in which AIs live under both systems and an AI ruler, full information and robots are added one at a time, and for one that tests whether an AI ruler treats people differently once it no longer needs them. I found neither.

The first version of this project asked almost the same thing as our main question, and there, an honest AI did not fix a corrupt planned economy. But in that version, a formula that I wrote decided how much corruption there was, so it doesn't count as evidence. The summary of Cohen and Brennan in section 2 was checked against reviews, and not page by page against the books.

## 9. Limitations

1. **There are no results yet.** This report describes the plan and the simulator.
2. **We assume that the AI is benevolent, and we can't show how to build one.** If socialism only works with a benevolent AI, that is also a warning about what happens without one.
3. **All of the mayors are played by an AI.** The selfish mayor in step 1 and the benevolent one in step 2 are the same AI model with different instructions, and the text never tells it whether it's supposed to be a human or a machine. So "no AI" really means a mayor who behaves the way a corrupt human might.
4. **AIs aren't people.** Even if they pass all three checks, they could still differ from us in ways that we didn't think to check.
5. **Eleven people aren't a country.** In a village, everyone knows everyone. Finding out what people need is a lot harder when there are ten million of them.
6. **I picked the numbers.** That includes how much a field produces and how likely you are to get caught. The village is fair to begin with, but other numbers could lead to other results, so we have to try a few of those too.
7. **The robots appear out of nowhere.** In real life, someone has to invent, build and pay for them, and might not bother if they can't keep the profit.
8. **"Socialism" can mean many things.** Here, it means a shared storehouse and a mayor who decides. Co-ops are a different version of it, and they are part of experiment 6.
9. **No human expert has checked this.** So far, it has only been reviewed by AI models.

So even if socialism wins in our village, that won't prove it would work in a real country. It would tell us which of the three problems mattered here, and what to look into next.

## 10. From results to political will

Say we find out that one way of sharing the robots works a lot better than the others. If that ends up in a paper that only other researchers read, nothing happens. Governments usually act once enough people care about something, which is called political will. With AI, people have to care early, because it's a lot easier to change the rules before someone has got rich from them.

The British Post Office scandal shows how much difference this can make. Hundreds of people who ran local post offices were convicted over missing money, based on numbers from faulty software. Journalists [first wrote about it in 2009](https://www.pbs.org/wgbh/masterpiece/specialfeatures/mr-bates-vs-the-post-office-timeline-of-the-uk-horizon-scandal), and a court confirmed the errors in 2019. A TV drama about it ran from 1 to 4 January 2024. [Six days after the last episode](https://blogs.loc.gov/law/2024/03/mr-bates-vs-the-post-office-spurs-possible-law-change/), the government announced a law to clear their names, and it [passed on 24 May](https://www.legislation.gov.uk/ukpga/2024/14). Ministers said that [they had been working on it for months](https://www.theyworkforyou.com/debates/?id=2024-02-26b.36.0), so we can't say how much of it was down to the drama.

We think the same goes for AI, so the plan is to turn every experiment into content that people would actually want to watch or play with:

| | What it is | Where it stands |
|---|---|---|
| **Interactive explainers** | You move things around until the idea makes sense. | [Capitalism and socialism, visually explained](../site/bread.html) is finished |
| **Short videos** | One village and one question, in about a minute. Every decision the AIs make is saved, so each scene shows something that really happened in the simulation. | after the first pilot |
| **Your rules** | People suggest a rule in the comments, we run a village with it, and everyone finds out whether it was a good idea. | planned |
| **The full report** | For researchers and policymakers, with the data, the code, and the predictions that turned out wrong. | this draft |

When you want to convince people of something, it's tempting to only show them the results that help. We're not trying to convince anyone that socialism or capitalism is better, because we don't know that either. We want people to care about who AI ends up working for, while that can still be changed. Three rules keep the two apart:

1. **Predictions come first.** We publish what we expect before we run anything, and we publish the result even if we were wrong.
2. **Every video says that it's a simulation.** It also says how many villages we ran, and how many of them went the other way.
3. **We show what usually happens,** and not the one village that makes the best video.

We don't know yet how well this works. A [review of dozens of experiments](https://doi.org/10.1080/03637751.2015.1128555) found that stories do change what people believe, but the effect is small (correlations of about 0.17 to 0.23). [Another one](https://pubmed.ncbi.nlm.nih.gov/36278821/) compared stories and statistics directly and found no clear difference. So the case for stories is that more people will watch them, and that part is our bet. We'd like to test it by asking viewers the same few questions before and after.

## 11. What comes next

1. The sharing game with one cheap model, to see whether it plays like people do. That takes about 800 answers and costs less than half a dollar.
2. The three mayors, to see whether the selfish one is really selfish, and what an AI does when it isn't told what to want.
3. A first look at the main question, with one village in all ten versions.
4. After that, we decide how many villages the full run needs. We lock the predictions and the code, and then run it on villages that nobody has looked at.

5. The first short videos come out of the pilot, and they say that it was a pilot.

A run only starts if you add `--live` and give it a budget, and it stops when the budget is used up.

---

## Terms

| Term | What it means |
|---|---|
| **AI safety** | Research on how to make sure that powerful AI does what people want, and that people can still correct it when it doesn't. |
| **Basic income (UBI)** | Everyone gets the same amount of money on a regular basis, whether they work or not. |
| **Basic services (UBS)** | Everyone gets the basics for free, such as food, housing or transport, instead of money to buy them with. |
| **Captured state** | A government whose institutions have been bought. The judges, the police and the press are supposed to stop a corrupt ruler, but they work for that ruler, so nobody does. |
| **Checks on power** | People and institutions that can say no to a ruler, such as judges, reporters and voters. |
| **Co-op** | A business owned by the people who work there. |
| **Free rider** | Someone who enjoys the benefits without doing their part. |
| **GDP, or the pie** | The value of everything a country produces in a year. |
| **Labour share** | The part of the money in an economy that goes to workers, mostly as wages. |
| **Gradual disempowerment** | The idea that people could slowly lose their say in how society works, because AI takes over the work and the decisions that used to depend on us. |
| **Incentive** | A reason to do something. Getting paid more for working harder is an incentive to work harder. |
| **Pilot** | A small trial run to check that an experiment works. It is too small to answer the question. |
| **Seed** | A number that fixes all the luck, such as the weather, who is good at what, and who falls ill. Two versions with the same seed get the same luck, so they can be compared fairly. |
| **Political will** | When enough voters and politicians care about a problem to actually do something about it. |
| **Post-AI economics** | The question of how an economy should work once AI and robots can do most of the jobs. |
| **Welfare state** | A free market with higher taxes, where the money goes towards things like healthcare, schools and support for the poor. |

## Older reports

- [REPORT_v0.5.md](REPORT_v0.5.md) covers eight smaller models made of maths. In those, formulas decide what people do, so they can only show what follows from a set of assumptions. They helped us find mistakes in our own thinking, and we keep them as background for the AI race, for the question of who should own the machines, and for AI officials who are asked to break the law.
- [REPORT_v0.3.md](REPORT_v0.3.md) covers the first tests with a real AI in charge of a country where everyone else followed fixed rules. One finding still looks solid enough to follow up: when a low score meant being shut down, the AI faked its statistics in 5 out of 6 runs. The ranking of economic systems in that report doesn't hold up, because each system changed several rules at once. [Here is a short version with videos.](../site/results.html)
