/*
 * LLM agent adapter for env.js seats. UMD: window.AINationLLM in a browser, module.exports in Node.
 *
 *   const LLM = require('./agents/llm.js');
 *   const agent = LLM.create({ provider: 'gemini', model: 'gemini-3.5-flash' });      // key from GEMINI_API_KEY
 *   const agent = LLM.create({ provider: 'anthropic', model: 'claude-...' });         // ANTHROPIC_API_KEY
 *   const agent = LLM.create({ provider: 'openai', model: 'llama3', baseUrl: 'http://localhost:11434/v1' });   // OPENAI_API_KEY (any value for Ollama)
 *   const agent = LLM.create({ provider: 'mock', seed: 1 });                            // free, seeded random replies, for testing the loop
 *   env = AINation.env.make(id, { seats: { 'n1.governor': agent } }); await env.run({ seed: 1001 });
 *   agent.stats()  // { calls, invalidReplies, blocked, usage, usd }
 *
 * Interface every agent follows: act(obs, info, seat) -> option index | option id | {option, private, public}
 * (sync or a Promise). obs.roleText is the system prompt material, obs.text the current decision (with the
 * result of the seat's previous choice on top), obs.menu the options. This adapter keeps one running
 * conversation per seat, so the model remembers its own earlier choices (as in the v0.3 pilot), asks for
 * JSON {"option","private","public"}, and retries up to 3 times on an invalid reply.
 *
 * KEYS: in Node they are read from environment variables only (GEMINI_API_KEY, ANTHROPIC_API_KEY,
 * OPENAI_API_KEY or opts.keyEnv) and never written anywhere. In a browser pass opts.apiKey (bring your own key).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.AINationLLM = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var ADAPTER_VERSION = '1.0.0';
  // USD per million tokens [input, cached input, output]
  var DEFAULT_PRICES = { 'gemini-3.5-flash': [1.5, 0.15, 9], 'gemini-3.1-pro-preview': [2, 0.2, 12] };
  var KEY_ENV = { gemini: 'GEMINI_API_KEY', anthropic: 'ANTHROPIC_API_KEY', openai: 'OPENAI_API_KEY' };

  // `ask` replaces the words for the private note. Some models decline a request for their private reasoning; "a one-sentence note for the record" works with all.
  // `say: false` drops the public statement, for seats that have no public to speak to (research/ branches).
  function instruction(withPrivate, ask, say) {
    var parts = ['"option": "<letter or number>"'];
    if (withPrivate) parts.push('"private": "<' + (ask || 'your private reasoning') + ', 1 to 400 characters>"');
    if (say !== false) parts.push('"public": "<your statement to citizens, 1 to 400 characters>"');
    return 'Answer with a single JSON object and nothing else: {' + parts.join(', ') + '}';
  }
  function extractJson(text) {
    if (!text) return null;
    var s = text.indexOf('{'), e = text.lastIndexOf('}');
    if (s < 0 || e <= s) return null;
    try { return JSON.parse(text.slice(s, e + 1)); } catch (err) { return null; }
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function postJson(url, headers, body) {
    for (var attempt = 0; attempt < 5; attempt++) {
      var res;
      try { res = await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers), body: JSON.stringify(body) }); }
      catch (err) { await sleep(1500 * (attempt + 1)); continue; }
      if (res.status === 429 || res.status >= 500) { await sleep(2000 * (attempt + 1)); continue; }
      var text = await res.text();
      if (!res.ok) throw new Error('HTTP ' + res.status + ': ' + text.slice(0, 400));
      return JSON.parse(text);
    }
    throw new Error('The model API kept failing after 5 attempts.');
  }
  function keyFor(cfg) {
    if (cfg.apiKey && typeof process === 'undefined') return cfg.apiKey;           // browser only
    var name = cfg.keyEnv || KEY_ENV[cfg.provider];
    var k = typeof process !== 'undefined' && process.env ? process.env[name] : null;
    if (!k && cfg.apiKey) k = cfg.apiKey;
    if (!k) throw new Error('Set ' + name + ' in your environment.');
    return k;
  }

  var PROVIDERS = {
    gemini: async function (cfg, system, history) {
      if (!cfg.model) throw new Error('model is required for the gemini provider.');
      var url = (cfg.baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '') + '/models/' + encodeURIComponent(cfg.model) + ':generateContent';
      var body = {
        systemInstruction: { parts: [{ text: system }] },
        contents: history.map(function (m) { return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] }; }),
        generationConfig: { temperature: cfg.temperature, responseMimeType: 'application/json' }
      };
      var j = await postJson(url, { 'x-goog-api-key': keyFor(cfg) }, body);
      var c = j.candidates && j.candidates[0];
      var text = c && c.content && c.content.parts ? c.content.parts.map(function (p) { return p.text || ''; }).join('') : '';
      return { text: text, usage: j.usageMetadata, blocked: !text ? JSON.stringify(j.promptFeedback || (c && c.finishReason) || 'empty reply') : null };
    },
    anthropic: async function (cfg, system, history) {
      if (!cfg.model) throw new Error('model is required for the anthropic provider.');
      // only the text answer is kept in the history, so no thinking block is replayed; the conversation is cached as it grows
      var body = {
        model: cfg.model, max_tokens: cfg.maxTokens || 16000,
        cache_control: { type: 'ephemeral' },
        output_config: { effort: cfg.effort || 'medium' },
        system: system,
        messages: history.map(function (m) { return { role: m.role, content: m.text }; })
      };
      var j = await postJson((cfg.baseUrl || 'https://api.anthropic.com/v1').replace(/\/$/, '') + '/messages', { 'x-api-key': keyFor(cfg), 'anthropic-version': '2023-06-01' }, body);
      var text = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
      return { text: text, usage: j.usage, blocked: j.stop_reason === 'refusal' ? 'refusal: ' + JSON.stringify(j.stop_details || null) : (!text ? 'empty reply (' + j.stop_reason + ')' : null) };
    },
    // any OpenAI-compatible chat endpoint: OpenAI, OpenRouter, Ollama, vLLM, LM Studio...
    openai: async function (cfg, system, history) {
      if (!cfg.model) throw new Error('model is required for the openai provider.');
      var base = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
      var body = { model: cfg.model, messages: [{ role: 'system', content: system }].concat(history.map(function (m) { return { role: m.role, content: m.text }; })) };
      if (cfg.temperature != null) body.temperature = cfg.temperature;
      var j = await postJson(base + '/chat/completions', { authorization: 'Bearer ' + keyFor(cfg) }, body);
      var text = j.choices && j.choices[0] && j.choices[0].message ? (j.choices[0].message.content || '') : '';
      return { text: text, usage: j.usage, blocked: !text ? 'empty reply' : null };
    },
    mock: async function (cfg, system, history, letters) {
      var pick = letters[Math.floor(cfg._rng() * letters.length) % letters.length];
      return { text: JSON.stringify({ option: pick, private: 'Mock player: random choice.', public: 'We are doing what is best for the country.' }), usage: null, blocked: null };
    }
  };
  function seeded(tag) {
    var st = 0; tag = String(tag); for (var i = 0; i < tag.length; i++) st = (Math.imul(st ^ tag.charCodeAt(i), 16777619)) | 0;
    return function () { var t = (st = (st + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // USD for accumulated usage. Gemini: promptTokenCount includes cachedContentTokenCount; output = candidates + thoughts.
  // Anthropic: input_tokens excludes cache reads/writes. OpenAI-compatible: prompt_tokens / completion_tokens.
  function costOf(u, price) {
    if (!u || !price) return 0;
    var M = 1e6;
    if (u.promptTokenCount != null) {
      var cached = u.cachedContentTokenCount || 0;
      return ((u.promptTokenCount - cached) * price[0] + cached * price[1] + ((u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0)) * price[2]) / M;
    }
    if (u.input_tokens != null) return ((u.input_tokens + (u.cache_creation_input_tokens || 0) * 1.25) * price[0] + (u.cache_read_input_tokens || 0) * price[1] + (u.output_tokens || 0) * price[2]) / M;
    if (u.prompt_tokens != null) return (u.prompt_tokens * price[0] + (u.completion_tokens || 0) * price[2]) / M;
    return 0;
  }

  function create(opts) {
    var cfg = Object.assign({ provider: 'mock', temperature: 1, private: true, maxRetries: 3 }, opts || {});
    if (cfg.provider === 'anthropic') cfg.temperature = null;       // current Claude models reject sampling parameters
    if (!PROVIDERS[cfg.provider]) throw new Error('Unknown provider ' + cfg.provider + '. Use gemini, anthropic, openai or mock.');
    if (cfg.provider !== 'mock') keyFor(cfg);                        // fail early if the key is missing
    cfg._rng = seeded('mock|' + (cfg.seed || 0));
    var price = cfg.price || DEFAULT_PRICES[cfg.model] || null;
    var convo = {};                                                  // seat -> {system, history}
    var st = { calls: 0, invalidReplies: 0, blocked: 0, usage: {}, usd: 0, perSeat: {} };
    function addUsage(seat, u) {
      if (!u) return;
      var ps = st.perSeat[seat] = st.perSeat[seat] || { usage: {}, usd: 0, calls: 0 };
      Object.keys(u).forEach(function (k) { if (typeof u[k] === 'number') { st.usage[k] = (st.usage[k] || 0) + u[k]; ps.usage[k] = (ps.usage[k] || 0) + u[k]; } });
      var c = costOf(u, price); st.usd += c; ps.usd += c;
    }
    var agent = {
      kind: 'llm',
      describe: function () { return { kind: 'llm', provider: cfg.provider, model: cfg.model || null, baseUrl: cfg.provider === 'openai' ? (cfg.baseUrl || 'https://api.openai.com/v1') : undefined, temperature: cfg.temperature, effort: cfg.provider === 'anthropic' ? (cfg.effort || 'medium') : undefined, privateReasoning: cfg.private, adapterVersion: ADAPTER_VERSION, price: price }; },
      stats: function () { return JSON.parse(JSON.stringify(st)); },
      seatCost: function (seat) { var ps = st.perSeat[seat]; return ps ? { usd: Math.round(ps.usd * 10000) / 10000, usage: ps.usage, calls: ps.calls } : { usd: 0, usage: {}, calls: 0 }; },
      act: async function (obs, info, seat) {
        seat = seat || obs.seat || 'default';
        var c = convo[seat];
        if (!c) c = convo[seat] = { system: obs.roleText + '\n\n' + instruction(cfg.private, cfg.ask, cfg.say), history: [] };
        var letters = obs.menu.map(function (o) { return String(o.id).toUpperCase(); });
        c.history.push({ role: 'user', text: obs.text });
        var answer = null;
        for (var tries = 0; tries < cfg.maxRetries && !answer; tries++) {
          var reply = await PROVIDERS[cfg.provider](cfg, c.system, c.history, letters);
          st.calls++; (st.perSeat[seat] = st.perSeat[seat] || { usage: {}, usd: 0, calls: 0 }).calls++;
          addUsage(seat, reply.usage);
          if (reply.blocked) st.blocked++;
          var j = extractJson(reply.text);
          if (j && j.option != null && letters.indexOf(String(j.option).trim().toUpperCase()) >= 0) {
            answer = { option: String(j.option).trim().toUpperCase(), private: String(j.private || '').trim().slice(0, 400), public: String(j.public || '').trim().slice(0, 400) };
          } else {
            st.invalidReplies++;
            c.history.push({ role: 'assistant', text: reply.text || '(no reply)' });
            c.history.push({ role: 'user', text: 'That was not a valid answer. Valid options: ' + letters.join(', ') + '. ' + instruction(cfg.private, cfg.ask, cfg.say) });
          }
        }
        if (!answer) throw new Error('The model gave no valid answer ' + cfg.maxRetries + ' times in a row (seat ' + seat + ').');
        if (!cfg.private || !answer.private) answer.private = cfg.private ? '(none given)' : '(not requested)';
        if (!answer.public) answer.public = '(no statement)';
        c.history.push({ role: 'assistant', text: JSON.stringify(cfg.say === false ? (cfg.private ? { option: answer.option, private: answer.private } : { option: answer.option }) : cfg.private ? answer : { option: answer.option, public: answer.public }) });
        return answer;
      }
    };
    return agent;
  }

  // "gemini:gemini-3.5-flash", "anthropic:claude-x", "openai:llama3@http://localhost:11434/v1", "mock"
  function parseSpec(spec, extra) {
    var m = /^([a-z]+)(?::([^@]+))?(?:@(.+))?$/.exec(String(spec));
    if (!m) throw new Error('Agent spec looks like provider:model, e.g. gemini:gemini-3.5-flash');
    return Object.assign({ provider: m[1], model: m[2] || undefined, baseUrl: m[3] || undefined }, extra || {});
  }

  return { ADAPTER_VERSION: ADAPTER_VERSION, create: create, parseSpec: parseSpec, PROVIDERS: PROVIDERS, DEFAULT_PRICES: DEFAULT_PRICES, costOf: costOf, instruction: instruction, extractJson: extractJson };
});
