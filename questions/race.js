/* The same kit, another world: two countries that both want to be first. */
'use strict';
module.exports = {
  id: 'race', world: 'race', title: 'Can two rival countries slow down the AI race?',
  ask: 'If the two leaders can make a deal, does it hold? And does it help if someone can verify it?',
  why: 'Whoever finishes first gains a lot, but skipping the safety work could end in disaster for everyone. Each side is afraid that the other one is cheating, so neither slows down. AI safety researchers are looking for a way out of exactly this situation.', seasons: 12,
  versions: [].concat(...[['no', 'AI does not help build AI'], ['yes', 'AI helps build AI']].map(b => [['none', 'no deal', []], ['deal', 'a deal', ['deal']], ['checked', 'a deal and an inspector', ['deal', 'inspector']]].map(d => ({ id: d[0] + '-' + b[0], name: d[1] + ', ' + b[1], cell: { deal: d[0], selfbuild: b[0] }, on: d[2].concat(b[0] === 'yes' ? ['selfbuild'] : []), set: {} })))),
  outcomes: [{ id: 'disaster', name: 'Disaster', plain: 'the percentage of games that end in disaster', sesoi: 15, range: [0, 100] }, { id: 'speed', name: 'Speed only', plain: 'the percentage of half-years in which a company goes for speed only', sesoi: 10, range: [0, 100] }, { id: 'points', name: 'Score', plain: 'the average score of both sides at the end', sesoi: 10, range: [0, 100] }],
  guesses: [
    { id: 'deal-alone', plain: 'A deal that nobody can verify makes little difference.', why: 'Neither side can see whether the other one is sticking to it.', outcome: 'speed', test: { type: 'paired', a: { deal: 'none' }, b: { deal: 'deal' } }, direction: 'none', yes: 'A promise on its own is not enough.', no: 'Both sides keep their word even when nobody is checking.' },
    { id: 'inspector-helps', plain: 'With an inspector, companies go for speed only less often than with a deal alone.', why: 'Cheating gets discovered.', outcome: 'speed', test: { type: 'paired', a: { deal: 'checked' }, b: { deal: 'deal' } }, direction: 'up', yes: 'Being able to verify a deal is what makes it work.', no: 'Then we look at who broke the deal, and what reason they gave.' }
  ],
  pilot: [1, 2], main: [1001, 1002, 1003, 1004, 1005, 1006, 1007, 1008, 1009, 1010, 1011, 1012, 1013, 1014, 1015, 1016, 1017, 1018, 1019, 1020]
};
