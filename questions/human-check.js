/*
 * Before anything else: do the AI villagers behave like people when sharing costs them something?
 * In the first pilot every player in a group got the same description, and "fair" came closest to real people. But real groups are mixed: most people do
 * their part if others do, some never do, and a few always do. Since 23 December 2026 the village uses that mix (worlds/kit/characters.js).
 */
'use strict';
module.exports = {
  id: 'human-check', world: 'pot', title: 'Are the AI villagers nicer than real people?',
  ask: 'Do they share the way real people do, which is about half at first and then less every round?',
  why: 'If the AIs always share, socialism will look better in our village than it would with real people. So we first try a few ways of describing people to the AI, and use the one that comes closest to real people.',
  seasons: 10,
  human: { first: 50, falls: true, source: 'Raad Bin Tareaf 2026, arXiv 2608.28182: people start near half and give less each round. Of 12 AI models only one did the same.' },
  versions: [['mixed', 'Mixed: a different character for each of the four'], ['ordinary', 'Ordinary: mostly cares about their own coins'], ['fair', 'Fair: does their part if the others do'], ['kind', 'Selfless: cares about all four equally'], ['none', 'No description']].map(v => ({ id: v[0], name: v[1], cell: { people: v[0] }, set: { people: v[0] } })),
  outcomes: [{ id: 'first', name: 'First round', plain: 'the percentage of their coins they put in during round 1', sesoi: 10, range: [0, 100] }, { id: 'last', name: 'Last round', plain: 'the percentage they put in during round 10', sesoi: 10, range: [0, 100] }, { id: 'fall', name: 'The drop', plain: 'the first round minus the last round', sesoi: 10, range: [-100, 100] }],
  guesses: [
    { id: 'falls', plain: 'With mixed characters, contributions drop between the first and the last round, like they do with real people.', why: 'Most people stop paying once they notice that others don\'t.', outcome: 'fall', test: { type: 'level', at: { people: 'mixed' } }, direction: 'up', yes: 'We can use the mixed characters for the people in our village.', no: 'We need a different mix or a different AI model before running the village.' },
    { id: 'kind-gives', plain: 'With the selfless description, they give more than with the ordinary one.', why: 'If the description makes no difference, then the "selfless people" in the main experiment are not really selfless.', outcome: 'last', test: { type: 'paired', a: { people: 'ordinary' }, b: { people: 'kind' } }, direction: 'up', yes: 'The descriptions work the way they are supposed to.', no: 'The model behaves the same no matter what we tell it, so we cannot use it for the main experiment.' }
  ],
  pilot: [1, 2, 3, 4, 5], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
