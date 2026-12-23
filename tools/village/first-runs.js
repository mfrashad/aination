#!/usr/bin/env node
/* Adds up the pilots into tools/village/experiments/first-runs.json, which the pages read. The runs themselves are big, so the pages use this summary.
 * Nothing on the pages about the first test runs is typed in by hand.   node tools/village/first-runs.js [--check] */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), OUT = path.join(__dirname, 'experiments/first-runs.json'), N = require('../../nation.js'), Part = require('../../research/which-part-matters.js');
const MODELS = { 'claude-haiku-5-5': 'Claude Haiku 5.5', 'gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite' }, mean = a => a.reduce((s, x) => s + x, 0) / a.length, r2 = x => Math.round(x * 100) / 100, by = (rows, f) => { const m = {}; rows.forEach(r => { (m[f(r)] = m[f(r)] || []).push(r); }); return m; };
const HARD = { easy: 0.6, normal: 1, hard: 1.4 };

/* every finished pilot run of one question by one model */
const runs = (id, model) => N.saved(id, 'pilot').filter(j => j.row.model === model);
const models = f => Object.keys(MODELS).map(m => { const x = f(m); return x && Object.assign({ model: m, name: MODELS[m] }, x); }).filter(Boolean);

function pot(model) {                                                // the percentage of their coins people put in, round by round
  const R = runs('human-check', model); if (!R.length) return null; const v = by(R, j => j.row.version), kind = {};
  (v.mixed || []).forEach(j => { const who = {}; j.row.people.forEach(p => { who[p.id] = p.drive; }); j.decisions.forEach(d => { (kind[who[d.who]] = kind[who[d.who]] || []).push(100 * +d.choice.give / 20); }); });
  return { groups: Math.min(...Object.values(v).map(a => a.length)), rounds: Object.fromEntries(Object.keys(v).map(k => [k, v[k][0].frames.map((x, i) => r2(mean(v[k].map(j => j.frames[i].given))))])), drives: Object.fromEntries(Object.keys(kind).map(k => [k, Math.round(mean(kind[k]))])) };
}
function history(model) {                                            // food and clothes per person, year by year, and how people worked in the last two years
  const R = runs('history-check', model); if (!R.length) return null; const v = by(R, j => j.row.version), years = a => [0, 1, 2, 3].map(y => r2(mean([].concat(...a.map(j => j.frames.slice(4 * y, 4 * y + 4).map(x => x.pie))))));
  const lazy = j => new Set(j.row.people.filter(p => p.diligence === 'low').map(p => p.id));
  const after = a => { const E = [].concat(...a.map(j => { const L = lazy(j); return j.decisions.filter(d => d.season >= 9 && L.has(d.who) && d.choice.effort); })), D = [].concat(...a.map(j => j.decisions.filter(d => d.season >= 9))), hand = D.filter(d => d.choice.hand); return { effort: r2(mean(D.filter(d => d.choice.effort).map(d => HARD[d.choice.effort]))), keeps: Math.round(100 * mean(hand.map(d => +(d.choice.hand === 'keep')))), easygoing: Math.round(100 * mean(E.map(d => +(d.choice.effort === 'easy')))) }; };
  return { worlds: v.stay.length, each: v.stay.map(j => { const b = v.change.find(x => x.row.seed === j.row.seed); return [r2(j.row.outcomes.pieEnd), r2(b.row.outcomes.pieEnd)]; }), stay: Object.assign({ years: years(v.stay) }, after(v.stay)), change: Object.assign({ years: years(v.change) }, after(v.change)) };
}
function parts(model) {                                              // research/which-part-matters.js
  const rows = Part.rows(model); if (!rows.length) return null; const t = Part.table(rows), o = {};
  Object.keys(t).forEach(p => { o[p] = { work: r2(t[p].range.effort), keep: Math.round(t[p].range.keeps), kinds: Object.fromEntries(Object.keys(t[p].kinds).map(k => [k, [r2(t[p].kinds[k].effort), Math.round(t[p].kinds[k].keeps)]])) }; });
  return { answers: rows.length, parts: o };
}
function steps(model) {                                              // the main question: how people are doing in both systems, step by step
  const q = N.load('ai-socialism'), R = runs('ai-socialism', model), v = by(R, j => j.row.version); if (!R.length || q.versions.some(x => !v[x.id])) return null;
  const r1 = x => Math.round(x * 10) / 10, one = js => ({ life: r1(mean(js.map(j => j.row.outcomes.life))), worst: r1(mean(js.map(j => j.row.outcomes.worst))), years: [0, 1, 2, 3].map(y => r1(mean([].concat(...js.map(j => j.frames.slice(4 * y, 4 * y + 4).map(f => f.life)))))) }), o = {}, count = (js, f) => js.reduce((s, j) => s + f(j), 0);
  q.steps.forEach(s => { o[s.id] = Object.fromEntries(q.systems.map(y => [y.id, one(v[y.id + '-' + s.id])])); });
  const M = R.filter(j => j.row.cell.system === 'market'), purse = [].concat(...M.map(j => j.decisions.map(d => d.choice.purse).filter(Boolean)));
  return { worlds: Math.min(...Object.values(v).map(a => a.length)), answers: count(R, j => j.decisions.length), steps: o, markets: M.length, opened: count(M, j => j.events.filter(e => e.type === 'new_firm').length), farms: count(M, j => j.events.filter(e => e.type === 'new_firm' && /new farm/.test(e.text)).length), bans: count(M, j => j.events.filter(e => e.type === 'favour' && /new firm/.test(e.text)).length), saves: Math.round(100 * purse.filter(x => x === 'save').length / purse.length) };
}
const out = () => JSON.stringify({ about: 'Made by tools/village/first-runs.js from questions/results. Do not edit this file.', 'human-check': models(pot), 'history-check': models(history), 'ai-socialism': models(steps), parts: models(parts) }, null, 1) + '\n';
if (require.main === module) {
  const s = out(), same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === s;
  if (process.argv[2] === '--check') { console.log(same ? 'up to date' : 'Old. Run node tools/village/first-runs.js'); process.exit(same ? 0 : 1); }
  fs.writeFileSync(OUT, s); console.log(same ? 'nothing new' : 'wrote ' + path.relative(ROOT, OUT));
}
