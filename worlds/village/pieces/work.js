/* Work: the farm and the workshop. How hard you work, how good the tools are, and what comes out. The same in every system. */
'use strict';
const Kit = require('../../kit/kit.js'), { N, made } = require('../numbers.js');
const r1 = x => Math.round(x * 10) / 10;
module.exports = {
  id: 'work', name: 'Farm and workshop', plain: 'The farm makes food. The workshop makes clothes.',
  setup(S) {
    S.v.places = {
      farm: { id: 'farm', name: 'the farm', good: 'food', boss: 'omar', tools: 1, price: 2, keep: 7, jobs: 4, stock: 0 },
      shop: { id: 'shop', name: 'the workshop', good: 'clothes', boss: 'kira', tools: 1, price: 3.2, keep: 7, jobs: 4, stock: 0 }
    };
    S.v.record = {};                                   // who made what where: all that people without other eyes can know about a worker
  },
  rules: S => ['The farm makes food and the workshop makes clothes. A normal worker at normal effort makes about ' + N.base.food + ' food or ' + N.base.clothes + ' clothes in a season. Working hard makes 40% more, taking it easy 40% less. Skill, tools and luck also count. Each place has room for ' + N.room + ' people; extra people add only half. People see how much you make, but not how hard you try' + (S.set.sight === 'everything' && S.set.system === 'plan' ? '. Only the mayor\'s computer sees that.' : '.'),
    'Tools wear out a little each season. If 10% of what a place makes is put into its tools, they get 2% better.'],
  tell(S, p) {
    if (p.role !== 'worker' || !p.lastWork) return [];
    const pl = S.v.places[p.lastWork.at], mates = (pl.team || []).filter(id => id !== p.id && S.people[id].here).map(id => S.people[id]).filter(x => x.lastWork && x.lastWork.at === pl.id);
    return ['Last season you worked at ' + pl.name + ' (' + p.lastWork.effort + ' effort) and made ' + r1(p.lastWork.made) + ' ' + pl.good + '.' + (mates.length ? ' The others there made: ' + mates.map(x => x.name + ' ' + r1(x.lastWork.made)).join(', ') + '.' : '')];
  },
  ask(S, p) {
    if (p.role !== 'worker' || p.locked > 0) return [];
    return [{ id: 'effort', text: 'How hard do you work this season?', def: 'normal', options: [{ id: 'easy', text: 'Take it easy' }, { id: 'normal', text: 'Work at a normal pace' }, { id: 'hard', text: 'Work hard' }] }];
  },
  do: {
    // `place` (market or plan) has put everyone somewhere: p.at. Now nature does its part.
    work(S) {
      const V = S.v; V.luck = {};
      Object.keys(V.places).forEach(id => {
        const pl = V.places[id], r = S.rand('luck|' + pl.good + '|' + S.season), luck = N.luck[0] + (N.luck[1] - N.luck[0]) * r();
        const team = Kit.here(S).filter(p => p.at === id); pl.made = 0; pl.team = team.map(p => p.id); pl.luck = luck;
        team.forEach(p => {
          p.effort = Kit.answer(S, p, 'effort') || 'normal';
          p.made = made(pl.good, { effort: p.effort, skill: p.skill[pl.good], tools: pl.tools, luck, crowd: team.length }); pl.made += p.made;
          const k = p.id + '|' + pl.good, rec = V.record[k] = V.record[k] || { n: 0, sum: 0 }; rec.n++; rec.sum += p.made / (N.base[pl.good] * pl.tools);
          p.lastWork = { at: id, effort: p.effort, made: p.made };
        });
        if (luck < 0.87) Kit.event(S, 'bad_luck', null, pl.good === 'food' ? 'Bad weather: the harvest is poor.' : 'A breakdown: the workshop makes less.');
      });
    },
    // `aside` (0 to 0.2) is set by whoever decides about the place
    tools(S) { Object.values(S.v.places).forEach(pl => { pl.tools = Math.max(0.3, pl.tools * (1 - N.wear) * (1 + N.toolGain * ((pl.aside || 0) + (pl.built || 0)))); }); }
  },
  count(S) {
    const V = S.v, all = Object.values(V.places), w = Kit.here(S).filter(p => p.role === 'worker');
    return { pie: all.reduce((s, pl) => s + pl.made * N.worth[pl.good], 0) / Kit.here(S).length, tools: all.reduce((s, pl) => s + pl.tools, 0) / all.length, jobless: 100 * w.filter(p => !p.at && !p.last.locked).length / (w.length || 1) };
  }
};
