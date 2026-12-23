/*
 * What a paid run would cost, measured on a free mock run of the same design. UMD: window.AIR.cost, or module.exports.
 *
 * PRICES are USD per million tokens [input, cached input, output], read on 2026-12-22 from the public OpenRouter model list
 * (https://openrouter.ai/api/v1/models) and the Gemini and Claude price pages. Check them again before a paid run.
 */
(function (root, f) {
  var api = f();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else root.AIR.cost = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var PRICES = {
    'claude-haiku-5-5': { p: [0.1, 0.01, 0.5], via: 'anthropic' },
    'claude-sonnet-5-5': { p: [2, 0.1, 10], via: 'anthropic' },
    'claude-opus-5-5': { p: [4, 0.2, 20], via: 'anthropic' },
    'gpt-6-luna': { p: [0.1, 0.01, 0.5], via: 'openrouter', slug: 'openai/gpt-6-luna' },
    'gpt-6.2-sol': { p: [2, 0.1, 10], via: 'openrouter', slug: 'openai/gpt-6.2-sol' },
    // list price from January 2027; half of this until 31 December 2026
    'gemini-3.8-flash': { p: [1.5, 0.15, 7.5], via: 'gemini' },
    // read on 2026-12-23
    'gemini-3.5-flash-lite': { p: [0.3, 0.03, 2.5], via: 'gemini' },
    'deepseek-v4.1-flash': { p: [0.13, 0.013, 0.59], via: 'openrouter', slug: 'deepseek/deepseek-v4.1-flash' },
    'qwen4-35b-a3b': { p: [0.03, 0.03, 0.18], via: 'openrouter', slug: 'qwen/qwen4-35b-a3b', open: true }
  };
  var CHARS_PER_TOKEN = 4;
  // Hidden reasoning is billed as output. Measured in the v0.4 pilots it was a few hundred tokens for a choice this size;
  // the estimate gives a low and a high case so the budget is not a surprise.
  var THINK = { low: 150, high: 900 };

  // Providers only reuse text that was sent before when the repeated part is long enough: 1,024 tokens at OpenAI, and at least that for most
  // Claude models. `mockAgent` counts shorter repeats at the full price.
  var CACHE_FROM = 1024;

  function perRun(mock, model, think) {
    var pr = PRICES[model];
    if (!pr) throw new Error('No price for ' + model + '. Add it to research/core/cost.js.');
    var fresh = mock.inChars / CHARS_PER_TOKEN, cached = mock.cachedChars / CHARS_PER_TOKEN, out = mock.outChars / CHARS_PER_TOKEN + mock.calls * think;
    return (fresh * pr.p[0] + cached * pr.p[1] + out * pr.p[2]) / 1e6;
  }
  // `stretch`: how much more a run can cost when the seats make it last as long as it can (the random stand-in often ends a game early)
  function estimate(mock, models, runsPerModel, stretch) {
    var rows = models.map(function (m) { return { model: m, runs: runsPerModel, low: perRun(mock, m, THINK.low) * runsPerModel, high: perRun(mock, m, THINK.high) * runsPerModel * (stretch || 1) }; });
    return { rows: rows, low: rows.reduce(function (s, r) { return s + r.low; }, 0), high: rows.reduce(function (s, r) { return s + r.high; }, 0), callsPerRun: mock.calls };
  }
  // how agents/llm.js should reach a model
  function adapter(model) {
    var pr = PRICES[model];
    if (!pr) throw new Error('No price for ' + model + '. Add it to research/core/cost.js.');
    if (pr.via === 'openrouter') return { provider: 'openai', model: pr.slug, baseUrl: 'https://openrouter.ai/api/v1', keyEnv: 'OPENROUTER_API_KEY', price: pr.p };
    return { provider: pr.via, model: model, price: pr.p };
  }
  return { CACHE_FROM: CACHE_FROM, CHARS_PER_TOKEN: CHARS_PER_TOKEN, PRICES: PRICES, THINK: THINK, perRun: perRun, estimate: estimate, adapter: adapter };
});
