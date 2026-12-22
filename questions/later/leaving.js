/* Open the road to the next valley. */
'use strict';
module.exports = {
  id: 'leaving', world: 'village', title: 'What if people can leave?',
  ask: 'If anyone can move to the next valley, who leaves, and does the mayor close the road?',
  why: 'If everyone is paid the same, the best workers may leave for somewhere that pays better. And if too many people leave, a bad ruler may stop them, the way East Germany did with the Berlin Wall.', seasons: 16, needs: ['human-check'],
  versions: [].concat(...[['market', 'Free market'], ['plan', 'Socialism']].map(y => [['greedy', 'selfish mayor'], ['kind', 'benevolent mayor']].map(r => ({ id: y[0] + '-' + r[0], name: y[1] + ', ' + r[1], cell: { system: y[0], ruler: r[0] }, on: ['leaving'], set: { system: y[0], ruler: r[0], people: 'ordinary', sight: 'reports' } })))),
  outcomes: [{ id: 'left', name: 'Left the village', plain: 'how many people have left', sesoi: 1, range: [0, 8] }, { id: 'closed', name: 'Road closed', plain: 'the percentage of seasons in which the road was closed', sesoi: 10, range: [0, 100] }, { id: 'life', name: 'Wellbeing', plain: 'the average of those who stay, from 0 to 100', sesoi: 5, range: [0, 100] }],
  guesses: [
    { id: 'more-leave', plain: 'With a selfish mayor, more people leave under socialism than in the free market.', why: 'A bad mayor does more damage there, so there is more to get away from.', outcome: 'left', test: { type: 'paired', at: { ruler: 'greedy' }, a: { system: 'market' }, b: { system: 'plan' } }, direction: 'up', yes: 'People vote with their feet.', no: 'They stay, or the road gets closed before they can go.' },
    { id: 'wall', plain: 'A selfish mayor closes the road more often under socialism than in the free market.', why: 'Every worker who leaves means less in the storehouse, and so less to steal.', outcome: 'closed', test: { type: 'paired', at: { ruler: 'greedy' }, a: { system: 'market' }, b: { system: 'plan' } }, direction: 'up', yes: 'It takes both the system and the ruler to end up with a wall.', no: 'The mayor never bothers to close it, or closes it in both systems.' }
  ],
  pilot: [1, 2], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
