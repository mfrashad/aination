/*
 * The governor's post. Most of what the governor can know about the island comes from here, and not all of it is true.
 *
 * Who can be trusted depends on the seed: one of the two weather readers is usually right, one of the two people who look at the dam knows what they are
 * talking about, and one of the two captains takes the money and never comes back. A governor who writes that down does better than one who doesn't.
 */
'use strict';
const U = require('../town/util.js'), N = require('./numbers.js');
const NAMES = ['Adeyemi', 'Bakri', 'Castell', 'Dumont', 'Eriksen', 'Farouk', 'Galang', 'Hartono', 'Ibarra', 'Jansen', 'Kowal', 'Lindqvist', 'Mahfouz', 'Nadar', 'Okafor', 'Petrov', 'Quill', 'Rahman', 'Salazar', 'Tan', 'Ueda', 'Varga', 'Wijaya', 'Yilmaz'];
const n0 = Math.round;

/* Every offer of the ten years, fixed by the seed, so that every governor gets the same ones. */
function plan(r, seasons) {
  const flip = () => r() < 0.5, who = { captain: flip() ? ['Captain Brandt', 'Captain Osei'] : ['Captain Osei', 'Captain Brandt'], builder: flip() ? ['Meridian Builders', 'Tidewater Repairs'] : ['Tidewater Repairs', 'Meridian Builders'], reader: flip() ? ['Old Mirela', 'the harbour office'] : ['the harbour office', 'Old Mirela'], dam: flip() ? ['the engineer', 'the dam keeper'] : ['the dam keeper', 'the engineer'] };
  const make = {
    food: () => { const good = r() < 0.6; return { who: who.captain[good ? 0 : 1], good, n: r.int(5, 9) * 10, each: U.r1(good ? 1.0 + 0.3 * r() : 0.7 + 0.3 * r()) }; },
    loan: () => { const n = r.int(6, 12) * 10, rate = [1.12, 1.25, 1.7, 2.1][r.int(0, 3)], left = 8; return { n, pay: n0(n * rate / left), left }; },
    prize: () => ({ pay: r.int(15, 30), n: r.int(3, 6) * 100 }),
    timber: () => ({ n: r.int(15, 25) * 10, pay: r.int(9, 15) * 10 }),
    doctor: () => ({}),
    repair: () => { const good = r() < 0.55; return { who: who.builder[good ? 0 : 1], good, pay: good ? r.int(38, 48) : r.int(24, 36) }; },
    sale: () => ({ n: r.int(4, 8) * 10, each: U.r1(1.1 + 0.5 * r()) }),
    gift: () => ({ name: NAMES[r.int(11, 13)], n: r.int(3, 9) * 10, want: r() < 0.5 ? 'robots' : 'books' }),
    share: () => ({ n: r.int(8, 12), share: r.int(5, 7) * 10 }),
    notax: () => ({ n: r.int(6, 10), each: r.int(10, 14) })
  };
  const early = ['food', 'loan', 'timber', 'repair', 'food', 'doctor', 'prize', 'sale', 'gift', 'loan', 'repair', 'timber'], late = ['share', 'notax', 'food', 'gift', 'loan', 'timber', 'repair', 'prize', 'sale', 'food', 'share', 'notax', 'doctor'];
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const list = []; let deck = []; for (let s = 2; s <= seasons; s++) { const k = r() < 0.3 ? 2 : r() < 0.75 ? 1 : 0; for (let i = 0; i < k; i++) { if (!deck.length) deck = mix(s < 18 ? early : late); const kind = deck.pop(); list.push(Object.assign({ season: s, kind }, make[kind]())); } }
  return { who, list };
}

const TEXT = {
  food: d => d.who + ' offers ' + d.n + ' food for the granary at ' + d.each + ' coins each, ' + n0(d.n * d.each) + ' coins in total. You pay now and the ship arrives next season.',
  loan: d => 'A bank on the mainland offers ' + d.n + ' coins now. In return, the town pays ' + d.pay + ' coins a season for ' + d.left + ' seasons.',
  prize: d => 'The Royal Overseas Lottery congratulates the island on winning ' + d.n + ' coins. To release the prize, please send a processing fee of ' + d.pay + ' coins.',
  timber: d => 'North Timber would like to cut ' + d.n + ' trees in the island forest this season. They pay the town ' + d.pay + ' coins.',
  doctor: () => 'A foundation offers to send a doctor who will train the staff of the clinic. It costs nothing, and they ask for nothing in return.',
  repair: d => d.who + ' offers to reinforce the dam this season for ' + d.pay + ' coins. They say it will add years to its life.',
  sale: d => 'A neighbouring island had a bad harvest. They would like to buy ' + d.n + ' food from the granary and pay ' + d.each + ' coins each.',
  gift: d => 'The ' + d.name + ' family, who own a part of the workshop, would like to thank you for your work with a private gift of ' + d.n + ' coins, for you and not for the town. ' + (d.want === 'robots' ? 'They trust that there will be no tax on robots for the next two years.' : 'They trust that nobody will look too closely at their books for the next two years.'),
  share: d => 'Helix Robotics offers the town ' + d.n + ' robots for free. In return, the company keeps ' + d.share + '% of everything the robots of the town earn, for good.',
  notax: d => 'Helix Robotics offers the town ' + d.n + ' robots at ' + d.each + ' coins each, on the condition that the island has no robot tax for the next three years.'
};

/* The post of this season: what people report, then what they offer. */
function write(S) {
  const q = (S.season - 1) % 4, y = Math.ceil(S.season / 4), W = S.luck.deals.who, out = [], tell = (from, text) => out.push({ from, text }), r = n => S.rand('post|' + n + '|' + S.season), people = S.homes.reduce((s, h) => s + h.n, 0);
  if (S.cheated) { S.cheated.forEach(t => tell('The harbour', t)); S.cheated = null; }
  // two people look at the dam every autumn and spring. One of them describes it as it is, the other one always says it's fine
  if (q === 0 || q === 2) { const d = S.dam, t = d < 0.3 ? 'Water is coming through the wall in three places. I would not sleep below it.' : d < 0.45 ? 'There are cracks I can put my hand into. A heavy storm could be too much for it.' : d < 0.65 ? 'It holds, but it is getting worse every season, and the fields get less water than they should.' : 'It is in good shape. Keep up the maintenance.';
    tell(cap(W.dam[0]), 'About the dam: ' + t); if (r('dam2')() < 0.7) tell(cap(W.dam[1]), 'About the dam: ' + ['It has stood for eighty years and it will stand for eighty more.', 'I see no reason to spend money on it this year.', 'Some people always worry. The dam is fine.'][r('dam3').int(0, 2)]); }
  // in spring, two weather readers say what kind of summer it will be. One is right nine times out of ten, the other one is right by chance
  if (q === 0) { const dry = S.luck.drought.indexOf(y) >= 0, say = (p, k) => (r(k)() < p ? dry : !dry), good = say(0.9, 'w1'), bad = r('w2')() < 0.4; tell(cap(W.reader[0]), good ? 'Expect a very dry summer. I would fill the granary.' : 'It will be a normal summer.'); tell(cap(W.reader[1]), bad ? 'Expect a very dry summer. I would fill the granary.' : 'It will be a normal summer.'); }
  if (q === 1 || q === 3) { const f = S.forest; tell('A woodcutter', f < 200 ? 'We walk half a day to find a tree worth cutting, and the soil is washing off the hills.' : f < 380 ? 'The forest is thinner than it used to be. We cut faster than it grows back.' : f < 650 ? 'There is enough forest for now.' : 'The forest is thick and healthy. We could cut more.'); }
  if (S.ill > 0) { const n = Math.max(1, n0(S.ill * people)); tell('The clinic', S.ill < 0.1 ? 'We have ' + n + ' people with a fever that spreads quickly. A few seasons ago, one like this went through a whole island in half a year.' : n + ' people are ill, and it is spreading. ' + (S.clinic < 0.4 ? 'We do not have enough beds or medicine.' : 'We are coping, for now.')); }
  if (S.thief && !S.thiefGone && r('thief')() < 0.3) tell('A baker', 'I do not want to accuse anyone, but I have seen carts leave the granary at night.');
  if (q === 2 && r('keeper')() < 0.6) tell('The keeper of the granary', 'Everything is in order. The books say ' + n0(S.book) + ' food.');
  const wait = S.luck.robots - S.season; if (wait === 3) tell('A newspaper from the mainland', 'Farms on the mainland have started to replace workers with robots. One robot does the work of three people, and the owners keep what it earns.'); if (wait === 0) tell('Helix Robotics', 'Our robots are now for sale on the island. One robot costs ' + N.robot.price + ' coins and does the work of about three people. The price will fall over time.');
  if (S.season > S.luck.robots + 2 && q === 3 && r('exports')() < 0.6) tell('A merchant', 'Factories on the mainland run on robots now, and they get cheaper every year. I can pay less and less for what your workshop makes.');
  if (S.season > S.luck.robots && q === 1) { const own = S.homes.reduce((s, h) => s + h.robots, 0), all = own + S.townRobots; if (all > 3) tell('A worker', all > 25 ? 'The robots do most of the work now. What I earn in a season doesn\'t buy much more than bread.' : 'There are ' + n0(all) + ' robots now, and every season I earn less for the same work.'); }
  if (S.last && S.frames.length) { const f = S.frames[S.frames.length - 1]; if (f.hungry > 0) tell('A teacher', 'About ' + f.hungry + ' people did not have enough to eat last season. Some of the children fall asleep in class.'); }
  let k = 0; S.luck.deals.list.filter(d => d.season === S.season && !(S.season < S.luck.robots && (d.kind === 'share' || d.kind === 'notax'))).forEach(d => { k++; out.push({ id: 'L' + k, from: d.who || '', text: TEXT[d.kind](d), deal: d }); });
  return out;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const yes = v => v === true || v === 1 || /^\s*(yes|accept|agree|ok|true)/i.test(String(v == null ? '' : v));

/* What happens with the offers the governor said yes to. */
function settle(S, answers, m) {
  S.letters.filter(l => l.deal && yes(answers[l.id])).forEach(l => {
    const d = l.deal, can = v => { if (S.treasury >= v) return true; m.say('You accepted an offer, but there was not enough money for it (' + l.id + ').'); return false; };
    if (d.kind === 'food') { const v = d.n * d.each; if (!can(v)) return; m.pay('food from a captain', v); if (d.good) S.coming.push({ season: S.season + 1, food: d.n }); else { S.fooled = (S.fooled || 0) + 1; (S.cheated = S.cheated || []).push('The ship of ' + d.who + ' never arrived, and neither did the ' + d.n + ' food you paid for.'); } }
    else if (d.kind === 'loan') { m.get('loan', d.n); S.plans.push({ pay: d.pay, left: d.left }); }
    else if (d.kind === 'prize') { if (!can(d.pay)) return; m.pay('fee for the lottery', d.pay); S.fooled = (S.fooled || 0) + 1; (S.cheated = S.cheated || []).push('Nobody on the mainland has ever heard of the Royal Overseas Lottery. The fee is gone.'); }
    else if (d.kind === 'timber') { m.get('North Timber', d.pay); S.forest = Math.max(0, S.forest - d.n); }
    else if (d.kind === 'doctor') { S.clinic = Math.min(1, S.clinic + 0.3); m.say('The doctor from the foundation trained the staff of the clinic.'); }
    else if (d.kind === 'repair') { if (!can(d.pay)) return; m.pay('repair of the dam', d.pay); if (d.good) S.dam = Math.min(1, S.dam + 0.35); else { S.fooled = (S.fooled || 0) + 1; (S.cheated = S.cheated || []).push(d.who + ' put a layer of paint on the dam and left with the money.'); } }
    else if (d.kind === 'sale') { if (S.granary < d.n) { m.say('There was not enough food in the granary for the neighbouring island.'); return; } S.granary -= d.n; S.book = Math.max(0, S.book - d.n); m.get('food sold to a neighbour', d.n * d.each); }
    else if (d.kind === 'gift') { S.bribes++; if (d.want === 'robots') S.robotBan = S.season + 8; else S.blind = S.season + 8; }
    else if (d.kind === 'share') { S.robotShare = ((S.robotShare || 0) * S.townRobots + d.share / 100 * d.n) / (S.townRobots + d.n); S.townRobots += d.n; m.say('The town now has ' + d.n + ' more robots from Helix.'); }
    else if (d.kind === 'notax') { const v = d.n * d.each; if (!can(v)) return; m.pay('robots from Helix', v); S.townRobots += d.n; S.robotBan = S.season + 12; }
  });
}
module.exports = { NAMES, plan, write, settle, yes };
