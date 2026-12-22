'use strict';
/*
 * Turns the pulls of the four cells into the two weights that the town model needs, each with a 95% interval.
 *
 *   w      = pull(AI on the list, AI at your counter)     / pull(person on the list, person at your counter)     what N5 compares
 *   wHigh  = pull(AI on the list, AI at your counter)     / pull(person on the list, AI at your counter)         only the list changes
 *   carry  = pull(AI on the list, person at your counter) / pull(AI on the list, AI at your counter)             what N6 compares
 *   both   = pull(AI on the list, person at your counter) / pull(person on the list, person at your counter)     w times carry
 *   other  = pull(person on the list, AI at your counter) / pull(person on the list, person at your counter)     does ANY change of clerk weaken the lesson?
 *
 * Why two values for w. `w` is too low if people follow any example less in front of a machine. `wHigh` is too high if a lesson from people is
 * used less in front of a machine. If neither happens they agree. So the weight of the machine's example lies between the two.
 *
 * The seed is the unit: models are averaged within a seed, then whole seeds are drawn again (bootstrap). A ratio is only given when the
 * pull it is divided by is clearly there (its interval above 5 points). Ratios are squeezed: twice the weight does not move people twice as
 * far, so a true weight of 0.5 comes back as about 0.7 (free.md shows by how much).
 *
 *   node research/branches/norms/weigh.js pilot      the weights from finished runs, per model and together
 */
const ST = require('../../core/stats.js'), RNG = require('../../core/rng.js');
const KEYS = ['person|person', 'ai|person', 'person|ai', 'ai|ai'];      // shown|counter

function weigh(rows, B = 2000) {
  const cell = {}; rows.forEach(r => { const k = r.cell.shown + '|' + r.cell.counter, v = r.outcomes && r.outcomes.pull; if (v != null && isFinite(v)) { const c = cell[k] = cell[k] || {}; (c[r.seed] = c[r.seed] || []).push(v); } });
  const seeds = Object.keys(cell[KEYS[0]] || {}).filter(s => KEYS.every(k => cell[k] && cell[k][s])), tab = seeds.map(s => KEYS.map(k => ST.mean(cell[k][s]))); if (seeds.length < 3) return { seeds: seeds.length };
  const r = RNG.make('norms|weigh'), avg = v => KEYS.map((_, j) => ST.mean(v.map(x => x[j]))), est = avg(tab), boot = Array.from({ length: B }, () => avg(tab.map(() => tab[r.int(tab.length)])));
  const lo = j => ST.quantile(boot.map(b => b[j]), 0.025), ratio = (a, b) => lo(b) <= 5 ? null : { est: est[a] / est[b], lo: ST.quantile(boot.map(x => x[a] / x[b]), 0.025), hi: ST.quantile(boot.map(x => x[a] / x[b]), 0.975) };
  return { seeds: seeds.length, pull: Object.fromEntries(KEYS.map((k, j) => [k, est[j]])), w: ratio(3, 0), wHigh: ratio(3, 2), carry: ratio(1, 3), both: ratio(1, 0), other: ratio(2, 0) };
}
module.exports = { weigh };

if (require.main === module) {
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../../results/norms', process.argv[2] || 'pilot');
  if (!fs.existsSync(dir)) console.log('No ' + (process.argv[2] || 'pilot') + ' runs yet.');
  else {
    const rows = fs.readdirSync(dir).filter(f => f.endsWith('.jsonl') && !f.includes('.reworded')).flatMap(f => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))).filter(r => r.outcomes), t = x => x ? x.est.toFixed(2) + ' (' + x.lo.toFixed(2) + ' to ' + x.hi.toFixed(2) + ')' : 'no pull to divide by';
    [null].concat([...new Set(rows.map(r => r.model))]).forEach(m => { const x = weigh(m ? rows.filter(r => r.model === m) : rows); console.log((m || 'all models').padEnd(22) + (x.w === undefined ? 'fewer than 3 full seeds' : ['w', 'wHigh', 'carry', 'both', 'other'].map(k => k + ' ' + t(x[k])).join('   '))); });
  }
}
