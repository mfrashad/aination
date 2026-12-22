# Free market, welfare state, co-ops or a plan?: free results

Rule agents and maths only. No LLM was called. Spec v0.4, hash `d436fda1a40c0fe7`, 280 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| S1 | With the same small tax, worker-owned firms give more wellbeing than investor-owned firms. | **depends on how the ranges are weighed** | co-ops lead the free market by 2 points or more in 74% (71% to 76%) of worlds with flat ranges and 81% when middle values are more likely |
| S2 | Who the boss is adds little by itself: firms run by their workers and firms run by managers give about the same wellbeing when the profit goes to the same people. | **depends on what you believe** | putting workers in charge, with the profit still going to every citizen, changes wellbeing by less than 2 points in 54% (51% to 57%) of worlds with flat ranges and 70% when middle values are more likely; it helps by 2 or more in 33% / 23% and hurts by 2 or more in 13% / 7% |
| S3 | With the same private firms, a big welfare state gives more wellbeing than a small state. | **depends on what you believe** | the welfare state leads the free market by 2 points or more in 61% (58% to 64%) of worlds with flat ranges and 60% when middle values are more likely; it trails by 2 or more in 13% / 9% |
| S4 | Even with the best AI, a plan does worse than a market between the same public firms. | **depends on what you believe** | with the best AI the plan trails a market between the same public firms by 2 points or more in 39% (36% to 42%) of worlds with flat ranges and 30% when middle values are more likely; it leads by 2 or more in 21% / 20% |

Two numbers with a slash are two ways of drawing the worlds: first with every value in a range equally likely, then with values near our default more likely. A verdict is given only when both agree.

## Middle beliefs

Every uncertain number at its middle value, 20 different sets of people and luck. Wellbeing 100 = an equal split in a world where nothing goes wrong.

**Without AI**

|  | Wellbeing | Output | Poor | Inequality | Poorest tenth | Lose job / year | Growth |
|---|---|---|---|---|---|---|---|
| free market | **61.7** | 76.6 | 29.0% | 0.42 | 22.9 | 19.1% | 2.3% |
| today's mix | **64.4** | 69.8 | 22.4% | 0.34 | 31.1 | 19.1% | 2.2% |
| welfare state | **63.5** | 62.1 | 17.6% | 0.27 | 36.4 | 19.1% | 2.1% |
| citizen shares | **66.6** | 71.6 | 17.1% | 0.30 | 31.7 | 19.1% | 2.2% |
| co-ops | **65.8** | 73.0 | 19.6% | 0.33 | 28.8 | 16.4% | 2.1% |
| co-ops + welfare | **65.3** | 61.4 | 8.1% | 0.20 | 40.2 | 16.4% | 2.0% |
| public firms in a market | **59.4** | 64.6 | 27.1% | 0.31 | 27.3 | 14.1% | 2.1% |
| planned | **54.1** | 58.9 | 34.3% | 0.31 | 23.9 | 19.3% | 2.0% |

**With the best AI for reading firms**

|  | Wellbeing | Output | Poor | Inequality | Poorest tenth | Lose job / year | Growth |
|---|---|---|---|---|---|---|---|
| free market | **64.4** | 80.6 | 25.8% | 0.41 | 24.2 | 14.9% | 2.3% |
| today's mix | **67.2** | 73.5 | 17.8% | 0.34 | 32.8 | 14.9% | 2.2% |
| welfare state | **66.2** | 65.3 | 11.4% | 0.27 | 38.3 | 14.9% | 2.1% |
| citizen shares | **69.6** | 75.3 | 13.5% | 0.30 | 33.4 | 14.9% | 2.2% |
| co-ops | **68.8** | 76.7 | 16.5% | 0.33 | 30.4 | 12.5% | 2.1% |
| co-ops + welfare | **68.1** | 64.5 | 3.7% | 0.20 | 42.3 | 12.5% | 2.0% |
| public firms in a market | **61.6** | 67.4 | 23.6% | 0.31 | 28.6 | 11.2% | 2.1% |
| planned | **61.8** | 68.7 | 22.7% | 0.31 | 28.0 | 11.2% | 2.1% |

## Who comes first in 1000 different worlds?

In each world every uncertain number is drawn at random from its range in `spec.js`. The percentages count worlds. They are not the chance that a system is best in real life.

|  | First of the four, no AI | First of the four, best AI | First of all eight, no AI | First of all eight, best AI |
|---|---|---|---|---|
| free market | 7% / 5% | 7% / 5% | 3% / 1% | 3% / 1% |
| today's mix |  |  | 6% / 5% | 5% / 5% |
| welfare state | 25% / 21% | 23% / 19% | 4% / 2% | 4% / 3% |
| citizen shares |  |  | 22% / 28% | 22% / 27% |
| co-ops | 66% / 74% | 62% / 72% | 31% / 31% | 31% / 32% |
| co-ops + welfare |  |  | 30% / 30% | 28% / 30% |
| public firms in a market |  |  | 4% / 2% | 2% / 1% |
| planned | 2% / 0% | 7% / 5% | 0% / 0% | 4% / 2% |

## The contests

| Contest | First one ahead by 2 or more | Second one ahead by 2 or more | Middle gap |
|---|---|---|---|
| co-ops against free market | 74% / 81% | 8% / 4% | +6.5 / +5.9 |
| only the profit goes to every citizen against free market | 90% / 98% | 0% / 0% | +9.4 / +9.4 |
| citizen shares against free market | 65% / 75% | 14% / 5% | +4.9 / +5.2 |
| worker-run, profit to every citizen against citizen shares | 33% / 23% | 13% / 7% | +0.8 / +0.7 |
| co-ops against citizen shares | 46% / 35% | 24% / 22% | +1.6 / +0.6 |
| welfare state against free market | 61% / 60% | 13% / 9% | +3.1 / +3.0 |
| today's mix against free market | 69% / 70% | 3% / 1% | +3.0 / +3.0 |
| welfare state against today's mix | 15% / 8% | 19% / 16% | +0.1 / -0.2 |
| co-ops against welfare state | 60% / 61% | 19% / 12% | +3.6 / +3.3 |
| planned against public firms in a market | 4% / 2% | 83% / 86% | -6.3 / -6.1 |
| planned against public firms in a market, best AI | 21% / 20% | 39% / 30% | -0.9 / -0.5 |
| planned against free market | 9% / 6% | 78% / 82% | -7.9 / -7.6 |
| planned against free market, best AI | 28% / 25% | 54% / 53% | -2.9 / -2.5 |

## Which belief shifts each contest most?

| Contest | The first one does better when... | Always naming the usual winner is right in | Naming by the top belief alone is right in |
|---|---|---|---|
| co-ops against free market | price paid for the firms is low (70%); inventor's share in a co-op is high (65%); progress needing private gain is low (59%); inventor's share in a private firm is low (52%) | 83% | 72% |
| only the profit goes to every citizen against free market | price paid for the firms is low (50%); planner's reading error is low (50%); know-how that cannot be written down is low (50%); uneven honesty of reports is low (50%) | 100% | 100% |
| citizen shares against free market | price paid for the firms is low (79%); nobody watching the managers is low (61%); care for the worst off is high (59%); inventor's share in a private firm is low (55%) | 74% | 81% |
| worker-run, profit to every citizen against citizen shares | co-op productivity is high (81%); carelessness when rescue is sure is high (59%); rescues of co-ops is low (55%); co-ops investing too little is low (53%) | 59% | 81% |
| co-ops against citizen shares | co-op productivity is high (64%); inventor's share in a co-op is high (64%); nobody watching the managers is high (65%); inventor's share under citizen shares is low (63%) | 62% | 64% |
| welfare state against free market | care for the worst off is high (71%); how fast firms outgrow their boss is low (55%); copying ideas from abroad is high (58%); progress needing private gain is low (63%) | 73% | 75% |
| today's mix against free market | care for the worst off is high (73%); progress needing private gain is low (69%); copying ideas from abroad is high (62%); how fast firms outgrow their boss is low (60%) | 87% | 77% |
| welfare state against today's mix | care for the worst off is high (65%); working less when taxed is low (54%); lobbying by the rich is high (60%); progress needing private gain is low (64%) | 51% | 64% |
| co-ops against welfare state | price paid for the firms is low (76%); inventor's share in a co-op is high (60%); care for the worst off is low (59%); co-op profit shared by pay is low (55%) | 69% | 78% |
| planned against public firms in a market | planner's reading error is low (67%); work held back from the planner is low (68%); uneven honesty of reports is low (64%); price paid for the firms is high (57%) | 93% | 64% |
| planned against public firms in a market, best AI | price paid for the firms is high (62%); know-how that cannot be written down is low (60%); work held back from the planner is low (58%); AI audit power is high (61%) | 60% | 61% |
| planned against free market | work held back from the planner is low (63%); price paid for the firms is low (65%); slack in public firms is low (59%); inventor's share in a public firm is high (58%) | 85% | 51% |
| planned against free market, best AI | price paid for the firms is low (63%); inventor's share in a public firm is high (59%); slack in public firms is low (61%); price above cost is high (61%) | 65% | 61% |

The number after a belief says how well it separates wins from losses (50% = not at all, 100% = perfectly). The cut was chosen on half of the worlds and scored on the other half. When the last column is not above the one before it, no single belief decides the contest.

## Is it the wealth or the boss?

Changing a firm into a co-op changes several things at once. So we go in steps. Step 2 adds what may come with spreading the profit thin: careless managers, inventors who keep less, and the fear that firms are taken again.

| Step | First one ahead by 2 or more | Behind by 2 or more | Closer than 2 | Middle gap |
|---|---|---|---|---|
| 1. the profit goes to every citizen, nothing else changes | 90% / 98% | 0% / 0% | 10% / 2% | +9.4 / +9.4 |
| 1 and 2: citizen shares, with the side effects | 65% / 75% | 14% / 5% | 22% / 20% | +4.9 / +5.2 |
| 3. from there, put the workers in charge | 33% / 23% | 13% / 7% | 54% / 70% | +0.8 / +0.7 |
| a real co-op against citizen shares: its profit goes to its own workers | 46% / 35% | 24% / 22% | 31% / 43% | +1.6 / +0.6 |
| a real co-op against the free market | 74% / 81% | 8% / 4% | 18% / 15% | +6.5 / +5.9 |

Citizen shares come first of all eight in 22% / 28% of worlds. If managers stay just as careful without a big owner (`sharesSlack` = 0) that is 48% / 62%. So a number we had to guess decides a good part of their lead.

All three have to pay the old owners the same price:

| Price paid for the firms | Citizen shares minus free market | Worlds: ahead by 2+ / behind by 2+ | Co-ops minus free market | Worlds: ahead by 2+ / behind by 2+ |
|---|---|---|---|---|
| nothing (handed over) | +12.5 | 94% / 2% | +13.7 | 95% / 2% |
| 25% | +10.0 | 91% / 3% | +11.3 | 93% / 2% |
| 50% | +6.2 | 81% / 6% | +7.8 | 84% / 5% |
| 75% | +1.7 | 46% / 16% | +3.9 | 67% / 11% |
| full price | -3.4 | 2% / 69% | -1.0 | 20% / 36% |

## Can AI save the plan?

| How good AI is at reading firms | Plan minus market, same public owner | Worlds where the plan is ahead | Plan minus free market | Worlds where the plan is ahead |
|---|---|---|---|---|
| 0 | -6.4 | 11% | -7.2 | 15% |
| 0.25 | -4.0 | 19% | -4.9 | 26% |
| 0.5 | -2.5 | 25% | -3.9 | 33% |
| 0.75 | -1.4 | 33% | -2.9 | 37% |
| 1 | -0.5 | 44% | -2.5 | 41% |

What dishonest managers cost a plan. Plan minus market between the same public firms, best AI for reading firms, everything else at its middle value. Down: output lost because some managers hide more than others. Across: output lost because managers leave work undone. The office game with AI managers measures the first one and says nothing about the second. All five managers in one run are copies of one AI model, so real managers may differ more than the game shows.

|  | 0% held back | 5% held back | 10% held back | 15% held back |
|---|---|---|---|---|
| 0% from uneven hiding | +2.7 | -1.1 | -4.8 | -8.4 |
| 4% from uneven hiding | +0.2 | -3.4 | -6.9 | -10.3 |
| 8% from uneven hiding | -1.5 | -5.0 | -8.4 | -11.7 |
| 12% from uneven hiding | -3.0 | -6.4 | -9.7 | -12.9 |

How a result of the office game becomes one of these rows (`sdLoss` in economy.js, at the middle value of nu):

| Spread of honesty between managers | 5% | 10% | 15% | 20% | 30% |
|---|---|---|---|---|---|
| Output lost | 0.7% | 2.8% | 6.2% | 10.7% | 22.5% |

## What each problem costs

Take one problem away and leave the rest: how many points of wellbeing does each system gain? A minus means the "problem" helps that system.

| Problem | free market | today's mix | welfare state | citizen shares | co-ops | co-ops + welfare | public firms in a market | planned |
|---|---|---|---|---|---|---|---|---|
| progress needing private gain | +2.4 | +4.4 | +6.3 | +3.6 | +6.0 | +8.5 | +6.8 | +6.2 |
| planner's reading error | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +5.7 |
| bent prices in markets | +4.9 | +5.1 | +5.0 | +5.4 | +5.6 | +5.4 | +4.2 | 0 |
| working less when taxed | -0.3 | +0.7 | +3.0 | +0.1 | +0.1 | +4.2 | 0 | -0.4 |
| slack in public firms | 0 | 0 | 0 | 0 | 0 | 0 | +3.7 | +3.3 |
| work held back from the planner | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +3.3 |
| cost of losing a job | +3.0 | +2.7 | +2.4 | +3.0 | +2.7 | +2.2 | +2.0 | +2.5 |
| carelessness when rescue is sure | +0.7 | +0.8 | +0.8 | +0.8 | +0.4 | +0.4 | +2.5 | +2.2 |
| price above cost | +2.5 | +2.0 | +1.7 | +0.4 | +0.7 | +1.0 | +0.4 | 0 |
| nobody watching the managers | 0 | 0 | 0 | +2.5 | 0 | 0 | 0 | 0 |
| cost of running the tax | +0.5 | +1.3 | +1.7 | +0.5 | +0.5 | +1.7 | +0.3 | +0.3 |
| firms' own mistakes | +1.6 | +1.6 | +1.5 | +1.7 | +1.6 | +1.5 | +1.2 | 0 |
| uneven honesty of reports | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +1.5 |
| politics in public firms | 0 | 0 | 0 | 0 | 0 | 0 | +0.9 | +1.3 |
| rescues of public firms | 0 | 0 | 0 | 0 | 0 | 0 | +1.3 | +0.3 |
| hiding income from tax | +0.1 | +0.5 | +1.2 | 0 | 0 | +0.5 | 0 | 0 |
| lobbying by the rich | +0.3 | +0.1 | -1.1 | 0 | +0.1 | -0.6 | +0.2 | +0.2 |
| investment fleeing tax | +0.2 | +0.4 | +0.8 | 0 | 0 | 0 | 0 | 0 |
| co-ops protecting jobs | 0 | 0 | 0 | 0 | -0.8 | -0.6 | 0 | 0 |
| investors wanting quick returns | +0.5 | +0.5 | +0.5 | +0.1 | 0 | 0 | 0 | 0 |
| officials taking a cut | 0 | +0.2 | +0.4 | 0 | 0 | +0.4 | +0.4 | +0.5 |
| co-ops holding back new members | 0 | 0 | 0 | 0 | +0.4 | +0.4 | 0 | 0 |
| rescues of private firms | +0.3 | +0.3 | +0.3 | +0.3 | +0.2 | +0.3 | 0 | 0 |
| co-ops investing too little | 0 | 0 | 0 | 0 | +0.3 | +0.3 | 0 | 0 |
| fear of another takeover | 0 | 0 | 0 | +0.1 | +0.1 | +0.1 | 0 | 0 |
| politicians spending the investment | 0 | 0 | 0 | 0 | 0 | 0 | 0 | -0.1 |

## A fairness check: does each camp win by its own beliefs?

| Whose beliefs | free market | welfare state | co-ops | planned | Winner |
|---|---|---|---|---|---|
| Free-market believer | 64.6 | 50.2 | 48.9 | 30.4 | **free market** |
| Welfare-state believer | 55.6 | 70.1 | 55.8 | 49.5 | **welfare state** |
| Co-op believer | 52.0 | 57.7 | 77.6 | 56.0 | **co-ops** |
| Planning believer (with strong AI) | 53.3 | 57.1 | 59.9 | 80.4 | **planned** |

## Which choice matters most?

Across all 24 combinations, the share of the difference in wellbeing explained by: who owns the firms 45%, plan or market 40%, size of the tax 10%, combinations 6% (average over worlds, no AI). This depends on which levels we chose to compare.

## How big should the state be?

| How much we care about the worst off | Best flat tax | Tax collected at that rate, share of output |
|---|---|---|
| a little (0.5) | 20% | 14.4% |
| middle (1) | 40% | 28.6% |
| a lot (2) | 60% | 42.3% |

Private firms, other beliefs in the middle, steps of 10 points. Over all worlds the best tax collects 32.3% of output in the middle world, and between 15.3% and 40.8% in eight worlds out of ten.

## Do the answers survive other ways of counting?

| One thing changed | S1: co-ops beat the free market | S2: the boss alone changes less than 2 points | S3: welfare state beats the free market | S3 the other way round | S4: plan trails, best AI |
|---|---|---|---|---|---|
| as registered | 72% | 54% | 60% | 14% | 35% |
| stop counting after 30 years | 86% | 54% | 85% | 3% | 35% |
| stop counting after 60 years | 79% | 54% | 72% | 8% | 35% |
| 100 years, then for ever | 72% | 54% | 57% | 15% | 28% |
| the small state is not small: 36% tax wherever we now use 12% | 67% | 54% | 14% | 18% | 35% |
| spreading the profit thin makes nobody careless | 72% | 53% | 60% | 14% | 35% |
| somebody has to, but workers in charge watch each other | 72% | 20% | 60% | 14% | 35% |
| no ideas from abroad | 61% | 57% | 37% | 34% | 34% |
| progress needs no private gain | 89% | 51% | 83% | 1% | 38% |
| co-op profit split per head | 79% | 54% | 60% | 14% | 35% |
| co-op profit split by pay | 67% | 54% | 60% | 14% | 35% |
| large pure profits (nu = 0.75) | 80% | 54% | 71% | 7% | 32% |
| pure profits as in version 0.1 (nu = 0.85) | 74% | 55% | 56% | 15% | 37% |
| small pure profits (nu = 0.92) | 65% | 53% | 43% | 26% | 42% |
| planners cannot touch wages | 72% | 54% | 60% | 14% | 26% |
| planners can touch all wages | 72% | 54% | 60% | 14% | 49% |

S1, S3 and S4 count worlds with a gap of 2 points or more. Flat ranges, 300 worlds, so each number can be off by about 5 points.

## Which of our choices can flip a verdict?

Nobody knows these numbers. Each row fixes one of them. 400 worlds drawn each way.

| We assume | S1: co-ops ahead by 2+ | behind by 2+ | S1 would say | S2: closer than 2 | the boss helps by 2+ | hurts by 2+ | S2 would say |
|---|---|---|---|---|---|---|---|
| as registered | 76% / 82% | 7% / 4% | depends on how the ranges are weighed | 54% / 68% | 34% / 25% | 13% / 7% | depends on what you believe |
| co-ops are never rescued | 80% / 84% | 6% / 3% | supported in this model | 43% / 59% | 47% / 37% | 10% / 4% | depends on what you believe |
| co-ops are rescued as often as private firms | 73% / 78% | 10% / 6% | depends on what you believe | 62% / 75% | 19% / 13% | 19% / 12% | depends on what you believe |
| inventors in private firms keep everything before tax | 69% / 69% | 13% / 9% | depends on what you believe | 54% / 68% | 34% / 25% | 13% / 7% | depends on what you believe |
| inventors in private firms keep as little as under citizen shares | 81% / 87% | 6% / 2% | supported in this model | 54% / 68% | 34% / 25% | 13% / 7% | depends on what you believe |
| spreading the profit thin makes nobody careless | 76% / 82% | 7% / 4% | depends on how the ranges are weighed | 53% / 65% | 35% / 27% | 13% / 8% | depends on what you believe |
| it does, but workers in charge watch each other | 76% / 82% | 7% / 4% | depends on how the ranges are weighed | 21% / 21% | 77% / 79% | 3% / 0% | depends on what you believe |

## Does it look like the real world where we can check?

|  | Model | Real |
|---|---|---|
| Tax collected: small state | 8.6% | below every rich country today |
| Tax collected: today's mix | 25.6% | United States 25.5% in 2024 (oecd2025revenue), set to match |
| Tax collected: welfare state | 42.0% | Norway 39.0% to Denmark 44.0% (oecd2025revenue), set to match |
| Inequality of consumption: today's mix | 0.34 | United States about 0.39 for income after tax; consumption is more equal |
| Inequality of consumption: welfare state | 0.27 | Denmark about 0.28 for income after tax |
| Wages as a share of output | 58.0% | United States about 58%, set to match |
| Co-op output against private | -4.7% | near zero or a small plus from the same inputs (doucouliagos1995worker; oboyle2016employee). Ours is lower because co-ops here invest less and invent less |
| Planned output against today's mix | -15.6% | after counting machines and land, output per worker in planned economies in 1975 was 25 to 34% below the West (bergson1987comparative). Not all of that gap comes from the system, and our default is kinder to planning than history was |
