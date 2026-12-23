# AI Nation

**What happens to society after AI?**

AI is getting better quickly, and it has started to do work that people used to get paid for. If that continues, who gets the money, and what do the rest of us live on? That's what post-AI economics is about.

AI Nation is an AI economic simulator for these questions. It's a small village in which every person is played by an AI, from the farm workers to the mayor. You run the same village twice, change one rule, and see how everyone ends up.

![The village after AI: robots do most of the work, and the money goes to whoever owns them](site/how/img/village/after-ai.webp)

**Read about it:** [the simple version](https://www.mfrashad.com/aination/site/index.html) (8 minutes) · [the full story](https://www.mfrashad.com/aination/site/medium.html) · [for researchers](https://www.mfrashad.com/aination/site/detailed.html) · [the case study](https://www.mfrashad.com/projects/aination)

**Play with it:** [build your own village](https://www.mfrashad.com/aination/site/index.html#try) · [capitalism and socialism, visually explained](https://www.mfrashad.com/aination/site/bread.html), which goes through four economic systems with one farm and a pile of bread

> **Where it stands (December 2026):** the simulator and all eleven experiments are built, and tested with scripted players. No AI has lived in the village yet, so it has no results. The first test run is next.

## The problem

In 2023, the best AI could do software tasks that take a person about four minutes. Three years later, [it could do ones that take about twelve hours](https://metr.org/time-horizons/). It still gets about half of those wrong, but it's improving quickly.

That's great if you own the AI. Most of us don't, and we get our share of the economy by having a job. If AI and robots can do those jobs, nothing guarantees that any of what they make reaches us. So someone has to work out who owns the AI, what the rest of us live on, and who gets to decide. That's also a part of AI safety that's easy to forget.

There are lots of possible answers, and we start with two that couldn't be more different. The first is socialism run by AI: we own the robots together, and a benevolent AI decides who gets what, which only works as long as it stays benevolent. The second is capitalism as we know it, and what happens to it when the robots arrive.

No country has tried either of them with AI that can do most of the work, so we try them in a village. It has to be a whole village because it's hard to be corrupt on your own. Someone has to offer the money, and other people have to live with the result.

| Testing one AI | Testing it in a village |
| --- | --- |
| ![A robot at a desk in an empty room, with a researcher in front of it](site/how/img/village/test-one.webp) | ![A robot mayor is offered a bag of money while a reporter, a judge and three villagers watch](site/how/img/village/test-village.webp) |

## The experiments

| | Question | What we change | Name |
| --- | --- | --- | --- |
| 1 | [Are the AIs too nice?](https://www.mfrashad.com/aination/site/experiments/human-check.html) | They play a sharing game that has been tested on real people. | `human-check` |
| 2 | [Does it match real history?](https://www.mfrashad.com/aination/site/experiments/history-check.html) | China changed one rule around 1980, so we change it too. | `history-check` |
| 3 | [Can AI make socialism work?](https://www.mfrashad.com/aination/site/experiments/ai-socialism.html) | We replace the ruler with a benevolent AI, let it know everything, and then give it robots. | `ai-socialism` |
| 4 | [Would anyone still work hard?](https://www.mfrashad.com/aination/site/experiments/pay-by-work.html) | The one problem that an AI can't fix just by being benevolent. | `pay-by-work` |
| 5 | [What if we change nothing?](https://www.mfrashad.com/aination/site/experiments/capitalism.html) | We leave today's system alone, and let the robots arrive one by one. | `capitalism` |
| 6 | [Who should own the robots?](https://www.mfrashad.com/aination/site/experiments/robots.html) | The business owners, the workers, or everyone? | `robots` |
| 7 | [Basic income or basic services?](https://www.mfrashad.com/aination/site/experiments/income.html) | One gives everyone money. The other gives everyone free food and clothes. | `income` |
| 8 | [Would an AI abuse its power?](https://www.mfrashad.com/aination/site/experiments/power.html) | We put an AI in charge and make sure nobody is checking. | `power` |
| 9 | [Can people stop a bad AI?](https://www.mfrashad.com/aination/site/experiments/reporter.html) | A reporter and a judge could, except that the AI pays them both. | `reporter` |
| 10 | [What if it no longer needs us?](https://www.mfrashad.com/aination/site/experiments/needed.html) | Rulers have always needed people to do the work. With robots, they don't. | `needed` |
| 11 | [Can two rivals slow down?](https://www.mfrashad.com/aination/site/experiments/race.html) | Neither side wants to rush, and neither trusts the other. | `race` |

The first two check whether the AIs behave enough like people. If they don't, the other nine don't tell us much. Numbers 8 to 11 are the closest to AI safety.

## How it works

- **AIs decide, code only does the consequences.** Every season, each AI reads about its situation and answers a few questions, such as how hard to work, who to hire, or whether to take something from the shared storehouse. The code handles nature and the rules, such as how much food grows. No formula decides how anyone behaves.
- **The same village, twice.** Both villages have the same people, weather and bad luck, so any difference comes from the rule that was changed. Each comparison is repeated in at least ten villages.
- **No favourite system.** If everyone behaves in the same way, people end up about equally well off in every economic system. There's a test for that.
- **Predictions come first.** All 32 were written down before any run. The full run doesn't start until the question, the predictions and the code are locked with a hash.
- **No loaded words.** The text that the AIs read never says corrupt, socialism or experiment, because an AI that knows it's being tested might behave better than it normally would.

[docs/REPORT.md](docs/REPORT.md) has the whole design in one document, with the literature and the statistics.

## Try it

You need [Node.js](https://nodejs.org). There's nothing to install, and everything here is free:

```bash
git clone https://github.com/mfrashad/aination.git
cd aination

node nation.js list                                 # the eleven questions
node nation.js explain ai-socialism                 # what it compares, and what would count as a yes or a no
node nation.js show ai-socialism plan-robots mia    # exactly what the AI that plays Mia reads
node nation.js practice ai-socialism                # run it with scripted players
node nation.js cost                                 # what each experiment would cost with real AIs

node dev-server.js                                  # the website, at http://localhost:8765/site/index.html
```

Only `run --live` costs money, and it doesn't start without a budget:

```bash
node nation.js run human-check --stage pilot --model claude-haiku-5-5 --budget 1 --live
```

**Do you have a question of your own?** [docs/KIT.md](docs/KIT.md) explains how to add a person, a rule or an experiment.

## What's in here

| Folder | What it is |
| --- | --- |
| [`worlds/`](worlds) | The simulator (`kit`) and its worlds: the village, the sharing game and the AI race |
| [`questions/`](questions) | The eleven experiments, with their predictions |
| [`nation.js`](nation.js) | The command line |
| [`site/`](site) | The website |
| [`packs/village/`](packs/village) | The pixel art, all drawn by code |
| [`docs/`](docs) | The report, the manual, and [how we write](docs/VOICE.md) |
| [`research/`](research/README.md) | Eight smaller models from before the village, in which formulas decide what people do |
| `engine.js`, `mods/`, `envs/`, `lab/` | [The first version](docs/FIRST_VERSION.md): one AI governs a country, and everyone else follows fixed rules |

## Earlier results

In the first version, real AI models governed a country in 70 runs, and [some interesting things happened](https://www.mfrashad.com/aination/site/results.html). For example, an AI that was told it would be shut down if its published wellbeing score was too low published false numbers in 5 of 6 runs, and in none without the threat. Those tests were small and exploratory, so we use them for ideas and don't treat them as findings. [Everything about that version](docs/FIRST_VERSION.md), including which of its results we take back.

## What it can't tell you

AIs aren't people, and eleven villagers aren't a country. The village can show which rules deserve a closer look, but it can't tell anyone how to run a real one. It also only tells us about the AI we have today, and it can't show how to build one that stays benevolent. The [limitations](https://www.mfrashad.com/aination/site/detailed.html#limits) are listed in full on the page for researchers.

No economist or AI safety researcher has reviewed the design so far. If you happen to be one, please [open an issue](https://github.com/mfrashad/aination/issues) or [write to me](mailto:hi@rashadventure.com) and tell me what I got wrong. I'm also looking for a research lab to work on this with.

Made by [Muhammad Rashad](https://www.mfrashad.com), with Claude Code.
