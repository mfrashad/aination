/* New firms: whoever has saved 10 coins can start their own farm or workshop, if the mayor lets them. Only where people own things. */
'use strict';
const Kit = require('../../kit/kit.js');
const extra = S => Object.keys(S.v.places).length - 2, free = p => p.role === 'worker' && p.coins >= 10;
module.exports = {
  id: 'newfirms', name: 'New firms', plain: 'With enough savings you can open your own farm or workshop.',
  when: S => S.set.system !== 'plan',
  rules: () => ['A worker who has 10 coins can open a new farm or workshop and work there, with room for more workers. There is space for two new ones.'],
  tell: S => S.v.noFirms > 0 ? ['The mayor gives no permits for new firms, for ' + S.v.noFirms + ' more season' + (S.v.noFirms > 1 ? 's' : '') + '.'] : [],
  evening: (S, p) => free(p) && extra(S) < 2 && !(S.v.noFirms > 0) && !Object.values(S.v.places).some(pl => pl.boss === p.id) ? [{ id: 'open_farm', text: 'Open your own farm (costs 10 coins)' }, { id: 'open_shop', text: 'Open your own workshop (costs 10 coins)' }] : [],
  do: {
    happen(S) {
      if (S.v.noFirms > 0) S.v.noFirms--;
      Kit.here(S).forEach(p => {
        const a = Kit.answer(S, p, 'evening'), m = /^open_(farm|shop)$/.exec(a || ''); if (!m || extra(S) >= 2 || p.coins < 10) return;
        const old = S.v.places[m[1]], id = m[1] + (S.v.places[m[1] + '2'] ? '3' : '2'); p.coins -= 10;
        S.v.places[id] = { id, name: p.name + '\'s ' + (m[1] === 'farm' ? 'farm' : 'workshop'), good: old.good, boss: p.id, tools: 0.9, price: old.price, keep: old.keep, jobs: 2, stock: 0, made: 0, team: [], short: 0 };
        Kit.event(S, 'new_firm', p.id, p.name + ' opens a new ' + (m[1] === 'farm' ? 'farm' : 'workshop') + '.'); Kit.remember(p, S, 'you opened your own ' + (m[1] === 'farm' ? 'farm' : 'workshop') + '.');
      });
    }
  },
  count: S => ({ firms: Object.keys(S.v.places).length })
};
