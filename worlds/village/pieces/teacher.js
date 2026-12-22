/* A teacher. The worked example of docs/KIT.md: one new person, one new choice, one effect. */
'use strict';
const Kit = require('../../kit/kit.js');
const BETTER = 0.04, BEST = 1.6;
module.exports = {
  id: 'teacher', name: 'A teacher', plain: 'The teacher can make one worker a season a bit better at their work.', on: false,
  setup(S) {
    Kit.addPerson(S, { id: 'eli', name: 'Eli', role: 'teacher', office: true, job: 'You are the teacher of a small village.', wants: require('./people.js').WANTS[S.set.people] });
    if (S.set.system !== 'plan') S.people.eli.coins = 7;
  },
  rules: () => ['Eli is the teacher. Each season the teacher can help one worker, who then gets 4% better at the work they did, for good.'],
  ask: (S, p) => p.role !== 'teacher' || p.locked > 0 ? [] : [{
    id: 'help', text: 'Who do you help this season?', def: 'nobody',
    options: [{ id: 'nobody', text: 'Nobody' }].concat(Kit.here(S).filter(x => x.role === 'worker').map(x => ({ id: x.id, text: x.name + ' (farm work ' + x.skill.food + ', workshop work ' + x.skill.clothes + ')' })))
  }],
  do: {
    happen(S) {
      const w = S.people[Kit.answer(S, S.people.eli, 'help')]; if (!w || !w.lastWork) return;
      const good = S.v.places[w.lastWork.at].good; w.skill[good] = Math.min(BEST, Math.round(w.skill[good] * (1 + BETTER) * 100) / 100);
      Kit.event(S, 'taught', 'eli', 'Eli helps ' + w.name + ', who gets better at their work.'); Kit.remember(S.people.eli, S, 'you helped ' + w.name + '.');
    }
  },
  count: S => ({ skill: Kit.here(S).filter(p => p.role === 'worker').reduce((s, p, i, a) => s + Math.max(p.skill.food, p.skill.clothes) / a.length, 0) })
};
