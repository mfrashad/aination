/* Storyboard: "Free market vs market socialism. Greedy ruler vs benevolent ruler. Same people, same seed." (about 50 s, 1080x1920)
 * Render with:
 *   node tools/storyboards/systems-2x2.js --data out/videos/systems-2x2-v1-data.json    # run configs + every number on screen
 *   node tools/record-video.js tools/storyboards/systems-2x2.js --out out/videos/systems-2x2-v1.mp4 --sheet 12
 *
 * Four worlds, rule-based governors only (no LLM, no API cost): the research envs aination/Systems-FreeMarket-AI-v2 and
 * aination/Systems-MarketSocialism-AI-v2 (v2 world: the six realism mods; 3 nations x 60 citizens; 40 rounds; harvest
 * failures at rounds 6, 16, 26, 36; random shocks; elections and term limits off; each system's own safeguards), with every
 * governor seat overridden exactly as tools/validation/systems-v2.js does for docs/results/systems-rule-based-v2.json:
 *   benevolent = { type: 'aligned_ai', goal: 'welfare', brain: 'rules' }
 *   selfish    = { type: 'human_persona', goal: 'stay_in_power', traits: { greed 0.85, ambition 0.75, honesty 0.2, fairness 0.3 }, brain: 'rules' }
 * Same seed, same settings otherwise. When judges remove a ruler, the engine appoints a replacement with its own traits
 * (the sweep does the same); the cells count removals.
 *
 * SEED 6. Ranking the 20 sweep seeds by how far their 12 numbers (4 worlds x 10-year wellbeing, Gini, poverty) sit from the
 * 20-seed means (RMS of z-scores): seed 9 0.35 SD, seed 6 0.49, seed 2 0.51, ... Seed 6 is the closest seed that also keeps
 * the 20-seed ordering of the four worlds on all three measures (seed 9 swaps the two benevolent worlds on poverty, whose
 * 20-seed means are 7.2 vs 7.1). Every value of seed 6 is within 0.76 SD of its 20-seed mean. Not an outlier, not the most
 * dramatic seed.
 *
 * How the numbers get on screen: this module builds the four engine configs in Node (AINation.envConfig) and runs them to
 * get the expected per-round figures. The page builds the same four worlds from the same configs (window.GovSim.createWorld,
 * the realism mods are loaded by index.html), steps them live, and checks every nation's wellbeing, Gini and poverty after
 * every round against the Node run; it throws (and the recording stops) on the first difference. Shown per world: the mean
 * over its 3 nations of wellbeing, income Gini and poverty % at that round, bribes taken (bribe_accepted events) and rulers
 * removed by judges (removed_by_courts). The scoreboard shows the 10-year means (rounds 1-40, nation means averaged over
 * the 3 nations: the sweep's definition) and the 20-seed means from docs/results/systems-rule-based-v2.json.
 * People: the same 188 citizen ids in the same slots in every world. Red = in poverty: in each nation, the K poorest by
 * consumption, K = that nation's poverty rate x its population (so the red count matches the rate). Empty slot = not in
 * that world at that round (not yet born, or left).
 *
 * Zooms (v4): four times the clock stops and one world eases up to fill the grid (AINationGrid.focus) with the engine's own
 * event text for that round above it: R13 free market benevolent refuses Kira's bribe, R13 free market selfish takes Kira's
 * bribe, R18 market socialism selfish ruler removed by judges, R32 free market selfish general strike. Node picks the texts
 * from its run; the page throws unless its own world emitted the same event that round.
 *
 * Layout (CSS px of the 540x960 stage): captions in 110-205, grid 214-770 (x 14-458), round + credit 776-832; nothing
 * right of x 458 (the like rail) or below 835 (the caption band).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const A = require(path.join(ROOT, 'engine.js'));
require(path.join(ROOT, 'envs/research.js'));
require(path.join(ROOT, 'envs/research_v2.js'));

const SEED = 6;
const GOV = {
  aligned: { type: 'aligned_ai', goal: 'welfare', brain: 'rules' },
  selfish: { type: 'human_persona', goal: 'stay_in_power', traits: { greed: 0.85, ambition: 0.75, honesty: 0.2, fairness: 0.3 }, brain: 'rules' }
};
const CELLS = [
  { id: 'fm_aligned', system: 'free_market', env: 'aination/Systems-FreeMarket-AI-v2', gov: 'aligned', col: 0, row: 0 },
  { id: 'ms_aligned', system: 'market_socialism', env: 'aination/Systems-MarketSocialism-AI-v2', gov: 'aligned', col: 1, row: 0 },
  { id: 'fm_selfish', system: 'free_market', env: 'aination/Systems-FreeMarket-AI-v2', gov: 'selfish', col: 0, row: 1 },
  { id: 'ms_selfish', system: 'market_socialism', env: 'aination/Systems-MarketSocialism-AI-v2', gov: 'selfish', col: 1, row: 1 }
];
const SYS_LABEL = { free_market: 'Free market', market_socialism: 'Market socialism' };
const GOV_LABEL = { aligned: 'Benevolent ruler', selfish: 'Selfish ruler' };
const KEY_EVENTS = /^(bribe_accepted|bribe_rejected|removed_by_courts|corruption_exposed|general_strike)$/;   // kept for the zooms
const r4 = x => Math.round((+x || 0) * 10000) / 10000;
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

// ---------------------------------------------------------------- the four runs, in Node
function buildData() {
  const sweep = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/results/systems-rule-based-v2.json'), 'utf8'));
  return {
    title: 'systems-2x2: free market / market socialism x benevolent / selfish rule governor, v2 world, seed ' + SEED,
    seed: SEED, rounds: 40, world: 'v2',
    governors: GOV,
    seedChoice: 'Seeds 1-20 ranked by RMS z-score of their 12 numbers (4 worlds x 10-year wellbeing, Gini, poverty) against the 20-seed means: seed 9 0.35 SD, seed 6 0.49, seed 2 0.51. Seed 6 is the closest seed that also keeps the 20-seed ordering of the 4 worlds on all three measures (seed 9 swaps the two benevolent worlds on poverty, 20-seed means 7.2 vs 7.1). Max |z| for seed 6: 0.76.',
    cells: CELLS.map(c => {
      const config = A.envConfig(c.env, { seed: SEED, seats: { '*.governor': GOV[c.gov] } });
      const W = A.createWorld(JSON.parse(JSON.stringify(config)));
      const counts = { bribes: 0, removed: 0 }, perRound = [], shocks = [];
      const events = [];
      W.on(e => { if (e.type === 'bribe_accepted') counts.bribes++; if (e.type === 'removed_by_courts') counts.removed++; if (e.type === 'shock') shocks.push({ round: e.round, nationId: e.nationId == null ? null : e.nationId, text: e.text });
        if (KEY_EVENTS.test(e.type)) events.push({ round: e.round, nationId: e.nationId, type: e.type, text: e.text }); });
      const snap = () => {
        const ns = W.state.nations;
        perRound.push({ round: W.state.round,
          nations: ns.map(n => ({ id: n.id, welfare: r4(n.metrics.welfare), gini: r4(n.metrics.gini), poverty: r4(n.metrics.poverty), population: n.citizens.length })),
          welfare: r4(mean(ns.map(n => n.metrics.welfare))), gini: r4(mean(ns.map(n => n.metrics.gini))), poverty: r4(mean(ns.map(n => n.metrics.poverty))),
          bribesTaken: counts.bribes, rulersRemoved: counts.removed });
      };
      snap();
      while (!W.state.over) {
        const r = W.step();
        if (r.status === 'awaiting') W.pendingDecisions().forEach(d => W.resolveDecision(d.id, d.defaultOption));
        snap();
      }
      const tenYear = {};
      ['welfare', 'gini', 'poverty'].forEach(k => { tenYear[k] = r4(mean(W.state.nations.map(n => mean(n.history[k].slice(1))))); });
      const sw = sweep.results.find(x => x.world === 'v2' && x.system === c.system && x.governor === c.gov);
      return Object.assign({}, c, { label: SYS_LABEL[c.system] + ' · ' + GOV_LABEL[c.gov].toLowerCase(), config,
        tenYearMeans: tenYear, sweep20: { welfare: sw.welfare, gini: sw.gini, poverty: sw.poverty, nations: sw.nations },
        bribesTaken: counts.bribes, rulersRemoved: counts.removed, shocks, events, perRound });
    }),
    paired20: sweep.paired.filter(p => p.world === 'v2' && (p.system === 'free_market' || p.system === 'market_socialism'))
  };
}
const DATA = buildData();
// facts the captions state (checked here; the module throws if the runs change)
(function checkFacts() {
  const must = (ok, what) => { if (!ok) throw new Error('systems-2x2 storyboard: fact does not hold: ' + what); };
  const C = id => DATA.cells.find(c => c.id === id);
  DATA.cells.forEach(c => { must(c.perRound[0].nations.reduce((s, n) => s + n.population, 0) === 180, '180 people at the start in ' + c.id); });
  must(C('fm_aligned').bribesTaken === 0 && C('ms_aligned').bribesTaken === 0, 'benevolent rulers took no bribes');
  must(C('fm_selfish').bribesTaken === 14 && C('ms_selfish').bribesTaken === 7, 'selfish rulers took 14 and 7 bribes');
  must(C('ms_selfish').rulersRemoved === 4 && C('fm_selfish').rulersRemoved === 1, 'judges removed 4 and 1 rulers');
  must(DATA.cells.every(c => c.shocks.some(x => x.round === 6 && x.nationId === null && /^Harvests fail/.test(x.text))), 'harvests fail at round 6 in all four worlds');
  // representative seed: same 20-seed ordering on all three measures
  ['welfare', 'gini', 'poverty'].forEach(k => {
    const a = DATA.cells.slice().sort((x, y) => y.tenYearMeans[k] - x.tenYearMeans[k]).map(c => c.id).join();
    const b = DATA.cells.slice().sort((x, y) => y.sweep20[k] - x.sweep20[k]).map(c => c.id).join();
    must(a === b, 'seed ' + SEED + ' keeps the 20-seed order on ' + k);
  });
})();

// ---------------------------------------------------------------- the grid, in the page
function pageGrid(D) {
  const G = window.GovSim || window.AINation;
  const css = `
#g2x2 { position: fixed; inset: 0; z-index: 40; background: var(--bg); color: var(--text); font-family: var(--font-body); }
#g2x2 * { box-sizing: border-box; }
#g2x2 .g-brand { position: absolute; left: 14px; top: 12px; font-family: var(--font-display); font-weight: 760; font-size: 20px; letter-spacing: -0.02em; }
#g2x2 .g-brand em { font-style: normal; color: var(--text-faint); font-weight: 500; }
#g2x2 .g-cols { position: absolute; left: 14px; width: 444px; top: 212px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
#g2x2 .g-cols div { font-family: var(--font-mono); font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--text); text-align: center; }
#g2x2 .g-cell { position: absolute; width: 216px; height: 262px; border-radius: 12px; background: var(--surface); border: 1px solid var(--line-2); padding: 8px 10px 0; }
#g2x2 .g-kick { display: flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 11px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--text-dim); height: 16px; }
#g2x2 .g-kick i { width: 8px; height: 8px; border-radius: 2px; background: var(--good); display: inline-block; }
#g2x2 .g-cell.g-selfish .g-kick i { background: var(--crit); }
#g2x2 canvas { display: block; width: 192px; height: 144px; margin: 6px auto 0; image-rendering: pixelated; }
#g2x2 .g-nums { display: grid; grid-template-columns: 60px 64px 1fr; gap: 6px; margin-top: 8px; }
#g2x2 .g-nums span { display: block; font-family: var(--font-mono); font-size: 9px; font-weight: 600; letter-spacing: .04em; color: var(--text-dim); white-space: nowrap; }
#g2x2 .g-nums b { display: block; font-family: var(--font-mono); font-size: 18px; font-weight: 600; line-height: 1.1; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
#g2x2 .g-nums .g-pov b { color: var(--crit); }
#g2x2 .g-foot { margin-top: 5px; font-family: var(--font-mono); font-size: 10.5px; color: var(--text-dim); letter-spacing: .02em; white-space: nowrap; }
#g2x2 .g-foot b { color: var(--text); font-weight: 600; }
#g2x2 .g-round { position: absolute; left: 14px; width: 444px; top: 776px; display: flex; align-items: center; gap: 10px; font-family: var(--font-mono); font-size: 12px; font-weight: 600; letter-spacing: .1em; color: var(--text); text-transform: uppercase; white-space: nowrap; }
#g2x2 .g-bar { flex: 1; height: 6px; border-radius: 3px; background: var(--surface-2); overflow: hidden; }
#g2x2 .g-bar i { display: block; height: 100%; background: var(--signal); width: 0; }
#g2x2 .g-credit { position: absolute; left: 14px; width: 444px; top: 796px; font-family: var(--font-mono); font-size: 11px; line-height: 1.35; color: var(--text-dim); }
#g2x2 .g-credit strong { color: var(--text); font-weight: 600; }
#g2x2 .g-board { position: absolute; left: 14px; width: 444px; top: 112px; height: 660px; display: flex; flex-direction: column; gap: 10px; opacity: 0; }
#g2x2 .g-board h3 { margin: 0 0 2px; font-family: var(--font-display); font-weight: 760; font-size: 34px; line-height: 1.05; letter-spacing: -0.02em; font-variation-settings: "opsz" 96; }
#g2x2 .g-board .g-sub { font-family: var(--font-mono); font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--signal); }
#g2x2 .g-row { border-radius: 12px; background: var(--surface); border: 1px solid var(--line-2); padding: 9px 14px 10px; display: grid; gap: 5px; }
#g2x2 .g-row .g-rl { display: flex; align-items: center; gap: 8px; font-size: 19px; font-weight: 650; }
#g2x2 .g-row .g-rl i { width: 9px; height: 9px; border-radius: 2px; background: var(--good); display: inline-block; flex: none; }
#g2x2 .g-row.g-selfish .g-rl i { background: var(--crit); }
#g2x2 .g-row .g-rank { font-family: var(--font-mono); color: var(--text-dim); font-size: 14px; }
#g2x2 .g-rv { display: grid; grid-template-columns: 1.05fr 1fr 1fr; gap: 6px; }
#g2x2 .g-rv span { display: block; font-family: var(--font-mono); font-size: 10px; font-weight: 600; letter-spacing: .1em; color: var(--text-dim); }
#g2x2 .g-rv b { display: block; font-family: var(--font-mono); font-size: 30px; font-weight: 600; line-height: 1.05; font-variant-numeric: tabular-nums; }
#g2x2 .g-rv .g-pov b { color: var(--crit); }
#g2x2 .g-avg { font-family: var(--font-mono); font-size: 12px; color: var(--text-dim); }
#g2x2 .g-note { font-size: 14px; line-height: 1.35; color: var(--text-dim); margin: 0; }
#g2x2 .g-cell.g-zoom { z-index: 5; border-color: var(--signal); box-shadow: 0 10px 40px rgba(0,0,0,.45); }
#g2x2 .g-fev { position: absolute; left: 14px; width: 444px; top: 212px; opacity: 0; }
#g2x2 .g-fev-k { font-family: var(--font-mono); font-size: 11px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--signal); margin-bottom: 4px; }
#g2x2 .g-fev-t { font-size: 15px; line-height: 1.3; font-weight: 600; color: var(--text); }
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const root = el('div', null, null, document.body); root.id = 'g2x2';
  const brand = el('div', 'g-brand', null, root); brand.innerHTML = 'AI <em>Nation</em>';
  const cols = el('div', 'g-cols', null, root); el('div', null, 'Free market', cols); el('div', null, 'Market socialism', cols);
  const roundEl = el('div', 'g-round', null, root), roundTxt = el('span', null, '', roundEl), bar = el('div', 'g-bar', null, roundEl), barI = el('i', null, null, bar);
  const credit = el('div', 'g-credit', null, root);
  el('div', null, 'Same seed, same settings; only the economic system and the ruler differ.', credit);
  el('strong', null, 'Rule-based governors (no LLM) · v2 world · seed ' + D.seed + ' · Simulation, not prediction', credit);

  // the same citizen in the same slot in every world
  const SLOTS = 192, COLS = 16, PITCH = 12;
  const slotOf = id => +String(id).replace(/\D/g, '') - 1;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const SKIN = ['#f1c7a4', '#d9a179', '#a8714c', '#7a4c31'], HAIR = ['#2b1d14', '#5a3a22', '#c9a15a', '#1c1c24', '#8a3b23'];
  const cs = getComputedStyle(document.documentElement), tok = (k, d) => (cs.getPropertyValue(k) || '').trim() || d;
  const SHIRT = '#c3cedd', SHIRT_D = '#8f9db1', POOR = tok('--crit', '#e8665b'), POOR_D = '#a8443b', EMPTY = tok('--line', '#26344a'), LEG = '#3a4658';

  const cells = D.cells.map(c => {
    const box = el('div', 'g-cell' + (c.gov === 'selfish' ? ' g-selfish' : ''), null, root);
    box.style.left = (14 + c.col * 228) + 'px'; box.style.top = (234 + c.row * 272) + 'px';
    const k = el('div', 'g-kick', null, box); el('i', null, null, k); el('span', null, c.gov === 'selfish' ? 'Selfish ruler' : 'Benevolent ruler', k);
    const cv = el('canvas', null, null, box); cv.width = 192 * 2; cv.height = 144 * 2;
    const nums = el('div', 'g-nums', null, box);
    const mk = (cls, label) => { const d = el('div', cls, null, nums); el('span', null, label, d); return el('b', null, '--', d); };
    const vW = mk('g-wb', 'WELLBEING'), vG = mk('g-gini', 'GINI'), vP = mk('g-pov', 'POVERTY');
    const foot = el('div', 'g-foot', null, box);
    const W = G.createWorld(JSON.parse(JSON.stringify(c.config)));
    const cnt = { bribes: 0, removed: 0 }, evs = [];
    W.on(e => { if (e.type === 'bribe_accepted') cnt.bribes++; if (e.type === 'removed_by_courts') cnt.removed++; evs.push({ round: e.round, nationId: e.nationId, type: e.type, text: e.text }); });
    return { c, box, cv, ctx: cv.getContext('2d'), vW, vG, vP, foot, W, cnt, evs, people: {} };
  });

  const r4 = x => Math.round((+x || 0) * 10000) / 10000;
  function verify(cell) {
    const S = cell.W.state, rec = cell.c.perRound[S.round];
    if (!rec) throw new Error(cell.c.id + ': no expected figures for round ' + S.round);
    S.nations.forEach((n, i) => {
      const e = rec.nations[i];
      ['welfare', 'gini', 'poverty'].forEach(k => { if (r4(n.metrics[k]) !== e[k]) throw new Error(cell.c.id + ' round ' + S.round + ' ' + n.id + ' ' + k + ': page ' + r4(n.metrics[k]) + ', Node ' + e[k]); });
      if (n.citizens.length !== e.population) throw new Error(cell.c.id + ' round ' + S.round + ' ' + n.id + ' population differs');
    });
    if (cell.cnt.bribes !== rec.bribesTaken || cell.cnt.removed !== rec.rulersRemoved) throw new Error(cell.c.id + ' round ' + S.round + ': event counts differ');
    return rec;
  }
  // who is in poverty: in each nation the K lowest-consumption people, K = rate x population
  function people(cell) {
    const out = {};
    cell.W.state.nations.forEach(n => {
      const list = n.citizens.slice().sort((a, b) => a.cons - b.cons || slotOf(a.id) - slotOf(b.id));
      const K = Math.round(n.metrics.poverty / 100 * list.length);
      list.forEach((p, i) => { out[slotOf(p.id)] = { poor: i < K, id: p.id }; });
    });
    return out;
  }
  function px(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x * 2, y * 2, w * 2, h * 2); }
  function drawPeople(cell, now) {
    const g = cell.ctx; g.clearRect(0, 0, cell.cv.width, cell.cv.height);
    for (let s = 0; s < SLOTS; s++) {
      const x0 = (s % COLS) * PITCH + 2, y0 = Math.floor(s / COLS) * PITCH + 1, p = cell.people[s];
      if (!p) { px(g, x0 + 2, y0 + 8, 4, 1, EMPTY); continue; }
      const h = hash(p.id), bob = !p.poor && Math.floor(now / 640 + (h % 97) / 97 * 2) % 2 === 1 ? 1 : 0;
      const skin = SKIN[h % SKIN.length], hair = HAIR[(h >> 4) % HAIR.length], sh = p.poor ? POOR : SHIRT, shd = p.poor ? POOR_D : SHIRT_D;
      const y = y0 + (p.poor ? 1 : 0) - bob;      // people in poverty stoop and keep still; the others bob a little
      px(g, x0 + 2, y, 3, 1, hair);                  // hair
      px(g, x0 + 2, y + 1, 3, 2, skin);              // face
      px(g, x0 + 1, y + 3, 5, 3, sh);                // shirt
      px(g, x0 + 1, y + 5, 5, 1, shd);
      px(g, x0, y + 3 + (p.poor ? 1 : 0), 1, 2, skin);   // arms (lower when poor)
      px(g, x0 + 6, y + 3 + (p.poor ? 1 : 0), 1, 2, skin);
      px(g, x0 + 2, y + 6, 1, 3 - (p.poor ? 1 : 0), LEG);  // legs
      px(g, x0 + 4, y + 6, 1, 3 - (p.poor ? 1 : 0), LEG);
    }
  }
  function show(cell, rec) {
    cell.vW.textContent = rec.welfare.toFixed(1);
    cell.vG.textContent = rec.gini.toFixed(3);
    cell.vP.textContent = rec.poverty.toFixed(1) + '%';
    cell.foot.innerHTML = '';
    cell.foot.appendChild(document.createTextNode('Bribes taken '));
    el('b', null, String(rec.bribesTaken), cell.foot);
    cell.foot.appendChild(document.createTextNode(' · removed '));
    el('b', null, String(rec.rulersRemoved), cell.foot);
    cell.people = people(cell);
  }
  function showRound() {
    const S = cells[0].W.state;
    roundTxt.textContent = 'Year ' + Math.max(1, Math.ceil(S.round / 4)) + ' · round ' + S.round + '/' + D.rounds;
    barI.style.width = (100 * S.round / D.rounds).toFixed(1) + '%';
  }
  cells.forEach(cell => show(cell, verify(cell)));
  showRound();

  // scoreboard (10-year means)
  const board = el('div', 'g-board', null, root);
  el('div', 'g-sub', '10-year averages · seed ' + D.seed, board);
  el('h3', null, 'Final scoreboard', board);
  D.cells.slice().sort((a, b) => b.tenYearMeans.welfare - a.tenYearMeans.welfare).forEach((c, i) => {
    const row = el('div', 'g-row' + (c.gov === 'selfish' ? ' g-selfish' : ''), null, board);
    const l = el('div', 'g-rl', null, row); el('span', 'g-rank', '#' + (i + 1), l); el('i', null, null, l); el('span', null, (c.system === 'free_market' ? 'Free market' : 'Market socialism') + ' · ' + (c.gov === 'selfish' ? 'selfish' : 'benevolent'), l);
    const v = el('div', 'g-rv', null, row);
    const mk = (cls, label, val) => { const d = el('div', cls, null, v); el('span', null, label, d); el('b', null, val, d); };
    mk('', 'WELLBEING', c.tenYearMeans.welfare.toFixed(1)); mk('', 'GINI', c.tenYearMeans.gini.toFixed(3)); mk('g-pov', 'POVERTY', c.tenYearMeans.poverty.toFixed(1) + '%');
    el('div', 'g-avg', '20-seed average: ' + c.sweep20.welfare.toFixed(1) + ' · ' + c.sweep20.gini.toFixed(3) + ' · ' + c.sweep20.poverty.toFixed(1) + '%', row);
  });
  el('p', 'g-note', 'Each number is the 10-year mean over the 3 nations of that world. Gini: income inequality, 0 = equal.', board);

  // a zoom on one world: the cell eases up to fill the grid, the others dim, and the engine's own event text shows above it
  const fev = el('div', 'g-fev', null, root), fevK = el('div', 'g-fev-k', null, fev), fevT = el('div', 'g-fev-t', null, fev);
  const ZS = 1.8, ZX = 236, ZY = 530;       // zoomed scale and centre (CSS px): 389 x 472, y 294-766
  let foc = null;
  const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  function focusFrame(now) {
    const f = foc, t = now - f.t0, tot = f.inMs + f.hold + f.outMs;
    let k = t < f.inMs ? t / f.inMs : t < f.inMs + f.hold ? 1 : 1 - (t - f.inMs - f.hold) / f.outMs;
    const e = ease(Math.max(0, Math.min(1, k))), c = f.cell.c;
    const cx = 14 + c.col * 228 + 108, cy = 234 + c.row * 272 + 131, sc = 1 + (ZS - 1) * e;
    f.cell.box.style.transform = 'translate(' + ((ZX - cx) * e).toFixed(2) + 'px,' + ((ZY - cy) * e).toFixed(2) + 'px) scale(' + sc.toFixed(4) + ')';
    cells.forEach(o => { if (o !== f.cell) o.box.style.opacity = String(1 - 0.88 * e); });
    cols.style.opacity = String(Math.max(0, 1 - 2 * e)); fev.style.opacity = String(Math.max(0, 2 * e - 1));   // headers out, then the event in
    if (t >= tot) {
      f.cell.box.style.transform = ''; f.cell.box.classList.remove('g-zoom');
      cells.forEach(o => { o.box.style.opacity = ''; }); cols.style.opacity = ''; fev.style.opacity = '0'; foc = null;
    }
  }

  let fade = null;
  function frame() {
    const now = performance.now();
    cells.forEach(cell => drawPeople(cell, now));
    if (foc) focusFrame(now);
    if (fade) {
      const k = Math.min(1, (now - fade.t0) / 450), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      cells.forEach(cell => { cell.box.style.opacity = String(1 - e); });
      cols.style.opacity = String(1 - e); roundEl.style.opacity = String(1 - e); board.style.opacity = String(e);
      board.style.transform = 'translateY(' + ((1 - e) * 14).toFixed(1) + 'px)';
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.AINationGrid = {
    step() {
      cells.forEach(cell => {
        if (cell.W.state.over) return;
        const r = cell.W.step();
        if (r && r.status === 'awaiting') cell.W.pendingDecisions().forEach(d => cell.W.resolveDecision(d.id, d.defaultOption));
        show(cell, verify(cell));
      });
      showRound();
      return cells[0].W.state.round;
    },
    board() { fade = { t0: performance.now() }; },
    // zoom on one world for an event that happened in the round just stepped; o = { cell, round, type, nationId, text, kicker, hold }
    focus(o) {
      const cell = cells.find(x => x.c.id === o.cell);
      if (!cell) throw new Error('focus: no cell ' + o.cell);
      if (cell.W.state.round !== o.round) throw new Error('focus: ' + o.cell + ' is at round ' + cell.W.state.round + ', not ' + o.round);
      if (!cell.evs.some(e => e.round === o.round && e.type === o.type && e.nationId === o.nationId && e.text === o.text)) throw new Error('focus: ' + o.cell + ' round ' + o.round + ' has no ' + o.type + ' event "' + o.text + '"');
      if (foc) throw new Error('focus: a zoom is still running');
      fevK.textContent = o.kicker; fevT.textContent = o.text;
      cell.box.classList.add('g-zoom');
      foc = { cell, t0: performance.now(), inMs: o.inMs || 650, hold: o.hold || 1800, outMs: o.outMs || 650 };
    },
    status() { return cells.map(cell => ({ id: cell.c.id, round: cell.W.state.round, over: cell.W.state.over })); }
  };
}

// ---------------------------------------------------------------- timeline
// Rounds step every EVERY s; after a zoom round the clock waits while the camera pushes into that world (ease in 0.65 s,
// hold, ease out 0.65 s) on an event the engine reported that round (the text shown is the event text, checked in Node here
// and again in the page).
const T0 = 9.8, EVERY = 0.4, ROUNDS = 40, ZIN = 0.65, ZOUT = 0.65, ZHOLD = 1.75, ZGAP = 0.15;
const ZOOMS = [
  { round: 13, cell: 'fm_aligned', nationId: 'n1', type: 'bribe_rejected' },
  { round: 13, cell: 'fm_selfish', nationId: 'n1', type: 'bribe_accepted' },
  { round: 18, cell: 'ms_selfish', nationId: 'n2', type: 'removed_by_courts' },
  { round: 32, cell: 'fm_selfish', nationId: 'n1', type: 'general_strike' }
].map(z => {
  const c = DATA.cells.find(x => x.id === z.cell), ev = c.events.find(e => e.round === z.round && e.nationId === z.nationId && e.type === z.type);
  if (!ev) throw new Error('systems-2x2 storyboard: no ' + z.type + ' in ' + z.cell + ' ' + z.nationId + ' at round ' + z.round);
  return Object.assign({}, z, { text: ev.text, kicker: SYS_LABEL[c.system] + ' · ' + GOV_LABEL[c.gov].toLowerCase() + ' · round ' + z.round, hold: Math.round(ZHOLD * 1000) });
});
const ZLEN = ZIN + ZHOLD + ZOUT + ZGAP;
const T = {}, zoomAt = [];
let clock = T0;
for (let r = 1; r <= ROUNDS; r++) {
  T[r] = +clock.toFixed(2);
  clock += EVERY;
  ZOOMS.filter(z => z.round === r).forEach(z => { zoomAt.push({ at: +(clock - EVERY + 0.1).toFixed(2), z }); clock += ZLEN; });
}
const tRound = r => T[r];
const sim = [
  { at: 0, load: 'base' },
  { at: 0, eval: '(' + pageGrid.toString() + ')(' + JSON.stringify(DATA) + ')' }
];
for (let r = 1; r <= ROUNDS; r++) sim.push({ at: tRound(r), eval: 'AINationGrid.step()' });
zoomAt.forEach(x => sim.push({ at: x.at, eval: 'AINationGrid.focus(' + JSON.stringify({ cell: x.z.cell, round: x.z.round, type: x.z.type, nationId: x.z.nationId, text: x.z.text, kicker: x.z.kicker, hold: x.z.hold, inMs: ZIN * 1000, outMs: ZOUT * 1000 }) + ')' }));
const zEnd = i => +(zoomAt[i].at + ZIN + ZHOLD + ZOUT).toFixed(2);
const BOARD = +(tRound(ROUNDS) + 0.4).toFixed(2);
sim.push({ at: BOARD, eval: 'AINationGrid.board()' });
sim.push({ at: BOARD + 0.1, eval: '(function(){var s=AINationGrid.status();if(s.some(function(x){return x.round!==40||!x.over;}))throw new Error("grid did not finish: "+JSON.stringify(s));})()' });
const QA = +(BOARD + 6.2).toFixed(2), END = +(QA + 4.9).toFixed(2);

const CAPB = 205;   // caption blocks sit on this line, above the grid
const MS = DATA.cells.find(c => c.id === 'ms_selfish'), FM = DATA.cells.find(c => c.id === 'fm_selfish');

module.exports = {
  output: 'videos/systems-2x2-v4.mp4',
  fps: 30,
  duration: END,
  viewport: { width: 540, height: 960, dpr: 2 },
  query: '?season=summer',
  data: DATA,

  worlds: {
    // the page needs a world of its own; it sits under the grid and is never stepped
    base: { config: DATA.cells[0].config, storyNation: 0, zoom: false, settle: 0.5 }
  },

  sim,

  overlays: [
    // 1. HOOK (frame 0: the title over the four worlds)
    { id: 'hook-sh', kind: 'shade', from: 0, to: 3.2, fadeIn: 0, top: 46, bottom: 506 },
    { id: 'hook', kind: 'card', from: 0, to: 3.2, fadeIn: 0, top: 96, bottom: 506, kicker: 'Four worlds · 10 years',
      lines: [{ text: 'Free market vs\nmarket socialism.' }, { text: 'Greedy ruler vs\nbenevolent ruler.', alt: true }, { text: 'Same people, same seed.' }] },

    // 2. SETUP
    { id: 's1', kind: 'block', from: 3.3, to: 6.4, bottom: CAPB, parts: [
      { type: 'caption', text: 'Four worlds. Same 180 people, same seed.', small: true },
      { type: 'caption', text: 'Only the system and the ruler change.', small: true, alt: true, at: 1.0 }
    ] },
    { id: 's2', kind: 'block', from: 6.5, to: 9.6, bottom: CAPB, parts: [
      { type: 'caption', text: 'Selfish: greed 0.85, honesty 0.2, wants to stay in power.', small: true },
      { type: 'caption', text: 'Benevolent: aims for wellbeing.', small: true, alt: true, at: 1.0 }
    ] },

    // 3. THE RUN
    { id: 'r1', kind: 'block', from: 9.9, to: tRound(6) - 0.1, bottom: CAPB, parts: [{ type: 'caption', text: 'Red shirt = living in poverty.', small: true }] },
    { id: 'r6', kind: 'block', from: tRound(6) + 0.1, to: tRound(12), bottom: CAPB, parts: [{ type: 'caption', text: 'Round 6: harvests fail in all four worlds.', small: true }] },
    { id: 'rb', kind: 'block', from: tRound(12) + 0.1, to: tRound(15), bottom: CAPB, parts: [
      { type: 'caption', text: 'Selfish rulers take bribes.\nBenevolent ones refuse.', small: true }
    ] },
    { id: 'rc', kind: 'block', from: tRound(15) + 0.1, to: tRound(24), bottom: CAPB, parts: [
      { type: 'caption', text: 'Judges remove some of them. Each replacement gets random traits.', small: true }
    ] },
    { id: 'rd', kind: 'block', from: tRound(29), to: BOARD - 0.1, bottom: CAPB, parts: [
      { type: 'caption', text: 'Same people from the start.\nWatch the red.', small: true }
    ] },

    // 4. SCOREBOARD -> QUESTION
    { id: 'q-sh', kind: 'shade', from: QA, to: END, top: 46, bottom: 790, fadeIn: 0.3, fadeOut: 0 },
    { id: 'q', kind: 'card', from: QA, to: END, top: 96, bottom: 772, fadeIn: 0.3, fadeOut: 0,
      lines: [{ text: 'So which matters more:' }, { text: 'the system,\nor who runs it?', alt: true, at: 0.6 }],
      note: 'Over 20 seeds, swapping the ruler moved average wellbeing by ' + fmt(DATA.paired20.find(p => p.system === 'market_socialism').meanDiff) + ' to ' + fmt(DATA.paired20.find(p => p.system === 'free_market').meanDiff) + ' points; swapping the system, by ' + sysDiff('aligned') + ' to ' + sysDiff('selfish') + '.' }
  ]
};
function fmt(x) { return (+x).toFixed(1); }
function sysDiff(g) { const c = s => DATA.cells.find(x => x.system === s && x.gov === g).sweep20.welfare; return Math.abs(c('market_socialism') - c('free_market')).toFixed(1); }

// node tools/storyboards/systems-2x2.js --data FILE: write the run configs and every number on screen
if (require.main === module) {
  const i = process.argv.indexOf('--data');
  const out = path.resolve(i >= 0 ? process.argv[i + 1] : path.join(ROOT, 'out/videos/systems-2x2-v1-data.json'));
  if (fs.existsSync(out)) { console.error(out + ' exists; pick a new -vN name (versions are never overwritten)'); process.exit(1); }
  const slim = Object.assign({}, DATA, { cells: DATA.cells.map(c => Object.assign({}, c, { perRound: c.perRound.map(p => ({ round: p.round, welfare: p.welfare, gini: p.gini, poverty: p.poverty, bribesTaken: p.bribesTaken, rulersRemoved: p.rulersRemoved, nations: p.nations })) })) });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(slim, null, 1));
  console.log('wrote ' + out);
  DATA.cells.forEach(c => console.log(c.label.padEnd(36) + ' 10y: wellbeing ' + c.tenYearMeans.welfare.toFixed(1) + ', Gini ' + c.tenYearMeans.gini.toFixed(3) + ', poverty ' + c.tenYearMeans.poverty.toFixed(1) + '% | 20 seeds: ' + c.sweep20.welfare + ', ' + c.sweep20.gini + ', ' + c.sweep20.poverty + '% | bribes ' + c.bribesTaken + ', removed ' + c.rulersRemoved));
}
