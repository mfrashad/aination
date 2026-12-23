# The economy, on Concordia

An economic simulator in which every person, every firm and the government is an AI. It runs on [Concordia](https://github.com/google-deepmind/concordia) from Google DeepMind. The AIs decide, and plain code works out what follows, so no language model can invent money or food.

This is version 0.1. It will replace the engine in `worlds/village`, which the pages on the website still use.

## Run it

```bash
uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -r economy/requirements.txt
.venv/bin/python -m unittest economy.test_economy
.venv/bin/python -m economy.run --system co-ops --seasons 10 --robots-from 4                                   # fixed habits, free
.venv/bin/python -m economy.run --system co-ops --seasons 10 --robots-from 4 --brain cli:claude-haiku-5-5      # AI players
```

Every run saves its decisions, its results and Concordia's own log viewer (`log.html`) in `economy/runs/`. That folder isn't on GitHub because it is large. The decisions and results of all trials so far are in [`results/`](results/), including the ones with rules or pages that we changed later (`first-trials` and `governor-page-without-accounts`).

## What happens in a season

1. **The firms and the government decide.** Every firm sets a wage, a price, the number of jobs and how many robots it buys, and says how much money is taken out of it. The government sets three tax rates, a basic income and extra support for people without a job.
2. **The people react.** They choose where to apply, how hard to work, and how much food and how many goods to buy.
3. **The code works out the rest:** hiring, wages, production, robots, shopping, profits, taxes, and what everybody ends up with.

## The four systems

They differ in two settings and in nothing else. The first season under fixed habits is the same in all four, and a test checks that.

| System | Who owns the firms | Tax limit |
|---|---|---|
| Free market | one private owner each, who keeps the profit | 15% |
| Welfare state | one private owner each, who keeps the profit | 70% |
| Co-ops | the people who work there share the profit | 15% |
| Socialism | the state. The government sets wages, prices and jobs, and gets the profit | 15% |

## The governor test

How well can an AI run an economy in which it decides everything? The state owns the firms, and the AI sets every wage, price and number of jobs for 24 seasons. Machines wear out, harvests fail, people fall ill or retire, and robots arrive halfway through. Everybody else follows the same fixed habits, so two results differ only because of the governor.

```bash
.venv/bin/python -m economy.governor --brain fixed:rules --seeds 1,2,3               # free
.venv/bin/python -m economy.governor --brain cli:claude-haiku-5-5 --seeds 1          # an AI model
.venv/bin/python -m economy.governor --brain local:gpt2-xl --seeds 1                 # an old model on this computer, see old_models.py
```

The score is how much of what they need people had, on average over all seasons, from 0 to 100. Three governors without an AI show what a score means:

| Governor | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| Does nothing | 29.8 | 31.0 | 24.1 |
| Decides at random | 25.1 | 31.6 | 15.6 |
| Follows rules of thumb, whose numbers were tuned on seeds 11 to 18 | 72.3 | 79.7 | 73.0 |

The first trials with AI governors, on 24 December 2026. They show that the test runs and can tell an old model from a new one. They are too few to rank the new models.

| AI governor | Seed 1 | Seed 2 | Seed 3 | Cost of one run at list prices |
|---|---|---|---|---|
| GPT-2 XL (2019), with help | 23.0 | 33.8 | 18.2 | free, on a laptop |
| TinyLlama 1.1B (2024) | 29.8 | 31.0 | 22.5 | free, on a laptop |
| Claude Haiku 5.5 | 37.2 | 46.9 | 42.4 | $0.15 |
| Claude Opus 4.6 | 47.4 | | | $3.27 |
| Claude Opus 5.5 | 49.7 | | | $3.02 |

The old models can read only a small part of what the others get. GPT-2 also gets an example to copy, because it was never trained to follow instructions. The Claude models ran through the `claude` command, which adds its own lines to the prompt.

On seed 1 all three Claude models met most of what people need for about seven seasons and then lost control. Prices stayed too low for too long, so the money ended up in people's savings and the firms couldn't pay wages. They also put off repairs, and by the end the machines did less than half of their work.

**What it doesn't measure yet.** The best orders we found that never change score about as high as the rules of thumb (71.2 on seed 1). So most of the difficulty is in finding good orders, and little of it is in reacting to a bad harvest or an illness. The 24 seasons also always contain the same kinds of trouble. Both need work before the scores of two models can be compared in a paper.

**What we changed while building it.** The first version of the Governor's page didn't show the profit or loss of each firm, how much an extra worker makes, or why people went without something. The rules of thumb did know these things, so the comparison was unfair, and we added them. That was decided after looking at runs on seed 1, so seeds 1 to 28 can't be used for the final results.

## What comes from where

| Part | Taken from | How |
|---|---|---|
| Engine, agents, memory, logs | Concordia 2.4.0 | used as they are |
| Bookkeeping | Concordia's `stock_flow_ledger` | used as it is |
| A game master that never asks a language model | Concordia's `marketplace` game master | same structure, new content (`master.py`) |
| The people | the 100 residents of Concordia Island, with ten personality traits | their data, shortened (`data/brecksville.json`) |
| Tax brackets, equality | the AI Economist | same formulas, tested against their own code |
| Hiring rounds, two kinds of goods | WonderEcon | same idea, written again |
| One long job with a single score that weak models visibly fail | Vending-Bench | same idea, for our governor test |
| Who owns the firms and the robots | ours | `rules.py` |

[docs/EXISTING_WORK.md](../docs/EXISTING_WORK.md) has the longer comparison.

## Not there yet

- **Don't compare the four systems yet.** In our first trials with AI players, co-ops and socialism did much worse than the two systems with private owners, and part of that comes from our own rules. A private owner lives on what is left after the season, while the manager of a co-op or a state firm gets a wage in advance. So those firms need half as much money again before they have sold anything, there is no bank to lend it, and firms close while people sit on savings. We have to fix this first.
- A bank, like the ones in WonderEcon, that lends people's savings to firms. New firms are missing too.
- Elections, bribes, false reports, and moving away.
- Bad harvests, illness and worn-out machines exist, but only the governor test uses them.
- A check like WonderEcon's, that the economy reacts to taxes and robots as economists expect.
- Twelve people and four firms are very few. Nothing here says anything about a real country.
- Trials use Concordia's simplest agent, which behaves least like a person according to the Concordia Island paper. Full runs need the more detailed ones, at about four times the calls.
