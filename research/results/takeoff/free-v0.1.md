# Who owns the machines when machines do the work?: free results

Rule agents and maths only. No LLM was called. Spec v0.1, hash `3e5959e2b56e3810`, 240 runs.

## Verdicts on the free hypotheses

| | Claim | Result | Effect (95% interval) |
|---|---|---|---|
| T1 | Worker ownership shares better than concentrated ownership at every speed of AI progress. | **depends on what you believe** | worlds where workers beat a few owners by 2 points or more: weak 76%, middle 67%, strong 64% |
| T2 | The more AI does, the more citizen ownership gains on worker ownership. | **depends on what you believe** | the citizens' lead over workers grows from slow to fast AI in 75% of worlds; citizens are ahead in 24% (weak), 53% (middle), 56% (strong) |
| T3 | Waiting ten years costs more than ten years of sharing, because by then people have lost some of their say, and faster AI makes this worse. | **depends on what you believe** | lost say removes a further tenth of the gain or more in 2% of worlds (slow AI) and 21% (fast AI) |

## How robust is it? 1500 different worlds

Each world draws every uncertain number at random from its range in `spec.js`. The percentages count worlds. They are not probabilities that something is true.

### Which owner comes first

| AI progress | a few owners | the firm's workers | every citizen | the state |
|---|---|---|---|---|
| slow (r = 0.5) | 1% | 76% | 23% | 1% |
| middle (r = 1.2) | 2% | 47% | 51% | 0% |
| fast (r = 2.4) | 3% | 44% | 54% | 0% |

Ties count for both.

### Shared wellbeing with middle beliefs (0 to 100, 100 = an even split)

| AI progress | a few owners | the firm's workers | every citizen | the state |
|---|---|---|---|---|
| slow (r = 0.5) | 86.3 | 89.9 | 89.1 | 89.1 |
| middle (r = 1.2) | 67.2 | 74.1 | 81.9 | 76.3 |
| fast (r = 2.4) | 64.6 | 71.9 | 80.8 | 74.7 |

### When is it too late?

The last year in which sharing the machines still keeps 80% of the gain of doing it today (middle beliefs): slow (r = 0.5): year 4; middle (r = 1.2): year 6; fast (r = 2.4): year 3.

Ten years of waiting always loses ten years of sharing. On top of that, lost say removes a further tenth of the gain or more in 2% of worlds with slow AI and 21% with fast AI (middle world: 0% and 2%).

### The beliefs that decide "every citizen" against "the firm's workers" when AI is fast

| Belief | Citizens win when it is | Cut | How well this one belief predicts the winner (50% = useless) |
|---|---|---|---|
| how much we care about the worst off (`aversion`) | below | 1.44 | 65% |
| how much less workers reinvest than a long-run owner (`workerShort`) | above | 0.12 | 65% |
| how easily tasks replace each other (`swap`) | above | 0.61 | 62% |
| how much worse machines run in public hands (`fundSlack`) | below | 0.10 | 61% |
| how much better machines get at their own tasks per order of magnitude (`cheaper`) | below | 0.16 | 58% |
| share of today's human tasks machines can ever do (`ceiling`) | above | 0.77 | 58% |
