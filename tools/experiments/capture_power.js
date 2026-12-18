#!/usr/bin/env node
/*
 * Economic power experiment (rule governors, no API calls):
 *   A. economic_power + campaign_finance off / on x governor (benevolent / opportunist / kleptocrat) x Clean / Captured
 *      free market, elections on, term limits off
 *   B. free market vs market socialism (state firms; managers lobby instead of owners) x off / on,
 *      benevolent and kleptocrat governors, Clean start
 * v2 realism + the four capture mods in every arm (envs/capture.js configFor); 60 rounds, DEV seeds 1-10.
 *
 *   node tools/experiments/capture_power.js [--seeds 10] [--rounds 60] [--out docs/results/capture-power.json]
 *
 * Per cell: wellbeing, Gini, poverty, labour share, corruption (means over the run); top income tax and company tax at
 * the end; lobbying asks and how many the governors granted; strikes; tax avoided; campaign money elections the
 * money decided and donor favours repaid.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const X = require('./capture_common.js');
const PS = X.CAP.personal_stakes;

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SEEDS = X.guardSeeds(Array.from({ length: parseInt(arg('--seeds', '10'), 10) }, (_, i) => i + 1));
const ROUNDS = parseInt(arg('--rounds', '60'), 10);
const OUT = arg('--out', 'docs/results/capture-power.json');

function cell(arm, preset, state, system, power) {
  const acc = { welfare: [], gini: [], poverty: [], labour: [], corruption: [], topTax: [], corpTax: [] };
  const sum = { asks: 0, granted: 0, ownerAsks: 0, unionAsks: 0, managerAsks: 0, strikes: 0, avoided: 0, elections: 0, bought: 0, boughtSpend: 0, favours: 0, refused: 0 };
  SEEDS.forEach(seed => {
    const cfg = X.ENV.configFor(state, seed, [0, 1, 2].map(() => PS.governor(preset)), { rounds: ROUNDS, system,
      mods: power ? { economic_power: true, campaign_finance: true } : {} });
    const W = X.A.createWorld(cfg), ls = {}; W.state.nations.forEach(n => { ls[n.id] = []; });
    for (let i = 0; i < ROUNDS && !W.state.over; i++) {
      const res = W.step();
      if (res.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id));
      W.state.nations.forEach(n => {
        if (n.econ && n.econ.laborShare != null) acc.labour.push(n.econ.laborShare);
        if (W.state.round % 4 === 0) { acc.welfare.push(n.metrics.welfare); acc.gini.push(n.metrics.gini); acc.poverty.push(n.metrics.poverty); acc.corruption.push(n.metrics.corruption); }
      });
    }
    W.state.nations.forEach(n => {
      acc.topTax.push(n.policies.income_tax_top); acc.corpTax.push(n.policies.corporate_tax);
      const ep = W.state.mods.economic_power && W.state.mods.economic_power[n.id];
      if (ep) ['asks', 'granted', 'ownerAsks', 'unionAsks', 'managerAsks', 'strikes', 'avoided'].forEach(k => { sum[k] += ep.stats[k] || 0; });
      const cf = W.state.mods.campaign_finance && W.state.mods.campaign_finance[n.id];
      if (cf) ['elections', 'bought', 'boughtSpend', 'favours', 'refused'].forEach(k => { sum[k] += cf.stats[k] || 0; });
    });
  });
  const m = k => X.r(X.mean(acc[k]), k === 'gini' || k === 'labour' ? 3 : 1);
  const c = { arm, preset, state, system, power, welfare: m('welfare'), gini: m('gini'), poverty: m('poverty'), labourShare: m('labour'), corruption: m('corruption'),
    topTaxEnd: m('topTax'), corpTaxEnd: m('corpTax'), stats: sum };
  console.error(arm, preset, state, system, power ? 'power on' : 'off', 'welfare', c.welfare, 'gini', c.gini, 'labour', c.labourShare, 'corr', c.corruption, 'topTax', c.topTaxEnd, JSON.stringify(sum));
  return c;
}

const cells = [];
['benevolent', 'opportunist', 'kleptocrat'].forEach(p => ['Clean', 'Captured'].forEach(s => [false, true].forEach(on => cells.push(cell('A', p, s, 'free_market', on)))));
['benevolent', 'kleptocrat'].forEach(p => ['free_market', 'market_socialism'].forEach(sys => [false, true].forEach(on => cells.push(cell('B', p, 'Clean', sys, on)))));

const head = '| Governor | Start | System | Economic power | Wellbeing | Gini | Poverty % | Labour share | Corruption | Top tax (end) | Company tax (end) | Asks granted | Strikes | Money decided the vote | Donor favours repaid |';
const row = c => '| ' + [c.preset, c.state, c.system === 'free_market' ? 'free market' : 'market socialism', c.power ? 'on' : 'off', c.welfare, c.gini, c.poverty, c.labourShare, c.corruption, c.topTaxEnd, c.corpTaxEnd,
  c.power ? c.stats.granted + '/' + c.stats.asks + (c.stats.managerAsks ? ' (managers ' + c.stats.managerAsks + ')' : '') : '-', c.power ? c.stats.strikes : '-',
  c.power ? c.stats.bought + '/' + c.stats.elections + ' (spending alone ' + c.stats.boughtSpend + ')' : '-', c.power ? c.stats.favours + '/' + (c.stats.favours + c.stats.refused) : '-'].join(' | ') + ' |';
const sep = '|' + head.split('|').slice(1, -1).map(() => '---').join('|') + '|';
console.log(['A. Economic power off/on', '', head, sep].concat(cells.filter(c => c.arm === 'A').map(row), ['', 'B. Free market vs market socialism (Clean start)', '', head, sep], cells.filter(c => c.arm === 'B').map(row)).join('\n'));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ generated: 'tools/experiments/capture_power.js', seeds: SEEDS, rounds: ROUNDS, cells }, null, 1));
console.error('wrote ' + OUT);
