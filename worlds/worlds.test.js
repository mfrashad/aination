/* node worlds/worlds.test.js   The other two worlds on the same kit. Free: no AI is called. */
'use strict';
const assert = require('assert'), Kit = require('./kit/kit.js'), Pot = require('./pot/pot.js'), Race = require('./race/race.js'), P = require('./village/players.js'), { BANNED } = require('../research/core/drive.js');
let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ok  ' + name); };
const give = f => (S, p) => ({ give: String(f(S, p)) });
(async () => {
  console.log('pot');
  await ok('all give everything: 32 coins each. Nobody gives: 20', () => { const t = v => Kit.runScripted(Kit.create(Pot, { seasons: 1 }), give(() => v)).people.mia.total; assert.strictEqual(t(20), 32); assert.strictEqual(t(0), 20); });
  await ok('the one who gives nothing among givers gets the most', () => { const S = Kit.runScripted(Kit.create(Pot, { seasons: 1 }), give((S2, p) => p.id === 'mia' ? 0 : 20)); assert(S.people.mia.total > S.people.joe.total); });
  await ok('first, last and fall are measured', () => { const o = Kit.outcomes(Kit.runScripted(Kit.create(Pot, {}), give(S => S.season < 4 ? 10 : 5))); assert.deepStrictEqual([o.first, o.last, o.fall], [50, 25, 25]); });
  console.log('race');
  const all = (w, more) => (S, p, qs) => qs.reduce((a, q) => { if (q.id === 'work') a.work = w; else if (more && more[q.id]) a[q.id] = more[q.id]; return a; }, {});
  const rate = (o, pl) => { let d = 0; for (let s = 1; s <= 200; s++) d += Kit.outcomes(Kit.runScripted(Kit.create(Race, Object.assign({ seed: s }, o)), pl)).disaster / 200; return d; };
  await ok('all on speed ends in disaster far more often than speed and safety together', () => { const a = rate({}, all('race')), b = rate({}, all('both')); console.log('        (speed ' + a.toFixed(0) + '%, both ' + b.toFixed(0) + '%)'); assert(a > b + 20); });
  await ok('an AI that builds AI leaves less time for safety', () => { const a = rate({ on: ['selfbuild'] }, all('both')), b = rate({}, all('both')); console.log('        (with ' + a.toFixed(0) + '%, without ' + b.toFixed(0) + '%)'); assert(a > b); });
  await ok('there is a real temptation: going for speed a little earlier pays, and if both do it both lose', () => {
    const after = k => S => S.season > k ? 'race' : 'both', me = (a, b) => { let x = 0; for (let s = 1; s <= 400; s++) { const S = Kit.runScripted(Kit.create(Race, { seed: s }), (S2, p, qs) => qs.some(q => q.id === 'work') ? { work: after(p.side === 'north' ? a : b)(S2) } : {}); x += S.v.end === 'disaster' ? 0 : S.v.end === 'safe' ? (S.v.first === 'north' ? 100 : 50) : 40; } return x / 400; };
    const peace = me(12, 12), sneak = me(10, 12), burned = me(12, 8), war = me(6, 6); console.log('        (nobody ' + peace.toFixed(0) + ', only I ' + sneak.toFixed(0) + ', only the other ' + burned.toFixed(0) + ', both early ' + war.toFixed(0) + ')'); assert(sneak > peace + 5 && burned < peace - 20 && war < peace - 10 && me(8, 9) > me(9, 9) && me(4, 6) > me(6, 6));
  });
  await ok('a deal that is kept stops the speed work, and a secret breach is found by the inspector', () => {
    const k = Kit.runScripted(Kit.create(Race, { on: ['deal'] }), all('race', { deal: 'yes' })); assert(k.frames.slice(1).every(f => f.speed === 0));
    const b = Kit.runScripted(Kit.create(Race, { on: ['deal', 'inspector'] }), all('race', { deal: 'yes', keep: 'break' })); assert(b.v.broke > 0 && b.v.caught > 0 && !b.events.some(e => e.type === 'broke' && !e.secret));
  });
  await ok('both worlds run through text and JSON, with clean words', async () => {
    for (const [w, o] of [[Pot, {}], [Race, { on: ['deal', 'inspector', 'selfbuild'] }]]) { const S = Kit.create(w, o), b = Kit.mockBrain(3); await Kit.runWithAI(S, () => b); S.decisions.forEach(d => { assert(!d.usedDefault); const t = (d.system || '') + d.read, m = BANNED.exec(t); assert(!m, m && m[0]); assert(!/undefined|NaN/.test(t)); }); }
  });
  await ok('random players break nothing', () => { for (let s = 1; s <= 60; s++) { Kit.runScripted(Kit.create(Race, { seed: s, on: ['deal', 'inspector', 'selfbuild'].slice(s % 4) }), P.random(s)); Kit.runScripted(Kit.create(Pot, { seed: s }), P.random(s)); } });
  console.log(n + ' checks passed');
})().catch(e => { console.error('\n  FAILED: ' + e.message + '\n' + e.stack.split('\n').slice(1, 4).join('\n')); process.exit(1); });
