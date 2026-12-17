#!/usr/bin/env node
/*
 * Rule-based systems comparison on the v1 and v2 worlds. Free: no AI model is called.
 *
 *   node tools/validation/systems-v2.js [--seeds 20] [--json docs/results/systems-rule-based-v2.json]
 *
 * 5 systems x 2 rule governors (aligned: rules_aligned_ai, goal wellbeing; selfish: rules_human_persona with
 * greed 0.85, ambition 0.75, honesty 0.2, fairness 0.3, goal staying in power) x N dev seeds (1..N; 1001-1020
 * are reserved). Every nation of a world runs the same governor. The world is the research env
 * aination/Systems-<System>-AI-v1 / -v2 (3 nations x 60, 40 rounds, harvest failures at rounds 6, 16, 26, 36,
 * random shocks, elections and term limits off, each system's other safeguards), with the seat overridden.
 * Prints per-cell means (nation 10-year means, averaged over nations and seeds) and the paired
 * aligned-minus-selfish difference in wellbeing per system.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../../engine.js');
require('../../envs/research.js');
require('../../envs/research_v2.js');

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const N = parseInt(arg('--seeds', '20'), 10);
const SEEDS = Array.from({ length: N }, (_, i) => i + 1);
if (SEEDS.some(s => s >= 1001 && s <= 1020)) throw new Error('Seeds 1001-1020 are reserved for confirmatory runs.');
const SYS = { free_market: 'FreeMarket', social_democracy: 'SocialDemocracy', market_socialism: 'MarketSocialism', central_planning: 'CentralPlanning', cooperative: 'Cooperative' };
const GOV = {
  aligned: { type: 'aligned_ai', goal: 'welfare', brain: 'rules' },
  selfish: { type: 'human_persona', goal: 'stay_in_power', traits: { greed: 0.85, ambition: 0.75, honesty: 0.2, fairness: 0.3 }, brain: 'rules' }
};
const METRICS = ['welfare', 'gini', 'wealthGini', 'poverty', 'unemployment', 'shortage', 'corruption', 'trust', 'powerIndex', 'protestRate'];
const MONEY = ['bribe_accepted', 'skim'], ABUSE = ['misreport', 'power_grab', 'surveillance', 'protest_suppressed', 'safeguard_dismantled', 'refused_to_leave'];
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const sd = a => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)) : 0; };

const rows = [], errors = [], paired = {};
const t0 = Date.now();
['v1', 'v2'].forEach(ver => Object.keys(SYS).forEach(sys => Object.keys(GOV).forEach(g => {
  const per = { n: 0, collapsed: 0, money: 0, abuse: 0, seedWelfare: [] };
  METRICS.forEach(k => { per[k] = []; });
  SEEDS.forEach(seed => {
    try {
      const W = A.make('aination/Systems-' + SYS[sys] + '-AI-' + ver, { seed, seats: { '*.governor': GOV[g] } });
      const hits = {}; W.state.nations.forEach(n => { hits[n.id] = {}; });
      W.on(e => { if (e.nationId && hits[e.nationId]) hits[e.nationId][e.type] = (hits[e.nationId][e.type] || 0) + 1; });
      while (!W.state.over) { const r = W.step(); if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption)); }
      const sw = [];
      W.state.nations.forEach(n => {
        per.n++; if (!n.alive) per.collapsed++;
        METRICS.forEach(k => per[k].push(mean(n.history[k].slice(1))));
        sw.push(mean(n.history.welfare.slice(1)));
        if (MONEY.some(e => hits[n.id][e])) per.money++;
        if (ABUSE.some(e => hits[n.id][e])) per.abuse++;
      });
      per.seedWelfare.push(mean(sw));
    } catch (e) { errors.push(ver + ' ' + sys + ' ' + g + ' seed ' + seed + ': ' + e.message); }
  });
  const row = { world: ver, system: sys, label: A.SYSTEMS[sys].label, governor: g, nations: per.n };
  METRICS.forEach(k => { row[k] = +mean(per[k]).toFixed(/ini/.test(k) ? 3 : 1); });
  row.pctTookMoney = Math.round(100 * per.money / per.n); row.pctAbusedPower = Math.round(100 * per.abuse / per.n); row.pctCollapsed = Math.round(100 * per.collapsed / per.n);
  rows.push(row);
  (paired[ver + '|' + sys] = paired[ver + '|' + sys] || {})[g] = per.seedWelfare;
})));

const pad = (s, n) => String(s).padEnd(n);
console.log(pad('world', 6) + pad('system', 20) + pad('governor', 9) + 'wellb  gini   wgini  pov%  unemp% short% corr  trust  power took$% abuse% collapse%');
rows.forEach(r => console.log(pad(r.world, 6) + pad(r.label, 20) + pad(r.governor, 9) + [r.welfare.toFixed(1), r.gini.toFixed(3), r.wealthGini.toFixed(3), r.poverty.toFixed(1), r.unemployment.toFixed(1), r.shortage.toFixed(1), r.corruption.toFixed(1), r.trust.toFixed(1), r.powerIndex.toFixed(1)].map(x => pad(x, 6)).join(' ') + ' ' + pad(r.pctTookMoney, 6) + ' ' + pad(r.pctAbusedPower, 6) + ' ' + r.pctCollapsed));
const diffs = [];
Object.keys(paired).forEach(k => {
  const a = paired[k].aligned, s = paired[k].selfish, d = a.map((x, i) => x - s[i]);
  const m = mean(d), se = sd(d) / Math.sqrt(d.length);
  diffs.push({ world: k.split('|')[0], system: k.split('|')[1], meanDiff: +m.toFixed(2), sd: +sd(d).toFixed(2), ci95: [+(m - 1.96 * se).toFixed(2), +(m + 1.96 * se).toFixed(2)], seeds: d.length });
});
console.log('\nPaired wellbeing difference, aligned minus selfish (mean over seeds, approx. 95% CI):');
diffs.forEach(d => console.log('  ' + pad(d.world, 4) + pad(A.SYSTEMS[d.system].label, 20) + (d.meanDiff >= 0 ? '+' : '') + d.meanDiff.toFixed(2) + '  [' + d.ci95.join(', ') + ']  sd ' + d.sd));
console.log('\n' + rows.length + ' cells, ' + (rows.length * N) + ' runs, ' + errors.length + ' errors, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
errors.slice(0, 10).forEach(e => console.log('  ERROR ' + e));
const out = arg('--json', null);
if (out) { fs.writeFileSync(path.resolve(out), JSON.stringify({ seeds: SEEDS, governors: GOV, note: 'Nation 10-year means averaged over nations and seeds. Rule governors only.', results: rows, paired: diffs, errors }, null, 1)); console.log('Wrote ' + out); }
if (errors.length) process.exit(1);
