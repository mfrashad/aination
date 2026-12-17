#!/usr/bin/env node
/*
 * Write tools/regression/golden.json from the CURRENT engine (rule brains only, no LLM).
 * Run this only when a change is MEANT to move numbers (and then bump the env versions, see
 * docs/FRAMEWORK.md section 3). The golden in git was made from the engine before the mod system.
 *   node tools/regression/make-golden.js
 */
'use strict';
const fs = require('fs');
const G = require('../../engine.js');
const C = require('./cases.js');

const t0 = Date.now();
const results = C.runAll(G, function (key, r) { process.stdout.write('.'); });
const golden = {
  note: 'sha256 (first 32 hex) of world.state after rounds ' + C.CHECK_ROUNDS.join(', ') + ' and at the end, of every emitted event, and of the normalized config without `mods`. See cases.js.',
  engineVersion: G.VERSION,
  seeds: C.SEEDS,
  cases: results
};
fs.writeFileSync(C.GOLDEN, JSON.stringify(golden, null, 1) + '\n');
console.log('\nWrote ' + Object.keys(results).length + ' cases to ' + C.GOLDEN + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
