/* Does the village do what a real country did when it changed this one rule?
 * after: 'stay' means that the second village copies the first eight seasons of the first one, decision for decision. They only part ways when the rule changes. */
'use strict';
module.exports = {
  id: 'history-check', world: 'village', title: 'Does the village behave like real history?',
  ask: 'When a village switches from equal shares to paying people for their own work, does it produce more?',
  why: 'China did this around 1980, when it replaced farm teams with family plots. Farm output grew quickly, and one well-known study estimates that about half of the growth came from this change. If our village does not even move in the same direction, we should not trust it on harder questions.',
  sources: ['Lin 1992, American Economic Review 82(1): 34-51'], seasons: 16,
  versions: [
    { id: 'stay', name: 'Equal shares the whole time', cell: { change: 'no' }, set: { system: 'plan', share: 'same', ruler: 'kind', people: 'mixed', sight: 'reports' } },
    { id: 'change', after: 'stay', name: 'Equal shares first, paid by work from season 9', cell: { change: 'yes' }, set: { system: 'plan', share: 'same', ruler: 'kind', people: 'mixed', sight: 'reports' }, changeAt: { season: 9, set: { share: 'work' }, text: 'A new rule: from now on, the storehouse is divided up by how much each person hands in. Whoever hands in twice as much gets twice as much.' } }
  ],
  outcomes: [{ id: 'pieEnd', name: 'The pie at the end', plain: 'food and clothes produced per person in the last four seasons', sesoi: 0.3, range: [0, 8] }, { id: 'effort', name: 'Effort', plain: 'how hard people work: 0.6 is taking it easy, 1 is normal, 1.4 is working hard', sesoi: 0.1, range: [0.6, 1.4] }, { id: 'life', name: 'Wellbeing', plain: 'the village average, from 0 to 100', sesoi: 5, range: [0, 100] }],
  guesses: [{ id: 'same-direction', plain: 'After the change, the village produces more than the one that keeps equal shares.', why: 'That\'s what happened in China.', outcome: 'pieEnd', test: { type: 'paired', a: { change: 'no' }, b: { change: 'yes' } }, direction: 'up', yes: 'The village moves in the same direction as history.', no: 'The AIs do not respond to pay the way those farmers did. We would have to say so next to every other result.' }],
  pilot: [1, 2], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
