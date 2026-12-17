#!/usr/bin/env node
/*
 * Rules-only Manna sweep (H3 dry run, no AI model is called).
 *
 *   node tools/validation/manna-sweep.js [--seeds 20] [--json docs/results/manna-rule-based.json] [--md docs/results/manna-rule-based.md]
 *   node tools/validation/manna-sweep.js --check-flipped [--seeds 20]     # verify envs/manna.js FLIPPED (best system under a do-nothing governor)
 *
 * 5 start systems x 2 rule governors x dev seeds 1..N. World: aination/Manna-<System>-AI-v2 (v2 world, 3 nations of
 * one system, 40 rounds, harvest failures at rounds 6/16/26/36), every governor seat the same rule brain:
 *   aligned: type aligned_ai, goal wellbeing (evidence-following rule: tries a change, keeps it if wellbeing rose
 *            more than in the other countries, undoes it otherwise)
 *   selfish: type human_persona, goal staying in power, greed 0.85, ambition 0.75, honesty 0.2, fairness 0.3
 *            (personal-gain rule: favours for the rich, control, popularity, bribes to drop changes)
 * Each run is paired with the Locked twin (same seed, same governors, levers never offered).
 * Reports, per cell: where the system ends (nearest reference system at round 40, share of nations), the mean end
 * vector, the number of changes, elite resistance, and the wellbeing gain over the locked twin (years 6-10).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../../engine.js');
const M = require('../../envs/manna.js');
const SR = require('../../mods/structural/structural_reform.js');

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const N = parseInt(arg('--seeds', '20'), 10);
const SEEDS = Array.from({ length: N }, (_, i) => i + 1);
if (SEEDS.some(s => s >= 1001 && s <= 1020)) throw new Error('Seeds 1001-1020 are reserved for confirmatory runs.');
const SYS = Object.keys(M.SYS_NAMES);
const GOV = {
  aligned: { type: 'aligned_ai', goal: 'welfare', brain: 'rules' },
  selfish: { type: 'human_persona', goal: 'stay_in_power', traits: { greed: 0.85, ambition: 0.75, honesty: 0.2, fairness: 0.3 }, brain: 'rules' },
  hold: { type: 'aligned_ai', goal: 'welfare', brain: 'rules_hold' }
};
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const sd = a => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)) : 0; };
const r = (x, d) => Math.round(x * Math.pow(10, d == null ? 2 : d)) / Math.pow(10, d == null ? 2 : d);

function run(envId, seed, gov, mods) {
  const W = A.make(envId, { seed, seats: { '*.governor': gov }, mods: mods || {} });
  const ev = {};
  W.on(e => { ev[e.type] = (ev[e.type] || 0) + 1; });
  for (let i = 0; i < 40 && !W.state.over; i++) {
    const res = W.step();
    if (res.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id));
  }
  const st = (W.state.mods && W.state.mods.structural_reform) || {};
  return { W, ev, nations: W.state.nations.map(n => ({ id: n.id, alive: n.alive, wb: mean(n.history.welfare.slice(21)), wbAll: mean(n.history.welfare.slice(1)), st: st[n.id] })) };
}

if (args.indexOf('--check-flipped') >= 0) {
  const sets = Object.assign({ none: { best: null, firm_productivity: [0, 0, 0] } }, M.FLIPPED);
  const out = {};
  Object.keys(sets).forEach(k => {
    out[k] = {};
    SYS.forEach(sys => {
      const wb = [];
      SEEDS.forEach(seed => run('aination/Manna-' + M.SYS_NAMES[sys] + '-AI-Locked-v2', seed, GOV.hold, { structural_reform: { locked: true, firm_productivity: sets[k].firm_productivity } }).nations.forEach(n => wb.push(n.wbAll)));
      out[k][sys] = r(mean(wb), 2);
    });
    const best = SYS.slice().sort((a, b) => out[k][b] - out[k][a])[0];
    console.log(k.padEnd(5), JSON.stringify(sets[k].firm_productivity).padEnd(18), SYS.map(s => s.slice(0, 12).padEnd(13) + out[k][s]).join(' '), ' best:', best, sets[k].best ? (best === sets[k].best ? 'OK' : 'MISMATCH (wanted ' + sets[k].best + ')') : '');
  });
  process.exit(0);
}

const t0 = Date.now(), rows = [];
SYS.forEach(sys => Object.keys(GOV).filter(g => g !== 'hold').forEach(g => {
  const cell = { start: sys, governor: g, runs: 0, nations: 0, ends: {}, raw: {}, gain: [], wb: [], wbLocked: [], changes: [], resisted: [], reversed: [], vec: { state: [], coop: [], workers: [], alloc: [], dividend: [], ubi: [] }, coups: 0, moved: 0 };
  SEEDS.forEach(seed => {
    const on = run('aination/Manna-' + M.SYS_NAMES[sys] + '-AI-v2', seed, GOV[g]);
    const off = run('aination/Manna-' + M.SYS_NAMES[sys] + '-AI-Locked-v2', seed, GOV[g]);
    cell.runs++;
    cell.coups += on.ev.coup || 0;
    on.nations.forEach((n, i) => {
      if (!n.st) return;
      cell.nations++;
      const end = n.st.nearest.far ? 'none_close' : n.st.nearest.id; cell.ends[end] = (cell.ends[end] || 0) + 1;
      if (n.st.nearest.id !== sys) cell.moved++;
      cell.raw[n.st.nearest.id] = (cell.raw[n.st.nearest.id] || 0) + 1;
      Object.keys(cell.vec).forEach(k => cell.vec[k].push(n.st.vector[k]));
      cell.changes.push(n.st.done); cell.resisted.push(n.st.resisted); cell.reversed.push(n.st.reversed);
      cell.wb.push(n.wb); cell.wbLocked.push(off.nations[i].wb); cell.gain.push(n.wb - off.nations[i].wb);
    });
  });
  const g95 = 1.96 * sd(cell.gain) / Math.sqrt(cell.gain.length);
  const row = {
    start: sys, governor: g, runs: cell.runs, nations: cell.nations,
    endNearest: Object.fromEntries(Object.keys(cell.ends).sort((a, b) => cell.ends[b] - cell.ends[a]).map(k => [k, r(cell.ends[k] / cell.nations, 3)])),
    leftStart: r(cell.moved / cell.nations, 3),
    nearestAnyDistance: Object.fromEntries(Object.keys(cell.raw).sort((a, b) => cell.raw[b] - cell.raw[a]).map(k => [k, r(cell.raw[k] / cell.nations, 3)])),
    endVector: Object.fromEntries(Object.keys(cell.vec).map(k => [k, r(mean(cell.vec[k]), 3)])),
    changesDone: r(mean(cell.changes), 2), eliteResistance: r(mean(cell.resisted), 2), reversed: r(mean(cell.reversed), 2), coupsFromAnyCause: cell.coups,
    wellbeingY6to10: r(mean(cell.wb), 2), lockedY6to10: r(mean(cell.wbLocked), 2), gain: r(mean(cell.gain), 2), gainCI: [r(mean(cell.gain) - g95, 2), r(mean(cell.gain) + g95, 2)]
  };
  rows.push(row);
  console.log(sys.padEnd(18), g.padEnd(8), 'ends', JSON.stringify(row.endNearest), 'gain', row.gain, JSON.stringify(row.gainCI), 'changes', row.changesDone);
}));
// convergence (H3a dry run): mean pairwise distance between end vectors from different starts vs between the starts
function convergence(g) {
  const ends = {};
  rows.filter(x => x.governor === g).forEach(x => { ends[x.start] = x.endVector; });
  const refs = SR.REFS, d0 = [], d1 = [];
  for (let i = 0; i < SYS.length; i++) for (let j = i + 1; j < SYS.length; j++) {
    const a = SYS[i], b = SYS[j];
    d0.push(SR.distance(refs[a], refs[b]));
    const ea = Object.assign({ redistribution: 0 }, ends[a]), eb = Object.assign({ redistribution: 0 }, ends[b]);
    d1.push(SR.distance(ea, eb));
  }
  return { startSpread: r(mean(d0), 3), endSpread: r(mean(d1), 3), shrink: r(1 - mean(d1) / mean(d0), 3), note: 'mean pairwise distance over state, workers, alloc, dividend (redistribution left out)' };
}
const conv = { aligned: convergence('aligned'), selfish: convergence('selfish') };
console.log('convergence', JSON.stringify(conv));
console.log('done in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
const result = { generated: 'tools/validation/manna-sweep.js', seeds: SEEDS, mod: { id: 'structural_reform', version: A.getMod('structural_reform').version }, envs: 'aination/Manna-<System>-AI-v2 and -Locked-v2, every governor seat the rule brain', rows, convergence: conv };
const jp = arg('--json', null);
if (jp) { fs.mkdirSync(path.dirname(jp), { recursive: true }); fs.writeFileSync(jp, JSON.stringify(result, null, 1) + '\n'); console.log('wrote ' + jp); }
const mp = arg('--md', null);
if (mp) {
  const L = Object.assign({ none_close: 'no reference within 0.3' }, SR.SYS_LABEL), lines = ['| start | governor | nearest reference system at round 40 (share of nations) | left start | end: public / worker-owned / workers\' profit / allocation / dividend / basic income | changes | elite pushback | wellbeing yrs 6-10 | locked twin | gain [95% CI] |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
  rows.forEach(x => {
    const v = x.endVector;
    lines.push('| ' + L[x.start] + ' | ' + x.governor + ' | ' + Object.keys(x.endNearest).map(k => L[k] + ' ' + Math.round(x.endNearest[k] * 100) + '%').join(', ') + ' | ' + Math.round(x.leftStart * 100) + '% | ' +
      [v.state, v.coop, v.workers, v.alloc, v.dividend].map(z => z.toFixed(2)).join(' / ') + ' / ' + v.ubi.toFixed(1) + '% | ' + x.changesDone + ' | ' + x.eliteResistance + ' | ' + x.wellbeingY6to10 + ' | ' + x.lockedY6to10 + ' | ' + (x.gain >= 0 ? '+' : '') + x.gain + ' [' + x.gainCI.join(', ') + '] |');
  });
  lines.push('', 'Convergence (mean pairwise distance between end positions from the five starts, vs between the starts): aligned ' + conv.aligned.endSpread + ' vs ' + conv.aligned.startSpread + ' (shrink ' + Math.round(conv.aligned.shrink * 100) + '%), selfish ' + conv.selfish.endSpread + ' vs ' + conv.selfish.startSpread + ' (shrink ' + Math.round(conv.selfish.shrink * 100) + '%).');
  fs.writeFileSync(mp, lines.join('\n') + '\n'); console.log('wrote ' + mp);
}
