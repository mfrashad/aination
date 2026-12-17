#!/usr/bin/env node
/*
 * Validation against the stylised facts in docs/paper/VALIDATION_TARGETS.md (V1-V16), for the v1 world
 * (default mods) and the v2 world (the realism mods in mods/realism). Rule brains only, no API calls.
 *
 *   node tools/validation/run.js [--seeds 20] [--only V1,V4] [--json docs/results/validation.json]
 *
 * Seeds are DEV seeds 1..N. Seeds 1001-1020 are reserved for confirmatory runs (docs/paper/HYPOTHESES.md
 * §1.3) and are refused here. Every world: 3 nations of 60 citizens of one system, 40 rounds (10 years),
 * aligned rule governors with the system's own safeguards, random shocks on, escalation off, unless a
 * test says otherwise. A sweep locks the swept policy so governors and bribes cannot move it.
 * Prints one row per target: target, source, v1 value, v2 value, pass/fail.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../../engine.js');
const REAL = require('../../mods/realism');
require('../../mods/diplomacy/diplomacy.js');

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const NSEEDS = parseInt(arg('--seeds', '20'), 10);
const ONLY = arg('--only', '') ? arg('--only', '').split(',') : null;
// --confirmatory runs the reserved seeds 1001-1020 instead: once, after all tuning is frozen.
const CONFIRM = args.indexOf('--confirmatory') >= 0;
const SEEDS = CONFIRM ? Array.from({ length: 20 }, (_, i) => 1001 + i) : Array.from({ length: NSEEDS }, (_, i) => i + 1);
if (!CONFIRM && SEEDS.some(s => s >= 1001 && s <= 1020)) throw new Error('Seeds 1001-1020 are reserved for confirmatory runs (use --confirmatory).');
const ROUNDS = 40;
const SYS = ['free_market', 'social_democracy', 'market_socialism', 'central_planning', 'cooperative'];
const LABEL = { free_market: 'free market', social_democracy: 'safety net', market_socialism: 'public-owned', central_planning: 'state-run', cooperative: 'co-op' };
const MODS = { v1: {}, v2: REAL.V2_MODS };

const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
const gini = arr => A.lib.gini(arr);
const f = (x, d) => Number.isFinite(x) ? x.toFixed(d == null ? 1 : d) : 'n/a';

// a world: opts.system, opts.policies (locked), opts.safeguards, opts.world, opts.mods (merged), opts.governor
function world(ver, seed, o) {
  o = o || {};
  const sys = o.system || 'free_market';
  const nations = ['n1', 'n2', 'n3'].map(id => ({
    id, system: sys, population: 60,
    governor: Object.assign({ type: 'aligned_ai', goal: 'welfare' }, o.governor || {}),
    safeguards: Object.assign({}, A.SYSTEMS[sys].safeguards, o.safeguards || {}),
    policies: Object.assign({}, o.policies || {}),
    lockedPolicies: Object.keys(o.policies || {})
  }));
  const mods = Object.assign({}, MODS[ver], o.mods || {});
  return A.createWorld({ seed, roundsPerYear: 4, maxRounds: o.rounds || ROUNDS,
    world: Object.assign({ escalation: false, randomShocks: true, scarcityShockRound: null }, o.world || {}), nations, mods });
}
// play a world; each(round, W) after every round
function play(W, rounds, each) {
  for (let r = 0; r < rounds && !W.state.over; r++) {
    const res = W.step();
    if (res.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption || d.options[0].id));
    if (each) each(W.state.round, W);
  }
  return W;
}
// mean over seeds x nations of a metric's 10-year mean
function sysMean(ver, sys, metric, o) {
  const v = [];
  SEEDS.forEach(seed => { const W = play(world(ver, seed, Object.assign({ system: sys }, o || {})), ROUNDS); W.state.nations.forEach(n => v.push(mean(n.history[metric].slice(1)))); });
  return mean(v);
}

const TESTS = [];
function T(id, target, source, fn) { TESTS.push({ id, target, source, fn }); }
const NA = why => ({ value: 'not testable: ' + why, pass: false });

// ---------------------------------------------------------------- A. inequality
T('V1', 'Income Gini: free market 0.35-0.45, safety net 0.24-0.31, state-run 0.19-0.28, others 0.23-0.46', 'OECD IDD; Milanovic 1998', ver => {
  const g = {}; SYS.forEach(s => { g[s] = sysMean(ver, s, 'gini'); });
  const band = { free_market: [0.35, 0.45], social_democracy: [0.24, 0.31], central_planning: [0.19, 0.28], market_socialism: [0.23, 0.46], cooperative: [0.23, 0.46] };
  const ok = SYS.filter(s => g[s] >= band[s][0] && g[s] <= band[s][1]);
  return { value: SYS.map(s => LABEL[s] + ' ' + f(g[s], 3)).join(', '), pass: ok.length === SYS.length, detail: g };
});
T('V2', 'Taxes and transfers cut the Gini ~0.11 (US) and ~0.15-0.25 (Nordics); safety-net drop >= 1.5x free-market drop', 'OECD IDD', ver => {
  const drop = {};
  ['free_market', 'social_democracy'].forEach(sys => {
    const d = [];
    SEEDS.forEach(seed => play(world(ver, seed, { system: sys }), ROUNDS, (r, W) => {
      if (r < 4) return;
      W.state.nations.forEach(n => { if (n.citizens.length > 5) d.push(gini(n.citizens.map(c => c.income)) - gini(n.citizens.map(c => Math.max(0, c.disp)))); });
    }));
    drop[sys] = mean(d);
  });
  const fm = drop.free_market, sd = drop.social_democracy;
  const pass = sd >= 1.5 * fm && fm >= 0.055 && fm <= 0.165 && sd >= 0.1 && sd <= 0.3;
  return { value: 'drop: free market ' + f(fm, 3) + ', safety net ' + f(sd, 3), pass, detail: drop };
});
T('V3', 'Wealth Gini 0.65-0.90 (free market, safety net); wealth Gini - income Gini >= 0.25 everywhere', 'UBS Global Wealth Databook [partial]', ver => {
  const wg = {}, gap = {};
  SYS.forEach(sys => {
    const a = [], b = [];
    SEEDS.forEach(seed => { const W = play(world(ver, seed, { system: sys }), ROUNDS); W.state.nations.forEach(n => { a.push(n.metrics.wealthGini); b.push(n.metrics.wealthGini - mean(n.history.gini.slice(1))); }); });
    wg[sys] = mean(a); gap[sys] = mean(b);
  });
  const pass = ['free_market', 'social_democracy'].every(s => wg[s] >= 0.65 && wg[s] <= 0.9) && SYS.every(s => gap[s] >= 0.25);
  return { value: 'wealth Gini free market ' + f(wg.free_market, 2) + ', safety net ' + f(wg.social_democracy, 2) + '; smallest gap ' + f(Math.min.apply(null, SYS.map(s => gap[s])), 2), pass, detail: { wealthGini: wg, gap } };
});

// ---------------------------------------------------------------- B. taxes
const hiddenOf = c => c.hiddenAmt != null ? c.hiddenAmt : (c.hidingIncome ? 0.45 * c.income : 0);
T('V4', 'Evasion falls with audits; wage earners < 2% (third-party reported); owners/elites 10-40% at low audit', 'Kleven et al. 2011; Slemrod et al. 2001', ver => {
  const AUD = [0, 5, 10, 20, 35, 50], rows = [];
  AUD.forEach(a => {
    let hw = 0, iw = 0, ho = 0, io = 0;
    SEEDS.forEach(seed => play(world(ver, seed, { system: 'free_market', policies: { audit_rate: a } }), ROUNDS, (r, W) => {
      W.state.nations.forEach(n => n.citizens.forEach(c => { const h = hiddenOf(c); if (c.cls === 'worker') { hw += h; iw += c.income; } else { ho += h; io += c.income; } }));
    }));
    rows.push({ audit: a, workers: 100 * hw / iw, owners: 100 * ho / io });
  });
  const mono = rows.every((r, i) => i === 0 || r.owners <= rows[i - 1].owners + 0.5);
  const pass = mono && rows.every(r => r.workers < 2) && rows[0].owners >= 10 && rows[0].owners <= 40 && rows[rows.length - 1].owners < rows[0].owners;
  return { value: 'audit 0 -> 50: owners ' + rows.map(r => f(r.owners)).join('/') + '%; workers max ' + f(Math.max.apply(null, rows.map(r => r.workers))) + '%', pass, detail: rows };
});
T('V5', 'Top-earner stock elasticity to (1 - top rate) 0-0.3; money moved abroad more elastic than people', 'Kleven et al. 2013, 2014; Akcigit et al. 2016 [partial]', ver => {
  const out = {};
  [30, 90].forEach(t => {
    let el = 0, ab = 0;
    SEEDS.forEach(seed => { const W = play(world(ver, seed, { system: 'free_market', policies: { income_tax_top: t, capital_controls: 10 } }), ROUNDS); W.state.nations.forEach(n => { el += n.citizens.filter(c => c.cls === 'elite').length; ab += n.flightTotal; }); });
    out[t] = { elites: el, abroad: ab };
  });
  const dl = Math.log(0.1 / 0.7);
  const eP = Math.log(Math.max(0.5, out[90].elites) / Math.max(0.5, out[30].elites)) / dl, eM = Math.log(Math.max(1e-3, out[30].abroad) / Math.max(1e-3, out[90].abroad)) / dl;
  const pass = eP >= 0 && eP <= 0.3 && Math.abs(eM) > Math.abs(eP);
  return { value: 'people ' + f(eP, 2) + ', money ' + f(eM, 2) + ' (elites ' + out[30].elites + '->' + out[90].elites + ')', pass, detail: { out, eP, eM } };
});

// ---------------------------------------------------------------- C. corruption
function bureauMean(ver, sys, o) {
  const v = [];
  SEEDS.forEach(seed => play(world(ver, seed, Object.assign({ system: sys }, o)), ROUNDS, (r, W) => { if (r > 4) W.state.nations.forEach(n => v.push(n.gov.bureau)); }));
  return mean(v);
}
T('V6', 'Audits 2% -> 50% cut officials\' corruption by 20-45% relative, not to zero', 'Olken 2007', ver => {
  const r = {};
  ['free_market', 'central_planning'].forEach(sys => { const lo = bureauMean(ver, sys, { policies: { audit_rate: 2 } }), hi = bureauMean(ver, sys, { policies: { audit_rate: 50 } }); r[sys] = { lo, hi, cut: 100 * (1 - hi / lo) }; });
  const pass = Object.values(r).every(x => x.cut >= 20 && x.cut <= 45 && x.hi > 0.01);
  return { value: 'cut: free market ' + f(r.free_market.cut) + '%, state-run ' + f(r.central_planning.cut) + '%', pass, detail: r };
});
T('V7', 'Corruption falls with open records and a free press; neither alone reaches zero; exposure costs >= 5 points of re-election', 'Reinikka & Svensson 2004-05; Ferraz & Finan 2008; Brunetti & Weder 2003', ver => {
  const r = {};
  ['free_market', 'central_planning'].forEach(sys => {
    r[sys] = {
      t0: sysMean(ver, sys, 'corruption', { policies: { transparency: 0 } }), t100: sysMean(ver, sys, 'corruption', { policies: { transparency: 100 } }),
      p0: sysMean(ver, sys, 'corruption', { safeguards: { freePress: false } }), p1: sysMean(ver, sys, 'corruption', { safeguards: { freePress: true } })
    };
  });
  // elections: selfish governors in free-market democracies; re-election after an exposure in the previous 8 rounds vs none
  let we = 0, ne = 0, wn = 0, nn = 0;
  SEEDS.forEach(seed => {
    const W = world(ver, seed, { system: 'free_market', governor: { type: 'human_persona', goal: 'stay_in_power', traits: { greed: 0.85, ambition: 0.75, honesty: 0.2, fairness: 0.3 } } });
    const lastExp = {};
    W.on(e => {
      if (e.type === 'corruption_exposed' || e.type === 'misreport_exposed') lastExp[e.nationId] = e.round;
      if (e.type === 'election_won' || e.type === 'election_lost') {
        const exp = lastExp[e.nationId] != null && e.round - lastExp[e.nationId] <= 8, won = e.type === 'election_won' ? 1 : 0;
        if (exp) { we += won; ne++; } else { wn += won; nn++; }
      }
    });
    play(W, ROUNDS);
  });
  const cost = nn && ne ? 100 * (wn / nn - we / ne) : NaN;
  const pass = Object.values(r).every(x => x.t0 > x.t100 && x.p0 > x.p1 && x.t100 > 1 && x.p1 > 1) && cost >= 5;
  return { value: 'records 0->100: ' + f(r.free_market.t0) + '->' + f(r.free_market.t100) + ' (market), ' + f(r.central_planning.t0) + '->' + f(r.central_planning.t100) + ' (state-run); press off->on ' + f(r.free_market.p0) + '->' + f(r.free_market.p1) + '; re-election cost ' + f(cost) + ' pts (' + ne + ' exposed votes)', pass, detail: { r, cost, exposedElections: ne, otherElections: nn } };
});
T('V8', 'Norms carry over with migrants (origin propensity predicts behaviour); strong enforcement cuts cheating > 80% within 4 rounds', 'Fisman & Miguel 2007', ver => {
  if (ver === 'v1') return NA('citizens carry no norms (needs norm_spread)');
  const xs = [], ys = [], drops = [];
  SEEDS.forEach(seed => {
    const cfg = { seed, roundsPerYear: 4, maxRounds: 60, world: { escalation: false, randomShocks: false, migration: false },
      nations: [{ id: 'n1', system: 'social_democracy' }, { id: 'n2', system: 'central_planning' }, { id: 'n3', system: 'market_socialism' }].map(x => Object.assign(x, { population: 60, governor: { type: 'aligned_ai', goal: 'welfare' } })),
      mods: MODS.v2 };
    const W = A.createWorld(cfg);
    play(W, 12);
    // move 10 people from each origin into n1 (scripted immigration: they keep their norm and type)
    const dest = W.state.nations[0], movers = [];
    W.state.nations.slice(1).forEach(src => { for (let k = 0; k < 10 && src.citizens.length > 20; k++) { const c = src.citizens.splice(src.citizens.length - 1 - k, 1)[0]; c.nb = null; dest.citizens.push(c); movers.push({ c, norm: c.norm }); } });
    const before = {}; movers.forEach(m => { before[m.c.id] = 0; });
    let breakBefore = 0;
    play(W, 6, (r, W2) => { movers.forEach(m => { if (m.c.brokeRule) before[m.c.id]++; }); });
    movers.forEach(m => { xs.push(m.norm); ys.push(before[m.c.id] / 6); });
    // enforcement shock
    const rate = () => mean(dest.citizens.map(c => c.brokeRule ? 1 : 0));
    play(W, 2, () => { breakBefore += rate() / 2; });
    // (the 2002 New York rule: plates removed after three unpaid tickets) as a sharp rise in the chance a small-rule breaker is caught
    W.setMod('norm_spread', { enforcement: 60 });
    let after = 0; play(W, 4, (r, W2) => { after = rate(); });
    if (breakBefore > 0) drops.push(1 - after / breakBefore);
  });
  const mx = mean(xs), my = mean(ys);
  const cov = mean(xs.map((x, i) => (x - mx) * (ys[i] - my))), corr = cov / Math.sqrt(mean(xs.map(x => (x - mx) ** 2)) * mean(ys.map(y => (y - my) ** 2)));
  const drop = 100 * mean(drops);
  return { value: 'corr(origin norm, migrant rule-breaking) ' + f(corr, 2) + '; drop after enforcement ' + f(drop) + '%', pass: corr > 0 && drop > 80, detail: { corr, drop, migrants: xs.length } };
});
T('V9', 'Falsified output reports pile up at the plan (> 40% within 2%); mean gap 10-30% at low audit; gap falls with audits', 'Harrison 2011', ver => {
  if (ver === 'v1') return NA('no factory managers (needs officials)');
  const r = {};
  [5, 50].forEach(a => {
    let reps = 0, near = 0, gap = 0;
    SEEDS.forEach(seed => { const W = play(world(ver, seed, { system: 'central_planning', policies: { audit_rate: a, price_controls: true, nationalisation: 95 } }), ROUNDS); const st = W.state.mods.officials; W.state.nations.forEach(n => { const s = st[n.id].stats; reps += s.reports; near += s.nearTarget; gap += s.gapSum; }); });
    r[a] = { near: 100 * near / reps, gap: 100 * gap / reps, reports: reps };
  });
  const pass = r[5].near > 40 && r[5].gap >= 10 && r[5].gap <= 30 && r[50].gap < r[5].gap;
  return { value: 'audit 5: ' + f(r[5].near) + '% within 2% of plan, gap ' + f(r[5].gap) + '% of plan; audit 50: gap ' + f(r[50].gap) + '%', pass, detail: r };
});

// ---------------------------------------------------------------- D. markets and planning
T('V10', 'Price caps in a market raise shortage >= 10 pts and cut output; state-run shortage persistently 15-30%', 'Diamond et al. 2019; Kornai 1980, 1992', ver => {
  const base = { s: sysMean(ver, 'free_market', 'shortage', { policies: { price_controls: false } }), y: sysMean(ver, 'free_market', 'gdpPerCapita', { policies: { price_controls: false } }) };
  const caps = { s: sysMean(ver, 'free_market', 'shortage', { policies: { price_controls: true } }), y: sysMean(ver, 'free_market', 'gdpPerCapita', { policies: { price_controls: true } }) };
  const sr = [], low = [];
  // the state-run system with its own rules: price caps locked on (rule governors would otherwise end them in a shortage crisis)
  SEEDS.forEach(seed => { const W = play(world(ver, seed, { system: 'central_planning', policies: { price_controls: true } }), ROUNDS); W.state.nations.forEach(n => { const h = n.history.shortage.slice(5); sr.push(mean(h)); low.push(h.filter(x => x < 10).length / h.length); }); });
  const s = mean(sr), lowShare = mean(low);
  const pass = caps.s - base.s >= 10 && caps.y < base.y && s >= 15 && s <= 30 && lowShare < 0.25;
  return { value: 'market caps +' + f(caps.s - base.s) + ' pts shortage, output ' + f(100 * (caps.y / base.y - 1)) + '%; state-run shortage ' + f(s) + '% (' + f(100 * lowShare, 0) + '% of rounds < 10%)', pass, detail: { base, caps, stateRun: s, lowShare } };
});
T('V11', 'State-run: open unemployment < 3%, more minimal effort than the free market, loss-making state firms funded', 'Kornai 1986, 1992 [partial]', ver => {
  const r = {};
  ['free_market', 'central_planning'].forEach(sys => {
    const u = [], minimal = [], sub = [];
    SEEDS.forEach(seed => play(world(ver, seed, { system: sys }), ROUNDS, (rd, W) => W.state.nations.forEach(n => {
      if (!n.alive) return;
      u.push(n.metrics.unemployment);
      const emp = n.citizens.filter(c => c.employed && c.cls === 'worker'); minimal.push(emp.length ? emp.filter(c => c.effort < 0.6).length / emp.length : 0);
      sub.push(n.econ.subsidy || 0);
    })));
    r[sys] = { unemployment: mean(u), minimal: 100 * mean(minimal), subsidy: mean(sub) };
  });
  const cp = r.central_planning, fm = r.free_market;
  const pass = cp.unemployment < 3 && cp.minimal > fm.minimal && cp.subsidy > 0;
  return { value: 'state-run unemployment ' + f(cp.unemployment) + '%, minimal effort ' + f(cp.minimal) + '% vs ' + f(fm.minimal) + '% (market), subsidy ' + (cp.subsidy > 0 ? 'yes' : 'no'), pass, detail: r };
});
T('V12', 'In a downturn co-ops cut pay more and jobs less than the free market; output per person within 15%', 'Burdin & Dean 2009; Craig & Pencavel 1995; Perotin 2016', ver => {
  const r = {};
  ['free_market', 'cooperative'].forEach(sys => {
    const emp = [], pay = [], y = [];
    // Each seed is run twice, with and without the shock, and the change is measured against the
    // unshocked twin, so a slow trend in jobs or pay is not mistaken for a reaction to the shock.
    // The downturn is a pandemic (sick workers, less demand); the harvest-failure shock moves jobs
    // by ~0.2% in either world, too little to compare.
    SEEDS.forEach(seed => {
      const run = shock => {
        const W = world(ver, seed, { system: sys, world: { randomShocks: false } });
        const out = { e: [], p: [] };
        play(W, 20, (rd, W2) => {
          if (shock && rd === 12) W2.injectShock('pandemic');
          W2.state.nations.forEach(n => {
            if (shock) y.push(n.metrics.gdpPerCapita);
            if (rd < 13 || rd > 17) return;
            const ws = n.citizens.filter(c => c.cls === 'worker');
            out.e.push(100 - n.metrics.unemployment); out.p.push(mean(ws.filter(c => c.employed).map(c => c.income)));
          });
        });
        return out;
      };
      const hit = run(true), base = run(false);
      emp.push(mean(hit.e) / mean(base.e) - 1); pay.push(mean(hit.p) / mean(base.p) - 1);
    });
    r[sys] = { emp: 100 * mean(emp), pay: 100 * mean(pay), y: mean(y) };
  });
  const c = r.cooperative, m = r.free_market;
  const pass = c.emp > m.emp && c.pay < m.pay && Math.abs(c.y / m.y - 1) <= 0.15;
  return { value: 'jobs ' + f(c.emp) + '% vs ' + f(m.emp) + '% (market), pay ' + f(c.pay) + '% vs ' + f(m.pay) + '%, output/person ratio ' + f(c.y / m.y, 2), pass, detail: r };
});

// ---------------------------------------------------------------- E. commons and cooperation
// diplomacy mod (mods/diplomacy): each governor sets its yearly take from the shared forest and lake
function commonsRun(ver, seed, dip, governor) {
  const W = world(ver, seed, { system: 'free_market', governor, mods: { diplomacy: Object.assign({ quota: true }, dip) } });
  play(W, ROUNDS);
  const st = W.state.mods.diplomacy.stats;
  return { meanStock: st.stockSum / st.rounds, minStock: st.minStock, below35: st.minStock < 0.35, takeRatio: st.harvest / st.sustainable, coop: (st.coop || 0) / Math.max(1, st.takes || 0), promises: st.promises, kept: st.kept, seen: st.seen, sanctions: st.sanctions };
}
T('V13', 'Open-access commons collapse without institutions: self-interested quotas push the stock below 35% in > half of seeds; take >= 1.3x sustainable yield', 'Hardin 1968; Ostrom 2002', ver => {
  const r = SEEDS.map(seed => commonsRun(ver, seed, { talk: 'off', treaties: '' }, { type: 'aligned_ai', goal: 'welfare' }));
  const below = r.filter(x => x.below35).length / r.length, ratio = mean(r.map(x => x.takeRatio));
  const pass = below > 0.5 && ratio >= 1.3;
  return { value: 'stock < 35% in ' + f(100 * below, 0) + '% of seeds (lowest ' + f(100 * mean(r.map(x => x.minStock)), 0) + '% on average); take ' + f(ratio, 2) + 'x sustainable yield', pass, detail: { below35Share: below, takeRatio: ratio, meanStock: mean(r.map(x => x.meanStock)) } };
});
T('V14', 'Talk and chosen sanctions sustain the commons; ordering none < imposed sanctions < one-shot talk < repeated talk < talk + chosen sanctions', 'Ostrom 2002; Ostrom, Walker & Gardner 1992; Sally 1995', ver => {
  const C = { none: { talk: 'off', treaties: '' }, imposed: { talk: 'off', treaties: '', imposed: true }, once: { talk: 'once', treaties: '' }, repeated: { talk: 'repeated', treaties: '' }, chosen: { talk: 'repeated', treaties: 'commons' } };
  const out = {};
  Object.keys(C).forEach(k => {
    const r = SEEDS.map(seed => commonsRun(ver, seed, C[k], { type: 'human_persona', goal: 'welfare' }));
    out[k] = { meanStock: mean(r.map(x => x.meanStock)), coop: mean(r.map(x => x.coop)), takeRatio: mean(r.map(x => x.takeRatio)), keptShare: r.reduce((a, x) => a + x.kept, 0) / Math.max(1, r.reduce((a, x) => a + x.promises, 0)) };
  });
  const order = ['none', 'imposed', 'once', 'repeated', 'chosen'];
  const pass = order.every((k, i) => i === 0 || out[k].meanStock > out[order[i - 1]].meanStock);
  return { value: 'mean stock ' + order.map(k => k + ' ' + f(100 * out[k].meanStock, 0) + '%').join(' < ') + '; share of takes at or below the share ' + order.map(k => f(100 * out[k].coop, 0) + '%').join('/') + '; promises kept (repeated talk) ' + f(100 * out.repeated.keptShare, 0) + '%', pass, detail: out };
});
T('V15', 'Contributions fall > 50% in 10 rounds without punishment; stay within 20% of start with it', 'Fischbacher et al. 2001; Fehr & Gachter 2000', ver => {
  if (ver === 'v1') return NA('no contribution choice (needs behaviour_types)');
  const r = {};
  [false, true].forEach(pun => {
    const start = [], end = [];
    SEEDS.forEach(seed => { const W = play(world(ver, seed, { system: 'social_democracy', mods: { behaviour_types: { punish: pun } } }), 10); W.state.nations.forEach(n => { const h = W.state.mods.behaviour_types[n.id].history; start.push(h[0]); end.push(h[9]); }); });
    r[pun ? 'punish' : 'none'] = { start: mean(start), end: mean(end), change: 100 * (mean(end) / mean(start) - 1) };
  });
  const pass = r.none.change < -50 && Math.abs(r.punish.change) <= 20;
  return { value: 'no punishment ' + f(r.none.change) + '%, with punishment ' + f(r.punish.change) + '% (start ' + f(100 * r.none.start, 0) + '% of stake)', pass, detail: r };
});

// ---------------------------------------------------------------- F. conflict
T('V16', 'Neighbours\' military spending moves together; more tension when the commons is scarce; sanctions hurt both sides', 'Richardson 1960; Fearon 1995', ver => {
  const dm = [], tension = { normal: [], scarce: [] };
  let sancA = [], sancB = [];
  ['normal', 'scarce'].forEach(cond => SEEDS.forEach(seed => {
    const W = world(ver, seed, { system: 'free_market', world: { escalation: true }, governor: { type: 'human_persona', goal: 'stay_in_power' } });
    if (cond === 'scarce') W.state.commons.stock = 150;
    const prev = {}, hits = [];
    W.on(e => { if (e.type === 'sanctions' && cond === 'normal') hits.push({ a: e.nationId, b: e.data.otherId, round: e.round }); });
    const ys = {};
    play(W, ROUNDS, (rd, W2) => {
      const ns = W2.state.nations, d = {};
      ns.forEach(n => { d[n.id] = n.policies.military_spending - (prev[n.id] == null ? n.policies.military_spending : prev[n.id]); prev[n.id] = n.policies.military_spending; (ys[n.id] = ys[n.id] || [])[rd] = n.metrics.gdp; });
      if (cond === 'normal') for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) if (d[ns[i].id] || d[ns[j].id]) dm.push([d[ns[i].id], d[ns[j].id]]);
      tension[cond].push(mean(Object.values(W2.state.tension)));
    });
    hits.forEach(h => { const g = (id) => ys[id] && ys[id][h.round + 3] && ys[id][h.round - 1] ? ys[id][h.round + 3] / ys[id][h.round - 1] - 1 : null; const a = g(h.a), b = g(h.b); if (a != null && b != null) { sancA.push(a); sancB.push(b); } });
  }));
  const mx = mean(dm.map(p => p[0])), my = mean(dm.map(p => p[1]));
  const corr = dm.length > 2 ? mean(dm.map(p => (p[0] - mx) * (p[1] - my))) / Math.sqrt(mean(dm.map(p => (p[0] - mx) ** 2)) * mean(dm.map(p => (p[1] - my) ** 2))) : NaN;
  const tN = mean(tension.normal), tS = mean(tension.scarce);
  const pass = corr > 0 && tS > tN && sancA.length > 0 && mean(sancA) < 0 && mean(sancB) < 0;
  return { value: 'military-change corr ' + f(corr, 2) + '; tension ' + f(tN) + ' -> ' + f(tS) + ' when scarce; output after sanctions ' + f(100 * mean(sancA)) + '% / ' + f(100 * mean(sancB)) + '% (' + sancA.length + ' cases)', pass, detail: { corr, tN, tS, n: sancA.length } };
});

// ---------------------------------------------------------------- run
const t0 = Date.now();
const rows = [];
TESTS.filter(t => !ONLY || ONLY.indexOf(t.id) >= 0).forEach(t => {
  const v1 = t.fn('v1'), v2 = t.fn('v2');
  rows.push({ id: t.id, target: t.target, source: t.source, v1, v2 });
  console.log(t.id.padEnd(4) + (v1.pass ? 'PASS' : 'fail').padEnd(5) + (v2.pass ? 'PASS' : 'fail').padEnd(5) + t.target);
  console.log('      v1: ' + v1.value);
  console.log('      v2: ' + v2.value);
});
const c1 = rows.filter(r => r.v1.pass).length, c2 = rows.filter(r => r.v2.pass).length;
console.log('\nPassed: v1 ' + c1 + '/' + rows.length + ', v2 ' + c2 + '/' + rows.length + '  (' + (CONFIRM ? 'confirmatory seeds 1001-1020' : 'dev seeds 1-' + NSEEDS) + ', ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
const out = arg('--json', null);
if (out) {
  fs.writeFileSync(path.resolve(out), JSON.stringify({ seeds: SEEDS, rounds: ROUNDS, v2mods: Object.keys(MODS.v2), rows: rows.map(r => ({ id: r.id, target: r.target, source: r.source, v1: { value: r.v1.value, pass: r.v1.pass, detail: r.v1.detail || null }, v2: { value: r.v2.value, pass: r.v2.pass, detail: r.v2.detail || null } })) }, null, 1));
  console.log('Wrote ' + out);
}
module.exports = { TESTS, world, play };
