#!/usr/bin/env node
/*
 * Byte-identical regression: recompute every case in golden.json with the current engine and its
 * default mods, and compare the hashes. Any difference means a change moved the numbers.
 *   node tools/regression/regression.test.js
 */
'use strict';
const fs = require('fs');
const G = require('../../engine.js');
const C = require('./cases.js');

const golden = JSON.parse(fs.readFileSync(C.GOLDEN, 'utf8'));
const t0 = Date.now();
let fail = 0, pass = 0;
const now = C.runAll(G);
Object.keys(golden.cases).forEach(function (key) {
  const g = golden.cases[key], r = now[key];
  if (!r) { fail++; console.log('  FAIL ' + key + ': case missing'); return; }
  const diffs = [];
  if (g.config !== r.config) diffs.push('config');
  Object.keys(g.state).forEach(function (k) { if (g.state[k] !== r.state[k]) diffs.push('state@' + k); });
  if (g.events !== r.events) diffs.push('events (' + g.eventCount + ' vs ' + r.eventCount + ')');
  if (g.rounds !== r.rounds) diffs.push('rounds (' + g.rounds + ' vs ' + r.rounds + ')');
  if (diffs.length) { fail++; console.log('  FAIL ' + key + ': ' + diffs.join(', ')); } else pass++;
});
Object.keys(now).forEach(function (key) { if (!golden.cases[key]) console.log('  note: new case not in golden: ' + key); });
console.log('regression: ' + pass + ' passed, ' + fail + ' failed (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
if (fail) process.exit(1);
