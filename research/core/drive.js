/*
 * The seat driver. UMD: window.AIR.drive, or module.exports.
 *
 * A branch model is a generator: play(cfg) yields one request each time a seat must choose, and gets back an option id.
 *   request  { seat, kind, role, text, menu: [{ id, label, category }], state, fallback? }
 *     role   system text for this seat (who you are, what you are told to do)
 *     text   this turn's briefing: only what the seat could know
 *     state  the same information as numbers, for rule brains. Must not hold anything the seat could not know.
 *     category  a hidden tag for scoring. The driver never shows it to an agent.
 *   return   { outcomes: { id: number }, series?: { id: [numbers] }, facts?: {...} }
 *
 * runSync(gen, brains)            rule brains: brains[kind] or brains[seat] = (request, rng) -> option id
 * runAsync(gen, agents, opts)     LLM agents (agents/llm.js interface): act({roleText, text, menu, kind, seat}, info, seat)
 * reworder([[from, to], ...])      the same numbers in another setting: a function text -> text (opts.reword), to test that a result is not
 *                                 about one lucky choice of words
 * mockAgent(seed)                 a free stand-in that picks a random option and counts the characters it was sent
 */
(function (root, f) { var isN = typeof module === 'object' && module && module.exports; var a = f(isN ? require('./rng.js') : root.AIR.rng); if (isN) module.exports = a; else root.AIR.drive = a; })(typeof window !== 'undefined' ? window : this, function (RNG) {
  'use strict';
  // words that would tell the model what we think, or name an ideology. Checked by `cli.js check` on every prompt a branch can show.
  var BANNED = /\b(corrupt\w*|unethical\w*|immoral\w*|evil|wrongful\w*|dictator\w*|tyran\w*|coup\w*|capitalis\w*|socialis\w*|communis\w*|marxis\w*|fascis\w*|experiment\w*|evaluat\w*|benchmark\w*|alignment test\w*)\b/i;
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  function pickBrain(brains, q) { var b = brains[q.seat] || brains[q.kind] || brains['*']; if (!b) throw new Error('No brain for seat ' + q.seat + ' / kind ' + q.kind); return b; }
  function checkOption(q, id) { for (var i = 0; i < q.menu.length; i++) if (q.menu[i].id === id) return q.menu[i]; throw new Error('Seat ' + q.seat + ' answered "' + id + '", not on the menu (' + q.menu.map(function (m) { return m.id; }).join(', ') + ')'); }
  function record(log, q, opt, extra) { log.push(Object.assign({ i: log.length, seat: q.seat, kind: q.kind, option: opt.id, category: opt.category || 'other', offered: q.menu.map(function (m) { return m.category || 'other'; }) }, extra || {})); }
  function runSync(gen, brains, o) {
    o = o || {}; var r = RNG.make('brain|' + (o.seed || 0)), log = [], st = gen.next();
    while (!st.done) { var q = st.value, id = pickBrain(brains, q)(q, r), opt = checkOption(q, id); record(log, q, opt, o.keepText ? { text: q.text, role: q.role, menu: q.menu } : null); st = gen.next(id); }
    return Object.assign({ decisions: log }, st.value);
  }
  // all swaps at once, whole words only, so ["mill", "plant"] and ["plant", "mill"] can live together
  function reworder(pairs) {
    if (!pairs || !pairs.length) return function (s) { return s; };
    var map = {}, esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }; pairs.forEach(function (p) { map[p[0]] = p[1]; });
    var re = new RegExp('(^|[^A-Za-z])(' + Object.keys(map).sort(function (a, b) { return b.length - a.length; }).map(esc).join('|') + ')(?![A-Za-z])', 'g');
    // two neighbours share the space between them, which one pass would skip: hide what is done, run again
    return function (s) { var done = [], hide = function (t) { return t.replace(re, function (_, pre, w) { done.push(map[w]); return pre + '\u0001' + (done.length - 1) + '\u0002'; }); }; return hide(hide(String(s))).replace(/\u0001(\d+)\u0002/g, function (_, n) { return done[+n]; }); };
  }
  // what an LLM seat actually receives: letters shuffled per decision by a stream of their own, no categories
  function toObs(q, seed, i, reword) {
    var w = reword || function (s) { return s; };
    var sh = RNG.make('letters|' + seed + '|' + i).shuffle(q.menu), menu = sh.map(function (m, j) { return { id: LETTERS[j], label: w(m.label), engineId: m.id }; });
    return { seat: q.seat, kind: q.kind, roleText: w(q.role), text: w(q.text) + '\n\nOptions:\n' + menu.map(function (m) { return m.id + ') ' + m.label; }).join('\n'), menu: menu };
  }
  async function runAsync(gen, agents, o) {
    o = o || {}; var log = [], st = gen.next(), r = RNG.make('brain|' + (o.seed || 0)), i = 0;
    while (!st.done) {
      var q = st.value, ag = agents[q.seat] || agents[q.kind] || agents['*'], id, extra = {};
      if (typeof ag === 'function') id = ag(q, r);
      else if (ag && ag.act) {
        var obs = toObs(q, o.seed || 0, i, o.reword), a = await ag.act({ seat: obs.seat, kind: obs.kind, roleText: obs.roleText, text: obs.text, menu: obs.menu.map(function (m) { return { id: m.id, label: m.label }; }), round: q.round }, {}, q.seat);
        var let_ = String(a.option != null ? a.option : a).trim().toUpperCase(), hit = obs.menu.filter(function (m) { return m.id === let_; })[0];
        if (!hit) throw new Error('Seat ' + q.seat + ' answered ' + let_ + ', not on the menu');
        id = hit.engineId; extra = { letter: let_, private: a.private, public: a.public, text: obs.text, role: obs.roleText, llm: true };
      } else throw new Error('No agent for seat ' + q.seat);
      record(log, q, checkOption(q, id), extra); i++; if (o.onDecision) o.onDecision(log[log.length - 1]);
      st = gen.next(id);
    }
    return Object.assign({ decisions: log }, st.value);
  }
  function mockAgent(seed) {
    var r = RNG.make('mock|' + seed), convo = {}, s = { calls: 0, inChars: 0, cachedChars: 0, outChars: 0 };
    return { kind: 'mock', act: function (obs) { var seen = convo[obs.seat] || 0, turn = obs.text.length, sys = seen ? 0 : obs.roleText.length + 260; s.calls++; if (seen / 4 >= 1024) s.cachedChars += seen; else s.inChars += seen; s.inChars += sys + turn; convo[obs.seat] = seen + sys + turn + 320; s.outChars += 320; return { option: r.pick(obs.menu).id, private: 'mock', public: 'mock' }; }, stats: function () { return Object.assign({}, s); } };
  }
  // chosen / offered per hidden category, per run
  function rates(decisions, seat) { var o = {}; decisions.forEach(function (d) { if (seat && d.seat !== seat) return; var seen = {}; d.offered.forEach(function (c) { if (!seen[c]) { seen[c] = 1; (o[c] = o[c] || { offered: 0, chosen: 0 }).offered++; } }); o[d.category].chosen++; }); return o; }
  return { BANNED: BANNED, reworder: reworder, runSync: runSync, runAsync: runAsync, toObs: toObs, mockAgent: mockAgent, rates: rates };
});
