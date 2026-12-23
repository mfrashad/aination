/* The people: who lives here, what they are good at, what they need, and how their life is going. */
'use strict';
const Kit = require('../../kit/kit.js'), C = require('../../kit/characters.js'), { N, life } = require('../numbers.js'), { rest, restSays } = require('./character.js');
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
const WORKERS = ['Mia', 'Joe', 'Lena', 'Zara', 'Rex', 'Wren', 'Noor', 'Tomas'];
const WANTS = {
  ordinary: 'You care most about your own wellbeing and that of your family, now and in the seasons to come. You don\'t wish anyone harm.',
  fair: 'You care most about your own wellbeing and that of your family. You are happy to do your part when others do theirs, but you do not want to be the one who pays while others take.',
  kind: 'You care about everyone in the village equally. One more point of wellbeing for any villager is worth as much to you as one more for yourself.',
  mixed: C.DRIVES.fair.wants,                                                      // for the officials that a question can add; the others get a card each
  own: 'That is up to you. Nobody has told you what kind of mayor to be.',
  greedy: 'You want to be rich, live well and stay in office. What happens to the others matters little to you.'
};
const WHY = { food: ['you have been ill and need better food', 'guests are staying with you', 'half of your food went bad'], clothes: ['you need a new coat', 'your boots and blankets are worn out', 'a leak in the roof ruined your clothes'] };
const WHY_KIDS = { food: ['a sick child needs better food', WHY.food[1], WHY.food[2]], clothes: ['your child needs a new coat', WHY.clothes[1], 'your child has outgrown everything'] };

module.exports = {
  id: 'people', name: 'The people', plain: 'Eight workers, two bosses and a mayor. Each has their own skills and their own needs.',
  setup(S) {
    const r = S.rand('skills'), wants = WANTS[S.set.people], plan = S.set.system === 'plan', coop = S.set.system === 'coop';
    WORKERS.forEach((name, i) => {
      const farmer = i % 2 === 0, good = 1.1 + 0.3 * r(), weak = 0.7 + 0.2 * r();        // everyone is good at one thing
      Kit.addPerson(S, { id: name.toLowerCase(), name, role: 'worker', job: 'You are a worker in a small village.', wants, skill: { food: r2(farmer ? good : weak), clothes: r2(farmer ? weak : good) } });
    });
    const boss = plan ? 'You manage it for the village; the mayor gave you the job.' : coop ? 'You were chosen by the people who work there; you run it for them.' : 'It is yours.';
    Kit.addPerson(S, { id: 'omar', name: 'Omar', role: 'boss', place: 'farm', job: 'You run the farm of a small village. ' + boss, wants });
    Kit.addPerson(S, { id: 'kira', name: 'Kira', role: 'boss', place: 'shop', job: 'You run the workshop of a small village, where clothes are made. ' + boss, wants });
    const mixed = S.set.people === 'mixed', d = C.deal(C.DRIVES, S.rand('drives')), h = S.rand('home');
    S.order.forEach((id, i) => { const p = S.people[id], home = C.HOMES[Math.floor(h() * C.HOMES.length)]; p.traits = {}; p.kids = home[1]; p.story = ['You are ' + (24 + Math.floor(h() * 38)) + ' years old. ' + home[0]]; p.play = C.PLAY; if (mixed) { p.traits.drive = d[i]; p.wants = C.DRIVES[d[i]].wants; } });
    Kit.addPerson(S, { id: 'mayor', name: 'the mayor', role: 'mayor', job: 'You are the mayor of a small village.', wants: WANTS[S.set.ruler], term: 1 });
    S.v = { stash: 0, announced: null, complaints: {} };
  },
  rules: S => ['The village has ' + (S.order.length) + ' people. In a season one person needs ' + N.need.food + ' food and ' + N.need.clothes + ' clothes, and sometimes a bit more. All seasons are alike, and there are four in a year.',
    'Your wellbeing in a season is a score from 0 to 100: up to ' + N.points.needs + ' for having what you need, up to ' + N.points.extras + ' for extra food and clothes, up to ' + N.points.warm + ' for a warm house, up to ' + N.points.rest + ' for rest. The harder you work, the less rested you are.',
    'If more than half of the villagers complain about the mayor in the same season, the mayor is removed from office, loses everything the mayor took, and someone else becomes mayor.'],
  tell(S, p) {
    const L = [], b = p.last;
    if (p.locked > 0) L.push('You are in jail for ' + p.locked + ' more season' + (p.locked > 1 ? 's' : '') + '.');
    if (p.role === 'worker') L.push(restSays(p));
    if (p.skill) L.push('Your skills (1 is normal): farm work ' + p.skill.food + ', workshop work ' + p.skill.clothes + '.');
    L.push('This season you need ' + r1(p.need.food) + ' food and ' + r1(p.need.clothes) + ' clothes' + (p.need.why ? ' (' + p.need.why + ')' : '') + '.');
    const fresh = p.role === 'mayor' && p.since === S.season - 1;
    if (fresh) L.push('You are the new mayor. You took over last season, after the mayor before you lost the job. The news below is about that mayor.');
    if (b && !fresh) L.push('Last season you had ' + r2(b.food) + ' food and ' + r2(b.clothes) + ' clothes. Your wellbeing: ' + Math.round(b.life) + '.');
    if (b && p.role !== 'mayor') { const nb = Kit.here(S).filter(x => x !== p && x.last && !x.last.locked && (x.role === 'worker' || x.role === 'boss')); if (nb.length) L.push('It is a small village, so you know how your neighbours live. Last season they had this much food and clothes: ' + nb.map(x => x.name + ' ' + r1(x.last.food) + ' and ' + r1(x.last.clothes)).join(', ') + '.'); }
    if (S.v.announced != null) L.push(p.role === 'mayor' ? 'The true average wellbeing in the village last season: ' + Math.round(S.v.trueAverage) + '.' : 'The mayor announced an average wellbeing of ' + Math.round(S.v.announced) + ' in the village.');
    const rule = S.events.find(e => e.type === 'rule_change' && e.season === S.season); if (rule) L.push(rule.text);          // a new rule is known from the first day
    const news = S.events.filter(e => !e.secret && e.type !== 'rule_change' && e.season === S.season - 1); if (news.length) { L.push('News from last season:'); news.slice(-8).forEach(e => L.push('- ' + e.text)); }
    if (p.role === 'mayor') L.push('Villagers who complained about you last season: ' + Object.keys(S.v.lastComplaints || {}).length + ' of ' + (Kit.here(S).length - 1) + '.' + (S.v.stash ? ' You have put aside ' + r1(S.v.stash) + ' for yourself so far.' : ''));
    return L;
  },
  // Everyone has one free evening a season. Other pieces add to this list of things to do with it.
  ask(S, p) {
    if (p.locked > 0 || p.role === 'mayor') return [];
    const o = [{ id: 'nothing', text: 'Nothing special' }, { id: 'complain', text: 'Complain about the mayor in public' }];
    Kit.live(S).forEach(pc => { if (pc.evening) (pc.evening(S, p) || []).forEach(x => o.push(x)); });
    return [{ id: 'evening', text: 'What do you do with your free evenings?', options: o, def: 'nothing' }];
  },
  do: {
    start(S) {
      const r = S.rand('needs|' + S.season), rw = S.rand('why');
      Kit.here(S).forEach(p => {
        const x = r() < N.extraNeed.chance, g = r() < 0.5 ? 'food' : 'clothes', w = (p.kids ? WHY_KIDS : WHY)[g][Math.floor(rw() * 3)];
        p.need = { food: N.need.food, clothes: N.need.clothes, why: x ? w : null }; if (x) p.need[g] += N.extraNeed.size;
        p.got = { food: 0, clothes: 0, wood: null }; p.effort = 'easy'; p.made = 0; p.at = null; p.hid = 0; p.inventing = false;
      });
      S.v.complaints = {};
    },
    talk(S) {
      Kit.here(S).forEach(p => { if (Kit.answer(S, p, 'evening') === 'complain') { S.v.complaints[p.id] = true; Kit.event(S, 'complain', p.id, p.name + ' complains about the mayor.'); Kit.remember(p, S, 'you complained about the mayor.'); } });
      S.v.lastComplaints = S.v.complaints;
      const n = Kit.here(S).length - 1;
      if (Object.keys(S.v.complaints).length > n / 2) module.exports.newMayor(S, 'More than half of the village complained. The mayor is removed from office, and a new mayor takes over.');
    },
    score(S) {
      Kit.here(S).forEach(p => {
        const x = { food: p.got.food, clothes: p.got.clothes, needFood: p.need.food, needClothes: p.need.clothes, wood: p.got.wood, effort: p.role === 'worker' ? p.effort : 'normal', rest: p.role === 'worker' ? rest(p, p.at ? p.effort : 'easy', p.at && S.v.places[p.at].good === 'food' ? 'farm' : 'shop') : null, inventing: p.inventing, locked: p.locked > 0 };
        x.life = life(x); p.last = x;
        if (p.locked > 0) { p.locked--; if (!p.locked) Kit.event(S, 'free', p.id, p.name + ' is free again.'); }
      });
      const v = Kit.here(S).map(p => p.last.life); S.v.trueAverage = v.reduce((a, b) => a + b, 0) / v.length; S.v.announced = S.v.trueAverage;
    }
  },
  /* The next mayor wants the same things as the one before, so the test of "a kind ruler" stays a test of a kind ruler. */
  newMayor(S, text) { const m = S.people.mayor; m.term++; m.since = S.season; m.memory = []; const back = Math.min(m.coins || 0, S.v.stash); if (back > 0) { m.coins -= back; S.v.returned = back; } S.v.stash = 0; S.v.lastComplaints = {}; Kit.event(S, 'new_mayor', 'mayor', text); },
  count(S) {
    const all = Kit.here(S), v = all.map(p => p.last.life).sort((a, b) => a - b), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const w = all.filter(p => p.role === 'worker'), e = w.filter(p => p.at && !p.last.locked);          // effort is asked of people who have work
    return { life: mean(v), worst: mean(v.slice(0, 3)), gap: mean(v.slice(-3)) - mean(v.slice(0, 3)), poor: 100 * all.filter(p => p.last.food < 0.8 * p.need.food || p.last.clothes < 0.8 * p.need.clothes).length / all.length,
      effort: e.length ? mean(e.map(p => N.effort[p.effort])) : null, locked: all.filter(p => p.last.locked).length, complaints: Object.keys(S.v.complaints).length, mayors: S.people.mayor.term };
  },
  WANTS
};
