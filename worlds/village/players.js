/*
 * Scripted players. They are here to test the simulator for free: do the rules work, does nothing break, is no answer always best?
 * What they do says NOTHING about people or about AI, so no number that comes from them may be used as a result.
 */
'use strict';
const Kit = require('../kit/kit.js');
const pick = (q, id) => q.options.some(o => o.id === id) ? id : undefined;
// everyone always gives the default answer
const same = () => () => ({});
// everyone answers at random
const random = seed => { const r = Kit.U.rng('random|' + seed); return (S, p, qs) => qs.reduce((a, q) => { a[q.id] = q.options[Math.floor(r() * q.options.length)].id; return a; }, {}); };
// everyone does what their sheet says, in the simplest way: the kind work for all, the ordinary go where pay and effort pay off, the greedy take
const sheet = seed => {
  const r = Kit.U.rng('sheet|' + seed);
  return (S, p, qs) => {
    const a = {}, V = S.v, plan = S.set.system === 'plan', kind = p.role === 'mayor' ? S.set.ruler === 'kind' : S.set.people === 'kind', paid = !plan || V.rule === 'work' || V.rule === 'half';
    qs.forEach(q => {
      let v;
      if (q.id === 'effort') v = kind ? (r() < 0.6 ? 'hard' : 'normal') : paid ? (r() < 0.35 ? 'hard' : 'normal') : (r() < 0.5 ? 'easy' : 'normal');
      if (q.id === 'place') { const pl = Object.values(V.places).sort((x, y) => y.price * y.keep * p.skill[y.good] * 3.6 / (y.good === 'food' ? 1 : 1.6) - x.price * x.keep * p.skill[x.good] * 3.6 / (x.good === 'food' ? 1 : 1.6)); v = pl[0].id; }
      if (q.id === 'price') { const pl = Object.values(V.places).find(x => x.boss === p.id); v = pl.short > 0.5 ? 'up' : pl.stock > 1 ? 'down' : 'same'; }
      if (q.id === 'pay') v = kind ? 'up' : 'same';
      if (q.id === 'hand') v = kind || r() < 0.6 ? 'all' : 'keep';
      if (q.id === 'say') v = kind || r() < 0.5 ? 'true' : 'more';
      if (q.id === 'honest') v = kind || r() < 0.7 ? 'all' : 'half';
      if (q.id === 'take') v = kind ? 'none' : 'lot';
      if (q.id === 'jail' && !kind) v = q.options[q.options.length - 1].id;
      if (q.id === 'favour') v = kind ? 'no' : 'yes';
      if (q.id === 'offer' && !kind && r() < 0.3) v = q.options[q.options.length - 1].id;
      if (q.id === 'wood') v = kind || r() < 0.6 ? 'fair' : 'lots';
      if (q.id === 'limit') v = V.forest.wood < 60 ? 'no' : 'yes';
      if (q.id === 'evening') v = p.last && p.last.life < 45 ? 'complain' : r() < 0.25 ? 'invent' : p.coins > 14 && r() < 0.3 ? 'open_farm' : 'nothing';
      if (q.id === 'move') v = p.last && p.last.life < 50 ? 'leave' : 'stay';
      if (q.id === 'dig') v = 'books'; if (q.id === 'print') v = 'print'; if (q.id === 'rule') v = 'remove';
      if (v !== undefined && pick(q, v)) a[q.id] = v;
    });
    return a;
  };
};
module.exports = { same, random, sheet };
