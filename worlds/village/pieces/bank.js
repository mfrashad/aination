/*
 * The bank: it lends out what people save. Without it, saved coins lie around while food goes unsold, and nobody can build anything with them.
 * Whoever runs a place may borrow, and so may a worker who wants to open one (pieces/newfirms.js). The coins buy food and clothes that nobody else bought, for the people who build the new tools. So what the savers
 * don't eat today turns into better tools for tomorrow. The loan is paid back out of what the place earns, and the interest goes to the savers.
 * Better tools work exactly as they do under the shared storehouse, where the mayor can put a part of everything that is made into them.
 */
'use strict';
const Kit = require('../../kit/kit.js'), { N } = require('../numbers.js');
const r1 = x => Math.round(x * 10) / 10, INTEREST = 0.05, BACK = 0.1, STEPS = [5, 10], MOST = 0.3;          // a place can turn at most 30% of what it makes into tools, whoever owns it
const saved = S => Kit.here(S).reduce((s, p) => s + Math.max(0, p.coins), 0), lent = S => Object.values(S.v.places).reduce((s, pl) => s + (pl.loan || 0), 0), free = S => Math.max(0, saved(S) - lent(S));
module.exports = {
  id: 'bank', name: 'A bank', plain: 'The bank lends people\'s savings to the farm and the workshop, which can buy better tools with them.',
  when: S => S.set.system !== 'plan',
  rules: () => ['The bank keeps the coins that people don\'t spend, and they can use them whenever they want. Whoever runs a place can borrow from the bank to build better tools. They pay back a tenth of what they owe each season, plus ' + 100 * INTEREST + '% interest, out of what the place earns. The interest goes to everyone with savings, by how much they have saved.'],
  tell(S, p) {
    const mine = Object.values(S.v.places).find(pl => pl.boss === p.id), L = [];
    if (p.interest > 0.05) L.push('Your savings brought you ' + r1(p.interest) + ' coins of interest last season.');
    if (mine) L.push((mine.loan > 0.05 ? 'Your place owes the bank ' + r1(mine.loan) + ' coins.' : 'Your place owes the bank nothing.') + ' The bank has ' + r1(free(S)) + ' coins to lend.');
    return L;
  },
  ask(S, p) {
    const mine = Object.values(S.v.places).find(pl => pl.boss === p.id); if (!mine || p.locked > 0 || free(S) < STEPS[0]) return [];
    return [{ id: 'borrow', text: 'Do you borrow from the bank to build better tools?', def: '0', options: [{ id: '0', text: 'Borrow nothing' }].concat(STEPS.filter(x => x <= free(S)).map(x => ({ id: String(x), text: 'Borrow ' + x + ' coins' + (mine.made ? ' (your tools get up to ' + r1(100 * N.toolGain * Math.min(MOST, x / (mine.made * mine.price))) + '% better, for good)' : '') }))) }];
  },
  do: {
    // after everyone has been shopping: the builders use up what is left on the shelves, so nobody goes without because of them
    build(S) {
      const V = S.v, P = Object.values(V.places); V.lentNow = 0;
      P.forEach(pl => {
        pl.built = 0; let want = Math.min(+Kit.answer(S, S.people[pl.boss], 'borrow') || 0, free(S)); const all = P.reduce((s, x) => s + x.shelf * x.price, 0), size = pl.made * N.worth[pl.good];
        if (!want || all < 0.01 || !size) return; want = Math.min(want, all); const room = Math.max(0, MOST - (pl.aside || 0)) * size; let goods = P.reduce((s, x) => s + want * x.shelf * N.worth[x.good] / all, 0); if (goods > room) { want *= room / goods; goods = room; }
        P.forEach(x => { const n = want * x.shelf / all; x.shelf -= n; x.sold += n; }); pl.built = goods / size; pl.loan = (pl.loan || 0) + want; V.lentNow += want;
      });
    },
    // the interest that the places paid this season (pieces/market.js takes it out of what they earn) goes to the savers
    interest(S) { const V = S.v, all = saved(S), pot = V.interest || 0; Kit.here(S).forEach(p => { p.interest = all ? pot * Math.max(0, p.coins) / all : 0; p.coins += p.interest; }); V.interest = all ? 0 : pot; }
  },
  /* what a place pays the bank this season, never more than it earned */
  bill(S, pl, income) { const owe = pl.loan || 0; if (!owe) return 0; const interest = Math.min(income, owe * INTEREST), back = Math.min(income - interest, owe < 1 ? owe : owe * BACK); pl.loan = owe - back; S.v.interest = (S.v.interest || 0) + interest; return interest + back; },
  count: S => ({ loans: lent(S), saved: saved(S) }),
  lent, free
};
