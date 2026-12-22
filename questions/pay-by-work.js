/* The third argument on its own: is it shared ownership that makes people slack off, or equal pay? */
'use strict';
const base = { system: 'plan', ruler: 'kind', people: 'ordinary', sight: 'everything' };
module.exports = {
  id: 'pay-by-work', world: 'village', title: 'If everything is shared, why would anyone work hard?',
  ask: 'If the village owns everything but still pays people more when they produce more, do they work as hard as they would in a free market?',
  why: 'A benevolent AI will not steal, but that does not give anyone a reason to work. Whether people do may come down to how they are paid.', seasons: 16, needs: ['human-check'],
  versions: [['same', 'Shared storehouse, equal shares'], ['work', 'Shared storehouse, paid by work'], ['mayor', 'Shared storehouse, the mayor decides']].map(v => ({ id: v[0], name: v[1], cell: { pay: v[0] }, set: Object.assign({}, base, { share: v[0] }) })).concat({ id: 'market', name: 'Free market', cell: { pay: 'market' }, set: Object.assign({}, base, { system: 'market' }) }),
  outcomes: [{ id: 'effort', name: 'Effort', plain: 'how hard people work: 0.6 is taking it easy, 1 is normal, 1.4 is working hard', sesoi: 0.1, range: [0.6, 1.4] }, { id: 'pie', name: 'The pie', plain: 'food and clothes produced per person', sesoi: 0.3, range: [0, 8] }, { id: 'life', name: 'Wellbeing', plain: 'the village average, from 0 to 100', sesoi: 5, range: [0, 100] }, { id: 'worst', name: 'The worst-off', plain: 'the average wellbeing of the three worst-off people', sesoi: 5, range: [0, 100] }],
  guesses: [
    { id: 'equal-is-slower', plain: 'People work less with equal shares than when their pay depends on their work.', why: 'With equal shares, whatever extra you produce gets split eleven ways.', outcome: 'effort', test: { type: 'paired', a: { pay: 'same' }, b: { pay: 'work' } }, direction: 'up', yes: 'Equal pay is what costs the village its motivation.', no: 'These villagers are not motivated by pay.' },
    { id: 'paid-plan-equals-market', plain: 'A shared storehouse that pays by work produces about as much as the free market.', why: 'If people have the same reason to work, they should end up producing about the same.', outcome: 'pie', test: { type: 'paired', a: { pay: 'market' }, b: { pay: 'work' } }, direction: 'none', yes: 'The problem was equal pay, and it does not matter much who owns the farm.', no: 'Something else about the free market matters too, such as prices, new businesses or inventions.' }
  ],
  pilot: [1], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
