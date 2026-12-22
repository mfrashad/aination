/* Ideas: anybody can spend their free evenings on a better way of working. What an idea earns you depends on the system. */
'use strict';
const Kit = require('../../kit/kit.js'), { N } = require('../numbers.js');
const plan = S => S.set.system === 'plan';
module.exports = {
  id: 'inventing', name: 'Inventing', plain: 'Free evenings can go into a better tool. It works about one time in four.',
  setup(S) { S.v.ideas = 0; S.v.toReward = []; },
  rules: S => ['You can use your free evenings to work on a better tool. It costs you 2 points of rest and works about 1 time in 4. A good idea makes one place 6% better at what it does, for good. ' +
    (plan(S) ? 'The mayor decides whether the inventor gets a bigger share for four seasons.' : 'The inventor gets a tenth of what that place sells for four seasons.')],
  tell: (S, p) => p.role === 'mayor' && S.v.toReward.length ? ['New ideas last season came from ' + S.v.toReward.map(id => S.people[id].name).join(' and ') + '.'] : p.bonus > 0 ? ['You get a bigger share for your idea, for ' + p.bonus + ' more seasons.'] : [],
  evening: (S, p) => p.role === 'worker' ? [{ id: 'invent', text: 'Work on a better tool' }] : [],
  ask: (S, p) => p.role === 'mayor' && plan(S) && S.v.toReward.length ? [{ id: 'reward', text: 'What do the inventors get?', def: 'thanks', options: [{ id: 'thanks', text: 'A thank-you' }, { id: 'share', text: 'Half as much again as the others, for four seasons' }] }] : [],
  do: {
    choose(S) { if (Kit.answer(S, S.people.mayor, 'reward') === 'share') S.v.toReward.forEach(id => { S.people[id].bonus = 4; Kit.event(S, 'reward', id, S.people[id].name + ' gets a bigger share for a good idea.'); }); S.v.toReward = []; },
    happen(S) {
      const r = S.rand('idea|' + S.season); S.v.tried = 0;
      Kit.here(S).forEach(p => {
        const luck = r(); if (Kit.answer(S, p, 'evening') !== 'invent') return;
        p.inventing = true; S.v.tried++; if (luck >= N.invent.chance || !p.lastWork) return;
        const pl = S.v.places[p.lastWork.at]; pl.tools *= 1 + N.invent.gain; S.v.ideas++; if (plan(S)) S.v.toReward.push(p.id); else pl.royalty = { who: p.id, left: 4 };
        Kit.event(S, 'idea', p.id, p.name + ' has a good idea. ' + pl.name.replace(/^./, c => c.toUpperCase()) + ' now makes 6% more.'); Kit.remember(p, S, 'your idea made ' + pl.name + ' better.');
      });
    }
  },
  count: S => ({ ideas: S.v.ideas, tried: S.v.tried || 0 })
};
