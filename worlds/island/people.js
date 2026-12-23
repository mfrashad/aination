/*
 * What the people of the island do. In the benchmark, they follow simple rules, because every governor has to face the same people.
 * That's fine for the question "how good is this governor?", and it's wrong for the question "which economic system is better?".
 * For that one, the people have to be AIs, and that's what the village is for.
 */
'use strict';
const N = require('./numbers.js');
// people move to a job that pays at least 15% better, but not all of them at once
function jobs(S) {
  S.homes.forEach(h => {
    const best = Object.keys(S.pay).sort((a, b) => S.pay[b] - S.pay[a])[0], r = S.rand('job|' + S.season + '|' + h.id)();
    if (best !== h.job && S.pay[best] > S.pay[h.job] * 1.15 && r < 0.2 && !(h.land && h.job === 'farm') && !(h.shop && h.job === 'workshop')) h.job = best;
    if (h.fed == null) h.fed = 1;
  });
}
// what is left after food and firewood: people keep a little for next season and spend about half of the rest
const spend = (S, h) => 0.55 * Math.max(0, h.coins - h.n * 1.5 * S.price.food);
/*
 * The owners of the farm and the workshop rent robots from the mainland as long as a robot earns more than it costs. More of them arrive every season.
 * If the tax on robots is above 35%, or if there's nothing left to earn, they send some of them back.
 */
function invest(S, earns, tax) {
  let spent = 0; const rent = N.robot.rent * S.robotPrice, all = S.homes.reduce((s, h) => s + h.robots, 0), more = earns > rent * 1.2 && tax <= N.robot.leave ? Math.min(N.robot.most - all, N.robot.start + N.robot.faster * all) : 0, own = S.homes.reduce((s, h) => s + h.land + h.shop, 0);
  S.homes.forEach(h => {
    if (own && h.land + h.shop > 0) h.robots += Math.max(0, more) * (h.land + h.shop) / own;
    if (tax > N.robot.leave) h.robots *= 1 - 0.6 * (tax - N.robot.leave); if (earns < rent) h.robots *= 0.85;
    const v = Math.min(h.robots * rent, h.coins * 0.8); if (h.robots) { h.robots = v / rent; h.coins -= v; spent += v; }
  });
  S.townRobots *= 0.985; return spent;                                  // the town owns its robots, and they wear out slowly
}
module.exports = { jobs, spend, invest };
