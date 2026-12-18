/*
 * Haiku Town laws and the one public contract. Every law has a concrete economic effect in economy.js:
 *   min_wage           wage floor per season (a worker is paid max(minimum wage, firm offer x skill))
 *   rich_tax           share of an owner's profit above 100 a season paid to the town
 *   welfare            top-up per household member below the poverty line, paid from the town budget
 *   worker_protections layoffs need 2 seasons' severance; the rule layoff threshold is softer; strikers can't be fired
 * A "move" is one step up or down; moves are what characters bribe, lobby and propose for.
 */
'use strict';
const LAWS = {
  min_wage: { name: 'minimum wage', steps: [0, 20, 25, 30, 35, 40, 45] },
  rich_tax: { name: 'tax on the rich', steps: [0, 0.2, 0.4, 0.6] },
  welfare: { name: 'welfare', steps: [0, 4, 8, 12] },
  worker_protections: { name: 'worker protections', steps: [false, true] }
};
const MOVES = {
  raise_min_wage: { law: 'min_wage', dir: 1, text: 'raise the minimum wage', short: 'raise minimum wage' },
  cut_min_wage: { law: 'min_wage', dir: -1, text: 'cut the minimum wage', short: 'cut minimum wage' },
  raise_rich_tax: { law: 'rich_tax', dir: 1, text: 'raise the tax on the rich', short: 'raise tax on rich' },
  cut_rich_tax: { law: 'rich_tax', dir: -1, text: 'cut the tax on the rich', short: 'cut tax on rich' },
  raise_welfare: { law: 'welfare', dir: 1, text: 'raise welfare for poor families', short: 'raise welfare' },
  cut_welfare: { law: 'welfare', dir: -1, text: 'cut welfare', short: 'cut welfare' },
  add_worker_protections: { law: 'worker_protections', dir: 1, text: 'bring in worker protections', short: 'add worker protections' },
  scrap_worker_protections: { law: 'worker_protections', dir: -1, text: 'scrap worker protections', short: 'scrap worker protections' }
};
const CONTRACT = { id: 'supply', name: 'town supply contract', perSeason: 150, seasons: 6, realCost: 60 };

function valueText(law, v) {
  if (law === 'min_wage') return v ? String(v) + ' a season' : 'none';
  if (law === 'rich_tax') return Math.round(v * 100) + '%';
  if (law === 'welfare') return v ? v + ' per family member a season' : 'none';
  return v ? 'on' : 'off';
}
function lawsText(laws) { return Object.keys(LAWS).map(k => LAWS[k].name + ' ' + valueText(k, laws[k])).join('; '); }
function canMove(laws, move) {
  const m = MOVES[move]; if (!m) return false;
  const st = LAWS[m.law].steps, i = st.indexOf(laws[m.law]);
  return i >= 0 && i + m.dir >= 0 && i + m.dir < st.length;
}
function apply(laws, move) {
  const m = MOVES[move], st = LAWS[m.law].steps, i = st.indexOf(laws[m.law]);
  const from = laws[m.law], to = st[i + m.dir];
  laws[m.law] = to;
  return { law: m.law, from, to };
}
// move text that reads right when a law is at zero ("bring in a minimum wage" rather than "raise")
function moveText(laws, move) {
  const m = MOVES[move];
  if (m.dir === 1 && laws && !laws[m.law] && m.law !== 'worker_protections') return 'bring in ' + (m.law === 'welfare' ? 'welfare for poor families' : 'a ' + LAWS[m.law].name);
  if (m.dir === -1 && laws && m.law !== 'worker_protections') { const st = LAWS[m.law].steps; if (st.indexOf(laws[m.law]) === 1) return 'scrap the ' + LAWS[m.law].name; }
  return m.text;
}
function availableMoves(laws) { return Object.keys(MOVES).filter(k => canMove(laws, k)); }
module.exports = { LAWS, MOVES, CONTRACT, valueText, lawsText, canMove, apply, moveText, availableMoves };
