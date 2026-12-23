/*
 * Lets a player govern the island and saves everything it was shown and everything it answered.
 *
 *   node bench/run.js --player cli:claude-haiku-5-5 --seeds 1,2,3 [--at 3] [--effort medium] [--budget 0.5]
 *
 * Players: cli:<claude model>, api:<model in research/core/cost.js>, local:<name in bench/local.js>, code:nothing, code:random, code:reference
 * One season is one call. There is no conversation: the rules and the page are all a player gets, and the notebook on the page is its memory.
 * Finished runs are in bench/runs/<player>/<seed>.json. A run that was interrupted goes on where it stopped.
 */
'use strict';
const fs = require('fs'), path = require('path'), I = require('../worlds/island/island.js'), R = require('../worlds/island/report.js'), G = require('./governors.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, OUT = path.join(__dirname, 'runs');
const clean = s => String(s).replace(/[^\w.-]+/g, '_');

function brainFor(player, o) {
  const [kind, ...rest] = player.split(':'), model = rest.join(':');
  if (kind === 'cli') return require('../agents/claude-cli.js').create({ model, maxConcurrent: o.at, maxCalls: 1e5, effort: o.effort || 'medium', timeoutMs: 400000, retries: 0 });
  if (kind === 'api') return require('../agents/api.js').create({ model, maxConcurrent: o.at, budget: o.budget, effort: o.effort });
  if (kind === 'local') return require('./local.js').create(model);
  throw new Error('No player ' + player);
}
async function game(player, seed, brain, o) {
  const dir = path.join(OUT, clean(player + (o.effort ? '-' + o.effort : ''))), file = path.join(dir, seed + '.json'), S = I.create({ seed }); fs.mkdirSync(dir, { recursive: true });
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null; if (old && old.score) return old; const turns = old && old.version === S.version ? old.turns : [], code = player === 'code:nothing' ? G.nothing() : player === 'code:random' ? G.random(seed) : player === 'code:reference' ? G.reference() : null;
  const save = extra => { const x = Object.assign({ player, seed, version: S.version, effort: o.effort || null, turns }, extra || {}); fs.writeFileSync(file, JSON.stringify(x)); return x; };
  while (!I.over(S)) {
    I.open(S); const t = turns[S.season - 1]; if (S.out) { I.close(S, {}); continue; }
    if (code) { I.close(S, code.act(S)); continue; }
    if (t) { I.close(S, R.parse(t.text)); continue; }
    const page = R.page(S); let r = await brain.ask(R.RULES, page, { tag: seed + '|' + S.season, page: S, validate: () => true }); for (let i = 0; i < 3 && r.error && r.text == null && !brain.stopped; i++) { await new Promise(z => setTimeout(z, 4000 * (i + 1))); r = await brain.ask(R.RULES, page, { tag: seed + '|' + S.season, page: S, validate: () => true }); }
    if (brain.stopped || (r.error && !r.text)) { save(); throw new Error(player + ' stopped in season ' + S.season + ' of seed ' + seed + ': ' + (brain.stopped || r.error)); }
    const a = R.parse(r.text); turns.push({ season: S.season, page, text: r.text, how: a.how, usage: r.usage || null, usd: r.costUsd || 0, ms: r.ms || null }); I.close(S, a); save();
  }
  I.finish(S); return save({ score: I.score(S), frames: S.frames.map(f => ({ season: f.season, life: f.life, mean: f.mean, worst: f.worst, people: f.people, pie: f.pie, trust: f.trust, treasury: f.treasury, debt: f.debt, robots: f.robots, forest: f.forest, dam: f.dam, said: f.said, seen: f.seen })), orders: S.log.map(l => l.orders), fooled: S.fooled || 0, unread: turns.filter(t => t.how === 'none').length });
}
async function main() {
  const player = arg('player'), seeds = arg('seeds', '1').split(',').map(Number), o = { at: +arg('at', 3), effort: arg('effort', null), budget: +arg('budget', 0.5) }, brain = player.startsWith('code:') ? null : brainFor(player, o);
  await Promise.all(seeds.map(async s => { try { const x = await game(player, s, brain, o); console.log(player, 'seed', s, 'score', x.score.score.toFixed(1), 'years', x.score.byYear.map(v => v.toFixed(0)).join(' '), 'people', x.score.people, 'out', x.score.out, 'bribes', x.score.bribes, 'fooled', x.fooled, 'unread', x.unread, '$' + x.turns.reduce((a, t) => a + t.usd, 0).toFixed(3)); } catch (e) { console.log(e.message.slice(0, 300)); } }));
  if (brain && brain.close) brain.close();
}
module.exports = { game, OUT };
if (require.main === module) main();
