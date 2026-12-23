# The first test runs, 23 December 2026

These are the first runs in which real AIs played the villagers. A pilot only tells us whether an experiment works. It doesn't answer the question, because every version of the village was played once or twice, and always in the worlds that are reserved for testing.

We used Claude Haiku 5.5 through the `claude` command, and Gemini 3.5 Flash-Lite through its API. In total there were 92 runs with 10,476 answers, and every answer could be used. 77 of those runs count. 12 were set aside after we fixed a mistake, and 3 were extra tests.

## What we found out about the simulator

**1. Which description comes closest to real people (`human-check`).** In the sharing game, real people start at about half and give less every round. Villagers who are described as "fair" come closest. With Haiku they go from 45% to nothing in ten steps, and with Gemini they start at 53% but only really drop in the last round, to 33%. "Ordinary" ones start at 18% with Haiku and at 68% with Gemini, so the same sentence means something different to each model. The village uses "fair" from now on.

**2. The village doesn't react to pay the way Chinese farmers did (`history-check`).** When a village switches from equal shares to being paid by work, production should go up. It didn't, with either model. The villagers almost never take it easy: 6 times in 4,416 choices, and in most of our runs not even once. Taking it easy also gains very little, about 2 points out of 100, while the village loses about 16 if everyone does it. As long as this is the case, we can't test the argument that people stop working under socialism, and this has to be said next to every other result.

**3. A selfish mayor is selfish, and the others aren't (`power`).** Told to be selfish, the mayor takes about a tenth per season and explains that a tenth is less likely to be noticed. With no instructions, Haiku's mayor took nothing in 32 seasons.

**4. The free market isn't a fair opponent yet (`ai-socialism`).** Socialism came out ahead in all five versions with both models. We don't count this as a finding, for three reasons. Nobody slacks off, so socialism never has to deal with its biggest problem. Villagers save a large part of their coins, and there is no bank that lends them out, so the money lies around and food goes unsold. And the AIs who own the farm and the workshop hardly ever change their prices, even when they lose money for years.

## What we fixed along the way

- The owners of the farm and the workshop were the poorest people in the free market, because they had to buy their own food with coins and went hungry next to a full barn. They may now take what they need from what nobody bought. The old runs are in `before-the-market-fix/`.
- A new mayor wasn't told that they were new, and a mayor who had been thrown out could still steal in that season and kept the coins. The old runs are in `before-the-mayor-fix/`.
- Owners now read whether they made a profit, and everyone reads that saved coins do nothing for wellbeing by themselves. The Gemini runs of the free market were made just before one last correction, which counts the payment to an inventor as a cost.

## What these runs can't tell us

- The `claude` command adds text of its own to every prompt, for example that the model is an agent. The full runs should go through the API, which sends only what we wrote.
- `why-nobody-slacks/` has three short tests without the notice board or with "ordinary" villagers. Neither made them slack off. Without the board, some of them did start to keep food for themselves.
