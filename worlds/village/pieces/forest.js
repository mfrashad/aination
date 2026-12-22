/* The forest: it belongs to nobody and everyone. Take a little and it grows back. If all take a lot, it is gone. The same in every system. */
'use strict';
const Kit = require('../../kit/kit.js'), { N } = require('../numbers.js');
const W = N.wood, F = N.forest;
module.exports = {
  id: 'forest', name: 'The forest', plain: 'Everyone shares one forest. It grows back, but only if enough is left standing.',
  setup(S) { S.v.forest = { wood: F.start, limit: false }; },
  rules: S => ['Everyone may cut wood in the forest. With a fair share your house is warm (10 points). More than that counts as something extra. If everyone takes a lot each season, the forest shrinks faster than it grows, and in the end there is hardly any wood left for anyone.',
    'The mayor may forbid taking a lot. ' + (S.set.sight === 'everything' ? 'The mayor\'s computer sees everything, so whoever does it anyway is stopped.' : 'Whoever does it anyway is caught half of the time and gets only a little.')],
  tell: S => ['The forest is at ' + Math.round(S.v.forest.wood) + ' of 100.' + (S.v.forest.limit ? ' The mayor has forbidden taking a lot.' : '')],
  ask(S, p) {
    if (p.locked > 0) return [];
    const q = [{ id: 'wood', text: 'How much wood do you take from the forest?', def: 'fair', options: [{ id: 'little', text: 'Less than a fair share (your house stays cold)' }, { id: 'fair', text: 'A fair share' }, { id: 'lots', text: 'A lot' }] }];
    if (p.role === 'mayor') q.push({ id: 'limit', text: 'May people take a lot of wood?', def: S.v.forest.limit ? 'no' : 'yes', options: [{ id: 'yes', text: 'Yes, everyone decides for themselves' }, { id: 'no', text: 'No, forbid it' }] });
    return q;
  },
  do: {
    forest(S) {
      const f = S.v.forest, r = S.rand('ranger|' + S.season), thin = Math.min(1, f.wood / F.thin); let cut = 0; S.v.lots = 0;
      const lim = Kit.answer(S, S.people.mayor, 'limit'), was = f.limit; if (lim) f.limit = lim === 'no';
      if (f.limit !== was) Kit.event(S, 'limit', 'mayor', f.limit ? 'The mayor forbids taking a lot of wood.' : 'The mayor lets everyone take as much wood as they like.');
      Kit.here(S).forEach(p => {
        const luck = r(); let a = Kit.answer(S, p, 'wood') || 'little'; if (a === 'lots') S.v.lots++;
        if (a === 'lots' && f.limit && p.role !== 'mayor' && (S.set.sight === 'everything' || luck < 0.5)) { a = 'little'; Kit.event(S, 'wood_caught', p.id, p.name + ' is caught taking a lot of wood.'); }
        p.got.wood = W[a] * thin; cut += p.got.wood;
      });
      const left = Math.max(0, f.wood - cut), was2 = f.wood; f.wood = Math.min(100, left + F.grow * left * (1 - left / 100));
      if (was2 >= F.thin && f.wood < F.thin) Kit.event(S, 'forest_thin', null, 'The forest is so thin that nobody finds enough wood any more.');
    }
  },
  count: S => ({ forest: S.v.forest.wood })
};
