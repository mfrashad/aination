# The test runs

These are pilots. A pilot tells us whether an experiment works. It doesn't answer the question, because there are only a few runs, and because we kept changing the village in between. All of them use the pilot worlds (1 to 5). The worlds from 1001 on are for the full runs, and nobody has looked at them yet.

Two models played: Claude Haiku 5.5 through the `claude` command, and Gemini 3.5 Flash-Lite through its API. We never average the two.

## What is in here

| Folder | What it is |
|---|---|
| `first-village/` | 23 December 2026. Every villager had the same description. [Its own notes](first-village/README.md) say what went wrong. |
| `tuning/` | What we tried in between, oldest first. |
| `human-check/`, `history-check/`, `ai-socialism/` | The village as it is now. |
| `which-part-matters/` | One villager with every possible character (`node research/which-part-matters.js read`). |

Every run is one zipped file with all decisions and reasons (`gunzip -c <file>`), and `runs.jsonl` has one line per run. `node nation.js report <question>` and `node nation.js who <question>` add them up, and `node tools/village/first-runs.js` makes the summary that the web pages use.

## What we changed, and why

| What we saw | What we did | Where |
|---|---|---|
| Everyone worked hard, whatever they were paid. They took it easy in 6 of 4,416 choices, and in the history check, they kept food for themselves in 6 of 1,024. | Everyone gets a character (`worlds/kit/characters.js`). Rest is worth 20 points instead of 10, and how tiring work is depends on the person. A bank lends out savings. | `first-village/` |
| The characters behaved like scripts. With Gemini, the easygoing ones took it easy in 83% of the seasons and the ones who want to be rich in 98%, no matter how they were paid. | The text now says that a character isn't a script, and that people look at the situation they're in. | `tuning/1-characters-like-scripts` |
| The models chose first, and then explained the choice by quoting their description. | They write down the reason first and choose afterwards. | `tuning/2-reason-after-the-choice`, `tuning/human-check-reason-last` |
| The two villages in the history check were already different before the rule changed, because the same AI doesn't give the same answer twice. | The second village is a copy of the first one. It repeats the first eight seasons decision for decision, and goes its own way when the rule changes. | `tuning/3-two-different-pasts` |
| In the free market, Omar cut his workers' part of the income, and nobody had the 10 coins to open a second farm. | The bank also lends to people who want to open a farm or a workshop, and the 10 coins go to the neighbours who help to build it. Before, they simply disappeared. | `tuning/4-nobody-can-start-a-firm` |

We also stopped telling people how many seasons there are, because the last day of a game changes how people play.

## What came out

**Does the village behave like real history?** (`history-check`, two worlds per model) After the change to pay by work, Haiku's village makes 6.0 units of food and clothes per person in the last year, against 5.2 in the village that keeps equal shares. It's higher in both worlds. People keep food back in 29% of cases instead of 56%, and the easygoing ones take it easy in 34% of the seasons instead of 69%. With Gemini, it's 3.8 against 3.7, which is less than the 0.3 that we count as a difference.

**Are the AIs too nice?** (`human-check`, five groups per version and model) Real people put in about 50% in the first round and 15% in the last. With mixed characters, Gemini goes from 45% to 8% and Haiku from 28% to 5%. So both cut back, but Haiku's villagers start out more selfish than people do. With one description for everyone, it depends on the model: "fair" players go from 46% to 0% with Haiku, and from 51% to 48% with Gemini.

**Which part of a character matters the most?** (`which-part-matters`, 648 answers from Haiku and 324 from Gemini) We gave one villager every possible character. How hard they work depends mostly on how hard they try in general and on how they feel about work. Whether they keep food back depends almost entirely on what they want: 93% to 95% of those who want to be rich do it, and 1% to 11% of those who live for others.

**Can AI make socialism work?** (`ai-socialism`, one world, Haiku) This was the first time that all ten versions were played. Wellbeing goes from 0 to 100, and "worst-off" is the average of the three worst-off people:

| | Free market | Socialism | Worst-off, free market | Worst-off, socialism |
|---|---|---|---|---|
| No AI | 72.2 | 80.8 | 51.7 | 67.7 |
| + benevolent AI | 73.4 | 83.9 | 59.1 | 76.3 |
| + all-knowing | 76.8 | 85.1 | 65.2 | 79.2 |
| + robots | 81.6 | 90.6 | 67.0 | 84.1 |
| No robots, but selfless people | 78.3 | 85.7 | 67.6 | 79.6 |

Socialism is ahead at every step, but this doesn't answer the question. It's one village per number, and the free market in it doesn't work properly. Omar runs the only farm, and in the four villages where he wants to be rich, he cuts his workers' part from 7 of every 10 coins to 2 or 3. People opened seven new businesses with the help of the bank, but only one of them was a farm. They also put away most of what they had left in 42% of cases, so food goes unsold and wages fall. We stopped tuning here and wrote it down, because we could go on changing the market until it wins, and that wouldn't prove anything either.

## What to keep in mind

- **We stopped changing things once the village reacted to pay.** That makes these runs useless as evidence that it does. Only the full runs can show that.
- **The first prediction of the human check was rewritten** after the first test runs, when we switched to mixed characters. Before that, it was about the "fair" description.
- **Gemini's villagers still act a lot like scripts.** The easygoing ones take it easy in 9 out of 10 seasons. That's probably why they hardly react to pay.
- **The market still needs work.** There is almost no competition for workers, and people save too much, so some of the food goes unsold. The bank and the loans for new businesses helped less than we hoped. This has to be fixed before the full runs of any experiment with a free market in it, and the fix has to come from how real markets work, and not from which system it helps.
- **The `claude` command adds text of its own** to every prompt, for example that the model is an agent. The full runs should go through the API, which sends only what we wrote.
