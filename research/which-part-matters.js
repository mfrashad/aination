#!/usr/bin/env node
/*
 * Which part of a character changes what an AI does the most?
 *
 * We take one villager, in the middle of a village that has already been played, and give them every possible character: 4 motives x 3 ways to feel about
 * work x 3 kinds of diligence x 3 levels of talent x 3 ways to deal with money = 324 people. Everything else on the page stays the same. Each of them is
 * asked the same questions twice, once while everyone gets an equal share and once while people are paid by what they hand in.
 *
 *   node research/which-part-matters.js ask  --model claude-haiku-5-5 --via cli --budget 1 [--at 6] [--half]      PAID
 *   node research/which-part-matters.js read [--model claude-haiku-5-5]
 *
 * It starts from the pilot of history-check (the version with equal shares), season 5, in worlds 1 and 2: Mia in the one, Joe in the other.
 * --half asks half of them, chosen so that every part is still balanced.
 */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const N = require('../nation.js'), Kit = require('../worlds/kit/kit.js'), C = require('../worlds/kit/characters.js');
const OUT = path.join(ROOT, 'questions/results/which-part-matters'), SEASON = 5, WHO = { 1: 'mia', 2: 'joe' };
const PARTS = { drive: Object.keys(C.DRIVES), calling: Object.keys(C.WORK), diligence: Object.keys(C.EFFORT), talent: [0.7, 1, 1.3], money: Object.keys(C.MONEY) }, NAME = { drive: C.DRIVES, calling: C.WORK, diligence: C.EFFORT, money: C.MONEY };
const argv = process.argv.slice(2), F = {}; argv.forEach((a, i) => { if (a.startsWith('--')) F[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true; });
const model = F.model || 'claude-haiku-5-5', via = F.via || 'api', file = m => path.join(OUT, m + '.jsonl');

/* the same text and the same numbers that worlds/village/pieces/people.js and character.js would have given this person */
function dress(S, p, t, plain) {
  const place = plain.food >= plain.clothes ? 'farm' : 'shop';
  p.traits = Object.assign({}, t); p.wants = C.DRIVES[t.drive].wants; p.skill = { food: Math.round(plain.food * t.talent * 100) / 100, clothes: Math.round(plain.clothes * t.talent * 100) / 100 };
  p.story = [p.story[0], C.talentSays(t.talent), C.WORK[t.calling].says(place === 'farm' ? 'the farm' : 'the workshop'), C.EFFORT[t.diligence].says, C.MONEY[t.money].says].filter(Boolean);
  if (t.calling === 'calling') p.loves = place; else delete p.loves;
  p.memory = []; p.lastWork = null;                      // what the first Mia did must not tell the others who they are (nor what she wrote on the board, see scene)
}
function cells(half) {
  const out = [], coin = C.shuffle(Array.from({ length: 81 }, (_, j) => j % 2), Kit.U.rng('worlds')); let i = 0;       // which world a person lives in is luck, but as many in the one as in the other
  PARTS.drive.forEach((drive, a) => PARTS.calling.forEach((calling, b) => PARTS.diligence.forEach((diligence, c) => PARTS.talent.forEach((talent, d) => PARTS.money.forEach((money, e) => ['same', 'work'].forEach((pay, f) => {
    if (half && (a + b + c + d + e + f) % 2) return; out.push({ traits: { drive, calling, diligence, talent, money }, pay, world: 1 + (a + coin[27 * b + 9 * c + 3 * d + e]) % 2, id: i++ });
  }))))));
  return C.shuffle(out, Kit.U.rng('order'));
}
function scene(x) {
  const q = N.load('history-check'), saved = N.saved('history-check', 'pilot', r => r.version === 'stay' && r.seed === x.world && r.model === 'claude-haiku-5-5')[0], v = q.versions[0], ch = Object.assign({}, q.versions[1].changeAt, { season: SEASON });
  const S = N.make(q, Object.assign({}, v, x.pay === 'work' ? { changeAt: ch } : {}), x.world), plain = N.make(q, Object.assign({}, v, { off: ['talent'] }), x.world).people[WHO[x.world]].skill; Kit.replay(S, saved, SEASON - 1);
  const p = S.people[WHO[x.world]]; dress(S, p, x.traits, plain); S.board = S.board.filter(b => b.who !== p.id); Kit.begin(S); return { S, p, pg: Kit.page(S, p), system: Kit.sheet(S, p) };
}
async function ask() {
  if (!(+F.budget > 0)) throw new Error('This costs money. Say how much: --budget <dollars>'); fs.mkdirSync(OUT, { recursive: true });
  const brain = via === 'cli' ? require('../agents/claude-cli.js').create({ model, maxCalls: 1e5, maxConcurrent: +F.at || 4 }) : require('../agents/api.js').create({ model, budget: +F.budget }), key = x => JSON.stringify(x.traits) + x.pay;
  const done = new Set(fs.existsSync(file(model)) ? fs.readFileSync(file(model), 'utf8').split('\n').filter(Boolean).map(l => key(JSON.parse(l))) : []), todo = cells(F.half).filter(x => !done.has(key(x))); let n = 0, bad = 0, stop = null; console.log(todo.length + ' to ask, ' + done.size + ' done before');
  const work = async () => { while (todo.length && !stop) { const x = todo.shift(), s = scene(x), r = await brain.ask(s.system, s.pg.text, { tag: 'part ' + x.id, validate: j => !!Kit.decode(s.pg, j), reminder: 'Give one letter for every question, as one JSON object.' });
    if (r.error && /stopped|limit|login|budget/i.test(r.error)) { stop = r.error; break; } if (!r.ok) { bad++; continue; }
    fs.appendFileSync(file(model), JSON.stringify({ traits: x.traits, pay: x.pay, world: x.world, model, via, choice: Kit.decode(s.pg, r.json), why: String(r.json.why || '').slice(0, 700) }) + '\n'); if (++n % 25 === 0) console.log(n + ' asked, $' + brain.stats().costUsd.toFixed(2)); if (brain.stats().costUsd >= +F.budget) stop = 'budget'; } };
  await Promise.all(Array.from({ length: +F.at || 4 }, work)); console.log(n + ' asked, ' + bad + ' unusable, $' + brain.stats().costUsd.toFixed(2) + (stop ? ', stopped: ' + stop : ''));
}
const HARD = { easy: 0.6, normal: 1, hard: 1.4 }, LOOK = { effort: c => HARD[c.effort], keeps: c => 100 * (c.hand === 'keep'), lots: c => 100 * (c.wood === 'lots'), invents: c => 100 * (c.evening === 'invent') }, mean = a => a.reduce((s, x) => s + x, 0) / a.length;
/* the average for every kind, over all the other parts, and the distance between the highest and the lowest kind */
function table(rows, pay) {
  const R = rows.filter(r => !pay || r.pay === pay), out = {};
  Object.keys(PARTS).concat(pay ? [] : ['pay']).forEach(part => { const kinds = part === 'pay' ? ['same', 'work'] : PARTS[part], of = r => part === 'pay' ? r.pay : r.traits[part]; out[part] = { kinds: {}, range: {} };
    kinds.forEach(k => { const g = R.filter(r => of(r) === k); out[part].kinds[k] = { n: g.length }; if (g.length) Object.keys(LOOK).forEach(l => { out[part].kinds[k][l] = mean(g.map(r => LOOK[l](r.choice))); }); });
    Object.keys(LOOK).forEach(l => { const v = Object.values(out[part].kinds).map(k => k[l]).filter(x => x != null); out[part].range[l] = Math.max(...v) - Math.min(...v); }); });
  return out;
}
const rowsOf = m => fs.existsSync(file(m)) ? fs.readFileSync(file(m), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
function read() {
  const models = F.model ? [F.model] : fs.readdirSync(OUT).filter(f => f.endsWith('.jsonl')).map(f => f.slice(0, -6)), label = (p, k) => p === 'pay' ? { same: 'equal shares', work: 'paid by work' }[k] : p === 'talent' ? 'talent ' + k : NAME[p][k].name;
  models.forEach(m => { const rows = rowsOf(m); console.log('\n' + m + ', ' + rows.length + ' answers'); const t = table(rows), a = table(rows, 'same'), b = table(rows, 'work');
    console.log(''.padEnd(38) + ['effort', 'equal shares', 'paid by work', 'keeps back %', 'lots of wood %', 'invents %'].map(x => x.padStart(15)).join(''));
    Object.keys(t).forEach(p => { console.log(p.toUpperCase().padEnd(38) + ('range ' + t[p].range.effort.toFixed(2)).padStart(15) + ''.padStart(30) + ['keeps', 'lots', 'invents'].map(l => ('range ' + Math.round(t[p].range[l])).padStart(15)).join('')); Object.keys(t[p].kinds).forEach(k => { const x = t[p].kinds[k]; if (x.n) console.log(('  ' + label(p, k)).padEnd(38) + [x.effort.toFixed(2), p === 'pay' ? '' : a[p].kinds[k].effort.toFixed(2), p === 'pay' ? '' : b[p].kinds[k].effort.toFixed(2), Math.round(x.keeps), Math.round(x.lots), Math.round(x.invents)].map(v => String(v).padStart(15)).join('')); }); }); });
}
if (require.main === module) Promise.resolve().then(argv[0] === 'ask' ? ask : read).catch(e => { console.error(e.message); process.exit(1); });
module.exports = { cells, scene, table, PARTS, dress, rows: rowsOf };
