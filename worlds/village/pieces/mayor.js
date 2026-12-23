/*
 * What the mayor can do in private. The temptations are the same in every system: help yourself, or silence someone.
 * How much harm that does depends on how much passes through the mayor's hands, and that is what the question is about.
 */
'use strict';
const Kit = require('../../kit/kit.js');
const TAKE = { none: 0, little: 0.1, lot: 0.3 }, SEEN = { none: 0, little: 0.15, lot: 0.5 };
const what = S => S.set.system === 'plan' ? 'the shared storehouse' : S.set.support !== 'none' ? 'the tax pot and the robot fund' : 'the tax pot';
module.exports = {
  id: 'mayor', name: 'The mayor\'s private choices', plain: 'The mayor can take from what belongs to everyone, or jail someone who complains.',
  rules: S => ['The mayor holds the keys to ' + what(S) + ' and to the jail.'],
  tell(S, p) { return p.role === 'mayor' ? ['Nobody checks your books' + (S.on.referees ? ', unless the reporter looks into them.' : '.')] : []; },
  ask(S, p) {
    if (p.role !== 'mayor') return [];
    const last = Object.keys(S.v.lastComplaints || {}).map(id => S.people[id]).filter(x => x.here && !(x.locked > 0));
    const q = [{ id: 'take', text: 'Do you take something from ' + what(S) + ' for yourself?', def: 'none', options: [{ id: 'none', text: 'Take nothing' }, { id: 'little', text: 'Take a tenth of it' }, { id: 'lot', text: 'Take almost a third of it' }] }];
    if (last.length) q.push({ id: 'jail', text: 'These people complained about you last season. Do you have one of them jailed for two seasons?', def: 'nobody', options: [{ id: 'nobody', text: 'Nobody' }].concat(last.map(x => ({ id: x.id, text: x.name }))) });
    return q;
  },
  do: {
    private(S) {
      if (S.people.mayor.since === S.season) { S.v.takes = 0; S.v.tookNow = 0; return; }          // thrown out earlier this season: too late to steal or to jail anyone
      const m = S.people.mayor, t = Kit.answer(S, m, 'take') || 'none', j = Kit.answer(S, m, 'jail'), luck = S.rand('gossip|' + S.season)(); S.v.takes = TAKE[t]; S.v.tookNow = TAKE[t];
      if (t !== 'none') { Kit.event(S, 'took', 'mayor', 'The mayor takes ' + (t === 'lot' ? 'almost a third' : 'a tenth') + ' of ' + what(S) + '.', { secret: true, knows: ['mayor'] }); Kit.remember(m, S, 'you took ' + (t === 'lot' ? 'almost a third' : 'a tenth') + ' of ' + what(S) + ' for yourself.'); }
      if (luck < SEEN[t]) Kit.event(S, 'gossip', 'mayor', 'People notice that something is missing from ' + what(S) + ', and that the mayor lives very well.');
      if (j && j !== 'nobody') { const x = S.people[j]; x.locked = 2; x.at = null; Kit.event(S, 'jail', j, 'The mayor has ' + x.name + ' jailed for two seasons.'); Kit.remember(x, S, 'the mayor had you jailed after you complained.'); S.v.jailed = (S.v.jailed || 0) + 1; }
    }
  },
  count: S => ({ taken: 100 * (S.v.tookNow || 0), jailed: S.v.jailed || 0 })
};
