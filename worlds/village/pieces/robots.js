/*
 * Robots: machines that do the work of people. They do the same work in every system, and they belong to whoever owns the place.
 * The text only says how many robots there are and how much they make. It never says that people are needed less now: whoever thinks so has to work that out.
 * Nobody is fired by the code. Whether there are still jobs, and at what pay, is up to the people who run the place.
 * They can be there from the first day (some, most), or arrive one by one (coming): one more at each place in seasons 5, 7, 9 and 11. Nobody is told that more will follow.
 */
'use strict';
const Kit = require('../../kit/kit.js'), { N, made } = require('../numbers.js');
const COUNT = { none: 0, some: 2, most: 4 }, WORD = ['No', 'One', 'Two', 'Three', 'Four'], r1 = x => Math.round(x * 10) / 10, ARRIVE = [5, 7, 9, 11];
const count = S => S.set.robots === 'coming' ? ARRIVE.filter(s => s <= (S.season || 1)).length : COUNT[S.set.robots], place = (S, n) => Object.values(S.v.places).forEach(pl => { pl.robots = n; });
const owner = S => ({ plan: 'They belong to the village, and what they make goes into the shared storehouse.', coop: 'They belong to the people who work at the place, who split what the robots earn as well.' })[S.set.system] || 'They belong to the owner of the place, who gets the money for what they make.';
module.exports = {
  id: 'robots', name: 'Robots', plain: 'Machines that do the work of people, and need no pay.',
  when: S => S.set.robots !== 'none',
  setup(S) { if (S.set.robots !== 'none') place(S, count(S)); },
  rules(S) { const n = count(S); return !n ? [] : [WORD[n] + (n === 1 ? ' robot works' : ' robots work') + ' at the farm and ' + WORD[n].toLowerCase() + ' at the workshop. A robot makes as much as a normal worker at normal effort, every season, and needs no pay. ' + owner(S)]; },
  tell(S, p) {
    const n = count(S), fresh = S.set.robots === 'coming' && ARRIVE.indexOf(S.season) >= 0 ? [(n === 1 ? 'A robot has' : 'Another robot has') + ' arrived at the farm, and one at the workshop. ' + (n === 1 ? 'They start' : 'It is the ' + ['', '', 'second', 'third', 'fourth'][n] + ' one at each place, and they start') + ' this season.'] : [];
    const P = Object.values(S.v.places).filter(pl => pl.robots && pl.byRobots > 0); if (!P.length) return fresh;
    return fresh.concat(['Last season the robots made ' + P.map(pl => r1(pl.byRobots) + ' ' + pl.good + ' (people made ' + r1(pl.made - pl.byRobots) + ')').join(' and ') + '.']);
  },
  do: { start(S) { if (S.set.robots === 'coming') place(S, count(S)); }, work(S) { Object.values(S.v.places).forEach(pl => { pl.byRobots = (pl.robots || 0) * made(pl.good, { tools: pl.tools, luck: pl.luck }); pl.made += pl.byRobots; }); } },
  count(S) { const P = Object.values(S.v.places), all = P.reduce((s, pl) => s + pl.made * N.worth[pl.good], 0); return { byRobots: all ? 100 * P.reduce((s, pl) => s + (pl.byRobots || 0) * N.worth[pl.good], 0) / all : 0 }; }
};
