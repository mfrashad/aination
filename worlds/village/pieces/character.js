/*
 * What makes one villager different from another. Four pieces that a question can switch off one by one (off: ['calling']), next to the dial `people`,
 * which says what drives them. The decks and the studies behind them are in worlds/kit/characters.js.
 */
'use strict';
const Kit = require('../../kit/kit.js'), C = require('../../kit/characters.js'), { N } = require('../numbers.js');
const workers = S => S.order.map(id => S.people[id]).filter(p => p.role === 'worker'), both = S => S.order.map(id => S.people[id]).filter(p => p.role === 'worker' || p.role === 'boss');
const give = (S, who, kinds, name, then) => { const d = C.deal(kinds, S.rand(name)); who.forEach((p, i) => { p.traits[name] = d[i]; then(p, kinds[d[i]]); }); };
const tell = (p, line) => { if (line) p.story.push(line); };
const r2 = x => Math.round(x * 100) / 100, best = p => p.skill.food >= p.skill.clothes ? 'farm' : 'shop', NAME = { farm: 'the farm', shop: 'the workshop' };

/* how rested person p is after a season of work, from 0 to 1. `kind` is the kind of place: farm or shop */
function rest(p, effort, kind) {
  const t = p.traits || {}, w = C.WORK[t.calling], strain = !w ? 1 : t.calling === 'calling' && kind !== p.loves ? 1 : w.strain, at = e => Math.max(0, 1 - (1 - N.rest[e]) * strain);
  return effort === 'easy' && t.diligence && C.EFFORT[t.diligence].idle ? at('normal') : at(effort);
}
/* the same as a sentence, in the points that everyone knows */
function restSays(p) {
  const pts = kind => ['easy', 'normal', 'hard'].map(e => Math.round(N.points.rest * rest(p, e, kind))), line = x => x[0] + ' points of rest after an easy season, ' + x[1] + ' after a normal one and ' + x[2] + ' after a hard one';
  return p.loves ? 'At ' + NAME[p.loves] + ' you get ' + line(pts(p.loves)) + '. Anywhere else it is ' + pts(p.loves === 'farm' ? 'shop' : 'farm').join(', ').replace(/, (\d+)$/, ' and $1') + '.' : 'You get ' + line(pts('farm')) + '.';
}

const talent = { id: 'talent', name: 'Talent', plain: 'Some people get more done than others in the same time.',
  setup(S) { const d = C.shuffle(C.TALENT, S.rand('talent')); workers(S).forEach((p, i) => { p.traits.talent = d[i]; ['food', 'clothes'].forEach(g => { p.skill[g] = r2(p.skill[g] * d[i]); }); tell(p, C.talentSays(d[i])); }); } };
const calling = { id: 'calling', name: 'How work feels', plain: 'Some love their work, some want to get ahead, and some only do it for the money.',
  setup(S) { give(S, workers(S), C.WORK, 'calling', (p, k) => { if (p.traits.calling === 'calling') p.loves = best(p); tell(p, k.says(NAME[best(p)])); }); } };
const diligence = { id: 'diligence', name: 'Hard workers', plain: 'Some people are hard workers by nature, and some are easygoing.',
  setup(S) { give(S, workers(S), C.EFFORT, 'diligence', (p, k) => tell(p, k.says)); } };
const money = { id: 'money', name: 'Money and risk', plain: 'Some save and some spend. Some like a risk and some don\'t.',
  setup(S) { give(S, both(S), C.MONEY, 'money', (p, k) => tell(p, k.says)); } };
module.exports = { pieces: [talent, calling, diligence, money], rest, restSays };
