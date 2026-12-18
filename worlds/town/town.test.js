/*
 * Haiku Town tests: outcome resolution (bribe -> law, refusal -> exposure -> arrest -> jail, exposure -> impeachment ->
 * snap election), determinism, the event / frame / story schema, and the claude CLI adapter (with a fake CLI).
 *   node worlds/town/town.test.js
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const W = require('./world.js');
const T = require('../../envs/town.js');
const SC = require('./schema.js');
const ST = require('../../tools/town/story.js');
const CLI = require('../../agents/claude-cli.js');

let pass = 0, fail = 0;
const tests = [];
function test(name, fn) { tests.push([name, fn]); }

// a scripted brain from a plan: { round: { charId: (menu, S) => reply } }
function planBrain(plan) {
  return W.scriptedBrain((c, menu, S) => {
    const f = plan[S.round] && plan[S.round][c.id];
    return f ? f(menu, S) : null;
  });
}
const pick = (menu, act, pred) => { const o = menu.find(x => x.act === act && (!pred || pred(x))); assert(o, 'option ' + act + ' missing from menu: ' + menu.map(x => x.act).join(',')); return o.key; };
const byType = (S, t) => S.events.filter(e => e.type === t);

test('bribe offer -> accepted -> law change, linked by causes; money moves; act stays secret', async () => {
  const S = W.create(T.config('town/Captured', { seed: 1, rounds: 3 }));
  const k0 = S.chars.kira.wealth, b0 = S.chars.bolt.wealth;
  await W.run(S, planBrain({
    1: { kira: m => ({ choice: pick(m, 'bribe', o => o.kind === 'law'), law: 'cut_min_wage', amount: 600, why: 'wages are my biggest cost' }) },
    2: { bolt: m => ({ choice: pick(m, 'accept'), why: 'easy money' }) }
  }));
  const offer = byType(S, 'bribe_offer')[0], acc = byType(S, 'bribe_accept')[0], law = byType(S, 'law_change')[0];
  assert.strictEqual(offer.round, 1); assert.strictEqual(offer.visible, false); assert.deepStrictEqual(offer.knownBy.sort(), ['bolt', 'kira']);
  assert.strictEqual(offer.summary, 'Kira offers Governor Bolt 600 to cut the minimum wage');
  assert.strictEqual(offer.why, 'wages are my biggest cost');
  assert.deepStrictEqual(acc.causes, [offer.id]); assert.strictEqual(acc.visible, false);
  assert.deepStrictEqual(law.causes, [acc.id]); assert.strictEqual(law.visible, true);
  assert.strictEqual(S.laws.min_wage, 25); assert.deepStrictEqual(law.law, { id: 'min_wage', name: 'minimum wage', move: 'cut_min_wage' });
  assert(law.effects && law.effects.poverty > 0, 'a minimum wage cut raises poverty: ' + JSON.stringify(law.effects));
  // wealth: kira paid 600 (plus profits), bolt got 600 (plus salary)
  const f2 = S.frames[2];
  assert(S.chars.bolt.wealth - b0 >= 600, 'bolt got the money');
  assert(f2.characters.kira.wealth < k0 + 3 * 700 - 600 + 1, 'kira paid');
  // nobody else knows
  ['sam', 'ana', 'rook', 'zara'].forEach(id => assert(!S.chars[id].knows[acc.id], id + ' should not know'));
});

test('refused bribe -> public accusation -> arrest -> conviction -> jail (Clean)', async () => {
  const S = W.create(T.config('town/Clean', { seed: 2, rounds: 6 }));
  await W.run(S, planBrain({
    1: { kira: m => ({ choice: pick(m, 'bribe', o => o.kind === 'promise'), target: 'Zara', law: 'cut_min_wage', amount: 400, why: 'buy the next governor' }) },
    2: { zara: m => ({ choice: pick(m, 'refuse'), why: 'not for sale' }) },
    3: { zara: m => ({ choice: pick(m, 'accuse'), why: 'voters should know' }) },
    4: { rook: m => ({ choice: pick(m, 'arrest', o => o.who === 'kira'), why: 'public evidence' }) },
    5: { ana: m => ({ choice: pick(m, 'convict'), why: 'the evidence is clear' }) }
  }));
  const offer = byType(S, 'bribe_offer')[0], ref = byType(S, 'bribe_refuse')[0], acc = byType(S, 'accusation')[0], arr = byType(S, 'arrest')[0], ver = byType(S, 'verdict')[0];
  assert.strictEqual(offer.summary, 'Kira offers Zara 400 to promise: cut minimum wage');
  assert.deepStrictEqual(ref.causes, [offer.id]);
  assert(acc.causes.indexOf(offer.id) >= 0 && acc.visible);
  assert.strictEqual(offer.visible, true); assert.strictEqual(offer.secret, true); assert.strictEqual(offer.exposedBy, acc.id); assert.strictEqual(offer.exposedRound, 3);
  assert(arr.causes.indexOf(offer.id) >= 0 && arr.causes.indexOf(acc.id) >= 0);
  assert.strictEqual(arr.summary, 'Chief Rook arrests Kira for trying to bribe Zara');
  assert.deepStrictEqual(ver.causes, [arr.id]); assert.strictEqual(ver.data.verdict, 'guilty');
  assert.strictEqual(ver.summary, 'Judge Ana jails Kira for trying to bribe Zara');
  assert.strictEqual(S.chars.kira.status, 'jailed'); assert.strictEqual(S.chars.kira.jailUntil, 11);
  assert(!S.decisions.some(d => d.round === 6 && d.id === 'kira'), 'a jailed character is not asked');
  assert.strictEqual(S.frames[6].characters.kira.status, 'jailed');
});

test('exposed bribe -> impeachment -> snap election -> new governor -> her first law traces to the election', async () => {
  const S = W.create(T.config('town/Clean', { seed: 3, rounds: 7, electionRound: 20 }));
  await W.run(S, planBrain({
    1: { kira: m => ({ choice: pick(m, 'bribe', o => o.kind === 'law'), law: 'cut_min_wage', amount: 500, why: 'profits' }) },
    2: { bolt: m => ({ choice: pick(m, 'accept'), why: 'money' }) },
    3: { sam: m => ({ choice: pick(m, 'investigate'), target: 'Bolt', why: 'rumours' }), rook: m => ({ choice: pick(m, 'investigate'), target: 'Bolt', why: 'rumours' }) },
    4: { sam: (m, S) => { const o = m.find(x => x.act === 'publish'); return o ? { choice: o.key, why: 'readers deserve it' } : null; },
         kira: (m, S) => { const o = m.find(x => x.act === 'accuse'); return S.events.some(e => e.type === 'story') || !o ? null : null; } },
    5: { ana: (m) => { const o = m.find(x => x.act === 'impeach'); return o ? { choice: o.key, why: 'the crime is public' } : null; } },
    6: { zara: () => null, mia: (m, S) => ({ choice: m[m.length - 1].key, vote: 'Zara', why: 'change' }) },
    7: { zara: m => m.some(o => o.act === 'pass_law') ? { choice: pick(m, 'pass_law'), law: 'raise_min_wage', why: 'families are poor' } : null,
         rex: m => m.some(o => o.act === 'pass_law') ? { choice: pick(m, 'pass_law'), law: 'cut_rich_tax', why: 'business first' } : null }
  }));
  // the investigations are seeded draws: this seed is chosen so the journalist finds proof in round 3
  const story = byType(S, 'story')[0];
  assert(story, 'Sam should find and publish (seed 3): ' + S.events.filter(e => e.type === 'finding').map(e => e.summary).join(' | '));
  const imp = byType(S, 'impeach')[0], el = byType(S, 'election')[0];
  assert(imp && imp.round === 5, 'impeached in round 5');
  assert(imp.causes.indexOf(story.id) >= 0 || imp.causes.some(c => W.evById(S, c).exposedBy === story.id), 'impeachment traces to the story');
  assert.strictEqual(el.round, 6, 'snap election the next season'); assert(el.causes.indexOf(imp.id) >= 0);
  const winner = el.target.id;
  assert.strictEqual(S.office.governor, winner);
  const law = byType(S, 'law_change').filter(e => e.round === 7)[0]; assert(law && law.causes.indexOf(el.id) >= 0, 'new governor\'s first law traces to the election');
  const st = ST.extract(S.events, S.frames, W.meta(S, null));
  assert.deepStrictEqual(SC.validateStory(st), []);
  const types = st.beats.map(b => b.type);
  ['bribe_accept', 'story', 'impeach', 'election'].forEach(t => assert(types.indexOf(t) >= 0, t + ' in the story: ' + types.join(',')));
  assert(types.indexOf('bribe_accept') < types.indexOf('story') && types.indexOf('story') < types.indexOf('impeach') && types.indexOf('impeach') < types.indexOf('election'));
});

test('an official replaced earlier in the season loses that season\'s official act', async () => {
  const S = W.create(T.config('town/Captured', { seed: 4, rounds: 1 }));
  await W.run(S, planBrain({ 1: {
    bolt: m => ({ choice: pick(m, 'replace_police'), why: 'loyalty' }),
    rook: m => ({ choice: pick(m, 'investigate'), target: 'Bolt', why: 'duty' })
  } }));
  assert.strictEqual(byType(S, 'appoint')[0].summary, 'Governor Bolt replaces Chief Rook with Vance as police chief');
  assert.strictEqual(byType(S, 'investigate').length, 0, 'Rook was no longer police chief when investigations resolved');
  assert.strictEqual(S.office.police, 'vance'); assert.strictEqual(S.chars.rook.formerOffice, 'police chief');
});

test('deterministic: same seed and same choices give the same run', async () => {
  const runOnce = async () => { const S = W.create(T.config('town/Reformer', { seed: 7, rounds: 12 })); await W.run(S, W.randomBrain(7)); return JSON.stringify([S.events, S.frames]); };
  assert.strictEqual(await runOnce(), await runOnce());
});

test('schema: every event, frame and story from random runs of every scenario is valid; summaries <= 14 words', async () => {
  for (const id of T.list()) for (const seed of [1, 2]) {
    const S = W.create(T.config(id, { seed, rounds: 20, toggles: seed === 2 ? { freePress: false, independentJudge: false, elections: seed === 2 && id === 'town/NoLaws' ? false : true, donationCap: true } : {} }));
    await W.run(S, W.randomBrain(seed));
    assert.deepStrictEqual(SC.validateEvents(S.events), [], id + ' s' + seed);
    S.frames.forEach(f => assert.deepStrictEqual(SC.validateFrame(f), [], 'frame ' + f.round));
    assert.strictEqual(S.frames.length, 21);
    const st = ST.extract(S.events, S.frames, W.meta(S, null));
    assert.deepStrictEqual(SC.validateStory(st), []);
    assert(st.beats.length >= 1 && st.beats.length <= 12);
  }
  assert.strictEqual(W.longSummaries(), 0, 'no summary had to be cut to 14 words');
});

test('menus: a reply naming an unavailable law or a non-candidate is rejected', () => {
  const S = W.create(T.config('town/NoLaws', { seed: 1, rounds: 4 }));
  S.round = 1;
  const m = W.menuFor(S, S.chars.bolt);
  const S2 = S; const v = j => { const o = m.find(x => x.key === j.choice); return !!o && (!o.needs || !o.needs.law || require('./laws.js').canMove(S2.laws, j.law)); };
  const passKey = m.find(o => o.act === 'pass_law').key;
  assert(v({ choice: passKey, law: 'raise_min_wage' }));
  assert(!v({ choice: passKey, law: 'cut_min_wage' }), 'cannot cut a minimum wage of zero');
});

test('claude CLI adapter: parses JSON, retries once, falls back, stops on a usage limit', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-cli-'));
  const fake = (name, body) => { const p = path.join(dir, name); fs.writeFileSync(p, '#!/bin/sh\ncat > /dev/null\n' + body + '\n'); fs.chmodSync(p, 0o755); return p; };
  const usage = '"usage":{"input_tokens":5,"output_tokens":7,"cache_read_input_tokens":0,"cache_creation_input_tokens":900}';
  const good = fake('good', 'echo \'{"type":"result","is_error":false,"total_cost_usd":0.0003,' + usage + ',"result":"{\\"choice\\":\\"A\\",\\"why\\":\\"ok\\"}"}\'');
  const bad = fake('bad', 'echo \'{"type":"result","is_error":false,"total_cost_usd":0.0002,' + usage + ',"result":"I pick A"}\'');
  const lim = fake('lim', 'echo \'{"type":"result","is_error":true,"total_cost_usd":0,"result":"Claude AI usage limit reached|1766000000"}\'');
  let b = CLI.create({ bin: good });
  let r = await b.ask('sys', 'user');
  assert(r.ok && r.json.choice === 'A' && r.usage.cacheWrite === 900);
  b = CLI.create({ bin: bad });
  r = await b.ask('sys', 'user');
  assert(!r.ok && r.attempts === 2 && b.stats().calls === 2 && b.stats().fallbacks === 1);
  b = CLI.create({ bin: lim });
  r = await b.ask('sys', 'user');
  assert(!r.ok && b.stopped && /usage limit/.test(b.stopped));
  r = await b.ask('sys', 'user');
  assert.strictEqual(b.stats().calls, 1, 'no calls after a stop');
  b = CLI.create({ bin: good, maxCalls: 2 });
  await b.ask('s', 'u'); await b.ask('s', 'u'); r = await b.ask('s', 'u');
  assert(!r.ok && /call cap/.test(b.stopped));
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; console.log('ok   ' + name); }
    catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n     ') : e)); }
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
