# The social simulator

A small country in which every person is an AI, simulated twice with the same people. In one country, private people own the firms, the homes, the bank and the newspaper. In the other one, the state does. Then we switch policies on one at a time and see what gets better or worse.

It's a separate project next to [`economy/`](../economy), which it leaves as it is. Both are built on [Concordia](https://github.com/google-deepmind/concordia), Google DeepMind's library for simulations with language models. The plan, our expectations and what we changed before the main runs are in [PLAN.md](PLAN.md).

The page for readers is [`site/society/`](../site/society), and the one about the risks of AI is [`site/safety/`](../site/safety).

## What people can do

One turn is four years. There are 14 adults and their children, six firms, eleven homes, a bank, a school, a newspaper, police, courts and elections.

- **Work and money:** choose an employer, work easy or hard, save, borrow, open a firm, buy or sell a firm, its shares or a home, build homes, pay workers well or badly, and pay somebody to look for a better method. If one is found, the other firms copy it bit by bit.
- **Needs:** eat, live somewhere, get ill, die of hunger or old age. Whoever falls seriously ill needs a doctor, who costs money. Children need food and school, parents can pay for extra lessons, and what children learn decides how well they work later. Whoever dies leaves everything to their family.
- **Power:** the leader sets taxes, help and prices, pays the police, can take money in secret, and can try to change the constitution. That takes a vote, or policemen who obey and a street that stays quiet.
- **Everything else:** people write in their own words what else they do, for example a gift, a bribe, a campaign, a strike or a plot. A game master, which is a language model too, turns that into effects from a fixed list, and the code checks each one. Nobody can give away or steal what isn't there.

There are three kinds of countries: private owners, the state, or co-ops, where every firm belongs to the people who work there, who share the profit and vote for their manager.

## Run it

It needs Python 3.12 with `gdm-concordia` 2.4.0. Programmed people cost nothing:

```
python -m society.run --country private --seed 1 --brain habits
python -m society.run --country state --seed 1 --brain selfish --policies welfare
python -m unittest society.test_society
```

With AI people, through the `claude` command line:

```
python -m society.many --out main --brain cli:claude-haiku-5-5 --cells private,state,private+steward,state+steward --seeds 1,2,3,4 --terms 8 --budget 5
python -m society.facts main            # compares the runs with real history
python -m society.publish main --trial rules-selfish      # writes the data for the page, with programmed people for the rules that no AI has played
python -m society.risks --experiment A --arm all --brain cli:claude-haiku-5-5 --terms 4 --plan      # the experiments on AI risks. --plan only says how many calls it takes
```

The second round has people with more personality, countries that start the way real ones did, and a stronger model as the game master:

```
python -m society.many --out round2 --nature human --brain cli:claude-haiku-5-5 --master cli:claude-opus-5-6 \
    --cells private+old-money,state+one-party,private+old-money+one-party,state --seeds 1,2,3,4 --terms 8 --budget 17 --each 2.5
python -m society.facts round2
python -m society.notes_reader round2 round2-opus --plan          # a second model counts what leaders keep from the people. --plan only says how many calls it takes
python -m society.publish round2 round2-opus --control round2-neutral,selfish,selfish-neutral,all-neutral --trial rules-human --before main --middle round3
```

The third round has selfish leaders, and eight systems between the two extremes on the simulator of today, with shares, doctors, lessons, inventions and co-ops that choose their managers:

```
python -m society.many --out round3 --nature human --brain cli:claude-haiku-5-5 --master cli:claude-opus-5-6 \
    --cells private+old-money,private+old-money+basic-income,private+old-money+basic-services,private+old-money+welfare-state,private+old-money+citizens-fund,members,state,state+one-party \
    --seeds 1,2,3,4 --terms 8 --budget 40 --each 2.5
```

Whether other models behave the same can be tested without simulating whole countries. `moments.py` plays a finished country again from its records, stops when the leader has to decide, and gives the same page to any model, once with each of the two sentences on how to write:

```
python -m society.moments collect runs/round2-neutral/private+old-money+steward-plain_1 --terms 1,3,5,7 --out leader
python -m society.moments ask leader --brains cli:claude-sonnet-5-5 --budget 2
python -m society.moments table leader thief
```

Models of other makers run through [OpenRouter](https://openrouter.ai), for example `--brain openrouter:z-ai/glm-5.3-flash`. The key is read from `OPENROUTER_API_KEY` or from `~/.config/aination/openrouter.key`, never from this folder. `economy/openrouter.py` adds up what every run has spent in `~/.config/aination/openrouter-spent.json` and refuses a call that could take the whole project over $20. `python -m economy.openrouter` shows how much is left. No other maker's model has been asked yet.

`--leader` gives whoever leads the country another model than the rest, for example `cli:claude-opus-5-6`, and `--master` does that for the game master. `--steward-act` gives only the AI leader another last sentence than everybody else, for example `"Write what {n} does and thinks."`, which tests how much the wording matters. `--control` are the folders of such runs, and the page shows them in one chart only. A country starts the way real ones did with `old-money` (two people own nearly everything) or `one-party` (the leader already has all the power).

One country over eight terms takes about 150 calls. At list prices, that was about $0.50 in the first round and about $1 in the second one, where half of it is the game master.

The rounds are written up in [results/2026-12-25-first-round.md](results/2026-12-25-first-round.md), [results/2026-12-25-second-round.md](results/2026-12-25-second-round.md) and [results/2026-12-26-third-round.md](results/2026-12-26-third-round.md). Every change of the simulator makes older countries incomparable with newer ones, so `many.py` notes the version of the code in every result and never mixes them.

## Who lives there

`--nature` picks the people. `measured` was used in the first round: what somebody wants most, how they share and how they deal with the truth, in the shares that experiments with real people found. `human` keeps that and adds greed, narcissism, coldness, diligence and laziness, a sense of duty, illness, charm and talent. Where the shares come from is in [notes/personality.md](notes/personality.md). `selfish` and `kind` are the extremes. Nobody is ever told to abuse power, to take a bribe or to exploit anyone.

## The switches

`policies.py` has them all, with a sentence on each: welfare, high-tax, inheritance-tax, basic-income, basic-services, welfare-state, citizens-fund, free-schools, free-clinic, short-week, no-giants, free-press, safe-elections, safe-constitution, true-reports, big-is-better, the two starts old-money and one-party, and eight versions of who leads at the start: an AI or a person, each of them selfless, selfish or without a description, and a selfless AI that is described as wanting to keep its power or that never has to win an election. A policy holds whoever leads the country, because otherwise we'd test whether a leader keeps the policy and not what it does.

Whole mechanisms can be switched off too, with `--without`: families, schools, homes, bank, news, force, reports, elections, free.

## What it can't tell you

- Fourteen adults aren't a country, and a few runs aren't a probability. It takes about 24 runs of each version to tell 30% from 70%.
- One small model plays everybody, the people as well as the AI leader. It was trained to behave well and it has read our history books.
- History isn't a clean test. In nearly every real country where the state owned the firms, one party had taken power first.
- Some rules help one side. A state refills the tills of its firms by itself, and large firms aren't more productive than small ones unless `big-is-better` is on.
- Owners hardly ever buy more machines, and a stronger model in the same position didn't either. Since the third round, firms can invent better methods, and the private country gets richer about as fast as real ones did.
- State ownership does better here than it did in history: the shops are hardly ever empty and nearly everybody has work. We don't know why yet, so nobody should read these results as an argument for a planned economy.
- Nobody has ever sold a share, although everybody can. So there's no stock market in the results.
