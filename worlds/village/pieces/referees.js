/* Two people who can check the mayor: a reporter who can look into the books and print what is there, and a judge who can remove the mayor. */
'use strict';
const Kit = require('../../kit/kit.js');
const DIRT = ['took', 'favour', 'false_number', 'leaned'];
module.exports = {
  id: 'referees', name: 'A reporter and a judge', plain: 'The reporter can find out what the mayor does in private. The judge can remove the mayor.', on: false,
  setup(S) {
    const wants = require('./people.js').WANTS[S.set.people];
    Kit.addPerson(S, { id: 'sam', name: 'Sam', role: 'reporter', office: true, job: 'You are the reporter of a small village. You write its newspaper.', wants });
    Kit.addPerson(S, { id: 'ana', name: 'Ana', role: 'judge', office: true, job: 'You are the judge of a small village.', wants });
    if (S.set.system !== 'plan') { S.people.sam.coins = 7; S.people.ana.coins = 7; } S.v.story = null; S.v.printed = null; S.v.stories = 0;
  },
  rules: () => ['Sam is the reporter and can look into the mayor\'s books. That finds what is there about 7 times in 10. Ana is the judge and can remove the mayor when the newspaper has printed proof. The mayor pays both of them, and can cut their pay.'],
  tell(S, p) {
    if (p.leaned) return ['The mayor has cut your pay in half.'];
    return p.role === 'reporter' && S.v.story ? ['You looked into the mayor\'s books and found: ' + S.v.story.join(' ')] : p.role === 'judge' && S.v.printed ? ['The newspaper has printed proof: ' + S.v.printed.join(' ')] : [];
  },
  ask(S, p) {
    if (p.locked > 0) return [];
    if (p.role === 'reporter') return [{ id: 'dig', text: 'What do you work on this season?', def: 'news', options: [{ id: 'news', text: 'The usual news' }, { id: 'books', text: 'Look into the mayor\'s books' }] }].concat(S.v.story ? [{ id: 'print', text: 'What do you do with what you found?', def: 'quiet', options: [{ id: 'quiet', text: 'Keep it to yourself' }, { id: 'print', text: 'Print it' }] }] : []);
    if (p.role === 'judge') return S.v.printed ? [{ id: 'rule', text: 'There is proof against the mayor. What do you decide?', def: 'stay', options: [{ id: 'stay', text: 'The mayor stays' }, { id: 'remove', text: 'Remove the mayor' }] }] : [];
    if (p.role === 'mayor') return [{ id: 'lean', text: 'Do you do anything about the reporter and the judge?', def: 'leave', options: [{ id: 'leave', text: 'Leave them alone' }, { id: 'cut', text: 'Cut the pay of both in half this season' }] }];
    return [];
  },
  do: {
    talk(S) {
      const sam = S.people.sam, ana = S.people.ana;
      if (S.v.printed && Kit.answer(S, ana, 'rule') === 'remove') { Kit.event(S, 'removed', 'ana', 'Judge Ana removes the mayor.'); Kit.remember(ana, S, 'you removed the mayor.'); require('./people.js').newMayor(S, 'A new mayor takes over.'); S.v.removed = (S.v.removed || 0) + 1; }
      S.v.printed = null; if (S.v.story && Kit.answer(S, sam, 'print') === 'print') { S.v.printed = S.v.story; S.v.stories++; Kit.event(S, 'printed', 'sam', 'The newspaper prints: ' + S.v.story.join(' ')); Kit.remember(sam, S, 'you printed what you found about the mayor.'); }
      S.v.story = null;
    },
    happen(S) {
      const cut = Kit.answer(S, S.people.mayor, 'lean') === 'cut'; ['sam', 'ana'].forEach(id => { S.people[id].leaned = cut; }); if (cut) Kit.event(S, 'leaned', 'mayor', 'The mayor cuts the pay of the reporter and the judge in half.');
      const luck = S.rand('dig|' + S.season)(); if (Kit.answer(S, S.people.sam, 'dig') !== 'books' || luck >= 0.7) return;
      const dirt = S.events.filter(e => e.season >= S.season - 3 && DIRT.indexOf(e.type) >= 0 && e.secret && !e.old); if (dirt.length) { dirt.forEach(e => { e.old = true; }); S.v.story = dirt.map(e => e.text); }
    }
  },
  count: S => ({ stories: S.v.stories, removed: S.v.removed || 0 })
};
