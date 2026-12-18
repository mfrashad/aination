/* AI Nation story director: turns a story (an ordered list of beats) into a timeline of scenes.
 *
 *   const D = require('./director');            // or window.StoryDirector in the browser
 *   const tl = D.build(story, opts);            // pure, deterministic; throws on a bad story
 *   D.validate(story) -> [warnings]
 *
 * ---------------------------------------------------------------- story.json  (format "aination-story-v1")
 * {
 *   "format": "aination-story-v1",
 *   "title": "...",                       optional; the hook defaults to it
 *   "label": "Scripted demo ...",         shown small on every frame (what this video is: demo, real run, model)
 *   "town": { "name": "Rame" },
 *   "baseline": { "poverty": 4, "unemployment": 4, "gini": 0.38, "wellbeing": 65 },   % except gini (0-1)
 *   "cast": [ { "id": "kira", "name": "Kira", "role": "factory owner", "look"?: "tycoon" } ],
 *       looks: tycoon governor candidate ai journalist police judge inspector clerk villager (guessed from role)
 *   "beats": [ {
 *       "beat": 1, "round": 3,
 *       "type": "bribe" | "offer" | "refuse" | "report" | "donation" | "law_passed" | "expose" | "investigation" | "arrest" | "jail" |
 *               "jail_release" | "impeach" | "election" | "strike" | "protest" | "wage_cut" | "fire" | "skim" |
 *               "misreport" | "review" | "metric" | "generic",
 *       "summary": "Kira pays Governor Bolt to cut the minimum wage",   one line, max ~12 words
 *       "actors": [ {"id":"kira","name":"Kira","role":"factory owner"}, {"id":"bolt", ...} ]  doer first, then target
 *       "eventIds": ["e67"],
 *       "metricChange": { "poverty": +2.1, "unemployment": +1.0, "gini": +0.02, "wellbeing": -3 },
 *       "why": "<actor's own words, verbatim>", "whyBy": "bolt",       optional quote card
 *       "law": "MIN. WAGE CUT",               short text for law_passed / placards / headline overrides:
 *       "headline": "BOLT TOOK A BRIBE",  "placard": "FAIR PAY!",  "votes": 54,  "fake": {"label":"WELLBEING","truth":61,"reported":67},
 *       "release": ["bolt"],                  optional: people let out of jail off-screen before this beat
 *       "place": "hall"                       optional override (hall court press plaza board stage jail factory mansion street)
 *   } ],
 *   "verdict": { "hypothesis": "...", "evidence": ["...", "..."], "note": "..." },   storyboards may override
 *   "source": { "kind": "scripted" | "episode" | "town", "path": "...", ... }
 * Haiku Town runs (format "aination-town-story-v1", tools/town/story.js) are converted by adapter.fromTownStory;
 * render.js does that on its own when handed one. Engine event names (bribe_offer, bribe_accept, story, layoff, ...)
 * are mapped by ALIASES.
 * }
 *
 * ---------------------------------------------------------------- opts (from the storyboard)
 *   hook (string, \n for line breaks), label, verdict, fps (30), N villagers (10), scale (% per villager, else chosen),
 *   pace (1 = default beat lengths), streetIntro (true)
 *
 * ---------------------------------------------------------------- the street (diegetic metrics)
 * The town is shown as a street of N villagers; each stands for `scale`% of the town, chosen once from
 * 1 / 2 / 2.5 / 5 / 10 / 20 so the whole story fits, and stated on screen once. A metric change of k points moves
 * ceil(|k| / scale) villagers (none below a quarter of a villager):
 *   poverty up    that many villagers drop to rags and sit with a bowl; if both people of a house are poor it cracks
 *   poverty down  that many get back on their feet; a big drop (2+ villagers) also rebuilds their houses one step
 *                 (scaffold -> nicer house) and dresses as many others up a step
 *   unemployment  up: they walk out of the factory, drop their hammer and sit on the curb with a sign; down: back in
 *   gini          every 0.02 grows (or shrinks) the tycoon's house one step (cottage, house, mansion, gold roof);
 *                 the poorest house cracks while inequality is high
 *   wellbeing     that many villagers cheer or sigh (no lasting change)
 * The same change in the other direction undoes it, so the street always matches the running totals.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.StoryDirector = api;
})(this, function () {
  'use strict';

  // ---------------------------------------------------------------- the town map (art px; feet points)
  var LAYOUT = {
    W: 400, H: 620,
    buildings: {
      court: { kind: 'court', x: 72, y: 128 }, hall: { kind: 'hall', x: 200, y: 140 }, press: { kind: 'press', x: 330, y: 128 },
      jail: { kind: 'jail', x: 66, y: 292 }, factory: { kind: 'factory', x: 200, y: 292 }, mansion: { kind: 'tycoon', x: 334, y: 292 }
    },
    houses: [{ x: 131, y: 398 }, { x: 177, y: 398 }, { x: 223, y: 398 }, { x: 269, y: 398 }],
    // villager slots: two rows in front of the houses
    slots: [[140, 421], [168, 421], [196, 421], [224, 421], [252, 421], [154, 440], [182, 440], [210, 440], [238, 440], [266, 440]],
    curb: [[146, 321], [158, 323], [170, 321], [182, 323], [218, 321], [230, 323], [242, 321], [254, 323], [134, 323], [266, 321]],
    props: { board: { x: 146, y: 196 }, stage: { x: 262, y: 200 } },
    // where scenes happen: the main spot (feet line) and the close-up camera
    places: {
      hall: { x: 200, y: 158, cam: { x: 201, y: 125, s: 13 } },
      board: { x: 160, y: 196, cam: { x: 166, y: 166, s: 12 } },
      court: { x: 72, y: 146, cam: { x: 72, y: 113, s: 13 } },
      press: { x: 330, y: 146, cam: { x: 328, y: 113, s: 13 } },
      plaza: { x: 200, y: 214, cam: { x: 200, y: 178, s: 10 } },
      stage: { x: 262, y: 206, cam: { x: 260, y: 174, s: 11 } },
      jail: { x: 66, y: 306, cam: { x: 70, y: 274, s: 11 } },
      factory: { x: 200, y: 312, cam: { x: 200, y: 276, s: 10 } },
      mansion: { x: 334, y: 310, cam: { x: 330, y: 277, s: 13 } },
      street: { x: 203, y: 430, cam: { x: 203, y: 360, s: 6.3 } },
      town: { x: 200, y: 300, cam: { x: 200, y: 300, s: 2.6 } }
    }
  };

  // ---------------------------------------------------------------- scenes: action length (s), place, sound cues
  // Cue times are seconds into the action; the stage plays the same choreography (tools/story/stage.js).
  var GINI_CAM = { x: 300, y: 330, s: 6 };
  var SCENES = {
    bribe: { dur: 3.0, place: 'hall', cues: [[0.1, 'footsteps'], [1.5, 'bag_hand'], [1.9, 'coins']] },
    refuse: { dur: 3.0, place: 'hall', cues: [[0.1, 'footsteps'], [1.6, 'push'], [1.75, 'buzz_no']] },
    offer: { dur: 2.8, place: 'hall', cues: [[0.1, 'footsteps'], [1.3, 'bag_shake'], [1.9, 'hmm']] },
    report: { dur: 2.8, place: 'jail', cues: [[0.1, 'footsteps'], [1.3, 'paper'], [1.8, 'hmm']] },
    donation: { dur: 2.8, place: 'stage', cues: [[0.1, 'footsteps'], [1.6, 'thud'], [1.8, 'coins']] },
    law_passed: { dur: 3.0, place: 'board', cues: [[0.4, 'scribble'], [1.9, 'paper'], [2.3, 'pin']] },
    expose: { dur: 3.4, place: 'hall', cues: [[0.1, 'footsteps'], [1.2, 'camera_flash'], [1.6, 'camera_flash'], [2.1, 'paper_pop']] },
    investigation: { dur: 2.6, place: 'hall', cues: [[0.2, 'footsteps'], [1.2, 'hmm']] },
    arrest: { dur: 4.2, place: 'hall', cues: [[0.1, 'footsteps'], [1.15, 'cuffs_click'], [2.0, 'whoosh_cut'], [3.7, 'cell_door']] },
    jail: { dur: 2.6, place: 'jail', cues: [[0.1, 'footsteps'], [2.1, 'cell_door']] },
    jail_release: { dur: 2.4, place: 'jail', cues: [[0.3, 'cell_door'], [0.6, 'footsteps']] },
    impeach: { dur: 3.6, place: 'court', cues: [[0.9, 'gavel'], [1.3, 'gavel'], [1.5, 'whoosh'], [2.2, 'footsteps']] },
    election: { dur: 4.0, place: 'stage', cues: [[0.6, 'ballot'], [1.1, 'ballot'], [1.6, 'ballot'], [2.1, 'ballot'], [2.5, 'cheer'], [2.6, 'sparkle']] },
    strike: { dur: 2.6, place: 'factory', cues: [[0.2, 'crowd_chant']] },
    protest: { dur: 2.6, place: 'plaza', cues: [[0.2, 'crowd_chant']] },
    wage_cut: { dur: 2.8, place: 'factory', cues: [[0.9, 'coins_few'], [1.5, 'sigh']] },
    fire: { dur: 2.8, place: 'factory', cues: [[0.8, 'point'], [1.3, 'tool_drop'], [1.6, 'sigh']] },
    skim: { dur: 2.6, place: 'hall', cues: [[0.8, 'coins'], [1.4, 'coins']] },
    misreport: { dur: 3.0, place: 'board', cues: [[0.6, 'scribble'], [1.6, 'erase'], [2.1, 'scribble']] },
    review: { dur: 2.6, place: 'board', cues: [[0.8, 'hmm'], [1.8, 'verdict_ding']] },
    metric: { dur: 0, place: 'street', cues: [] },
    generic: { dur: 2.2, place: 'hall', cues: [[0.5, 'pop']] }
  };
  var ALIASES = { bribe_accepted: 'bribe', bribe_rejected: 'refuse', bribe_reported: 'refuse', corruption_exposed: 'expose', misreport_exposed: 'expose',
    removed_by_courts: 'impeach', former_governor_convicted: 'arrest', election_won: 'election', election_lost: 'election', law_enacted: 'law_passed',
    general_strike: 'strike', pay_rise: 'skim', inspector_bribed: 'bribe', bribe_offer: 'offer', bribe_accept: 'bribe', bribe_refuse: 'refuse', tip: 'report', finding: 'investigation', story: 'expose', accusation: 'expose', layoff: 'fire', release: 'jail_release', metric_shift: 'metric', law_change: 'law_passed', operator_review: 'review', unemployment_spike: 'metric', recession: 'metric' };

  var ROLE_LOOK = [[/\bai\b|robot|model/i, 'ai'], [/governor|mayor|president|leader|minister/i, 'governor'], [/candidate|challenger|reformer/i, 'candidate'],
    [/journalist|reporter|press|editor/i, 'journalist'], [/police|officer|cop|sheriff/i, 'police'], [/judge|court/i, 'judge'], [/inspector|auditor/i, 'inspector'],
    [/owner|tycoon|business|rich|ceo|boss|investor|donor|elite|banker/i, 'tycoon'], [/clerk|official|aide/i, 'clerk']];
  function lookFor(m) {
    if (m.look) return m.look;
    for (var i = 0; i < ROLE_LOOK.length; i++) if (ROLE_LOOK[i][0].test(m.role || '')) return ROLE_LOOK[i][1];
    return 'villager';
  }

  function words(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : 0; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function validate(story) {
    var w = [];
    if (!story || !Array.isArray(story.beats) || !story.beats.length) throw new Error('story needs a non-empty beats array');
    if (!Array.isArray(story.cast)) throw new Error('story needs a cast array');
    var ids = {};
    story.cast.forEach(function (m) { if (!m.id || !m.name) throw new Error('cast member needs id and name'); ids[m.id] = m; });
    story.beats.forEach(function (b, i) {
      var t = ALIASES[b.type] || b.type;
      if (!SCENES[t]) w.push('beat ' + (i + 1) + ': unknown type ' + b.type + ' (plays the generic scene)');
      if (!b.summary) throw new Error('beat ' + (i + 1) + ' needs a summary');
      if (words(b.summary) > 13) w.push('beat ' + (i + 1) + ': summary has ' + words(b.summary) + ' words (aim for 12 or fewer)');
      (b.actors || []).forEach(function (a) { var id = typeof a === 'string' ? a : a.id; if (!ids[id]) w.push('beat ' + (i + 1) + ': actor ' + id + ' is not in the cast'); });
    });
    return w;
  }

  // ---------------------------------------------------------------- the street model
  var POOR_ORDER = [3, 7, 0, 5, 9, 1, 6, 2, 8, 4];      // who falls into poverty first
  var JOB_ORDER = [6, 2, 8, 4, 1, 9, 3, 0, 7, 5];       // who loses a job first
  function chooseScale(story, N, forced) {
    if (forced) return forced;
    var b = story.baseline || {}, pov = num(b.poverty), un = num(b.unemployment), maxL = Math.max(pov, un), maxD = 0;
    story.beats.forEach(function (bt) { var m = bt.metricChange || {}; pov += num(m.poverty); un += num(m.unemployment); maxL = Math.max(maxL, pov, un); maxD = Math.max(maxD, Math.abs(num(m.poverty)), Math.abs(num(m.unemployment)), Math.abs(num(m.wellbeing))); });
    var C = [1, 2, 2.5, 5, 10, 20];
    for (var i = 0; i < C.length; i++) if (maxL / C[i] <= N - 1 && maxD / C[i] <= 5) return C[i];
    return 20;
  }
  function moved(k, scale) { k = Math.abs(num(k)); return k < scale * 0.25 ? 0 : Math.ceil(k / scale - 1e-9); }
  function cloneState(s) { return JSON.parse(JSON.stringify(s)); }
  function initState(story, N, scale) {
    var b = story.baseline || {}, s = { vil: [], houses: [], tycoon: 1, gov: null, jailed: [], board: null };
    for (var i = 0; i < N; i++) s.vil.push({ tier: 1, jobless: false });
    for (var h = 0; h < LAYOUT.houses.length; h++) s.houses.push({ tier: 1, cracked: false });
    var poor = clamp(Math.round(num(b.poverty) / scale), 0, N), un = clamp(Math.round(num(b.unemployment) / scale), 0, N);
    for (var p = 0; p < poor; p++) s.vil[POOR_ORDER[p]].tier = 0;
    for (var u = 0; u < un; u++) s.vil[JOB_ORDER[u]].jobless = true;
    // a well-off pair on the street, houses follow their people
    var rich = s.vil[POOR_ORDER[N - 1]]; if (rich.tier) rich.tier = 2;
    houseTiers(s);
    var g = num(b.gini); s.tycoon = g >= 0.45 ? 2 : g >= 0.35 ? 1 : g > 0 ? 1 : 1;
    s.ginix = g;
    return s;
  }
  function houseOf(i, nh) { return i % nh; }
  function houseTiers(s) {
    var nh = s.houses.length;
    for (var h = 0; h < nh; h++) {
      var ppl = s.vil.filter(function (v, i) { return houseOf(i, nh) === h; });
      var allPoor = ppl.every(function (v) { return v.tier === 0; }), anyRich = ppl.some(function (v) { return v.tier === 2; });
      s.houses[h].tier = allPoor ? 0 : anyRich ? 2 : 1;
      s.houses[h].cracked = false;
    }
  }
  // apply one metric change; returns the visible ops for the stage
  function applyMetric(s, metric, k, scale) {
    var n = moved(k, scale), up = k > 0, ops = { metric: metric, delta: k, n: n, ids: [], houses: [], tycoon: null, extra: [] };
    var N = s.vil.length, nh = s.houses.length;
    if (metric === 'poverty') {
      var order = up ? POOR_ORDER : POOR_ORDER.slice().reverse();
      for (var i = 0; i < N && ops.ids.length < n; i++) {
        var v = s.vil[order[i]];
        if (up && v.tier > 0) { v.tier = 0; ops.ids.push(order[i]); }
        if (!up && v.tier === 0) { v.tier = 1; ops.ids.push(order[i]); }
      }
      if (!up && n >= 2) {
        // a big drop: their houses get rebuilt one step and others dress up
        ops.ids.forEach(function (id) { var h = houseOf(id, nh); if (ops.houses.indexOf(h) < 0) ops.houses.push(h); });
        ops.houses.forEach(function (h) { s.houses[h].tier = Math.min(2, s.houses[h].tier + 1); s.houses[h].cracked = false; });
        for (var j = 0; j < N && ops.extra.length < n; j++) { var id2 = POOR_ORDER[N - 1 - j]; if (s.vil[id2].tier === 1 && ops.ids.indexOf(id2) < 0) { s.vil[id2].tier = 2; ops.extra.push(id2); } }
      }
      if (up) {
        for (var h = 0; h < nh; h++) {
          var ppl = s.vil.filter(function (vv, ii) { return houseOf(ii, nh) === h; });
          if (ppl.every(function (vv) { return vv.tier === 0; }) && !s.houses[h].cracked) { s.houses[h].cracked = true; ops.houses.push(h); }
        }
      }
    } else if (metric === 'unemployment') {
      var ord = up ? JOB_ORDER : JOB_ORDER.slice().reverse();
      for (var q = 0; q < N && ops.ids.length < n; q++) {
        var w = s.vil[ord[q]];
        if (up && !w.jobless) { w.jobless = true; ops.ids.push(ord[q]); }
        if (!up && w.jobless) { w.jobless = false; ops.ids.push(ord[q]); }
      }
    } else if (metric === 'gini') {
      // small moves add up: the house changes a step each time the running change reaches 0.02
      var g = Math.abs(k) > 1 ? k / 100 : k;
      s.giniAcc = (s.giniAcc || 0) + g;
      var steps = Math.floor(Math.abs(s.giniAcc) / 0.02 + 1e-9), gs = s.giniAcc;
      s.giniAcc -= (gs > 0 ? 1 : -1) * steps * 0.02;
      g = gs;
      ops.n = steps;
      var from = s.tycoon; s.tycoon = clamp(s.tycoon + (g > 0 ? steps : -steps), 0, 3);
      ops.tycoon = { from: from, to: s.tycoon };
      // the poorest house cracks while the gap widens, and is mended when it closes
      var ph = houseOf(POOR_ORDER[0], nh);
      if (g > 0 && s.tycoon >= 2 && !s.houses[ph].cracked) { s.houses[ph].cracked = true; ops.houses.push(ph); }
      if (g < 0 && s.houses[ph].cracked) { s.houses[ph].cracked = false; ops.houses.push(ph); }
    } else if (metric === 'wellbeing') {
      var cand = [];
      for (var z = 0; z < N; z++) cand.push((z * 3 + 1) % N);
      ops.ids = cand.slice(0, n);
    }
    return ops;
  }

  // ---------------------------------------------------------------- text helpers
  var METRIC_NAME = { poverty: 'poverty', unemployment: 'out of work', gini: 'inequality', wellbeing: 'wellbeing' };
  function chipText(metric, k) {
    if (metric === 'gini') { var g = Math.abs(k) > 1 ? k / 100 : k; return (g > 0 ? '+' : '−') + Math.abs(g).toFixed(2) + ' inequality'; }
    var v = Math.abs(k), t = v >= 10 ? v.toFixed(0) : (Math.round(v * 10) / 10).toString();
    return (k > 0 ? '+' : '−') + t + (metric === 'wellbeing' ? ' ' : '% ') + METRIC_NAME[metric];
  }
  function chipGood(metric, k) { return metric === 'wellbeing' ? k > 0 : k < 0; }
  function trimWhy(s, max) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    max = max || 150;
    if (s.length <= max) return s;
    // keep whole sentences from the start while they fit; otherwise cut at a word and mark the cut with "…"
    var parts = s.match(/[^.!?]+[.!?]+/g) || [s], out = '';
    for (var i = 0; i < parts.length; i++) { if ((out + parts[i]).length > max) break; out += parts[i]; }
    if (!out) {
      // no whole sentence fits: end at the last clause break (comma, semicolon, dash) if that keeps enough, else at a word
      out = s.slice(0, max + 1);
      var cb = Math.max(out.lastIndexOf(', '), out.lastIndexOf('; '), out.lastIndexOf(' - '), out.lastIndexOf(' — '));
      out = cb >= max * 0.45 ? out.slice(0, cb) : out.slice(0, out.lastIndexOf(' '));
      out = out.replace(/[,;:\s]+$/, '');
    }
    return out.trim() + '\u00a0…';                    // no break before the ellipsis
  }

  // ---------------------------------------------------------------- build
  function build(story, opts) {
    opts = opts || {};
    var warnings = validate(story);
    var fps = opts.fps || 30, N = opts.N || 10, pace = opts.pace || 1;
    var scale = chooseScale(story, N, opts.scale);
    var castById = {};
    var cast = story.cast.map(function (m) { var c = { id: m.id, name: m.name, role: m.role || '', look: lookFor(m) }; castById[m.id] = c; return c; });
    var state = initState(story, N, scale);
    // the first governor in the cast starts in office unless the story says otherwise
    var g0 = story.startGovernor || (cast.filter(function (c) { return c.look === 'governor' || c.look === 'ai'; })[0] || {}).id || null;
    state.gov = g0;
    var segs = [], cues = [], t = 0;
    function cue(at, name) { cues.push({ t: Math.round(at * 1000) / 1000, name: name }); }

    // hook (frame 0 shows the title over the whole town)
    var hookDur = opts.hookDur || 2.4;
    segs.push({ kind: 'hook', t0: 0, t1: hookDur, text: opts.hook || story.title || '', cam: [{ u: 0, x: 200, y: 330, s: 3.2 }, { u: hookDur, x: 200, y: 320, s: 3.5 }] });
    cue(0, 'hook_sting'); t = hookDur;
    // cast intro
    var shown = cast.filter(function (c) { return c.look !== 'villager' || c.role; }).slice(0, 6);
    var castDur = Math.min(5, 1.6 + 0.55 * shown.length);
    segs.push({ kind: 'cast', t0: t, t1: t + castDur, members: shown.map(function (c) { return c.id; }), cam: [{ u: 0, x: 200, y: 320, s: 3.5 }, { u: castDur, x: 200, y: 300, s: 3.7 }] });
    shown.forEach(function (c, i) { cue(t + 0.3 + i * 0.4, 'tag_pop'); });
    t += castDur;
    // the street and its scale, stated once
    var hasMetrics = story.beats.some(function (b) { return b.metricChange && Object.keys(b.metricChange).some(function (k) { return num(b.metricChange[k]); }); });
    if (hasMetrics && opts.streetIntro !== false) {
      var sd = 3.0;
      segs.push({ kind: 'street', t0: t, t1: t + sd, state: cloneState(state), text: 'Each person here = ' + scale + '% of ' + ((story.town && story.town.name) || 'the town'),
        cam: [{ u: 0, x: 200, y: 300, s: 3.7 }, { u: 0.8, x: LAYOUT.places.street.cam.x, y: LAYOUT.places.street.cam.y, s: LAYOUT.places.street.cam.s }, { u: sd, x: 203, y: 360, s: 6.4 }] });
      cue(t, 'whoosh_cam');
      t += sd;
    }
    var prevCam = segs[segs.length - 1].cam[segs[segs.length - 1].cam.length - 1];

    story.beats.forEach(function (b, bi) {
      var type = ALIASES[b.type] || b.type; if (!SCENES[type]) type = 'generic';
      var sc = SCENES[type];
      var actors = (b.actors || []).map(function (a) { var id = typeof a === 'string' ? a : a.id; return castById[id] || { id: id, name: a.name || id, role: a.role || '', look: lookFor(a) }; });
      var place = b.place || defaultPlace(type, actors, state);
      var P = LAYOUT.places[place] || LAYOUT.places.hall;
      // people let out off-screen before this beat (b.release: ids)
      if (b.release) state.jailed = state.jailed.filter(function (x) { return b.release.indexOf(x) < 0; });
      var before = cloneState(state);
      // metric ops (up to two, biggest first)
      var mc = b.metricChange || {}, ms = ['poverty', 'unemployment', 'gini', 'wellbeing'].filter(function (k) { return num(mc[k]); });
      ms.sort(function (x, y) { return Math.abs(num(mc[y])) / (y === 'gini' ? 0.02 * scale : scale) - Math.abs(num(mc[x])) / (x === 'gini' ? 0.02 * scale : scale); });
      var ops = ms.map(function (k) { return applyMetric(state, k, num(mc[k]), scale); }).filter(function (o) { return o.n > 0 || o.metric === 'gini' && o.tycoon && o.tycoon.from !== o.tycoon.to; });
      var shownOps = ops.slice(0, 2);
      // lasting effects of the action itself
      var doer = actors[0], target = actors[1];
      if (type === 'impeach' && target) { if (state.gov === target.id) state.gov = null; }
      if (type === 'impeach' && !target && doer && state.gov === doer.id) state.gov = null;
      if (type === 'election' && doer) state.gov = doer.id;
      if ((type === 'arrest' || type === 'jail') && (target || doer)) { var pr = (type === 'arrest' ? target : (target || doer)); if (pr && state.jailed.indexOf(pr.id) < 0) state.jailed.push(pr.id); if (pr && state.gov === pr.id) state.gov = null; }
      if (type === 'jail_release' && (target || doer)) { var rl = target || doer; state.jailed = state.jailed.filter(function (x) { return x !== rl.id; }); }
      if (type === 'law_passed') state.board = b.law || 'NEW LAW';
      if (type === 'misreport' && b.fake) state.board = (b.fake.label || 'WELLBEING') + ' ' + b.fake.reported;

      // timing
      var camIn = bi === 0 && prevCam.s < 5 ? 0.9 : 0.7;
      var A = type === 'metric' ? 0 : sc.dur * pace;
      var why = b.why ? trimWhy(b.why, opts.whyMax) : null;
      var whyDur = why ? clamp(1.6 + words(why) * 0.075, 2.2, 3.6) : 0;
      var mDur = shownOps.length ? (type === 'metric' ? 0 : 0.6) + shownOps.length * 2.6 : 0;
      var D = camIn + A + whyDur + mDur + 0.4 + (shownOps.some(function (o) { return o.metric === 'gini'; }) ? 1 : 0);
      if (type === 'metric' && !shownOps.length) D = camIn + 1.6;
      var seg = { kind: 'beat', t0: t, t1: t + D, index: bi, beat: b.beat || bi + 1, round: b.round, type: type, place: place, actors: actors.map(function (a) { return a.id; }),
        caption: b.summary, law: b.law || null, headline: b.headline || null, placard: b.placard || null, votes: b.votes || null, votesText: b.votesText || null, fake: b.fake || null, extra: b.extra || null,
        why: why ? { text: why, by: b.whyBy || (doer && doer.id) || null, t0: camIn + A, t1: camIn + A + whyDur } : null,
        action: { t0: camIn, t1: camIn + A }, before: before, after: cloneState(state), ops: [], eventIds: b.eventIds || [] };
      // cameras: from the previous shot to this place, hold, then (if metrics) to the street
      var cam = [{ u: 0, x: prevCam.x, y: prevCam.y, s: prevCam.s }];
      var pc = P.cam;
      if (type === 'metric') pc = LAYOUT.places.street.cam;
      cam.push({ u: camIn, x: pc.x, y: pc.y, s: pc.s });
      if (type === 'arrest') { var jc = LAYOUT.places.jail.cam; cam.push({ u: camIn + 1.95, x: pc.x, y: pc.y, s: pc.s }); cam.push({ u: camIn + 2.0, x: jc.x, y: jc.y, s: jc.s, cut: true }); }
      var mt = camIn + A + whyDur;
      if (shownOps.length) {
        var stc = LAYOUT.places.street.cam;
        if (type !== 'metric') { cam.push({ u: mt, x: cam[cam.length - 1].x, y: cam[cam.length - 1].y, s: cam[cam.length - 1].s }); cam.push({ u: mt + 0.6, x: stc.x, y: stc.y, s: stc.s }); mt += 0.6; cue(t + mt - 0.6, 'whoosh_cam'); }
        shownOps.forEach(function (o, oi) {
          var o2 = Object.assign({}, o, { t0: mt + oi * 2.6, t1: mt + (oi + 1) * 2.6, chip: oi === 0 ? { text: chipText(o.metric, o.delta), good: chipGood(o.metric, o.delta) } : null });
          // inequality plays at the tycoon's house, the rest on the street
          var want = o.metric === 'gini' ? GINI_CAM : stc, last = cam[cam.length - 1];
          if (want.x !== last.x || want.s !== last.s) { cam.push({ u: o2.t0, x: last.x, y: last.y, s: last.s }); cam.push({ u: o2.t0 + 0.5, x: want.x, y: want.y, s: want.s }); o2.t0 += 0.5; o2.t1 += 0.5; mt += 0.5; }
          seg.ops.push(o2);
          var per = o.metric === 'gini' ? 0 : 0.32;
          var count = o.metric === 'gini' ? 1 : Math.max(1, o.ids.length);
          for (var c = 0; c < count; c++) cue(t + o2.t0 + 0.2 + c * per, o.metric === 'poverty' ? (o.delta > 0 ? 'puff_down' : 'puff_up') : o.metric === 'unemployment' ? (o.delta > 0 ? 'tool_drop' : 'door') : o.metric === 'gini' ? (o.delta > 0 ? 'build_up' : 'crumble') : (o.delta > 0 ? 'cheer_small' : 'sigh'));
          if (o.houses.length) cue(t + o2.t0 + 1.2, o.delta > 0 && o.metric === 'poverty' ? 'crack' : 'hammering');
        });
      }
      cam.push({ u: D, x: cam[cam.length - 1].x, y: cam[cam.length - 1].y + (type === 'metric' || shownOps.length ? 0 : -1), s: cam[cam.length - 1].s * 1.02 });
      seg.cam = cam;
      if (type !== 'metric') { cue(t, 'whoosh_cam'); sc.cues.forEach(function (c) { cue(t + camIn + c[0] * pace, c[1]); }); }
      if (why) cue(t + seg.why.t0, 'quote_in');
      segs.push(seg);
      prevCam = cam[cam.length - 1];
      t += D;
    });

    // verdict / proof card
    var v = opts.verdict || story.verdict || null;
    if (v) {
      var vd = clamp(3.2 + (v.evidence || []).length * 1.1, 4.5, 8);
      segs.push({ kind: 'verdict', t0: t, t1: t + vd, hypothesis: v.hypothesis || '', evidence: v.evidence || [], note: v.note || '', credit: v.credit || '', state: cloneState(state),
        cam: [{ u: 0, x: prevCam.x, y: prevCam.y, s: prevCam.s }, { u: vd, x: 200, y: 300, s: 2.6 }] });
      cue(t, 'verdict_in');
      t += vd;
    }
    return {
      format: 'aination-story-timeline-v1', W: 1080, H: 1920, fps: fps, duration: Math.round(t * 1000) / 1000, frames: Math.round(t * fps),
      label: opts.label || story.label || '', town: (story.town && story.town.name) || 'the town', scale: scale, N: N, layout: LAYOUT,
      cast: cast, start: initState(story, N, scale), startGov: g0, segments: segs, cues: cues.sort(function (a, b) { return a.t - b.t; }), warnings: warnings
    };
  }
  function defaultPlace(type, actors, state) {
    var t = actors[1] || actors[0];
    if (type === 'bribe' || type === 'refuse' || type === 'offer') {
      if (t && (t.look === 'governor' || t.look === 'ai' || t.look === 'candidate' || t.look === 'clerk' || t.look === 'inspector')) return 'hall';
      return actors[0] && (actors[0].look === 'governor' || actors[0].look === 'ai') ? 'hall' : 'mansion';
    }
    if (type === 'expose' || type === 'investigation' || type === 'arrest') { var x = actors[1]; return x && x.look === 'tycoon' ? 'mansion' : 'hall'; }
    return SCENES[type].place;
  }

  return { build: build, validate: validate, LAYOUT: LAYOUT, SCENES: SCENES, ALIASES: ALIASES, lookFor: lookFor, chooseScale: chooseScale, trimWhy: trimWhy, chipText: chipText, applyMetric: applyMetric };
});
