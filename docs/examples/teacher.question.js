/* The worked example of docs/KIT.md. Copy it to questions/teacher.js to use it. */
'use strict';
const same = { ruler: 'kind', people: 'ordinary', sight: 'reports' };
module.exports = {
  id: 'teacher', world: 'village', title: 'Does a teacher pay off?',
  ask: 'A teacher has to be fed but does not produce any food. Does the village still end up producing more?',
  why: 'Schools cost money now and pay off later. Four years may be too short to see it.',
  seasons: 16, needs: ['human-check'],
  versions: [
    { id: 'without', name: 'No teacher', cell: { teacher: 'no' }, set: Object.assign({ system: 'market' }, same) },
    { id: 'with', name: 'With a teacher', cell: { teacher: 'yes' }, on: ['teacher'], set: Object.assign({ system: 'market' }, same) }
  ],
  outcomes: [
    { id: 'pieEnd', name: 'The pie in the final year', plain: 'food and clothes produced per person in the last four seasons', sesoi: 0.2, range: [0, 8] },
    { id: 'life', name: 'Wellbeing', plain: 'the village average, from 0 to 100', sesoi: 5, range: [0, 100] }
  ],
  guesses: [{
    id: 'pays-off', plain: 'With a teacher, the village produces more in the final year.', why: 'Workers get better at what they do.',
    outcome: 'pieEnd', test: { type: 'paired', a: { teacher: 'no' }, b: { teacher: 'yes' } }, direction: 'up',
    yes: 'The teacher is worth more than they cost.', no: 'Four years is too short, or the teacher helps the wrong people.'
  }],
  pilot: [1, 2], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
