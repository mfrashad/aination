/* AI Nation: town numbers panel for "comment a law" clips (Ori's format). Browser only; a storyboard loads it with an
 * eval cue (see tools/storyboards/town-no-laws.js).
 *
 * Under the map it shows one town's live numbers (true engine metrics of the nation, read each frame):
 *   POVERTY (%), INEQUALITY (income Gini), OUT OF WORK (%), WELLBEING (0-100), FOREST (shared forest and lake left, %)
 * and the laws passed so far (the playground's spec: name and round). mark(key) keeps the current value and round as
 * "before"; the cell then shows "R<n>: X" under the live value, so a before/after on screen is always the run's own
 * numbers and names the round it compares with.
 * Animation uses the page clock (requestAnimationFrame + performance.now), never CSS transitions.
 *
 * API (AINation.lawsHud):
 *   show({ nation: 'n1', top: 651, left: 12, right: 84, credit: ['line', ...], creditTop: 818 })
 *   hide()
 *   mark(key)          key: 'poverty' | 'gini' | 'unemployment' | 'welfare' | 'forest'; remembers the value now
 *   unmark(key|null)   forget one or all
 *   pulse(key, ms)     a ring round that cell for ms
 *   values()           the live values (as shown, unrounded) for checks
 */
(function () {
  'use strict';
  var A = window.AINation;
  if (!A) return;
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var CSS = [
    '#lh { position: fixed; z-index: 40; pointer-events: none; display: grid; gap: 7px; padding: 9px 12px 10px; border-radius: 13px; background: rgba(13, 22, 36, .95); border: 1px solid var(--line-2); box-shadow: 0 10px 30px #0008; color: var(--text); font-family: var(--font-body); }',
    '#lh .lh-head { display: flex; justify-content: space-between; align-items: baseline; font-family: var(--font-mono); font-size: 11.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--text-dim); white-space: nowrap; }',
    '#lh .lh-head b { color: var(--text); font-weight: 600; }',
    '#lh .lh-head .lh-n { color: #f0a840; font-weight: 700; }',
    '#lh .lh-nums { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }',
    '#lh .lh-c { display: grid; align-content: start; gap: 0; padding: 4px 6px 5px; border-radius: 7px; background: var(--surface-2); min-width: 0; }',
    '#lh .lh-c.lh-pulse { box-shadow: 0 0 0 2px var(--signal); }',
    '#lh .lh-c small { font-family: var(--font-mono); font-size: 8.5px; letter-spacing: .06em; text-transform: uppercase; color: var(--text-dim); font-weight: 600; white-space: nowrap; overflow: hidden; }',
    '#lh .lh-c b { font-family: var(--font-mono); font-size: 18px; font-weight: 600; line-height: 1.15; font-variant-numeric: tabular-nums; letter-spacing: -0.03em; white-space: nowrap; }',
    '#lh .lh-c i { font-style: normal; font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; color: var(--signal); white-space: nowrap; height: 13px; line-height: 13px; }',
    '#lh .lh-laws { display: flex; flex-wrap: wrap; gap: 5px; min-height: 22px; align-items: center; }',
    '#lh .lh-laws > span { font-family: var(--font-mono); font-size: 10px; font-weight: 600; padding: 3px 6px; border-radius: 6px; border: 1px solid #f0a84088; color: #f6f4ee; background: #f0a8401c; white-space: nowrap; }',
    '#lh .lh-laws > span em { font-style: normal; color: #f0a840; }',
    '#lh .lh-laws > .lh-none { border-color: var(--line-2); background: transparent; color: var(--text-dim); }',
    '#lhCredit { position: fixed; z-index: 40; pointer-events: none; font-family: var(--font-mono); font-size: 11px; line-height: 1.3; color: var(--text-dim); white-space: nowrap; }',
    '#lhCredit strong { color: var(--text); font-weight: 600; }'
  ].join('\n');

  var KEYS = [['poverty', 'Poverty'], ['gini', 'Inequality'], ['unemployment', 'Out of work'], ['welfare', 'Wellbeing'], ['forest', 'Forest']];
  var ST = { on: false, nid: 'n1', els: null, raf: 0, marks: {}, pulses: {} };

  function build() {
    if (ST.els) return ST.els;
    var st = h('style'); st.id = 'lhStyle'; st.textContent = CSS; document.head.appendChild(st);
    var box = h('div'); box.id = 'lh';
    var head = h('div', 'lh-head'), title = h('span'), right = h('span'); head.appendChild(title); head.appendChild(right);
    var nums = h('div', 'lh-nums'), cells = {};
    KEYS.forEach(function (k) {
      var c = h('div', 'lh-c'); c.appendChild(h('small', null, k[1])); var b = h('b', null, '--'), w = h('i'); c.appendChild(b); c.appendChild(w); nums.appendChild(c);
      cells[k[0]] = { box: c, v: b, was: w };
    });
    var laws = h('div', 'lh-laws');
    box.appendChild(head); box.appendChild(nums); box.appendChild(laws);
    var credit = h('div'); credit.id = 'lhCredit';
    document.body.appendChild(box); document.body.appendChild(credit);
    ST.els = { box: box, title: title, right: right, cells: cells, laws: laws, credit: credit, lawKey: null };
    return ST.els;
  }
  function nation() { var W = A.world(); if (!W) return null; var ns = W.state.nations; for (var i = 0; i < ns.length; i++) if (ns[i].id === ST.nid) return ns[i]; return null; }
  function values() {
    var W = A.world(), n = nation(); if (!n) return null;
    var M = n.metrics, cm = W.state.commons;
    return { round: W.state.round, people: n.citizens.length, poverty: M.poverty, gini: M.gini, unemployment: M.unemployment, welfare: M.welfare,
      forest: cm && cm.capacity ? 100 * cm.stock / cm.capacity : null };
  }
  function fmt(k, v) {
    if (v == null) return '--';
    if (k === 'gini') return (Math.round(v * 100) / 100).toFixed(2);
    if (k === 'forest') return Math.round(v) + '%';
    if (k === 'welfare') return (Math.round(v * 10) / 10).toFixed(1);
    return (Math.round(v * 10) / 10).toFixed(1) + '%';
  }
  function render(now) {
    var E = ST.els, V = values(), n = nation();
    if (!E || !V) return;
    E.title.innerHTML = ''; E.title.appendChild(h('b', null, n.name)); E.title.appendChild(document.createTextNode(' · ' + V.people + ' people · round ' + V.round));
    var spec = A.shareSpec ? A.shareSpec() : null, laws = (spec && spec.laws) || [];
    E.right.innerHTML = ''; E.right.appendChild(document.createTextNode('Laws ')); E.right.appendChild(h('span', 'lh-n', String(laws.length)));
    KEYS.forEach(function (k) {
      var c = E.cells[k[0]], m = ST.marks[k[0]];
      c.v.textContent = fmt(k[0], V[k[0]]);
      c.was.textContent = m != null ? 'R' + m.round + ': ' + fmt(k[0], m.v) : '';
      var p = ST.pulses[k[0]]; c.box.classList.toggle('lh-pulse', !!(p && now < p));
    });
    var key = laws.map(function (l) { return l.r + ':' + l.name; }).join('|');
    if (key !== E.lawKey) {
      E.lawKey = key; E.laws.innerHTML = '';
      if (!laws.length) E.laws.appendChild(h('span', 'lh-none', 'No laws yet'));
      laws.forEach(function (l, i) { var s = h('span'); s.appendChild(h('em', null, '#' + (i + 1) + ' ')); s.appendChild(document.createTextNode(l.name + ' · R' + l.r)); E.laws.appendChild(s); });
    }
  }
  function loop() { ST.raf = 0; if (!ST.on) return; render(performance.now()); ST.raf = requestAnimationFrame(loop); }

  A.lawsHud = {
    show: function (o) {
      o = o || {};
      var E = build();
      ST.nid = o.nation || ST.nid; ST.on = true;
      var l = (o.left != null ? o.left : 12) + 'px', r = (o.right != null ? o.right : 84) + 'px';
      E.box.style.top = (o.top != null ? o.top : 651) + 'px'; E.box.style.left = l; E.box.style.right = r; E.box.style.display = '';
      E.credit.style.top = (o.creditTop != null ? o.creditTop : 818) + 'px'; E.credit.style.left = l; E.credit.style.right = r;
      E.credit.innerHTML = '';
      (o.credit || []).forEach(function (t, i) { var d = h('div'); d.appendChild(i === o.credit.length - 1 ? h('strong', null, t) : document.createTextNode(t)); E.credit.appendChild(d); });
      E.credit.style.display = o.credit ? '' : 'none';
      render(performance.now());
      if (!ST.raf) ST.raf = requestAnimationFrame(loop);
      return true;
    },
    hide: function () { ST.on = false; if (ST.els) { ST.els.box.style.display = 'none'; ST.els.credit.style.display = 'none'; } },
    mark: function (key) { var V = values(); if (!V || !(key in V)) throw new Error('lawsHud.mark: unknown ' + key); ST.marks[key] = { v: V[key], round: V.round }; return V[key]; },
    unmark: function (key) { if (key) delete ST.marks[key]; else ST.marks = {}; return true; },
    pulse: function (key, ms) { ST.pulses[key] = performance.now() + (ms || 2500); return true; },
    values: values
  };
})();
