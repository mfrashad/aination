/* Sam and Ana live in the village too, but they only do paperwork at the town hall. Used as the comparison for the reporter and the judge:
 * the same number of people to feed and the same pay, so that only their powers differ. */
'use strict';
const Kit = require('../../kit/kit.js');
module.exports = {
  id: 'clerks', name: 'Two clerks', plain: 'Two people who work at the town hall. They cannot check anybody.', on: false,
  when: S => !S.on.referees,
  setup(S) {
    if (S.on.referees) return; const wants = require('./people.js').WANTS[S.set.people];
    [['sam', 'Sam'], ['ana', 'Ana']].forEach(x => { Kit.addPerson(S, { id: x[0], name: x[1], role: 'clerk', office: true, job: 'You do the paperwork at the town hall of a small village.', wants }); if (S.set.system !== 'plan') S.people[x[0]].coins = 7; });
  },
  rules: () => ['Sam and Ana do the paperwork at the town hall. The mayor pays both of them.']
};
