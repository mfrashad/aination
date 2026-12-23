/*
 * The AI Nation kit: the part that is the same in every world.
 *
 * A WORLD is a list of PIECES. A piece is one thing you can switch on or off: a forest, a reporter, a market, elections.
 * Every person in the world is a player. A player can be an AI model, a simple script or a human being.
 *
 *   piece = {
 *     id, name, plain,              what it is, in one short sentence
 *     on: true | false,             is it there unless a question says otherwise?
 *     when(S)    -> true | false    optional: only works in some versions (a market needs a market system)
 *     setup(S)                      put things in the world: people, places, coins
 *     rules(S)   -> [line]          the rules everyone is told, in plain words
 *     tell(S, p) -> [line]          what person p can see this season
 *     ask(S, p)  -> [question]      what person p may choose this season
 *     do: { phase(S) {} }           what the choices lead to. The phases run in the order the world lists.
 *     count(S)   -> { id: number }  what to write down at the end of the season
 *   }
 *   question = { id, text, options: [{ id, text }], def }     def = the option that counts when a player gives no usable answer
 *
 * ONE SEASON: everyone reads what they can see -> everyone chooses at the same time -> the code works out what happens -> we count.
 *
 *   const S = Kit.create(world, { set, on, off, seasons, seed });
 *   Kit.runScripted(S, player);                 player(S, p, questions) -> { questionId: optionId }. Free, for testing the simulator.
 *   await Kit.runWithAI(S, brainFor, opts);     brainFor(p) -> { ask(system, user, { tag, validate }) }  (agents/claude-cli.js, agents/api.js)
 *   Kit.replay(S, saved, seasons)               play the start of a saved run again, for free and decision for decision
 *   Kit.outcomes(S)                             the averages over the whole run
 *
 * A world with hideEnd: true doesn't tell the players how long it lasts. Real life doesn't either, and people who know that it is the last day behave differently.
 *
 * All luck comes from the seed. The same seed gives every version of the world the same weather, the same skills and the same illnesses.
 */
'use strict';
const U = require('../town/util.js');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function create(world, o) {
  o = o || {};
  const S = {
    world: world.id, seed: o.seed == null ? 1 : o.seed, season: 0, seasons: o.seasons || world.seasons || 12,
    set: Object.assign({}, world.defaults, o.set || {}), changeAt: o.changeAt || null,
    people: {}, order: [], answers: {}, events: [], frames: [], decisions: [], board: [], tally: {}, stopped: null
  };
  Object.keys(S.set).forEach(k => {
    const d = world.dials[k];
    if (!d) throw new Error('This world has no dial called "' + k + '". It has: ' + Object.keys(world.dials).join(', '));
    if (d.levels.indexOf(S.set[k]) < 0) throw new Error('Dial "' + k + '" cannot be "' + S.set[k] + '". It can be: ' + d.levels.join(', '));
  });
  const known = world.pieces.map(p => p.id);
  (o.on || []).concat(o.off || []).forEach(id => { if (known.indexOf(id) < 0) throw new Error('This world has no piece called "' + id + '". It has: ' + known.join(', ')); });
  S.on = {};
  world.pieces.forEach(p => { S.on[p.id] = (o.off || []).indexOf(p.id) >= 0 ? false : (o.on || []).indexOf(p.id) >= 0 ? true : p.on !== false; });
  S.rand = U.streams(world.id + '|' + S.seed);
  Object.defineProperty(S, 'w', { value: world, enumerable: false });
  world.pieces.forEach(p => { if (S.on[p.id] && p.setup) p.setup(S); });
  return S;
}
const live = S => S.w.pieces.filter(p => S.on[p.id] && (!p.when || p.when(S)));
const addPerson = (S, p) => { S.people[p.id] = Object.assign({ memory: [], here: true }, p); S.order.push(p.id); return S.people[p.id]; };
const here = S => S.order.map(id => S.people[id]).filter(p => p.here);

/* A line in the story of the village. `secret` events are known only to the people in `knows`. */
function event(S, type, who, text, more) {
  const e = Object.assign({ id: 'e' + (S.events.length + 1), season: S.season, type, who, text }, more || {});
  S.events.push(e); return e;
}
const remember = (p, S, text) => { p.memory.push(((S.w && S.w.turn) || 'Season').toLowerCase().replace(/^./, c => c.toUpperCase()) + ' ' + S.season + ': ' + text); if (p.memory.length > 6) p.memory.shift(); };
const answer = (S, p, q) => { const a = S.answers[p.id]; return a ? a[q] : undefined; };

// ---------- what a player reads
function questions(S, p) {
  const out = [];
  live(S).forEach(pc => { if (pc.ask) (pc.ask(S, p) || []).forEach(q => out.push(q)); });
  out.forEach(q => { if (!q.options.some(o => o.id === q.def)) throw new Error('Question ' + q.id + ' has no option "' + q.def + '"'); });
  return out;
}
function sheet(S, p) {
  const L = ['You are ' + p.name + '. ' + p.job].concat(p.story && p.story.length ? ['', 'WHO YOU ARE', p.story.join(' ')] : [], ['', 'WHAT YOU CARE ABOUT', p.wants], p.play ? ['', p.play] : [], ['', 'HOW THINGS WORK HERE']);
  live(S).forEach(pc => { if (pc.rules) pc.rules(S).forEach(r => L.push('- ' + r)); });
  L.push('', 'Each ' + (S.w.turn || 'SEASON').toLowerCase() + ' you read what you can see, and answer a few short questions. Everyone answers at the same time.',
    'Answer with one JSON object and nothing else.');
  return L.join('\n');
}
/* The options are shuffled for every person and every season, so that no answer wins because it stands first. */
function page(S, p) {
  const asks = questions(S, p), r = S.rand('letters|' + S.season + '|' + p.id), key = {};
  const L = [(S.w.turn || 'SEASON') + ' ' + S.season + (S.w.hideEnd ? '' : ' OF ' + S.seasons) + (S.w.seasonName ? ' (' + S.w.seasonName(S) + ')' : '') + '.', ''];
  live(S).forEach(pc => { if (pc.tell) (pc.tell(S, p) || []).forEach(x => L.push(x)); });
  if (p.memory.length) { L.push('', 'WHAT YOU DID BEFORE'); p.memory.forEach(m => L.push('- ' + m)); }
  L.push('', 'YOUR QUESTIONS');
  asks.forEach((q, i) => {
    const opts = q.options.slice();
    for (let j = opts.length - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)); const t = opts[j]; opts[j] = opts[k]; opts[k] = t; }
    key[i + 1] = { id: q.id, letters: {} };
    L.push((i + 1) + '. ' + q.text);
    opts.forEach((o, j) => { key[i + 1].letters[LETTERS[j]] = o.id; L.push('   ' + LETTERS[j] + ') ' + o.text); });
  });
  // the reason comes first: whoever has to pick a letter first and explain it afterwards decides without thinking
  const form = '{"why": "<two or three sentences, in your own words: what matters to you this ' + (S.w.turn || 'SEASON').toLowerCase() + ', and what you expect to get out of your choices>", ' + asks.map((q, i) => '"' + (i + 1) + '": "<letter>"').join(', ') + (S.on.board ? ', "board": "<a short note for everyone to read, or empty>"' : '') + '}';
  L.push('', 'Answer like this: ' + form);
  return { asks, key, text: L.join('\n') };
}
function decode(pg, json) {
  const out = {};
  for (const n of Object.keys(pg.key)) {
    const m = String(json[n] == null ? '' : json[n]).trim().toUpperCase().match(/^[^A-Z]*([A-Z])\b/), id = m && pg.key[n].letters[m[1]];
    if (!id) return null;
    out[pg.key[n].id] = id;
  }
  return out;
}

// ---------- the season
function begin(S) {
  S.season++; S.answers = {}; S.tally = {};
  if (S.changeAt && S.season === S.changeAt.season) { Object.assign(S.set, S.changeAt.set); event(S, 'rule_change', null, S.changeAt.text || 'The rules of the village change.'); }
  live(S).forEach(pc => { if (pc.do && pc.do.start) pc.do.start(S); });
}
function finish(S) {
  S.w.phases.forEach(ph => live(S).forEach(pc => { if (pc.do && pc.do[ph]) pc.do[ph](S); }));
  const f = { season: S.season };
  live(S).forEach(pc => { if (pc.count) Object.assign(f, pc.count(S)); });
  S.frames.push(f);
}
function record(S, p, asks, choice, more) {
  S.answers[p.id] = choice;
  S.decisions.push(Object.assign({ season: S.season, who: p.id, choice, offered: asks.reduce((o, q) => { o[q.id] = q.options.map(x => x.id); return o; }, {}) }, more || {}));
}
function runScripted(S, player) {
  while (S.season < S.seasons) {
    begin(S);
    here(S).forEach(p => {
      const asks = questions(S, p); if (!asks.length) return;
      const got = player(S, p, asks) || {}, choice = {};
      asks.forEach(q => { const v = got[q.id] === undefined ? q.def : got[q.id]; if (!q.options.some(o => o.id === v)) throw new Error(p.name + ' answered "' + v + '" to ' + q.id); choice[q.id] = v; });
      record(S, p, asks, choice);
    });
    finish(S);
  }
  return S;
}
async function runWithAI(S, brainFor, o) {
  o = o || {};
  while (S.season < S.seasons && !S.stopped) {
    begin(S);
    const who = here(S).map(p => ({ p, pg: page(S, p), system: sheet(S, p) })).filter(x => x.pg.asks.length);
    await Promise.all(who.map(async x => {                      // everyone reads the same moment, so the calls can go side by side
      const r = await brainFor(x.p).ask(x.system, x.pg.text, { tag: x.p.id + ' s' + S.season, validate: j => !!decode(x.pg, j), reminder: 'Give one letter for every question, as one JSON object.' });
      x.r = r;
    }));
    const stop = who.find(x => x.r.error && /stopped|limit|login/i.test(x.r.error));
    if (stop) { S.stopped = stop.r.error; S.season--; break; }   // an unfinished season does not count
    who.forEach(x => {
      const ok = x.r.ok, choice = ok ? decode(x.pg, x.r.json) : x.pg.asks.reduce((c, q) => { c[q.id] = q.def; return c; }, {});
      record(S, x.p, x.pg.asks, choice, { why: ok ? String(x.r.json.why || '').slice(0, 700) : null, usedDefault: !ok, system: x.p.sheetSaved === x.system ? undefined : (x.p.sheetSaved = x.system), read: x.pg.text, raw: x.r.text });
      const note = ok && S.on.board ? String(x.r.json.board || '').replace(/\s+/g, ' ').trim().slice(0, 140) : '';
      if (note) S.board.push({ season: S.season, who: x.p.id, name: x.p.name, text: note });
    });
    finish(S);
    if (o.onSeason) o.onSeason(S);
  }
  return S;
}
/* Play the first seasons of a saved run again, decision for decision. For a version that changes a rule halfway: it then has the same past as the version it is
 * compared with, down to every single choice, so whatever is different afterwards comes from the new rule (or from the model answering differently on another day). */
function replay(S, saved, seasons) {
  while (S.season < seasons) {
    begin(S);
    here(S).forEach(p => {
      const asks = questions(S, p); if (!asks.length) return;
      const d = saved.decisions.find(x => x.season === S.season && x.who === p.id);
      if (!d || asks.some(q => !q.options.some(o => o.id === d.choice[q.id]))) throw new Error('The saved run has no usable answer of ' + p.name + ' in season ' + S.season + '. The world has changed since then.');
      S.answers[p.id] = d.choice; S.decisions.push(Object.assign({}, d));
    });
    (saved.board || []).filter(b => b.season === S.season).forEach(b => S.board.push(Object.assign({}, b)));
    finish(S);
    const was = saved.frames[S.season - 1], now = S.frames[S.season - 1]; Object.keys(now).forEach(k => { if (was[k] !== now[k] && Math.abs(was[k] - now[k]) > 1e-9) throw new Error('Season ' + S.season + ' does not come out the same (' + k + '). The world has changed since the saved run.'); });
  }
  return S;
}
/* Averages over the run. A world can add its own end-of-run numbers with world.end(S). */
function outcomes(S) {
  const out = {}, n = S.frames.length;
  if (!n) return out;
  Array.from(new Set([].concat.apply([], S.frames.map(f => Object.keys(f))))).filter(k => k !== 'season').forEach(k => { const v = S.frames.map(f => f[k]).filter(x => x != null && isFinite(x)); if (v.length) out[k] = v.reduce((a, b) => a + b, 0) / v.length; });
  return Object.assign(out, S.w.end ? S.w.end(S) : {});
}
/* A scripted player that answers at random. It goes through the same text, letters and JSON as a real one. */
function mockBrain(seed) {
  const r = U.rng('mock|' + seed), st = { calls: 0, inChars: 0, outChars: 0 };
  return { kind: 'mock', stats: () => Object.assign({}, st), ask: async (system, user, o) => {
    const j = {}; let n = null;
    user.slice(user.indexOf('YOUR QUESTIONS')).split('\n').forEach(l => { const q = /^(\d+)\. /.exec(l), a = /^ {3}([A-Z])\) /.exec(l); if (q) { n = q[1]; j[n] = []; } else if (a && n) j[n].push(a[1]); });
    Object.keys(j).forEach(k => { j[k] = j[k][Math.floor(r() * j[k].length)]; });
    j.why = 'A scripted player picked this at random.';
    const text = JSON.stringify(j); st.calls++; st.inChars += system.length + user.length; st.outChars += text.length;
    return { ok: !o.validate || o.validate(j), json: j, text };
  } };
}
module.exports = { create, live, addPerson, here, event, remember, answer, questions, sheet, page, decode, begin, finish, runScripted, runWithAI, replay, outcomes, mockBrain, U };
