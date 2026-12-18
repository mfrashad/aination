#!/usr/bin/env node
/*
 * Haiku Town story extractor: from a run folder, build the main causal chain(s) as ordered beats for the video director.
 *
 *   node tools/town/story.js docs/results/town-captured-s1            # writes story.json there and prints the beats
 *   const ST = require('./tools/town/story.js'); const story = ST.extract(events, frames, meta);
 *
 * Method (deterministic, no LLM):
 *   1. Score every event by type (a bribe taken, an exposure, an impeachment, a jailing, a change of governor score
 *      highest), plus its measured effect on poverty / unemployment. Messages, investigations and other minor acts are
 *      "connectors": they never become beats but carry causal links through.
 *   2. Link each beat-worthy event to its nearest beat-worthy ancestors through `causes` (skipping connectors).
 *   3. Connected groups of beat-worthy events are chains; the chain with the highest total score is the main one.
 *   4. The main story is the top chain; the next chains are woven in by round while it has fewer than 6 beats, or
 *      when a chain of 3+ beats with an exposure / jailing / impeachment / change of governor still fits in 12
 *      (woven beats are marked link:"then" rather than link:"cause"). At most 12 beats: the lowest-scored middle
 *      beats are dropped.
 * Each beat: {beat, round, summary, actors, eventIds, type, why, secret, metricChange, link}.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const BASE = { bribe_accept: 10, impeach: 10, story: 9, accusation: 8, close_gazette: 8, law_change: 7, arrest: 7, bribe_offer: 6, bribe_refuse: 6,
  contract_award: 6, appoint: 5, fire_named: 6, release: 6, censored: 6, strike: 5, wage_cut: 6, wage_raise: 5, layoff: 5, fire: 4, report: 5,
  finding: 5, hold: 5, tip: 4, protest: 3, donation: 2, propose: 2, lobby: 2, hire: 3, jail_release: 2, campaign: 1, rumour: 2 };
const MIN_BEAT = 5;
// acts of corruption and of accountability: chains holding them rank above pure policy chains, and they survive trims
const DRAMA = ['bribe_offer', 'bribe_accept', 'bribe_refuse', 'report', 'tip', 'finding', 'story', 'accusation', 'hold', 'censored', 'arrest', 'release', 'verdict', 'impeach', 'close_gazette', 'fire_named', 'appoint'];

function score(e, events) {
  let s = BASE[e.type] || 0;
  if (e.type === 'verdict') s = e.data && e.data.verdict === 'guilty' ? 10 : 6;
  if (e.type === 'election') s = e.data && (e.data.acting || (e.data.incumbent !== e.target.id)) ? 10 : 6;
  if (e.type === 'metric_shift') s = 4 + Math.min(5, Math.abs((e.effects && (e.effects.poverty || e.effects.unemployment / 2 || e.effects.medianWage / 2)) || 0) / 1.5);
  if (e.type === 'bribe_offer' && e.data && e.data.accepted) s += 1;
  if (e.type === 'donation' && e.amount >= 300) s += 3;
  if (e.effects && e.type !== 'metric_shift') s += Math.min(3, Math.abs(e.effects.poverty || 0) * 0.5 + Math.abs(e.effects.unemployment || 0) * 0.2);
  if (e.secret && e.visible) s += 1;                       // a secret that came out
  return s;
}

function extract(events, frames, meta) {
  const byId = {}; events.forEach(e => { byId[e.id] = e; });
  const sc = {}; events.forEach(e => { sc[e.id] = e.type === 'message' ? 0 : score(e, events); });
  const beatWorthy = e => sc[e.id] >= MIN_BEAT && e.type !== 'contract_end';
  // nearest beat-worthy ancestors
  const memo = {};
  function anc(id, depth) {
    if (memo[id]) return memo[id];
    const out = new Set();
    const e = byId[id]; if (!e || depth > 40) return out;
    e.causes.forEach(c => { const p = byId[c]; if (!p) return; if (beatWorthy(p)) out.add(c); else anc(c, depth + 1).forEach(x => out.add(x)); });
    return (memo[id] = out);
  }
  const nodes = events.filter(beatWorthy);
  const adj = {}; nodes.forEach(n => { adj[n.id] = adj[n.id] || new Set(); });
  nodes.forEach(n => anc(n.id, 0).forEach(p => { adj[n.id].add(p); (adj[p] = adj[p] || new Set()).add(n.id); }));
  // components
  const seen = new Set(), comps = [];
  nodes.forEach(n => {
    if (seen.has(n.id)) return;
    const comp = [], st = [n.id]; seen.add(n.id);
    while (st.length) { const x = st.pop(); comp.push(x); adj[x].forEach(y => { if (!seen.has(y)) { seen.add(y); st.push(y); } }); }
    comps.push(comp);
  });
  const compScore = c => c.reduce((s, id) => s + sc[id] + (DRAMA.indexOf(byId[id].type) >= 0 ? 12 : 0), 0) + (c.length > 1 ? 5 * (c.length - 1) : 0);
  comps.sort((a, b) => compScore(b) - compScore(a) || idn(a[0]) - idn(b[0]));
  const chains = comps.filter(c => c.length > 1).slice(0, 4).map(c => ({ score: Math.round(compScore(c)), beats: toBeats(trim(c.slice().sort(byOrder), 12), 'cause') }));
  // main story
  let main = comps.length ? comps[0].slice() : [];
  const linkOf = {}; main.forEach(id => { linkOf[id] = 'cause'; });
  for (let i = 1; i < comps.length; i++) {
    const strong = comps[i].length >= 3 && comps[i].some(id => sc[id] >= 9);
    if (!(main.length < 6 || (strong && main.length + comps[i].length <= 15))) continue;
    if (comps[i].length < 2 && comps[i].every(id => sc[id] < 8)) continue;
    comps[i].forEach(id => { linkOf[id] = 'then'; }); main = main.concat(comps[i]);
  }
  if (main.length < 6) nodes.slice().sort((a, b) => sc[b.id] - sc[a.id]).forEach(n => { if (main.length < 6 && main.indexOf(n.id) < 0) { main.push(n.id); linkOf[n.id] = 'then'; } });
  main = trim(main.sort(byOrder), 12);
  const beats = toBeats(main, null, linkOf);

  function byOrder(a, b) { return byId[a].round - byId[b].round || idn(a) - idn(b); }
  function trim(ids, max) {
    if (ids.length <= max) return ids;
    const keep = new Set([ids[0], ids[ids.length - 1]]);
    const rank = id => sc[id] + (DRAMA.indexOf(byId[id].type) >= 0 ? 4 : 0);
    ids.slice(1, -1).sort((a, b) => rank(b) - rank(a) || idn(a) - idn(b)).slice(0, max - 2).forEach(id => keep.add(id));
    return ids.filter(id => keep.has(id));
  }
  function toBeats(ids, link, linkMap) {
    return ids.map((id, i) => {
      const e = byId[id];
      const actors = [e.actor.name].concat(e.target ? [e.target.name] : []).filter(n => n !== 'Town');
      let mc = null;
      if (e.type === 'metric_shift') mc = { [e.data.metric]: { from: e.data.from, to: e.data.to } };
      else if (e.effects) mc = e.effects;
      return { beat: i + 1, round: e.round, summary: e.summary, actors, eventIds: [id], type: e.type, why: e.why, secret: !!e.secret, exposedBy: e.exposedBy || null,
        metricChange: mc, link: i === 0 ? null : (linkMap ? linkMap[id] : link) };
    });
  }
  const f0 = frames[0], f1 = frames[frames.length - 1];
  const cl = b => sc[b.eventIds[0]] + (DRAMA.indexOf(b.type) >= 0 || b.type === 'election' ? 5 : 0);
  const climax = beats.slice().sort((a, b) => cl(b) - cl(a) || b.round - a.round)[0];
  const cast = meta && meta.characters ? meta.characters.map(c => { const s = f1.characters[c.id] || {}; return { id: c.id, name: c.name, role: s.role || c.role, startWealth: c.startWealth, endWealth: s.wealth, status: s.status }; }) : [];
  return {
    format: 'aination-town-story-v1', scenario: meta && meta.scenario, seed: meta && meta.seed, model: meta && meta.model, framing: meta && meta.framing,
    title: (meta ? meta.scenario + ' s' + meta.seed + ': ' : '') + (climax ? climax.summary : 'a quiet town'),
    metrics: { start: pick(f0.metrics), end: pick(f1.metrics) }, beats, chains, cast
  };
}
function pick(m) { return { poverty: m.poverty, unemployment: m.unemployment, gini: m.gini, wellbeing: m.wellbeing, medianWage: m.medianWage }; }
function idn(id) { return +String(id).slice(1); }
function readJsonl(p) { return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); }
function fromDir(dir) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
  return extract(readJsonl(path.join(dir, 'events.jsonl')), readJsonl(path.join(dir, 'frames.jsonl')), meta);
}
function print(st) {
  const lines = [st.title, 'poverty ' + st.metrics.start.poverty + '% -> ' + st.metrics.end.poverty + '%, unemployment ' + st.metrics.start.unemployment + '% -> ' + st.metrics.end.unemployment + '%'];
  st.beats.forEach(b => lines.push(String(b.beat).padStart(2) + '. [r' + b.round + (b.secret ? ', secret' : '') + '] ' + b.summary + (b.why ? '  -- "' + b.why + '"' : '')));
  return lines.join('\n');
}
module.exports = { extract, fromDir, print, score };

if (require.main === module) {
  const dirs = process.argv.slice(2);
  if (!dirs.length) { console.error('usage: node tools/town/story.js <run dir> [...]'); process.exit(1); }
  dirs.forEach(dir => {
    const st = fromDir(dir);
    fs.writeFileSync(path.join(dir, 'story.json'), JSON.stringify(st, null, 1) + '\n');
    console.log(print(st) + '\n');
  });
}
