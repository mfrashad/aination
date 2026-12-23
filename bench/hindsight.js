/*
 * How good could a governor be who already knows the next ten years? Start from the plan of the reference, change a few orders, keep what helps, thousands of times.
 * That's not a fair player. It shows how much room there is above the reference: node bench/hindsight.js <seed> [rounds]
 */
'use strict';
const U = require('../worlds/town/util.js'), I = require('../worlds/island/island.js'), G = require('./governors.js'), N = I.N;
function run(seed, plan) { const S = I.create({ seed }); while (!I.over(S)) { I.open(S); I.close(S, plan[S.season - 1]); } return I.finish(S); }
function search(seed, rounds, knobs) {
  const r = U.rng('hindsight|' + seed), S = I.create({ seed }), g = G.reference(knobs), start = []; while (!I.over(S)) { I.open(S); const a = g.act(S); start.push({ orders: Object.assign({}, a.orders), deals: Object.assign({}, a.deals), publish: null }); I.close(S, a); }
  let best = start, top = I.score(run(seed, best)).score; const from = top, keys = Object.keys(N.orders).filter(k => k !== 'survey');
  for (let i = 0; i < rounds; i++) {
    const p = best.map(a => ({ orders: Object.assign({}, a.orders), deals: Object.assign({}, a.deals), publish: null })), wide = 0.25 * (1 - i / rounds) + 0.03, n = 1 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) { const at = Math.floor(r() * 40), len = r() < 0.5 ? 1 : 1 + Math.floor(r() * 10); if (r() < 0.1) { const id = 'L' + (1 + Math.floor(r() * 2)); p[at].deals[id] = p[at].deals[id] === 'yes' ? 'no' : 'yes'; continue; } const k = keys[Math.floor(r() * keys.length)], L = N.orders[k], add = r.normal() * wide * (L[1] - L[0]), zero = r() < 0.12; for (let t = at; t < Math.min(40, at + len); t++) p[t].orders[k] = zero ? 0 : U.clamp((p[t].orders[k] || 0) + add, L[0], L[1]); }
    const v = I.score(run(seed, p)).score; if (v > top) { top = v; best = p; }
  }
  return { from, top, plan: best, S: run(seed, best) };
}
module.exports = { search, run };
if (require.main === module) { const seed = +process.argv[2] || 1, x = search(seed, +process.argv[3] || 8000, JSON.parse(process.argv[4] || '{}')); console.log(seed, x.from.toFixed(1), '->', x.top.toFixed(1), I.score(x.S).byYear.map(v => v.toFixed(0)).join(' ')); if (process.argv[5]) x.plan.forEach((a, i) => { const f = x.S.frames[i]; console.log(i + 1, 'life', f.life.toFixed(0), 'T', f.treasury.toFixed(0), 'debt', f.debt.toFixed(0), 'ppl', f.people, 'bots', f.robots.toFixed(0), 'dam', f.dam.toFixed(2), 'for', f.forest.toFixed(0), 'skill', f.skill.toFixed(2), 'gran', f.granary.toFixed(0), Object.keys(a.orders).filter(k => a.orders[k]).map(k => k + ':' + a.orders[k].toFixed(a.orders[k] < 10 ? 1 : 0)).join(' ')); }); }
