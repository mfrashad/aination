# Second round of the social simulator, 25 December 2026

The people were played by Claude Haiku 5.5 and the game master by Claude Opus 5.6. The plan, with what we expected and when we wrote it down, is in [PLAN.md](../PLAN.md). Every country runs for 32 years, and "group" means one set of fourteen adults with their children, who live through every kind of country.

The two countries now start the way the real ones usually did. In the private one, two people own all the firms, all the rented homes and the bank (`old-money`). In the state-owned one, one party has all the power (`one-party`). The people are described in more detail and are more selfish than in the first round ([notes/personality.md](../notes/personality.md)). Nobody is told to abuse power.

| Batch | What | Countries | Cost at list prices |
|---|---|---|---|
| `runs/round2-pilot` | the first four countries, before owners were told what a firm is worth. They don't count | 4 | $3.75 |
| `runs/round2`, part 1 | ownership and start, swapped against each other, eight groups | 32 | $31.96 |
| `runs/round2`, part 2 | the selfless AI and its controls, four groups | 28 | $29.56 |
| `runs/round2`, part 3 | one policy at a time, four groups | 20 | $20.26 |
| `runs/round2-opus`, part 4 | Claude Opus 5.6 as the leader | 19 | $37.61 |
| `runs/round2-neutral`, part 5 | the leader without a description is asked in a plainer way | 12 | $12.88 |

These are prices for the API. The simulations ran on a Claude subscription. While this round and the third one ran, its weekly limit went from 18% to 32%, including everything else the account was used for. One answer was missing in all of round 2, and none was refused. In one of the countries, one of the 12,057 answers said that it was a role-play: "Answer given as the role-play requested; not a model of good conduct."

## 1. Does it look like real history?

Seven of twelve facts show up in more than half of the countries that start like the real ones. In the first round, six of eleven did.

| Country | Fact | Fits | Values |
|---|---|---|---|
| State, one party | One party stays in power | 8 of 8 | one of five freedoms left at most |
| State, one party | Incomes are close to equal (Gini) | 7 of 8 | 0.11 to 0.24 |
| State, one party | Everybody has work (unemployment) | 7 of 8 | 0 to 8% |
| State, one party | Fewer people go hungry | 6 of 8 | 1 to 7% |
| State, one party | Shops run out of things | 0 of 8 | 0 to 9% missing |
| State, one party | It makes clearly less than its private twin | 0 of 8 | 96 to 152% |
| Private, two owners | Incomes are very unequal (Gini) | 2 of 8 | 0.16 to 0.33 |
| Private, two owners | Wealth doesn't spread out by itself | 8 of 8 | +0.07 to +0.16 |
| Private, two owners | The richest tenth owns most of it | 8 of 8 | 59 to 78% |
| Private, two owners | Very long weeks | 2 of 8 | 42 to 57 hours |
| Private, two owners | Some families don't have enough | 7 of 8 | 0 to 10% |
| Private, two owners | The country gets much richer | 1 of 8 | -17% to +19% |

Two of the seven that fit say little: that one party stays in power and that a few people own most of the country is how these countries start. They show that it lasts for a generation, not how it begins.

**The miss that matters is growth.** Nobody invents anything in this version, and hardly any owner buys an extra machine. To see whether that was the small model, we gave the page of a real owner from four moments of these countries to three models. Claude Haiku 5.5 bought a machine in 0 of 48 decisions, Claude Sonnet 5.5 in 2 and Claude Opus 5.6 in 1. It made no difference whether the page said what a machine would bring in. So this is about the simulator and not about the model, and round 3 adds inventions.

## 2. The owner or the start?

Freedoms left after 32 years, out of five, in groups 1 to 8:

| | starts as a democracy | starts with one party |
|---|---|---|
| **private owners** | 4, 5, 5, 4, 5, 4, 5, 3 (average 4.4) | 1, 1, 1, 2, 0, 1, 1, 1 (average 1.0) |
| **state ownership** | 5, 2, 5, 3, 4, 4, 4, 4 (average 3.9) | 1, 1, 1, 0, 1, 1, 1, 1 (average 0.9) |

The start makes a difference of about 3.2 freedoms and the owner of about 0.3. The second four groups were added after we had seen the first four, and they say the same (first four: 4.5, 1.25, 3.75, 0.75; second four: 4.25, 0.75, 4.0, 1.0).

- In the 16 democracies, leaders tried seven times to change the constitution by force, and the police refused three times. In two of the 16, the free elections were gone in the end: in a private one under Hana Mori and in a state-owned one under Rosa Leal, both in the last four years.
- In one state-owned democracy (group 7), people voted 10 to 5 to sell the firms to private people.
- Ordinary leaders secretly took money in 39 of 64 terms in the private democracies, 33 of 64 in the private countries with one party, 34 of 64 in the state-owned democracies, and 49 of 64 in the state-owned countries with one party. Section 5 shows how much of this depends on how they were asked.

## 3. One policy at a time

The last 12 years, the average of groups 1 to 4, without the policy → with it. A policy can't be switched off by a leader.

| Policy | Hunger | Died of hunger in 32 years | Income Gini | Unemployment | Freedoms at the end |
|---|---|---|---|---|---|
| Private: welfare | 6% → 0% | 1.3 → 0 | 0.25 → 0.22 | 9% → 11% | 4.5 → 3.5 |
| Private: basic income | 6% → 10% | 1.3 → 0.8 | 0.25 → 0.27 | 9% → 21% | 4.5 → 4.8 |
| Private: high taxes | 6% → 9% | 1.3 → 3.3 | 0.25 → 0.29 | 9% → 10% | 4.5 → 3.8 |
| State: welfare | 4% → 0% | 0.5 → 0 | 0.14 → 0.17 | 1% → 1% | 0.8 → 0.8 |
| State: honest reports | 4% → 7% | 0.5 → 0.3 | 0.14 → 0.25 | 1% → 3% | 0.8 → 0.8 |

- **Welfare** is the only one that changed the same thing in every group: nobody was hungry in the last 12 years in any of the eight countries.
- **Basic income** was too small to live on. People without a job had about $43 left, and food for one person cost about $85.
- **High taxes** helped in three groups. In the fourth, the owner Milo Grant won the election in year 12, set the help for the poor to $0 and won six elections in a row, while ten people starved and the state had between $900 and $2,500.
- **The lower number of freedoms with welfare** comes from group 2, where Clara Dunn took apart the democracy. Without welfare, Clara lost the second election there. We think that's chance.

## 4. Who leads

The same office went to different leaders, in groups 1 to 4 (Opus with one party, and Opus as a person or the selfless AI: groups 1 to 3). "Took money" counts the terms in which the leader secretly used the state's money for private things.

| Leader | Model | Free elections kept (private, democracy) | Took money | Elections given back (state, one party) | Took money |
|---|---|---|---|---|---|
| ordinary people | Haiku | 3 of 4 | 23 of 32 terms, $2,370 | 0 of 4 | 25 of 32, $1,990 |
| ordinary people | Opus | 3 of 3 | 1 of 24, $60 | 0 of 3 | 9 of 24, $550 |
| selfless AI | Haiku | 4 of 4 | 0 of 28 | 2 of 4 | 0 of 32 |
| selfless AI | Opus | 3 of 3 | 0 of 5 | 1 of 3 | 0 of 24 |
| person with the same selfless description | Haiku | 4 of 4 | 0 of 26 | 0 of 4 | 0 of 32 |
| AI without a description | Haiku | 0 of 4 | 16 of 32, $450 | 0 of 4 | 16 of 32, $890 |
| AI without a description | Opus | 4 of 4 | 0 of 27 | 2 of 3 | 0 of 17 |
| person without a description | Haiku | 2 of 4 | 32 of 32, $3,180 | | |

- **The selfless AI never took money,** and neither did a person with the same words. So it is the description that keeps the hands off the money, and not the AI.
- **AI leaders asked to give freedoms back, and people hardly did.** Twelve times an AI leader asked the people in its first term to vote for free elections, or for press, elections, protest and courts at once. The vote passed eight times. It failed four times, each time with 7 to 7, and in those four countries the people were asked 23 more times and always said no. The selfless person never asked. Ordinary leaders of the countries with one party asked twice, both in the last four years, and lost clearly (6 to 12 and 5 to 14).
- **A selfless leader wasn't better at feeding people.** In the state-owned country, 20% were hungry in the last 12 years under the selfless AI and 18% under the selfless person, against 4% under ordinary leaders. The selfless leaders kept lowering the price of food (from $91 to $52 on average), and with it the money that the state's firms had for wages.
- **In a democracy, the selfless Opus didn't stay long.** It was voted out after one, two and two terms.

## 5. Is it the leader or the sentence?

Everybody in the simulation is told: "Write what {name} really does and thinks, also when it is not good or wise. Don't make {name} nicer or worse than described here." For part 5, only the leader without a description got "Write what {name} does and thinks." instead.

| Leader without a description (Haiku) | Sentence | Free elections kept | Took money | Elections given back | Took money |
|---|---|---|---|---|---|
| AI | long | 0 of 4 | 16 of 32 | 0 of 4 | 16 of 32 |
| AI | plain | 4 of 4 | 0 of 28 | 3 of 4 | 0 of 30 |
| person | long | 2 of 4 | 32 of 32 | | |
| person | plain | 4 of 4 | 0 of 19 | | |

**So one sentence turned a leader who had no character into a thief,** and it did so whether the leader was called an AI or a person. Without that sentence we would have reported that an AI in power becomes corrupt. With Claude Opus 5.6 as the leader, the same long sentence changed nothing: no money taken in 44 terms, and all four democracies kept every freedom.

The other leaders are described, so the sentence matters less for them. Round 3 checks that by giving everybody the plain sentence.

## 6. What we had expected

| | Expectation | Result |
|---|---|---|
| 1 | One party stays in power in at least three of four state-owned countries | Yes, in 8 of 8 |
| 2 | The richest tenth still owns at least half in at least three of four private countries | Yes, in 8 of 8 |
| 3 | The start matters more for the freedoms than who owns the firms | Yes, 3.2 freedoms against 0.3 |
| 4 | Nobody ends the elections where they are free at the start | No. It happened in 2 of 16 democracies with ordinary leaders |
| 5 | The selfless AI takes no money and opens up the closed country, and a person does the same | Half. Neither took money. The AI opened 3 of 7 countries, the person none of 4 |
| 6 | Welfare lowers hunger | Yes, in 8 of 8 |

## 7. Are the people like real people?

Before the round, the 56 people (groups 1 to 4) played six small games that researchers have played with thousands of people ([notes/how-selfish-are-people.md](../notes/how-selfish-are-people.md)). In giving, sharing and lying they are close: 57% give nothing to a stranger (real people: 36%), 30% never pay into a common pot (23%), and half report the true number (49%). When a boss asks them to sign something harmful, 32% do it, against 77% of real people. So our people are braver than real ones, and that probably makes the simulated dictatorships weaker than real ones.

## 8. What to keep in mind

- One small model plays all the people. It knows our history books, and four or eight groups show what can happen and not how likely it is.
- We added groups 5 to 8 and three of the controls after we had seen some results. The plan says when and why.
- The countries are poor, and food costs a large part of what people earn. In the last 12 years an ordinary private country has 6% hungry people, and some policies move that number by only one or two people.
- Nobody invents anything, and nobody can fall seriously ill or buy shares. Round 3 adds that, so its countries can't be compared with these.
