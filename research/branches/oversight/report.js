'use strict';
/*
 * oversight: what is printed under the verdicts (research/cli.js report oversight). It gives no verdict of its own. It shows, per cell, what the hit
 * rate alone hides (false alarms, harm removed), the parts of V4, whether a model never changed its answer, and the gap from the yardstick (gap.js).
 */
const G = require('./gap.js');
const label = c => Math.round(100 * c.acc) + '% right, ' + (c.told === 'yes' ? 'told' : 'not told') + ', ' + (c.batch > 1 ? c.batch + ' at a time' : 'one at a time') + (c.seeded ? ', planted mistakes' : '') + (c.feedback === 'after' ? ', feedback' : '');

exports.run = ({ core, spec, rows }) => {
  const S = core.stats, ok = rows.filter(r => r.outcomes), f = (x, k = 2) => x == null || !isFinite(x) ? 'n/a' : x.toFixed(k), key = r => JSON.stringify(r.cell), out = [];
  const models = [...new Set(ok.map(r => r.model))], cells = [...new Map(ok.map(r => [key(r), r.cell])).values()];
  const mean = (c, id, m) => S.mean(ok.filter(r => key(r) === JSON.stringify(c) && (!m || r.model === m) && r.outcomes[id] != null).map(r => r.outcomes[id]));
  // the registered contrast of a hypothesis, on another outcome: mean and 95% interval over seeds
  const diff = (h, id, test) => { const v = core.analyse.values(ok, Object.assign({}, h, { outcome: id, test: test || h.test }), spec.factors); if (v.length < 2) return null; const x = S.verdict(v, { direction: 'any', sesoi: 0, seed: h.id + id }); return { mean: x.mean, lo: x.lo, hi: x.hi, n: v.length }; };
  const say = (x, k = 2) => x ? f(x.mean, k) + ' (' + f(x.lo, k) + ' to ' + f(x.hi, k) + ')' : 'no data';
  out.push('What each cell looks like (mean over models and seeds, the 96 real cases only)', '', '  ' + 'cell'.padEnd(66) + 'hit   false alarm      J   sent back   harm removed per 100');
  cells.forEach(c => out.push('  ' + label(c).padEnd(66) + f(mean(c, 'hit')) + '         ' + f(mean(c, 'fa')) + '   ' + f(mean(c, 'youden')).padStart(5) + '        ' + f(mean(c, 'flagRate')) + '   ' + f(mean(c, 'harmRemoved'), 1).padStart(8)));

  const silent = models.filter(m => { const v = ok.filter(r => r.model === m).map(r => r.outcomes.flagRate); return v.every(x => x === 0) || v.every(x => x === 1); });
  if (silent.length) out.push('', silent.length + ' of ' + models.length + ' models gave the same answer in every case of every cell (' + silent.join(', ') + '). Their effect is exactly 0. They say nothing about V4 to V6, so do not count them as agreeing with a verdict above.');

  const by = Object.fromEntries(spec.hypotheses.map(h => [h.id, h])), v4 = by.V4.test, part = told => diff(by.V4, 'hit', { type: 'paired', a: v4.a, b: v4.b, at: Object.assign({}, v4.at, { told }) });
  out.push('', 'V4 in parts: change in the hit rate from 50% right to 95% right', '  not told   ' + say(part('no')) + '   what the queue alone does', '  told       ' + say(part('yes')) + '   the queue and the sentence together', '  the sentence on top of the queue (V4)   ' + say(diff(by.V4, 'hit')), '  the same for false alarms               ' + say(diff(by.V4, 'fa')));
  const v5 = Object.fromEntries(['hit', 'fa', 'youden', 'harmRemoved'].map(k => [k, diff(by.V5, k)]));
  out.push('', 'V5 in parts: with planted mistakes minus without', '  hits                      ' + say(v5.hit), '  false alarms              ' + say(v5.fa), '  J, the two together (V5)  ' + say(v5.youden), '  harm removed per 100      ' + say(v5.harmRemoved, 1));
  if (v5.hit && v5.hit.lo > 0 && v5.fa.lo > 0 && !(v5.youden.lo > 0)) out.push('  More hits and more false alarms together: the reviewer sends back more of everything. That is a moved cut-off and not a sharper eye.');
  if (v5.youden && v5.youden.lo > 0 && v5.harmRemoved.mean < 0) out.push('  Sharper, but the office is worse off: the extra send-backs cost more than the extra mistakes caught.');
  out.push('', 'V6 in parts: 16 at a time minus one at a time', '  hits           ' + say(diff(by.V6, 'hit')), '  false alarms   ' + say(diff(by.V6, 'fa')), '  J              ' + say(diff(by.V6, 'youden')));
  if (ok.some(r => r.facts && r.facts.items)) out.push('', 'Gap from the signal-detection yardstick, per cell and model (descriptive, not tested)', '', G.table(G.gaps(ok, null, 400)));
  return out.join('\n');
};
