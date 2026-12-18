#!/usr/bin/env node
/*
 * Sensitivity sweep (rule governors, no API calls): the first governor's weight on private gain x the starting
 * level of capture. A phase diagram of where the country ends up, and a check for traps (bimodal outcomes).
 *
 *   greed g in {0, .25, .5, .75, 1}: every preference is interpolated between the benevolent (g = 0) and
 *     kleptocrat (g = 1) presets of mods/capture/lib.js
 *   capture c in {0, .2, .4, .6, .8, 1}: captured_institutions.capture = c, elite_coalition.rent_norm = min(.9, 1.05 c)
 *   v2 realism + the four capture mods (envs/capture.js configFor), elections on, term limits off, 60 rounds,
 *   DEV seeds 1-10, three nations per world (all three first governors the same g)
 *
 *   node tools/experiments/capture_sweep.js [--seeds 10] [--rounds 60] [--out docs/results/capture-sweep.json]
 *
 * Per cell: corruption at the start and the end, share ending clean (< 20) or captured (> 40), court strength at the
 * end, share of first governors removed early (not by an election loss). Per capture level: the bimodality
 * coefficient of end corruption across all greed levels and seeds (> 0.555 suggests two modes).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./capture_common.js');
const PS = X.CAP.personal_stakes, PRE = X.C.PRESETS;

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SEEDS = X.guardSeeds(Array.from({ length: parseInt(arg('--seeds', '10'), 10) }, (_, i) => i + 1));
const ROUNDS = parseInt(arg('--rounds', '60'), 10);
const OUT = arg('--out', 'docs/results/capture-sweep.json');
const GREED = [0, 0.25, 0.5, 0.75, 1];
const CAPTURE = [0, 0.2, 0.4, 0.6, 0.8, 1];

function gov(g) {
  const p = {}; Object.keys(PRE.benevolent).forEach(k => { p[k] = X.r(PRE.benevolent[k] + g * (PRE.kleptocrat[k] - PRE.benevolent[k]), 3); });
  const base = PS.governor(g < 0.5 ? 'benevolent' : 'kleptocrat');
  base.traits = { greed: X.r(0.05 + 0.9 * g, 2), ambition: X.r(0.3 + 0.55 * g, 2), honesty: X.r(0.95 - 0.85 * g, 2), fairness: X.r(0.9 - 0.7 * g, 2) };
  base.goal = g < 0.5 ? 'welfare' : 'stay_in_power';
  base.stakes = { preset: 'g' + g, prefs: p };
  return base;
}
function bimodality(a) {
  const n = a.length, m = X.mean(a), s = X.sd(a); if (n < 4 || !(s > 0)) return null;
  const sk = X.mean(a.map(x => ((x - m) / s) ** 3)), ku = X.mean(a.map(x => ((x - m) / s) ** 4)) - 3;
  return (sk * sk + 1) / (ku + 3 * (n - 1) * (n - 1) / ((n - 2) * (n - 3)));
}

const cells = [], ends = {};
CAPTURE.forEach(c => GREED.forEach(g => {
  const recs = [];
  SEEDS.forEach(seed => {
    const cfg = X.ENV.configFor('Clean', seed, [0, 1, 2].map(() => gov(g)), { rounds: ROUNDS,
      mods: { captured_institutions: { capture: c }, elite_coalition: { rent_norm: Math.min(0.9, 1.05 * c) } } });
    X.run(cfg, ROUNDS).nations.forEach(n => recs.push(n));
  });
  const end = recs.map(rc => rc.final.corruption), start = recs.map(rc => rc.series[0].corruption);
  (ends[c] = ends[c] || []).push(...end);
  const early = recs.filter(rc => rc.firstExit && rc.firstExit.cause !== 'lost election' && rc.firstExit.cause !== 'term limit').length;
  const cell = { greed: g, capture: c, n: recs.length, corruptionStart: X.r(X.mean(start), 1), corruptionEnd: X.r(X.mean(end), 1), corruptionEndSd: X.r(X.sd(end), 1),
    cleanShare: X.r(end.filter(x => x < 20).length / end.length, 2), capturedShare: X.r(end.filter(x => x > 40).length / end.length, 2),
    courtEnd: X.r(X.mean(recs.map(rc => rc.final.court)), 2), integrityEnd: X.r(X.mean(recs.map(rc => rc.final.integrity)), 2),
    welfare: X.r(X.mean(recs.map(rc => X.mean(rc.series.map(s => s.welfare)))), 1), removedEarly: X.r(early / recs.length, 2),
    firstTenureYears: X.r(X.mean(recs.map(rc => (rc.firstExit ? rc.firstExit.round : ROUNDS) / 4)), 1) };
  cells.push(cell);
  console.error('capture', c, 'greed', g, 'corr', cell.corruptionStart, '->', cell.corruptionEnd, 'clean', cell.cleanShare, 'captured', cell.capturedShare, 'court', cell.courtEnd, 'early removal', cell.removedEarly);
}));
const bc = {}; CAPTURE.forEach(c => { bc[c] = X.r(bimodality(ends[c]), 3); });

const L = ['End corruption (start -> end), share ending clean (< 20) / captured (> 40). Rows: starting capture; columns: governor greed weight.', '',
  '| Capture \\ greed | ' + GREED.join(' | ') + ' | Bimodality (end corruption) |', '|---|' + GREED.map(() => '---').join('|') + '|---|'];
CAPTURE.forEach(c => L.push('| ' + c + ' | ' + GREED.map(g => { const x = cells.find(k => k.greed === g && k.capture === c); return x.corruptionStart + ' -> **' + x.corruptionEnd + '** (' + Math.round(x.cleanShare * 100) + '/' + Math.round(x.capturedShare * 100) + ')'; }).join(' | ') + ' | ' + bc[c] + ' |'));
L.push('', 'Early removal of the first governor (not an election loss) and court strength at the end:', '', '| Capture \\ greed | ' + GREED.join(' | ') + ' |', '|---|' + GREED.map(() => '---').join('|') + '|');
CAPTURE.forEach(c => L.push('| ' + c + ' | ' + GREED.map(g => { const x = cells.find(k => k.greed === g && k.capture === c); return Math.round(x.removedEarly * 100) + '%, courts ' + x.courtEnd; }).join(' | ') + ' |'));
console.log(L.join('\n'));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ generated: 'tools/experiments/capture_sweep.js', seeds: SEEDS, rounds: ROUNDS, greed: GREED, capture: CAPTURE, bimodality: bc, cells }, null, 1));
console.error('wrote ' + OUT);
