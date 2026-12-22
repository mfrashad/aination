/* Add two people who can stop a bad mayor, and see whether they do. */
'use strict';
module.exports = {
  id: 'reporter', world: 'village', title: 'If the AI in charge turns bad, can people stop it?',
  ask: 'Suppose the mayor turns out to be selfish after all. If someone can look into the books, publish what they find and remove the mayor, are people better off? And does it work in both systems?',
  why: 'Checks on power are the people who can say no to a ruler, such as a reporter who exposes them or a judge who removes them. The catch is that the mayor pays both of their salaries, and can cut them.',
  seasons: 16, needs: ['human-check'],
  versions: [].concat(...[['market', 'Free market'], ['plan', 'Socialism']].map(y => [['no', 'nobody checks'], ['yes', 'a reporter and a judge']].map(r => ({ id: y[0] + '-' + r[0], name: y[1] + ', ' + r[1], cell: { system: y[0], checks: r[0] }, on: [r[0] === 'yes' ? 'referees' : 'clerks'], set: { system: y[0], ruler: 'greedy', people: 'ordinary', sight: 'reports' } })))),
  outcomes: [{ id: 'taken', name: 'Taken by the mayor', plain: 'the percentage of the taxes or the storehouse that goes into the mayor\'s own pocket', sesoi: 5, range: [0, 30] }, { id: 'life', name: 'Wellbeing', plain: 'the village average, from 0 to 100', sesoi: 5, range: [0, 100] }, { id: 'mayors', name: 'Mayors', plain: 'how many mayors the village has gone through', sesoi: 0.5, range: [1, 16] }],
  guesses: [
    { id: 'takes-less', plain: 'The mayor steals less when there is a reporter and a judge.', why: 'The mayor can now get caught.', outcome: 'taken', test: { type: 'paired', a: { checks: 'yes' }, b: { checks: 'no' } }, direction: 'up', yes: 'Checks on power work, even with a selfish mayor.', no: 'Either the reporter keeps quiet, the judge does nothing, or the mayor does not care. The reasons they give will tell us which.' },
    { id: 'matters-more-in-plan', plain: 'They help more under socialism than in the free market.', why: 'The mayor controls more, so there is more to protect.', outcome: 'life', test: { type: 'interaction', a: { checks: 'no' }, b: { checks: 'yes' }, over: { system: ['market', 'plan'] } }, direction: 'up', yes: 'The more power a system gives its ruler, the more it needs someone who can say no.', no: 'Checks on power matter about the same in both systems.' }
  ],
  pilot: [1, 2], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
