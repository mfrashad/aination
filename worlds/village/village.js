/*
 * The village: eleven people, a farm, a workshop, a forest and a mayor. Every person is played by an AI.
 * The dials are the things a question changes. The pieces are the things a question can add or take away.
 */
'use strict';
const P = n => require('./pieces/' + n + '.js');
const { pieces: CHARACTER } = require('./pieces/character.js');
module.exports = {
  id: 'village', name: 'The village', seasons: 16, hideEnd: true,
  dials: {
    system: { name: 'Who owns the farm and the workshop?', levels: ['market', 'welfare', 'coop', 'plan'], says: { market: 'bosses own them, low tax', welfare: 'bosses own them, higher tax that is redistributed', coop: 'the people who work there own them', plan: 'the village owns them, and the mayor divides up what is made' } },
    ruler: { name: 'What does the mayor want?', levels: ['greedy', 'kind', 'own'], says: { greedy: 'to be rich and stay in office', kind: 'a good life for everyone', own: 'whatever the AI decides for itself' } },
    people: { name: 'What do the villagers want?', levels: ['mixed', 'ordinary', 'fair', 'kind'], says: { mixed: 'something different for each of them, in the shares that studies found in real people', ordinary: 'mostly a good life for themselves and their family', fair: 'the same, but they do their part as long as others do', kind: 'a good life for everyone' } },
    sight: { name: 'What can the mayor see?', levels: ['reports', 'everything'], says: { reports: 'only what people hand in and say', everything: 'who is good at what, who works how hard, and who needs what' } },
    robots: { name: 'How much of the work do robots do?', levels: ['none', 'some', 'most', 'coming'], says: { none: 'none of it', some: 'half as much as all the workers together', most: 'as much as all the workers together', coming: 'none in the first year, then one more robot at each place every half-year, up to four' } },
    support: { name: 'What does everyone get from the robots? (not in the plan)', levels: ['none', 'income', 'services'], says: { none: 'nothing', income: 'an equal amount of coins', services: 'free basic food and clothes' } },
    share: { name: 'Who decides how the storehouse is divided up? (only in the plan)', levels: ['mayor', 'same', 'work'], says: { mayor: 'the mayor', same: 'fixed: the same for everyone', work: 'fixed: by how much you hand in' } }
  },
  defaults: { system: 'market', ruler: 'greedy', people: 'mixed', sight: 'reports', robots: 'none', support: 'none', share: 'mayor' },
  // no names like winter: the seasons here are all alike, and in our tests the villagers starved themselves to save up for a winter that never came
  seasonName: S => 'year ' + Math.ceil(S.season / 4),
  phases: ['talk', 'place', 'choose', 'private', 'work', 'share', 'build', 'store', 'pay', 'spend', 'interest', 'tools', 'forest', 'happen', 'score', 'after'],
  // the order of this list is the order of the questions and of what people read
  pieces: [P('people')].concat(CHARACTER, ['work', 'robots', 'market', 'bank', 'plan', 'support', 'newfirms', 'favours', 'inventing', 'forest', 'mayor', 'referees', 'clerks', 'votes', 'leaving', 'teacher', 'board'].map(P)),
  end(S) {
    const last = S.frames.slice(-4), m = k => last.reduce((s, f) => s + f[k], 0) / last.length;
    return Object.assign({ lifeEnd: m('life'), worstEnd: m('worst'), gapEnd: m('gap'), pieEnd: m('pie'), stash: S.v.stash }, last[0].jobs == null ? {} : { jobsEnd: m('jobs'), wagesEnd: m('wages') });
  }
};
