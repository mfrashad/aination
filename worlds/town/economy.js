/*
 * Haiku Town economy: one town, two private firms (Kira's factory, Omar's bakery), a few town-hall clerks and
 * 40 background households played by rules. Self-contained (the engine's nation economy is built for 60-person
 * nations with their own governors and citizens; this town needs named owners and per-law effects it can explain).
 *
 * Per season:
 *   wage_i     = max(minimum wage, firm offer x skill_i)          (clerks: 40 flat, never below the minimum wage)
 *   output_i   = firm base x skill_i x demand                      demand = 0.9 + 0.1 x worker pay / starting worker pay
 *   take-home  = 90% of wage (10% income tax); strikers get 60% of their wage from the union fund that season
 *   household  = take-home + partner's odd jobs (6 per extra member) + welfare top-up
 *   welfare    = min(level x members, gap to the poverty line); rationed once the town is 1000 in debt
 *   poverty    = share of PEOPLE in households below 12 x price level per member
 *   layoffs    = a firm drops workers whose output < wage x 0.95 (x 0.8 with worker protections), at most 3 a season
 *   hiring     = a firm below its target hires the best unemployed, at most 3 a season
 *   owner      = output - wages - severance - rich tax x (profit - 100) + contract money
 *   prices     = 1 + 0.3 x (average private wage / starting average - 1)
 *   wellbeing  = mean over people of 100 x (1 - exp(-income per member / (1.5 x poverty line))) - 12 if unemployed
 */
'use strict';
const U = require('./util.js');
const L = require('./laws.js');

const FIRMS = {
  kira: { id: 'kira', owner: 'kira', name: "Kira's factory", base: 56, offer: 30, target: 24 },
  omar: { id: 'omar', owner: 'omar', name: "Omar's bakery", base: 48, offer: 36, target: 10 }
};
const CLERK_WAGE = 40, CLERKS = 3, GRANT = 250, TAX = 0.10, DEBT_LIMIT = 1000, POV = 13, ODD_JOBS = 4, PROFIT_FREE = 100, LAYOFF_CAP = 3, HIRE_CAP = 3, STRIKE_PAY = 0.6;
const FIRST = ['Ada', 'Ben', 'Cai', 'Dee', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Jin', 'Kai', 'Lia', 'Max', 'Nia', 'Oto', 'Pia', 'Raj', 'Sol', 'Tia', 'Uma',
  'Vic', 'Wes', 'Xan', 'Yui', 'Zed', 'Amir', 'Bea', 'Cole', 'Dina', 'Ezra', 'Finn', 'Gia', 'Hugo', 'Isla', 'Jude', 'Kofi', 'Lux', 'Mona', 'Ned', 'Ola'];

// named workers: { id, name, hh, skill, employer }
function make(rand, named, opts) {
  opts = opts || {};
  const firms = {};
  Object.keys(FIRMS).forEach(k => { firms[k] = Object.assign({ strike: false, strikeRounds: 0, profit: 0, revenue: 0, wages: 0, severance: 0, contractIncome: 0 }, FIRMS[k], (opts.firms || {})[k] || {}); });
  const citizens = [];
  (named || []).forEach(n => citizens.push({ id: n.id, name: n.name, hh: n.hh, skill: n.skill, employer: n.employer, union: n.employer === 'kira', named: true, wealth: 40 }));
  const n = opts.population || 40;
  for (let i = 0; i < n; i++) {
    const u = rand();
    const hh = u < 0.25 ? 1 : u < 0.55 ? 2 : u < 0.8 ? 3 : 4;
    citizens.push({ id: 'c' + (i + 1), name: FIRST[i % FIRST.length], hh, skill: U.r2(0.7 + rand() * 0.6), employer: null, union: false, named: false, wealth: Math.round(20 + rand() * 60) });
  }
  // fill jobs: clerks first (3 random background), then each firm up to target from the best remaining
  const bg = citizens.filter(c => !c.named);
  for (let k = 0; k < CLERKS;) { const c = bg[Math.floor(rand() * bg.length)]; if (!c.employer) { c.employer = 'town'; k++; } }
  Object.keys(firms).forEach(fk => {
    const f = firms[fk];
    const pool = citizens.filter(c => !c.named && !c.employer).sort((a, b) => b.skill - a.skill || (a.id < b.id ? -1 : 1));
    let have = citizens.filter(c => c.employer === fk).length;
    // a firm hires a spread of skills, not just the best: take every other one from the pool first
    const order = pool.filter((c, i) => i % 2 === 0).concat(pool.filter((c, i) => i % 2 === 1));
    for (const c of order) { if (have >= f.target) break; c.employer = fk; c.union = fk === 'kira' ? rand() < 0.7 : false; have++; }
  });
  return { firms, citizens, budget: opts.budget != null ? opts.budget : 600, priceLevel: 1, baseAvgWage: null, baseWorkerPay: null, contract: { holder: null, roundsLeft: 0, awardedRound: null } };
}

function wageOf(econ, laws, c) {
  if (c.employer === 'town') return Math.max(CLERK_WAGE, laws.min_wage || 0);
  const f = econ.firms[c.employer]; if (!f) return 0;
  return Math.max(laws.min_wage || 0, Math.round(f.offer * c.skill));
}

// pure: everything a season pays, with no state change. strikers: set of citizen ids on strike this season.
function incomes(econ, laws, chars) {
  const line = POV * econ.priceLevel;
  const rows = econ.citizens.map(c => {
    const working = !!c.employer;
    const onStrike = working && c.employer !== 'town' && econ.firms[c.employer].strike && c.union && !c.optOut;
    const wage = working ? wageOf(econ, laws, c) : 0;
    const paid = onStrike ? 0 : wage;
    const take = paid * (1 - TAX) + (working ? 0 : 4) + (onStrike ? STRIKE_PAY * wage : 0);
    const base = take + ODD_JOBS * (c.hh - 1);
    const gap = Math.max(0, line * c.hh - base);
    return { id: c.id, c, wage, paid, onStrike, base, gap };
  });
  const workerPay = rows.reduce((s, r) => s + r.paid, 0);
  if (econ.baseWorkerPay == null) econ.baseWorkerPay = workerPay;
  const demand = U.clamp(0.9 + 0.1 * workerPay / (econ.baseWorkerPay || 1), 0.8, 1.1);
  // firms
  const firms = {};
  Object.keys(econ.firms).forEach(fk => {
    const f = econ.firms[fk];
    const ws = rows.filter(r => r.c.employer === fk);
    const revenue = ws.filter(r => !r.onStrike).reduce((s, r) => s + f.base * r.c.skill * demand, 0);
    const wages = ws.reduce((s, r) => s + r.paid, 0);
    const contract = econ.contract.holder === fk && econ.contract.roundsLeft > 0 ? L.CONTRACT.perSeason - L.CONTRACT.realCost : 0;
    const pre = revenue - wages - (f.severance || 0);
    const tax = Math.max(0, pre - PROFIT_FREE) * (laws.rich_tax || 0);
    firms[fk] = { workers: ws.length, striking: ws.filter(r => r.onStrike).length, revenue, wages, tax, contract, profit: pre - tax + contract };
  });
  // budget before welfare
  const taxIn = rows.reduce((s, r) => s + r.paid * TAX, 0) + Object.keys(firms).reduce((s, k) => s + firms[k].tax, 0);
  const contractOut = econ.contract.holder && econ.contract.roundsLeft > 0 ? L.CONTRACT.perSeason : 0;
  const salaries = (chars || []).reduce((s, ch) => s + (ch.salary || 0), 0);
  const clerkPay = rows.filter(r => r.c.employer === 'town').reduce((s, r) => s + r.paid, 0);
  const preWelfare = econ.budget + GRANT + taxIn - contractOut - salaries - clerkPay;
  const welfareWanted = rows.reduce((s, r) => s + Math.min((laws.welfare || 0) * r.c.hh, r.gap), 0);
  const welfareShare = welfareWanted > 0 ? U.clamp((preWelfare + DEBT_LIMIT) / welfareWanted, 0, 1) : 1;
  rows.forEach(r => { r.welfare = Math.min((laws.welfare || 0) * r.c.hh, r.gap) * welfareShare; r.income = r.base + r.welfare; r.pp = r.income / r.c.hh; r.poor = r.pp < line; });
  const budgetAfter = preWelfare - welfareWanted * welfareShare;
  return { rows, firms, demand, line, workerPay, budgetAfter, welfareShare, flows: { taxIn, contractOut, salaries, clerkPay, welfare: welfareWanted * welfareShare, grant: GRANT } };
}

// chars: [{id, income}] named characters who are not in the citizen list (owners' income comes from firms)
function metrics(econ, laws, chars, inc) {
  inc = inc || incomes(econ, laws, chars);
  const people = inc.rows.reduce((s, r) => s + r.c.hh, 0);
  const poorPeople = inc.rows.filter(r => r.poor).reduce((s, r) => s + r.c.hh, 0);
  const labour = inc.rows.length, unemployed = inc.rows.filter(r => !r.c.employer).length;
  const pp = [];
  let wb = 0;
  inc.rows.forEach(r => { for (let k = 0; k < r.c.hh; k++) pp.push(r.pp); wb += r.c.hh * (100 * (1 - Math.exp(-r.pp / (1.5 * inc.line))) - (r.c.employer ? 0 : 12)); });
  (chars || []).forEach(ch => { if (ch.income != null) pp.push(Math.max(0, ch.income)); });
  Object.keys(inc.firms).forEach(k => pp.push(Math.max(0, inc.firms[k].profit)));
  const wages = inc.rows.filter(r => r.c.employer).map(r => r.wage);
  return {
    poverty: U.r1(100 * poorPeople / people), unemployment: U.r1(100 * unemployed / labour), gini: U.r2(U.gini(pp)),
    wellbeing: U.r1(wb / people), medianWage: U.r1(U.median(wages)), priceLevel: U.r2(econ.priceLevel), budget: Math.round(inc.budgetAfter),
    povertyLine: U.r1(inc.line)
  };
}

// one season: rule layoffs and hiring, then pay. Returns what happened, for the event log.
function step(econ, laws, chars) {
  const out = { layoffs: [], hires: [] };
  const inc0 = incomes(econ, laws, chars);
  const wp = !!laws.worker_protections;
  Object.keys(econ.firms).forEach(fk => {
    const f = econ.firms[fk];
    // owner-ordered headcount cut (fire action lowers target) and unprofitable workers
    const ws = econ.citizens.filter(c => c.employer === fk).sort((a, b) => a.skill - b.skill || (a.id < b.id ? -1 : 1));
    let excess = Math.max(0, ws.length - f.target);
    const gone = [];
    for (const c of ws) {
      if (gone.length >= LAYOFF_CAP) break;
      const unprofitable = f.base * c.skill * inc0.demand < wageOf(econ, laws, c) * (wp ? 0.8 : 0.95);
      if (excess > 0 || unprofitable) {
        if (c.named && !unprofitable) continue;      // named workers are fired only by name (an owner's explicit choice)
        gone.push({ id: c.id, reason: unprofitable ? 'unprofitable' : 'cut' }); c.employer = null; c.union = false; if (excess > 0) excess--;
        if (wp) f.severance += 2 * wageOf(econ, laws, Object.assign({}, c, { employer: fk }));
      }
    }
    if (gone.length) { out.layoffs.push({ firm: fk, ids: gone.map(g => g.id), unprofitable: gone.filter(g => g.reason === 'unprofitable').length }); f.target = Math.min(f.target, econ.citizens.filter(c => c.employer === fk).length); }
  });
  Object.keys(econ.firms).forEach(fk => {
    const f = econ.firms[fk];
    let have = econ.citizens.filter(c => c.employer === fk).length;
    const pool = econ.citizens.filter(c => !c.employer && !c.jailed).sort((a, b) => b.skill - a.skill || (a.id < b.id ? -1 : 1));
    const hired = [];
    for (const c of pool) {
      if (have >= f.target || hired.length >= HIRE_CAP) break;
      if (f.base * c.skill * inc0.demand < wageOf(econ, laws, Object.assign({}, c, { employer: fk })) * (wp ? 0.8 : 0.95)) continue;
      c.employer = fk; c.union = fk === 'kira'; hired.push(c.id); have++;
    }
    if (hired.length) out.hires.push({ firm: fk, ids: hired });
  });
  const inc = incomes(econ, laws, chars);
  inc.rows.forEach(r => { r.c.wealth = Math.round((r.c.wealth + 0.1 * r.income) * 10) / 10; r.c.income = U.r1(r.income); r.c.pp = U.r1(r.pp); });
  Object.keys(econ.firms).forEach(fk => { const f = econ.firms[fk], fi = inc.firms[fk]; f.profit = Math.round(fi.profit); f.revenue = Math.round(fi.revenue); f.wages = Math.round(fi.wages); f.severance = 0; f.workers = fi.workers; });
  econ.budget = Math.round(inc.budgetAfter);
  if (econ.contract.holder && econ.contract.roundsLeft > 0) { econ.contract.roundsLeft--; if (!econ.contract.roundsLeft) { out.contractEnded = econ.contract.holder; econ.contract.holder = null; } }
  // prices follow private wages (cost pass-through)
  const priv = inc.rows.filter(r => r.c.employer && r.c.employer !== 'town').map(r => r.wage);
  const avg = priv.length ? priv.reduce((s, x) => s + x, 0) / priv.length : 0;
  if (econ.baseAvgWage == null) econ.baseAvgWage = avg;
  econ.priceLevel = U.r2(Math.max(0.9, 1 + 0.3 * (avg / econ.baseAvgWage - 1)));
  out.incomes = inc;
  out.firms = inc.firms;
  return out;
}

module.exports = { DEBT_LIMIT, FIRMS, make, incomes, metrics, step, wageOf, CLERK_WAGE, POV, GRANT };
