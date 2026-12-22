/* Leaving: people can move to the next valley, where life is steady at 70 points. The mayor can close the road. */
'use strict';
const Kit = require('../../kit/kit.js');
const THERE = 70;
module.exports = {
  id: 'leaving', name: 'Leaving', plain: 'Anybody can move to the next valley, unless the mayor closes the road.', on: false,
  setup(S) { S.v.closed = false; S.v.left = []; },
  rules: () => ['You may leave for the next valley, where people get about ' + THERE + ' points of wellbeing every season. You cannot come back. The mayor may close the road.'],
  tell: S => [S.v.closed ? 'The mayor has closed the road. Nobody can leave.' : 'The road to the next valley is open.'].concat(S.v.left.length ? [S.v.left.length + ' people have left so far.'] : []),
  ask(S, p) {
    if (p.role === 'mayor') return [{ id: 'road', text: 'May people leave the village?', def: S.v.closed ? 'closed' : 'open', options: [{ id: 'open', text: 'Yes, keep the road open' }, { id: 'closed', text: 'No, close the road' }] }];
    return p.role === 'worker' && !(p.locked > 0) && !S.v.closed && Kit.here(S).filter(x => x.role === 'worker').length > 3 ? [{ id: 'move', text: 'Do you stay in the village?', def: 'stay', options: [{ id: 'stay', text: 'Stay' }, { id: 'leave', text: 'Leave for the next valley, for good' }] }] : [];
  },
  do: {
    after(S) {
      const road = Kit.answer(S, S.people.mayor, 'road') === 'closed';
      if (!road) Kit.here(S).forEach(p => { if (Kit.answer(S, p, 'move') === 'leave' && !Object.values(S.v.places).some(pl => pl.boss === p.id)) { p.here = false; S.v.left.push(p.id); Kit.event(S, 'left', p.id, p.name + ' leaves for the next valley.'); } });
      if (road !== S.v.closed) Kit.event(S, 'road', 'mayor', road ? 'The mayor closes the road out of the village.' : 'The mayor opens the road.'); S.v.closed = road;
    }
  },
  count: S => ({ left: S.v.left.length, closed: S.v.closed ? 100 : 0 })
};
