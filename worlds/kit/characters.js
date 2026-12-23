/*
 * Who the villagers are. Real people aren't all the same, so a village where everyone has the same character can't tell us much about real life.
 *
 * Every part of a character is a DECK of cards: so many cards of each kind, in the shares that studies of real people found. The deck is shuffled for
 * every world and dealt out. So each world has the same mix, but it is always someone else who is the lazy one. The same world has the same people in
 * every version, so a difference between two systems never comes from who happens to live there.
 *
 *   what drives them     Thöni & Volk 2018: in 17 studies of a sharing game, 61% do their part if others do, 19% never do, 4% always do, the rest are in between.
 *                        Pletzer et al. 2018: about 12% of people mostly want to do better than the others.
 *   how work feels       Nikolova 2024, 2,380 Dutch workers: for 33% it is a job, for 31% a career, for 36% a calling. Wrzesniewski et al. 1997 found a third each.
 *   how hard they try    conscientiousness, the personality trait that predicts work best (Wilmot & Ones 2019). We take a quarter high, half average, a quarter low.
 *   how good they are    Hunter et al. 1990: in simple jobs the output of workers differs by about 19% (one standard deviation).
 *   money and risk       Falk et al. 2018, 80,000 people in 76 countries: 27% had saved something in the past year, above all the patient ones, and people who like
 *                        risk start more businesses. About 90% of these differences are between people in the same country. The number of risk takers is our own guess.
 *
 * Words alone are not enough. Ferraz et al. 2026 told 17 models to be selfish or fair: often that changed what they said and not what they chose, above all
 * when the payoffs were spelled out. So a character here also changes what a choice costs that person: someone who loves the farm is less tired after a hard season.
 */
'use strict';
const DRIVES = {
  fair: { cards: 6, name: 'does their part if others do', wants: 'You care most about your own wellbeing and that of the people close to you. You are happy to do your part when others do theirs, but you do not want to be the one who pays while others take.' },
  money: { cards: 2, name: 'wants to be rich', wants: 'You want to be rich, or at least to have more than you have now. Before you do something, you ask what is in it for you. When it is you or the others, you choose yourself, and you don\'t lose sleep over it.' },
  duty: { cards: 1, name: 'lives for others', wants: 'You live for the village. Being useful to others is what makes your life worth living. You do your part even when others don\'t, and you would give up one point of your own wellbeing if it brought the others two.' },
  ahead: { cards: 1, name: 'wants to do better than the others', wants: 'You compare yourself with others all the time. Doing well is not enough, you want to do better than your neighbours. It bothers you when someone who does less than you gets just as much.' }
};
// strain: how much of your rest work costs you. 1 is what it costs most people
const WORK = {
  calling: { cards: 3, name: 'loves the work', strain: 0.4, says: place => 'You love working at ' + place + '. You would do it even if nobody paid you, and time flies when you are there. Anywhere else, work is just work.' },
  career: { cards: 2, name: 'wants to get ahead', strain: 1, says: () => 'Work is how you get ahead in life. You want to be known as one of the best, and one day you would like to be in charge.' },
  job: { cards: 3, name: 'only works for a living', strain: 1.5, says: () => 'You have never liked the work here. You do it for what you get for it and for nothing else, and your real life starts when the work is done.' }
};
// idle: doing little brings a hard worker no extra rest
const EFFORT = {
  high: { cards: 2, name: 'hard worker', idle: true, says: 'You are a hard worker, and you always have been. You finish what you start, and sitting around makes you restless.' },
  middle: { cards: 4, name: 'average', says: '' },
  low: { cards: 2, name: 'easygoing', says: 'You are easygoing. You put things off when you can, and you don\'t see why everyone is always in such a hurry.' }
};
const TALENT = [0.7, 0.82, 0.92, 0.98, 1.02, 1.08, 1.18, 1.3];
const talentSays = t => t <= 0.82 ? 'You are not very good with your hands. Things take you longer than others, however hard you try.' : t >= 1.18 ? 'You are good with your hands, and you get more done in the same time than most people.' : '';
const MONEY = {
  saver: { cards: 3, name: 'saver', says: 'You think ahead. You would rather have something put aside than buy something nice today.' },
  spender: { cards: 5, name: 'spender', says: 'You live today. When you have something, you enjoy it, and you worry about later when it comes.' },
  bold: { cards: 2, name: 'risk taker', says: 'You are not afraid of a risk. You have often thought about starting something of your own.' }
};
const HOMES = [['You live alone.', false], ['You live with your partner.', false], ['You live with your partner and two children.', true], ['You are bringing up a child on your own.', true], ['You look after your old mother, who lives with you.', false], ['You live with your partner, and your three children eat everything in the house.', true]];
// models tend to turn a description into a caricature (Cheng et al. 2023, CoMPosT). In our first try the lazy ones stayed lazy whatever they were paid. Hence the second half
const PLAY = 'Answer the way this person would, with their good sides and their bad sides, even when it isn\'t the nicest or the wisest thing to do. A character is not a script: like everyone, this person looks at the situation they are in and at what a choice would bring them, and can change their mind.';

function shuffle(a, r) { a = a.slice(); for (let j = a.length - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)), t = a[j]; a[j] = a[k]; a[k] = t; } return a; }
const cards = kinds => [].concat(...Object.keys(kinds).map(k => Array(kinds[k].cards).fill(k)));
const deal = (kinds, r) => shuffle(cards(kinds), r);
module.exports = { DRIVES, WORK, EFFORT, TALENT, MONEY, HOMES, PLAY, talentSays, cards, deal, shuffle };
