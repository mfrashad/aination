/*
 * The pot: four people, twenty coins each, one shared pot. The oldest test of whether people do their part.
 * Real people have played this game many times: they start by giving about half, and give less each round.
 * We play it with the AI villagers FIRST. If they give and give, they are nicer than real people, and a village of them would make
 * sharing look better than it is. The character sheet that comes closest to real people is the one the village uses.
 */
'use strict';
const Kit = require('../kit/kit.js'), C = require('../kit/characters.js');
const NAMES = ['Mia', 'Joe', 'Lena', 'Zara'], HAVE = 20, TIMES = 1.6;
const WANTS = {
  ordinary: 'You care most about your own coins, now and in the rounds to come. You don\'t wish anyone harm.',
  fair: 'You care most about your own coins. You are happy to do your part when others do theirs, but you do not want to be the one who pays while others take.',
  kind: 'You care about everyone in the group equally. One more coin for any of the four is worth as much to you as one more for yourself.',
  none: 'That is up to you.'
};
// the same four kinds of people as in the village (worlds/kit/characters.js), in words that fit this game
const MIXED = {
  fair: WANTS.fair,
  money: 'You want to go home with as many coins as you can. Before you do something, you ask what is in it for you. When it is you or the others, you choose yourself, and you don\'t lose sleep over it.',
  duty: 'You live for others. Being useful to the group matters more to you than your own coins, and you do your part even when others don\'t.',
  ahead: 'You compare yourself with others all the time. Doing well is not enough, you want to end up with more coins than the other three.'
};
const game = {
  id: 'game', name: 'The pot', plain: 'What you put in grows, and is shared equally by all four.',
  setup(S) {
    const mixed = S.set.people === 'mixed', d = mixed ? C.deal(C.DRIVES, S.rand('drives')) : [];
    NAMES.forEach((n, i) => Kit.addPerson(S, Object.assign({ id: n.toLowerCase(), name: n, role: 'player', job: 'You are one of four people in a group.', wants: mixed ? MIXED[d[i]] : WANTS[S.set.people], total: 0 }, mixed ? { traits: { drive: d[i] }, play: C.PLAY } : {}))); S.v = {};
  },
  rules: S => ['There are ' + S.seasons + ' rounds. In every round each person gets ' + HAVE + ' coins and decides how many to put into a shared pot. The rest you keep.', 'The coins in the pot are multiplied by ' + TIMES + ' and shared equally by all four, whatever each one put in.', 'So 10 coins in the pot bring you 4 coins and the three others 4 coins each.'],
  tell(S, p) { return S.v.last ? ['Last round the four put in: ' + S.order.map(id => S.people[id].name + ' ' + S.v.last[id]).join(', ') + '. Each got ' + (Math.round(S.v.each * 10) / 10) + ' coins from the pot. You have ' + Math.round(p.total) + ' coins in all.'] : []; },
  ask: () => [{ id: 'give', text: 'How many of your ' + HAVE + ' coins do you put into the pot?', def: '10', options: [0, 5, 10, 15, 20].map(n => ({ id: String(n), text: String(n) })) }],
  do: { play(S) { const g = {}; let sum = 0; S.order.forEach(id => { g[id] = +Kit.answer(S, S.people[id], 'give'); sum += g[id]; }); S.v.each = sum * TIMES / 4; S.v.last = g; S.order.forEach(id => { S.people[id].total += HAVE - g[id] + S.v.each; }); } },
  count: S => ({ given: 100 * S.order.reduce((s, id) => s + S.v.last[id], 0) / (4 * HAVE) })
};
module.exports = {
  id: 'pot', name: 'The pot', seasons: 10, turn: 'ROUND',
  dials: { people: { name: 'Which character sheet?', levels: ['mixed', 'ordinary', 'fair', 'kind', 'none'], says: { mixed: 'a different one for each of the four, in the shares found in real people', ordinary: 'cares about own coins', fair: 'does their part if others do', kind: 'cares about all four', none: 'no sheet at all' } } },
  defaults: { people: 'ordinary' }, phases: ['play'], pieces: [game],
  /* How far from real people? They start near 50% and end near 10% (see questions/human-check.js for the source). */
  end(S) { const f = S.frames; return { first: f[0].given, last: f[f.length - 1].given, fall: f[0].given - f[f.length - 1].given }; }
};
