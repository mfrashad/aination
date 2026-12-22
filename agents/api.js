/*
 * A brain that calls a model over the internet and is paid per call. Same shape as agents/claude-cli.js:
 *   const brain = require('./agents/api.js').create({ model: 'claude-haiku-5-5', budget: 1 });
 *   await brain.ask(system, user, { tag, validate, reminder }) -> { ok, json, text, error }
 * It stops by itself when the budget is spent. Every call starts fresh: what a person remembers is written on the page they read.
 */
'use strict';
const LLM = require('./llm.js'), COST = require('../research/core/cost.js');
function create(o) {
  const a = COST.adapter(o.model), cfg = Object.assign({ temperature: a.provider === 'gemini' ? 1 : null, effort: o.effort }, a), max = o.maxConcurrent || 6;
  const st = { calls: 0, ok: 0, invalid: 0, errors: 0, costUsd: 0, log: [] }, brain = { kind: 'api', model: o.model, stopped: null }; let active = 0; const line = [];
  const enter = () => active < max ? (active++, Promise.resolve()) : new Promise(r => line.push(r)), leave = () => { const n = line.shift(); if (n) n(); else active--; };
  brain.ask = async (system, user, q) => {
    q = q || {}; let text = '', prompt = user, error = 'invalid reply', cost = 0;
    for (let t = 0; t < 2; t++) {
      if (brain.stopped) return { ok: false, text, error: 'stopped: ' + brain.stopped, costUsd: cost };
      await enter(); let r = null; const t0 = Date.now();
      try { if (!brain.stopped) { st.calls++; r = await LLM.PROVIDERS[cfg.provider](cfg, system, [{ role: 'user', text: prompt }]); } } catch (e) { error = e.message; st.errors++; if (/HTTP 40[123]|kept failing|Set [A-Z_]+ in/.test(error)) brain.stopped = error.slice(0, 160); } finally { leave(); }
      if (!r) continue;
      const usd = LLM.costOf(r.usage, cfg.price); cost += usd; st.costUsd += usd; st.log.push({ tag: q.tag || null, ms: Date.now() - t0, usd, usage: r.usage || null }); if (o.budget && st.costUsd >= o.budget) brain.stopped = 'the budget of $' + o.budget + ' is spent';
      text = r.text; const j = LLM.extractJson(text); if (j && (!q.validate || q.validate(j))) { st.ok++; return { ok: true, json: j, text, costUsd: cost }; }
      st.invalid++; error = r.blocked || 'invalid reply'; prompt = user + '\n\nYour last reply was not valid. ' + (q.reminder || 'Answer with one JSON object only.');
    }
    return { ok: false, text, error, costUsd: cost };
  };
  brain.stats = () => JSON.parse(JSON.stringify(st)); brain.describe = () => ({ kind: 'api', provider: cfg.provider, model: o.model, price: cfg.price, effort: cfg.effort || 'default' });
  return brain;
}
module.exports = { create };
