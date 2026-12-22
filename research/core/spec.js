/*
 * What a research branch must declare, and the checks on it. UMD: window.AIR.spec, or module.exports.
 *
 * A spec is plain data: it is the pre-registration. See research/README.md for the full field list.
 *   validate(spec)      -> { errors: [...], warnings: [...] }
 *   cells(spec, name)   -> every cell of a design, as { factor: level }
 *   size(spec, name)    -> { cells, seeds, runsPerModel, models, runs }
 *   canonical(spec)     -> stable text of the spec, for hashing (functions are left out)
 */
(function (root, f) {
  var isN = typeof module === 'object' && module && module.exports;
  var api = f(isN ? require('./design.js') : root.AIR.design);
  if (isN) module.exports = api;
  else root.AIR.spec = api;
})(typeof window !== 'undefined' ? window : this, function (DESIGN) {
  'use strict';

  var CONTRASTS = ['paired', 'trend', 'interaction', 'level', 'share', 'custom'];
  var HOLDOUT = 1001;       // seeds from here on are kept for the main runs. Nobody looks at them before the spec is frozen.
  var DIRECTIONS = ['up', 'down', 'none', 'any'];

  function validate(s) {
    var errors = [], warnings = [];
    function need(ok, msg) { if (!ok) errors.push(msg); }
    function want(ok, msg) { if (!ok) warnings.push(msg); }

    ['id', 'title', 'status', 'version', 'question', 'plain', 'why'].forEach(function (k) { need(typeof s[k] === 'string' && s[k], 'missing ' + k); });
    need(['draft', 'frozen'].indexOf(s.status) >= 0, 'status must be draft or frozen');
    need(Array.isArray(s.theory) && s.theory.length >= 2, 'theory needs at least two entries');
    (s.theory || []).forEach(function (t, i) { need(t.claim && t.source, 'theory[' + i + '] needs claim and source'); });

    var factors = s.factors || {}, fids = Object.keys(factors);
    need(fids.length > 0, 'no factors');
    fids.forEach(function (id) {
      var x = factors[id];
      need(x.label && Array.isArray(x.levels) && x.levels.length >= 2, 'factor ' + id + ' needs a label and two or more levels');
      need(['treatment', 'dose', 'mechanism', 'control'].indexOf(x.kind) >= 0, 'factor ' + id + ' needs kind treatment | dose | mechanism | control');
    });
    need(fids.some(function (id) { return factors[id].capability; }), 'principle D: no factor is marked capability: true');

    (s.params || []).forEach(function (p) {
      need(p.id && p.label, 'a param has no id or label');
      need(isFinite(p.lo) && isFinite(p.def) && isFinite(p.hi) && p.lo <= p.def && p.def <= p.hi, 'param ' + p.id + ': need lo <= def <= hi');
      need(p.source, 'param ' + p.id + ' has no source (write "assumption" if there is none)');
      need(p.mechanism, 'param ' + p.id + ' does not say how it works');
      if (/assumption/i.test(p.source || '')) want(p.lo < p.hi, 'param ' + p.id + ' is an assumption and is not swept');
    });

    var outs = s.outcomes || [], oid = {};
    need(outs.length > 0, 'no outcomes');
    outs.forEach(function (o) {
      oid[o.id] = o;
      need(o.id && o.label && (o.good === 'up' || o.good === 'down' || o.good === 'neither'), 'outcome ' + o.id + ' needs label and good: up | down | neither');
    });
    need(outs.some(function (o) { return o.primary; }), 'no primary outcome');

    need((s.hypotheses || []).length > 0, 'no hypotheses');
    (s.hypotheses || []).forEach(function (h) {
      var w = 'hypothesis ' + h.id;
      ['id', 'claim', 'plain', 'outcome', 'supports_if', 'refutes_if', 'opposite_case'].forEach(function (k) { need(h[k], w + ' has no ' + k); });
      need(['free', 'llm'].indexOf(h.stage) >= 0, w + ' needs stage free | llm');
      need(!h.outcome || oid[h.outcome], w + ' names an unknown outcome ' + h.outcome);
      need(h.test && CONTRASTS.indexOf(h.test.type) >= 0, w + ' needs test.type (' + CONTRASTS.join(', ') + ')');
      need(DIRECTIONS.indexOf(h.direction) >= 0, w + ' needs direction (' + DIRECTIONS.join(', ') + ')');
      need(h.direction === 'any' || h.test && h.test.type === 'custom' || h.sesoi > 0 || oid[h.outcome] && oid[h.outcome].sesoi > 0, w + ' has no smallest effect that matters');
      if (h.stage === 'llm') need(h.power && h.power.kind, w + ' has no power plan');
      // models share seeds, so the seed is the unit (core/analyse.js). Four models on 20 seeds are 20 units with a smaller spread, not 80.
      if (h.power && h.power.n && s.designs && s.designs.main) need(h.power.n <= DESIGN.seeds(s.designs.main.seeds).length, w + ': power.n counts more than the seeds of the main design');
      checkLevels(h.test, factors, w, need);
    });

    var d = s.designs || {};
    need(d.free, 'no free design');
    need(d.pilot && d.main, 'need a pilot and a main design');
    Object.keys(d).forEach(function (k) {
      if (!d[k].cells) return;
      cells(s, k).forEach(function (c) { checkLevels({ at: c }, factors, 'design ' + k, need); });
      if (k !== 'main') need(DESIGN.seeds(d[k].seeds || 1).every(function (x) { return x < HOLDOUT; }), 'design ' + k + ' may not touch the hold-out seeds (' + HOLDOUT + ' and up)');
      if (k === 'main') need(DESIGN.seeds(d[k].seeds).every(function (x) { return x >= HOLDOUT; }), 'the main design must run on hold-out seeds (' + HOLDOUT + ' and up)');
      if (k !== 'free') need((d[k].models || []).length > 0, 'design ' + k + ' names no models');
    });
    if (d.main && d.main.models) want(new Set(d.main.models.map(function (m) { return String(m).split(/[-/]/)[0]; })).size >= 3, 'the main design should use three or more model families');

    need((s.seats || []).every(function (x) { return x.id && x.sees && x.chooses && x.benchmark; }), 'every seat needs id, sees, chooses and benchmark');
    (s.rewording || []).forEach(function (p) { need(Array.isArray(p) && p.length === 2 && p[0] && p[1], 'rewording needs [from, to] pairs'); });
    need((s.gates || []).length >= 1, 'no gates');
    need((s.threats || []).length >= 3, 'name at least three threats to validity');
    return { errors: errors, warnings: warnings };
  }

  function checkLevels(t, factors, where, need) {
    if (!t) return;
    ['a', 'b', 'at'].forEach(function (k) {
      if (!t[k] || typeof t[k] !== 'object' || Array.isArray(t[k])) return;
      Object.keys(t[k]).forEach(function (f) {
        need(factors[f], where + ': unknown factor ' + f);
        if (factors[f]) [].concat(t[k][f]).forEach(function (v) { need(factors[f].levels.indexOf(v) >= 0, where + ': ' + f + ' has no level ' + v); });
      });
    });
    if (t.type === 'trend') need(factors[t.factor], where + ': trend needs a known factor');
  }

  // cells: a cross { factor: [levels] }, or an explicit list of { factor: level }. Factors left out take their default.
  function cells(s, name) {
    var d = s.designs[name], base = {};
    Object.keys(s.factors).forEach(function (f) { base[f] = s.factors[f].def !== undefined ? s.factors[f].def : s.factors[f].levels[0]; });
    var list = Array.isArray(d.cells) ? d.cells : DESIGN.cross(d.cells);
    return list.map(function (c) { return Object.assign({}, base, c); });
  }

  function size(s, name) {
    var d = s.designs[name], c = d.cells ? cells(s, name).length : 0, n = DESIGN.seeds(d.seeds || 1).length, m = (d.models || []).length;
    return { cells: c, seeds: n, runsPerModel: c * n, models: m, runs: c * n * Math.max(1, m) };
  }

  // every BibTeX key the spec names as a source (name, year, word), so that `check` can look for it in the .bib files
  function sources(s) { var o = {}; (s.theory || []).concat(s.params || []).forEach(function (x) { (String(x.source || '').match(/\b[a-z]{2,}(19|20)\d\d[a-z0-9]+\b/g) || []).forEach(function (k) { o[k] = 1; }); }); return Object.keys(o); }

  function canonical(v) {
    if (typeof v === 'function' || v === undefined) return 'null';
    if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return k !== 'status' && typeof v[k] !== 'function'; }).map(function (k) { return JSON.stringify(k) + ':' + canonical(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }

  return { validate: validate, cells: cells, size: size, canonical: canonical, sources: sources, CONTRASTS: CONTRASTS, HOLDOUT: HOLDOUT };
});
