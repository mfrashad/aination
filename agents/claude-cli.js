/*
 * Claude via the local `claude` CLI (Node only). Paid by the owner's Claude subscription, not API budget.
 *
 *   const CLI = require('./agents/claude-cli.js');
 *   const brain = CLI.create({ model: 'claude-haiku-5-5', maxConcurrent: 4, maxCalls: 400 });
 *   const r = await brain.ask(systemPrompt, userPrompt, { tag: 'kira r3' });
 *   // r = { ok, json, text, usage, costUsd, ms, attempts, error }
 *   brain.stats()   // { calls, ok, invalid, fallbacks, errors, usage:{input,output,cacheRead,cacheWrite}, costUsd, log:[...] }
 *
 * Every call runs:
 *   claude -p --model <model> --tools "" --system-prompt <sheet> --strict-mcp-config --setting-sources ""
 *          --output-format json
 * from a neutral cwd (os.tmpdir()). Without --system-prompt and --setting-sources "" the CLI loads ~145k tokens of
 * default context per call, so both are always passed. The reply's `.result` is parsed as JSON; an invalid reply is
 * retried once with a reminder, then the caller's fallback is used (r.ok = false). A usage-limit / auth error sets
 * brain.stopped = reason and every later ask() returns at once with r.error = 'stopped', so a run can end cleanly
 * and save what it has.
 *
 * NOT AS CLEAN AS THE API. Checked on 23 December 2026 by sending one call to a local server: the CLI puts "You are a Claude agent" in front of the
 * sheet, and adds the working folder, the operating system, the date and the account's email address next to the page. A player can read all of that.
 * None of it is about the village, but it does tell the model that it's an agent on somebody's computer. So this is for pilots. The full runs go
 * through agents/api.js, which sends the sheet and the page and nothing else.
 */
'use strict';
const { spawn } = require('child_process');
const os = require('os');

const LIMIT_RE = /usage limit|rate limit|limit reached|quota|credit balance|out of credits|please run \/login|not logged in|authentication|401|429/i;

function extractJson(text) {
  if (!text) return null;
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  if (s < 0 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e + 1)); } catch (err) { return null; }
}

function runOnce(cfg, system, user) {
  return new Promise(resolve => {
    const args = ['-p', '--model', cfg.model, '--tools', '', '--system-prompt', system,
      '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence', '--effort', cfg.effort, '--output-format', 'json'];
    const env = Object.assign({}, process.env); delete env.CLAUDE_EFFORT;          // the effort is ours, never the one of the session this was started from
    const t0 = Date.now();
    let out = '', err = '', done = false;
    const child = spawn(cfg.bin, args, { cwd: cfg.cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
    const timer = setTimeout(() => { if (!done) { child.kill('SIGKILL'); } }, cfg.timeoutMs);
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('error', e => { done = true; clearTimeout(timer); resolve({ ms: Date.now() - t0, error: 'spawn: ' + e.message }); });
    child.on('close', code => {
      done = true; clearTimeout(timer);
      const ms = Date.now() - t0;
      let j = null;
      try { j = JSON.parse(out); } catch (e) { /* not json */ }
      if (!j) return resolve({ ms, error: 'cli exit ' + code + ': ' + (err || out).slice(0, 300) });
      const usage = j.usage || {};
      const res = {
        ms, text: typeof j.result === 'string' ? j.result : '',
        usage: { input: usage.input_tokens || 0, output: usage.output_tokens || 0, cacheRead: usage.cache_read_input_tokens || 0, cacheWrite: usage.cache_creation_input_tokens || 0,
          thinking: (usage.output_tokens_details && usage.output_tokens_details.thinking_tokens) || 0 },
        costUsd: j.total_cost_usd || 0, isError: !!j.is_error, apiError: j.api_error_status || null, subtype: j.subtype || null
      };
      if (res.isError) res.error = 'cli error: ' + (res.text || res.subtype || '').slice(0, 300);
      resolve(res);
    });
    child.stdin.end(user);
  });
}

function create(opts) {
  const cfg = Object.assign({ model: 'claude-haiku-5-5', bin: 'claude', effort: 'medium', cwd: os.tmpdir(), maxConcurrent: 4, maxCalls: 400, timeoutMs: 120000, retries: 1 }, opts || {});
  const st = { calls: 0, ok: 0, invalid: 0, fallbacks: 0, errors: 0, usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, thinking: 0 }, costUsd: 0, log: [] };
  let active = 0;
  const queue = [];
  const brain = { kind: 'claude-cli', model: cfg.model, stopped: null };

  function acquire() {
    if (active < cfg.maxConcurrent) { active++; return Promise.resolve(); }
    return new Promise(r => queue.push(r));
  }
  function release() { const next = queue.shift(); if (next) next(); else active--; }

  async function call(system, user, tag) {
    if (brain.stopped) return { error: 'stopped' };
    if (st.calls >= cfg.maxCalls) { brain.stopped = 'call cap ' + cfg.maxCalls + ' reached'; return { error: 'stopped' }; }
    st.calls++;
    await acquire();
    let r;
    try { r = await runOnce(cfg, system, user); } finally { release(); }
    if (r.usage) Object.keys(r.usage).forEach(k => { st.usage[k] += r.usage[k]; });
    st.costUsd += r.costUsd || 0;
    st.log.push({ n: st.calls, tag: tag || null, ms: r.ms, usage: r.usage || null, costUsd: r.costUsd || 0, error: r.error || null });
    if (r.error) {
      st.errors++;
      if (LIMIT_RE.test(r.error)) brain.stopped = 'usage limit / auth: ' + r.error.slice(0, 200);
    }
    return r;
  }

  brain.ask = async function (system, user, o) {
    o = o || {};
    let attempts = 0, last = null, prompt = user, usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, thinking: 0 }, cost = 0, ms = 0;
    const raw = [];
    while (attempts <= cfg.retries) {
      attempts++;
      const r = await call(system, prompt, o.tag);
      last = r;
      if (r.usage) Object.keys(usage).forEach(k => { usage[k] += r.usage[k] || 0; });
      cost += r.costUsd || 0; ms += r.ms || 0;
      if (r.error) { raw.push('(error) ' + r.error); if (r.error === 'stopped' || brain.stopped) break; continue; }
      raw.push(r.text);
      const j = extractJson(r.text);
      const valid = j && (!o.validate || o.validate(j));
      if (valid) { st.ok++; return { ok: true, json: j, text: r.text, raw, usage, costUsd: cost, ms, attempts }; }
      st.invalid++;
      prompt = user + '\n\nYour last reply was not valid: ' + JSON.stringify(String(r.text || '').slice(0, 200)) + '. ' + (o.reminder || 'Answer with one JSON object only.');
    }
    st.fallbacks++;
    return { ok: false, json: null, text: last && last.text, raw, usage, costUsd: cost, ms, attempts, error: (last && last.error) || 'invalid reply' };
  };
  brain.stats = () => JSON.parse(JSON.stringify(st));
  brain.describe = () => ({ kind: 'claude-cli', model: cfg.model, maxConcurrent: cfg.maxConcurrent, maxCalls: cfg.maxCalls, retries: cfg.retries, effort: cfg.effort,
    flags: '-p --tools "" --system-prompt <sheet> --strict-mcp-config --setting-sources "" --no-session-persistence --effort <effort> --output-format json', cwd: 'os.tmpdir()' });
  return brain;
}

module.exports = { create, extractJson, LIMIT_RE };
