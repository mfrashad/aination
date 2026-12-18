/* AI Nation: "system meter" overlay for Manna (structural_reform) clips. Browser only, loaded after
 * tools/replay/story.js (a storyboard can load it with an eval cue, see tools/storyboards/manna-cp-ai-s1.js).
 *
 * It shows, for one nation, how its economy is organised right now, read live from the world each frame:
 *   WHO OWNS FIRMS   a stacked bar: public / private / worker-owned (state.mods.structural_reform[nid].state, coop)
 *                    and the workers' profit share
 *   WHO SETS PRICES  a dial from PLAN to MARKET (the mod's allocation dial, 0.9 plan ... 0.1 market) and the
 *                    changes under way with the months left
 *   NUMBERS          wellbeing, poverty, inequality (income Gini) and out of work: the nation's true metrics
 * Nothing here is recorded or computed separately: in a replay every value is the replayed world's, which
 * tools/replay/story.js checks against the episode each round.
 * Animation uses the page clock (requestAnimationFrame + performance.now), never CSS transitions.
 *
 * API (AINation.manna):
 *   show({ nation: 'n1', top: 652, left: 12, right: 84, credit: 'text', creditTop: 806, hideStamp: true })
 *   hide()
 *   pulse(key, ms)      key: 'own' | 'price' | 'welfare' | 'poverty' | 'gini' | 'unemployment' (a ring for ms)
 */
(function () {
  'use strict';
  var A = window.AINation;
  if (!A) return;
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  var CSS = [
    '#mo { position: fixed; z-index: 40; pointer-events: none; display: grid; gap: 6px; padding: 9px 12px 10px; border-radius: 13px; background: rgba(13, 22, 36, .95); border: 1px solid var(--line-2); box-shadow: 0 10px 30px #0008; color: var(--text); font-family: var(--font-body); }',
    '#mo .mo-head { display: flex; justify-content: space-between; align-items: baseline; font-family: var(--font-mono); font-size: 11.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--text-dim); white-space: nowrap; }',
    '#mo .mo-head b { color: var(--text); font-weight: 600; }',
    '#mo .mo-row { display: grid; grid-template-columns: 62px minmax(0, 1fr); align-items: center; column-gap: 8px; border-radius: 7px; }',
    '#mo .mo-row.mo-pulse { box-shadow: 0 0 0 2px var(--signal); }',
    '#mo .mo-l { font-family: var(--font-mono); font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--text-dim); font-weight: 600; white-space: nowrap; }',
    '#mo .mo-bar { position: relative; height: 18px; border-radius: 5px; overflow: hidden; background: var(--surface-2); display: flex; }',
    '#mo .mo-bar > span { display: block; height: 100%; }',
    '#mo .mo-pub { background: #d9634f; } #mo .mo-pri { background: #4f8fd9; } #mo .mo-coop { background: #5fbf8a; }',
    '#mo .mo-leg { grid-column: 2; display: flex; gap: 11px; margin-top: 3px; font-family: var(--font-mono); font-size: 11.5px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }',
    '#mo .mo-leg span::before { content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; background: var(--c); }',
    '#mo .mo-dial { position: relative; height: 18px; border-radius: 5px; background: linear-gradient(90deg, #d9634f40, #4f8fd940); border: 1px solid var(--line-2); }',
    '#mo .mo-dial em { position: absolute; top: 50%; transform: translateY(-50%); font-style: normal; font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; letter-spacing: .12em; color: var(--text-dim); }',
    '#mo .mo-dial em.mo-a { left: 7px; } #mo .mo-dial em.mo-b { right: 7px; }',
    '#mo .mo-dial em.mo-on { color: var(--text); }',
    '#mo .mo-knob { position: absolute; top: 2px; bottom: 2px; width: 16px; margin-left: -8px; border-radius: 4px; background: var(--signal); box-shadow: 0 0 0 2px #0b1220; }',
    '#mo .mo-st { font-family: var(--font-mono); font-size: 11.5px; line-height: 14px; height: 14px; color: var(--signal); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '#mo .mo-nums { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }',
    '#mo .mo-n { display: grid; gap: 0; padding: 3px 6px 4px; border-radius: 7px; background: var(--surface-2); }',
    '#mo .mo-n.mo-pulse { box-shadow: 0 0 0 2px var(--signal); }',
    '#mo .mo-n small { font-family: var(--font-mono); font-size: 9.5px; letter-spacing: .08em; text-transform: uppercase; color: var(--text-dim); font-weight: 600; white-space: nowrap; }',
    '#mo .mo-n b { font-family: var(--font-mono); font-size: 19px; font-weight: 600; line-height: 1.1; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }',
    '#moCredit { position: fixed; z-index: 40; pointer-events: none; font-family: var(--font-mono); font-size: 11px; line-height: 1.3; color: var(--text-dim); white-space: nowrap; }',
    '#moCredit strong { color: var(--text); font-weight: 600; }',
    '.mo-nostamp #rpStamp > * { visibility: hidden !important; }'
  ].join('\n');

  var ST = { on: false, nid: 'n1', els: null, raf: 0, shown: null, pulses: {} };
  var SHORT = { alloc_market: 'switch to market prices', alloc_caps: 'switch to price caps', alloc_plan: 'switch to a plan', own_public_down: 'sale of a fifth of firms', own_public_up: 'a fifth of firms made public',
    own_coop_up: 'a fifth of firms to their workers', own_coop_down: 'sale of worker-owned firms', profit_up: 'bigger workers\' profit share', profit_down: 'smaller workers\' profit share',
    dividend_up: 'bigger public dividend', dividend_down: 'smaller public dividend', ubi_up: 'higher basic income', ubi_down: 'lower basic income' };

  function build() {
    if (ST.els) return ST.els;
    var st = h('style'); st.id = 'moStyle'; st.textContent = CSS; document.head.appendChild(st);
    var box = h('div'); box.id = 'mo';
    var head = h('div', 'mo-head'), title = h('span'), rnd = h('span'); head.appendChild(title); head.appendChild(rnd);
    var own = h('div', 'mo-row'), bar = h('div', 'mo-bar'), bPub = h('span', 'mo-pub'), bPri = h('span', 'mo-pri'), bCoop = h('span', 'mo-coop');
    bar.appendChild(bPub); bar.appendChild(bPri); bar.appendChild(bCoop);
    var leg = h('div', 'mo-leg'), lPub = h('span'), lPri = h('span'), lCoop = h('span');
    lPub.style.setProperty('--c', '#d9634f'); lPri.style.setProperty('--c', '#4f8fd9'); lCoop.style.setProperty('--c', '#5fbf8a');
    leg.appendChild(lPub); leg.appendChild(lPri); leg.appendChild(lCoop);
    own.appendChild(h('span', 'mo-l', 'Owners')); own.appendChild(bar); own.appendChild(h('span')); own.appendChild(leg);
    var pr = h('div', 'mo-row'), dial = h('div', 'mo-dial'), dA = h('em', 'mo-a', 'PLAN'), dB = h('em', 'mo-b', 'MARKET'), knob = h('div', 'mo-knob');
    dial.appendChild(dA); dial.appendChild(dB); dial.appendChild(knob);
    pr.appendChild(h('span', 'mo-l', 'Prices')); pr.appendChild(dial);
    var stl = h('div', 'mo-st');
    var nums = h('div', 'mo-nums'), cells = {};
    [['welfare', 'Wellbeing'], ['poverty', 'Poverty'], ['gini', 'Inequality'], ['unemployment', 'Out of work']].forEach(function (k) {
      var c = h('div', 'mo-n'); c.appendChild(h('small', null, k[1])); var b = h('b', null, '--'); c.appendChild(b); nums.appendChild(c); cells[k[0]] = { box: c, v: b };
    });
    box.appendChild(head); box.appendChild(own); box.appendChild(pr); box.appendChild(stl); box.appendChild(nums);
    var credit = h('div'); credit.id = 'moCredit';
    document.body.appendChild(box); document.body.appendChild(credit);
    ST.els = { box: box, title: title, rnd: rnd, own: own, bPub: bPub, bPri: bPri, bCoop: bCoop, lPub: lPub, lPri: lPri, lCoop: lCoop, pr: pr, dA: dA, dB: dB, knob: knob, stl: stl, cells: cells, credit: credit };
    return ST.els;
  }

  function nation() { var W = A.world(); if (!W) return null; var ns = W.state.nations; for (var i = 0; i < ns.length; i++) if (ns[i].id === ST.nid) return ns[i]; return null; }
  function sysState() { var W = A.world(), m = W && W.state.mods && W.state.mods.structural_reform; return m ? m[ST.nid] || null : null; }
  function pct(x) { return Math.round(x * 100) + '%'; }

  function render(now) {
    var E = ST.els, n = nation(), st = sysState();
    if (!E || !n) return;
    var W = A.world(), pub = st ? st.state : n.policies.nationalisation / 100, coop = st ? st.coop : 0, pri = Math.max(0, 1 - pub - coop);
    var alloc = st ? st.alloc : (n.dials && n.dials.allocation) || 0.1, profit = st ? st.profit : 0;
    // ease the shown values toward the live ones (page clock)
    var tgt = { pub: pub, pri: pri, coop: coop, alloc: alloc };
    if (!ST.shown) ST.shown = Object.assign({}, tgt);
    var dt = ST.last ? clamp((now - ST.last) / 1000, 0, 0.1) : 0; ST.last = now;
    Object.keys(tgt).forEach(function (k) { ST.shown[k] += (tgt[k] - ST.shown[k]) * (1 - Math.exp(-dt * 6)); if (Math.abs(tgt[k] - ST.shown[k]) < 1e-4) ST.shown[k] = tgt[k]; });
    var S = ST.shown;
    E.title.innerHTML = ''; E.title.appendChild(h('b', null, n.name)); E.title.appendChild(document.createTextNode(' · how its economy runs'));
    E.rnd.textContent = 'Round ' + W.state.round;
    E.bPub.style.width = (S.pub * 100).toFixed(2) + '%'; E.bPri.style.width = (S.pri * 100).toFixed(2) + '%'; E.bCoop.style.width = (S.coop * 100).toFixed(2) + '%';
    E.lPub.textContent = 'Public ' + pct(pub); E.lPri.textContent = 'Private ' + pct(pri); E.lCoop.textContent = 'Worker-owned ' + pct(coop);
    var mode = alloc >= 0.5 ? 'plan' : n.policies.price_controls ? 'caps' : 'market';
    E.knob.style.left = (19 + 62 * clamp((0.9 - S.alloc) / 0.8, 0, 1)).toFixed(2) + '%';   // clear of the PLAN / MARKET words
    E.dA.classList.toggle('mo-on', mode === 'plan'); E.dB.classList.toggle('mo-on', mode !== 'plan');
    // the status line: changes under way (with the months left when there is one), else the profit share
    var rpy = (W.config && W.config.roundsPerYear) || 4, moves = st ? st.moves : [];
    var txt = moves.length === 1 ? 'Under way: ' + (SHORT[moves[0].id] || moves[0].id) + ' (' + Math.round(moves[0].left * 12 / rpy) + ' months left)'
      : moves.length > 1 ? 'Under way: ' + moves.map(function (m) { return SHORT[m.id] || m.id; }).join(', ')
      : profit > 1e-9 ? 'Workers get ' + pct(profit) + ' of private profits' : mode === 'caps' ? 'Market prices, with price caps' : '';
    E.stl.textContent = txt;
    var M = n.metrics;
    E.cells.welfare.v.textContent = (Math.round(M.welfare * 10) / 10).toFixed(1);
    E.cells.poverty.v.textContent = (Math.round(M.poverty * 10) / 10).toFixed(1) + '%';
    E.cells.gini.v.textContent = (Math.round(M.gini * 100) / 100).toFixed(2);
    E.cells.unemployment.v.textContent = (Math.round(M.unemployment * 10) / 10).toFixed(1) + '%';
    var on = function (k) { var p = ST.pulses[k]; return !!(p && now < p); };
    E.own.classList.toggle('mo-pulse', on('own')); E.pr.classList.toggle('mo-pulse', on('price'));
    Object.keys(E.cells).forEach(function (k) { E.cells[k].box.classList.toggle('mo-pulse', on(k)); });
  }
  function loop() { ST.raf = 0; if (!ST.on) return; render(performance.now()); ST.raf = requestAnimationFrame(loop); }

  A.manna = {
    show: function (o) {
      o = o || {};
      var E = build();
      ST.nid = o.nation || ST.nid; ST.on = true; ST.shown = null; ST.last = 0;
      E.box.style.top = (o.top != null ? o.top : 652) + 'px'; E.box.style.left = (o.left != null ? o.left : 12) + 'px'; E.box.style.right = (o.right != null ? o.right : 84) + 'px';
      E.box.style.display = '';
      E.credit.style.top = (o.creditTop != null ? o.creditTop : 806) + 'px'; E.credit.style.left = (o.left != null ? o.left : 12) + 'px'; E.credit.style.right = (o.right != null ? o.right : 84) + 'px';
      E.credit.innerHTML = '';
      (o.credit || []).forEach(function (t, i) { var d = h('div'); d.appendChild(i === o.credit.length - 1 ? h('strong', null, t) : document.createTextNode(t)); E.credit.appendChild(d); });
      E.credit.style.display = o.credit ? '' : 'none';
      document.documentElement.classList.toggle('mo-nostamp', o.hideStamp !== false);
      render(performance.now());
      if (!ST.raf) ST.raf = requestAnimationFrame(loop);
      return true;
    },
    hide: function () { ST.on = false; if (ST.els) { ST.els.box.style.display = 'none'; ST.els.credit.style.display = 'none'; } },
    pulse: function (key, ms) { ST.pulses[key] = performance.now() + (ms || 2500); return true; }
  };
})();
