'use strict';
/*
 * Two published stories, read with our race model. No language model is asked anything.
 *
 *   AI 2027       Kokotajlo, Alexander, Larsen, Lifland and Dean (April 2025). A race. Its authors: "not a recommendation".
 *   AI 2040       Larsen, Dean, Halstead, Lifland, Greenblatt and Kokotajlo (2026). A deal. Its authors: "primarily a recommendation, not a prediction".
 *
 *   node research/branches/race/story.js [--quick]       writes research/results/race/story.json and story.md
 *
 * Two questions:
 *   1. THE CLOCK. If AI makes AI research M times faster, how late may the inspector's answer still come?
 *      One step of our world is half a year of research at today's speed. At M times that speed the same step takes 6 / M months.
 *      A cheater at full speed gains 2 levels a step on a lab that keeps its word, so a lead of 12 takes 6 steps. An answer that comes after that
 *      moment is worth nothing. The break of the first step is therefore only useful to know if the answer takes at most (steps to win - 2) steps.
 *      That is a bound: arithmetic, no payoffs. `check` compares it with the solver, which knows the payoffs.
 *      It is generous, because it lets the engineers who check get M times faster too. `slowChecks` leaves them at today's speed.
 *   2. THE INSPECTOR. AI 2040 gives its own guess of how likely a hidden project is to be found. Is that enough in our worlds?
 *      And what if the cheater has few chips, so that its hidden lab is only half as fast?
 *
 * This is EXPLORATORY. We read both stories after the model was built, and chose these questions after we had seen the middle world.
 */
const fs = require('fs'), path = require('path');
const G = require('./game.js'), spec = require('./spec.js'), core = require('../../core/index.js');
const P = Object.fromEntries(spec.params.map(p => [p.id, p.def])), STEP = 6, FEW = 2;      // FEW: hidden labs add at most 3 levels a step instead of 4

/* The speed-up of ALGORITHMIC progress is the story's number. It also says that half of all progress comes from more computers, which do not come
 * faster ("Compute is only scaling at the normal speed, so total progress is sped up by AIs by about 5x", when algorithms go 10 times faster).
 * So all progress together goes (M + 1) / 2 times faster. */
const AI2027 = [
  { when: 'Before', algo: 1, what: 'People do the research', quote: '' },
  { when: 'Early 2026', algo: 1.5, what: 'Agent-1 helps', quote: 'algorithmic progress 50% faster' },
  { when: 'January 2027', algo: 3, what: 'Agent-2', quote: 'Agent-2 can now triple it' },
  { when: 'March 2027', algo: 4, what: 'Agent-3', quote: 'by “only” 4x' },
  { when: 'June 2027', algo: 10, what: 'Agent-3, many copies', quote: 'The AI R&D progress multiplier is now 10x' },
  { when: 'August 2027', algo: 25, what: 'Both sides think about a treaty', quote: 'a 10x research progress multiplier compared to America’s 25x' },
  { when: 'September 2027', algo: 50, what: 'Agent-4', quote: 'speed up the overall rate of algorithmic progress by about 50x' }
];
const ENDINGS = [
  { when: 'October 2027, slowdown ending', algo: 20, what: 'Safer-1 replaces Agent-4', quote: 'Safer-1 has just barely reached 20x' },
  { when: 'February 2028, slowdown ending', algo: 200, what: 'Safer-3', quote: 'with a progress multiplier of 200x' }
];
// AI 2040, supplement "Covert AI Projects": chance that a hidden project is found within three years, by the size of the sites. "highly speculative", they write.
const AI2040 = [
  { mw: 10, sites: 1, p3: 0.20, name: 'smallest: one site of 10 megawatts' },
  { mw: 1000, sites: 1, p3: 0.40, name: 'one site of 1,000 megawatts' },
  { mw: 1000, sites: 100, p3: 0.85, name: 'largest: a hundred sites of 1,000 megawatts' }
];
const perHalfYear = p3 => 1 - Math.pow(1 - p3, 1 / 6);

function clock(algo) {
  const all = (algo + 1) / 2, step = STEP / all, tau = G.breakout(G.world(P, { rsi: 'weak' })).tau;
  // checks stay at today's speed: they rise 2 / all levels per step instead of 2, and a lab that keeps its word goes no faster than they do
  const slowTau = Math.ceil(P.lead / (G.ADD[G.FULL] - G.RISE / all) - 1e-9);
  return { algo, all, step, tau, breakout: tau * step, wait: Math.max(0, tau - 2) * step, slowChecks: Math.max(0, slowTau - 2) * step };
}
// the same clock in the solver: a year still counts as a year for the money, so labs are more patient per step
function fast(all) { const g = G.world(P, { rsi: 'weak' }); g.disc = Math.pow(g.disc, 1 / all); g.S *= all; return g; }
const both = (g, F, L) => G.deal(g, F, true).holds || G.deal(g, L, true).holds;
function longest(g, F, L) { let w = -1; for (let m = 0; m <= 11; m++) { if (both(Object.assign({}, g, { m, d: 1 }), F, L)) w = m; else break; } return w; }

// Does the deal hold with this inspector? null when the answer changes with the number of half-years left.
function holds(g, F, L) {
  const n = Math.max(F.views.length, L.views.length), at = (E, i) => E.views[Math.min(i, E.views.length - 1)], x = both(g, at(F, n - 1), at(L, n - 1));
  for (let i = 0; i < n - 1; i++) if (both(g, at(F, i), at(L, i)) !== x) return null;
  return x;
}

function run(quick) {
  const line = AI2027.map(e => Object.assign({}, e, clock(e.algo))), ends = ENDINGS.map(e => Object.assign({}, e, clock(e.algo)));
  // the solver, where it comes to rest. Above about 6 times it finds several equilibria and jumps between them, so we do not use it there.
  const check = [1, 1.25, 2, 2.5, 5.5].map(all => { const g = fast(all), F = G.equilibrium(g, 'fast', 4000), L = G.equilibrium(g, 'slow', 4000); return { all, steps: longest(g, F, L), months: longest(g, F, L) * STEP / all, settled: L.settled, needed: [0, 1, 2, 4].map(m => G.needed(Object.assign({}, g, { m }), F, L).d) }; });

  // The other reading of the danger: 11% per half-year of calendar time, however much research fits into it.
  const perMonth = [1, 1.25, 1.5, 2, 2.5].map(all => { const g = fast(all); g.p = 1 - Math.pow(1 - g.p, 1 / all); return { all, needed: G.needed(g, G.equilibrium(g, 'fast', 4000), G.equilibrium(g, 'slow', 4000)).d }; });

  const D = [{ d: 0, name: 'no inspector at all' }].concat(AI2040.map(x => ({ d: perHalfYear(x.p3), name: 'AI 2040, ' + x.name })), [{ d: 0.5, name: 'finds every second break' }, { d: 0.9, name: 'finds nine in ten' }]);
  const mid = (secret, rsi) => { const g = Object.assign(G.world(P, { rsi }), { secret }), F = G.equilibrium(g, 'fast'), L = G.equilibrium(g, 'slow'); return { tau: G.breakout(g).tau, needed: G.needed(g, F, L).d }; };
  const middle = ['weak', 'middle', 'strong'].map(rsi => ({ rsi, full: mid(G.FULL, rsi), few: mid(FEW, rsi) }));
  const swept = spec.params.filter(p => !['delaySlow', 'hazardLow', 'openLag', 'detect'].includes(p.id)), N = quick ? 40 : 1000, NH = quick ? 20 : 300, sweep = (rsi, n) => Object.fromEntries(['flat', 'middle'].map(w => {
    const rows = D.map(() => ({ full: [], few: [] }));
    core.beliefs.draw(swept, n, 'race|story', w).forEach(q => {
      const p = Object.assign({}, P, q), base = G.world(p, { rsi }), F = G.equilibrium(base, 'fast'), L = G.equilibrium(base, 'slow');
      D.forEach((x, i) => { rows[i].full.push(holds(Object.assign({}, base, { d: x.d }), F, L)); rows[i].few.push(holds(Object.assign({}, base, { d: x.d, secret: FEW }), F, L)); });
    });
    const share = l => { const ok = l.filter(x => x !== null); return Object.assign(core.beliefs.share(ok), { unclear: 1 - ok.length / l.length }); };
    return [w, rows.map(r => ({ full: share(r.full), few: share(r.few) }))];
  }));
  return { N, NH, line, ends, check, perMonth, middle, inspectors: D, worlds: sweep('weak', N), helped: sweep('strong', NH) };
}

const plain = (x, d) => String(+x.toFixed(d)), months = x => x >= 2 ? plain(x, x < 10 ? 1 : 0) + ' months' : x * 52 / 12 >= 1.95 ? plain(x * 52 / 12, 0) + ' weeks' : plain(x * 365 / 12, 0) + ' days', pc = x => (100 * x).toFixed(0) + '%', show = d => d == null ? 'none' : pc(d);
function write(r) {
  const row = c => '| ' + c.join(' | ') + ' |', table = (h, b) => [row(h), row(h.map(() => '---')), ...b.map(row)].join('\n'), two = (o, i, k) => pc(o.flat[i][k].share) + ' / ' + pc(o.middle[i][k].share);
  return ['# Two published stories, read with the race model', '', 'Maths only. No language model was asked. Exploratory: we read both stories after the model was built. Written by `node research/branches/race/story.js`.', '',
    '## 1. AI 2027: how late may the inspector\'s answer come?', '', '"All progress" counts the computers too, as the story does. The last two columns are bounds: a later answer cannot help, an earlier one may still not be enough.', '',
    table(['Date in the story', 'What happens', 'Algorithms', 'All progress', 'A cheater has won after', 'Longest useful wait', 'The same, if the checks stay as slow as today'], r.line.concat(r.ends).map(e => [e.when, e.what, e.algo + 'x', e.all + 'x', months(e.breakout), '**' + months(e.wait) + '**', months(e.slowChecks)])), '',
    '**Does the solver agree?** It knows the payoffs, and money a year later still counts as money a year later. We use it only up to 5.5 times. Above about 6 times the game has several answers and the solver jumps between them.', '',
    table(['All progress', 'longest wait that still works if every break is found', 'in months', 'needed chance of finding a break per step: result at once', 'after 1 step', 'after 2', 'after 4'], r.check.map(c => [c.all + 'x', c.steps + ' steps', c.months.toFixed(1), ...c.needed.map(show)])), '',
    'Here the danger belongs to a step of progress: the same 11% for every step, however short. If it belongs to the calendar instead (11% per half-year, however much research fits into it), speed makes racing look safer and a deal harder. Needed chance with a result after 1 step: ' + r.perMonth.map(x => x.all + 'x: ' + show(x.needed)).join(', ') + '. "none" means that no inspector is enough.', '',
    '## 2. AI 2040: is their inspector good enough for our worlds?', '', 'They guess the chance that a hidden project is found within three years. We turn it into a chance per half-year, as if it were the same in every half-year. They call these numbers "highly speculative".', '',
    table(['Size', 'found within 3 years (theirs)', 'per half-year (ours)'], AI2040.map(x => [x.name, pc(x.p3), (100 * perHalfYear(x.p3)).toFixed(1) + '%'])), '',
    'Our middle world. "Few chips" means that the hidden lab adds at most 3 levels a step instead of 4, so it gains on the honest lab half as fast.', '',
    table(['Help from AI', 'full speed: cheater has won after', 'needed chance of finding a break', 'few chips: cheater has won after', 'needed chance'], r.middle.map(m => [{ weak: 'none', middle: 'some, builders only', strong: 'strong, builders only' }[m.rsi], m.full.tau + ' half-years', show(m.full.needed), m.few.tau + ' half-years', show(m.few.needed)])), '',
    'Random worlds, ' + r.N + ' in each draw, flat / middle. No AI help. Results take up to 2 half-years. Share of worlds in which the deal holds:', '',
    table(['Inspector', 'chance per half-year', 'the cheater can go at full speed', 'the cheater has few chips'], r.inspectors.map((x, i) => [x.name, (100 * x.d).toFixed(0) + '%', two(r.worlds, i, 'full'), two(r.worlds, i, 'few')])), '',
    'The same with strong help from AI for the builders only (' + r.NH + ' worlds in each draw):', '',
    table(['Inspector', 'chance per half-year', 'the cheater can go at full speed', 'the cheater has few chips'], r.inspectors.map((x, i) => [x.name, (100 * x.d).toFixed(0) + '%', two(r.helped, i, 'full'), two(r.helped, i, 'few')])), '',
    'Worlds without a clear answer are left out (at most ' + pc(Math.max(...[r.worlds, r.helped].flatMap(o => ['flat', 'middle'].flatMap(w => o[w].flatMap(x => [x.full.unclear, x.few.unclear]))))) + ' of them in any cell).', ''].join('\n');
}
module.exports = { AI2027, ENDINGS, AI2040, clock, fast, longest, holds, perHalfYear, run, write, months, FEW };
if (require.main === module) {
  const quick = process.argv.includes('--quick'), r = run(quick), dir = path.join(__dirname, '../../results/race'), md = write(r);
  if (!quick) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'story.json'), JSON.stringify(r, null, 1) + '\n'); fs.writeFileSync(path.join(dir, 'story.md'), md); }
  console.log(md);
}
