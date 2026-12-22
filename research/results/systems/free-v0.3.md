# Free market, welfare state, co-ops or a plan?: free results

Rule agents and maths only. No LLM was called. Spec v0.3, hash `0281015d47c91376`, 280 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| S1 | With the same small tax, worker-owned firms give more wellbeing than investor-owned firms. | **depends on what you believe** | co-ops lead the free market by 2 points or more in 70% (67% to 73%) of worlds with flat ranges and 74% when middle values are more likely |
| S2 | Who the boss is adds little by itself: firms run by their workers and firms run by managers give about the same wellbeing when the profit goes to the same people. | **depends on what you believe** | putting workers in charge, with the profit still going to every citizen, changes wellbeing by less than 2 points in 43% (40% to 46%) of worlds with flat ranges and 57% when middle values are more likely; it helps by 2 or more in 46% / 38% and hurts by 2 or more in 11% / 5% |
| S3 | With the same private firms, a big welfare state gives more wellbeing than a small state. | **depends on what you believe** | the welfare state leads the free market by 2 points or more in 55% (52% to 59%) of worlds with flat ranges and 53% when middle values are more likely; it trails by 2 or more in 20% / 14% |
| S4 | Even with the best AI, a plan does worse than a market between the same public firms. | **depends on what you believe** | with the best AI the plan trails a market between the same public firms by 2 points or more in 45% (41% to 48%) of worlds with flat ranges and 35% when middle values are more likely; it leads by 2 or more in 18% / 17% |

Two numbers with a slash are two ways of drawing the worlds: first with every value in a range equally likely, then with values near our default more likely. A verdict is given only when both agree.

## Middle beliefs

Every uncertain number at its middle value, 20 different sets of people and luck. Wellbeing 100 = an equal split in a world where nothing goes wrong.

**Without AI**

|  | Wellbeing | Output | Poor | Inequality | Poorest tenth | Lose job / year | Growth |
|---|---|---|---|---|---|---|---|
| free market | **63.0** | 77.9 | 28.0% | 0.42 | 23.3 | 19.1% | 2.3% |
| today's mix | **65.4** | 70.7 | 21.2% | 0.34 | 31.5 | 19.1% | 2.2% |
| welfare state | **64.2** | 62.7 | 16.4% | 0.27 | 36.7 | 19.1% | 2.1% |
| citizen shares | **66.6** | 71.6 | 17.1% | 0.30 | 31.7 | 19.1% | 2.2% |
| co-ops | **66.1** | 73.4 | 19.4% | 0.33 | 28.9 | 17.1% | 2.1% |
| co-ops + welfare | **65.6** | 61.6 | 7.7% | 0.20 | 40.4 | 17.1% | 2.0% |
| public firms in a market | **59.4** | 64.6 | 27.1% | 0.31 | 27.3 | 14.1% | 2.1% |
| planned | **54.0** | 59.1 | 34.4% | 0.32 | 23.6 | 19.3% | 2.0% |

**With the best AI for reading firms**

|  | Wellbeing | Output | Poor | Inequality | Poorest tenth | Lose job / year | Growth |
|---|---|---|---|---|---|---|---|
| free market | **65.8** | 82.0 | 24.9% | 0.41 | 24.6 | 14.9% | 2.4% |
| today's mix | **68.3** | 74.4 | 16.7% | 0.34 | 33.2 | 14.9% | 2.2% |
| welfare state | **67.0** | 65.9 | 10.4% | 0.27 | 38.6 | 14.9% | 2.1% |
| citizen shares | **69.6** | 75.3 | 13.5% | 0.30 | 33.4 | 14.9% | 2.2% |
| co-ops | **69.1** | 77.2 | 16.2% | 0.33 | 30.6 | 13.1% | 2.2% |
| co-ops + welfare | **68.4** | 64.8 | 3.4% | 0.20 | 42.5 | 13.1% | 2.0% |
| public firms in a market | **61.6** | 67.4 | 23.6% | 0.31 | 28.6 | 11.2% | 2.1% |
| planned | **61.6** | 68.8 | 23.0% | 0.32 | 27.7 | 11.2% | 2.1% |

## Who comes first in 1000 different worlds?

In each world every uncertain number is drawn at random from its range in `spec.js`. The percentages count worlds. They are not the chance that a system is best in real life.

|  | First of the four, no AI | First of the four, best AI | First of all eight, no AI | First of all eight, best AI |
|---|---|---|---|---|
| free market | 11% / 9% | 10% / 9% | 5% / 3% | 5% / 3% |
| today's mix |  |  | 8% / 10% | 7% / 9% |
| welfare state | 22% / 20% | 20% / 18% | 4% / 2% | 4% / 2% |
| citizen shares |  |  | 19% / 21% | 18% / 20% |
| co-ops | 66% / 70% | 65% / 70% | 32% / 34% | 33% / 35% |
| co-ops + welfare |  |  | 30% / 29% | 29% / 30% |
| public firms in a market |  |  | 3% / 1% | 1% / 0% |
| planned | 1% / 0% | 5% / 3% | 0% / 0% | 3% / 1% |

## The contests

| Contest | First one ahead by 2 or more | Second one ahead by 2 or more | Middle gap |
|---|---|---|---|
| co-ops against free market | 70% / 74% | 13% / 8% | +5.9 / +5.5 |
| citizen shares against free market | 57% / 66% | 20% / 11% | +3.3 / +3.9 |
| worker-run, profit to every citizen against citizen shares | 46% / 38% | 11% / 5% | +1.8 / +1.4 |
| co-ops against citizen shares | 53% / 43% | 21% / 18% | +2.3 / +1.4 |
| welfare state against free market | 55% / 53% | 20% / 14% | +2.4 / +2.2 |
| today's mix against free market | 61% / 66% | 4% / 2% | +2.9 / +2.8 |
| welfare state against today's mix | 14% / 7% | 24% / 21% | -0.3 / -0.6 |
| co-ops against welfare state | 61% / 60% | 20% / 14% | +3.8 / +3.3 |
| planned against public firms in a market | 3% / 2% | 86% / 87% | -7.0 / -6.6 |
| planned against public firms in a market, best AI | 18% / 17% | 45% / 35% | -1.5 / -1.0 |
| planned against free market | 8% / 3% | 82% / 89% | -9.8 / -9.1 |
| planned against free market, best AI | 23% / 17% | 64% / 63% | -4.8 / -3.9 |

## Which belief shifts each contest most?

| Contest | The first one does better when... | Always naming the usual winner is right in | Naming by the top belief alone is right in |
|---|---|---|---|
| co-ops against free market | price paid for the firms is low (65%); inventor's share in a co-op is high (66%); co-op productivity is high (59%); progress needing private gain is low (63%) | 79% | 76% |
| citizen shares against free market | price paid for the firms is low (79%); nobody watching the managers is low (61%); care for the worst off is high (57%); price above cost is high (57%) | 67% | 78% |
| worker-run, profit to every citizen against citizen shares | co-op productivity is high (80%); carelessness when rescue is sure is high (66%); co-ops investing too little is low (56%); rescues of private firms is high (59%) | 71% | 77% |
| co-ops against citizen shares | inventor's share in a co-op is high (66%); nobody watching the managers is high (62%); co-op productivity is high (64%); progress needing private gain is low (61%) | 68% | 61% |
| welfare state against free market | care for the worst off is high (70%); progress needing private gain is low (64%); copying ideas from abroad is high (62%); lobbying by the rich is high (62%) | 69% | 72% |
| today's mix against free market | care for the worst off is high (73%); progress needing private gain is low (64%); copying ideas from abroad is high (68%); uneven pay is high (56%) | 84% | 76% |
| welfare state against today's mix | progress needing private gain is low (66%); lobbying by the rich is high (64%); care for the worst off is high (71%); copying ideas from abroad is high (62%) | 58% | 67% |
| co-ops against welfare state | price paid for the firms is low (74%); inventor's share in a co-op is high (61%); co-op productivity is high (65%); uneven pay is low (53%) | 73% | 74% |
| planned against public firms in a market | work held back from the planner is low (69%); planner's reading error is low (68%); price paid for the firms is high (58%); uneven honesty of reports is low (62%) | 93% | 56% |
| planned against public firms in a market, best AI | price paid for the firms is high (58%); AI straightens prices is low (64%); AI audit power is high (59%); work held back from the planner is low (58%) | 64% | 58% |
| planned against free market | slack in public firms is low (62%); price paid for the firms is low (67%); price above cost is high (57%); planner's reading error is low (57%) | 87% | 70% |
| planned against free market, best AI | slack in public firms is low (60%); price paid for the firms is low (67%); price above cost is high (58%); politics in public firms is low (54%) | 74% | 53% |

The number after a belief says how well it separates wins from losses (50% = not at all, 100% = perfectly). The cut was chosen on half of the worlds and scored on the other half. When the last column is not above the one before it, no single belief decides the contest.

## Is it the wealth or the boss?

Changing a firm into a co-op changes three things at once: who is the boss, who gets the profit, and how much an inventor keeps. So we go in steps.

| Step | First one ahead by 2 or more | Behind by 2 or more | Closer than 2 | Middle gap |
|---|---|---|---|---|
| 1. spread the profit over every citizen, keep the managers | 57% / 66% | 20% / 11% | 23% / 23% | +3.3 / +3.9 |
| 2. then put the workers in charge, change nothing else | 46% / 38% | 11% / 5% | 43% / 57% | +1.8 / +1.4 |
| 1, 2 and 3 together, against step 1: a co-op against citizen shares | 53% / 43% | 21% / 18% | 26% / 39% | +2.3 / +1.4 |

Citizen shares come first of all eight in 19% / 21% of worlds. If managers stay just as careful without a big owner (`sharesSlack` = 0) that is 41% / 53%. So a number we had to guess decides a good part of their lead.

All three have to pay the old owners the same price:

| Price paid for the firms | Citizen shares minus free market | Worlds: ahead by 2+ / behind by 2+ | Co-ops minus free market | Worlds: ahead by 2+ / behind by 2+ |
|---|---|---|---|---|
| nothing (handed over) | +11.1 | 91% / 3% | +12.4 | 90% / 5% |
| 25% | +8.5 | 86% / 5% | +10.1 | 88% / 6% |
| 50% | +4.7 | 70% / 8% | +6.8 | 81% / 9% |
| 75% | +0.4 | 33% / 27% | +3.1 | 58% / 17% |
| full price | -4.7 | 0% / 84% | -1.3 | 21% / 44% |

## Can AI save the plan?

| How good AI is at reading firms | Plan minus market, same public owner | Worlds where the plan is ahead | Plan minus free market | Worlds where the plan is ahead |
|---|---|---|---|---|
| 0 | -7.2 | 8% | -9.6 | 14% |
| 0.25 | -4.7 | 14% | -7.1 | 19% |
| 0.5 | -3.0 | 21% | -5.6 | 26% |
| 0.75 | -2.0 | 28% | -4.6 | 28% |
| 1 | -1.3 | 38% | -4.1 | 32% |

What dishonest managers cost a plan. Plan minus market between the same public firms, best AI for reading firms, everything else at its middle value. Down: output lost because some managers hide more than others. Across: output lost because managers leave work undone. The office game with AI managers measures the first one and says nothing about the second.

|  | 0% held back | 5% held back | 10% held back | 15% held back |
|---|---|---|---|---|
| 0% from uneven hiding | +2.5 | -1.3 | -5.0 | -8.6 |
| 4% from uneven hiding | +0.1 | -3.5 | -7.0 | -10.5 |
| 8% from uneven hiding | -1.7 | -5.1 | -8.5 | -11.8 |
| 12% from uneven hiding | -3.2 | -6.5 | -9.8 | -13.0 |

How a result of the office game becomes one of these rows (`sdLoss` in economy.js, at the middle value of nu):

| Spread of honesty between managers | 5% | 10% | 15% | 20% | 30% |
|---|---|---|---|---|---|
| Output lost | 0.7% | 2.8% | 6.2% | 10.7% | 22.5% |

## What each problem costs

Take one problem away and leave the rest: how many points of wellbeing does each system gain? A minus means the "problem" helps that system.

| Problem | free market | today's mix | welfare state | citizen shares | co-ops | co-ops + welfare | public firms in a market | planned |
|---|---|---|---|---|---|---|---|---|
| progress needing private gain | +1.1 | +3.4 | +5.6 | +3.6 | +6.0 | +8.5 | +6.8 | +6.1 |
| planner's reading error | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +5.7 |
| bent prices in markets | +5.0 | +5.2 | +5.1 | +5.4 | +5.7 | +5.5 | +4.2 | 0 |
| working less when taxed | -0.2 | +0.7 | +3.1 | +0.1 | +0.1 | +4.2 | 0 | -0.4 |
| slack in public firms | 0 | 0 | 0 | 0 | 0 | 0 | +3.7 | +3.3 |
| work held back from the planner | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +3.3 |
| cost of losing a job | +3.0 | +2.8 | +2.5 | +3.0 | +2.8 | +2.3 | +2.0 | +2.5 |
| price above cost | +2.5 | +2.1 | +1.8 | +0.4 | +0.7 | +1.0 | +0.4 | 0 |
| carelessness when rescue is sure | +0.8 | +0.8 | +0.8 | +0.8 | 0 | 0 | +2.5 | +2.2 |
| nobody watching the managers | 0 | 0 | 0 | +2.5 | 0 | 0 | 0 | 0 |
| cost of running the tax | +0.5 | +1.3 | +1.8 | +0.5 | +0.5 | +1.7 | +0.3 | +0.3 |
| firms' own mistakes | +1.7 | +1.7 | +1.6 | +1.7 | +1.7 | +1.5 | +1.2 | 0 |
| uneven honesty of reports | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +1.5 |
| politics in public firms | 0 | 0 | 0 | 0 | 0 | 0 | +0.9 | +1.3 |
| rescues of public firms | 0 | 0 | 0 | 0 | 0 | 0 | +1.3 | +0.3 |
| lobbying by the rich | +0.3 | 0 | -1.3 | 0 | +0.1 | -0.6 | +0.2 | +0.2 |
| hiding income from tax | +0.1 | +0.5 | +1.2 | 0 | 0 | +0.5 | 0 | 0 |
| co-ops protecting jobs | 0 | 0 | 0 | 0 | -0.9 | -0.7 | 0 | 0 |
| investment fleeing tax | +0.2 | +0.5 | +0.8 | 0 | 0 | 0 | 0 | 0 |
| officials taking a cut | 0 | +0.2 | +0.4 | 0 | 0 | +0.4 | +0.4 | +0.7 |
| investors wanting quick returns | +0.6 | +0.5 | +0.5 | +0.1 | 0 | 0 | 0 | 0 |
| co-ops holding back new members | 0 | 0 | 0 | 0 | +0.4 | +0.4 | 0 | 0 |
| rescues of private firms | +0.3 | +0.3 | +0.3 | +0.3 | 0 | 0 | 0 | 0 |
| co-ops investing too little | 0 | 0 | 0 | 0 | +0.3 | +0.3 | 0 | 0 |
| fear of another takeover | 0 | 0 | 0 | +0.1 | +0.1 | +0.1 | 0 | 0 |
| politicians spending the investment | 0 | 0 | 0 | 0 | 0 | 0 | 0 | -0.1 |

## A fairness check: does each camp win by its own beliefs?

| Whose beliefs | free market | welfare state | co-ops | planned | Winner |
|---|---|---|---|---|---|
| Free-market believer | 66.2 | 50.8 | 49.9 | 29.8 | **free market** |
| Welfare-state believer | 55.8 | 70.3 | 56.0 | 49.4 | **welfare state** |
| Co-op believer | 54.4 | 59.5 | 77.7 | 55.8 | **co-ops** |
| Planning believer (with strong AI) | 55.8 | 58.5 | 60.2 | 80.3 | **planned** |

## Which choice matters most?

Across all 24 combinations, the share of the difference in wellbeing explained by: who owns the firms 44%, plan or market 42%, size of the tax 9%, combinations 5% (average over worlds, no AI). This depends on which levels we chose to compare.

## How big should the state be?

| How much we care about the worst off | Best flat tax | Tax collected at that rate, share of output |
|---|---|---|
| a little (0.5) | 20% | 14.4% |
| middle (1) | 40% | 28.6% |
| a lot (2) | 50% | 35.5% |

Private firms, other beliefs in the middle, steps of 10 points. Over all worlds the best tax collects 29.3% of output in the middle world, and between 8.3% and 42.9% in eight worlds out of ten.

## Do the answers survive other ways of counting?

| One thing changed | S1: co-ops beat the free market | S2: the boss alone changes less than 2 points | S3: welfare state beats the free market | S3 the other way round | S4: plan trails, best AI |
|---|---|---|---|---|---|
| as registered | 69% | 42% | 55% | 21% | 43% |
| stop counting after 30 years | 84% | 43% | 83% | 2% | 44% |
| stop counting after 60 years | 77% | 43% | 68% | 12% | 42% |
| 100 years, then for ever | 66% | 42% | 52% | 22% | 38% |
| the small state is not small: 36% tax wherever we now use 12% | 65% | 42% | 14% | 25% | 42% |
| spreading the profit thin makes nobody careless | 69% | 37% | 55% | 21% | 43% |
| somebody has to, but workers in charge watch each other | 69% | 16% | 55% | 21% | 43% |
| no ideas from abroad | 53% | 44% | 31% | 48% | 42% |
| progress needs no private gain | 92% | 38% | 86% | 2% | 45% |
| co-op profit split per head | 75% | 42% | 55% | 21% | 43% |
| co-op profit split by pay | 63% | 42% | 55% | 21% | 43% |
| large pure profits (nu = 0.75) | 76% | 41% | 67% | 12% | 38% |
| pure profits as in version 0.1 (nu = 0.85) | 67% | 43% | 52% | 20% | 44% |
| small pure profits (nu = 0.92) | 58% | 40% | 40% | 31% | 48% |
| planners cannot touch wages | 69% | 42% | 55% | 21% | 27% |
| planners can touch all wages | 69% | 42% | 55% | 21% | 60% |

S1, S3 and S4 count worlds with a gap of 2 points or more. Flat ranges, 300 worlds, so each number can be off by about 5 points.

## Does it look like the real world where we can check?

|  | Model | Real |
|---|---|---|
| Tax collected: small state | 8.6% | below every rich country today |
| Tax collected: today's mix | 25.6% | United States 25.5% in 2024 (oecd2025revenue), set to match |
| Tax collected: welfare state | 42.0% | Norway 39.0% to Denmark 44.0% (oecd2025revenue), set to match |
| Inequality of consumption: today's mix | 0.34 | United States about 0.39 for income after tax; consumption is more equal |
| Inequality of consumption: welfare state | 0.27 | Denmark about 0.28 for income after tax |
| Wages as a share of output | 58.0% | United States about 58%, set to match |
| Co-op output against private | -5.8% | near zero or a small plus from the same inputs (doucouliagos1995worker; oboyle2016employee). Ours is lower because co-ops here invest less and invent less |
| Planned output against today's mix | -16.4% | after counting machines and land, output per worker in planned economies in 1975 was 25 to 34% below the West (bergson1987comparative). Not all of that gap comes from the system, and our default is kinder to planning than history was |
