#!/usr/bin/env node
/*
 * AI Nation from the command line. Everything is free except `run --live`.
 *
 *   node nation.js list                              the questions
 *   node nation.js explain ai-socialism            what it asks, what is compared, and what would be a yes or a no
 *   node nation.js show ai-socialism plan-real mia exactly what the AI that plays Mia reads (season 1; --season 4 for a later one)
 *   node nation.js practice ai-socialism           plays every version with scripted players who answer at random: does the simulator run?
 *   node nation.js cost ai-socialism [--model m]   calls and dollars for the pilot and for the full run
 *   node nation.js check                             are all the questions complete and answerable?
 *   node nation.js lock ai-socialism               fix the question, the predictions and the code before the full run
 *   node nation.js run ai-socialism --stage pilot --model claude-haiku-5-5 --budget 2 --live [--only plan-real,market-real]    PAID
 *                                                    (--via cli uses the `claude` command and its subscription instead of an API key)
 *   node nation.js report ai-socialism --stage pilot
 *   node nation.js who ai-socialism                  what the different kinds of people did: do the lazy ones really work less?
 */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const Kit = require('./worlds/kit/kit.js'), COST = require('./research/core/cost.js'), AN = require('./research/core/analyse.js'), { BANNED } = require('./research/core/drive.js'), P = require('./worlds/village/players.js');
const Q = path.join(__dirname, 'questions'), OUT = process.env.NATION_RESULTS || path.join(Q, 'results'), WORLDS = { village: './worlds/village/village.js', pot: './worlds/pot/pot.js', race: './worlds/race/race.js' };
const ORDER = ['human-check', 'history-check', 'ai-socialism', 'pay-by-work', 'capitalism', 'robots', 'income', 'power', 'reporter', 'needed', 'race'];          // the same order as on the web pages
const ids = () => fs.readdirSync(Q).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)).sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99);
const load = id => { if (ids().indexOf(id) < 0) throw new Error('No question "' + id + '". There are: ' + ids().join(', ')); return require(path.join(Q, id + '.js')); };
const worldOf = q => require(WORLDS[q.world]);
const make = (q, v, seed, seasons) => Kit.create(worldOf(q), { set: v.set, on: (q.on || []).concat(v.on || []), off: (q.off || []).concat(v.off || []), seasons: seasons || q.seasons, seed, changeAt: v.changeAt });
const versionOf = (q, id) => { const v = q.versions.find(x => x.id === id); if (!v) throw new Error('No version "' + id + '". There are: ' + q.versions.map(x => x.id).join(', ')); return v; };
const usd = x => x < 0.01 ? '<$0.01' : '$' + x.toFixed(2), r1 = x => Math.round(x * 10) / 10;

function check(q) {
  const bad = [], cells = new Set();
  ['id', 'title', 'ask', 'why', 'versions', 'outcomes', 'guesses', 'pilot', 'main'].forEach(k => { if (!q[k]) bad.push('has no ' + k); });
  q.versions.forEach(v => { const c = JSON.stringify(v.cell); if (v.after && (!v.changeAt || !q.versions.some((x, i) => x.id === v.after && i < q.versions.indexOf(v)))) bad.push(v.id + ' starts from "' + v.after + '", which has to be an earlier version, and needs a changeAt'); if (cells.has(c)) bad.push('two versions share the cell ' + c); cells.add(c); });
  q.main.forEach(s => { if (s < 1001) bad.push('seed ' + s + ' in the full run: those start at 1001'); }); q.pilot.forEach(s => { if (s > 1000) bad.push('the pilot uses the kept-back seed ' + s); });
  const seen = {};
  q.versions.forEach(v => { const S = Kit.runScripted(make(q, v, 1), P.random(1)), o = Kit.outcomes(S); seen[v.id] = o; q.outcomes.forEach(x => { if (o[x.id] == null) bad.push(v.id + ' does not count "' + x.id + '"'); });
    const S2 = make(q, v, 2); Kit.begin(S2); Kit.here(S2).forEach(p => { const m = BANNED.exec(Kit.sheet(S2, p) + Kit.page(S2, p).text); if (m) bad.push(v.id + ': ' + p.name + ' reads the word "' + m[0] + '"'); }); });
  const rows = []; q.versions.forEach(v => [1, 2, 3, 4, 5, 6].forEach(s => rows.push({ cell: v.cell, seed: s, outcomes: Kit.outcomes(Kit.runScripted(make(q, v, s), P.random(s))) })));
  AN.all(rows, spec(q)).forEach(r => { if (r.label === 'no data') bad.push('the prediction "' + r.id + '" cannot be answered with these versions'); });
  return bad;
}
const spec = q => ({ outcomes: q.outcomes, hypotheses: q.guesses, factors: q.versions.reduce((f, v) => { Object.keys(v.cell).forEach(k => { f[k] = f[k] || { levels: [] }; if (f[k].levels.indexOf(v.cell[k]) < 0) f[k].levels.push(v.cell[k]); }); return f; }, {}) });

// every file that can change what a player reads, what the world does or how the answer is judged
function hash(q) {
  const seen = new Set(), walk = f => { if (seen.has(f) || !f.startsWith(__dirname) || f.includes('node_modules')) return; seen.add(f); const m = require.cache[f]; if (m) m.children.forEach(c => walk(c.id)); };
  worldOf(q); ['worlds/kit/kit.js', WORLDS[q.world], 'research/core/analyse.js', 'questions/' + q.id + '.js'].forEach(f => walk(path.join(__dirname, f)));
  const h = crypto.createHash('sha256'); [...seen].sort().forEach(f => h.update(path.relative(__dirname, f)).update(fs.readFileSync(f))); return { hash: h.digest('hex').slice(0, 16), files: seen.size };
}
const lockFile = q => path.join(Q, q.id + '.lock.json'), dirOf = (q, stage) => path.join(OUT, q.id, stage);
const fileOf = (q, stage, r) => path.join(dirOf(q, stage), r.version + '-' + r.seed + '-' + r.model + ((r.via || 'api') === 'api' ? '' : '-' + r.via) + '.json.gz');
// a run is about 700 KB of text, so it is saved zipped (gunzip -c <file> reads one). Older ones may still be plain.
const put = (f, x) => fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(x), { level: 9 })), get = f => fs.existsSync(f) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')) : JSON.parse(fs.readFileSync(f.replace(/\.gz$/, ''), 'utf8')), has = f => fs.existsSync(f) || fs.existsSync(f.replace(/\.gz$/, ''));
const rowsOf = (q, stage) => { const f = path.join(dirOf(q, stage), 'runs.jsonl'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []; };

async function estimate(q, model, stage, only) {
  let low = 0, high = 0, calls = 0; const seeds = q[stage].length, vs = q.versions.filter(v => !only || only.indexOf(v.id) >= 0);
  for (const v of vs) { const b = Kit.mockBrain(1), S = make(q, v, 1); if (v.after) { S.seasons = v.changeAt.season - 1; Kit.runScripted(S, P.random(1)); S.seasons = q.seasons; } await Kit.runWithAI(S, () => b); const m = b.stats(), one = { calls: m.calls, inChars: m.inChars, cachedChars: 0, outChars: m.outChars + 150 * m.calls }; low += COST.perRun(one, model, COST.THINK.low) * seeds; high += COST.perRun(one, model, COST.THINK.high) * seeds; calls += m.calls * seeds; }
  return { low, high, calls, runs: vs.length * seeds };
}

const saved = (id, stage, only) => { const q = load(id); return rowsOf(q, stage || 'pilot').filter(r => r.outcomes && (!only || only(r))).map(r => get(fileOf(q, stage || 'pilot', r))); };          // finished runs, with every decision

const cmds = {
  list() { ids().forEach(id => { const q = load(id); console.log(id.padEnd(16) + q.title); }); },
  explain(id) {
    const q = load(id); console.log('\n' + q.title.toUpperCase() + '\n\n' + q.ask + '\n\nWhy: ' + q.why + '\n\nWe compare:'); q.versions.forEach(v => console.log('  - ' + v.name)); console.log('\nWe measure:'); q.outcomes.forEach(o => console.log('  - ' + o.name + ': ' + o.plain + ' (differences below ' + o.sesoi + ' don\'t count)')); console.log('\nOur predictions, written down in advance:');
    q.guesses.forEach((g, i) => console.log('  ' + (i + 1) + '. ' + g.plain + ' ' + g.why + '\n     If we\'re right: ' + g.yes + '\n     If we\'re wrong: ' + g.no));
    if (q.needs) console.log('\nRun these first: ' + q.needs.join(', ')); console.log('\nPilot: ' + q.versions.length * q.pilot.length + ' runs. Full run: ' + q.versions.length * q.main.length + ' runs, in worlds that nobody has looked at yet.\n');
  },
  show(id, vid, who) {
    const q = load(id), v = versionOf(q, vid || q.versions[0].id), S = make(q, v, 1), at = +flags.season || 1; if (at > 1) { S.seasons = at - 1; Kit.runScripted(S, P.sheet(1)); S.seasons = q.seasons; } Kit.begin(S);
    const p = S.people[who || S.order[0]]; if (!p) throw new Error('Nobody is called "' + who + '". There are: ' + S.order.join(', ')); console.log('--- the sheet of ' + p.name + ' ---\n\n' + Kit.sheet(S, p) + '\n\n--- the page for this turn ---\n\n' + Kit.page(S, p).text);
  },
  async practice(id) {
    const q = load(id); console.log('Scripted players answer at random. This tests the simulator, and says nothing about the question.\n');
    for (const v of q.versions) { const b = Kit.mockBrain(1), S = make(q, v, 1); await Kit.runWithAI(S, () => b); const o = Kit.outcomes(S); console.log('  ' + v.name.padEnd(44) + b.stats().calls + ' answers, ' + S.events.length + ' events, ' + S.frames.length + ' turns  ok'); q.outcomes.forEach(x => { if (o[x.id] == null) throw new Error(v.id + ' does not count ' + x.id); }); }
  },
  async cost(id) {
    const model = flags.model || 'claude-haiku-5-5';
    for (const x of id ? [id] : ids()) { const q = load(x); for (const st of ['pilot', 'main']) { const e = await estimate(q, model, st); console.log(x.padEnd(16) + (st === 'main' ? 'full run' : 'pilot').padEnd(11) + String(e.runs).padStart(4) + ' runs ' + String(e.calls).padStart(7) + ' calls   ' + usd(e.low) + ' to ' + usd(e.high)); } } console.log('\nModel: ' + model + '. Low: the model thinks for about 150 tokens per answer. High: 900.');
  },
  check(id) { let n = 0; (id ? [id] : ids()).forEach(x => { const b = check(load(x)); n += b.length; console.log((b.length ? 'NOT OK  ' : 'ok      ') + x + b.map(t => '\n          ' + t).join('')); }); if (n) process.exitCode = 1; },
  lock(id) { const q = load(id), b = check(q); if (b.length) throw new Error('Not complete: ' + b.join('; ')); if (rowsOf(q, 'main').length) throw new Error('The full run has already started. Locking the predictions after looking at results is worth nothing.'); const h = hash(q); fs.writeFileSync(lockFile(q), JSON.stringify({ id: q.id, hash: h.hash, files: h.files, at: new Date().toISOString() }, null, 2) + '\n'); console.log('Locked ' + q.id + ' (' + h.hash + ', ' + h.files + ' files). Any change to them now stops the real test.'); },
  async run(id) {
    const q = load(id), stage = flags.stage || 'pilot', model = flags.model || 'claude-haiku-5-5', only = flags.only ? String(flags.only).split(',') : null, budget = +flags.budget, via = flags.via || 'api'; if (only) only.forEach(v => versionOf(q, v)); if (stage !== 'pilot' && stage !== 'main') throw new Error('--stage is pilot or main');
    const e = await estimate(q, model, stage, only); console.log(q.title + '\n' + stage + ': ' + e.runs + ' runs, about ' + e.calls + ' calls to ' + model + ', ' + usd(e.low) + ' to ' + usd(e.high));
    if (!flags.live) return console.log('\nNothing was run and nothing was paid. Add --live and --budget <dollars> to run it for real.'); if (!(budget > 0)) throw new Error('A paid run needs --budget <dollars>.');
    if (stage === 'main') { if (!fs.existsSync(lockFile(q))) throw new Error('The full run needs a lock first: node nation.js lock ' + id); const l = JSON.parse(fs.readFileSync(lockFile(q), 'utf8')); if (l.hash !== hash(q).hash) throw new Error('Something changed since the lock. Look at it, and lock again before you look at any result.'); }
    if (flags.via === 'mock' && !process.env.NATION_RESULTS) throw new Error('--via mock is for the tests and must not write into the real results.');
    const brain = flags.via === 'mock' ? Object.assign(Kit.mockBrain(1), { stats: () => ({ costUsd: 0 }) }) : flags.via === 'cli' ? require('./agents/claude-cli.js').create({ model, maxCalls: 1e5, maxConcurrent: +flags.at || 4 }) : require('./agents/api.js').create({ model, budget }), dir = dirOf(q, stage), done = new Set(rowsOf(q, stage).filter(r => r.outcomes && r.model === model && (r.via || 'api') === via).map(r => r.version + '|' + r.seed)); fs.mkdirSync(dir, { recursive: true });
    for (const seed of q[stage]) for (const v of q.versions.filter(x => !only || only.indexOf(x.id) >= 0)) {          // all versions of one world first, so a stop never leaves a comparison half done
      if (done.has(v.id + '|' + seed)) continue; const before = brain.stats().costUsd, S = make(q, v, seed), base = v.after && fileOf(q, stage, { version: v.after, seed, model, via });
      if (base) { if (!has(base)) throw new Error('"' + v.id + '" starts from the first seasons of "' + v.after + '", so run that one first (world ' + seed + ').'); Kit.replay(S, get(base), v.changeAt.season - 1); }
      await Kit.runWithAI(S, () => brain, { onSeason: s => { process.stdout.write('\r  ' + v.name + ', world ' + seed + ': turn ' + s.season + '   '); if (flags.via === 'cli' && brain.stats().costUsd >= budget) s.stopped = 'budget'; } });
      if (S.stopped) { console.log('\nStopped: ' + S.stopped + '. This run does not count. Finished runs are kept; start again to go on.'); break; }
      const row = { question: q.id, version: v.id, after: v.after, cell: v.cell, seed, model, via, outcomes: Kit.outcomes(S), defaults: S.decisions.filter(d => d.usedDefault).length, answers: S.decisions.length, people: S.order.filter(id => S.people[id].traits).map(id => Object.assign({ id, skill: S.people[id].skill }, S.people[id].traits)), usd: brain.stats().costUsd - before, code: hash(q).hash, at: new Date().toISOString() };
      put(fileOf(q, stage, row), { row, frames: S.frames, events: S.events, decisions: S.decisions, board: S.board }); fs.appendFileSync(path.join(dir, 'runs.jsonl'), JSON.stringify(row) + '\n'); console.log(usd(row.usd));
    }
    console.log('Spent ' + usd(brain.stats().costUsd) + '. Now: node nation.js report ' + id + ' --stage ' + stage);
  },
  who(id) {
    const C = require('./worlds/kit/characters.js'), q = load(id), stage = flags.stage || 'pilot', rows = rowsOf(q, stage).filter(r => r.people && r.people.length); if (!rows.length) return console.log('No ' + stage + ' runs with characters yet.');
    const NAMES = { drive: C.DRIVES, calling: C.WORK, diligence: C.EFFORT, money: C.MONEY }, HARD = { easy: 0.6, normal: 1, hard: 1.4 }, SHOW = { effort: ['effort', c => HARD[c.effort]], easy: ['easy %', c => c.effort && 100 * (c.effort === 'easy')], hard: ['hard %', c => c.effort && 100 * (c.effort === 'hard')], keep: ['keeps back %', c => c.hand && 100 * (c.hand === 'keep')], half: ['hides tax %', c => c.honest && 100 * (c.honest === 'half')], save: ['saves %', c => c.purse && ({ spend: 0, little: 20, half: 50, save: 80 })[c.purse]], lots: ['lots of wood %', c => c.wood && 100 * (c.wood === 'lots')], give: ['gives %', c => c.give && 5 * c.give] };
    for (const model of [...new Set(rows.map(r => r.model))]) for (const v of flags.each ? q.versions : [null]) {
      const cell = {}; rows.filter(r => r.model === model && (!v || r.version === v.id)).forEach(r => { const f = get(fileOf(q, stage, r)), P = r.people.reduce((o, p) => { o[p.id] = p; return o; }, {}); f.decisions.forEach(d => { const p = P[d.who]; if (!p) return; Object.keys(NAMES).forEach(t => { if (p[t] == null) return; const k = t + '|' + p[t], c = cell[k] = cell[k] || { n: 0 }; c.n++; Object.keys(SHOW).forEach(s => { const x = SHOW[s][1](d.choice); if (x == null || x === '' || x !== x || x === undefined) return; c[s] = c[s] || []; c[s].push(+x); }); }); }); });
      const cols = Object.keys(SHOW).filter(s => Object.values(cell).some(c => c[s])); if (!Object.keys(cell).length) continue; console.log('\n' + model + (v ? ', ' + v.name : '') + '\n' + ''.padEnd(40) + cols.map(s => SHOW[s][0].padStart(15)).join(''));
      Object.keys(NAMES).forEach(t => Object.keys(NAMES[t]).forEach(k => { const c = cell[t + '|' + k]; if (c) console.log(NAMES[t][k].name.padEnd(40) + cols.map(s => (c[s] ? (x => s === 'effort' ? x.toFixed(2) : Math.round(x))(c[s].reduce((a, b) => a + b, 0) / c[s].length) + '' : '').padStart(15)).join('')); }));
    }
  },
  report(id) {
    const q = load(id), stage = flags.stage || 'pilot', rows = rowsOf(q, stage).filter(r => r.outcomes); if (!rows.length) return console.log('No ' + stage + ' runs yet.'); console.log('\n' + q.title + '\n' + stage + ', ' + rows.length + ' runs. ' + (stage === 'pilot' ? 'A pilot only tells us whether the experiment works. It does not answer the question.\n' : '\n'));
    const models = [...new Set(rows.map(r => r.model))];          // never averaged together: two models can disagree completely
    for (const model of models) { if (models.length > 1) console.log('With ' + model); console.log(''.padEnd(46) + q.outcomes.map(o => o.name.padStart(20)).join('')); q.versions.forEach(v => { const m = rows.filter(r => r.version === v.id && r.model === model); if (m.length) console.log(v.name.padEnd(46) + q.outcomes.map(o => String(r1(m.reduce((s, r) => s + r.outcomes[o.id], 0) / m.length)).padStart(20)).join('')); }); console.log(); }
    const d = rows.reduce((s, r) => s + r.defaults, 0), a = rows.reduce((s, r) => s + r.answers, 0); console.log('Unusable answers: ' + d + ' of ' + a + ' (' + r1(100 * d / a) + '%). Above 2%, we stop and find out why.'); if (stage === 'pilot') return;
    for (const model of models) { console.log('\nThe predictions, with ' + model); AN.all(rows.filter(r => r.model === model), spec(q)).forEach(r => { const g = q.guesses.find(x => x.id === r.id); console.log((r.label || '').toUpperCase() + ': ' + g.plain + '\n   ' + (r.mean == null ? '' : 'difference ' + r1(r.mean) + ' (95% range ' + r1(r.lo) + ' to ' + r1(r.hi) + '), ' + r.n + ' worlds')); }); }
  }
};
const argv = process.argv.slice(2), flags = {}, pos = []; for (let i = 1; i < argv.length; i++) { if (argv[i].startsWith('--')) { const v = argv[i + 1]; if (v && !v.startsWith('--')) { flags[argv[i].slice(2)] = v; i++; } else flags[argv[i].slice(2)] = true; } else pos.push(argv[i]); }
if (require.main === module) { const c = cmds[argv[0]]; if (!c) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].split('\n').slice(2).map(l => l.replace(/^ \*? ?/, '')).join('\n')); } else Promise.resolve().then(() => c(...pos)).catch(e => { console.error(e.message); process.exit(1); }); }
module.exports = { load, ids, check, make, estimate, hash, saved };
