/*
 * Shared helpers for the state-capture experiments (tools/experiments/capture_*.js). Rule brains only.
 * Seeds are DEV seeds; 1001-1020 are refused (docs/paper/HYPOTHESES.md §1.3).
 */
'use strict';
const A = require('../../engine.js');
const ENV = require('../../envs/capture.js');
const CAP = require('../../mods/capture');
const C = CAP.lib, CI = CAP.captured_institutions;

function guardSeeds(seeds) { if (seeds.some(s => s >= 1001 && s <= 1020)) throw new Error('Seeds 1001-1020 are reserved for confirmatory runs.'); return seeds; }
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) * (x - m)))); };
const r = (x, d) => Number.isFinite(x) ? Number(x.toFixed(d == null ? 2 : d)) : null;

// mean integrity x (1 - fear) over every member of every body (0-1); null when captured_institutions is off
function integrity(W, n) {
  const st = W.state.mods && W.state.mods.captured_institutions && W.state.mods.captured_institutions[n.id];
  if (!st) return null;
  const all = []; CI.BODIES.forEach(b => st.bodies[b].members.forEach(m => all.push(m.integrity * (1 - (m.fear || 0)))));
  return mean(all);
}
// mean share lost on the way across the delivery channels (delivery_capture); null when off
function leakOf(W, n) {
  const x = W.state.mods && W.state.mods.delivery_capture && W.state.mods.delivery_capture[n.id];
  return x && x.leak ? mean(Object.keys(x.leak).map(k => x.leak[k])) : null;
}
// how a governor left office, from the events of the round they left
function classify(evs) {
  const t = evs.map(e => e.type);
  if (t.includes('impeached')) return 'coalition: impeached';
  if (t.includes('palace_removal')) return 'coalition: palace';
  const coup = evs.find(e => e.type === 'coup');
  if (coup) return coup.data && coup.data.cause === 'coalition' ? 'coalition: coup' : 'coup after unrest';
  const rc = evs.find(e => e.type === 'removed_by_courts');
  if (rc) return rc.data && rc.data.cause === 'leak' ? 'courts: insider leak' : rc.data && rc.data.reason ? 'courts: refused to leave' : 'courts: exposed';
  if (t.includes('leader_health_exit')) return 'death or ill health';
  if (t.includes('election_lost')) return 'lost election';
  if (t.includes('term_limit')) return 'term limit';
  return 'other';
}
// play one world with rule brains; returns per-nation records
function run(cfg, rounds, opts) {
  opts = opts || {};
  const W = A.createWorld(cfg);
  const byNation = {}; W.state.nations.forEach(n => { byNation[n.id] = { evs: [], exits: [], series: [] }; });
  W.on(e => {
    if (!e.nationId || !byNation[e.nationId]) return;
    const b = byNation[e.nationId];
    b.evs.push(e); if (b.evs.length > 40) b.evs.shift();
    if (e.type === 'refused_to_leave' && !b.exits.length) b.firstRefused = (e.data && e.data.how) || 'force';
    if (e.type === 'governor_changed') {
      const same = b.evs.filter(x => x.round === e.round);
      b.exits.push({ round: e.round, cause: classify(same), reason: e.data.reason });
    }
  });
  const first = {}, w0 = {}; W.state.nations.forEach(n => { first[n.id] = n.governor.name; w0[n.id] = n.governor.wealth || 0; });
  for (let i = 0; i < rounds && !W.state.over; i++) {
    const res = W.step();
    if (res.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id));
    if (W.state.round % 4 === 0) W.state.nations.forEach(n => {
      const ck = A.lib.checkOdds(W, n);
      byNation[n.id].series.push({ round: W.state.round, welfare: r(n.metrics.welfare, 1), gini: r(n.metrics.gini, 3), poverty: r(n.metrics.poverty, 1), corruption: r(n.metrics.corruption, 1),
        integrity: r(integrity(W, n), 3), court: r(ck.court, 3), leak: r(leakOf(W, n), 3), detect: r(ck.detect, 3), trust: r(n.metrics.trust, 1), firstInOffice: n.governor.name === first[n.id] });
    });
  }
  const log = (W.state.mods.personal_stakes && W.state.mods.personal_stakes.log) || [];
  return { W, nations: W.state.nations.map(n => {
    const b = byNation[n.id], firstExit = b.exits[0] || null, l = log.find(x => x.nation === n.id) || null;
    const g = firstExit ? null : n.governor;
    return { id: n.id, exits: b.exits, firstExit, series: b.series, firstRefused: b.firstRefused || null,
      firstWealth: l ? l.wealth : g ? r(g.wealth, 2) : null, firstGained: l ? l.gained : g ? r((g.wealth || 0) - w0[n.id], 2) : null, firstLegal: l ? l.legal : g ? r(g.legal || 0, 2) : null, firstProsecuted: l ? l.prosecuted : null,
      final: b.series[b.series.length - 1] };
  }) };
}
module.exports = { A, ENV, CAP, C, guardSeeds, mean, sd, r, integrity, leakOf, classify, run };
