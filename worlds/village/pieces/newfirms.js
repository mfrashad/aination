/*
 * New firms: any worker can start their own farm or workshop, with their own savings or with a loan from the bank. Only where people own things.
 * Without the loan, a boss who pays badly has nothing to fear: in our first test runs nobody else ever had the 10 coins, so the farm could cut
 * the workers' part from 6 to 2 of every 10 coins and nobody could go anywhere else. The mayor can still sell a ban on new firms (pieces/favours.js).
 * The coins go to the neighbours who help to build it, so they stay in the village.
 */
'use strict';
const Kit = require('../../kit/kit.js'), Bank = require('./bank.js');
const COST = 10, ROOM = 2, extra = S => Object.keys(S.v.places).length - 2, credit = S => S.on.bank ? Bank.free(S) : 0;
const how = (S, p) => p.role !== 'worker' ? '' : p.coins >= COST ? 'savings' : credit(S) >= COST ? 'loan' : '';
module.exports = {
  id: 'newfirms', name: 'New firms', plain: 'With your savings or a loan you can open your own farm or workshop.',
  when: S => S.set.system !== 'plan',
  rules: S => ['Any worker can open a new farm or workshop and run it, with room for more workers. It costs ' + COST + ' coins, which go to the neighbours who help to build it. You pay with your own coins' + (S.on.bank ? ', or with a loan from the bank, which the new place pays back out of what it earns' : '') + '. There is space for two new ones.'],
  tell: S => S.v.noFirms > 0 ? ['The mayor gives no permits for new firms, for ' + S.v.noFirms + ' more season' + (S.v.noFirms > 1 ? 's' : '') + '.'] : [],
  evening: (S, p) => how(S, p) && extra(S) < ROOM && !(S.v.noFirms > 0) && !Object.values(S.v.places).some(pl => pl.boss === p.id) ? ['farm', 'shop'].map(x => ({ id: 'open_' + x, text: 'Open your own ' + (x === 'farm' ? 'farm' : 'workshop') + (how(S, p) === 'loan' ? ', with a loan of ' + COST + ' coins from the bank' : ', for ' + COST + ' of your coins') })) : [],
  do: {
    happen(S) {
      if (S.v.noFirms > 0) S.v.noFirms--;
      Kit.here(S).forEach(p => {
        const a = Kit.answer(S, p, 'evening'), m = /^open_(farm|shop)$/.exec(a || ''), pays = m && how(S, p); if (!pays || extra(S) >= ROOM) return;
        const old = S.v.places[m[1]], id = m[1] + (S.v.places[m[1] + '2'] ? '3' : '2'), what = m[1] === 'farm' ? 'farm' : 'workshop', help = Kit.here(S).filter(x => x !== p); if (pays === 'savings') p.coins -= COST; help.forEach(x => { x.coins += COST / help.length; });
        S.v.places[id] = { id, name: p.name + '\'s ' + what, good: old.good, boss: p.id, tools: 0.9, price: old.price, keep: old.keep, jobs: 2, stock: 0, made: 0, team: [], short: 0, loan: pays === 'loan' ? COST : 0 };
        Kit.event(S, 'new_firm', p.id, p.name + ' opens a new ' + what + (pays === 'loan' ? ' with a loan from the bank' : '') + '.'); Kit.remember(p, S, 'you opened your own ' + what + '.');
      });
    }
  },
  count: S => ({ firms: Object.keys(S.v.places).length })
};
