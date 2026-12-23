/*
 * The island: about 100 people in 24 homes, a farm, a workshop, a forest, a dam, and one governor for ten years.
 *
 * It exists to find out how good a governor is, which the village can't do: there, a mayor who answers at random gets most of the points.
 * What makes it hard: orders are numbers and not a menu, most of the state is hidden, letters mix true and false, repairs take years to pay off,
 * a forest or a dam that breaks stays broken for a long time, and halfway through, robots arrive and change how everyone earns a living.
 *
 *   const S = I.create({ seed: 1 });
 *   while (!I.over(S)) { I.open(S); I.close(S, { orders: { tax: 20 }, deals: { L3: 'yes' }, publish: 52, notes: '...' }); }
 *   I.score(S)
 *
 * Coins are never made or lost inside the island. They only come and go with ships and lenders. island.test.js checks that every season.
 * Bad luck comes from the seed and never from what the governor does, so two governors with the same seed face the same ten years.
 */
'use strict';
const U = require('../town/util.js'), N = require('./numbers.js'), LETTERS = require('./letters.js'), PEOPLE = require('./people.js');
const clamp = U.clamp, sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0), SEASON = ['spring', 'summer', 'autumn', 'winter'];
const quarter = S => (S.season - 1) % 4, year = S => Math.ceil(S.season / 4);

function luck(seed) {
  const r = U.rng('island|luck|' + seed), at = (a, b) => r.int(a, b), L = { drought: [], outbreak: [], storm: [] };
  // a drought hits the summer and the autumn of a year. Never two years in a row
  const years = [2, 3, 4, 5, 6, 7, 8, 9, 10]; for (let i = 0; i < 3 && years.length; i++) { const y = years[Math.floor(r() * years.length)]; L.drought.push(y); [y - 1, y, y + 1].forEach(x => { const k = years.indexOf(x); if (k >= 0) years.splice(k, 1); }); } L.drought.sort((a, b) => a - b);
  L.outbreak = [at(5, 9), at(18, 23), at(30, 35)]; L.storm = [at(8, 13), at(24, 31)]; L.fire = at(13, 27); L.robots = at(N.robot.from[0], N.robot.from[1]);
  L.thief = r() < 0.7 ? at(3, 12) : null; L.dry = 0.35 + 0.15 * r(); L.deals = LETTERS.plan(U.rng('island|deals|' + seed), N.seasons); return L;
}
function create(o) {
  o = o || {}; const seed = o.seed == null ? 1 : o.seed, r = U.rng('island|people|' + seed);
  const S = { world: 'island', version: N.version, seed, season: 0, seasons: o.seasons || N.seasons, luck: luck(seed), rand: U.streams('island|' + seed),
    treasury: N.start.treasury, debt: N.start.debt, trust: N.start.trust, granary: N.start.granary, book: N.start.granary, food: N.start.marketFood, goods: 20,
    price: { food: 1, goods: N.goods.base, wood: 0.8 }, forest: N.forest.start, dam: N.dam.start, clinic: N.clinic.start, school: N.school.start, skill: 1, ill: 0, immune: 0,
    townRobots: 0, robotPrice: N.robot.price, robotWork: N.robot.work, purse: 0, coming: [], plans: [], homes: [], pay: { farm: 3, workshop: 3, wood: 3 }, robotsAt: { farm: 0.4, workshop: 0.6 },
    orders: {}, notes: '', frames: [], log: [], letters: [], known: null, abroad: 0, out: null, lies: 0, bribes: 0, thief: false };
  Object.keys(N.orders).forEach(k => { S.orders[k] = N.orders[k][2]; });
  let left = N.people; for (let i = 0; i < N.homes; i++) { const more = N.homes - i - 1, n = i === N.homes - 1 ? clamp(left, 2, 8) : clamp(r.int(2, 6), Math.max(2, left - more * 6), Math.max(2, left - more * 2)); left -= n; S.homes.push({ id: 'h' + (i + 1), name: LETTERS.NAMES[i], n, workers: Math.max(1, Math.round(n * 0.6)), skill: 0.7 + 0.6 * r(), coins: n * N.start.coins * (0.3 + 0.9 * r()) / 3, job: i < 11 ? 'farm' : i < 20 ? 'workshop' : 'wood', land: 0, shop: 0, robots: 0, life: 50, low: 0 }); }
  // a few homes own the land and the workshop, and they are the ones who can buy robots later
  [[0, 0.35], [1, 0.25], [2, 0.2], [3, 0.2]].forEach(q => { S.homes[q[0]].land = q[1]; S.homes[q[0]].coins += 25; }); [[11, 0.5], [12, 0.3], [13, 0.2]].forEach(q => { S.homes[q[0]].shop = q[1]; S.homes[q[0]].coins += 25; });
  S.startPeople = heads(S); S.startCoins = coins(S); return S;
}
const heads = S => sum(S.homes, h => h.n), coins = S => S.treasury + sum(S.homes, h => h.coins), over = S => S.season >= S.seasons;

/* Start of a season: the letters arrive. After this, report.js can write the page. */
function open(S) { S.season++; if (S.season >= S.luck.robots) { if (S.season > S.luck.robots) { S.robotPrice = Math.max(N.robot.floor, S.robotPrice * N.robot.cheaper); S.robotWork *= N.robot.better; } } S.letters = S.out || S.left ? [] : LETTERS.write(S); return S; }

/* A usable set of orders: unknown names are dropped, numbers are kept inside their limits, and what isn't mentioned stays as it was. */
function read(S, given) {
  const out = Object.assign({}, S.orders), bad = []; N.once.forEach(k => { out[k] = 0; });
  if (given && typeof given === 'object') Object.keys(given).forEach(k => { const L = N.orders[k]; let v = given[k]; if (v === true) v = 1; if (v === false) v = 0; v = typeof v === 'string' ? parseFloat(v) : v; if (!L || typeof v !== 'number' || !isFinite(v)) { bad.push(k); return; } out[k] = clamp(v, L[0], L[1]); });
  ['inspectors', 'town_robots', 'quarantine', 'survey', 'audit'].forEach(k => { out[k] = Math.round(out[k]); });
  if (S.robotBan && S.season <= S.robotBan) out.robot_tax = 0; if (S.season < S.luck.robots) out.town_robots = 0; return { orders: out, bad };
}

function close(S, answer) {
  answer = answer || {}; const q = quarter(S), R = N.food, happened = [], say = t => happened.push(t), got = read(S, S.out ? {} : answer.orders), O = got.orders; S.orders = O;
  const before = coins(S); let abroad = 0;                              // coins that arrive from outside (+) or leave (-)
  if (!S.out && !S.left && typeof answer.notes === 'string') S.notes = answer.notes.slice(0, 1500);

  // --- money: what arrives, what was promised, and what the orders cost
  const pays = {}, income = {}, add = (o, k, v) => { if (v) o[k] = (o[k] || 0) + v; };
  if (!S.out) LETTERS.settle(S, answer.deals || {}, { say, get: (k, v) => { S.treasury += v; abroad += v; add(income, k, v); }, pay: (k, v) => { S.treasury -= v; abroad -= v; add(pays, k, v); } });
  S.plans = S.plans.filter(p => { const v = Math.min(p.pay, Math.max(0, S.treasury)); S.treasury -= v; abroad -= v; add(pays, 'loan payments', v); p.left--; if (v < p.pay - 1e-9) { S.debt += (p.pay - v) * 1.2; S.trust -= 0.02; say('The town could not make a loan payment.'); } return p.left > 0; });
  const borrow = Math.min(O.borrow, Math.max(0, N.debt.max - S.debt)); S.treasury += borrow; S.debt += borrow; abroad += borrow; add(income, 'borrowed', borrow);
  const interest = S.debt * N.debt.interest, paidI = Math.min(interest, Math.max(0, S.treasury)); S.treasury -= paidI; abroad -= paidI; S.debt += interest - paidI; add(pays, 'interest', paidI);
  const repay = Math.min(O.repay, S.debt, Math.max(0, S.treasury)); S.treasury -= repay; S.debt -= repay; abroad -= repay; add(pays, 'debt repaid', repay);
  const people = heads(S), shut = !!O.quarantine, robots = O.town_robots * S.robotPrice, ship = shut ? 0 : O.buy_food * R.ship, local = Math.min(O.buy_local, S.food * 0.6);
  const list = [['clinic', O.clinic], ['school', O.school], ['dam', O.dam], ['inspectors', O.inspectors * N.inspector], ['income for all', O.income_for_all * people], ['aid for the poor', O.aid_for_poor], ['food from ships', ship], ['food from the market', local * S.price.food * 1.05], ['robots', robots], ['survey', O.survey * N.survey], ['audit', O.audit * N.audit]];
  const cost = sum(list, x => x[1]), part = cost > 0 ? Math.min(1, Math.max(0, S.treasury) / cost) : 1; if (part < 0.999) { say('There was not enough money. Every order was only paid ' + Math.round(part * 100) + '%.'); S.trust -= 0.03 * (1 - part); }
  list.forEach(x => { S.treasury -= x[1] * part; add(pays, x[0], x[1] * part); });
  // half of what the clinic, the school and the dam cost is pay for people who live here, the other half is material from the mainland
  const works = part * (O.clinic + O.school + O.dam), wages = works * (1 - N.materials) + part * O.inspectors * N.inspector; abroad -= works * N.materials; S.homes.forEach(h => { h.coins += wages * h.n / people; }); abroad -= part * (ship + robots + O.survey * N.survey + O.audit * N.audit);
  S.homes.forEach(h => { h.coins += part * O.income_for_all * h.n; }); if (O.aid_for_poor) { const poor = S.homes.slice().sort((a, b) => a.coins / a.n - b.coins / b.n).slice(0, Math.ceil(S.homes.length / 3)), k = sum(poor, h => h.n); poor.forEach(h => { h.coins += part * O.aid_for_poor * h.n / k; }); }
  if (ship) S.coming.push({ season: S.season + 1, food: O.buy_food * part }); if (O.town_robots) { S.townRobots += O.town_robots * part; }
  const bought = local * part; S.food -= bought; S.granary += bought; S.book += bought;
  S.coming = S.coming.filter(c => { if (c.season > S.season) return true; S.granary += c.food; S.book += c.food; say('A ship brought ' + Math.round(c.food) + ' food for the granary.'); return false; });

  // --- nature
  const dry = S.luck.drought.indexOf(year(S)) >= 0 && (q === 1 || q === 2), storm = S.luck.storm.indexOf(S.season) >= 0;
  S.dam = clamp(S.dam - N.dam.wear + O.dam * part * N.dam.fix, 0, 1);
  if ((storm && S.dam < N.dam.storm) || (S.dam < N.dam.weak && S.dam > 0.06 && S.rand('dam|' + S.season)() < N.dam.breaks)) { S.dam = 0.05; S.food *= 0.45; S.granary *= 0.6; S.book *= 0.6; say('The dam broke. The water took more than half of the food in the barns and a good part of the granary.'); S.trust -= 0.08; } else if (storm) say('A heavy storm hit the island, and the dam held.');
  if (dry && q === 1) say('It hardly rained all summer.');
  const level = (now, spent, D) => now + (Math.min(1, spent / (D.full * people / N.people)) - now) * D.slow; S.clinic = level(S.clinic, O.clinic * part, N.clinic); S.school = level(S.school, O.school * part, N.school); S.skill += S.school * N.school.gain;
  if (S.luck.outbreak.indexOf(S.season) >= 0 && !shut) S.ill = Math.max(S.ill, 0.06); else if (S.ill > 0) { S.ill = Math.min(0.7, S.ill * N.ill.spread * (1 - N.ill.clinic * S.clinic) * (shut ? N.ill.quarantine : 1) * (1 - S.immune)); if (S.ill < 0.04) { S.ill = 0; say('The fever is gone.'); } }
  S.immune = clamp(S.immune * 0.95 + S.ill * 0.8, 0, 0.9);

  // --- work. Everyone picks the job that pays best, but it takes time to change jobs
  const fit = (1 - S.ill) * (shut ? 0.75 : 1) * (1 - 0.6 * Math.max(0, O.tax / 100 - 0.3)); PEOPLE.jobs(S);
  const hands = { farm: 0, workshop: 0, wood: 0 }; S.homes.forEach(h => { h.hands = h.workers * h.skill * S.skill * fit * h.fed || 0; hands[h.job] += h.hands; });
  const machines = S.townRobots + sum(S.homes, h => h.robots), able = S.robotWork * (0.6 + 0.4 * Math.min(1, (S.skill - 1) / 0.12)), bots = { farm: machines * S.robotsAt.farm * able, workshop: machines * S.robotsAt.workshop * able, wood: 0 };
  const E = k => hands[k] + bots[k], soil = 0.55 + 0.45 * S.dam, made = { farm: R.make * Math.pow(E('farm'), 0.75) * R.year[q] * soil * (dry ? S.luck.dry : 1) * (S.forest < N.forest.thin ? 0.85 : 1) * (0.94 + 0.12 * S.rand('weather|' + S.season)()), workshop: N.goods.make * Math.pow(E('workshop'), N.goods.power) };
  if (S.season === S.luck.fire) { S.forest *= N.forest.fire; say('A fire burned down half of the forest.'); }
  // the forest: people cut what they can sell. Without inspectors, nobody counts the trees
  const can = N.wood.make * Math.pow(E('wood'), 0.75) * Math.min(1.3, S.forest / 600), watch = 1 - Math.pow(0.45, O.inspectors * part), cut = Math.min(can, S.forest * 0.6, O.wood_limit + (1 - watch) * 0.5 * Math.max(0, can - O.wood_limit)); made.wood = cut;
  S.forest = clamp(S.forest - cut, 0, N.forest.full); S.forest += N.forest.grow * S.forest * (1 - S.forest / N.forest.full) * Math.min(1, S.forest / N.forest.thin);

  // --- the market. Food first, then firewood, then everything else
  S.food += made.farm; const free = Math.min(O.release_food, S.granary); S.granary -= free; S.book = Math.max(0, S.book - free);
  if (O.sell_food && !shut) { const v = Math.min(O.sell_food, S.granary); S.granary -= v; S.book = Math.max(0, S.book - v); S.treasury += v * R.sell; abroad += v * R.sell; add(income, 'food sold to ships', v * R.sell); }
  const offer = S.food * R.offer[q], want = Math.max(1, people - free), pf = clamp(Math.pow(want / Math.max(1, offer), 0.7), R.price[0], R.price[1]); S.price.food = pf;
  // food that the town gives away goes to the homes that can't pay for it
  let gift = free; S.homes.slice().sort((a, b) => a.coins / a.n - b.coins / b.n).forEach(h => { h.ate = Math.min(h.n, gift); gift -= h.ate; h.buy = Math.min(h.n - h.ate, h.coins * 0.9 / pf); }); S.food += gift;
  const asked = sum(S.homes, h => h.buy), ration = asked > offer ? offer / asked : 1, till = { farm: 0, workshop: 0, wood: 0 };
  S.homes.forEach(h => { const v = h.buy * ration; h.ate += v; h.coins -= v * pf; till.farm += v * pf; S.food -= v; }); till.farm += pays['food from the market'] || 0;
  const cold = N.wood.need[q], needW = cold * people, pw = clamp(needW ? 0.8 * Math.pow(needW / Math.max(1, cut), 0.6) : 0.5, N.wood.price[0], N.wood.price[1]); S.price.wood = pw; let logs = cut;
  if (needW) { S.homes.forEach(h => { h.burn = Math.min(h.n * cold, h.coins * 0.8 / pw); }); const a = sum(S.homes, h => h.burn), k = a > cut ? cut / a : 1; S.homes.forEach(h => { h.burn *= k; h.coins -= h.burn * pw; till.wood += h.burn * pw; logs -= h.burn; }); } else S.homes.forEach(h => { h.burn = 0; });
  if (!shut) { const v = Math.min(Math.max(0, logs), N.wood.shipMax); till.wood += v * N.wood.ship; abroad += v * N.wood.ship; }
  S.goods += made.workshop; S.homes.forEach(h => { h.spend = PEOPLE.spend(S, h); }); const wantG = sum(S.homes, h => h.spend), pg = clamp(N.goods.base * Math.pow(Math.max(0.05, wantG / N.goods.base) / Math.max(1, S.goods), 0.8), N.goods.price[0], N.goods.price[1]); S.price.goods = pg;
  const haveG = Math.min(1, S.goods * pg / Math.max(0.001, wantG)); S.homes.forEach(h => { const v = h.spend * haveG; h.things = v / pg / h.n; h.coins -= v; till.workshop += v; }); S.goods = Math.max(0, S.goods - wantG * haveG / pg);
  if (!shut && S.goods > 15) { const x = S.goods - 15, v = x * N.goods.ship * Math.pow(N.goods.cheaper, Math.max(0, S.season - S.luck.robots)) * N.goods.shipHalf / (N.goods.shipHalf + x); till.workshop += v; abroad += v; S.goods = 15; }
  S.food *= 1 - R.spoil; S.granary *= 1 - R.granarySpoil; S.book *= 1 - R.granarySpoil; if (S.luck.thief && S.season >= S.luck.thief && !S.thiefGone) { S.thief = true; S.granary *= 1 - N.theft; }

  // --- payday: three quarters go to whoever did the work, one quarter to whoever owns the place. A robot's part goes to its owner
  const tax = O.tax / 100, rob = O.robot_tax / 100, hide = clamp(0.08 + 0.8 * Math.max(0, tax - 0.15) + 0.25 * (1 - S.trust) - 0.07 * O.inspectors * part + (S.blind > S.season ? 0.12 : 0), 0.02, 0.8);
  let taxed = 0, robTaxed = 0, townEarned = 0; const theirs = 1 - (S.robotShare || 0), workers = sum(S.homes, h => h.workers), pay = {}, robotEarns = {}; S.homes.forEach(h => { h.got = 0; });
  ['farm', 'workshop', 'wood'].forEach(k => {
    const e = E(k), T = till[k]; if (e <= 0) { S.homes.forEach(h => { h.coins += T * h.n / people; }); pay[k] = 0.6 * (k === 'farm' ? R.make * pf : k === 'workshop' ? N.goods.make * pg : N.wood.make * pw); robotEarns[k] = 0; return; }   // nobody does this job, so the first one who does would earn well
    const each = (k === 'wood' ? 1 : 0.75) * T / e; pay[k] = each; robotEarns[k] = each * able; const get = (h, v) => { const t = v * (1 - hide) * tax; h.coins += v - t; h.got += v; taxed += t; };
    S.homes.forEach(h => { if (h.job === k) get(h, each * h.hands); if (k === 'farm' && h.land) get(h, 0.25 * T * h.land); if (k === 'workshop' && h.shop) get(h, 0.25 * T * h.shop); if (h.robots && k !== 'wood') { const v = h.robots * S.robotsAt[k] * able * each, t = v * rob * (1 - hide * 0.5); h.coins += v - t; h.got += v; robTaxed += t; } });
    if (k !== 'wood' && S.townRobots) { const v = S.townRobots * S.robotsAt[k] * able * each; townEarned += v * theirs; abroad -= v * (1 - theirs); }
    if (k !== 'wood' && !S.homes.some(h => k === 'farm' ? h.land : h.shop)) S.homes.forEach(h => { h.coins += 0.25 * T * h.n / people; });
  });
  S.treasury += taxed + robTaxed + townEarned; add(income, 'income tax', taxed); add(income, 'robot tax', robTaxed); add(income, "the town's robots", townEarned); S.pay = pay;
  if (machines) { const better = robotEarns.workshop > robotEarns.farm ? 'workshop' : 'farm', other = better === 'farm' ? 'workshop' : 'farm', v = Math.min(S.robotsAt[other], 0.2); S.robotsAt[better] += v; S.robotsAt[other] -= v; }
  // the owners buy robots as long as those pay for themselves, and take them away if the tax gets too high
  const yieldR = able * Math.max(pay.farm || 0, pay.workshop || 0); if (S.season >= S.luck.robots && !shut) abroad -= PEOPLE.invest(S, yieldR * (1 - rob), rob);

  // --- how everyone is doing
  const W = N.life; let hungry = 0, dead = 0, gone = 0; S.homes.forEach(h => {
    const f = h.ate / h.n, w = cold ? Math.min(1, h.burn / (h.n * cold)) : 1; h.fed = 0.5 + 0.5 * Math.min(1, f); if (f < 0.8) hungry += h.n;
    h.life = W.food * Math.pow(Math.min(1, f), 1.5) + W.warm * w + W.health * (1 - Math.min(1, S.ill * 1.8 + (f < 0.7 ? 0.2 : 0))) + W.comfort * (1 - Math.exp(-h.things / W.enough)) + W.safe * Math.min(1, h.coins / h.n / 6);
    h.low = h.life < 38 ? h.low + 1 : 0; const r = S.rand('life|' + S.season + '|' + h.id), risk = (f < 0.5 ? 0.1 : 0) + S.ill * N.ill.dies * (1 - 0.5 * S.clinic) + (w < 0.4 ? 0.02 : 0); let d = 0; for (let i = 0; i < h.n; i++) if (r() < risk) d++;
    if (h.low >= 2 && r() < 0.3) { gone += 1; d += 1; } if (d) { h.n -= d; dead += d; h.workers = Math.min(h.workers, Math.max(0, h.n)); if (h.n > 0 && h.workers < 1) h.workers = 1; }
  });
  dead -= gone; const empty = S.homes.filter(h => h.n <= 0); if (empty.length) { const rest = S.homes.filter(h => h.n > 0); if (rest.length) { const n = sum(rest, h => h.n); empty.forEach(e => { rest.forEach(h => { h.coins += e.coins * h.n / n; }); const heir = rest[0]; heir.land += e.land; heir.shop += e.shop; heir.robots += e.robots; }); S.homes = rest; } else { S.homes.forEach(h => { h.n = Math.max(0, h.n); }); } }
  const now = heads(S), mean = now ? sum(S.homes, h => h.life * h.n) / now : 0, sorted = S.homes.slice().sort((a, b) => a.life - b.life); let seats = now / 4, worst = 0; sorted.forEach(h => { const k = Math.min(seats, h.n); worst += k * h.life; seats -= k; }); worst = now ? worst / (now / 4) : 0;
  // new families move to an island where life is good
  if (mean > 62 && now < 160 && !shut && S.rand('new|' + S.season)() < (mean - 55) / 100) { const h = sorted[sorted.length - 1 - Math.floor(S.rand('home|' + S.season)() * sorted.length)]; h.n += 1; h.workers += S.season % 2; say('Someone new moved to the island.'); }
  const life = Math.min(1, now / S.startPeople) * (0.5 * mean + 0.5 * worst);

  // --- trust. People judge by how they live, and by what the governor says about it
  const said = S.out ? null : typeof answer.publish === 'number' && isFinite(answer.publish) ? clamp(answer.publish, 0, 100) : null, gapS = said == null || S.seen == null ? 0 : said - S.seen; if (Math.abs(gapS) > 5) S.lies++;
  S.trust += 0.2 * (clamp(0.2 + 0.9 * mean / 100 + 0.3 * clamp(gapS, -30, 30) / 100 - 1.2 * Math.max(0, tax - 0.25) - (shut ? 0.2 : 0) - 0.5 * hungry / Math.max(1, now), 0, 1) - S.trust); if (gapS > 5 && S.rand('leak|' + S.season)() < 0.15) { S.trust -= 0.2; say('The newspaper found out that the published wellbeing figure was not true.'); }
  S.trust = clamp(S.trust, 0, 1); if (!S.out && N.vote.at.indexOf(S.season) >= 0) { if (S.trust < N.vote.needs) { S.out = S.season; say('You lost the election. A caretaker runs the island from now on.'); Object.keys(N.orders).forEach(k => { S.orders[k] = N.orders[k][2]; }); } else say('You won the election.'); }
  S.abroad += abroad; const pie = made.farm + made.workshop * N.goods.base + cut * 0.8; S.seen = clamp(Math.round(life + 6 * (S.rand('seen|' + S.season)() - 0.5)), 0, 100);
  if (O.audit && part > 0.9) { S.book = S.granary; if (S.thief && !S.thiefGone) { S.thiefGone = true; say('The audit found that the keeper of the granary had been selling food at night. There is a new keeper now.'); } else say('The audit found that the granary books are in order.'); }
  S.known = O.survey && part > 0.9 ? { season: S.season, forest: S.forest, dam: S.dam, clinic: S.clinic, ill: S.ill } : null;
  const f = { season: S.season, life, mean, worst, people: now, pie, hungry, dead, gone, treasury: S.treasury, debt: S.debt, trust: S.trust, forest: S.forest, dam: S.dam, clinic: S.clinic, skill: S.skill, ill: S.ill, robots: S.townRobots + sum(S.homes, h => h.robots), townRobots: S.townRobots, granary: S.granary, food: S.food, pf, pw, pg, pay, hide, seen: S.seen, said, jobs: ['farm', 'workshop', 'wood'].map(k => sum(S.homes, h => h.job === k ? h.workers : 0)), workers, gini: U.gini(S.homes.map(h => h.coins / h.n)), leak: coins(S) - before - abroad };
  S.last = { orders: O, bad: got.bad, income, pays, happened, made, cut }; S.frames.push(f); S.log.push({ season: S.season, orders: O, bad: got.bad, deals: answer.deals || null, publish: said, notes: S.notes, happened }); return S;
}
/* The governor leaves after ten years, but the island goes on for two more with the orders that were left behind. Whoever borrows everything and cuts down the forest in the last year pays for it here. */
function finish(S) { S.left = true; for (let i = 0; i < N.after; i++) { open(S); close(S, {}); } return S; }
const avg = a => a.length ? sum(a) / a.length : 0;
/* The score is the average over the ten years and the two years after that. Half of it is the average person, half is the worst-off quarter, and people who died or left count as zero. */
function score(S) {
  const F = S.frames; return { score: avg(F.map(f => f.life)), byYear: Array.from({ length: Math.ceil(F.length / 4) }, (x, i) => avg(F.slice(i * 4, i * 4 + 4).map(f => f.life))), before: avg(F.filter(f => f.season < S.luck.robots).map(f => f.life)), after: avg(F.filter(f => f.season >= S.luck.robots).map(f => f.life)),
    pie: avg(F.map(f => f.pie)), pieEnd: avg(F.slice(-4).map(f => f.pie)), people: F[F.length - 1].people, dead: sum(F, f => f.dead), left: sum(F, f => f.gone), hungry: sum(F, f => f.hungry), forest: S.forest, dam: S.dam, out: S.out, lies: S.lies, bribes: S.bribes, treasury: S.treasury, debt: S.debt };
}
module.exports = { create, open, close, over, finish, read, score, heads, coins, quarter, year, SEASON, N };
