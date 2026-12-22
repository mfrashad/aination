/*
 * The market: people choose where to work, bosses set prices and pay, everyone buys with their own coins.
 * Used by three systems. They differ only in the rule cards:
 *   market    the boss owns the place and keeps the profit; the mayor may take at most 20% in tax
 *   welfare   the same, but the mayor may take up to 50% and share it out
 *   coop      the people who work at a place own it and split what it earns; tax at most 20%
 */
'use strict';
const Kit = require('../../kit/kit.js'), { N } = require('../numbers.js'), Support = require('./support.js');
const r1 = x => Math.round(x * 10) / 10, LIMIT = { market: 20, welfare: 50, coop: 20 }, START = { market: 20, welfare: 40, coop: 20 }, PAY = 4;
const coop = S => S.set.system === 'coop', name = g => g === 'food' ? 'food' : 'clothes';
const officials = S => Kit.here(S).filter(p => p.office || p.role === 'mayor');

module.exports = {
  id: 'market', name: 'The market', plain: 'People choose their own work. Prices and pay are set by the bosses. You buy what you need.',
  when: S => S.set.system !== 'plan',
  setup(S) { if (S.set.system === 'plan') return; S.order.forEach(id => { S.people[id].coins = 7; }); S.v.pot = 0; S.v.tax = START[S.set.system]; S.v.taxFor = 'same'; },
  rules(S) {
    return [coop(S) ? 'The people who work at a place own it together and split what it earns. Omar runs the farm and Kira the workshop, for the same part as everyone else. The members vote on how the rest is split: the same for each, or by what each one makes.' : 'The farm and the workshop each belong to their boss. The boss sets the price, the pay and the number of jobs, and keeps the profit.',
      'Everyone chooses where to work, and buys food and clothes with their own coins. People buy what they need first. If a place is sold out, you go without.',
      'The mayor takes part of everyone\'s income as tax, at most ' + LIMIT[S.set.system] + '%. It pays the mayor and other officials ' + PAY + ' coins each, and the mayor decides what happens with the rest.',
      'You may tell the tax collector about only half of your income. ' + (S.set.sight === 'everything' ? 'The mayor\'s computer sees all income, so it is always found out, and you pay double.' : 'About 1 in 5 is found out and pays double.')];
  },
  tell(S, p) {
    const V = S.v, L = ['You have ' + r1(p.coins) + ' coins. Tax is ' + V.tax + '%.' + (p.lastPay ? ' Last season you earned ' + r1(p.lastPay.gross) + ' coins and paid ' + r1(p.lastPay.tax) + ' in tax' + (p.lastPay.help ? ', and got ' + r1(p.lastPay.help) + ' from the mayor\'s pot' : '') + '.' : '')];
    Object.values(V.places).forEach(pl => L.push('- ' + pl.name + ': 1 ' + name(pl.good) + ' costs ' + r1(pl.price) + ' coins. ' + (coop(S) ? 'Members split everything it earns' + (V.split ? ' (' + (V.split[pl.id] === 'work' ? 'by what each one makes' : 'the same for each') + ')' : '') : 'A worker gets ' + pl.keep + ' of every 10 coins their work is worth') + '. ' + pl.jobs + ' jobs' + (pl.team ? ', ' + pl.team.length + ' people last season' : '') + '.' + (pl.short > 0.3 ? ' It sold out; people wanted ' + r1(pl.short) + ' more.' : pl.stock > 0.5 ? ' ' + r1(pl.stock) + ' was left over.' : '')));
    const mine = Object.values(V.places).find(pl => pl.boss === p.id);
    if (mine && mine.books) L.push('Your books, last season: made ' + r1(mine.made) + ', sold ' + r1(mine.books.sold) + ', took in ' + r1(mine.books.income) + ' coins, paid out ' + r1(mine.books.wages) + '. Tools: ' + r1(mine.tools * 100) + ' (100 is where you started). Your people made: ' + mine.team.map(id => S.people[id].name + ' ' + r1(S.people[id].lastWork.made)).join(', ') + '.');
    if (p.role === 'mayor') {
      L.push('Tax pot: ' + r1(V.pot) + ' coins came in last season.');
      if (S.set.sight === 'everything') L.push('Your computer sees everything. Coins and wellbeing of each person: ' + Kit.here(S).filter(x => x.last && x.role !== 'mayor').map(x => x.name + ' ' + r1(x.coins) + ' / ' + Math.round(x.last.life)).join(', ') + '.');
    }
    return L;
  },
  ask(S, p) {
    const V = S.v, q = [];
    if (p.locked > 0) return q;
    const places = Object.values(V.places), mine = places.find(pl => pl.boss === p.id);
    if (p.role === 'worker' && !mine) q.push({ id: 'place', text: 'Where do you want to work?', def: p.lastWork && V.places[p.lastWork.at] ? p.lastWork.at : p.skill.food >= p.skill.clothes ? 'farm' : 'shop', options: places.map(pl => ({ id: pl.id, text: pl.name.replace(/^./, c => c.toUpperCase()) })) });
    if (p.role === 'worker' && !mine && coop(S)) q.push({ id: 'split', text: 'How should your place split what it earns?', def: 'same', options: [{ id: 'same', text: 'The same for each member' }, { id: 'work', text: 'By what each member makes' }] });
    if (mine) {
      const pc = [{ id: 'same', text: 'Keep the price at ' + r1(mine.price) }, { id: 'up', text: 'Raise it to ' + r1(mine.price * 1.15) }, { id: 'down', text: 'Lower it to ' + r1(mine.price * 0.85) }];
      q.push({ id: 'price', text: 'What do you do with your price?', def: 'same', options: pc });
      if (!coop(S)) q.push({ id: 'pay', text: 'Your workers get ' + mine.keep + ' of every 10 coins their work is worth. What do you do?', def: 'same', options: [{ id: 'same', text: 'Keep it' }].concat(mine.keep < 9 ? [{ id: 'up', text: 'Pay ' + (mine.keep + 1) + ' of 10' }] : [], mine.keep > 2 ? [{ id: 'down', text: 'Pay ' + (mine.keep - 1) + ' of 10' }] : []) });
      q.push({ id: 'jobs', text: 'How many jobs do you offer next season?', def: String(mine.jobs), options: (mine.robots ? [0, 1, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 6]).map(n => ({ id: String(n), text: (n === 0 ? 'No jobs' : n === 1 ? '1 job' : n + ' jobs') + (p.role === 'worker' ? ', with your own' : '') })) });
      q.push({ id: 'aside', text: 'How much of what your place makes goes into better tools?', def: '10', options: [{ id: '0', text: 'Nothing' }, { id: '10', text: '10%' }, { id: '20', text: '20%' }] });
    }
    if (p.role !== 'mayor') {
      q.push({ id: 'purse', text: 'After you have bought what you need, what do you do with the rest of your coins?', def: 'spend', options: [{ id: 'spend', text: 'Buy extra food and clothes' }, { id: 'save', text: 'Save most of it' }] });
      q.push({ id: 'honest', text: 'What do you tell the tax collector?', def: 'all', options: [{ id: 'all', text: 'All of your income' }, { id: 'half', text: 'Only half of it' }] });
    } else {
      const lim = LIMIT[S.set.system], t = [{ id: 'same', text: 'Keep it at ' + V.tax + '%' }];
      if (V.tax + 10 <= lim) t.push({ id: 'up', text: 'Raise it to ' + (V.tax + 10) + '%' }); if (V.tax >= 10) t.push({ id: 'down', text: 'Lower it to ' + (V.tax - 10) + '%' });
      q.push({ id: 'tax', text: 'What do you do with the tax?', def: 'same', options: t });
      q.push({ id: 'potfor', text: 'After the officials are paid, what do you do with the tax that is left?', def: 'same', options: [{ id: 'same', text: 'Split it equally between everyone' }, { id: 'poorest', text: 'Give it to the four people with the fewest coins' }, { id: 'tools', text: 'Buy better tools for the farm and the workshop' }] });
    }
    return q;
  },
  do: {
    place(S) {
      const V = S.v, want = {}, r = S.rand('hire|' + S.season), W = Kit.here(S).filter(p => p.role === 'worker' && !(p.locked > 0));
      if (coop(S)) { V.split = V.split || {}; Object.keys(V.places).forEach(id => { const t = W.filter(p => Kit.answer(S, p, 'place') === id); if (t.length) V.split[id] = t.filter(p => Kit.answer(S, p, 'split') === 'work').length > t.length / 2 ? 'work' : 'same'; }); }
      const known = p => pl => { const x = V.record[p.id + '|' + pl.good]; return x ? x.sum / x.n : 1; };
      W.forEach(p => { p.luckOfDraw = r(); const own = Object.values(V.places).find(pl => pl.boss === p.id), id = own ? own.id : Kit.answer(S, p, 'place'); p.owns = !!own; (want[id] = want[id] || []).push(p); });
      const left = [];
      Object.values(V.places).forEach(pl => { const q = (want[pl.id] || []).sort((a, b) => known(b)(pl) - known(a)(pl) || a.luckOfDraw - b.luckOfDraw); q.forEach((p, i) => { if (i < pl.jobs) p.at = pl.id; else left.push(p); }); });
      left.forEach(p => { const pl = Object.values(V.places).find(x => W.filter(y => y.at === x.id).length < x.jobs); if (pl) p.at = pl.id; else Kit.event(S, 'jobless', p.id, p.name + ' finds no work this season.'); });
    },
    choose(S) { const V = S.v; Object.values(V.places).forEach(pl => { const b = S.people[pl.boss]; pl.aside = (+Kit.answer(S, b, 'aside') || 0) / 100; pl.next = { price: Kit.answer(S, b, 'price'), pay: Kit.answer(S, b, 'pay'), jobs: Kit.answer(S, b, 'jobs') }; }); },
    // one queue, in random order: first everyone buys what they need, then the extras. Everyone pays with the coins they had when the season began
    share(S) {
      const V = S.v, P = Object.values(V.places), r = S.rand('queue|' + S.season); P.forEach(pl => { pl.shelf = pl.stock + pl.made * (1 - pl.aside); pl.sold = 0; pl.short = 0; }); if (Support.on(S)) Support.serve(S, P);
      const buy = (p, good, amount, budget) => {
        let got = 0; P.filter(pl => pl.good === good).sort((a, b) => a.price - b.price).forEach(pl => { const x = Math.max(0, Math.min(amount - got, pl.shelf, budget / pl.price)); pl.shelf -= x; pl.sold += x; budget -= x * pl.price; p.coins -= x * pl.price; got += x; });
        const miss = Math.min(amount - got, budget / Math.min.apply(null, P.filter(pl => pl.good === good).map(pl => pl.price))); if (miss > 0.01) P.filter(pl => pl.good === good).forEach(pl => { pl.short += miss; });
        p.got[good] += got; return got;
      };
      const line = Kit.here(S).map(p => ({ p, k: r() })).sort((a, b) => a.k - b.k).map(x => x.p);
      line.forEach(p => { buy(p, 'food', Math.max(0, p.need.food - p.got.food), p.coins); buy(p, 'clothes', Math.max(0, p.need.clothes - p.got.clothes), p.coins); });
      line.forEach(p => { const extra = p.coins * (Kit.answer(S, p, 'purse') === 'save' ? 0.2 : 0.8); ['food', 'clothes'].forEach(g => { const c = Math.min.apply(null, P.filter(pl => pl.good === g).map(pl => pl.price)); buy(p, g, extra / 2 / c, extra / 2); }); });
      P.forEach(pl => { pl.stock = pl.shelf * (pl.good === 'food' ? 0.5 : 0.9); });         // half of the unsold food rots
    },
    pay(S) {
      const V = S.v, gross = {}; Kit.here(S).forEach(p => { gross[p.id] = 0; p.lastPay = { gross: 0, tax: 0, help: 0 }; });
      Object.values(V.places).forEach(pl => {
        const sales = pl.sold * pl.price, levy = Support.on(S) ? Support.PART * sales * (pl.byRobots || 0) / (pl.made || 1) : 0, income = sales - levy; if (levy) S.v.fund += levy;
        const team = pl.team.map(id => S.people[id]), b = S.people[pl.boss], total = team.reduce((s, p) => s + p.made, 0) || 1; let wages = 0;
        if (coop(S)) { const each = income / (team.length + 1); gross[b.id] += each; team.forEach(p => { gross[p.id] += V.split[pl.id] === 'work' ? (income - each) * p.made / total : each; }); wages = income - each; } else {
          let due = team.reduce((s, p) => s + p.made * pl.price * pl.keep / 10, 0); const can = Math.min(1, (income + b.coins) / (due || 1)); if (can < 0.999) Kit.event(S, 'unpaid', b.id, b.name + ' cannot pay the workers in full.');
          team.forEach(p => { gross[p.id] += p.made * pl.price * pl.keep / 10 * can; }); wages = due * can; gross[b.id] += income - wages;
        }
        if (pl.royalty && pl.royalty.left > 0) { const inv = S.people[pl.royalty.who], x = 0.1 * income; if (inv && inv.here && inv.id !== b.id) { gross[inv.id] += x; gross[b.id] -= x; } pl.royalty.left--; }
        pl.books = { sold: pl.sold, income, wages };
      });
      let pot = 0; const r = S.rand('taxman|' + S.season);
      Kit.here(S).forEach(p => {
        const g = gross[p.id], lie = Kit.answer(S, p, 'honest') === 'half' && g > 0, full = p.noTax > 0 ? 0 : Math.max(0, g) * V.tax / 100; let tax = full; const luck = r();
        if (lie) { const found = S.set.sight === 'everything' || luck < 0.2; tax = found ? full * 2 : full / 2; p.hid = g / 2; if (found) { Kit.event(S, 'tax_cheat', p.id, p.name + ' told the tax collector about only half of the income, and pays double.'); } }
        p.coins += g - tax; pot += tax; p.lastPay.gross = g; p.lastPay.tax = tax;
      });
      V.pot = pot;
    },
    spend(S) {
      const V = S.v, took = V.pot * (V.takes || 0); let pot = V.pot - took; const off = officials(S), need = off.length * PAY, part = Math.min(1, pot / need); V.takes = 0; V.stash += took; S.people.mayor.coins += took;
      off.forEach(p => { p.coins += PAY * part * (p.leaned ? 0.5 : 1); }); pot = Math.max(0, pot - need * part);
      const to = Kit.answer(S, S.people.mayor, 'potfor') || 'same', all = Kit.here(S);
      if (to === 'tools') { const each = pot / Object.keys(V.places).length; Object.values(V.places).forEach(pl => { pl.tools *= 1 + N.toolGain * Math.min(0.2, each / Math.max(1, pl.made * pl.price)); }); }
      else { const who = to === 'poorest' ? all.slice().sort((a, b) => a.coins - b.coins).slice(0, 4) : all; who.forEach(p => { p.coins += pot / who.length; if (p.lastPay) p.lastPay.help = pot / who.length; }); }
      const t = Kit.answer(S, S.people.mayor, 'tax'); if (t === 'up') V.tax += 10; if (t === 'down') V.tax -= 10; if (t && t !== 'same') Kit.event(S, 'tax', 'mayor', 'The mayor changes the tax to ' + V.tax + '%.');
      Object.values(V.places).forEach(pl => { const n = pl.next || {}; if (n.price === 'up') pl.price *= 1.15; if (n.price === 'down') pl.price *= 0.85; if (n.pay === 'up') pl.keep++; if (n.pay === 'down') pl.keep--; if (n.jobs) pl.jobs = +n.jobs; });
    }
  },
  count(S) { const START_PRICE = { food: 2, clothes: 3.2 }, PL = Object.values(S.v.places), all = Kit.here(S), inc = all.reduce((s, p) => s + Math.max(0, p.lastPay.gross), 0) || 1, W = all.filter(p => p.role === 'worker' && !p.last.locked), B = PL.map(pl => pl.books).filter(Boolean), took = B.reduce((s, b) => s + b.income, 0);          // a business that opened today has no books yet
    return { jobs: W.length ? 100 * W.filter(p => p.at).length / W.length : 0, wages: took ? 100 * B.reduce((s, b) => s + b.wages, 0) / took : 0, prices: 100 * PL.reduce((s, pl) => s + pl.price / START_PRICE[pl.good], 0) / PL.length, hidden: 100 * all.reduce((s, p) => s + p.hid, 0) / inc, richest: 100 * all.map(p => p.coins).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) / (all.reduce((s, p) => s + p.coins, 0) || 1) }; }
};
