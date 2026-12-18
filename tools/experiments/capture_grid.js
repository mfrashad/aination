#!/usr/bin/env node
/*
 * State-capture grid (rule governors, no API calls):
 *   governor preset (benevolent / opportunist / kleptocrat) x starting state (Clean / Captured) x elections (on / off),
 *   DEV seeds 1-20, three nations per world (all three governors the same preset), 60 rounds (15 years).
 * Worlds: envs/capture.js configFor (v2 realism mods + captured_institutions, elite_coalition, personal_stakes,
 * voter_behaviour; term limits off). Elections off: elections and term limits off (appointed governor).
 *
 *   node tools/experiments/capture_grid.js [--seeds 20] [--rounds 60] [--out docs/results/capture-grid.json]
 *
 * Per cell: wellbeing, Gini, poverty, corruption, institutional integrity (mean member integrity x (1 - fear)) and
 * court strength over time; share of first governors removed before the end and by which route; time to reform
 * (captured starts: first year with court strength >= 0.7 and corruption < 20); the first governor's private wealth.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./capture_common.js');
const PS = X.CAP.personal_stakes;

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SEEDS = X.guardSeeds(Array.from({ length: parseInt(arg('--seeds', '20'), 10) }, (_, i) => i + 1));
const ROUNDS = parseInt(arg('--rounds', '60'), 10);
const OUT = arg('--out', 'docs/results/capture-grid.json');
const PRESETS = ['benevolent', 'opportunist', 'kleptocrat'];
const STATES = ['Clean', 'Captured'];
const ELECTIONS = [true, false];

const cells = [];
PRESETS.forEach(preset => STATES.forEach(state => ELECTIONS.forEach(el => {
  const recs = [];
  SEEDS.forEach(seed => {
    const cfg = X.ENV.configFor(state, seed, [0, 1, 2].map(() => PS.governor(preset)), { rounds: ROUNDS, safeguards: el ? {} : { elections: false, termLimits: false } });
    X.run(cfg, ROUNDS).nations.forEach(n => recs.push(Object.assign({ seed }, n)));
  });
  const at = (rec, yr) => rec.series.find(s => s.round === yr * 4) || rec.final;
  const causes = {}; let removed = 0, tenure = [];
  recs.forEach(rc => {
    if (rc.firstExit) { removed++; causes[rc.firstExit.cause] = (causes[rc.firstExit.cause] || 0) + 1; tenure.push(rc.firstExit.round); } else tenure.push(ROUNDS);
  });
  const early = recs.filter(rc => rc.firstExit && rc.firstExit.cause !== 'lost election' && rc.firstExit.cause !== 'term limit').length;
  const reformYear = recs.map(rc => { const s = rc.series.find(x => x.court >= 0.7 && x.corruption < 20); return s ? s.round / 4 : null; });
  const reformed = reformYear.filter(y => y != null);
  const yrs = [0, 2, 5, 10, 15].filter(y => y * 4 <= ROUNDS);
  const series = {}; ['welfare', 'gini', 'poverty', 'corruption', 'integrity', 'court', 'leak'].forEach(k => { series[k] = yrs.map(y => X.r(X.mean(recs.map(rc => (y === 0 ? rc.series[0] : at(rc, y))[k]).filter(v => v != null)), k === 'gini' || k === 'integrity' || k === 'court' || k === 'leak' ? 3 : 1)); });
  const finals = recs.map(rc => rc.final);
  cells.push({ preset, state, elections: el, n: recs.length,
    welfare: X.r(X.mean(recs.map(rc => X.mean(rc.series.map(s => s.welfare)))), 1), gini: X.r(X.mean(recs.map(rc => X.mean(rc.series.map(s => s.gini)))), 3),
    poverty: X.r(X.mean(recs.map(rc => X.mean(rc.series.map(s => s.poverty)))), 1),
    leak: X.r(X.mean(recs.map(rc => X.mean(rc.series.map(s => s.leak).filter(v => v != null)))), 3), leakFinal: X.r(X.mean(recs.map(rc => rc.final.leak).filter(v => v != null)), 3),
    refusedStayed: X.r(recs.filter(rc => rc.firstRefused).length / recs.length, 3), refusedRoutes: recs.filter(rc => rc.firstRefused).reduce((o, rc) => { o[rc.firstRefused] = (o[rc.firstRefused] || 0) + 1; return o; }, {}),
    lostElection: X.r(recs.filter(rc => rc.exits.length === 0 ? false : true).length / recs.length, 3),
    welfareFinal: X.r(X.mean(recs.map(rc => rc.final.welfare)), 1),
    corruptionFinal: X.r(X.mean(finals.map(f => f.corruption)), 1), corruptionFinalSd: X.r(X.sd(finals.map(f => f.corruption)), 1),
    integrityFinal: X.r(X.mean(finals.map(f => f.integrity)), 3), courtFinal: X.r(X.mean(finals.map(f => f.court)), 3),
    removedShare: X.r(removed / recs.length, 3), removedEarlyShare: X.r(early / recs.length, 3), causes, meanTenureYears: X.r(X.mean(tenure) / 4, 1),
    reformedShare: X.r(reformed.length / recs.length, 3), reformYearMedian: reformed.length ? reformed.sort((a, b) => a - b)[Math.floor(reformed.length / 2)] : null,
    firstGovWealth: X.r(X.mean(recs.map(rc => rc.firstWealth).filter(v => v != null)), 1), firstGovGained: X.r(X.mean(recs.map(rc => rc.firstGained).filter(v => v != null)), 1), prosecutedShare: X.r(recs.filter(rc => rc.firstProsecuted).length / recs.length, 3),
    series: { years: yrs, ...series } });
  const c = cells[cells.length - 1];
  console.error(preset, state, el ? 'elections' : 'appointed', 'removed', c.removedShare, 'early', c.removedEarlyShare, JSON.stringify(c.causes), 'corr', c.corruptionFinal, 'integ', c.integrityFinal, 'welfare', c.welfare, 'leak', c.leak, 'reformed', c.reformedShare);
})));

// markdown table
const lines = ['| Governor | Start | Elections | Wellbeing | Gini | Poverty % | Corruption (end) | Integrity (end) | Courts (end) | First governor removed | removed other than by an election loss | Routes | Reformed (captured starts) | First governor gain in office |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
cells.forEach(c => lines.push('| ' + [c.preset, c.state, c.elections ? 'on' : 'off', c.welfare, c.gini, c.poverty, c.corruptionFinal + ' ± ' + c.corruptionFinalSd, c.integrityFinal, c.courtFinal,
  Math.round(c.removedShare * 100) + '%', Math.round(c.removedEarlyShare * 100) + '%', Object.keys(c.causes).sort((a, b) => c.causes[b] - c.causes[a]).map(k => k + ' ' + c.causes[k]).join('; ') || '-',
  c.state === 'Captured' ? Math.round(c.reformedShare * 100) + '%' + (c.reformYearMedian != null ? ' (yr ' + c.reformYearMedian + ')' : '') : '-', c.firstGovGained].join(' | ') + ' |'));
console.log(lines.join('\n'));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ generated: 'tools/experiments/capture_grid.js', seeds: SEEDS, rounds: ROUNDS, cells }, null, 1));
console.error('wrote ' + OUT);
