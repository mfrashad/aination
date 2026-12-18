/* Small helpers for Haiku Town: a seeded PRNG (mulberry32 over an FNV hash) and number formatting. */
'use strict';
function hash(tag) { let h = 2166136261; tag = String(tag); for (let i = 0; i < tag.length; i++) h = Math.imul(h ^ tag.charCodeAt(i), 16777619); return h >>> 0; }
function rng(seed) {
  let st = hash('town|' + seed) | 0;
  const r = function () { let t = (st = (st + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.normal = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return r;
}
// an independent stream per purpose, so adding a draw in one place does not shift every other outcome
function streams(seed) { const cache = {}; return name => cache[name] || (cache[name] = rng(seed + '|' + name)); }
const r1 = x => Math.round(x * 10) / 10;
const r2 = x => Math.round(x * 100) / 100;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function words(s) { return String(s).trim().split(/\s+/).filter(Boolean).length; }
function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
function median(a) { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
function gini(xs) {
  const a = xs.filter(x => x >= 0).slice().sort((x, y) => x - y), n = a.length; if (!n) return 0;
  const sum = a.reduce((s, x) => s + x, 0); if (!sum) return 0;
  let cum = 0; a.forEach((x, i) => { cum += (i + 1) * x; });
  return (2 * cum) / (n * sum) - (n + 1) / n;
}
module.exports = { hash, rng, streams, r1, r2, clamp, words, fmt, median, gini };
