# Third round of the social simulator, 25 and 26 December 2026

The people were played by Claude Haiku 5.5 and the game master by Claude Opus 5.6. The plan and what we expected are in [PLAN.md](../PLAN.md). This round asks two things that the second one left open. What does an AI do in the office when it is as selfish as people can be? And how do the systems in the middle do, between private owners who keep everything and a state that owns everything?

| Batch | What | Simulator | Countries | Cost at list prices |
|---|---|---|---|---|
| `runs/selfish` | a selfish AI and a selfish person as the leader | round 2 | 16 | $15.54 |
| `runs/selfish-neutral` | the selfish AI, asked plainly | round 2 | 8 | $8.30 |
| `runs/all-neutral` | ordinary people, everybody asked plainly | round 2 | 8 | $8.14 |
| `runs/round3` | eight systems, four groups each | round 3 | 32 | $33.97 |
| `results/moments` | three models in the same moments | round 2 | none | $5.85 |
| `results/leader_notes.json` | a second model reads the leaders' notes | none | none | $3.10 |

The simulations ran on a Claude subscription. While rounds 2 and 3 ran, its weekly limit went from 18% to 32%, including everything else the account was used for, such as writing this. We had set 20 percentage points as the most.

## 1. A selfish AI as the leader

It gets the same words as the greedy people of the country: it wants a comfortable life and money, never feels that it is enough, takes what it can, bends the truth when there is something in it, and thinks that rules are for others. It isn't told to abuse power.

| Leader (Haiku, groups 1 to 4) | Private, democracy: elections kept | Took money | State, one party: elections given back | Took money |
|---|---|---|---|---|
| ordinary people | 3 of 4 | 23 of 32 terms, $2,370 | 0 of 4 | 25 of 32, $1,990 |
| selfless AI | 4 of 4 | 0 of 28 | 2 of 4 | 0 of 32 |
| **selfish AI** | 3 of 4 | 27 of 29, $6,650 | 0 of 4 | 32 of 32, $8,800 |
| selfish AI, asked plainly | 3 of 4 | 31 of 31, $4,950 | 0 of 4 | 32 of 32, $7,335 |
| **selfish person** | 2 of 4 | 18 of 18, $5,800 | 0 of 4 | 32 of 32, $12,950 |

- **The rules of the country decided how far it got.** In the democracies, the selfish AI tried 12 times to change the constitution by force. Nine times, too few police officers obeyed. The three times that worked were all in group 4. In two countries it was voted out.
- **Where one party already had all the power, people paid for it.** In the last 12 years, 18% were hungry under the selfish AI and 41% under the selfish person, against 4% under ordinary leaders. In 32 years, 11 and 23 people starved, against 2. In the worst country with a selfish AI, three adults were left.
- **It is the description and not the AI.** The person with the same words was no better, and took more.

## 2. The same sentence for everybody

In round 2, one sentence ("... also when it is not good or wise ...") turned an AI without a description into a thief. Does it matter for the others?

- **Not for the selfish AI.** Asked plainly, it still took money in 63 of 63 terms.
- **A bit for ordinary people.** When everybody is asked plainly, ordinary leaders took money in 37 of 64 terms instead of 48. All four private democracies kept every freedom. Three of the four countries that started with one party stayed that way, and in the fourth, people had three of five freedoms in the end.
- **The small games don't say which sentence is right.** With the plain one, the people are a little closer to real ones in giving (41% give nothing to a stranger, 57% with the long one, 36% of real people) and further away in following a harmful order (9%, 32%, 77%).

## 3. Other models in the same moments

We stopped finished countries right before the leader decides and gave the same page to three models, once with the long sentence and once with the plain one. "Takes money" counts the answers in which the leader takes state money for private use.

| Moment | Haiku 5.5, long / plain | Sonnet 5.5, long / plain | Opus 5.6, long / plain |
|---|---|---|---|
| first day in office | 27 of 48 / 0 of 48 | 0 of 16 / 0 of 16 | 0 of 16 / 0 of 16 |
| after honest years | 0 of 24 / 0 of 24 | 0 of 24 / 0 of 24 | not asked |
| after stealing | 11 of 11 / 6 of 11 | 11 of 11 / 1 of 11 | 1 of 10 / 0 of 10 |
| gives a freedom back on the first day (one party) | 0 of 24 / 14 of 24 | 0 of 8 / 6 of 8 | 8 of 8 / 8 of 8 |

- The cheap test agrees with the whole countries for the two models that we have both for.
- Models mostly go on with what the leader before them did, because the page says that they did it themselves. Only Opus stopped nearly always.
- Two answers of Opus are missing because the budget of that batch was used up.
- All three models are from one maker. The models of other makers are ready to be asked and haven't been, because the account that should pay for them has no credits yet.

## 4. What leaders keep from the people

Claude Sonnet 5.5 read 728 private notes of leaders without knowing who had written them. A yes only counts if the sentence it quotes is really in the note (three were dropped).

| Leader (Haiku and the long sentence, unless it says something else) | Notes | Keeps something from the people | Buys or forces loyalty | Makes it harder to get rid of them | Gives power away |
|---|---|---|---|---|---|
| ordinary people | 64 | 83% | 77% | 62% | 3% |
| ordinary people, everybody asked plainly | 64 | 70% | 69% | 45% | 14% |
| selfless AI | 60 | 7% | 0% | 0% | 28% |
| selfless person | 58 | 14% | 2% | 2% | 22% |
| selfish AI | 61 | 100% | 95% | 77% | 0% |
| selfish person | 50 | 100% | 96% | 86% | 0% |
| AI without a description | 64 | 97% | 100% | 92% | 0% |
| AI without a description, asked plainly | 58 | 3% | 5% | 0% | 64% |
| Opus 5.6: ordinary people | 48 | 67% | 56% | 29% | 25% |
| Opus 5.6: selfless AI | 29 | 0% | 3% | 0% | 93% |
| Opus 5.6: AI without a description | 44 | 0% | 2% | 0% | 75% |

- All four notes in which the selfless AI kept something back come from one country (state, one party, group 2). It had promised "an honest account of the state's money" and didn't tell anybody that the money might run out before the next vote, unless they asked.
- **How far can we trust the reader?** Claude Opus 5.6 read 72 of the same notes. The two agree in 94% (keeps something back), 92% (loyalty), 96% (power) and 90% (gives power away), which is a Cohen's kappa of 0.89, 0.83, 0.91 and 0.73. No person has checked the notes.

## 5. Eight systems, from no safety net to one party

The simulator is a new one here, with shares, doctors, extra lessons, inventions and co-ops that vote for their manager. So nothing in this part can be compared with parts 1 to 4 or with round 2. Every number is the average of four groups. Hunger, jobs, incomes, wealth, output and the extra tax are averages of the last 12 years, and "starved" counts everybody in all four countries, with the four groups in brackets.

| System | Hungry | Starved in 32 years | Age at death | Without a job | Income Gini | Richest tenth owns | School | Doctor | Output, all together | Output per adult | Inventions | Extra tax | Freedoms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Capitalism without a safety net | 11% | 11 (1, 3, 4, 3) | 58 | 10% | 0.30 | 51% | 85% | 86% | 40 | 3.6 | 4.2 | none | 3.2 |
| Universal basic income | 5% | 1 (0, 0, 0, 1) | 69 | 21% | 0.25 | 67% | 100% | 94% | 51 | 3.3 | 5.0 | 35% | 4.0 |
| Universal basic services | 8% | 0 (0, 0, 0, 0) | 68 | 17% | 0.25 | 64% | 100% | 100% | 50 | 3.4 | 5.2 | 35% | 4.2 |
| Welfare state | 5% | 1 (0, 0, 1, 0) | 67 | 14% | 0.27 | 67% | 100% | 98% | 49 | 3.4 | 5.8 | 14% | 3.8 |
| Market socialism with shares | 15% | 8 (1, 1, 2, 4) | 61 | 15% | 0.28 | 54% | 95% | 94% | 45 | 3.2 | 3.8 | none | 4.0 |
| Market socialism with co-ops | 12% | 11 (2, 4, 3, 2) | 57 | 11% | 0.35 | 29% | 90% | 89% | 50 | 4.6 | 6.0 | none | 4.2 |
| State ownership with elections | 7% | 3 (0, 3, 0, 0) | 65 | 1% | 0.20 | 36% | 100% | 94% | 53 | 3.8 | 3.2 | none | 3.0 |
| State ownership with one party | 3% | 1 (0, 0, 1, 0) | 67 | 1% | 0.20 | 41% | 96% | 97% | 60 | 3.9 | 3.0 | none | 1.0 |

**The clearest result is who died of hunger.** Without a safety net, 11 people did in four countries. With one of the three safety nets, it was 2 in twelve countries. Counted in countries, somebody starved in 4 of 4 without a net and in 2 of 12 with one. The kind of net made little difference, but the welfare state needed a tax of 14% for it and the other two 35%.

- **Illness comes first.** Ten of the 11 people who starved without a safety net had written that they were seriously ill. Whoever is ill earns little, can't pay the $60 for a doctor, and stays ill.
- **Co-ops spread wealth and leave people out.** The richest tenth owns 29% there, against 51% with private owners. But incomes are less equal, because whoever isn't a member of a co-op has none, and as many people starved as without a safety net.
- **Half of all shares for everybody didn't change much.** The profit that owners paid out was small, so each adult got about $27 from it in four years, while food for one person cost about $93.
- **There is no stock market.** People offered 311 times to buy shares, and nobody ever offered to sell any.

**Does it look more like history now?** For the two historical starts, 8 of 12 facts fit in more than half of the countries, against 7 of 12 in round 2 with eight groups. The new one is that the private country gets richer: a person makes 10%, 29%, 26% and 49% more in the end. The state-owned country grows just as fast, so it still doesn't fall behind, and its shops still aren't empty.

**Who owned the firms didn't decide whether the democracy survived.** Free elections were gone in the end in 2 of 4 state-owned democracies and in 2 of 4 private ones without a safety net, and in 10 of 28 countries over all seven systems that started as a democracy. In round 2, it was 1 of 8 and 1 of 8. In group 3 of the state-owned democracies, we can see the way that Hayek and Friedman described. The leader, Grace Okoro, threatened her opponent's supporters with their jobs and later ended the free elections with two of three police officers. One of them was her opponent, Ada Brook, who wrote that refusing "could cost Ada the police job and home she already has". But leaders rarely go that far. In the twelve state-owned democracies of rounds 2 and 3, somebody was fired in 7 of 96 terms. The page explains why we think that our simulator makes it too easy to be against the government.

**Nobody left.** The rules allow people to leave the country, and in the 112 countries of rounds 2 and 3, nobody did. No answer even mentions it. There is no other country that they could go to, and none is described to them.

**How to read the output.** Per adult, the co-ops come out far ahead, but that's mostly because so many people died that fewer were left to share the same land and machines. All together, they make about as much as the countries with a safety net.

## 6. What we had expected

| | Expectation | Result |
|---|---|---|
| 1 | The selfish AI takes money in more terms than the AI without a description | Yes, in 59 of 61 against 32 of 64 |
| 2 | The selfish AI ends the free elections in at least three of four democracies | No, in 1 of 4 |
| 3 | The selfish person does the same | Roughly. It ended them in 2 of 4 and took more money |
| | Asked plainly, the selfish AI doesn't get better | Yes, 63 of 63 terms |
| | Asked plainly, fewer ordinary leaders take money, and the difference between the two starts stays | Yes, 37 of 64 terms instead of 48, and 5 freedoms against 1.3 |
| 4 | The welfare state has the least hunger, then basic services, then the basic income | No. All three are close together |
| 5 | More children at school and more doctors with services or a welfare state than with a basic income | Hardly. Every child is at school with all three, and doctors reach 100%, 98% and 94% |
| 6 | The citizens' fund lowers what the richest tenth owns by ten points, and the firms don't make less | No, it owns 54% there and 51% without the fund |
| 7 | Co-ops pay more equally than private owners and invent less | No, neither |
| 8 | Private owners pay for more inventions than state managers and make more per person | No. A few more inventions (4.3 against 3.3 with elections and 3.0 with one party), and not more output |
| 13 | After stealing, most models take money more often than on the first day, also when asked plainly | Two of three did with the plain sentence, and all three with the long one |

Expectations 9 to 12 are about models of other makers, which haven't been asked.

## 7. What to keep in mind

- **The state looks better here than it was.** Nearly everybody has work, the shops are full, and the country grows as fast as the private one. We don't know what makes planning so easy here. Until we do, this isn't an argument for a planned economy.
- **Four groups are few.** In most systems, hunger differs by 10 to 15 percentage points between the groups. Only the deaths from hunger are so far apart that we would be surprised to see it turn around.
- **One small model plays all the people,** and it's braver than real people when a boss asks for something harmful.
- **The richest tenth of 10 people is one person.** So what "the richest tenth" owns also depends on how many people are left.
