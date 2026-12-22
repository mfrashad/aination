'use strict';
/* Which beliefs move a claim the most? Take the random worlds, sort them by one belief, and compare the fifth where it is lowest with the fifth
 * where it is highest. No extra runs. `yes` is one true/false per world. Returns every belief, the strongest first. */
exports.fifths = (points, yes, params) => {
  const n = points.length, k = Math.max(1, Math.floor(n / 5)), part = a => a.filter(i => yes[i]).length / a.length;
  return params.map(p => { const o = points.map((_, i) => i).sort((a, b) => points[a][p.id] - points[b][p.id]), low = part(o.slice(0, k)), high = part(o.slice(n - k)); return { id: p.id, short: p.short, low, high, move: Math.abs(high - low) }; }).sort((a, b) => b.move - a.move);
};
