/* The numbers that the text of site/bread.html relies on. node tools/village/bread.test.js */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), B = require('../../site/how/bread-math.js'); let n = 0; const ok = (t, f) => { f(); n++; console.log('  ok  ' + t); }, near = (a, b, e) => assert(Math.abs(a - b) < (e || 1e-6), a + ' is not ' + b);
console.log('capitalism and socialism, visually explained');
ok('no loaf appears or disappears', () => {
  [0, 1, 2, 3].forEach(w => near(B.sum(B.owner(w).get), 12)); [0, .1, .2, .3, .4, .5].forEach(t => [null].concat(B.FOUR).forEach(i => { const r = B.welfare(t, i); near(B.sum(r.get), r.made); }));
  ['same', 'work'].forEach(m => { [.5, 1, 1.5].forEach(h => near(B.sum(B.coop(m, h).get), 12 * h)); [[], ['joe'], B.FIVE].forEach(z => [false, true].forEach(t => { const r = B.store(m, z, t); near(B.sum(r.get) + r.stolen, r.made); })); });
  ['private', 'workers', 'public'].forEach(o => ['prices', 'plan'].forEach(h => ['low', 'high'].forEach(t => { const r = B.build(o, h, t); near(B.sum(r.get) + r.sent, 15); near(B.sum(r.before) + r.sent, 15); })));
});
ok('Omar keeps four of twelve loaves at a wage of two, and nothing at three', () => { near(B.owner(2).get.omar, 4); near(B.owner(3).get.omar, 0); near(B.owner(1).get.omar, 8); });
ok('workers go where the pay is better, and stay when there is only one farm', () => { assert.deepStrictEqual([B.hire(1, 2, true).omar, B.hire(2.5, 2, true).omar, B.hire(2, 2, true).omar, B.hire(1, 3, false).omar], [0, 6, 3, 6]); near(B.hire(3, 2, true).profitOmar, 0); });
ok('prices always end up without a shortage', () => { for (let want = 0; want <= 12; want += 2) for (let c = 0; c <= 6; c++) { let x = c; for (let i = 0; i < 8; i++) x = B.move(want, x); const p = B.price(want, x); assert.strictEqual(p.coatsMade, want); near(p.coat, p.bread); } });
ok('after ten years Omar has six farms, Mia has saved nothing and the village makes six times as much', () => { const y = B.years(10)[10]; assert.strictEqual(y.farms, 6); assert.strictEqual(y.mia, 0); assert.strictEqual(y.made, 72); assert.strictEqual(B.years(4)[4].farms, 2); });
ok('at half of everything in tax, everyone ends up with the same, ill or not', () => { const r = B.welfare(.5, 'tomas'); B.FIVE.forEach(p => near(r.get[p], 2)); assert(B.welfare(.2, 'tomas').get.tomas > 1.6 && B.welfare(0, 'tomas').get.tomas === 0); });
ok('good and bad years: the owner takes the swing, or the co-op shares it', () => { assert.deepStrictEqual([1.5, 1, .5].map(h => [h, B.ownerHarvest(h).get.omar, B.ownerHarvest(h).get.mia, B.coop('same', h).get.mia]), [[1.5, 10, 2, 4.5], [1, 4, 2, 3], [.5, -2, 2, 1.5]]); });
ok('a season in bed costs Joe about half a loaf with equal shares, and all of it when pay depends on work', () => { near(B.store('same', []).get.joe, 3); near(B.store('same', ['joe']).get.joe, 2.4); near(B.store('same', ['joe']).get.mia, 2.4); near(B.store('work', ['joe']).get.joe, 0); near(B.store('work', ['joe']).get.mia, 4); near(B.sum(B.store('same', B.FIVE).get), 0); near(B.store('same', [], true).get.mia, 2); });
ok('the planner can always get it right, and asking people never adds up', () => { B.NEEDS.forEach((w, i) => { const r = B.plan(i, w / 2); assert(!r.shortCoats && !r.shortBread); const c = B.claims(i); assert(c.coats + c.bread > 12 && c.coats > w && c.bread > 12 - w); }); });
ok('a reader\'s own split gets the right name', () => { const s = (a, b, c, d, e) => B.closest({ mia: a, joe: b, lena: c, tomas: d, omar: e }); assert.deepStrictEqual([s(3, 3, 3, 3, 0), s(4, 3, 3, 2, 0), s(2, 2, 2, 2, 4), s(3, 2, 2, 3, 2), s(1, 1, 1, 1, 8), s(12, 0, 0, 0, 0)], ['coop', 'coopwork', 'capitalism', 'socialism', 'lord', 'own']); });
console.log(n + ' checks passed');
