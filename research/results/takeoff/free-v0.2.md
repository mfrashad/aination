# Who owns the machines when machines do the work?: free results

Rule agents and maths only. No LLM was called. Spec v0.2, hash `3dca3437208e97a1`, 240 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| T1 | Worker ownership shares better than concentrated ownership at every speed of AI progress. | **depends on what you believe** | workers beat a few owners by 2 points or more in 37% / 49% (slow (r = 1.0)), 36% / 51% (middle (r = 2.4)), 36% / 51% (fast (r = 4.8)) of worlds |
| T2 | The more AI does, the more citizen ownership gains on worker ownership. | **depends on how the ranges are weighed** | the citizens' lead over workers is larger with fast than with slow AI in 26% (23% to 29%) of worlds with flat ranges and 17% when middle values are more likely |
| T3 | Waiting ten years costs more than ten years of sharing, because by then people have lost some of their say. | **depends on what you believe** | with fast AI, lost say removes a further tenth of the gain or more in 23% (20% to 25%) of worlds with flat ranges and 32% when middle values are more likely; with slow AI 28% / 47% |

Two numbers in one cell, like 60% / 70%: the first when every value in a range is as likely as any other, the second when values near the middle are more likely.

## What the worlds look like

Every uncertain number at its middle value, a few owners, 20 different sets of people. Year 30, 100 = today.

| AI progress | Output | Average wage | People with a job | Share of income that goes to work | Tasks done by machines | Say people still have | Worlds with an explosion | Worlds where jobs ever vanish |
|---|---|---|---|---|---|---|---|---|
| slow (r = 1.0) | 4350.4 | 6069.3 | 100.0% | 83.7% | 90.0% | 100.0% | 0% / 0% | 0% / 0% |
| middle (r = 2.4) | 4623.4 | 6706.9 | 100.0% | 87.0% | 90.0% | 100.0% | 100% / 100% | 1% / 0% |
| fast (r = 4.8) | 4637.7 | 6729.1 | 100.0% | 87.1% | 90.0% | 100.0% | 100% / 100% | 1% / 0% |

Today work gets 60% of all income in this model. In these worlds machines do almost everything they can, and the few tasks that stay human become the scarce ones, so work can even get a bigger share.

## When does it matter who owns the machines?

Fast AI, middle beliefs, except for two: how many tasks machines can ever do (down) and how easily one task can stand in for another (across; published numbers for tasks are 0.1 to 0.5, and 0.7 is an upper bound).

**Share of all income that goes to work in year 30** (60% today)

| Tasks machines can ever do | swap 0.1 | swap 0.2 | swap 0.35 | swap 0.5 | swap 0.7 |
|---|---|---|---|---|---|
| 60% | 92% | 89% | 84% | 76% | 56% |
| 80% | 91% | 89% | 81% | 57% | 29% |
| 90% | 91% | 87% | 48% | 23% | 12% |
| 97% | 3% | 3% | 3% | 2% | 2% |
| 100% | 1% | 1% | 1% | 1% | 1% |

**Average wage in year 30** (100 = today)

| Tasks machines can ever do | swap 0.1 | swap 0.2 | swap 0.35 | swap 0.5 | swap 0.7 |
|---|---|---|---|---|---|
| 60% | 890 | 1036 | 1379 | 2015 | 3467 |
| 80% | 2146 | 2737 | 4251 | 5077 | 4209 |
| 90% | 4896 | 6729 | 5811 | 3484 | 2580 |
| 97% | 497 | 457 | 437 | 456 | 581 |
| 100% | 205 | 200 | 190 | 175 | 137 |

**Points of shared wellbeing that the best broad owner adds to a few owners**

| Tasks machines can ever do | swap 0.1 | swap 0.2 | swap 0.35 | swap 0.5 | swap 0.7 |
|---|---|---|---|---|---|
| 60% | +0.7 | +0.8 | +1.3 | +2.0 | +3.6 |
| 80% | +2.2 | +2.6 | +3.5 | +4.7 | +8.4 |
| 90% | +4.1 | +4.7 | +5.9 | +8.3 | +12.9 |
| 97% | +6.8 | +7.7 | +12.0 | +15.3 | +16.4 |
| 100% | +16.9 | +17.0 | +17.2 | +17.2 | +17.1 |

## Shared wellbeing, middle beliefs

100 = an even split with nothing wasted. All years count, later ones a little less.

| AI progress | a few owners | the firm's workers | every citizen | the state |
|---|---|---|---|---|
| slow (r = 1.0) | **80.0** | **84.3** | **84.2** | **83.3** |
| middle (r = 2.4) | **79.0** | **83.8** | **83.4** | **82.4** |
| fast (r = 4.8) | **78.9** | **83.9** | **83.4** | **82.5** |

Year 30 only:

| AI progress | a few owners | the firm's workers | every citizen | the state |
|---|---|---|---|---|
| slow (r = 1.0) | 86.9 | 88.0 | 88.1 | 87.8 |
| middle (r = 2.4) | 87.6 | 88.7 | 88.6 | 88.5 |
| fast (r = 4.8) | 87.6 | 88.7 | 88.6 | 88.6 |

## Who comes first in 1000 different worlds?

In each world every uncertain number is drawn at random from its range in `spec.js`. The percentages count worlds. They are not the chance that something is true.

| AI progress | a few owners | the firm's workers | every citizen | the state |
|---|---|---|---|---|
| slow (r = 1.0) | 1% / 0% | 41% / 44% | 29% / 31% | 30% / 25% |
| middle (r = 2.4) | 1% / 0% | 52% / 60% | 21% / 18% | 27% / 22% |
| fast (r = 4.8) | 1% / 0% | 52% / 62% | 21% / 17% | 26% / 21% |

## The contests

| Contest | AI progress | First one ahead by 2 or more | Second one ahead by 2 or more | Middle gap |
|---|---|---|---|---|
| the firm's workers against a few owners | slow (r = 1.0) | 37% / 49% | 2% / 1% | +1.3 / +2.0 |
| the firm's workers against a few owners | fast (r = 4.8) | 36% / 51% | 2% / 0% | +1.1 / +2.0 |
| every citizen against a few owners | slow (r = 1.0) | 40% / 51% | 0% / 0% | +1.4 / +2.0 |
| every citizen against a few owners | fast (r = 4.8) | 37% / 48% | 0% / 0% | +1.1 / +1.9 |
| the state against a few owners | slow (r = 1.0) | 35% / 43% | 3% / 1% | +0.9 / +1.6 |
| the state against a few owners | fast (r = 4.8) | 33% / 43% | 2% / 1% | +0.7 / +1.5 |
| every citizen against the firm's workers | slow (r = 1.0) | 10% / 4% | 3% / 2% | -0.0 / -0.0 |
| every citizen against the firm's workers | fast (r = 4.8) | 8% / 3% | 5% / 4% | -0.1 / -0.2 |
| every citizen against the state | slow (r = 1.0) | 14% / 9% | 12% / 7% | +0.2 / +0.2 |
| every citizen against the state | fast (r = 4.8) | 12% / 8% | 11% / 7% | +0.1 / +0.2 |

## Which belief shifts each contest most?

| Contest | AI progress | The first one does better when... | Always naming the usual winner is right in | Naming by the top belief alone is right in |
|---|---|---|---|---|
| the firm's workers against a few owners | slow (r = 1.0) | machines getting better at their tasks is high (75%); price paid for the machines is low (68%); workers reinvesting less is low (68%); care for the worst off is high (65%) | 93% | 73% |
| the firm's workers against a few owners | fast (r = 4.8) | machines getting better at their tasks is high (77%); price paid for the machines is low (68%); workers reinvesting less is low (66%); care for the worst off is high (62%) | 94% | 81% |
| every citizen against a few owners | slow (r = 1.0) | price paid for the machines is low (75%); a fund being a worse owner is low (71%); tasks machines can ever do is high (61%); care for the worst off is high (60%) | 95% | 57% |
| every citizen against a few owners | fast (r = 4.8) | price paid for the machines is low (74%); a fund being a worse owner is low (70%); care for the worst off is high (62%); tasks machines can ever do is high (59%) | 93% | 58% |
| the state against a few owners | slow (r = 1.0) | price paid for the machines is low (70%); a state being a worse owner is low (70%); the state reinvesting more is high (65%); tasks machines can ever do is high (59%) | 78% | 68% |
| the state against a few owners | fast (r = 4.8) | price paid for the machines is low (72%); a state being a worse owner is low (69%); care for the worst off is high (60%); tasks machines can ever do is high (59%) | 77% | 70% |
| every citizen against the firm's workers | slow (r = 1.0) | a fund being a worse owner is low (65%); machines getting better at their tasks is low (62%); workers reinvesting less is high (62%); how little the future counts is low (58%) | 56% | 65% |
| every citizen against the firm's workers | fast (r = 4.8) | a fund being a worse owner is low (69%); machines getting better at their tasks is low (63%); how little the future counts is low (59%); workers reinvesting less is high (59%) | 68% | 68% |
| every citizen against the state | slow (r = 1.0) | a state being a worse owner is high (75%); the state reinvesting more is low (71%); a fund being a worse owner is low (59%); protection of the citizens' fund is high (54%) | 63% | 77% |
| every citizen against the state | fast (r = 4.8) | a state being a worse owner is high (74%); the state reinvesting more is low (69%); a fund being a worse owner is low (59%); tasks machines can ever do is low (58%) | 62% | 77% |

The number after a belief says how well it separates wins from losses (50% = not at all, 100% = perfectly). The cut was chosen on half of the worlds and scored on the other half.

## When is it too late?

How much of the gain of sharing with every citizen is left when sharing starts later. Middle beliefs.

| AI progress | now | in year 5 | in year 10 | in year 15 | in year 20 | in year 30 |
|---|---|---|---|---|---|---|
| slow (r = 1.0) | 100% | 77% | 52% | 32% | 16% | 6% |
| middle (r = 2.4) | 100% | 63% | 42% | 23% | 11% | 5% |
| fast (r = 4.8) | 100% | 62% | 41% | 23% | 11% | 5% |

Waiting always loses the years you waited. The other reason, that people have less say by then and get a smaller share for ever, removes a further tenth of the gain or more in 28% / 47% of worlds with slow AI and 23% / 32% with fast AI. In the middle world it removes 9% and 3%.

## Do the answers survive when one thing is changed?

| One thing changed | T1 slow: workers beat a few owners by 2+ | T1 fast | Citizens beat workers, slow AI | Citizens beat workers, fast AI | T2: citizens gain on workers when AI is faster |
|---|---|---|---|---|---|
| as registered | 37% | 37% | 45% | 31% | 25% |
| workers reinvest as much as others | 51% | 45% | 11% | 9% | 52% |
| every worker is in a machine crew | 39% | 39% | 41% | 26% | 26% |
| both of the above | 52% | 47% | 8% | 7% | 50% |
| machines handed over for nothing | 62% | 56% | 42% | 32% | 30% |
| machines bought at full price | 6% | 5% | 49% | 33% | 26% |
| say follows jobs, not the wage share | 35% | 35% | 56% | 44% | 27% |
| say follows the wage | 35% | 35% | 55% | 42% | 27% |
| say never fades | 35% | 35% | 56% | 44% | 27% |
| tasks hard to swap (0.1) | 30% | 27% | 34% | 22% | 41% |
| tasks easier to swap (0.5) | 46% | 49% | 57% | 41% | 15% |
| tasks easy to swap (0.7, the highest estimate) | 57% | 66% | 66% | 46% | 7% |
| machines can do every task | 87% | 89% | 70% | 56% | 12% |
| every task, and easier to swap (0.5) | 88% | 90% | 72% | 56% | 10% |
| 30 years, then for ever | 43% | 42% | 47% | 32% | 27% |
| 100 years, then for ever | 36% | 37% | 43% | 27% | 27% |

Share of worlds, flat ranges, 400 worlds.
