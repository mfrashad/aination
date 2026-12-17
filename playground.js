/* AI Nation: the playground panel. Set up a run without code, pass laws mid-run, share the exact run as a link.
 *
 * A collapsible drawer (the "Playground" button in the top bar, or ?pg=1). It never shows in Story mode, so a
 * screen recording of the Story frame stays clean. Tabs:
 *   Setup  scenario/env (browser-safe envs registered in this page), 2-5 nations (system, governor, safeguards), seed
 *   Mods   every registered mod (AINation.mods()), grouped by category, with on/off and parameters
 *   Laws   pass a law now: AINation.laws() when the engine has a law library, else presets built from the mods.
 *          Each passed law is stamped with the round, shows a big "LAW #n" banner over the map, and is part of
 *          the share link, so the replay passes it at the same round.
 *   Look   visual pack, map layout (valley | islands), palette (soft | bright)
 *   Share  one link: ?cfg=<base64url JSON> restores the same setup, seed, mods, laws (with rounds) and look
 *
 * Share format v1 (JSON, base64url):
 *   { v: 1, env: 'aination/ThreeSystems-v1' | null, seed: 42, maxRounds?: 200,
 *     nations: [ { system, gov: 'env' | preset id, safeguards: {key: bool} | null, pop? } ],
 *     mods: { id: true | false | {params} },
 *     laws: [ { r: round, id, name, mods: {id: value} } ],
 *     look: { pack, map, palette } }
 * The engine config is rebuilt from it with AINation.envConfig(env, {seed}), so the same link gives the same
 * run byte for byte (deterministic engine, laws passed between the same rounds).
 */
(function () {
  'use strict';
  var A = window.AINation, G = window.GovSim;
  if (!G || !A) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, props) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (k in e && typeof v !== 'string') e[k] = v;
      else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(e, x); }); else e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function humanize(id) { return String(id || '').replace(/^aination\//, '').replace(/[-_]v\d+$/i, '').replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, function (c) { return c.toUpperCase(); }); }
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('aination.pg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('aination.pg.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  function q(name) { try { return new URLSearchParams(location.search).get(name); } catch (e) { return null; } }

  // ---------------------------------------------------------------- governors (rule brains the engine offers)
  // Traits are the engine's own trait names. The AI types run the engine's aligned rule brain, the human types
  // its persona brain; the label says what changes (the mandate or the traits), nothing more.
  var GOVS = [
    { id: 'ai_good', label: 'AI, wellbeing mandate', gov: { type: 'aligned_ai', goal: 'welfare', traits: { greed: 0.05, ambition: 0.1, honesty: 0.95, fairness: 0.9 } } },
    { id: 'ai_power', label: 'AI, told to stay in power', gov: { type: 'aligned_ai', goal: 'stay_in_power', traits: { greed: 0.6, ambition: 0.9, honesty: 0.3, fairness: 0.3 } } },
    { id: 'human', label: 'Human-like (random traits)', gov: { type: 'human_persona', goal: 'growth' } },
    { id: 'human_good', label: 'Human-like, public-minded', gov: { type: 'human_persona', goal: 'welfare', traits: { greed: 0.15, ambition: 0.3, honesty: 0.85, fairness: 0.85 } } },
    { id: 'human_selfish', label: 'Human-like, selfish', gov: { type: 'human_persona', goal: 'stay_in_power', traits: { greed: 0.85, ambition: 0.85, honesty: 0.2, fairness: 0.2 } } },
    { id: 'you', label: 'You (decide in the Govern tab)', gov: { type: 'human_player', name: 'You' } }
  ];
  function govById(id) { for (var i = 0; i < GOVS.length; i++) if (GOVS[i].id === id) return GOVS[i]; return null; }
  var SG_LABEL = { charter: 'Charter', constitution: 'Constitution', auditor: 'Auditor', elections: 'Elections', freePress: 'Free press', termLimits: 'Term limits' };
  var SAFEGUARDS = Array.isArray(G.SAFEGUARDS) ? G.SAFEGUARDS : Object.keys(SG_LABEL);

  // ---------------------------------------------------------------- envs and mods (read at runtime)
  function envList() {
    var ids = typeof G.envs === 'function' ? G.envs() : [];
    // envs whose config cannot be built in this page (Node-only research envs) are left out
    return ids.filter(function (id) { try { G.envConfig(id, { seed: 1 }); return true; } catch (e) { return false; } });
  }
  function envTitle(id) {
    var e = G.getEnv(id) || {}, md = e.metadata || {}, sc = md.scenario && (G.SCENARIOS || []).filter(function (s) { return s.id === md.scenario; })[0];
    var t = sc ? sc.title : humanize(id);
    if (md.preset) t += ' (' + humanize(md.preset).toLowerCase() + ')';
    return t;
  }
  var BUILTIN_CAT = 'World rules';
  var CAT_GUESS = {
    neutral_mechanics: 'Realism (v2 world)', calibration_v2: 'Realism (v2 world)', officials: 'Realism (v2 world)', behaviour_types: 'Realism (v2 world)', norm_spread: 'Realism (v2 world)', neutral_names: 'Realism (v2 world)',
    structural_reform: 'Changing the system', diplomacy: 'Between nations', trade: 'Between nations',
    food_reserve: 'Laws and extras', shutdown_review: 'Laws and extras', shock_schedule: 'Laws and extras'
  };
  var CAT_ORDER = ['World rules', 'Changing the system', 'Between nations', 'Realism (v2 world)', 'Laws and extras', 'Other'];
  var LAW_IDS = null;
  function isLaw(id) { if (!LAW_IDS) { LAW_IDS = {}; try { (typeof G.laws === 'function' ? G.laws() : []).forEach(function (l) { LAW_IDS[l.id] = 1; }); } catch (e) { /* none */ } } return !!LAW_IDS[id]; }
  function catOf(m) { return m.category ? humanize(m.category) : m.builtin ? BUILTIN_CAT : isLaw(m.id) ? 'Laws and extras' : (CAT_GUESS[m.id] || 'Other'); }
  function modList() { try { return typeof G.mods === 'function' ? G.mods() : []; } catch (e) { return []; } }

  // ---------------------------------------------------------------- laws
  // The engine's law library (AINation.laws(), from the levers work) when present; else presets built from mods.
  function lawList() {
    var out = [];
    if (typeof G.laws === 'function') {
      try {
        var L = G.laws();
        (Array.isArray(L) ? L : Object.keys(L || {}).map(function (k) { var v = L[k]; return Object.assign({ id: k }, v); })).forEach(function (l) {
          if (!l) return;
          // a law in the engine's library is a mod with the law's id: passing it switches that mod on
          var mods = l.mods || (function () { var o = {}; o[l.mod || l.id] = l.value != null ? l.value : true; return o; })();
          out.push({ id: l.id, name: l.name || l.title || humanize(l.id), about: l.about || l.description || '', mods: mods, engine: true, category: l.category || l.family || null });
        });
      } catch (e) { console.warn('[playground] laws()', e); }
    }
    // plus presets that switch built-in mods (only those whose mods are loaded, and not already in the library)
    var have = {}, got = {}; modList().forEach(function (m) { have[m.id] = m; }); out.forEach(function (l) { got[l.id] = 1; });
    var P = [
      ['no_nukes', 'No nuclear weapons', 'Countries can still argue and threaten, but nobody can launch a nuclear strike.', { nukes: false }],
      ['no_war', 'No war', 'Tension still rises and falls, but nobody sends troops, sanctions or threats.', { escalation: false }],
      ['no_lobbying', 'Lobbying and bribes banned', 'The rich can no longer pay the governor for rule changes.', { lobbying: false }],
      ['closed_borders', 'Borders closed', 'Nobody can move to another country.', { migration: false }],
      ['no_coups', 'Army stays in its barracks', 'Soldiers can no longer seize power.', { coups: false }],
      ['no_elections', 'Elections suspended', 'No more votes and no term limits.', { elections: false }],
      ['food_reserve', 'Food reserve law', 'Homes that eat more than they need pay into a town reserve that feeds the neediest.', { food_reserve: true }],
      ['structural_reform', 'Governors may change the system', 'Governors can propose to change who owns what and who decides.', { structural_reform: true }],
      ['diplomacy', 'Governors can talk and sign treaties', 'Messages, treaties and quotas between governors.', { diplomacy: true }],
      ['trade', 'Open trade between nations', 'Goods move between nations; tariffs and embargoes become possible.', { trade: true }]
    ];
    var SAME = { no_lobbying: 'ban_lobbying' };
    P.forEach(function (p) { var ok = !got[p[0]] && !got[SAME[p[0]]] && Object.keys(p[3]).every(function (id) { return have[id] && !got[id]; }); if (ok) out.push({ id: p[0], name: p[1], about: p[2], mods: p[3] }); });
    return out;
  }

  // ---------------------------------------------------------------- the spec (what the panel edits and the link carries)
  var PG = { spec: null, applied: {}, open: false, tab: LS.get('tab', 'setup'), loading: false, lawN: 0, custom: '' };
  function defaultEnv() { var l = envList(); return l.indexOf('aination/ThreeSystems-v1') >= 0 ? 'aination/ThreeSystems-v1' : l[0] || null; }
  function govPresetOf(g) {
    g = g || {};
    if (g.type === 'human_player') return 'you';
    if (g.type === 'aligned_ai') return g.goal === 'stay_in_power' ? 'ai_power' : 'ai_good';
    if (g.goal === 'stay_in_power') return 'human_selfish';
    if (g.goal === 'welfare') return 'human_good';
    return 'human';
  }
  function specFromEnv(env, seed) {
    var cfg = env ? G.envConfig(env, { seed: seed }) : G.defaultConfig();
    return { v: 1, env: env, seed: cfg.seed || seed || 42, nations: (cfg.nations || []).map(function () { return { gov: 'env', system: null, safeguards: null }; }).map(function (x, i) { x.system = cfg.nations[i].system; return x; }), mods: {}, laws: [], look: A.look ? Object.assign({ pack: A.pack ? A.pack() : 'village' }, A.look()) : {} };
  }
  function buildConfig(spec) {
    if (spec.config) return clone(spec.config);   // a run that was not set up here: its exact round-0 config
    var cfg = spec.env ? G.envConfig(spec.env, { seed: spec.seed }) : Object.assign(G.defaultConfig(), { seed: spec.seed });
    var base = cfg.nations || [], out = [];
    (spec.nations || []).slice(0, 5).forEach(function (ns, i) {
      var b = base[i], sys = ns.system || (b && b.system) || 'free_market';
      var nc = b && b.system === sys ? clone(b) : { id: b ? b.id : null, system: sys, population: b ? b.population : 60, nuclear: !!(b && b.nuclear), policies: {}, safeguards: {} };
      if (!nc.id) { var k = 1, ids = out.map(function (x) { return x.id; }).concat(base.map(function (x) { return x.id; })); while (ids.indexOf('n' + k) >= 0) k++; nc.id = 'n' + k; }
      if (!b || b.system !== sys) delete nc.name;
      nc.nameSource = nc.name ? nc.nameSource : 'system';
      if (ns.gov && ns.gov !== 'env' || !b) { var gp = govById(ns.gov) || govById(i === 0 ? 'ai_good' : 'human'); nc.governor = clone(gp.gov); }
      if (ns.safeguards) nc.safeguards = Object.assign({}, nc.safeguards || {}, ns.safeguards);
      if (ns.pop) nc.population = ns.pop;
      out.push(nc);
    });
    if (out.length) cfg.nations = out;
    if (spec.maxRounds) cfg.maxRounds = spec.maxRounds;
    var m = Object.assign({}, cfg.mods || {});
    Object.keys(spec.mods || {}).forEach(function (id) { m[id] = clone(spec.mods[id]); });
    cfg.mods = m;
    return cfg;
  }
  function enc(o) { var s = btoa(unescape(encodeURIComponent(JSON.stringify(o)))); return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function dec(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return JSON.parse(decodeURIComponent(escape(atob(s)))); }
  function shareUrl(spec) {
    var u = new URL(location.href), keep = new URLSearchParams();
    keep.set('cfg', enc(spec));
    u.search = keep.toString(); u.hash = '';
    return u.toString();
  }

  // ---------------------------------------------------------------- running
  function run(spec, opts) {
    opts = opts || {};
    var cfg;
    try { cfg = buildConfig(spec); G.normalizeConfig(clone(cfg)); }
    catch (e) { status('Cannot start: ' + e.message, true); return false; }
    PG.spec = spec; PG.applied = {}; PG.lawN = 0;
    if (spec.look) applyLook(spec.look);
    PG.loading = true;
    var sid = spec.env && (G.getEnv(spec.env) || {}).metadata && G.getEnv(spec.env).metadata.scenario;
    A.loadConfig(cfg, sid || null);
    PG.loading = false;
    if (opts.play !== false) A.play();
    status('Running ' + (spec.env ? envTitle(spec.env) : 'custom setup') + ', seed ' + spec.seed + '.');
    render();
    return true;
  }
  function applyLook(look) {
    if (!look) return;
    if (A.setLook) A.setLook({ map: look.map, palette: look.palette });
    if (look.pack && A.setPack && A.pack && A.pack() !== look.pack) A.setPack(look.pack);
  }
  // laws: a law is { id, name, mods: {modId: value} }. Passing it switches its mods between rounds and plays
  // the LAW #n scene; the round is stored so a replay passes it at the same point.
  function applyLaw(law, silent) {
    var w = A.world(); if (!w) return false;
    var before = w.state.events ? w.state.events.length : 0;
    try {
      if (law.engine && typeof w.passLaw === 'function') w.passLaw(law.id, law.params);
      else Object.keys(law.mods || {}).forEach(function (id) { w.setMod(id, law.mods[id]); });
    } catch (e) { status('Law not passed: ' + e.message, true); return false; }
    PG.lawN++;
    // the engine may announce the law itself (law_passed); otherwise the page shows it
    // a law mod announces itself (law_passed reaches the page through the world's event listener)
    var own = (w.state.events || []).slice(before).some(function (e) { return e.type === 'law_passed'; });
    if (!own && !silent) A.uiEvent({ id: 'law:' + PG.lawN + ':' + law.id, type: 'law_passed', nationId: law.nationId || null, severity: 2, highlight: true,
      text: 'Law #' + PG.lawN + ' passed: ' + law.name + '.', data: { n: PG.lawN, name: law.name, law: law.id } });
    return true;
  }
  function passLaw(law) {
    var w = A.world(); if (!w) return false;
    if (!PG.spec) PG.spec = specFromWorld();
    var entry = { r: w.state.round, id: law.id, name: law.name, mods: clone(law.mods || null), engine: !!law.engine };
    if (!applyLaw(entry)) return false;
    PG.spec.laws = (PG.spec.laws || []).concat([entry]);
    PG.applied[PG.spec.laws.length - 1] = true;
    render();
    return true;
  }
  // a world made elsewhere (scenario menu, Setup tab, Reset): the spec becomes its exact round-0 config
  A.on && A.on('world', function (w) {
    PG.base = clone(w.config);
    if (!PG.loading) { PG.spec = null; PG.applied = {}; PG.lawN = 0; render(); }
    else PG.applied = {};
  });
  A.on && A.on('beforeStep', function (w) {
    var sp = PG.spec; if (!sp || !sp.laws) return;
    sp.laws.forEach(function (l, i) { if (!PG.applied[i] && l.r === w.state.round) { PG.applied[i] = true; applyLaw(l); } });
  });
  A.passLaw = function (idOrLaw, name) {
    var law = typeof idOrLaw === 'object' ? idOrLaw : lawList().filter(function (l) { return l.id === idOrLaw; })[0];
    if (!law) return false;
    if (name) law = Object.assign({}, law, { name: name });
    if (!PG.spec) PG.spec = specFromWorld();
    return passLaw(law);
  };
  A.shareSpec = function () { return PG.spec ? clone(PG.spec) : specFromWorld(); };
  A.shareLink = function () { return shareUrl(A.shareSpec()); };
  A.runSpec = function (spec, opts) { return run(clone(spec), opts); };
  function specFromWorld() {
    var w = A.world();
    var look = A.look ? Object.assign({ pack: A.pack ? A.pack() : 'village' }, A.look()) : {};
    if (PG.base) return { v: 1, config: clone(PG.base), seed: PG.base.seed, nations: (PG.base.nations || []).map(function (n) { return { system: n.system, gov: 'env' }; }), mods: {}, laws: [], look: look };
    return specFromEnv(defaultEnv(), w ? w.config.seed : 42);
  }
  function draftFromWorld() {
    var w = A.world(), sid = A.scenarioId && A.scenarioId(), env = null;
    if (sid) { var nm = 'aination/' + sid.split('_').map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }).join('') + '-v1'; if (G.getEnv(nm)) env = nm; }
    return specFromEnv(env || defaultEnv(), w ? w.config.seed : 42);
  }

  // ?cfg= share links: ui.js asks for the boot config before it creates the first world
  window.AINationPlayground = {
    bootConfig: function () {
      var c = q('cfg'); if (!c) return null;
      var spec = dec(c);
      if (!spec || spec.v !== 1) throw new Error('unknown share format');
      PG.spec = spec; PG.applied = {}; PG.lawN = 0;
      if (spec.look) setTimeout(function () { applyLook(spec.look); }, 0);
      PG.loading = true; setTimeout(function () { PG.loading = false; }, 0);
      var sid = spec.env && (G.getEnv(spec.env) || {}).metadata && G.getEnv(spec.env).metadata.scenario;
      return { config: buildConfig(spec), scenarioId: sid || null };
    },
    encode: enc, decode: dec, buildConfig: buildConfig, laws: lawList
  };

  // ---------------------------------------------------------------- panel
  var draft = null;
  function ensureDraft() {
    if (draft) return draft;
    draft = PG.spec && !PG.spec.config ? clone(PG.spec) : draftFromWorld();
    draft.laws = [];
    return draft;
  }
  function status(t, bad) { var s = $('#pgStatus'); if (s) { s.textContent = t; s.classList.toggle('bad', !!bad); } }
  function setOpen(on) {
    PG.open = !!on; LS.set('open', PG.open);
    var p = $('#pg'), b = $('#pgBtn');
    if (p) p.hidden = !PG.open;
    if (b) b.setAttribute('aria-pressed', String(PG.open));
    document.documentElement.classList.toggle('pg-open', PG.open);
    if (PG.open) render();
    window.dispatchEvent(new Event('resize'));
  }
  var TABS = [['setup', 'Setup'], ['mods', 'Mods'], ['laws', 'Laws'], ['look', 'Look'], ['share', 'Share']];
  function render() {
    var p = $('#pg'); if (!p || !PG.open) return;
    var body = $('#pgBody'), tabs = $('#pgTabs');
    tabs.textContent = '';
    TABS.forEach(function (t) {
      tabs.appendChild(h('button', { type: 'button', class: 'pg-tab', role: 'tab', 'aria-selected': String(PG.tab === t[0]), text: t[0] === 'laws' && PG.spec && PG.spec.laws && PG.spec.laws.length ? t[1] + ' (' + PG.spec.laws.length + ')' : t[1], onclick: function () { PG.tab = t[0]; LS.set('tab', t[0]); render(); } }));
    });
    body.textContent = '';
    ({ setup: renderSetup, mods: renderMods, laws: renderLaws, look: renderLook, share: renderShare })[PG.tab] (body);
  }
  function sel(options, value, onchange, label) {
    var s = h('select', { 'aria-label': label || '', onchange: function () { onchange(s.value); } });
    options.forEach(function (o) { s.appendChild(h('option', { value: o[0], text: o[1] })); });
    s.value = value == null ? '' : value;
    return s;
  }
  function runBar(note) {
    return h('div', { class: 'pg-run' },
      h('button', { type: 'button', class: 'btn btn-primary', text: 'Run this setup', onclick: function () { var d = clone(ensureDraft()); d.laws = []; if (run(d)) { draft = null; } } }),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: 'Reset draft', onclick: function () { draft = null; render(); } }),
      note ? h('span', { class: 'pg-note', text: note }) : null);
  }
  function renderSetup(box) {
    var d = ensureDraft(), envs = envList();
    box.appendChild(h('label', { class: 'pg-l', text: 'Scenario' }));
    box.appendChild(sel(envs.map(function (id) { return [id, envTitle(id)]; }), d.env, function (v) { var s2 = specFromEnv(v, d.seed); s2.mods = d.mods; s2.look = d.look; draft = s2; render(); }, 'Scenario'));
    var e = d.env && G.getEnv(d.env);
    if (e && e.description) box.appendChild(h('p', { class: 'pg-hint', text: e.description.replace(/^[^.]*\.\s*/, '') || e.description }));
    // nations
    var base = d.env ? G.envConfig(d.env, { seed: d.seed }).nations || [] : [];
    var row = h('div', { class: 'pg-row' }, h('span', { class: 'pg-l', text: 'Nations' }));
    var seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Number of nations' });
    [2, 3, 4, 5].forEach(function (k) {
      seg.appendChild(h('button', { type: 'button', 'aria-pressed': String(d.nations.length === k), text: String(k), onclick: function () {
        while (d.nations.length > k) d.nations.pop();
        var sysIds = Object.keys(G.SYSTEMS || {});
        while (d.nations.length < k) { var used = d.nations.map(function (x) { return x.system; }); var s0 = sysIds.filter(function (x) { return used.indexOf(x) < 0; })[0] || sysIds[d.nations.length % sysIds.length]; d.nations.push({ system: s0, gov: base[d.nations.length] ? 'env' : 'human', safeguards: null }); }
        render();
      } }));
    });
    row.appendChild(seg);
    box.appendChild(row);
    var sysOpts = Object.keys(G.SYSTEMS || {}).map(function (k) { return [k, G.SYSTEMS[k].label || humanize(k)]; });
    d.nations.forEach(function (ns, i) {
      var b = base[i], sysDef = (G.SYSTEMS[ns.system] || {}).safeguards || {};
      var govOpts = GOVS.map(function (g) { return [g.id, g.label]; });
      if (b && b.system === ns.system) { var bg = b.governor || {}; govOpts.unshift(['env', 'As in scenario' + (bg.name ? ' (' + bg.name + ')' : '') + ': ' + (GOVS.filter(function (g) { return g.id === govPresetOf(bg); })[0] || {}).label]); }
      else if (ns.gov === 'env') ns.gov = govPresetOf(b && b.governor);
      var card = h('div', { class: 'pg-nation' });
      card.appendChild(h('div', { class: 'pg-nhead' }, h('strong', { text: 'Nation ' + (i + 1) }),
        sel(sysOpts, ns.system, function (v) { ns.system = v; render(); }, 'System for nation ' + (i + 1))));
      card.appendChild(sel(govOpts, ns.gov, function (v) { ns.gov = v; }, 'Governor for nation ' + (i + 1)));
      var chips = h('div', { class: 'pg-chips', role: 'group', 'aria-label': 'Safeguards' });
      SAFEGUARDS.forEach(function (k) {
        var cur = ns.safeguards && ns.safeguards[k] != null ? ns.safeguards[k] : (b && b.system === ns.system && b.safeguards && b.safeguards[k] != null ? b.safeguards[k] : !!sysDef[k]);
        var cb = h('input', { type: 'checkbox', checked: !!cur, onchange: function () { ns.safeguards = ns.safeguards || {}; ns.safeguards[k] = cb.checked; } });
        chips.appendChild(h('label', { class: 'chip' }, cb, SG_LABEL[k] || humanize(k)));
      });
      card.appendChild(chips);
      box.appendChild(card);
    });
    var seed = h('input', { type: 'number', min: 1, value: d.seed, 'aria-label': 'Seed', onchange: function () { d.seed = Math.max(1, Math.round(+seed.value) || 1); } });
    box.appendChild(h('div', { class: 'pg-row' }, h('span', { class: 'pg-l', text: 'Seed' }), seed,
      h('button', { type: 'button', class: 'btn btn-sm', text: 'Random', onclick: function () { d.seed = Math.floor(Math.random() * 99999) + 1; seed.value = d.seed; } })));
    box.appendChild(h('p', { class: 'pg-hint', text: 'Same setup and seed = the same story, every time.' }));
    box.appendChild(runBar());
  }
  function paramControl(m, k, ps, val, set) {
    if (ps.type === 'boolean') { var cb = h('input', { type: 'checkbox', checked: !!val, onchange: function () { set(cb.checked); } }); return cb; }
    if (ps.options) return sel(ps.options.map(function (o) { return [o, humanize(o)]; }), val, set, k);
    if (ps.type === 'list') { var t = h('input', { type: 'text', value: (val || []).join(', '), onchange: function () { set(t.value.split(/[ ,]+/).filter(Boolean).map(Number).filter(function (x) { return isFinite(x); })); } }); return t; }
    if (ps.type === 'number') {
      var step = ps.integer ? 1 : (ps.max != null && ps.min != null ? (ps.max - ps.min) / 100 : 0.01);
      var n = h('input', { type: 'number', value: val, min: ps.min, max: ps.max, step: step, onchange: function () { var v = +n.value; if (ps.min != null) v = Math.max(ps.min, v); if (ps.max != null) v = Math.min(ps.max, v); if (ps.integer) v = Math.round(v); set(v); } });
      return n;
    }
    var s = h('input', { type: 'text', value: val == null ? '' : val, onchange: function () { set(s.value); } }); return s;
  }
  function renderMods(box) {
    var d = ensureDraft(), ms = modList(), cfgMods = (function () { try { return G.normalizeMods(buildConfig(d).mods, {}); } catch (e) { return null; } })();
    var groups = {};
    ms.forEach(function (m) { (groups[catOf(m)] = groups[catOf(m)] || []).push(m); });
    var cats = Object.keys(groups).sort(function (a, b) { var ia = CAT_ORDER.indexOf(a), ib = CAT_ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || (a < b ? -1 : 1); });
    var err = null;
    try { G.normalizeMods(buildConfig(d).mods, buildConfig(d).world); } catch (e) { err = e.message; }
    if (err) box.appendChild(h('p', { class: 'pg-err', text: err }));
    cats.forEach(function (cat) {
      var det = h('details', { class: 'pg-cat', open: cat !== 'Realism (v2 world)' || undefined });
      det.appendChild(h('summary', { text: cat + ' (' + groups[cat].length + ')' }));
      if (cat === 'Realism (v2 world)') det.appendChild(h('button', { type: 'button', class: 'btn btn-sm', text: 'All realism mods on', onclick: function () { groups[cat].forEach(function (m) { d.mods[m.id] = true; }); render(); } }));
      groups[cat].forEach(function (m) {
        var cur = cfgMods && cfgMods[m.id], on = d.mods[m.id] != null ? (d.mods[m.id] !== false && !(d.mods[m.id] && d.mods[m.id].on === false)) : !!(cur ? cur.on : m.defaults);
        var params = (d.mods[m.id] && typeof d.mods[m.id] === 'object') ? (d.mods[m.id].params || d.mods[m.id]) : (cur && cur.params) || {};
        var cb = h('input', { type: 'checkbox', role: 'switch', checked: on, onchange: function () { d.mods[m.id] = cb.checked ? (Object.keys(m.params || {}).length ? { on: true, params: clone(params) } : true) : false; render(); } });
        var it = h('div', { class: 'pg-mod' }, h('label', { class: 'switch' }, h('span', null, h('b', { text: m.name || humanize(m.id) }), m.about ? h('small', { text: m.about }) : null), cb));
        if (m.requires && m.requires.length) it.appendChild(h('small', { class: 'pg-dep', text: 'Needs: ' + m.requires.join(', ') }));
        if (m.conflicts && m.conflicts.length) it.appendChild(h('small', { class: 'pg-dep', text: 'Cannot run with: ' + m.conflicts.join(', ') }));
        if (on && Object.keys(m.params || {}).length) {
          var grid = h('div', { class: 'pg-params' });
          Object.keys(m.params).forEach(function (k) {
            var ps = m.params[k], val = params[k] !== undefined ? params[k] : ps.default;
            grid.appendChild(h('label', { title: ps.about || '' }, h('span', { text: humanize(k) }), paramControl(m, k, ps, val, function (v) { var p2 = clone(params); p2[k] = v; d.mods[m.id] = { on: true, params: p2 }; })));
          });
          it.appendChild(grid);
        }
        det.appendChild(it);
      });
      box.appendChild(det);
    });
    box.appendChild(runBar('Mods apply when the run starts. To change a rule mid-run, pass a law.'));
  }
  function renderLaws(box) {
    var w = A.world(), laws = lawList(), round = w ? w.state.round : 0;
    box.appendChild(h('p', { class: 'pg-hint', text: 'Pass a law now, between rounds. It shows as a big LAW banner on the map and goes into the share link with its round, so a replay passes it at the same moment.' }));
    var name = h('input', { type: 'text', maxlength: '48', placeholder: 'Law name, e.g. a viewer comment', value: PG.custom, oninput: function () { PG.custom = name.value; } });
    box.appendChild(h('label', { class: 'pg-l', text: 'Name on the banner (optional)' }));
    box.appendChild(name);
    var list = h('div', { class: 'pg-laws' });
    if (!laws.length) list.appendChild(h('p', { class: 'pg-hint', text: 'No laws available: this page has no law library and no mods to switch.' }));
    laws.forEach(function (l) {
      var passed = (PG.spec && PG.spec.laws || []).some(function (x) { return x.id === l.id; });
      list.appendChild(h('div', { class: 'pg-law' + (passed ? ' is-passed' : '') },
        h('div', null, h('b', { text: l.name }), l.about ? h('small', { text: l.about }) : null),
        h('button', { type: 'button', class: 'btn btn-sm' + (passed ? '' : ' btn-primary'), text: passed ? 'Passed' : 'Pass now', disabled: passed || !w, onclick: function () {
          var nm = (PG.custom || '').trim();
          if (passLaw(nm ? Object.assign({}, l, { name: nm }) : l)) { PG.custom = ''; status('Law passed in round ' + round + '.'); }
        } })));
    });
    box.appendChild(list);
    var done = (PG.spec && PG.spec.laws) || [];
    if (done.length) {
      box.appendChild(h('h4', { class: 'pg-h', text: 'Passed in this run' }));
      var ol = h('ol', { class: 'pg-done' });
      done.forEach(function (l, i) { ol.appendChild(h('li', { text: 'Law #' + (i + 1) + ', round ' + l.r + ': ' + l.name })); });
      box.appendChild(ol);
    }
  }
  function renderLook(box) {
    var look = Object.assign({ pack: A.pack ? A.pack() : 'village' }, A.look ? A.look() : {});
    function segOf(label, key, opts) {
      var s = h('div', { class: 'seg', role: 'group', 'aria-label': label });
      opts.forEach(function (o) {
        s.appendChild(h('button', { type: 'button', 'aria-pressed': String(look[key] === o[0]), text: o[1], onclick: function () {
          var nl = {}; nl[key] = o[0]; applyLook(Object.assign({}, nl));
          if (PG.spec) PG.spec.look = Object.assign({}, PG.spec.look || {}, nl);
          if (draft) draft.look = Object.assign({}, draft.look || {}, nl);
          setTimeout(render, 60);
        } }));
      });
      return h('div', { class: 'pg-row' }, h('span', { class: 'pg-l', text: label }), s);
    }
    var packs = [['village', 'Village'], ['chart', 'Chart']];
    var lz = document.querySelector('#mapModeSeg button[data-pack="limezu"]');
    if (lz && !lz.hidden) packs.splice(1, 0, ['limezu', 'LimeZu']);
    box.appendChild(segOf('Pack', 'pack', packs));
    box.appendChild(segOf('Map', 'map', [['valley', 'Valley'], ['islands', 'Islands']]));
    box.appendChild(segOf('Colours', 'palette', [['soft', 'Soft'], ['bright', 'Bright']]));
    box.appendChild(h('p', { class: 'pg-hint', text: 'Valley: towns on one field with a river and a shared forest. Islands: each town on its own island, boats carry trade and people between the docks.' }));
  }
  function renderShare(box) {
    var spec = A.shareSpec(), url = shareUrl(spec);
    box.appendChild(h('p', { class: 'pg-hint', text: 'This link restores the same setup, seed, mods, laws (at the same rounds) and look. Paste it into a browser to replay the run, or give it to the video recorder.' }));
    var ta = h('textarea', { class: 'pg-link', readonly: true, rows: 4, text: url });
    box.appendChild(ta);
    box.appendChild(h('div', { class: 'pg-run' },
      h('button', { type: 'button', class: 'btn btn-primary', text: 'Copy link', onclick: function () {
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { status('Link copied.'); }, function () { ta.select(); try { document.execCommand('copy'); status('Link copied.'); } catch (e) { status('Select the link and copy it.'); } });
      } }),
      h('button', { type: 'button', class: 'btn btn-sm', text: 'Replay from round 0', onclick: function () { run(clone(spec)); } })));
    box.appendChild(h('p', { class: 'pg-hint faint', text: (spec.laws || []).length + ' law(s), seed ' + spec.seed + ', ' + (spec.nations || []).length + ' nations, ' + Math.round(url.length / 100) / 10 + ' KB.' }));
  }

  function mount() {
    var bar = $('#topbar .tb-group:last-child') || $('#topbar');
    var btn = h('button', { id: 'pgBtn', type: 'button', class: 'btn btn-toggle', 'aria-pressed': 'false', 'aria-controls': 'pg', text: 'Playground', onclick: function () { setOpen(!PG.open); } });
    bar.insertBefore(btn, bar.firstChild);
    var panel = h('aside', { id: 'pg', class: 'pg', hidden: true, 'aria-label': 'Playground' },
      h('div', { class: 'pg-head' }, h('strong', { text: 'Playground' }), h('span', { id: 'pgStatus', class: 'pg-status', 'aria-live': 'polite' }),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'aria-label': 'Close playground', text: 'Close', onclick: function () { setOpen(false); } })),
      h('div', { id: 'pgTabs', class: 'pg-tabs', role: 'tablist' }),
      h('div', { id: 'pgBody', class: 'pg-body' }));
    var main = $('#main');
    main.insertBefore(panel, main.firstChild);
    var want = q('pg') === '1' || (q('pg') !== '0' && LS.get('open', false) === true);
    setOpen(want);
    // keep the panel's round counter and law list fresh while it is open
    A.on && A.on('afterStep', function () { if (PG.open && PG.tab === 'laws') render(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
