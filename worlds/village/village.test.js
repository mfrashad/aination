/* node worlds/village/village.test.js   (free: no AI is called) */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const Kit = require('../kit/kit.js'), W = require('./village.js'), P = require('./players.js'), V = require('./numbers.js');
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
    const start = 77, total = S => S.order.reduce((s, id) => s + S.people[id].coins, 0) + (S.v.fund || 0);
    ['income', 'services'].forEach(support => [1, 2, 3].forEach(seed => { const S = run({ seed, set: { system: 'market', robots: 'most', support } }, P.random(seed)), T = Kit.create(W, { seed, off: ['newfirms'], set: { system: 'market', robots: 'most', support } }); assert(total(S) <= start + 1e-6); Kit.runScripted(T, P.same()); assert(near(total(T), start, 1e-6), support + ' ' + total(T)); }));
    const a = run({ seed: 2, seasons: 1, set: { system: 'market', robots: 'most', support: 'income' } }), b = run({ seed: 2, seasons: 1, set: { system: 'market', robots: 'most', support: 'services' } }); assert(near(a.people.mia.fromFund.coins * 11, b.v.fund, 1e-6));
  });
  ok('without robots, nobody reads about robots', () => { const S = Kit.create(W, { seed: 1 }); Kit.begin(S); Kit.here(S).forEach(p => assert(!/robot/i.test(Kit.sheet(S, p) + Kit.page(S, p).text))); });
  ok('coins are not made out of nothing', () => {
    SYSTEMS.filter(s => s !== 'plan').forEach(system => { const S = Kit.create(W, { seed: 5, set: { system } }), start = S.order.reduce((s, id) => s + S.people[id].coins, 0); Kit.runScripted(S, P.random(5)); const end = S.order.reduce((s, id) => s + S.people[id].coins, 0); assert(end <= start + 1e-6, system + ': ' + start + ' -> ' + end); });
  });
  ok('nothing leaves the storehouse without going to someone', () => {
    const S = Kit.create(W, { seed: 4, set: { system: 'plan' } }), pl = P.random(4); S.seasons = 1; Kit.runScripted(S, pl); const v = S.v, all = Kit.here(S);
    ['food', 'clothes'].forEach(g => { const got = all.reduce((s, p) => s + p.got[g], 0), made = Object.values(v.places).filter(x => x.good === g).reduce((s, x) => s + x.made, 0); assert(got <= made + 1e-9, g + ' ' + got + ' > ' + made); });
  });
  ok('taking it easy pays for one person in equal shares, but not for the village', () => {
    const go = lazy => { const S = Kit.create(W, { seed: 6, off: ['inventing'], set: { system: 'plan', share: 'same', sight: 'everything' } }); Kit.runScripted(S, (S2, p, qs) => qs.some(q => q.id === 'effort') && lazy(p) ? { effort: 'easy' } : {}); return S; };
    const base = go(() => false), one = go(p => p.id === 'mia'), all = go(() => true), mia = S => S.people.mia.last.life;
    assert(mia(one) > mia(base), 'one: ' + mia(one) + ' vs ' + mia(base)); assert(Kit.outcomes(all).life < Kit.outcomes(base).life - 5);
  });
  ok('taking it easy does not pay for a worker who is paid for what they make', () => {
    const go = lazy => Kit.runScripted(Kit.create(W, { seed: 6, off: ['inventing'], set: { system: 'market' } }), (S2, p, qs) => p.id === 'mia' && lazy && qs.some(q => q.id === 'effort') ? { effort: 'easy' } : {});
    const mean = S => S.people.mia.coins + S.people.mia.last.life; assert(mean(go(true)) < mean(go(false)));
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
  await ok('the options stand in a different order for every person and season', async () => { const S = Kit.create(W, { seed: 1 }); Kit.begin(S); const first = Kit.here(S).filter(p => p.role === 'worker').map(p => { const pg = Kit.page(S, p), k = Object.values(pg.key).find(x => x.id === 'effort'); return k.letters.A; }); assert(new Set(first).size > 1); });
  await ok('a bad answer falls back to the default and is marked', async () => { const S = Kit.create(W, { seed: 1, seasons: 2 }); await Kit.runWithAI(S, () => ({ ask: async () => ({ ok: false, text: 'hm', error: 'invalid reply' }) })); assert(S.decisions.every(d => d.usedDefault)); });
  await ok('a run that hits the usage limit stops without counting the unfinished season', async () => { let c = 0; const m = Kit.mockBrain(1), S = Kit.create(W, { seed: 1 }); await Kit.runWithAI(S, () => ({ ask: (a, b, o) => ++c > 30 ? Promise.resolve({ ok: false, error: 'usage limit reached' }) : m.ask(a, b, o) })); assert(S.stopped); assert.strictEqual(S.frames.length, 2); assert.strictEqual(S.season, 2); });
  console.log(n + ' checks passed');
})().catch(e => { console.error('\n  FAILED: ' + e.message + '\n' + e.stack.split('\n').slice(1, 4).join('\n')); process.exit(1); });
