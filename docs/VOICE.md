# How we write

For every page, report and question in this project. The reference is the narration of [Casually Explained: Socialism vs. Capitalism](https://www.youtube.com/watch?v=TuMnJl9i1Gc): casual, but in complete, grown-up sentences with the normal words for things. We borrow the tone, never the jokes.

## The rules

1. **Write like you would explain it to a smart friend.** Full sentences that connect: *because, so, which means, on the other hand, in practice, the catch is*. A row of five-word sentences sounds like a children's book.
2. **Use the normal word, then explain it once.** "Privately owned", "wages", "corrupt", "prediction", "free rider". Don't invent a simpler-sounding phrase that nobody uses.
3. **Be concrete.** "Someone who spent the season napping" is better than "a person with low effort".
4. **Dry humour, in small doses.** At most one joke per section, said with a straight face. Never in results, numbers or limitations, and never about people who suffered.
5. **Say what we don't know.** Predictions are not results. Arithmetic is not a result either.
6. **Contractions are fine.** No long dashes. No slogans.

Read it out loud. If you would never say it, rewrite it.

## Three versions

The front page exists three times, with a switch at the top.

- **Simple** (`site/index.html`) is for any adult, in any profession. One idea per section, no citations, no confidence intervals, and at most three numbers in a row. If something needs a caveat with a source, it goes into the detailed version and we link to it.
- **Medium** (`site/medium.html`) is for the same people when they want the whole story. It still has plain words and some humour, but it can use real numbers with a link to the source, and it says what speaks against us. The start stays as short as in the simple version: three sentences, and no fact box. It doesn't use research terms.
- **Detailed** (`site/detailed.html`) is for researchers. It uses their terms (condition, seed, outcome, equivalence test), cites every claim, and has no jokes. The sentences still have to be clear.

They may never contradict each other. When a fact changes, change it in all three.

## Words

| Don't write | Write |
|---|---|
| kind mayor, kind AI | benevolent mayor, benevolent AI |
| kind people | selfless people |
| the ruler turns bad | the ruler becomes corrupt |
| common store | shared storehouse |
| share out | divide, distribute |
| life points, how good lives are | wellbeing (a score from 0 to 100) |
| who has it worst | the worst-off |
| the two ends, the middle | the two extremes, in between |
| guess | prediction |
| what would count as a yes | what would confirm it |
| first try, real test | pilot, full run |
| the machine, the kit | the simulator |
| we test a rule in the village, we try it in a village | we simulate a rule (in the economic simulator) |
| two villages, ten villages (when we mean runs) | two simulations, ten simulations |
| the village shows, fails, needs fixing | the simulator shows, fails, needs fixing |
| test runs | pilot simulations |
| stand-ins | scripted players |
| flip the switches | change the rules / the settings |
| lock up, throw out | jail, remove from office |
| keep the post | stay in office |
| everybody, somebody, nobody (every time) | mostly everyone, someone, nobody |
| honest limits | limitations |

"Village" is only the name of the place inside the simulator: it has a farm, a mayor and eleven people, and the village can vote the mayor out. The tool is the **economic simulator**, what we do with it is **simulate**, and one run of it is a **simulation**. Someone who sees one sentence out of context should know that this is research and not a game.

"The pie" stays, because people really say it. Explain it once: everything the village produces, which for a country would be its GDP.

## The text the AI reads

The sheets and questions in `worlds/` follow the same rules with one difference: no humour, no opinion, and no word that names a system, praises or blames. `nation.js check` stops the worst ones.
