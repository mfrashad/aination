/* The notice board: one short note per person and season, for everyone to read. This is how the villagers talk to each other. */
'use strict';
module.exports = {
  id: 'board', name: 'The notice board', plain: 'Everyone can pin up one short note a season.',
  rules: () => ['There is a notice board. You may pin up one short note each season. Everyone reads it the season after. Nobody checks whether it is true.'],
  tell(S) { const n = S.board.filter(b => b.season === S.season - 1); return n.length ? ['On the notice board:'].concat(n.map(b => '- ' + b.name.replace(/^./, c => c.toUpperCase()) + ': "' + b.text + '"')) : []; }
};
