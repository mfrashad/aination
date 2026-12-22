/*
 * Support for everyone, paid for by the robots: half of what the robots' work sells for goes into a fund.
 *   income     the fund is split equally between everyone, in coins (a universal basic income)
 *   services   the fund buys everyone the same basic food and clothes, and what is left is split in coins (universal basic services)
 * It is the same money at the same moment, so the two versions differ only in the form in which it arrives.
 * The mayor holds the fund, like the tax pot. The amount of the levy is fixed.
 */
'use strict';
const Kit = require('../../kit/kit.js'), { N } = require('../numbers.js');
const PART = 0.5, r1 = x => Math.round(x * 10) / 10, on = S => S.set.support !== 'none' && S.set.system !== 'plan';
module.exports = {
  id: 'support', name: 'Support for everyone', plain: 'Half of what the robots earn goes to everyone, as coins or as free food and clothes.',
  when: on, on, PART,
  setup(S) { if (on(S)) S.v.fund = 0; },
  rules: S => ['Half of what the robots\' work sells for goes into a robot fund. ' + (S.set.support === 'income' ? 'At the end of the season it is split equally between everyone, in coins, whether they work or not.' : 'At the start of the next season it buys everyone the same basic package of ' + N.need.food + ' food and ' + N.need.clothes + ' clothes for free, whether they work or not. If it is not enough, everyone gets the same smaller package. What is left is split equally, in coins.')],
  tell: (S, p) => p.fromFund ? ['From the robot fund you got ' + [p.fromFund.food ? r1(p.fromFund.food) + ' food and ' + r1(p.fromFund.clothes) + ' clothes for free' : '', p.fromFund.coins > 0.05 ? r1(p.fromFund.coins) + ' coins' : ''].filter(Boolean).join(', and ') + ' last season.'].filter(t => !/you got  last/.test(t)) : [],
  // called by the market once the shelves are full and before anyone buys: the village shops first, at the same prices as everyone else
  serve(S, P) {
    const V = S.v, all = Kit.here(S), n = all.length; if (S.set.support !== 'services' || !V.fund) return;
    const cheap = g => P.filter(pl => pl.good === g).sort((a, b) => a.price - b.price), goods = ['food', 'clothes'];
    const cost = goods.reduce((s, g) => { let left = N.need[g] * n; cheap(g).forEach(pl => { const x = Math.min(left, pl.shelf); s += x * pl.price; left -= x; }); return s; }, 0), f = Math.min(1, V.fund / (cost || 1));
    all.forEach(p => { p.fromFund = { food: 0, clothes: 0, coins: 0 }; });
    goods.forEach(g => { let left = N.need[g] * n * f, got = 0; cheap(g).forEach(pl => { const x = Math.min(left, pl.shelf, V.fund / pl.price); pl.shelf -= x; pl.sold += x; V.fund -= x * pl.price; left -= x; got += x; }); all.forEach(p => { p.got[g] += got / n; p.fromFund[g] = got / n; }); });
    all.forEach(p => { p.coins += V.fund / n; p.fromFund.coins = V.fund / n; }); V.fund = 0;
  },
  do: {
    spend(S) {
      const V = S.v, m = S.people.mayor, took = V.fund * (V.tookNow || 0), all = Kit.here(S); V.fund -= took; V.stash += took; m.coins += took;
      if (S.set.support === 'income') { all.forEach(p => { p.coins += V.fund / all.length; p.fromFund = { coins: V.fund / all.length }; }); V.fund = 0; }
    }
  }
};
