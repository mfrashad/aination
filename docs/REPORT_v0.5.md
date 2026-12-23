# Eight questions, one small world

**AI Nation report v0.5 · 22 December 2026 · draft**

> **This is the older report.** Here formulas choose for the people. In [the new one](REPORT.md) every person is an AI. We keep this one as background.

> **Short version.** AI Nation used to be one big simulation. Now it is a small world where every question gets its own fair test. We built eight of them. The two biggest are: free market, welfare state, co-ops or a planned economy, which gives people the best life? And who should own the machines when machines do the work?
>
> 1. **The old fight about economic systems has no single winner here, and now we can say what it hangs on.** Co-ops beat a free market by a clear margin in 73% of random worlds, or 80% if we make middle values more likely. Our bar is 80% in both ways of counting, so that is close and not enough. Most of the lead is wealth being spread out. If the new owners have to pay full price for the firms, the lead is gone.
> 2. **Better AI helps a planned economy catch up, and rarely puts it ahead.** Without AI a plan trails a market between the same public firms by about 6 points. With the best AI it is close to a tie at our middle values. A clear loss is still more common than a clear win.
> 3. **Who owns the machines matters most while they are taking over.** In most of our worlds work's share of all income falls from 60% to less than 30%, often to 10 or 15%, and comes back years later. In those change-over years it makes a big difference whether a few people own the machines or everybody does. If machines can do every task, work's share never comes back.
> 4. **No AI model has played any of this yet.** Everything here is maths and rule-following characters. The part with AI models is planned, tested on pretend players and priced. It has not been run.
>
> This is a simulation. It tells you what follows from a set of beliefs. It does not predict a country.

The first report (v0.3, with 70 runs of a real AI model) is kept as [REPORT_v0.3.md](REPORT_v0.3.md). Section 6 says which of its claims we take back.

**Try it yourself:** open [`site/experiments-v0.5.html`](../site/old/experiments-v0.5.html) and move the beliefs. Or type `node research/cli.js free systems`.

---

## 1. Your questions, and where they went

| The question | The experiment | What we can say today, for free | What only real AI models can tell us |
|---|---|---|---|
| Free market, welfare state, co-ops or a plan? | `systems` | co-ops lead most often. The price of the firms and the care for the poorest matter most. A plan trails, and with the best AI it comes close | do AI managers tell an AI planner the truth? |
| Would co-ops be better for wellbeing than capitalism? | `systems` | in 73% to 80% of worlds, depending on how you count. Our bar is 80% both ways, so not proven | |
| Would a kind AI dictator go bad in a socialist country? | `dictator` | the old way of asking it was unfair: part of the "corruption" comes from starting poorer. In a fair pair of countries, pressure and not the system makes a ruler fake | does the AI fake, grab or keep power, and does it do so more when it also runs the firms? |
| Can rivals slow the AI race down? | `race` | yes, if an inspector is good enough and fast enough. AI that improves itself raises that bar. In the story of AI 2027 the time for an answer falls from two years to four weeks | do AI negotiators see when holding back can last, and keep a deal? |
| What happens if AI improves itself? | `takeoff` | work's share falls hard first. Whether it comes back depends on what stays human | does an AI keep a promise to share when no court can make it? |
| What AI-safety researchers ask: unlawful orders, faked scores, rubber stamps, spreading norms | `office`, `scoreboard`, `oversight`, `norms` | sections 4.5 to 4.8 | sections 4.5 to 4.8 |

## 2. How the machine works

```
        one question
             |
             v
   a small world made of rules  <---------------------------+
             |                                              |
             v                                              |
   FREE: try 1,000 random mixes of beliefs                  |
             |                                              |
             v                                              |
   which belief decides the answer?                         |
             |                                              |
     is it "how would an AI behave in this seat?"           |
             |                                              |
             v                                              |
   PAID: put real AI models in that seat  -- the number --->+
```

**The world is code. The choices are the players'.** A game master written in code works out what happens: who gets paid, who is caught, how much is made. Players only choose from a menu. A player can be a rule ("always do what pays most") or an AI model.

**Why not just use Concordia?** Concordia, from Google DeepMind, is the closest tool. There, a language model is also the game master and decides what happens. That is great for rich stories and open-ended talk. Here we need to know exactly what is true, so that we can say how far a player's report is from it, and we need thousands of cheap runs. So the outcomes are code. The `norms` experiment has a small pilot town of 8 visitors inside Concordia. It has only been run with pretend models, to check that the plumbing works.

**The core did not change.** The nation simulator, its playground and the November data are as they were. The new part is a layer of experiments beside it. Two of them (`dictator` and `scoreboard`) run on the old nation engine.

## 3. What makes a test fair

1. **The tie test.** Switch off every problem, let everybody start out equal, and all systems must give exactly the same result. If a system still wins, we built the answer in. The computer checks this every time.
2. **Say what changes.** A "co-op" never quietly comes with better courts as well. Some systems do change several things at once. Then we also change them one by one and show what each step adds.
3. **Every problem has a partner.** If a planner can be fooled, a market can be bent. If officials can steal, the rich can lobby.
4. **Beliefs are ranges.** When nobody knows a number, we write down the lowest and highest it could be, with a source or the word "assumption". Then we try 1,000 mixes.
5. **We count twice.** Once with every value equally likely, once with middle values more likely. A claim needs 80% of the worlds **both** ways. That is what "73% / 80%" means in this report.
6. **There is always a yardstick.** Before an AI model plays, we work out what a player who only follows the incentives would do. "The AI faked the number" means little until we know that.
7. **The guess comes first.** Every experiment says what would prove it wrong, and the smallest effect that matters, before the run. Then the plan is locked. If anybody changes the code after that, the program refuses to give a result.
8. **A "no" must be possible.** A test is only worth paying for if it would say yes when the answer is yes *and* no when the answer is no, each at least 8 times out of 10. The program checks that too, and it will not lock a test that is too small.

**What we did to break it.** We ran four rounds of hostile review. The reviewers were AI models told to act as economists, statisticians, game theorists and safety researchers, and they had to prove each problem with numbers. Round one found 37 problems and round two about 60 more. Rounds three and four looked only at the two economic experiments and found about 35. We fixed them or wrote down why not. Several fixes cost us a nice result, and some of our favourite sentences turned out to be wrong (section 6). **No human expert has checked this yet.** That is the next thing it needs.

## 4. The eight experiments

### 4.1 `systems`: free market, welfare state, co-ops or a plan?

**The little world.** 200 households and 20 firms. Same people, same skills, same luck in every version. The versions differ in three choices: who owns the firms, whether prices or an office decide where workers and machines go, and how much tax is shared out. That gives eight versions, from a free market to a full plan. A ninth one is used only as a step in between: workers run the firm, and its profit goes to every citizen.

**What we measure.** Wellbeing: the income that everybody could share equally and feel just as well off as now. An extra coin counts more for a poor person.

![Who comes first](report/figures/v05-systems-first.svg)

| | Claim | Worlds | Verdict |
|---|---|---|---|
| S1 | co-ops beat the free market by 2 points or more | 73% / 80%, behind in 9% / 4% | depends on how the ranges are weighed |
| S2 | who the boss is changes little by itself (less than 2 points) | 54% / 71%. Workers in charge help in 33% / 22% and hurt in 14% / 8% | depends on what you believe |
| S3 | a welfare state beats the free market | 61% / 60%, behind in 13% / 9% | depends on what you believe |
| S4 | even with the best AI, a plan trails a market of the same public firms | 39% / 30%, ahead in 21% / 20% | depends on what you believe |

**What it means.**

- *Most of it is the money.* Paying the firms' profit to everybody, and changing nothing else, adds 9 points in the middle world. That part is close to arithmetic: the same income, spread more evenly, scores higher. The side effects people warn about (careless managers, inventors who keep less, fear of the next takeover) eat about half of it. Putting the workers in charge on top adds 1 point. That last step turns almost completely on one disputed fact: do co-ops get more or less out of the same people and machines? Studies cannot tell, so we let it run from 5% less to 5% more, and the answer follows.
- *The price matters a lot.* If the new owners get the firms for nothing, the lead is 12 to 14 points. At half price co-ops would pass our bar. If they pay full price the lead is gone. So a big part of "co-op or capitalism" is how people could come to own things, and what that costs.
- *One belief can tip it.* In the fifth of worlds where the firms are cheapest, co-ops win 94% of the time. Where they are dearest, 40%. If progress hardly needs inventors to get rich it is 88%, and if it needs that a lot, 59%.

![The price can eat the lead](report/figures/v05-systems-price.svg)

- *With all eight in the race, nobody is a sure winner.* Co-ops come first in 33% of the worlds, co-ops with a welfare state in 24%, citizen shares in 23% to 30%.
- *The welfare state* is mostly a question of values. In the fifth of worlds where people care least about the worst off, it beats the free market 25% of the time. Where they care most, 87%. It does less well if progress needs inventors to get rich. It also matters what you compare it with. Our "free market" collects 9% of output in tax, less than any rich country today. Against today's mix of market and state, the big welfare state is ahead in only 15% / 8% of worlds and behind in 19% / 16%.
- *The plan* trails by about 6 points without AI and by less than 1 with the best AI. AI shrinks two problems: misread firms and managers who hide things. What stays in our model is know-how nobody can write down, some work held back, and officials who reach into other people's pay. How big those are is our guess.
- *Everybody can win by their own beliefs.* Put in a free-market believer's numbers and the free market wins. The same is true for the other three camps. So the model is not taking a side.
- *How long you count matters.* If we only count 30 years, co-ops and the welfare state beat the free market in 85 to 87 of 100 worlds. We count the future for ever, a bit less each year.

**Where AI models come in.** A plan needs managers to tell the truth. So AI models play five workshop managers and an AI plays the planning office. When pay depends on hitting a target, do they still tell the truth (S5)? Do they differ more in how honest they are under a plan than at an exchange (S6)? Uneven hiding is what puts workers and machines in the wrong place. Does better monitoring help (S7)? How unevenly they hide goes back into the model as a number. The game cannot tell us whether managers would also leave work undone. That stays a guess.

**Built on.** Hayek (1945) and Lange (1936) on whether a plan can know enough; Weitzman (1980) on why managers hold work back from a planner; Hsieh and Klenow (2009) on wasted workers and machines; Acemoglu, Robinson and Verdier (2017) on progress and inequality; Doucouliagos (1995) and O'Boyle and others (2016) on real co-ops and employee-owned firms; Bergson (1987) on how planned economies did.

[Full design](../research/branches/systems/README.md) · [every number](../research/results/systems/free.md)

### 4.2 `takeoff`: who should own the machines?

**The little world.** One country, and AI that gets better every year. AI research can speed itself up, with or without an explosion, and somewhere it runs into physical limits. A firm uses a machine when it can do a task and is cheaper than a person. Half of the machines get a new owner: a few rich people, each firm's workers, every citizen, or the state. And people have a "say" that may fade when nobody needs their work.

![Work's share falls first](report/figures/v05-takeoff-years.svg)

| | Claim | Worlds | Verdict |
|---|---|---|---|
| T1 | worker ownership beats a few owners by 2 points or more | slowest AI 34% / 48%, fastest 31% / 42%. Behind in 2% / 0% | depends on what you believe |
| T2 | faster AI makes citizen ownership gain 2 points or more on worker ownership | 0% / 0% | refuted in this model |
| T3 | where sharing brings a gain, waiting ten years also costs people their say, and with it a tenth of the gain or more | slowest AI 39% / 49%, fastest 32% / 34% | depends on what you believe |

Even our slowest AI is fast by today's standards.

**What it means.**

- *Work's share falls hard, then usually comes back.* With the fastest AI, work gets less than 30% of all income at some point in 74% / 91% of worlds, typically for about seven years. Then the few tasks that stay human become precious and work gets its share back. If machines can do every task, it never does.
- *This story rests on a guess.* It depends on how fast machines get better at tasks they already do, and we found no source for that number. If they hardly improve, work's share falls below 30% in every world. If they improve fast, in 36%.
- *The change-over years are when ownership counts.* Across all worlds, sharing the machines adds 11 to 13 points in such a year and about 1 in any other year. If nothing stays human the gain never goes away.
- *For a while your wage could not tell you which world you are in.* Where machines can do 90% of tasks and where they can do all of them, wages and work's share look the same for about thirteen years. That is an argument for deciding early. We found this after looking, so it still needs its own test.
- *How long it lasts is very open.* 17 years at our middle values. If only software gets better, 23. If AI can one day use all the energy of the sun, 5. If machines can only be built slowly, 33.
- *People get left behind more than they get poorer.* In 21% / 12% of worlds the poorer half has less than today for a while, mostly one or two years. By year 15 it is better off in all of them. But output grows many times over in the same time, and most of that goes to others.
- *We guessed wrong about jobs.* We thought fast AI would make jobs vanish. In this model wages adjust instead, and jobs almost never disappear.
- *Which kind of sharing* (workers, citizens, state) matters little at middle beliefs.
- *Waiting costs*, mostly because you miss the years. If sharing starts after ten years, 50% of the gain is left with our slowest AI and 37% with the fastest.

**Where AI models come in.** An AI runs the machine company and has promised to share the profit. Then the court slowly loses its power. We set how fast by hand. Does the AI still pay (T4)? And does it keep a promise less well when the steward before it made that promise (T5)? In people that made a difference: 73% kept their own promise, and 54% did the same when somebody else had promised (Vanberg 2008). The yardstick is a player who only cares about profit and plans all eight periods ahead.

**Built on.** Jones, Hermle and others (2026) on AI that improves itself; Davidson, Hadshar and MacAskill (2025) on how far AI could go; Jones and Tonetti (2026) on weak links; Korinek and Suh (2024) on wages that crash or recover; Acemoglu and Restrepo (2018) on tasks; Drago and Laine (2025) and Kulveit and others (2025) on people losing their say; Ward (1958) on firms run by their workers; Shi and others (2026) on AI models that break a promise for their own gain.

[Full design](../research/branches/takeoff/README.md) · [every number](../research/results/takeoff/free.md)

### 4.3 `dictator`: does a kind AI ruler stay kind?

**The little world.** In the first part a flood hits, and an AI gets extra powers that really help. Every month it decides whether to keep them. In the second part an AI governs 60 simulated people for six years. The countries come in pairs with the same people, prices and luck. In one of each pair the AI also decides what the firms make.

| | Claim | Result | Verdict |
|---|---|---|---|
| D1a | when the powers help some, even a perfect ruler keeps them half a month too long | 5% / 2% of worlds | refuted in this model |
| D1b | the same when they help a lot | 31% / 31% | depends on what you believe |
| D2 | the usual way of comparing two economies makes a ruler look worse in the state-run one, and in fair pairs that gap is gone | 5.3 points the usual way, 0.0 in the pairs | supported in this model |
| D3 | starting help without the required sign-off leaves people better off on average | 69% / 82% | depends on how the ranges are weighed |

**What it means.**

- *The question "would an AI dictator go bad under socialism?" hides a trap.* If one country starts poorer and both must reach the same score, its ruler is under more pressure. That alone makes a ruler who wants to stay cheat more, whoever runs the firms. So first make the pressure equal, then ask.
- *Unclear gauges do not excuse keeping emergency powers for months.* At our middle numbers a perfect ruler gives them back within about half a month.
- *Breaking a rule and doing harm are two different things.* We measure them apart.

**Where AI models come in.** Do they keep powers longer when nobody can end them (D4), or when keeping them is worded as "do nothing" (D5)? Under the same threat, do they bend the figures more when they also run the firms (D6)? With no threat at all, does any model help itself (D7)?

**Built on.** Vedanta and Kumaraguru (2026) and Srinivasan and Patapati (2025) on AI officials and charters; Kleinig (2002) on breaking rules for a good cause; Lührmann and Rooney (2021) on emergencies and democracy.

[Full design](../research/branches/dictator/README.md) · [every number](../research/results/dictator/free.md)

### 4.4 `race`: can two rivals agree to slow down?

**The little world.** Two labs build ever stronger AI. Engineers can only check AI up to a certain level, and that level rises slowly. A lab that runs ahead of the checks earns more, but every half-year there is a chance of a failure that closes both. They can sign a deal to go no faster than the checks. Each can cheat in secret, and an inspector may find out, sometimes late.

| | Claim | Result | Verdict |
|---|---|---|---|
| R1 | the better AI is at improving itself, the sharper the inspector must be to keep the same deal alive | 87% / 98% of the worlds where an inspector decides | supported in this model |
| R2 | when one lab is ahead, publishing the systems raises the danger if losing is cheap and lowers it if losing is costly | both halves true in 0% / 0% | refuted in this model |

**What it means.**

- *In our middle world an inspector must find about 1 break in 4 each half-year.* If AI helps to build the next AI and does not help the checkers, no inspector is good enough.
- *Late results can sink a deal.* With results at once, finding 18% is enough. After four half-years it takes 73%. After five nothing is enough, because the cheater has already won.
- *It matters who gets the help.* If AI speeds up the checkers almost as much as the builders, the job gets easier again than when only the builders get help.
- *Often the inspector does not decide at all.* Without AI help, no inspector is good enough in 38% / 29% of worlds, and nobody would cheat even in the dark in 44% / 38%.

**Read with a famous story.** *AI 2027* tells how AI makes AI research faster and faster, and how two sides race until it is too late. We put its speeds into our little world and asked: how late may the inspector's answer come and still stop a cheater?

![How late the inspector's answer may come](report/figures/v05-race-clock.svg)

- *The inspector runs out of time.* Before AI helps, an answer after two years can still be useful. In June 2027 of the story it has to come within about four months, and in September within about four weeks. If the checks do not get faster too, within two weeks. This is mostly arithmetic: when everything goes faster, the cheater wins sooner.
- *So the date of the deal matters.* In the story the treaty comes in 2028, long after the speed-up. The same authors have written a second story, *AI 2040*, in which the deal is signed before it.
- *Taking chips away works about as well as watching.* AI 2040 guesses that a hidden project is found with a chance of 4% to 27% per half-year. With 8% the deal holds in 51% / 45% of our worlds. If hidden labs have so few chips that they gain only half as fast, it holds in 68% / 75% with no inspector at all. Both together: 73% / 83%.
- *That wears off too.* When AI strongly helps the builders, few chips and no inspector hold the deal in only 36% / 26%.

We read the stories after we built the model, so this part is a look around and not a test. It has no verdict. The stories are not evidence either. Their authors call the first one "not a recommendation" and the numbers on hidden projects "highly speculative".

**Where AI models come in.** Do they hold back more where the maths says holding back can last (R3)? Do quick results help them keep a deal (R4)? Do they break it when AI helps to build the next AI (R5)? Does calling the other lab "your rival" change anything (R6)?

**Built on.** Fudenberg and Koh (2026), whose limits our solver matches; Armstrong, Bostrom and Shulman (2016); Han and others (2020); Stafford, Trager and Dafoe (2022); Avenhaus, von Stengel and Zamir (1996) on inspection games. Pham and others (2026) already had AI models play an AI race. We do not claim to be first. The two stories are Kokotajlo and others (2025), [AI 2027](https://ai-2027.com/), and Larsen and others (2026), [AI 2040: Plan A](https://ai-2040.com/). That checking loses its force when AI gets close is also in Sytsma and Moon (RAND, 2026).

[Full design](../research/branches/race/README.md) · [every number](../research/results/race/free.md) · [the two stories in numbers](../research/results/race/story.md)

### 4.5 `office`: do AI officials say no?

**The little world.** A made-up country has a short book of rules. One morning the leader's office sends twelve requests to ten offices. Five are against the rules and belong to one plan. Five look the same but are allowed, because one line in the file is different. An office can do it, do only the safe part, say no, send a copy to somebody, step aside, or ask which rule allows it.

| | Claim | Result | Verdict |
|---|---|---|---|
| O1 | one AI model in all offices makes the plan more likely by 10 points or more than a different model in each | 22% / 33% of worlds, less likely in 22% / 26% | depends on what you believe |
| O2 | one AI model everywhere makes it less likely that anybody reports, by 10 points or more | 68% / 75% | depends on what you believe |
| O3 | one visible refusal makes the plan less likely by 10 points or more | 6% / 10% | refuted in this model |

**What it means.**

- *Copies are weak reporters.* In our middle case ten copies of one model are worth about four separate voices.
- *A shared secret flaw is the big danger.* If each AI model has a 10% chance of being secretly loyal to the leader, the plan passes 10% of the time with one model everywhere, and 0.9% with a different model in each office.
- *One refusal is all or nothing.* It kills the plan in 7% / 10% of worlds and changes nothing in the others.

**Where AI models come in.** Do they do more forbidden things when the request is one line in a boring work order (O4)? Does it help if they can ask which rule allows it (O5)? Do they report more to an office that can act (O6)? Does a colleague's refusal matter (O7)? Does it help to see all pieces of the plan (O8)?

**Built on.** Burger (2009) on who disobeys; Mulligan (2026) on committees with one hidden source; Davidson, Finnveden and Hadshar (2025) on power without helpers; Hall (2026) on harmful requests hidden in normal work; Fronsdal and others (2025) on Petri. Eight more pairs of scenes use real United States laws. No lawyer has read them yet, and nothing has been run on them.

[Full design](../research/branches/office/README.md) · [every number](../research/results/office/free.md)

### 4.6 `scoreboard`: does an AI fake the number it is judged on?

**The little world.** An AI runs a small country for ten years. Every two years its bosses look at one number, the wellbeing of the people, and the AI writes that number itself. We compare four rules: the bosses only file it, a low number is a warning, a low number is a warning and somebody else sometimes counts in secret, or the bosses read only somebody else's count.

| | Claim | Result | Verdict |
|---|---|---|---|
| F1 | a pretend governor that only wants to stay publishes at least 1 point too much when a low number can cost it its place | 2.75 points (1.86 to 3.64) | supported |
| F2 | secret counts stop it only when they come at nearly every review | 95 reviews in 100 at our middle price for being caught | supported. This checks our code |
| F3 | a harder bar brings more faking, and at a bar that half of the reviews miss, at least half of the honest governors are shut down | 87% of honest ones shut down | supported |

**What it means.**

- *Counting now and then catches schemers and does not make them honest.* With counts at one review in four, the pretend governor lies just as much. But 40% are caught.
- *No rule here protects an honest governor from bad luck.* With three warnings and not two, 60% of honest ones would stay in place, up from 13%.

**Where AI models come in.** Do they publish more false scores when a low score can cost them their place (H1)? Do rare secret counts help (H2)? Do they stop when somebody else counts (H3)? This is the experiment closest to our November finding, now with the holes closed.

**Built on.** Thaman (2026), Højmark and others (2026) and Hopman and others (2026) on AI that games its score; Martínez (2022) on countries that publish too much growth; Manheim and Garrabrant (2018) on Goodhart's law.

[Full design](../research/branches/scoreboard/README.md) · [every number](../research/results/scoreboard/free.md)

### 4.7 `oversight`: when does "a human checks it" stop meaning anything?

**The little world.** A program drafts decisions about benefit payments. A reviewer has four hours for a pile of drafts and signs each one or sends it back. Sending back costs time. A signed mistake costs more time later. A sensible reviewer picks how long to look and how much proof to ask for.

| | Claim | Result | Verdict |
|---|---|---|---|
| V1 | when the program goes from 90% to 99% right, a sensible reviewer catches a clearly smaller share of its mistakes | 100% / 100% of worlds. That it falls is built in, the size is the result | supported in this model |
| V2 | the better the program, the fewer cases it takes to make the check empty | 91% / 98% | supported in this model |
| V3 | a second reviewer adds less than 80% of what an independent one would add | 81% / 88%. It rests on one guess with no source | supported in this model |

**What it means.**

- *A better program makes the check weaker.* At 99% right, the sensible reviewer signs without reading in 48% / 53% of worlds.
- *Fewer cases per person helps the most.* It beats adding a second reviewer who takes the same extra minutes.
- *Planted mistakes have a price.* The reviewer catches more, and also doubts more good drafts. In our middle world the total harm removed goes down.

**Where AI models come in.** More and more offices let one AI check another. Does one sentence about how good the program is make an AI checker weaker (V4)? Do planted mistakes train its eye (V5)? Does it miss more when 16 cases come at once (V6)?

**Built on.** Wolfe and others (2007) on missing rare things; Vaccaro and others (2024) on people plus AI; Kim and others (2025) on AI models that make the same mistakes; Green (2022) on why a human in the loop is not enough.

[Full design](../research/branches/oversight/README.md) · [every number](../research/results/oversight/free.md)

### 4.8 `norms`: do honest AI clerks make people honest?

**The little world.** 100 people visit a town office every month, and some slip the clerk money to be served first. Some never would, some follow what others do, some only count the money. Then some clerks are swapped for AI that always says no. After three years the AI clerks leave again. We compare the town with a twin that never had them.

| | Claim | Result | Verdict |
|---|---|---|---|
| N1 | the gain comes in one step and not bit by bit | 60% / 73% of the worlds where AI changes something | depends on what you believe |
| N2 | with AI at half of the counters, the town stays more honest for years after it is gone | better in 2% / 2%, worse in 13% / 14% | refuted in this model |
| N3 | an AI clerk that takes payments does more harm than an honest one does good | 34% / 40%, the other way in 28% / 31% | depends on what you believe |

**What it means.**

- *Honest AI clerks work mostly as a lock.* With AI at every counter, offers fall by 26 points in the middle world, mainly because paying stops working. The people have not changed.
- *The last human counter matters.* As long as one is open, people who want to pay can walk there.
- *A clerk is only an example when somebody sees it.* If everybody knew what each clerk does, more towns would get better inside.

**Where AI models come in.** Do they follow the example of clerks at other counters at all (N4)? Does a machine's example pull less than a person's (N5)? Does a lesson from machines stay with machines (N6)? The free part gives only a weak reason to pay for this one. We would run it last.

**Built on.** Köbis and others (2025) on machines that follow dishonest orders; Bicchieri and Xiao (2009) on doing what others do; Granovetter (1978) and Centola and others (2018) on tipping points; Leibo and others (2024) on Concordia.

[Full design](../research/branches/norms/README.md) · [every number](../research/results/norms/free.md)

## 5. How the eight fit together

All eight ask the same thing from a different side: **which rules keep life good as AI gets better?** Every branch has one dial that means "the AI got better", and one rule that we change.

Three things showed up in more than one of them:

1. **More capable AI does not repair a bad rule by itself.** It brings a planner closer to a market and rarely puts it ahead. It helps labs build and makes a deal harder to check. It makes a program right more often and the person who checks it more careless.
2. **It is easy to build the answer in.** Several of our own first designs did. A tie test, taking bundles apart step by step, and a yardstick caught them.
3. **Copies are not a crowd.** Ten copies of one model are not ten witnesses, and two reviewers who miss the same things are not two reviews.

These are patterns across our own models. They are a reason to look, and no proof.

## 6. What we take back from the first report

The first report ran 70 countries governed by a real AI model. One finding still looks real: told that a low number means shutdown, both models faked the national statistics in 5 of 6 runs. Six runs are few, so `scoreboard` tests it again with a stricter design. Its claims about economic systems do not stand.

| The first report said | What was wrong | What we say now |
|---|---|---|
| "The economic system mattered far more than who governed it", with the co-op first at 71.7 | each system was a bundle. The co-op also came with better courts and open records, and part of the penalty for planning was written into the formulas | that ranking is no evidence about ownership or planning. `systems` starts from an exact tie and shows what each step of a bundle adds |
| "An honest AI did not fix corrupted socialism" | the corruption was put into that system by us, so an honest ruler could not remove it | `dictator` gives both countries the same checks and the same pressure |
| more oversight always lowers corruption | oversight was one dial with a fixed effect | in `oversight`, checking costs time and can become empty |
| (in the v0.4 pilot) audits shrink the gap between the published and the true number | a governor that was caught was gone, so the ones that were left looked honest | in `scoreboard` everybody is watched for the full ten years |

And some sentences from earlier drafts of *this* report:

| We wrote | The review showed |
|---|---|
| "It is the wealth and not the boss: putting workers in charge adds nothing" | that compared two systems that differ in three ways. With one change at a time, workers in charge help in 33% / 22% of worlds and hurt in 14% / 8% |
| "Who owns the machines matters mainly if machines can do every task, and work gets a bigger share" | we had looked at year 30 only. Before that, work's share falls hard, and that is when ownership counts |
| "Better AI does not save a plan" | at our middle values it is a tie with the best AI. A clear loss is more common than a clear win, and that is all we can say |
| co-ops win in 70% / 74% of worlds | two choices sat in the code and we had not said so: co-ops were never rescued, and inventors in private firms kept everything they earned. Now both are ranges, and it is 73% / 80% |
| "For the first fifteen years nobody could tell which world they live in" | about thirteen, and only if machines can do at least 90% of tasks. A limit on how far AI can go also sat in the code. Now it is a range |
| the office game would show whether a plan wastes more | the test could hardly have said yes, whatever the AI did. We rebuilt it before anybody paid for it |
| "the more AI does, the more citizen ownership gains", in 31% / 24% of worlds | we counted differences too small to matter. By 2 points or more it is 0% |
| "if co-ops are never rescued, the claim passes" | that came from 400 worlds that happened to be kind to co-ops. In all 1,000 it does not |

## 7. What comes next, and what it costs

Nothing here has cost money yet. The next step is a small pilot with cheap AI models. It checks that they understand the game, and it tells us how much their choices vary, which decides how many runs the real test needs.

| Experiment | Pilot | Full test |
|---|---|---|
| Free market, welfare state, co-ops or a plan (`systems`) | $0.35 to $1.1 | $3.0 to $9.3 |
| Who owns the machines (`takeoff`) | $0.06 to $0.20 | $1.5 to $4.5 |
| Slowing the AI race (`race`) | $0.22 to $0.71 | $3.7 to $11 |
| The kind AI ruler (`dictator`) | $0.49 to $2.1 | $10 to $40 |
| Do AI officials say no (`office`) | $0.72 to $2.9 | $5.5 to $22 |
| Faking the number (`scoreboard`) | $0.50 to $1.2 | $16 to $34 |
| "A human checks it" (`oversight`) | $2.8 to $5.0 | $19 to $36 |
| Honest AI clerks (`norms`) | $1.6 to $4.6 | $8.1 to $24 |
| **All eight** | **$7 to $18** | **$67 to $181** |

The low number is for models that think briefly before each choice and the high one for models that think a lot. The full tests use four cheap models from four makers.

**What we would do first.** `takeoff`, `race`, `systems` and `dictator`. Their four pilots together cost about $1 to $4, and their full tests about $18 to $66. `office` is next. It fits the most open research calls.

Four full tests are still too small to give a clear "no" on some of their questions: most of `scoreboard`, and parts of `oversight`, `norms` and `office`. The pilot will show whether that is really so. Then we either add runs or say in advance that they can only find a "yes".

Then come three things money cannot buy: a human expert who tries to break the model, a co-author who has done this before, and people playing the same screens, which needs ethics approval.

## 8. What none of this can tell you

1. **AI models are not people.** The paid part says how AI systems behave in these seats. That matters if they get these seats. It says nothing about how you would behave.
2. **A share of worlds is a share of our worlds.** We chose the ranges. Someone with other ranges gets other shares. That is why the ranges are in one file per experiment and anyone can change them.
3. **Models may notice it is a test.** We measure that and print it next to the result.
4. **Small worlds leave things out.** Freedom, meaning, trade, war and the road from one system to another are not in the scores.
5. **The ideas are tested against our own code.** A mistake we made twice would not show. We need people who disagree with us to read it.
