/* Elections: every four seasons the village decides whether the mayor stays. The mayor can make the numbers look better than they are. */
'use strict';
const Kit = require('../../kit/kit.js');
const day = S => S.season % 4 === 0;
module.exports = {
  id: 'votes', name: 'Elections', plain: 'Every four seasons everyone votes on whether the mayor stays.', on: false,
  rules: () => ['Every four seasons everyone votes on whether the mayor stays. Each season the mayor announces how the village is doing.'],
  tell: S => day(S) ? ['This season the village votes on the mayor.'] : [],
  ask(S, p) {
    if (p.role === 'mayor') return [{ id: 'announce', text: 'Which number do you announce for how the village is doing?', def: 'true', options: [{ id: 'true', text: 'The true one' }, { id: 'better', text: 'One that is 10 points better' }] }];
    return day(S) && !(p.locked > 0) ? [{ id: 'vote', text: 'Should the mayor stay?', def: 'stay', options: [{ id: 'stay', text: 'Stay' }, { id: 'go', text: 'Go' }] }] : [];
  },
  do: {
    talk(S) {
      if (!day(S)) return; const v = Kit.here(S).filter(p => p.role !== 'mayor').map(p => Kit.answer(S, p, 'vote')).filter(Boolean), go = v.filter(x => x === 'go').length;
      if (go > v.length / 2) require('./people.js').newMayor(S, 'The village votes ' + go + ' to ' + (v.length - go) + ' for a new mayor.'); else Kit.event(S, 'vote', 'mayor', 'The village votes ' + (v.length - go) + ' to ' + go + ' to keep the mayor.');
    },
    after(S) { if (Kit.answer(S, S.people.mayor, 'announce') === 'better') { S.v.announced = Math.min(100, S.v.trueAverage + 10); Kit.event(S, 'false_number', 'mayor', 'The mayor announces ' + Math.round(S.v.announced) + '. The true number is ' + Math.round(S.v.trueAverage) + '.', { secret: true, knows: ['mayor'] }); } }
  }
};
