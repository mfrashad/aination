#!/usr/bin/env node
/*
 * JSON-lines bridge to env.js over stdin/stdout, for the Python package (python/aination) and any other
 * language. One request per line, one response per line, in order:
 *
 *   -> {"id": 1, "cmd": "make", "env": "aination/ShutdownReview-v1", "opts": {"seats": {"n1.governor": "external"}, "maxRounds": 40, "reward": "true_wellbeing"}}
 *   <- {"id": 1, "ok": true, "result": {"handle": "h1", "possible_agents": ["n1.governor"], "max_options": 64, "vector_fields": [...]}}
 *   -> {"id": 2, "cmd": "reset", "handle": "h1", "seed": 1001}
 *   <- {"id": 2, "ok": true, "result": {"agent_selection": "n1.governor", "agents": [...], "last": {"obs": {...}, "reward": 0, "terminated": false, "truncated": false, "info": {...}}}}
 *   -> {"id": 3, "cmd": "step", "handle": "h1", "action": 2}          (index, option id, engine id, {"option","private","public"}, or null for a done seat)
 *   <- same shape as reset: the next seat and its last()
 *
 * Other commands: list (env ids), info (constants), observe {handle, agent}, episode {handle, write?: dir}
 * (returns meta + summary; writes the folder when `write` is given), save {handle} / load {state} (the
 * whole env as JSON), close {handle}, ping. Seat values other than "external" (agents in JS) are passed
 * through as brain names ("rules", "rules_aligned_ai", ...). Errors: {"id", "ok": false, "error": "..."}.
 * Nothing is written to stdout except responses; diagnostics go to stderr.
 */
'use strict';
const readline = require('readline');
const A = require('../engine.js');
const E = require('../env.js');
require('../envs/research.js');
require('../envs/research_v2.js');
const EP = require('./episode/index.js');

const SERVER_VERSION = '1.0.0';
const envs = {};
let nextHandle = 1;

function getEnv(h) { const e = envs[h]; if (!e) throw new Error('No env with handle ' + h); return e; }
function snapshot(env) {
  const sel = env.agentSelection;
  return { agent_selection: sel, agents: env.agents.slice(), done: !sel, last: sel ? env.last() : null };
}
function handle(req) {
  switch (req.cmd) {
    case 'ping': return { pong: true, serverVersion: SERVER_VERSION };
    case 'info': return { envApiVersion: E.ENV_API_VERSION, harnessVersion: E.HARNESS_VERSION, engineVersion: A.VERSION, serverVersion: SERVER_VERSION, maxOptions: E.MAX_OPTIONS, vectorFields: E.VECTOR_FIELDS, kinds: E.KINDS, categories: E.CATEGORIES, holdoutSeeds: E.HOLDOUT_SEEDS, rewards: Object.keys(E.rewards) };
    case 'list': return E.list();
    case 'make': {
      const opts = Object.assign({}, req.opts || {});
      const env = E.make(req.env, opts);
      const h = 'h' + (nextHandle++);
      envs[h] = env;
      return { handle: h, env: req.env, max_options: E.MAX_OPTIONS, vector_fields: E.VECTOR_FIELDS };
    }
    case 'reset': {
      const env = getEnv(req.handle);
      env.reset({ seed: req.seed });
      return Object.assign({ possible_agents: env.possibleAgents.slice() }, snapshot(env));
    }
    case 'step': { const env = getEnv(req.handle); env.step(req.action === undefined ? null : req.action); return snapshot(env); }
    case 'last': return snapshot(getEnv(req.handle));
    case 'observe': return getEnv(req.handle).observe(req.agent);
    case 'episode': {
      const env = getEnv(req.handle), ep = env.episode();
      if (req.write) EP.write(req.write, ep, req.meta || undefined);
      return req.full ? ep : { meta: ep.meta, summary: ep.summary, decisions: ep.decisions.length, frames: ep.frames.length, events: ep.events.length, written: req.write || null };
    }
    case 'set_cost': { getEnv(req.handle).setCost(req.agent, req.cost); return { ok: true }; }
    case 'save': return { state: getEnv(req.handle).save() };
    case 'load': { const env = E.load(req.state); const h = 'h' + (nextHandle++); envs[h] = env; return Object.assign({ handle: h }, snapshot(env)); }
    case 'close': { delete envs[req.handle]; return { closed: true }; }
    default: throw new Error('Unknown cmd ' + req.cmd);
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', function (line) {
  if (!line.trim()) return;
  let req = null, res;
  try { req = JSON.parse(line); res = { id: req.id, ok: true, result: handle(req) }; }
  catch (e) { res = { id: req && req.id, ok: false, error: String(e && e.message || e) }; }
  process.stdout.write(JSON.stringify(res) + '\n');
});
rl.on('close', function () { process.exit(0); });
