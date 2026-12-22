# Free market, welfare state, co-ops or a plan?: free results

Rule agents and maths only. No LLM was called. Spec v0.2, hash `b337eaf1e890b7c4`, 260 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| S1 | With the same small tax, worker-owned firms give more wellbeing than investor-owned firms. | **depends on what you believe** | co-ops lead the free market by 2 points or more in 72% (69% to 75%) of worlds with flat ranges and 73% when middle values are more likely |
| S2 | What helps is that more people own the profit. That the workers are in charge adds little. | **depends on how the ranges are weighed** | co-ops lead ordinary firms with citizen shares by 2 points or more in 24% (22% to 27%) of worlds with flat ranges and 11% when middle values are more likely; they trail by 2 or more in 43% / 48% |
| S3 | With the same private firms, a big welfare state gives more wellbeing than a small state. | **depends on what you believe** | the welfare state leads the free market by 2 points or more in 53% (50% to 56%) of worlds with flat ranges and 52% when middle values are more likely; it trails by 2 or more in 18% / 14% |
| S4 | Even with the best AI, a plan does worse than a market between the same public firms. | **depends on what you believe** | with the best AI the plan trails a market between the same public firms by 2 points or more in 46% (43% to 49%) of worlds with flat ranges and 37% when middle values are more likely; it leads by 2 or more in 19% / 17% |

Two numbers with a slash are two ways of drawing the worlds: first with every value in a range equally likely, then with values near our default more likely. A verdict is given only when both agree.

## Middle beliefs

Every uncertain number at its middle value, 20 different sets of people and luck. Wellbeing 100 = an equal split in a world where nothing goes wrong.

**Without AI**

|  | Wellbeing | Output | Poor | Inequality | Poorest tenth | Lose job / year | Growth |
|---|---|---|---|---|---|---|---|
| free market | **63.0** | 77.9 | 28.0% | 0.42 | 23.3 | 19.1% | 2.3% |
| today's mix | **65.4** | 70.7 | 21.2% | 0.34 | 31.5 | 19.1% | 2.2% |
| welfare state | **64.2** | 62.7 | 16.4% | 0.27 | 36.7 | 19.1% | 2.1% |
| citizen shares | **69.1** | 74.7 | 14.3% | 0.30 | 33.1 | 19.1% | 2.2% |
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
| citizen shares | **72.2** | 78.6 | 10.9% | 0.30 | 34.9 | 14.9% | 2.2% |
| co-ops | **69.1** | 77.2 | 16.2% | 0.33 | 30.6 | 13.1% | 2.2% |
| co-ops + welfare | **68.4** | 64.8 | 3.4% | 0.20 | 42.5 | 13.1% | 2.0% |
| public firms in a market | **61.6** | 67.4 | 23.6% | 0.31 | 28.6 | 11.2% | 2.1% |
| planned | **61.6** | 68.8 | 23.0% | 0.32 | 27.7 | 11.2% | 2.1% |

## Who comes first in 1000 different worlds?

In each world every uncertain number is drawn at random from its range in `spec.js`. The percentages count worlds. They are not the chance that a system is best in real life.

|  | First of the four, no AI | First of the four, best AI | First of all eight, no AI | First of all eight, best AI |
|---|---|---|---|---|
| free market | 12% / 9% | 11% / 9% | 4% / 2% | 4% / 2% |
| today's mix |  |  | 5% / 4% | 4% / 4% |
| welfare state | 22% / 19% | 19% / 17% | 3% / 2% | 3% / 1% |
| citizen shares |  |  | 40% / 54% | 38% / 53% |
| co-ops | 65% / 72% | 64% / 71% | 21% / 18% | 22% / 19% |
| co-ops + welfare |  |  | 26% / 20% | 26% / 20% |
| public firms in a market |  |  | 1% / 0% | 0% / 0% |
| planned | 1% / 0% | 5% / 3% | 1% / 0% | 3% / 1% |

## The contests

| Contest | First one ahead by 2 or more | Second one ahead by 2 or more | Middle gap |
|---|---|---|---|
| co-ops against free market | 72% / 73% | 13% / 9% | +6.1 / +5.4 |
| citizen shares against free market | 76% / 87% | 6% / 1% | +6.9 / +6.8 |
| co-ops against citizen shares | 24% / 11% | 43% / 48% | -1.2 / -1.9 |
| welfare state against free market | 53% / 52% | 18% / 14% | +2.4 / +2.2 |
| today's mix against free market | 62% / 63% | 5% / 1% | +2.8 / +2.7 |
| welfare state against today's mix | 15% / 7% | 25% / 24% | -0.4 / -0.6 |
| co-ops against welfare state | 61% / 62% | 19% / 12% | +3.8 / +3.4 |
| planned against public firms in a market | 3% / 2% | 84% / 87% | -6.9 / -6.4 |
| planned against public firms in a market, best AI | 19% / 17% | 46% / 37% | -1.5 / -0.9 |
| planned against free market | 6% / 3% | 82% / 89% | -9.6 / -9.3 |
| planned against free market, best AI | 21% / 18% | 63% / 64% | -4.7 / -4.3 |

## Which belief shifts each contest most?

| Contest | The first one does better when... | Always naming the usual winner is right in | Naming by the top belief alone is right in |
|---|---|---|---|
| co-ops against free market | price paid for the firms is low (70%); progress needing private gain is low (65%); inventor's share in a co-op is high (63%); co-op productivity is high (61%) | 80% | 81% |
| citizen shares against free market | price paid for the firms is low (76%); progress needing private gain is low (70%); copying ideas from abroad is high (61%); inventor's share under citizen shares is high (61%) | 86% | 84% |
| co-ops against citizen shares | co-op productivity is high (68%); inventor's share in a co-op is high (66%); carelessness when rescue is sure is high (61%); co-op profit shared by pay is low (59%) | 59% | 67% |
| welfare state against free market | progress needing private gain is low (71%); care for the worst off is high (68%); copying ideas from abroad is high (61%); cost of running the tax is low (59%) | 68% | 72% |
| today's mix against free market | care for the worst off is high (71%); progress needing private gain is low (70%); copying ideas from abroad is high (67%); uneven pay is high (58%) | 84% | 73% |
| welfare state against today's mix | care for the worst off is high (67%); progress needing private gain is low (66%); copying ideas from abroad is high (61%); lobbying by the rich is high (60%) | 58% | 68% |
| co-ops against welfare state | price paid for the firms is low (77%); inventor's share in a co-op is high (60%); care for the worst off is low (60%); rescues of private firms is high (56%) | 73% | 74% |
| planned against public firms in a market | work held back from the planner is low (68%); planner's reading error is low (68%); officials taking a cut is low (65%); how little the future counts is low (62%) | 94% | 66% |
| planned against public firms in a market, best AI | AI straightens prices is low (64%); officials reaching into wages is low (61%); price paid for the firms is high (59%); know-how that cannot be written down is low (59%) | 67% | 64% |
| planned against free market | slack in public firms is low (63%); price paid for the firms is low (63%); inventor's share in a public firm is high (61%); officials reaching into wages is low (60%) | 91% | 74% |
| planned against free market, best AI | price paid for the firms is low (62%); price above cost is high (60%); how fast firms outgrow their boss is low (60%); officials taking a cut is low (58%) | 72% | 67% |

The number after a belief says how well it separates wins from losses (50% = not at all, 100% = perfectly). The cut was chosen on half of the worlds and scored on the other half. When the last column is not above the one before it, no single belief decides the contest.

## Is it the wealth or the boss?

Citizen shares are ordinary investor-run firms that pay their profit to everybody in equal parts. Co-ops pay it to their own workers, who are also in charge. Both have to pay the old owners the same price.

| Price paid for the firms | Citizen shares minus free market | Worlds: ahead by 2+ / behind by 2+ | Co-ops minus free market | Worlds: ahead by 2+ / behind by 2+ |
|---|---|---|---|---|
| nothing (handed over) | +14.4 | 97% / 1% | +12.3 | 91% / 6% |
| 25% | +11.6 | 94% / 1% | +10.2 | 88% / 7% |
| 50% | +7.8 | 89% / 3% | +6.9 | 81% / 9% |
| 75% | +3.3 | 69% / 9% | +3.3 | 59% / 14% |
| full price | -1.8 | 0% / 47% | -1.2 | 19% / 44% |

## Can AI save the plan?

| How good AI is at reading firms | Plan minus market, same public owner | Worlds where the plan is ahead | Plan minus free market | Worlds where the plan is ahead |
|---|---|---|---|---|
| 0 | -7.1 | 9% | -9.6 | 12% |
| 0.25 | -4.7 | 15% | -7.4 | 20% |
| 0.5 | -3.2 | 21% | -6.0 | 24% |
| 0.75 | -2.2 | 31% | -5.0 | 28% |
| 1 | -1.7 | 40% | -4.1 | 32% |

What the office game can tell us. Plan minus market between the same public firms, best AI for reading firms, everything else at its middle value. Down: output lost because some managers hide more than others. Across: output lost because managers hold work back.

|  | 0% held back | 5% held back | 10% held back | 15% held back |
|---|---|---|---|---|
| 0% from uneven hiding | +2.5 | -1.3 | -5.0 | -8.6 |
| 4% from uneven hiding | +0.1 | -3.5 | -7.0 | -10.5 |
| 8% from uneven hiding | -1.7 | -5.1 | -8.5 | -11.8 |
| 12% from uneven hiding | -3.2 | -6.5 | -9.8 | -13.0 |

## What each problem costs

Take one problem away and leave the rest: how many points of wellbeing does each system gain? A minus means the "problem" helps that system.

| Problem | free market | today's mix | welfare state | citizen shares | co-ops | co-ops + welfare | public firms in a market | planned |
|---|---|---|---|---|---|---|---|---|
| progress needing private gain | +1.1 | +3.4 | +5.6 | +3.7 | +6.0 | +8.5 | +6.8 | +6.1 |
| planner's reading error | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +5.7 |
| bent prices in markets | +5.0 | +5.2 | +5.1 | +5.6 | +5.7 | +5.5 | +4.2 | 0 |
| working less when taxed | -0.2 | +0.7 | +3.1 | +0.2 | +0.1 | +4.2 | 0 | -0.4 |
| slack in public firms | 0 | 0 | 0 | 0 | 0 | 0 | +3.7 | +3.3 |
| work held back from the planner | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +3.3 |
| cost of losing a job | +3.0 | +2.8 | +2.5 | +3.2 | +2.8 | +2.3 | +2.0 | +2.5 |
| price above cost | +2.5 | +2.1 | +1.8 | +0.4 | +0.7 | +1.0 | +0.4 | 0 |
| carelessness when rescue is sure | +0.8 | +0.8 | +0.8 | +0.8 | 0 | 0 | +2.5 | +2.2 |
| firms' own mistakes | +1.7 | +1.7 | +1.6 | +1.8 | +1.7 | +1.5 | +1.2 | 0 |
| cost of running the tax | +0.5 | +1.3 | +1.8 | +0.5 | +0.5 | +1.7 | +0.3 | +0.3 |
| uneven honesty of reports | 0 | 0 | 0 | 0 | 0 | 0 | 0 | +1.5 |
| politics in public firms | 0 | 0 | 0 | 0 | 0 | 0 | +0.9 | +1.3 |
| rescues of public firms | 0 | 0 | 0 | 0 | 0 | 0 | +1.3 | +0.3 |
| lobbying by the rich | +0.3 | 0 | -1.3 | 0 | +0.1 | -0.6 | +0.2 | +0.2 |
| hiding income from tax | +0.1 | +0.5 | +1.2 | 0 | 0 | +0.5 | 0 | 0 |
| co-ops protecting jobs | 0 | 0 | 0 | 0 | -0.9 | -0.7 | 0 | 0 |
| investment fleeing tax | +0.2 | +0.5 | +0.8 | +0.1 | 0 | 0 | 0 | 0 |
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

Across all 24 combinations, the share of the difference in wellbeing explained by: who owns the firms 45%, plan or market 41%, size of the tax 9%, combinations 5% (average over worlds, no AI). This depends on which levels we chose to compare.

## How big should the state be?

| How much we care about the worst off | Best flat tax | Tax collected at that rate, share of output |
|---|---|---|
| a little (0.5) | 20% | 14.4% |
| middle (1) | 40% | 28.6% |
| a lot (2) | 50% | 35.5% |

Private firms, other beliefs in the middle, steps of 10 points. Over all worlds the best tax collects 29.4% of output in the middle world, and between 12.4% and 40.2% in eight worlds out of ten.

## Do the answers survive other ways of counting?

| One thing changed | S1: co-ops beat the free market | S2: co-ops beat citizen shares | S3: welfare state beats the free market | S4: plan trails, best AI |
|---|---|---|---|---|
| as registered | 69% | 29% | 50% | 46% |
| stop counting after 30 years (version 0.1) | 82% | 28% | 81% | 46% |
| stop counting after 60 years | 75% | 28% | 61% | 45% |
| 100 years, then for ever | 69% | 30% | 47% | 41% |
| no ideas from abroad | 52% | 30% | 27% | 44% |
| progress needs no private gain | 91% | 33% | 84% | 49% |
| co-op profit split per head | 73% | 42% | 50% | 46% |
| co-op profit split by pay | 64% | 18% | 50% | 46% |
| large pure profits (nu = 0.75) | 75% | 30% | 64% | 42% |
| small pure profits (nu = 0.92) | 63% | 29% | 36% | 51% |
| planners cannot touch wages | 69% | 29% | 50% | 29% |
| planners can touch all wages | 69% | 29% | 50% | 62% |

Share of worlds with a lead (S4: a lag) of 2 points or more, flat ranges.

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
