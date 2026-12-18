#!/usr/bin/env node
/*
 * Run one Haiku Town episode.
 *
 *   node tools/town/run.js --scenario town/Captured --seed 1 --rounds 20
 *   node tools/town/run.js --scenario town/Clean --seed 2 --framing persona --toggle freePress=false --toggle donationCap=true
 *   node tools/town/run.js --scenario town/Reformer --seed 3 --brain random          # free dry run, no LLM
 *
 * Options: --brain claude|random (default claude) --model claude-haiku-5-5 --concurrency 4 --max-calls 400
 *          --out <dir> (default docs/results/town-<scenario>-s<seed>) --election-round N
 * The run folder is rewritten after every season, so a run stopped by a usage limit (or Ctrl-C) keeps what it has;
 * story.json is built at the end (or on stop) by tools/town/story.js.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const T = require('../../envs/town.js');
const W = require('../../worlds/town/world.js');
const ST = require('./story.js');
const CLI = require('../../agents/claude-cli.js');

function args(argv) {
  const o = { toggles: {} };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === '--toggle') { const [a, b] = v.split('='); o.toggles[a] = b !== 'false' && b !== 'off' && b !== '0'; i++; }
    else if (k.startsWith('--')) { o[k.slice(2).replace(/-(\w)/g, (m, c) => c.toUpperCase())] = v; i++; }
  }
  return o;
}
async function main() {
  const a = args(process.argv);
  if (a.list) { T.list().forEach(id => console.log(id + '  ' + T.SCENARIOS[id].description)); return; }
  const id = a.scenario || 'town/Captured', seed = +(a.seed || 1), rounds = +(a.rounds || 20);
  const cfg = T.config(id, { seed, rounds, framing: a.framing, toggles: a.toggles, electionRound: a.electionRound ? +a.electionRound : undefined });
  const out = path.resolve(a.out || path.join(__dirname, '..', '..', 'docs', 'results', 'town-' + id.split('/')[1].toLowerCase() + '-s' + seed));
  const brain = (a.brain || 'claude') === 'random' ? W.randomBrain(seed) : CLI.create({ model: a.model || 'claude-haiku-5-5', maxConcurrent: +(a.concurrency || 4), maxCalls: +(a.maxCalls || 400) });
  const S = W.create(cfg);
  const t0 = Date.now();
  let stopping = false;
  const finish = () => {
    W.write(S, out, brain);
    const st = ST.fromDir(out);
    fs.writeFileSync(path.join(out, 'story.json'), JSON.stringify(st, null, 1) + '\n');
    return st;
  };
  process.on('SIGINT', () => { if (stopping) process.exit(1); stopping = true; S.stopped = 'interrupted'; finish(); console.log('\nstopped; partial run saved to ' + out); process.exit(130); });
  console.log(id + ' seed ' + seed + ', ' + rounds + ' rounds, framing ' + cfg.framing + ', brain ' + (brain.model || brain.kind) + ' -> ' + out);
  await W.run(S, brain, { onRound: s => {
    W.write(s, out, brain);
    const f = s.frames[s.frames.length - 1], stt = brain.stats();
    const acts = s.decisions.filter(d => d.round === s.round).map(d => d.name + ':' + d.choice.act + (d.fallback ? '!' : '')).join(' ');
    console.log('r' + s.round + ' poverty ' + f.metrics.poverty + '% unemp ' + f.metrics.unemployment + '% gov ' + (f.governor ? f.governor.name : '-') + ' | calls ' + stt.calls + ' | ' + acts);
  } });
  const st = finish();
  const stt = brain.stats();
  console.log('\n' + ST.print(st));
  console.log('\ncalls ' + stt.calls + ', fallbacks ' + stt.fallbacks + ', tokens in ' + stt.usage.input + ' + cache ' + (stt.usage.cacheRead + stt.usage.cacheWrite) + ', out ' + stt.usage.output + ', est $' + stt.costUsd.toFixed(3) + ', ' + Math.round((Date.now() - t0) / 1000) + ' s' + (S.stopped ? ', STOPPED: ' + S.stopped : ''));
}
main().catch(e => { console.error(e); process.exit(1); });
