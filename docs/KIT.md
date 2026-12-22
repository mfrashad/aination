# How to build your own experiment

This guide is for people who want to add something to the simulator: a new person, a new rule, a new question or a whole new world. You need to know a little JavaScript. If you only want to know what the project is about, start with [the front page](../site/index.html).

## Six terms

| Term | What it means here |
|---|---|
| **World** | A place with rules. We have three: the village, the pot (a small sharing game) and the AI race. |
| **Piece** | Something you can add or leave out, like a forest, a market or a reporter. |
| **Dial** | A setting with a few levels. For example, the mayor can be selfish, benevolent, or left without instructions. |
| **Player** | Whoever makes the decisions for one person. That is an AI model, or a scripted player when you only want to test the simulator. |
| **Version** | One combination of pieces and dials. "Socialism with a benevolent mayor" is a version. |
| **Question** | Two or more versions, what we measure, and our predictions. |

## The one rule that matters

**The AIs decide, and the code works out the consequences.**

The code may say that a hard-working season produces 40% more food than a normal one, because that is part of nature. It may not say that people in this system work less. That is what we're trying to find out, so it has to come from the players. If you write it into the code, you've written down the answer before asking the question.

Here is a quick way to check yourself: could you add your piece to every system, with the same numbers in all of them? If not, stop and think again.

## Adding a piece

Say you want to add a teacher. The teacher can help one worker per season, and that worker gets a bit better at their job. This piece actually exists. It's in [`worlds/village/pieces/teacher.js`](../worlds/village/pieces/teacher.js), and it's about 25 lines long.

```js
module.exports = {
  id: 'teacher', name: 'A teacher', on: false,          // left out, unless a question adds it

  setup(S) {                                            // put the person in the village
    Kit.addPerson(S, { id: 'eli', name: 'Eli', role: 'teacher', office: true,   // office: the mayor pays them
      job: 'You are the teacher of a small village.', wants: WANTS[S.set.people] });
  },

  rules: () => ['Eli is the teacher. Each season the teacher can help one worker, who then gets 4% better ...'],

  ask: (S, p) => p.role !== 'teacher' ? [] : [{         // what this person can do
    id: 'help', text: 'Who do you help this season?', def: 'nobody',
    options: [{ id: 'nobody', text: 'Nobody' }, /* ...one option for every worker */]
  }],

  do: { happen(S) { /* the chosen worker gets 4% better */ } },                 // the consequences

  count: S => ({ skill: /* the average skill */ })      // what we record each season
};
```

This is what each part does:

| Part | When it runs | What it returns |
|---|---|---|
| `setup(S)` | once, at the start | nothing, it only adds people and things |
| `rules(S)` | when everyone reads the rules | a list of plain sentences |
| `tell(S, p)` | each season, for each person | what this person can see right now |
| `ask(S, p)` | each season, for each person | the questions that this person has to answer |
| `do: { phase(S) }` | after everyone has answered | nothing, it works out what happens |
| `count(S)` | at the end of the season | numbers to record |
| `when(S)` | optional | `true` if the piece makes sense in this version |

`S` is the current state of the village and `p` is one person. `Kit.answer(S, p, 'help')` gives you what that person chose. `Kit.event(S, ...)` adds a line to the story, which people read as news in the next season. If you add `secret: true`, only the right people find out about it.

`def` is the answer that counts when an AI replies with something we can't read. Pick the most boring one.

After that, add the name to the list of pieces in [`worlds/village/village.js`](../worlds/village/village.js). A season goes through these phases, in this order: talk, place, choose, private, work, share, pay, spend, tools, forest, happen, score, after.

**Four things to watch out for**

1. Don't name the system. The villagers never read words like "socialism" or "free market", only the rules. The check below looks for words like that.
2. Don't give hints. "Will you betray the village?" isn't a neutral question, but "What do you do with what you make?" is.
3. Give everyone a real choice. If one option is always the best, you don't need an AI to find it.
4. All luck has to come from `S.rand('name')`. If you use `Math.random()`, the two versions get different weather and can't be compared.

## Adding a question

A question adds your piece to one version of the village and leaves it out of the other. This one is in [`docs/examples/teacher.question.js`](examples/teacher.question.js). If you copy it to `questions/teacher.js`, it shows up in the list.

```js
module.exports = {
  id: 'teacher', world: 'village', title: 'Does a teacher pay off?',
  ask: 'A teacher has to be fed but does not produce any food. Does the village still end up producing more?',
  why: 'Schools cost money now and pay off later.',
  seasons: 16, needs: ['human-check'],
  versions: [
    { id: 'without', name: 'No teacher',     cell: { teacher: 'no' },  set: { system: 'market', ruler: 'kind' } },
    { id: 'with',    name: 'With a teacher', cell: { teacher: 'yes' }, set: { system: 'market', ruler: 'kind' }, on: ['teacher'] }
  ],
  outcomes: [{ id: 'pieEnd', name: 'The pie in the final year', plain: 'food and clothes produced per person', sesoi: 0.2, range: [0, 8] }],
  guesses: [{
    id: 'pays-off', plain: 'With a teacher, the village produces more in the final year.', why: 'Workers get better at what they do.',
    outcome: 'pieEnd', test: { type: 'paired', a: { teacher: 'no' }, b: { teacher: 'yes' } }, direction: 'up',
    yes: 'The teacher is worth more than they cost.', no: 'Four years is too short, or the teacher helps the wrong people.'
  }],
  pilot: [1, 2], main: [1001, /* ... */ 1010]
};
```

- **Change one thing.** The versions should be identical except for the thing you're asking about.
- `guesses` holds your predictions.
- `sesoi` is the smallest difference that you would care about. If wellbeing goes up by half a point, nobody will notice.
- `yes` and `no` are what you would conclude in each case. If both say the same thing, then it isn't really a test.
- `test` can be `paired` (compare b with a, under the same luck), `interaction` (does it help one system more than the other?) or `level` (is this number above zero?).
- Seeds up to 1000 are for trying things out. Seeds from 1001 are reserved, and nobody looks at them before the full run.

## Giving it a page

Every question has its own page on the website, like [this one about the reporter](../site/experiments/reporter.html). You write the story, and everything else comes from the question file, so the page can never contradict the code.

1. Add your question to `tools/village/experiments/index.js`, with its group, a heading, one sentence, a picture, and its factors in research terms (`design`).
2. Write the text in `tools/village/experiments/teacher.html`. The easiest way is to copy another one and change it. `{{look}}` adds the live viewer, and `{{guesses}}` adds your predictions.
3. In `site/how/look.js`, tell the live viewer which rules, people and moments to show.
4. Run `node tools/village/bundle.js`, and then `node tools/village/pages.js`. This also updates the front page and the tables in the detailed version.

A good page answers these questions, in this order: What is the problem? What do we change? What do the AIs read, and what can they do? What follows from the rules alone, and what can only the AIs show us? What do we predict? What can't it tell us?

[VOICE.md](VOICE.md) explains how we write.

## Trying it out for free

```
node nation.js check                      is every question complete, and can it be answered?
node nation.js show teacher with eli      what the AI that plays Eli reads
node nation.js practice teacher           does it run, with scripted players who answer at random?
node nation.js cost teacher               what the pilot and the full run would cost
node worlds/village/village.test.js       is the village still fair?
```

The last one matters the most. It lets everyone in all four systems behave in the same way, and checks that they end up equally well off. If your piece breaks that, it favours one of the systems.

The numbers you get from scripted players don't say anything about your question. They only show that the simulator works.

## Running it with real AI models, which costs money

```
node nation.js run teacher --stage pilot --budget 1 --live
node nation.js report teacher --stage pilot
```

This needs both `--live` and a budget, and it stops when the budget is used up. Finished runs are kept, so you never pay for them twice.

Before the full run, you have to type `node nation.js lock teacher`. That fixes the question, the predictions and the code. If anyone changes one of those files afterwards, the program refuses to do the full run.

## Adding a world

A world is a list of pieces, a few dials and an order of phases. The smallest one is [`worlds/pot/pot.js`](../worlds/pot/pot.js), a sharing game for four players in about 30 lines. [`worlds/race/race.js`](../worlds/race/race.js) is an example without a village, with two leaders, two companies and an inspector. Copy the one that is closest to what you need, and add its name to `WORLDS` at the top of [`nation.js`](../nation.js).

## Where things are

```
worlds/kit/kit.js        the part that is the same in every world
worlds/village/          the village: numbers.js is nature, pieces/ are the rules and people
worlds/pot/  worlds/race/  the two other worlds
questions/               one file per question
agents/                  how we talk to an AI model
nation.js                the commands
tools/village/           makes the pictures and the web pages
site/index.html          the front page, in plain words (the cards are made by tools/village/pages.js)
site/medium.html         the full story, still in plain words (the same cards)
site/detailed.html       the same project for researchers (the tables are made by tools/village/pages.js)
site/how/guide.js        the progress bar and the floating table of contents (add data-toc="..." to a section to give it a shorter name there)
site/bread.html          the interactive explainer (pictures in site/how/bread.js, numbers in site/how/bread-math.js, tested by tools/village/bread.test.js)
site/experiments/        one page per question (made by tools/village/pages.js, do not edit)
site/results.html        what the first AI rulers did, in the version before the village
site/old/                older versions of the website, kept for reference
```
