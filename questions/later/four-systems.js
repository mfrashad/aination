/* The two systems in the middle: a welfare state, and firms owned by the people who work there. */
'use strict';
const SYS = [['market', 'Free market'], ['welfare', 'Welfare state'], ['coop', 'Co-ops'], ['plan', 'Socialism']], STEPS = [['real', 'realistic', { ruler: 'greedy', people: 'ordinary', sight: 'reports' }], ['ideal', 'ideal', { ruler: 'kind', people: 'kind', sight: 'everything' }]];
module.exports = {
  id: 'four-systems', world: 'village', title: 'What about welfare states and co-ops?',
  ask: 'Are people better off with higher taxes that get redistributed, or with worker-owned businesses, than under either extreme?',
  why: 'Almost no country is purely capitalist or purely socialist. A welfare state is a free market with higher taxes that go towards supporting people. A co-op is a business owned by the people who work there.',
  seasons: 16, needs: ['human-check'],
  versions: [].concat(...STEPS.map(s => SYS.map(y => ({ id: y[0] + '-' + s[0], name: y[1] + ', ' + s[1], cell: { system: y[0], step: s[0] }, set: Object.assign({ system: y[0] }, s[2]) })))),
  outcomes: [{ id: 'life', name: 'Wellbeing', plain: 'the village average, from 0 to 100', sesoi: 5, range: [0, 100] }, { id: 'worst', name: 'The worst-off', plain: 'the average wellbeing of the three worst-off people', sesoi: 5, range: [0, 100] }, { id: 'pie', name: 'The pie', plain: 'food and clothes produced per person', sesoi: 0.3, range: [0, 8] }, { id: 'gap', name: 'The gap', plain: 'the average wellbeing of the three best-off people minus that of the three worst-off', sesoi: 5, range: [0, 100] }],
  guesses: [
    { id: 'coop-worst', plain: 'In the realistic version, the worst-off do better with co-ops than in the free market.', why: 'No owner is keeping the profit, so there is more for the workers to split.', outcome: 'worst', test: { type: 'paired', at: { step: 'real' }, a: { system: 'market' }, b: { system: 'coop' } }, direction: 'up', yes: 'Owning your workplace protects the people at the bottom, at least here.', no: 'Splitting the earnings costs about as much as it gains.' },
    { id: 'coop-pie', plain: 'Co-ops produce about as much as the free market.', why: 'You still earn more when your workplace sells more.', outcome: 'pie', test: { type: 'paired', at: { step: 'real' }, a: { system: 'market' }, b: { system: 'coop' } }, direction: 'none', yes: 'Worker ownership does not cost the village any output.', no: 'Splitting the earnings within a business changes how hard people work.' },
    { id: 'welfare-worst', plain: 'The worst-off do better in the welfare state than in the free market, even with a selfish mayor.', why: 'More tax gets redistributed, although there is also more of it to steal.', outcome: 'worst', test: { type: 'paired', at: { step: 'real' }, a: { system: 'market' }, b: { system: 'welfare' } }, direction: 'up', yes: 'Redistribution still works with a corrupt mayor.', no: 'The money meant for the poor ends up with the mayor.' }
  ],
  pilot: [1], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010]
};
