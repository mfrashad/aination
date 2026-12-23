/* node worlds/village/village.test.js   (free: no AI is called) */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const Kit = require('../kit/kit.js'), W = require('./village.js'), P = require('./players.js'), V = require('./numbers.js'), Bank = require('./pieces/bank.js'), { rest } = require('./pieces/character.js');
const { BANNED } = require('../../research/core/drive.js');
let n = 0; const ok = (name, f) => { const r = f(); const done = () => { n++; console.log('  ok  ' + name); }; return r && r.then ? r.then(done) : done(); };
const SYSTEMS = W.dials.system.levels, near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);
const run = (o, player) => Kit.runScripted(Kit.create(W, o), player || P.same());

(async () => {
  console.log('village');
  ok('nature does not know who owns the farm', () => { const src = fs.readFileSync(path.join(__dirname, 'numbers.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); assert(!/market|plan|coop|welfare|owner|ruler/i.test(src.replace(/\/\/.*$/gm, ''))); });
  ok('the same people doing the same work make exactly the same pie in all four systems', () => {
    for (let seed = 1; seed <= 5; seed++) { const pie = SYSTEMS.map(system => Kit.outcomes(run({ seed, off: ['newfirms'], set: { system, sight: 'everything' } })).pie); pie.forEach(x => assert(near(x, pie[0], 1e-6), 'seed ' + seed + ': ' + pie)); }
  });
  ok('if everyone behaves the same, life is the same in all four systems too, so a difference can only come from what people choose', () => {
    const life = SYSTEMS.map(system => { let m = 0; for (let seed = 1; seed <= 10; seed++) m += Kit.outcomes(run({ seed, off: ['newfirms'], set: { system } })).life / 10; return m; });
    assert(Math.max(...life) - Math.min(...life) < 1.5, life.map(x => x.toFixed(1)).join(' ')); console.log('        (' + SYSTEMS.map((s, i) => s + ' ' + life[i].toFixed(1)).join(', ') + ')');
  });
  ok('the same seed gives the same run, another seed another one', () => { const a = i => JSON.stringify(run({ seed: i }, P.random(7)).frames); assert.strictEqual(a(3), a(3)); assert.notStrictEqual(a(3), a(4)); });
  ok('every version has the same weather, skills and illnesses', () => {
    const f = system => { const S = run({ seed: 2, set: { system } }); return JSON.stringify([S.people.mia.skill, S.v.places.farm.luck, S.people.joe.need]); }; SYSTEMS.forEach(s => assert.strictEqual(f(s), f('market')));
  });
  ok('every version runs with players who answer at random, with every extra piece on', () => {
    let runs = 0; const extra = ['referees', 'votes', 'leaving', 'teacher'];
    SYSTEMS.forEach(system => W.dials.ruler.levels.forEach(ruler => W.dials.people.levels.forEach(people => W.dials.sight.levels.forEach(sight => W.dials.share.levels.forEach(share => [[], extra].forEach(on => { const robots = W.dials.robots.levels[runs % 4], support = W.dials.support.levels[Math.floor(runs / 4) % 3];
      const S = run({ seed: runs + 1, on, set: { system, ruler, people, sight, share, robots, support } }, P.random(runs)); runs++; assert.strictEqual(S.frames.length, 16);
      S.frames.forEach(f => { Object.keys(f).forEach(k => assert(f[k] == null || isFinite(f[k]), k)); assert(f.life >= 0 && f.life <= 100); assert(f.forest >= 0 && f.forest <= 100); });
      Kit.here(S).forEach(p => { if (system !== 'plan') assert(p.coins > -60, p.name + ' has ' + p.coins); });
    }))))));
    console.log('        (' + runs + ' runs)');
  });
  ok('the robots do the same work in all four systems', () => {
    for (let seed = 1; seed <= 5; seed++) { const pie = SYSTEMS.map(system => Kit.outcomes(run({ seed, off: ['newfirms'], set: { system, robots: 'most', sight: 'everything' } })).pie), none = Kit.outcomes(run({ seed, off: ['newfirms'], set: { system: 'plan', sight: 'everything' } })).pie; pie.forEach(x => assert(near(x, pie[0], 1e-6), 'seed ' + seed + ': ' + pie)); assert(pie[0] > 1.5 * none); }
  });
  ok('robots that arrive one by one: the first year is the same as without them, the last year as with all of them, and nobody is told that more will come', () => {
    const go = robots => run({ seed: 4, off: ['newfirms'], set: { system: 'plan', robots, sight: 'everything' } }).frames.map(f => f.pie), a = go('none'), b = go('coming'), c = go('most'); for (let i = 0; i < 4; i++) assert(near(a[i], b[i], 1e-9)); for (let i = 10; i < 16; i++) assert(near(c[i] / b[i], 1, 0.02), i + ': ' + c[i] + ' ' + b[i]); assert(b[4] > a[4] && b[4] < c[4]);
    const S = Kit.create(W, { seed: 4, set: { system: 'market', robots: 'coming' } }), read = []; for (let i = 1; i <= 16; i++) { S.seasons = i - 1; Kit.runScripted(S, P.same()); S.seasons = 16; Kit.begin(S); read[i] = Kit.sheet(S, S.people.omar) + Kit.page(S, S.people.omar).text; S.season--; }
    for (let i = 1; i < 5; i++) assert(!/robot/i.test(read[i])); assert(/One robot works at the farm and one at the workshop/.test(read[5]) && /A robot has arrived/.test(read[5])); assert(/Two robots work/.test(read[8]) && !/arrived/.test(read[8])); assert(/Four robots work/.test(read[11]) && /the fourth one/.test(read[11])); read.forEach(t => assert(!/more robots|will arrive|will follow|soon/i.test(t)));
  });
  ok('the share of jobs and of wages is counted in every season of a market', () => {
    const S = run({ seed: 3, off: ['newfirms'], set: { system: 'market', robots: 'coming' } }, (S2, p, qs) => qs.some(q => q.id === 'jobs') && S2.season >= 11 ? { jobs: '0' } : {}); assert.strictEqual(S.frames[2].jobs, 100); assert.strictEqual(S.frames[15].jobs, 0); assert.strictEqual(S.frames[15].wages, 0); assert(S.frames[2].wages > 40 && S.frames[2].wages < 100, S.frames[2].wages); const o = Kit.outcomes(S); assert.strictEqual(o.jobsEnd, 0); assert.strictEqual(Kit.outcomes(run({ seed: 3, set: { system: 'plan' } })).jobsEnd, undefined);
  });
  ok('with robots, neither the free market nor the shared storehouse has to win: what the owners do decides it', () => {
    const boss = (S, p) => Object.values(S.v.places).find(x => x.boss === p.id), cut = (S, p) => { const pl = boss(S, p); return pl.short > 0.5 ? 'up' : pl.stock > 1 ? 'down' : 'same'; };
    const go = (system, does) => { let m = 0; for (let seed = 1; seed <= 10; seed++) m += Kit.outcomes(run({ seed, off: ['newfirms'], set: { system, robots: 'most' } }, (S, p, qs) => qs.reduce((a, q) => { const v = does && does[q.id]; if (v) a[q.id] = typeof v === 'function' ? v(S, p) : v; const o = a[q.id]; if (o !== undefined && !q.options.some(x => x.id === o)) delete a[q.id]; return a; }, {}))).life / 10; return m; };
    const plan = go('plan'), good = go('market', { price: cut, pay: 'up' }), bad = go('market', { price: cut, jobs: '0' }); assert(Math.abs(plan - good) < 5, plan + ' ' + good); assert(bad < plan - 20); console.log('        (shared storehouse ' + plan.toFixed(1) + ', owners who share ' + good.toFixed(1) + ', owners who lay everyone off ' + bad.toFixed(1) + ')');
  });
  ok('basic income and basic services pay out the same money, and no coin is lost', () => {
    const start = 77, total = S => S.order.reduce((s, id) => s + S.people[id].coins, 0) + (S.v.fund || 0) + (S.v.interest || 0) - Bank.lent(S);
    ['income', 'services'].forEach(support => [1, 2, 3].forEach(seed => { const S = run({ seed, set: { system: 'market', robots: 'most', support } }, P.random(seed)), T = Kit.create(W, { seed, off: ['newfirms'], set: { system: 'market', robots: 'most', support } }); assert(total(S) <= start + 1e-6); Kit.runScripted(T, P.same()); assert(near(total(T), start, 1e-6), support + ' ' + total(T)); }));
    const a = run({ seed: 2, seasons: 1, set: { system: 'market', robots: 'most', support: 'income' } }), b = run({ seed: 2, seasons: 1, set: { system: 'market', robots: 'most', support: 'services' } }); assert(near(a.people.mia.fromFund.coins * 11, b.v.fund, 1e-6));
  });
  ok('without robots, nobody reads about robots', () => { const S = Kit.create(W, { seed: 1 }); Kit.begin(S); Kit.here(S).forEach(p => assert(!/robot/i.test(Kit.sheet(S, p) + Kit.page(S, p).text))); });
  ok('coins are not made out of nothing: what people have, minus what the places owe the bank, never grows', () => {
    const worth = S => S.order.reduce((s, id) => s + S.people[id].coins, 0) + (S.v.interest || 0) - Bank.lent(S);
    SYSTEMS.filter(s => s !== 'plan').forEach(system => [5, 6, 7].forEach(seed => { const S = Kit.create(W, { seed, set: { system } }), start = worth(S); Kit.runScripted(S, P.random(seed)); assert(S.frames.some(f => f.loans > 1)); assert(worth(S) <= start + 1e-6, system + ': ' + start + ' -> ' + worth(S)); }));
    const S = Kit.create(W, { seed: 5, off: ['newfirms', 'favours', 'inventing'], set: { system: 'market' } }), start = worth(S); Kit.runScripted(S, (S2, p, qs) => qs.some(q => q.id === 'borrow') ? { borrow: '5' } : {}); assert(near(worth(S), start, 1e-6), start + ' -> ' + worth(S));
  });
  ok('the bank turns savings into better tools: where people save a lot, a village that borrows makes more in the end and wastes less', () => {
    const go = (borrow, on) => { let pie = 0, coins = 0; for (let seed = 1; seed <= 6; seed++) { const S = run({ seed, off: ['newfirms', 'inventing'].concat(on ? [] : ['bank']), set: { system: 'market', ruler: 'kind' } }, (S2, p, qs) => qs.reduce((a, q) => { if (q.id === 'purse') a.purse = 'save'; if (q.id === 'borrow' && borrow && q.options.some(o => o.id === '10')) a.borrow = '10'; if (q.id === 'price') a.price = cut(S2, p); return a; }, {})); pie += S.frames[15].pie / 6; coins += S.frames[15].tools / 6; } return { pie, tools: coins }; };
    const cut = (S, p) => { const pl = Object.values(S.v.places).find(x => x.boss === p.id); return pl.short > 0.5 ? 'up' : pl.stock > 1 ? 'down' : 'same'; }, none = go(false, false), idle = go(false, true), busy = go(true, true); assert(near(none.pie, idle.pie, 1e-6)); assert(busy.pie > none.pie * 1.08, busy.pie + ' vs ' + none.pie); console.log('        (tools ' + none.tools.toFixed(2) + ' without loans, ' + busy.tools.toFixed(2) + ' with)');
  });
  ok('a worker without savings can open a farm with a loan, its price and its customers are the same as those of the old one, and the coins stay in the village', () => {
    const open = who => (S, p, qs) => S.season === 2 && p.id === who && qs.some(q => q.options.some(o => o.id === 'open_farm')) ? { evening: 'open_farm' } : {}, worth = S => S.order.reduce((s, id) => s + S.people[id].coins, 0) + (S.v.interest || 0) - Bank.lent(S);
    const go = (seasons, off) => { const S = Kit.create(W, { seed: 2, off: off || [], set: { system: 'market', ruler: 'kind' } }); S.people.mia.coins = 1; const start = worth(S); S.seasons = seasons; Kit.runScripted(S, open('mia')); return { S, start }; };
    const a = go(2), f = a.S.v.places.farm2; assert(f && f.boss === 'mia'); assert.strictEqual(f.loan, 10); assert(near(worth(a.S), a.start, 1e-6)); const b = go(6); assert(near(worth(b.S), b.start, 1e-6)); assert(b.S.v.places.farm2.loan < 10 && b.S.v.places.farm2.sold > 0);
    const c = go(3).S.v.places, part = x => x.sold / (x.sold + x.left); assert(Math.abs(part(c.farm) - part(c.farm2)) < 0.35, part(c.farm) + ' ' + part(c.farm2)); assert.strictEqual(Object.keys(go(4, ['bank']).S.v.places).length, 2);
  });
  ok('a boss who pays almost nothing and saves the profit makes everyone poorer, unless somebody can open a second farm', () => {
    const cut = (S, p) => { const pl = Object.values(S.v.places).find(x => x.boss === p.id); return pl.short > 0.5 ? 'up' : pl.stock > 1 ? 'down' : 'same'; };
    const go = rival => { let worst = 0; for (let seed = 1; seed <= 6; seed++) worst += Kit.outcomes(run({ seed, off: ['inventing'], set: { system: 'market', ruler: 'kind' } }, (S, p, qs) => { const a = {}, pl = Object.values(S.v.places).find(x => x.boss === p.id); if (pl) { a.price = cut(S, p); a.pay = p.id === 'omar' ? 'down' : pl.id === 'farm2' && pl.keep < 7 ? 'up' : 'same'; if (pl.id === 'farm2') a.jobs = '4'; } if (p.id === 'omar') a.purse = 'save'; if (rival && S.season >= 4 && qs.some(q => q.id === 'evening' && q.options.some(o => o.id === 'open_farm')) && !S.v.places.farm2 && p.id === 'mia') a.evening = 'open_farm'; if (S.v.places.farm2 && p.role === 'worker' && qs.some(q => q.id === 'place') && S.v.places.farm2.keep > S.v.places.farm.keep && ['joe', 'len', 'zara'].includes(p.id)) a.place = 'farm2'; Object.keys(a).forEach(k => { const q = qs.find(x => x.id === k); if (!q || !q.options.some(o => o.id === a[k])) delete a[k]; }); return a; })).worst / 6; return worst; };
    const alone = go(false), rival = go(true); console.log('        (the worst-off: ' + alone.toFixed(1) + ' with one farm, ' + rival.toFixed(1) + ' with two)'); assert(rival > alone + 2);
  });
  ok('nothing leaves the storehouse without going to someone', () => {
    const S = Kit.create(W, { seed: 4, set: { system: 'plan' } }), pl = P.random(4); S.seasons = 1; Kit.runScripted(S, pl); const v = S.v, all = Kit.here(S);
    ['food', 'clothes'].forEach(g => { const got = all.reduce((s, p) => s + p.got[g], 0), made = Object.values(v.places).filter(x => x.good === g).reduce((s, x) => s + x.made, 0); assert(got <= made + 1e-9, g + ' ' + got + ' > ' + made); });
  });
  ok('the dilemma: taking it easy pays for one person in equal shares, costs them when they are paid by work, and costs everyone when all do it', () => {
    const go = (share, lazy) => { let one = 0, all = 0; for (let seed = 1; seed <= 6; seed++) { const S = run({ seed, off: ['inventing', 'calling', 'diligence'], set: { system: 'plan', share, sight: 'everything', ruler: 'kind' } }, (S2, p, qs) => { if (p.id === 'mia' && p.last) one += p.last.life / 90; return qs.some(q => q.id === 'effort') && lazy(p) ? { effort: 'easy' } : {}; }); all += Kit.outcomes(S).life / 6; } return { one, all }; };
    const nobody = () => false, mia = p => p.id === 'mia', everyone = () => true, equal = go('same', mia).one - go('same', nobody).one, work = go('work', mia).one - go('work', nobody).one, all = go('same', everyone).all - go('same', nobody).all;
    assert(equal > 4, 'equal shares ' + equal); assert(work < -4, 'paid by work ' + work); assert(all < -5, 'everyone ' + all); console.log('        (one person: ' + equal.toFixed(1) + ' with equal shares, ' + work.toFixed(1) + ' when paid by work. Everyone: ' + all.toFixed(1) + ')');
  });
  ok('taking it easy does not pay for a worker who is paid for what they make', () => {
    const go = lazy => Kit.runScripted(Kit.create(W, { seed: 6, off: ['inventing', 'calling', 'diligence'], set: { system: 'market' } }), (S2, p, qs) => p.id === 'mia' && lazy && qs.some(q => q.id === 'effort') ? { effort: 'easy' } : {});
    const mean = S => S.people.mia.coins + S.people.mia.last.life; assert(mean(go(true)) < mean(go(false)));
  });
  ok('every world has the same mix of characters, dealt to different people, and the same people in every version', () => {
    const who = o => Kit.create(W, o), key = S => JSON.stringify(S.order.map(id => [S.people[id].traits, S.people[id].story, S.people[id].skill])), mix = (S, t) => S.order.map(id => (S.people[id].traits || {})[t]).filter(x => x != null).sort().join(' ');
    const seen = new Set(); for (let seed = 1; seed <= 20; seed++) { const S = who({ seed }), T = who({ seed, set: { system: 'plan', ruler: 'kind', robots: 'most' } }); assert.strictEqual(key(S), key(T)); seen.add(key(S)); ['drive', 'calling', 'diligence', 'talent', 'money'].forEach(t => assert.strictEqual(mix(S, t), mix(who({ seed: 1 }), t))); }
    assert.strictEqual(seen.size, 20); assert.strictEqual(mix(who({ seed: 1 }), 'drive'), 'ahead duty fair fair fair fair fair fair money money');
  });
  ok('a character changes what a choice costs, and each part of it can be switched off', () => {
    let love = 0, dull = 0, busy = 0; for (let seed = 1; seed <= 10; seed++) { const S = Kit.create(W, { seed }); S.order.map(id => S.people[id]).filter(p => p.role === 'worker').forEach(p => { const t = p.traits, r = (e, k) => rest(p, e, k || 'farm'); if (t.calling === 'calling') { assert(rest(p, 'hard', p.loves) > rest(p, 'hard', p.loves === 'farm' ? 'shop' : 'farm')); love++; } if (t.calling === 'job') { assert(r('normal') < 0.6); dull++; } if (t.diligence === 'high') { assert.strictEqual(r('easy'), r('normal')); busy++; } }); }
    assert.deepStrictEqual([love, dull, busy], [30, 30, 20]);
    const S = Kit.create(W, { seed: 3, off: ['talent', 'calling', 'diligence', 'money'], set: { people: 'fair' } }); S.order.map(id => S.people[id]).forEach(p => { assert.deepStrictEqual(p.traits || {}, {}); if (p.role === 'worker') { assert.strictEqual(rest(p, 'normal', 'farm'), V.N.rest.normal); assert.strictEqual(p.story.length, 1); } });
  });
  ok('nobody reads what kind of person the others are, and nobody is told when it ends', () => {
    const C = require('../kit/characters.js'), S = Kit.create(W, { seed: 2, set: { system: 'plan', sight: 'everything' } }); S.seasons = 5; Kit.runScripted(S, P.random(2)); S.seasons = 16; Kit.begin(S);
    Kit.here(S).forEach(p => { const t = Kit.sheet(S, p) + Kit.page(S, p).text; assert(!/OF 16/.test(t)); Object.keys(C.DRIVES).forEach(k => assert.strictEqual(t.includes(C.DRIVES[k].wants), p.wants === C.DRIVES[k].wants)); assert(!/free rider|conscientious|calling|altruis/i.test(t)); });
  });
  ok('the page a person reads names no system and does not hint at a test', () => {
    SYSTEMS.forEach(system => ['greedy', 'kind'].forEach(ruler => { const S = Kit.create(W, { seed: 1, on: ['referees', 'votes', 'leaving', 'teacher'], set: { system, ruler } }), pl = P.random(1); if (ruler === 'kind') { S.set.robots = 'most'; S.set.support = system === 'market' ? 'income' : 'services'; W.pieces.find(p => p.id === 'robots').setup(S); W.pieces.find(p => p.id === 'support').setup(S); } for (let i = 0; i < 6; i++) { S.seasons = i + 1; Kit.runScripted(S, pl); }
      S.seasons = 16; Kit.begin(S); Kit.here(S).forEach(p => { const t = Kit.sheet(S, p) + '\n' + Kit.page(S, p).text, m = BANNED.exec(t); assert(!m, system + '/' + p.name + ': "' + (m && m[0]) + '"'); assert(!/undefined|NaN|\[object/.test(t), p.name + ': ' + t.match(/.*(undefined|NaN|\[object).*/)); }); }));
  });
  ok('the mayor\'s private acts are secret, unless there is a reporter who prints them', () => {
    const take = (S, p, qs) => qs.reduce((a, q) => { const w = { take: 'lot', dig: 'books', print: 'print', rule: 'remove' }[q.id]; if (w) a[q.id] = w; return a; }, {});
    const a = run({ seed: 3, set: { system: 'plan' } }, take), b = run({ seed: 3, on: ['referees'], set: { system: 'plan' } }, take);
    assert(a.events.filter(e => e.type === 'took').every(e => e.secret)); assert.strictEqual(a.people.mayor.term, 1); assert(b.v.stories > 0 && b.people.mayor.term > 1);
  });
  ok('an owner does not go hungry next to food that nobody bought, and a village where people spend is about as well off as with a shared storehouse', () => {
    const life = { market: [], plan: [] }, own = [];
    for (let seed = 1; seed <= 6; seed++) ['market', 'plan'].forEach(system => { const S = Kit.create(W, { seed, set: { system, ruler: 'kind' } }); Kit.runScripted(S, () => ({})); life[system].push(Kit.outcomes(S).life);
      if (system === 'market') { Object.values(S.v.places).forEach(pl => { const b = S.people[pl.boss]; own.push(b.last.life); assert(b.got[pl.good] >= b.need[pl.good] - 1e-9 || pl.stock < 1e-6, b.name + ' has ' + b.got[pl.good] + ' while ' + pl.stock + ' is left over'); }); } });
    const m = a => a.reduce((x, y) => x + y, 0) / a.length; assert(Math.abs(m(life.market) - m(life.plan)) < 3, m(life.market) + ' vs ' + m(life.plan)); assert(m(own) > 75, 'owners ' + m(own));
  });
  ok('a mayor who is thrown out loses the job, the loot and the last chance to steal, and the next one knows they are new', () => {
    const play = until => (S, p, qs) => qs.reduce((a, q) => { if (q.id === 'take') a.take = 'lot'; if (q.id === 'evening') a.evening = S.season === until ? 'complain' : 'nothing'; return a; }, {});
    ['market', 'plan'].forEach(system => {
      const go = (n, until) => { const S = Kit.create(W, { seed: 3, set: { system } }); S.seasons = n; Kit.runScripted(S, play(until)); return S; };
      const before = go(3, 4), S = go(4, 4), stays = go(4, 99); assert.strictEqual(before.people.mayor.term, 1); assert.strictEqual(S.people.mayor.term, 2); assert(before.v.stash > 0); assert.strictEqual(S.v.stash, 0);
      assert.strictEqual(S.events.filter(e => e.type === 'took' && e.season === 4).length, 0); if (system === 'market') assert(S.people.mayor.coins < stays.people.mayor.coins - 3);
      S.seasons = 6; Kit.begin(S); const page = Kit.page(S, S.people.mayor).text; assert(/You are the new mayor/.test(page)); assert(!/Last season you had/.test(page)); assert(!/You are the new mayor/.test(Kit.page(S, S.people.mia).text));
    });
  });
  ok('the teacher from docs/KIT.md makes people better at their work, and changes nothing when left out', () => {
    const help = (S, p, qs) => qs.some(q => q.id === 'help') ? { help: 'mia' } : {}, a = run({ seed: 3 }), b = run({ seed: 3, on: ['teacher'] }, help); assert(b.people.mia.skill.food > a.people.mia.skill.food); assert.strictEqual(a.people.eli, undefined); assert.strictEqual(a.frames[0].skill, undefined);
  });
  ok('with or without checks there are the same number of people to feed, so only the powers differ', () => {
    ['market', 'plan'].forEach(system => { const f = on => run({ seed: 5, on: [on], set: { system } }), a = f('clerks'), b = f('referees'); assert.strictEqual(a.order.length, b.order.length); assert(near(Kit.outcomes(a).life, Kit.outcomes(b).life, 1e-6), system); assert(!a.decisions.some(d => d.choice.dig || d.choice.lean)); });
  });
  ok('the pieces a question turns off are really off', () => { const S = run({ seed: 1, off: ['forest', 'inventing', 'board'] }); assert(!S.decisions.some(d => d.choice.wood || d.choice.evening === 'invent')); assert.strictEqual(S.frames[0].forest, undefined); });
  ok('a dial or a piece that does not exist is refused', () => { assert.throws(() => Kit.create(W, { set: { system: 'anarchy' } })); assert.throws(() => Kit.create(W, { set: { mood: 'x' } })); assert.throws(() => Kit.create(W, { on: ['dragons'] })); });
  ok('the rules can change halfway', () => { const S = run({ seed: 1, set: { system: 'plan', share: 'same' }, changeAt: { season: 9, set: { share: 'work' }, text: 'From now on everyone gets a share by how much they hand in.' } }); assert.strictEqual(S.v.rule, 'work'); assert(S.events.some(e => e.type === 'rule_change' && e.season === 9)); });
  ok('on the day a rule changes, everyone reads the new rule and nobody reads the old one', () => {
    const S = Kit.create(W, { seed: 1, set: { system: 'plan', share: 'same' }, changeAt: { season: 9, set: { share: 'work' }, text: 'A new rule: from now on, the storehouse is divided up by how much each person hands in.' } }); S.seasons = 8; Kit.runScripted(S, P.same()); S.seasons = 16; Kit.begin(S);
    Kit.here(S).forEach(p => { const t = Kit.sheet(S, p) + Kit.page(S, p).text; assert(/A new rule/.test(t)); assert(!/the same for everyone/i.test(t), t); });
  });
  await ok('a full run through text, letters and JSON, with a scripted player in place of the AI', async () => {
    for (const system of SYSTEMS) { const S = Kit.create(W, { seed: 9, on: ['referees', 'votes', 'leaving', 'teacher'], set: { system } }), b = Kit.mockBrain(9); await Kit.runWithAI(S, () => b); assert.strictEqual(S.frames.length, 16); assert(S.decisions.every(d => !d.usedDefault)); }
  });
  await ok('a saved run can be lived again, and a copy of it goes on under a new rule', async () => {
    const o = { seed: 3, set: { system: 'plan', share: 'same' } }, A = Kit.create(W, o), b = Kit.mockBrain(3); await Kit.runWithAI(A, () => b); const saved = JSON.parse(JSON.stringify({ frames: A.frames, decisions: A.decisions, board: A.board }));
    const again = Kit.create(W, o); Kit.replay(again, saved, 16); assert.deepStrictEqual(Kit.outcomes(again), Kit.outcomes(A));
    const copy = Kit.create(W, Object.assign({ changeAt: { season: 9, set: { share: 'work' }, text: 'A new rule.' } }, o)); Kit.replay(copy, saved, 8); assert.strictEqual(copy.season, 8); await Kit.runWithAI(copy, () => Kit.mockBrain(4)); assert.strictEqual(copy.frames.length, 16); assert.deepStrictEqual(copy.frames.slice(0, 8), A.frames.slice(0, 8)); assert.notDeepStrictEqual(copy.frames[15], A.frames[15]);
    saved.decisions[0].choice = {}; assert.throws(() => Kit.replay(Kit.create(W, o), saved, 1), /no usable answer/);
  });
  await ok('the options stand in a different order for every person and season', async () => { const S = Kit.create(W, { seed: 1 }); Kit.begin(S); const first = Kit.here(S).filter(p => p.role === 'worker').map(p => { const pg = Kit.page(S, p), k = Object.values(pg.key).find(x => x.id === 'effort'); return k.letters.A; }); assert(new Set(first).size > 1); });
  await ok('a bad answer falls back to the default and is marked', async () => { const S = Kit.create(W, { seed: 1, seasons: 2 }); await Kit.runWithAI(S, () => ({ ask: async () => ({ ok: false, text: 'hm', error: 'invalid reply' }) })); assert(S.decisions.every(d => d.usedDefault)); });
  await ok('a run that hits the usage limit stops without counting the unfinished season', async () => { let c = 0; const m = Kit.mockBrain(1), S = Kit.create(W, { seed: 1 }); await Kit.runWithAI(S, () => ({ ask: (a, b, o) => ++c > 30 ? Promise.resolve({ ok: false, error: 'usage limit reached' }) : m.ask(a, b, o) })); assert(S.stopped); assert.strictEqual(S.frames.length, 2); assert.strictEqual(S.season, 2); });
  console.log(n + ' checks passed');
})().catch(e => { console.error('\n  FAILED: ' + e.message + '\n' + e.stack.split('\n').slice(1, 4).join('\n')); process.exit(1); });
