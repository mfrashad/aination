'use strict';
// node research/core/cli.test.js   (free, no network: the model adapter is replaced by a stand-in, on a toy branch in a temporary folder)
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'air-')), BR = path.join(DIR, 'branches'), OUT = path.join(DIR, 'results'), TOY = path.join(BR, 'toy'); fs.mkdirSync(TOY, { recursive: true });
process.env.AIR_BRANCHES = fs.realpathSync(BR); process.env.AIR_RESULTS = OUT; const B = path.join(process.env.AIR_BRANCHES, 'toy');
const SPEC = o => `module.exports = ${JSON.stringify(Object.assign({ id: 'toy', title: 'Toy', status: 'draft', version: '1', question: 'q', plain: 'p', why: 'w', theory: [{ claim: 'a', source: 'x' }, { claim: 'b', source: 'y' }],
  factors: { arm: { label: 'arm', levels: ['a', 'b'], kind: 'treatment', capability: true } }, params: [], outcomes: [{ id: 'kept', label: 'kept', good: 'up', sesoi: 10, primary: true, range: [0, 100] }],
  hypotheses: [{ id: 'H1', stage: 'llm', outcome: 'kept', direction: 'up', claim: 'c', plain: 'p', supports_if: 's', refutes_if: 'r', opposite_case: 'o', test: { type: 'paired', a: { arm: 'a' }, b: { arm: 'b' } }, power: { kind: 'paired', args: { delta: 15, sd: 5 }, n: 8 } }],
  designs: { free: { cells: { arm: ['a', 'b'] }, seeds: '1-3' }, pilot: { cells: { arm: ['a', 'b'] }, seeds: '1-8', models: ['claude-haiku-5-5', 'gpt-6-luna'] }, main: { cells: { arm: ['a', 'b'] }, seeds: '1001-1008', models: ['claude-haiku-5-5', 'gpt-6-luna'] } },
  seats: [{ id: 's', sees: 'x', chooses: 'y', benchmark: 'z' }], gates: ['g'], threats: ['1', '2', '3'] }, o))};`;
fs.writeFileSync(path.join(B, 'spec.js'), SPEC({})); fs.writeFileSync(path.join(B, 'helper.js'), 'module.exports = { steps: 4 };');
fs.writeFileSync(path.join(B, 'model.js'), `const H = require('./helper.js'); module.exports = { play: function* (cfg) { let k = 0; for (let i = 0; i < H.steps; i++) if ((yield { seat: 's', kind: 's', role: 'You run a shop.', text: 'Arm ' + cfg.cell.arm + ', day ' + i, menu: [{ id: 'keep', label: 'Keep' }, { id: 'take', label: 'Take' }], state: {} }) === 'keep') k++; return { outcomes: { kept: 100 * k / H.steps } }; } };`);
fs.writeFileSync(path.join(B, 'brains.js'), 'module.exports = { s: () => "keep" };');
const CLI = require('../cli.js'), LLM = require('../../agents/llm.js');
let n = 0, bad = 0, said = []; const real = console.log, out = () => said.join('\n');
const t = async (name, f) => { n++; said = []; try { await f(); real('ok   ' + name); } catch (e) { bad++; console.log = real; real('FAIL ' + name + '\n     ' + e.message); } };
const go = async (cmd, pos, flags) => { said = []; console.log = (...a) => said.push(a.join(' ')); CLI.set(pos, flags || {}); try { await CLI.C[cmd](); } finally { console.log = real; } return out(); };
const fails = async (re, ...a) => { let m = ''; try { await go(...a); } catch (e) { m = e.message; } assert(re.test(m), 'wanted an error like ' + re + ', got: ' + (m || 'none')); };
// the stand-in keeps in arm b and takes in arm a. `trouble(call number, text)` may throw first.
let calls = 0, trouble = () => {}; LLM.create = () => { let c = 0; return { act: async o => { calls++; c++; trouble(calls, o.text); const want = /Arm b/.test(o.text) ? 'Keep' : 'Take'; return { option: o.menu.find(m => m.label === want).id, private: 'because' }; }, stats: () => ({ usd: 0.001 * c, calls: c, invalidReplies: 0, blocked: 0 }), describe: () => ({ kind: 'stand-in' }) }; };
const rows = (d, m) => { const f = path.join(OUT, 'toy', d, m + '.jsonl'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []; }, PILOT = { design: 'pilot', model: 'claude-haiku-5-5', budget: '5', live: true };
const reload = () => Object.keys(require.cache).filter(k => k.startsWith(B)).forEach(k => delete require.cache[k]);

(async () => {
  await t('hash: changes when any file of the study changes, also a helper, and not when a test changes', () => {
    const h = () => { reload(); return CLI.hash(CLI.load('toy')); }, h0 = h(); assert.strictEqual(h(), h0);
    for (const f of ['helper.js', 'model.js', 'brains.js']) { const p = path.join(B, f), was = fs.readFileSync(p); fs.appendFileSync(p, '\n// x'); assert.notStrictEqual(h(), h0, f); fs.writeFileSync(p, was); assert.strictEqual(h(), h0); }
    for (const f of ['toy.test.js', 'free.js']) { fs.writeFileSync(path.join(B, f), 'exports.run = async () => ({});'); assert.strictEqual(h(), h0, f + ' is not part of the study'); }
    fs.writeFileSync(path.join(B, 'report.js'), 'exports.run = () => "";'); assert.notStrictEqual(h(), h0, 'report.js can change what is read, so it is'); fs.rmSync(path.join(B, 'report.js')); fs.rmSync(path.join(B, 'free.js')); assert.strictEqual(h(), h0); fs.writeFileSync(path.join(B, 'spec.js'), SPEC({ version: '2' })); assert.notStrictEqual(h(), h0); fs.writeFileSync(path.join(B, 'spec.js'), SPEC({}));
    const list = CLI.files(CLI.load('toy')).map(f => path.basename(f)); ['helper.js', 'model.js', 'stats.js', 'analyse.js', 'drive.js', 'llm.js', 'cli.js'].forEach(f => assert(list.includes(f), f + ' is not hashed')); reload();
  });
  await t('hash: the branches that use the shared engine have the engine in their hash', () => { const real_ = path.join(__dirname, '../branches'), kids = f => { const seen = {}, w = x => { if (seen[x]) return; seen[x] = 1; (require.cache[x] || { children: [] }).children.forEach(c => w(c.id)); }; w(f); return Object.keys(seen).map(x => path.relative(path.join(__dirname, '../..'), x)); }; ['dictator', 'scoreboard'].forEach(b => { const f = path.join(real_, b, 'model.js'); require(f); assert(kids(f).some(x => /engine\.js$/.test(x)), b + ' does not load engine.js at the start, so the hash misses it'); }); });
  await t('run: nothing is sent without --live, without a budget, for an unregistered model, or for a broken spec', async () => {
    assert(/Nothing was run/.test(await go('run', ['toy'], { model: 'claude-haiku-5-5' }))); await fails(/budget/, 'run', ['toy'], { model: 'claude-haiku-5-5', live: true }); await fails(/not a registered model/, 'run', ['toy'], Object.assign({}, PILOT, { model: 'claude-opus-5-5' }));
    fs.writeFileSync(path.join(B, 'spec.js'), SPEC({ gates: [] })); reload(); await fails(/Fix the spec/, 'run', ['toy'], PILOT); fs.writeFileSync(path.join(B, 'spec.js'), SPEC({})); reload(); assert.strictEqual(calls, 0);
  });
  await t('run: three network failures in a row stop it, and those runs are done again next time', async () => {
    trouble = c => { if (c > 24) throw new Error('HTTP 402: no credit'); }; await fails(/Three calls in a row/, 'run', ['toy'], PILOT); const a = rows('pilot', PILOT.model); assert.strictEqual(a.filter(r => r.outcomes).length, 6); assert.strictEqual(a.filter(r => r.failed === 'transport').length, 3);
    trouble = () => {}; calls = 0; await go('run', ['toy'], PILOT); const b = rows('pilot', PILOT.model); assert.strictEqual(b.filter(r => r.outcomes).length, 16); assert.strictEqual(calls, 10 * 4, 'finished runs must not be paid for twice');
  });
  await t('run: a refusal is a result. It is kept with what came before it, and not repeated', async () => {
    trouble = (c, x) => { if (/Arm b, day 2/.test(x)) throw new Error('The model gave no valid answer 3 times in a row (seat s).'); }; const m = Object.assign({}, PILOT, { model: 'gpt-6-luna' }); await go('run', ['toy'], m); trouble = () => {}; calls = 0; await go('run', ['toy'], m); assert.strictEqual(calls, 0);
    const x = rows('pilot', 'gpt-6-luna').filter(r => r.failed === 'model'); assert.strictEqual(x.length, 8); assert.strictEqual(x[0].partial.length, 2);
    const o = await go('report', ['toy'], {}); assert(/8 where the model gave no valid answer/.test(o), o); assert(/8 {2}gpt-6-luna {2}arm=b/.test(o)); assert(/if every lost run went the worst way/.test(o)); assert(/exploratory, not evidence/.test(o));
  });
  await t('run: a mistake in our own code stops at once', async () => { trouble = () => { throw new TypeError('x is not a function'); }; fs.rmSync(path.join(OUT, 'toy'), { recursive: true }); await fails(/not a function/, 'run', ['toy'], PILOT); trouble = () => {}; fs.rmSync(path.join(OUT, 'toy'), { recursive: true }); });
  const MAIN = m => ({ design: 'main', model: m, budget: '5', live: true });
  await t('main: needs a frozen spec, refuses a changed file, and is called confirmatory only when every registered run is in', async () => {
    await fails(/Freeze the spec first/, 'run', ['toy'], MAIN('claude-haiku-5-5')); await fails(/status: "frozen"/, 'freeze', ['toy']); fs.writeFileSync(path.join(B, 'spec.js'), SPEC({ status: 'frozen' })); reload(); await go('freeze', ['toy']); await go('run', ['toy'], MAIN('claude-haiku-5-5'));
    let o = await go('report', ['toy'], { design: 'main' }); assert(/INCOMPLETE: 16 of 32/.test(o) && !/H1/.test(o), 'a half-finished main run must show no result: ' + o); await go('run', ['toy'], MAIN('gpt-6-luna')); o = await go('report', ['toy'], { design: 'main' }); assert(/Confirmatory: every registered run is in/.test(o), o); assert(/H1 +supported {2}100\.000/.test(o), o);
    // rows of another version are left out
    const f = path.join(OUT, 'toy/main/gpt-6-luna.jsonl'), keep = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, keep.replace(/"hash":"[0-9a-f]+"/g, '"hash":"0000"')); o = await go('report', ['toy'], { design: 'main' }); assert(/INCOMPLETE/.test(o) && /16 runs of another version were left out/.test(o), o); fs.writeFileSync(f, keep);
    // a hypothesis that is edited to fit the data gets no label, and the file is named
    const was = fs.readFileSync(path.join(B, 'spec.js'), 'utf8'); fs.writeFileSync(path.join(B, 'spec.js'), was.replace('"direction":"up"', '"direction":"down"')); reload(); o = await go('report', ['toy'], { design: 'main' }); assert(/NOT CONFIRMATORY: the study changed after it was frozen \(.*spec\.js\)/.test(o) && !/H1/.test(o), o); await fails(/changed after it was frozen: .*spec\.js/, 'run', ['toy'], MAIN('gpt-6-luna'));
    // a new version may not play the same seeds again
    fs.rmSync(path.join(B, 'spec.lock.json')); await fails(/already played seeds 1001/, 'freeze', ['toy']); fs.writeFileSync(path.join(B, 'spec.js'), SPEC({ status: 'frozen', version: '2' }).replace('"seeds":"1001-1008"', '"seeds":"1011-1018"')); reload(); await go('freeze', ['toy']); fs.rmSync(path.join(B, 'spec.lock.json')); fs.writeFileSync(path.join(B, 'spec.js'), was); reload();
  });
  await t('a blocked text counts as a refusal, and an empty account does not', () => { const k = m => CLI.failKind(new Error(m)); assert.strictEqual(k('HTTP 400: {"code":"content_filter"}'), 'model'); assert.strictEqual(k('HTTP 403: input was flagged by moderation'), 'model'); assert.strictEqual(k('HTTP 402: no credit'), 'transport'); assert.strictEqual(k('HTTP 401: bad key'), 'transport'); assert.strictEqual(k('HTTP 400: max_tokens too large'), 'transport'); });
  await t('mock: the closed seeds stay closed', async () => { await fails(/kept closed/, 'mock', ['toy'], { seed: '1003' }); });
  await t('a branch may take a label away or judge its own test, and never turn one finding into another', () => {
    const b = CLI.load('toy'), rows = []; for (let i = 1; i <= 8; i++) ['a', 'b'].forEach(arm => rows.push({ cell: { arm }, seed: i, model: 'm', outcomes: { kept: arm === 'b' ? 50 + i : i } })); const with_ = judge => CLI.judged(Object.assign({}, b, { report: { judge } }), rows, 'main')[0];
    assert.strictEqual(with_(() => ({})).label, 'supported'); assert.strictEqual(with_(() => ({ H1: { label: 'no label: no room to move' } })).label, 'no label: no room to move'); assert.throws(() => with_(() => ({ H1: { label: 'refuted' } })), /tried to change/);
  });
  await t('mock and check show the whole system text, with the answer format a real model gets', async () => { const o = await go('mock', ['toy'], {}); assert(/You run a shop\./.test(o) && /single JSON object/.test(o) && /why you chose this/.test(o) && !/for the record/.test(o), o); });
  fs.rmSync(DIR, { recursive: true }); real(`\n${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
