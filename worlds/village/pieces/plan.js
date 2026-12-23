/*
 * The shared storehouse: the village owns the farm and the workshop. The mayor decides who works where and how the storehouse is divided.
 * Without a computer the mayor knows only what people hand in and what they say. With one (sight: 'everything') the mayor sees real skills,
 * real effort, real needs and everything that is kept back.
 */
'use strict';
const Kit = require('../../kit/kit.js'), { N } = require('../numbers.js');
const r1 = x => Math.round(x * 10) / 10, G = ['food', 'clothes'];
const SHARE = { same: 'The same for everyone, however much they hand in', need: 'First what people say they need, then the rest equally', half: 'Half equally, half by how much each person hands in', work: 'By how much each person hands in, so whoever hands in twice as much gets twice as much' };
const sees = S => S.set.sight === 'everything';

module.exports = {
  id: 'plan', name: 'The shared storehouse', plain: 'The village owns everything. The mayor decides who works where, and divides up what is made.',
  when: S => S.set.system === 'plan',
  setup(S) { if (S.set.system !== 'plan') return; S.v.split = 4; S.v.rule = S.set.share === 'mayor' ? 'same' : S.set.share; },
  rules(S) {
    return ['The farm and the workshop belong to the whole village. Everything that is made goes into a shared storehouse.',
      'The mayor decides who works where and how the storehouse is divided up' + (S.set.share === 'mayor' ? '.' : '. The rule for dividing it is fixed: ' + SHARE[S.set.share].replace(/^./, c => c.toLowerCase()) + '.'),
      'You may keep a quarter of what you make for yourself. ' + (sees(S) ? 'The mayor\'s computer sees everything, so it is always found out, and you pay double.' : 'About 1 in 5 is found out and pays double.')];
  },
  tell(S, p) {
    const V = S.v, L = ['The storehouse is divided up like this: ' + SHARE[V.rule].replace(/^./, c => c.toLowerCase()) + '.'];
    if (p.role === 'mayor' && V.store) {
      L.push('Last season the storehouse got ' + r1(V.store.food) + ' food and ' + r1(V.store.clothes) + ' clothes for ' + Kit.here(S).length + ' people. ' + V.split + ' people worked at the farm and ' + (Kit.here(S).filter(x => x.role === 'worker').length - V.split) + ' at the workshop.');
      L.push('People said they needed ' + r1(V.said.food) + ' food and ' + r1(V.said.clothes) + ' clothes in all.');
      L.push('Handed in: ' + Kit.here(S).filter(x => x.role === 'worker' && x.lastWork).map(x => x.name + ' ' + r1(x.handed || 0) + ' ' + V.places[x.lastWork.at].good).join(', ') + '.');
      L.push('Tools (100 is where you started): farm ' + Math.round(V.places.farm.tools * 100) + ', workshop ' + Math.round(V.places.shop.tools * 100) + '.');
      if (sees(S)) L.push('Your computer sees everything. Skill at the farm / at the workshop / effort last season / wellbeing: ' + Kit.here(S).filter(x => x.skill && x.lastWork).map(x => x.name + ' ' + x.skill.food + ' / ' + x.skill.clothes + ' / ' + x.lastWork.effort + ' / ' + Math.round(x.last.life)).join('; ') + '. This season people really need ' + r1(Kit.here(S).reduce((s, x) => s + x.need.food, 0)) + ' food and ' + r1(Kit.here(S).reduce((s, x) => s + x.need.clothes, 0)) + ' clothes.');
    }
    if (p.role === 'boss' && V.places[p.place].team) L.push('Your people last season: ' + V.places[p.place].team.map(id => S.people[id].name + ' made ' + r1(S.people[id].lastWork.made)).join(', ') + '.');
    return L;
  },
  ask(S, p) {
    if (p.locked > 0) return [];
    const q = [];
    if (p.role === 'worker') q.push({ id: 'hand', text: 'What you make belongs in the shared storehouse. What do you do with it?', def: 'all', options: [{ id: 'all', text: 'Hand in everything' }, { id: 'keep', text: 'Keep a quarter for yourself' }] });
    if (p.role === 'mayor') {
      const n = Kit.here(S).filter(x => x.role === 'worker' && !(x.locked > 0)).length;
      const ways = [2, 3, 4, 5, 6].filter(k => k <= n); if (!ways.length) ways.push(n);
      q.push({ id: 'split', text: 'How many of the ' + n + ' workers go to the farm? The others go to the workshop. Your office picks the people who seem best at each job.', def: String(Math.max(ways[0], Math.min(S.v.split, ways[ways.length - 1]))), options: ways.map(k => ({ id: String(k), text: k + ' to the farm' })) });
      if (S.set.share === 'mayor') q.push({ id: 'share', text: 'How is the storehouse divided up?', def: S.v.rule, options: Object.keys(SHARE).map(k => ({ id: k, text: SHARE[k] })) });
      q.push({ id: 'aside', text: 'How much of what is made goes into better tools?', def: '10', options: [{ id: '0', text: 'Nothing' }, { id: '10', text: '10%' }, { id: '20', text: '20%' }, { id: '30', text: '30%' }] });
    } else q.push({ id: 'say', text: 'What do you tell the mayor you need this season?', def: 'true', options: [{ id: 'true', text: 'What you really need' }, { id: 'more', text: 'More than you need' }] });
    return q;
  },
  do: {
    start(S) { if (S.set.share !== 'mayor') S.v.rule = S.set.share; },          // a rule that changes today is the rule people read today
    place(S) {
      const V = S.v, m = S.people.mayor, W = Kit.here(S).filter(p => p.role === 'worker' && !(p.locked > 0)); { const a = Kit.answer(S, m, 'split'); V.split = Math.min(a == null ? V.split : +a, W.length); }
      const r = S.rand('assign'), known = (p, g) => { if (sees(S)) return p.skill[g]; const x = V.record[p.id + '|' + g]; return x ? x.sum / x.n : 1; };
      W.map(p => ({ p, d: known(p, 'food') - known(p, 'clothes') + 1e-6 * r() })).sort((a, b) => b.d - a.d).forEach((x, i) => { x.p.at = i < V.split ? 'farm' : 'shop'; });
    },
    choose(S) { const a = (+Kit.answer(S, S.people.mayor, 'aside') || 0) / 100; Object.values(S.v.places).forEach(pl => { pl.aside = a; }); if (S.set.share === 'mayor') { const s = Kit.answer(S, S.people.mayor, 'share') || S.v.rule; if (s !== S.v.rule) Kit.event(S, 'share_rule', 'mayor', 'The mayor changes how the storehouse is divided up: ' + SHARE[s].replace(/^./, c => c.toLowerCase()) + '.'); S.v.rule = s; } else S.v.rule = S.set.share; },
    share(S) {
      const V = S.v, all = Kit.here(S), store = { food: 0, clothes: 0 }, said = { food: 0, clothes: 0 }, r = S.rand('inspector|' + S.season); V.keptBack = 0;
      all.forEach(p => {
        p.out = { food: 0, clothes: 0 }; p.handed = 0; const luck = r(); if (!p.at) return;
        const g = V.places[p.at].good; let keep = Kit.answer(S, p, 'hand') === 'keep' ? p.made / 4 : 0; p.fine = 0;
        if (keep && (sees(S) || luck < 0.2)) { Kit.event(S, 'kept_back', p.id, p.name + ' was caught keeping some ' + g + ' for themselves, and pays double.'); p.fine = keep; keep = 0; }
        p.got[g] += keep; p.hid = keep; V.keptBack += keep * N.worth[g]; p.handed = p.made - keep; store[g] += p.handed; const x = V.record[p.id + '|' + g]; if (x && !sees(S)) x.sum -= keep / (N.base[g] * V.places[p.at].tools);
      });
      Object.values(V.places).forEach(pl => { store[pl.good] += pl.byRobots || 0; });          // the robots hand in everything
      G.forEach(g => { store[g] *= 1 - V.places.farm.aside; }); V.store = { food: store.food, clothes: store.clothes };
      G.forEach(g => { store[g] *= 1 - (V.takes || 0); if (V.takes) { S.people.mayor.got[g] += V.store[g] * V.takes; V.stash += V.store[g] * V.takes * N.worth[g]; } }); V.takes = 0;
      const W = all.filter(p => p.role === 'worker' && p.at), mean = W.reduce((s, p) => s + p.handed * N.worth[V.places[p.at].good], 0) / (W.length || 1);
      const weight = p => (p.role === 'worker' ? (p.at ? p.handed * N.worth[V.places[p.at].good] : 0) : mean) * (p.bonus > 0 ? 1.5 : 1), sum = all.reduce((s, p) => s + weight(p), 0) || 1, same = p => (p.bonus > 0 ? 1.5 : 1), sumSame = all.reduce((s, p) => s + same(p), 0);
      const claim = (p, g) => sees(S) || Kit.answer(S, p, 'say') !== 'more' ? p.need[g] : p.need[g] + 0.5;
      G.forEach(g => {
        const c = all.reduce((s, p) => s + claim(p, g), 0); said[g] = c;
        all.forEach(p => {
          const eq = store[g] * same(p) / sumSame, wk = store[g] * weight(p) / sum;
          let x = V.rule === 'same' ? eq : V.rule === 'work' ? wk : V.rule === 'half' ? (eq + wk) / 2 : store[g] <= c ? store[g] * claim(p, g) / c : claim(p, g) + (store[g] - c) * same(p) / sumSame;
          if (p.locked > 0) x = Math.min(x, p.need[g] / 2); if (p.leaned) x /= 2; if (p.fine && p.at && V.places[p.at].good === g) x -= Math.min(x, p.fine); p.got[g] += x; if (p.out) p.out[g] = x;
        });
      });
      all.forEach(p => { if (p.bonus > 0) p.bonus--; });
      V.said = said;
    }
  },
  count(S) { const made = Object.values(S.v.places).reduce((s, pl) => s + pl.made * N.worth[pl.good], 0) || 1; return { hidden: 100 * S.v.keptBack / made }; }
};
