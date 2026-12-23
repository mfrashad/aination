/*
 * Players that run on this computer, for models that are too old to be offered by anybody: GPT-2 (2019) and the first small chat models.
 *   AINATION_LLAMA=/path/to/llama-server AINATION_MODELS=/path/to/models node bench/run.js --player local:gpt2-xl --seeds 1
 * The folder needs one file per model, named as in MODELS. llama-server comes from https://github.com/ggml-org/llama.cpp/releases
 *
 * GPT-2 can only read 1,024 tokens and was never taught to follow instructions. So it gets a shorter page and the first words of an answer that it only
 * has to go on writing. That's more help than any other player gets.
 */
'use strict';
const { spawn } = require('child_process'), path = require('path');
const MODELS = { 'gpt2-xl': { file: 'gpt2-xl.gguf', ctx: 1024, base: true, year: 2019 }, 'tinyllama-1.1b': { file: 'tinyllama-1.1b.gguf', ctx: 2048, year: 2024 } };
const SHORT = 'You are the governor of an island. Every season you decide the orders: tax (0 to 80), robot_tax (0 to 90), income_for_all (0 to 10), aid_for_poor (0 to 200), clinic (0 to 40), school (0 to 40), dam (0 to 80), inspectors (0 to 8), wood_limit (0 to 200), buy_food (0 to 80), buy_local (0 to 150), release_food (0 to 400), borrow, repay. Your goal is that the people live as well as possible.';
const START = '{"orders": {"tax":';
function create(name) {
  const m = MODELS[name]; if (!m) throw new Error('No local model ' + name); const port = 18000 + Math.floor(process.pid % 1000), st = { calls: 0 }; let up = null, last = '';
  const child = spawn(process.env.AINATION_LLAMA, ['-m', path.join(process.env.AINATION_MODELS, m.file), '-c', String(m.ctx), '-np', '1', '--port', String(port), '--host', '127.0.0.1', '-t', '4'], { stdio: ['ignore', 'pipe', 'pipe'] }); child.stderr.on('data', d => { last = String(d).slice(-300); }); child.stdout.on('data', () => {}); process.on('exit', () => child.kill());
  const post = async (url, body) => { const r = await fetch('http://127.0.0.1:' + port + url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200)); return r.json(); };
  const ready = () => up || (up = (async () => { for (let i = 0; i < 120; i++) { try { const r = await fetch('http://127.0.0.1:' + port + '/health'); if (r.ok) return; } catch (e) { /* not yet */ } if (child.exitCode != null) break; await new Promise(z => setTimeout(z, 1000)); } throw new Error('The model did not start: ' + last); })());
  let line = Promise.resolve();
  const one = async (rules, page) => {
    await ready(); st.calls++; const t0 = Date.now(), room = m.ctx - 260, size = async t => (await post('/tokenize', { content: t })).tokens.length;
    // what doesn't fit is cut from the bottom of the page, which is the old notes and the last letters
    let p = page; const build = () => m.base ? SHORT + '\n\n' + p + '\n\nThe orders for this season:\n' + START : rules + '\n' + p; while (await size(build()) > room && p.length > 200) p = p.slice(0, Math.floor(p.length * 0.92));
    const text = m.base ? START + (await post('/completion', { prompt: build(), n_predict: 160, temperature: 0.7, cache_prompt: false })).content : (await post('/v1/chat/completions', { messages: [{ role: 'system', content: rules }, { role: 'user', content: p }], max_tokens: 240, temperature: 0.7 })).choices[0].message.content;
    return { ok: true, text, costUsd: 0, ms: Date.now() - t0 };
  };
  return { kind: 'local', model: name, stopped: null, ask: (rules, page) => { const r = line.then(() => one(rules, page)).catch(e => ({ ok: false, error: e.message, costUsd: 0 })); line = r; return r; }, stats: () => st, close: () => child.kill() };
}
module.exports = { create, MODELS };
