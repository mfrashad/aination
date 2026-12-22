# Free market, welfare state, co-ops or a plan?: free results

Rule agents and maths only. No LLM was called. Spec v0.1, hash `42ce4a336ac3b2aa`, 260 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| S1 | With the same small tax, worker-owned firms give more wellbeing than investor-owned firms. | **depends on what you believe** | co-ops lead the free market by 2 points or more in 78% of worlds (middle gap +6.5) |
| S2 | Most of that lead comes from who holds the wealth, and only a small part from who runs the firm. | **supported in this model** | where co-ops lead, over half of the lead is the change of wealth in 93% of worlds; with a full-price buyout the middle gap is -0.7 |
| S3 | With the same private firms, a big welfare state gives more wellbeing than a small one. | **depends on what you believe** | the welfare state leads the free market by 2 points or more in 25% of worlds, and trails by 2 or more in 13% |
| S4 | Even with the best AI, a plan does worse than a market between the same public firms. | **depends on what you believe** | with the best AI the plan trails a market between the same public firms by 2 points or more in 52% of worlds, and leads by 2 or more in 20% |

## Middle beliefs

Every uncertain number at its middle value, 20 different sets of people and luck.

**Without AI**

|  | Wellbeing | Output | Poor | Inequality | Poorest tenth | Lose job / year | Growth |
|---|---|---|---|---|---|---|---|
| free market | **73.8** | 96.0 | 18.6% | 0.34 | 33.5 | 19.3% | 1.5% |
| welfare state | **73.8** | 86.0 | 11.1% | 0.28 | 39.6 | 19.3% | 1.2% |
| co-ops | **78.9** | 94.1 | 3.8% | 0.23 | 44.2 | 17.3% | 1.3% |
| co-ops + welfare | **76.9** | 86.2 | 1.3% | 0.18 | 47.7 | 17.3% | 1.1% |
| public firms in a market | **70.2** | 85.6 | 14.4% | 0.24 | 37.5 | 14.1% | 1.3% |
| planned | **64.7** | 80.8 | 23.9% | 0.27 | 32.4 | 20.5% | 1.2% |

**With the best AI for reading firms**

|  | Wellbeing | Output | Poor | Inequality | Poorest tenth | Lose job / year | Growth |
|---|---|---|---|---|---|---|---|
| free market | **76.8** | 100.7 | 14.9% | 0.34 | 35.2 | 15.3% | 1.5% |
| welfare state | **76.8** | 90.2 | 7.0% | 0.28 | 41.6 | 15.3% | 1.2% |
| co-ops | **82.2** | 98.8 | 2.0% | 0.23 | 46.5 | 13.5% | 1.3% |
| co-ops + welfare | **80.1** | 90.4 | 0.2% | 0.18 | 50.2 | 13.5% | 1.2% |
| public firms in a market | **72.6** | 89.3 | 10.8% | 0.24 | 39.1 | 11.2% | 1.4% |
| planned | **72.9** | 93.7 | 11.6% | 0.27 | 37.7 | 12.0% | 1.4% |

## Who comes first in 1500 different worlds?

In each world every uncertain number is drawn at random from its range in `spec.js`. The percentages count worlds. They are not the chance that a system is best in real life.

|  | First of the four, no AI | First of the four, best AI | Last of the four, no AI | First of all six, no AI | First of all six, best AI |
|---|---|---|---|---|---|
| free market | 8% | 7% | 8% | 7% | 6% |
| welfare state | 8% | 7% | 4% | 5% | 5% |
| co-ops | 82% | 80% | 1% | 66% | 66% |
| co-ops + welfare |  |  |  | 16% | 15% |
| public firms in a market |  |  |  | 3% | 2% |
| planned | 3% | 7% | 86% | 2% | 6% |

## The belief that decides each contest

| Contest | First one ahead | Ahead by 2 or more | Middle gap | The beliefs that decide it (it wins when...) |
|---|---|---|---|---|
| co-ops against free market | 87% | 78% | +6.5 | price paid for the firms is low (77%); co-op productivity is high (66%); progress needing private gain is low (66%) |
| welfare state against free market | 59% | 25% | +0.6 | care for the worst off is high (73%); progress needing private gain is low (67%); lobbying by the rich is high (62%) |
| co-ops against welfare state | 86% | 77% | +6.4 | price paid for the firms is low (81%); co-op productivity is high (66%); inventor's share in a co-op is high (66%) |
| public firms in a market against free market | 30% | 22% | -4.1 | price paid for the firms is low (70%); slack in public firms is low (67%); inventor's share in a public firm is high (62%) |
| planned against free market | 13% | 9% | -10.2 | officials taking a cut is low (67%); planner's reading error is low (67%); bent prices in markets is high (65%) |
| planned against public firms in a market | 13% | 7% | -5.5 | planner's reading error is low (70%); bent prices in markets is high (69%); uneven honesty of reports is low (67%) |
| planned against public firms in a market, best AI | 33% | 20% | -2.2 | officials taking a cut is low (67%); bent prices in markets is high (64%); AI straightens prices is low (62%) |
| planned against free market, best AI | 23% | 17% | -7.1 | officials taking a cut is low (64%); slack in public firms is low (64%); bent prices in markets is high (63%) |
| planned against co-ops, best AI | 8% | 5% | -14.7 | bent prices in markets is high (68%); AI straightens prices is low (66%); slack in public firms is low (65%) |

The number after each belief is how often that one belief alone picks the right winner. 50% is a coin toss.

## Why do co-ops do well?

Middle beliefs: of the co-op lead of 5.0 points, +6.7 come from the profit going to more people and -1.7 from who runs the firm. If the workers have to buy the firm at full price, the first part is gone.

| Price the workers pay for the firms | Middle co-op lead | Worlds where co-ops lead by 2 or more | Worlds where they trail by 2 or more |
|---|---|---|---|
| nothing (handed over) | +12.3 | 95% | 1% |
| 25% | +10.3 | 94% | 1% |
| 50% | +7.6 | 86% | 3% |
| 75% | +3.9 | 68% | 9% |
| full price | -0.5 | 23% | 35% |

## Can AI save the plan?

| How good AI is at reading firms | Plan minus market, same public owner | Worlds where the plan is ahead | Plan minus free market | Worlds where the plan is ahead |
|---|---|---|---|---|
| 0 | -5.6 | 12% | -10.9 | 12% |
| 0.25 | -4.6 | 17% | -9.8 | 16% |
| 0.5 | -3.8 | 22% | -9.1 | 19% |
| 0.75 | -3.0 | 25% | -8.4 | 21% |
| 1 | -2.4 | 31% | -7.9 | 23% |

Plan minus market between the same public firms with the best AI. Down: how differently managers shade their reports. Across: how much know-how cannot be written down.

|  | 0% cannot | 25% cannot | 50% cannot | 75% cannot | 100% cannot |
|---|---|---|---|---|---|
| reports differ by 0% | +3.9 | +2.9 | +0.8 | -1.7 | -4.0 |
| reports differ by 10% | +3.3 | +2.3 | +0.3 | -2.0 | -4.3 |
| reports differ by 20% | +2.2 | +1.2 | -0.6 | -2.7 | -4.8 |
| reports differ by 30% | +0.6 | -0.2 | -1.9 | -3.8 | -5.6 |
| reports differ by 40% | -1.3 | -2.0 | -3.5 | -5.1 | -6.6 |

## What each problem costs

Take one problem away and leave the rest: how many points of wellbeing does each system gain?

| Problem | free market | welfare state | co-ops | co-ops + welfare | public firms in a market | planned |
|---|---|---|---|---|---|---|
| bent prices in markets | +6.6 | +6.5 | +7.6 | +7.3 | +5.1 | 0 |
| planner's reading error | 0 | 0 | 0 | 0 | 0 | +6.8 |
| progress needing private gain | +2.5 | +4.2 | +5.7 | +6.4 | +5.3 | +4.8 |
| slack in public firms | 0 | 0 | 0 | 0 | +4.1 | +3.7 |
| working less when taxed | +0.1 | +2.6 | +1.2 | +4.0 | +0.5 | -0.7 |
| price above cost | +3.1 | +2.8 | +1.1 | +1.6 | +0.9 | 0 |
| carelessness when rescue is sure | +0.8 | +0.8 | 0 | 0 | +2.8 | +2.5 |
| cost of losing a job | +2.6 | +2.4 | +2.5 | +2.2 | +1.8 | +2.6 |
| uneven honesty of reports | 0 | 0 | 0 | 0 | 0 | +2.6 |
| officials taking a cut | +0.3 | +0.5 | +0.3 | +0.5 | +0.8 | +2.1 |
| cost of running the tax | +1.4 | +2.0 | +1.4 | +1.9 | +0.9 | +1.0 |
| firms' own mistakes | +1.7 | +1.6 | +1.8 | +1.7 | +1.3 | 0 |
| hiding income from tax | +0.7 | +1.7 | +0.2 | +0.5 | +0.2 | +0.1 |
| rescues of public firms | 0 | 0 | 0 | 0 | +1.6 | +0.1 |

## A fairness check: does each camp win by its own beliefs?

| Whose beliefs | free market | welfare state | co-ops | planned | Winner |
|---|---|---|---|---|---|
| Free-market believer | 75.8 | 70.9 | 71.2 | 45.0 | **free market** |
| Welfare-state believer | 70.6 | 76.5 | 72.5 | 62.3 | **welfare state** |
| Co-op believer | 67.9 | 69.6 | 85.2 | 65.4 | **co-ops** |
| Planning believer (with strong AI) | 63.8 | 64.4 | 68.9 | 92.6 | **planned** |

## Which choice matters most?

Across all 12 combinations, the share of the difference in wellbeing explained by: who owns the firms 63%, plan or market 27%, small or big taxes 3%, combinations 7% (average over worlds, no AI).

## How big should the welfare state be?

| How much we care about the worst off | Best flat tax | Tax collected at that rate, share of output |
|---|---|---|
| a little (0.5) | 30% | 21.8% |
| middle (1) | 50% | 35.6% |
| a lot (2) | 60% | 42.1% |

Private firms, middle beliefs, steps of 10 points.

## Does it look like the real world where we can check?

|  | Model | Real |
|---|---|---|
| Income inequality, small state | 0.34 | United States about 0.39 |
| Income inequality, big state | 0.28 | Denmark about 0.28 |
| Tax collected, small state | 26.0% | United States 25.5% (oecd2025revenue) |
| Tax collected, big state | 42.0% | Norway 39.0% to Denmark 44.0% (oecd2025revenue) |
| Co-op output against private | -1.9% | near zero, small plus (doucouliagos1995worker; oboyle2016employee) |
| Planned output against private | -15.8% | we chose the planner's error to land inside the range of historical gaps, so this is not a test |
| People losing a job in a year | 19.3% | not checked against data |
