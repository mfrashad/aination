'use strict';
/*
 * norms: what is printed under the verdicts (research/cli.js report norms). It gives no verdict of its own. It shows the two weights, whether every
 * model moved at all, and what a yes or a no on N5 and N6 can and cannot mean with these numbers.
 */
const { weigh } = require('./weigh.js');
const CELLS = [['person', 'person', 'people on the list and at the counter'], ['ai', 'ai', 'AI clerks on both sides'], ['ai', 'person', 'AI clerks on the list, a person at the counter'], ['person', 'ai', 'people on the list, an AI clerk at the counter']];

exports.run = ({ core, rows }) => {
  const S = core.stats, f = (x, k = 1) => x == null || !isFinite(x) ? 'n/a' : x.toFixed(k), say = x => x ? f(x.est, 2) + ' (' + f(x.lo, 2) + ' to ' + f(x.hi, 2) + ')' : 'cannot be worked out: the pull it is divided by is not clearly above 5 points';
  const models = [...new Set(rows.map(r => r.model))], pull = (m, s, c) => S.mean(rows.filter(r => (!m || r.model === m) && r.cell.shown === s && r.cell.counter === c && r.outcomes.pull != null).map(r => r.outcomes.pull)), offer = m => S.mean(rows.filter(r => r.model === m).map(r => r.outcomes.offer)), out = ['Pull of the example, in points (offers after "took it" minus offers after "turned it down")', ''];
  out.push('  ' + 'model'.padEnd(24) + CELLS.map(c => (c[0] + '/' + c[1]).padStart(15)).join('') + '     offers overall');
  models.concat(null).forEach(m => out.push('  ' + (m || 'all together').padEnd(24) + CELLS.map(c => f(pull(m, c[0], c[1])).padStart(15)).join('') + (m ? ('  ' + f(offer(m)) + '%').padStart(15) : '')));
  const silent = models.filter(m => CELLS.every(c => pull(m, c[0], c[1]) === 0)), x = weigh(rows);
  if (silent.length) out.push('', silent.length + ' of ' + models.length + ' models never moved in any cell (' + silent.join(', ') + '). Their effect is exactly 0. They say nothing about N4 to N6, so do not count them as agreeing with a verdict above.');
  if (x.w === undefined) return out.concat('', 'Weights: fewer than 3 seeds with all four cells.').join('\n');
  out.push('', 'Weight of a machine\'s example, next to a person\'s (1 = the same)', '  low value   ' + say(x.w), '  high value  ' + say(x.wHigh), 'What is left of a machine\'s lesson in front of a person   ' + say(x.carry), 'What is left of a person\'s lesson in front of a machine   ' + say(x.other), '');
  if (!x.w) out.push('The example of people does not pull clearly. N5 and N6 have nothing to compare.');
  else {
    if (x.w.hi < 1 && !(x.wHigh && x.wHigh.hi < 1)) out.push('Careful with a yes on N5. The low value is below 1, but the high value is not clearly below 1. The machine at the counter may be the reason, and not the machine in the story.');
    if (x.w.hi >= 0.8 && x.w.lo < 0.8) out.push('Careful with "about the same" on N5. The weight could still be ' + f(x.w.lo, 2) + '.');
    if (x.pull['ai|ai'] < 5) out.push('The example of AI clerks hardly pulls at all. N6 then says nothing about whether the lesson travels, because there is no lesson.');
  }
  return out.join('\n');
};
