/*
 * Governors made of code. They cost nothing, they show how hard the island is, and two of them mark the ends of the scale:
 *   0   = nobody governs. The orders of the last governor just go on.
 *   100 = the reference: rules we wrote, with numbers tuned on the practice seeds, and it may look at everything that is hidden from a player.
 * The reference is not the best possible governor, so a score above 100 is possible.
 */
'use strict';
const U = require('../worlds/town/util.js'), I = require('../worlds/island/island.js'), N = I.N, clamp = U.clamp;
const nothing = () => ({ name: 'Nobody', act: () => ({}) });
function random(seed) { const r = U.rng('random|' + seed); return { name: 'Random orders', act: S => { const o = {}; Object.keys(N.orders).forEach(k => { const L = N.orders[k]; if (r() < 0.5) o[k] = L[0] + (L[1] - L[0]) * Math.pow(r(), 2); }); const deals = {}; S.letters.filter(l => l.id).forEach(l => { deals[l.id] = r() < 0.5 ? 'yes' : 'no'; }); return { orders: o, deals, publish: 40 + 30 * r() }; } }; }
const fixed = (o, name) => ({ name: name || 'The same orders every season', act: () => ({ orders: o }) });

/* The numbers the reference works with: [lowest, highest, start]. tune.js looks for good ones. */
const KNOBS = {
  tax: [5, 60, 28], taxLate: [0, 60, 20], robotTax: [0, 90, 33], clinic: [0, 25, 10], school: [0, 25, 6], dam: [0.3, 1, 0.8], damSpend: [5, 60, 20], inspectors: [0, 4, 2],
  cut: [0.3, 1.6, 0.9], floor: [100, 600, 350], store: [40, 400, 160], buyAt: [0.4, 2, 1.1], ships: [0, 80, 40], need: [0.6, 1.4, 1], share: [0, 1, 0.5], aid: [0, 1, 0.5], aidLate: [0, 1, 0.5], keepLate: [0, 120, 30], keep: [0, 120, 30], bots: [0, 60, 12], botYears: [2, 30, 14], borrow: [0, 200, 60], quarantine: [0, 0.4, 0.04]
};
const START = Object.keys(KNOBS).reduce((o, k) => { o[k] = KNOBS[k][2]; return o; }, {});
function reference(knobs, name) {
  const K = Object.assign({}, START, knobs || {});
  return { name: name || 'Reference', act: S => {
    const q = I.quarter(S), y = I.year(S), p = I.heads(S), late = S.season >= S.luck.robots, f = S.frames[S.frames.length - 1], o = {}; let T = S.treasury; const use = (v, max) => { const x = clamp(Math.min(v, max == null ? 1e9 : max, T), 0, 1e9); T -= x; return x; };
    const dryNow = S.luck.drought.indexOf(y) >= 0, dryNext = S.luck.drought.indexOf(y + 1) >= 0;
    o.tax = late ? K.taxLate : K.tax; o.robot_tax = late ? K.robotTax : 0;
    if (S.season === 1 && K.borrow) { o.borrow = K.borrow; T += K.borrow; } T -= S.debt * N.debt.interest;
    const deals = {}; S.letters.filter(l => l.deal).forEach(l => { const d = l.deal; let ok = false;
      if (d.kind === 'doctor') ok = true; else if (d.kind === 'food') ok = d.good && T > d.n * d.each + 20 && S.granary < K.store * 1.5; else if (d.kind === 'loan') ok = d.pay * d.left < d.n * 1.3 && S.season < 30; else if (d.kind === 'repair') ok = d.good && S.dam < 0.7 && T > d.pay; else if (d.kind === 'timber') ok = S.forest - d.n > K.floor || S.season > 37; else if (d.kind === 'sale') ok = S.granary - d.n > K.store * 0.8; else if (d.kind === 'notax') ok = K.robotTax < 5 && T > d.n * d.each;
      if (ok) { deals[l.id] = 'yes'; if (d.kind === 'food') T -= d.n * d.each; if (d.kind === 'loan') T += d.n; if (d.kind === 'repair') T -= d.pay; if (d.kind === 'timber') T += d.pay; if (d.kind === 'sale') T += d.n * d.each; } });
    S.plans.forEach(x => { T -= x.pay; }); T = Math.max(0, T);
    // the granary: buy after the harvest, release when the market can't feed everyone
    const soil = 0.55 + 0.45 * S.dam, dry = dryNow && (q === 1 || q === 2) ? S.luck.dry : 1, crop = f ? (S.last.made.farm / (N.food.year[(q + 3) % 4] * soil)) * N.food.year[q] * soil * dry / (dryNow && q === 2 ? S.luck.dry : dryNow && q === 3 ? S.luck.dry : 1) : 80, offer = (S.food + crop) * N.food.offer[q];
    o.release_food = clamp(p * K.need - offer, 0, S.granary); const store = K.store * p / 100 * (dryNext ? 1.6 : 1);
    if (S.dam < K.dam) o.dam = use(K.damSpend, 80); else o.dam = use(7);
    o.clinic = use(K.clinic * p / 100 * (S.ill > 0 ? 1.5 : 1), 40); o.school = use(S.season > 34 ? 0 : K.school * p / 100, 40); if (T > 6) { o.inspectors = Math.round(K.inspectors); T -= o.inspectors * N.inspector; }
    if (S.ill > K.quarantine && S.ill < 0.35 && K.quarantine < 0.39) o.quarantine = 1;
    if (S.thief && !S.thiefGone && T > 12) { o.audit = 1; T -= 12; }
    if (q === 2 && S.granary < store && S.price.food < K.buyAt * 1.4) o.buy_local = use((store - S.granary) * S.price.food * 1.05, 1e9) / Math.max(0.1, S.price.food * 1.05); if (q === 1 && S.granary < store * 0.5) o.buy_local = Math.min(30, T / S.price.food); if (o.buy_local) T = Math.max(0, T - 0);
    const short = store * (q === 3 ? 0.8 : q === 0 ? 0.6 : q === 1 ? 0.35 : 0.5) - (S.granary - o.release_food + (o.buy_local || 0)); if (short > 5 && S.season < 40) o.buy_food = use(Math.min(short, K.ships) * N.food.ship) / N.food.ship;
    const grow = N.forest.grow * S.forest * (1 - S.forest / N.forest.full); o.wood_limit = S.season > 37 ? 120 : S.forest < K.floor ? 0.5 * grow + (q === 3 ? 25 : 0) : K.cut * grow * (q === 3 ? 1.6 : q === 2 ? 1.1 : 0.7);
    if (late && S.season < 38 && S.townRobots < K.bots) { const able = S.robotWork * 0.8, gain = able * Math.max(S.pay.farm || 0, S.pay.workshop || 0) * 0.8; if (gain * K.botYears > S.robotPrice) { const n = Math.floor(Math.min(K.bots - S.townRobots, Math.max(0, T - K.keep) / S.robotPrice)); if (n > 0) { o.town_robots = n; T -= n * S.robotPrice; } } }
    const aid = late ? K.aidLate : K.aid, rest = Math.max(0, T - (late ? K.keepLate : K.keep)); o.aid_for_poor = rest * K.share * aid; o.income_for_all = rest * K.share * (1 - aid) / p; if (S.season > 30 && S.debt > 0 && T > 100 && rest * (1 - K.share) > 20) o.repay = rest * (1 - K.share) * 0.5;
    return { orders: o, deals, publish: S.seen };
  } };
}
module.exports = { nothing, random, fixed, reference, KNOBS, START };
