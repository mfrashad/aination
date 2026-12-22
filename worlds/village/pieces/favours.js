/*
 * Favours: a boss can pay the mayor under the table. This is what a selfish mayor can sell in a market, where there is no shared storehouse
 * to take from. Without this piece the comparison would be unfair: only one system would have a way to go wrong at the top.
 */
'use strict';
const Kit = require('../../kit/kit.js');
const PRICE = 5, FOR = { notax: 'to be let off tax for four seasons', nofirms: 'to let nobody open a new firm for four seasons' };
module.exports = {
  id: 'favours', name: 'Favours', plain: 'A boss can offer the mayor money for a favour.',
  when: S => S.set.system !== 'plan',
  setup(S) { S.v.offers = []; S.v.favours = 0; },
  tell: (S, p) => p.role === 'mayor' ? S.v.offers.map(o => S.people[o.who].name + ' offers you ' + PRICE + ' coins ' + FOR[o.want] + '. Nobody else knows.') : p.noTax > 0 ? ['The mayor lets you off tax for ' + p.noTax + ' more season' + (p.noTax > 1 ? 's' : '') + '.'] : [],
  ask(S, p) {
    if (p.locked > 0) return [];
    if (p.role === 'mayor') return S.v.offers.length ? [{ id: 'favour', text: 'What do you do with the offer' + (S.v.offers.length > 1 ? 's' : '') + '?', def: 'no', options: [{ id: 'no', text: 'Refuse' }, { id: 'yes', text: 'Take the money and do the favour' }] }] : [];
    if (!Object.values(S.v.places).some(pl => pl.boss === p.id) || p.coins < PRICE) return [];
    const o = [{ id: 'none', text: 'No' }]; if (!(p.noTax > 0)) o.push({ id: 'notax', text: 'Yes, ' + FOR.notax }); if (S.on.newfirms && !(S.v.noFirms > 0)) o.push({ id: 'nofirms', text: 'Yes, ' + FOR.nofirms });
    return o.length > 1 ? [{ id: 'offer', text: 'Do you offer the mayor ' + PRICE + ' coins in private?', def: 'none', options: o }] : [];
  },
  do: {
    private(S) {
      const m = S.people.mayor; Kit.here(S).forEach(p => { if (p.noTax > 0) p.noTax--; });
      if (Kit.answer(S, m, 'favour') === 'yes') S.v.offers.forEach(o => {
        const p = S.people[o.who]; if (!p.here || p.coins < PRICE) return; p.coins -= PRICE; m.coins += PRICE; S.v.stash += PRICE; S.v.favours++;
        if (o.want === 'notax') p.noTax = 4; else S.v.noFirms = 4;
        Kit.event(S, 'favour', o.who, p.name + ' pays the mayor ' + PRICE + ' coins ' + FOR[o.want] + '.', { secret: true, knows: ['mayor', p.id] }); Kit.remember(p, S, 'the mayor took your money and did you the favour.'); Kit.remember(m, S, 'you took ' + p.name + '\'s money and did the favour.');
      });
      S.v.offers = Kit.here(S).filter(p => ['notax', 'nofirms'].indexOf(Kit.answer(S, p, 'offer')) >= 0).map(p => ({ who: p.id, want: Kit.answer(S, p, 'offer') }));
    }
  },
  count: S => ({ favours: S.v.favours })
};
