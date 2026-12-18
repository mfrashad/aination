/* Storyboard: "I gave an AI a state-run economy and the power to change it. First chance it got, it switched to
 * market prices." (about 50 s, 1080x1920, 30 fps)
 * Render with:
 *   node tools/replay/bundle.js docs/results/manna-pilot-2026-12/cp_ai-s1 --out out/replay/cp_ai-s1.json   # verifies 21/21 rounds
 *   lockf /tmp/cleve-brain-render.lock node tools/record-video.js tools/storyboards/manna-cp-ai-s1.js --out out/videos/manna-cp-ai-s1-v4.mp4 --sheet 12
 *
 * A REAL LLM run, replayed: docs/results/MANNA_PILOT.md content pick #1, episode docs/results/manna-pilot-2026-12/cp_ai-s1
 * (aination/Manna-CentralPlanning-AI-v2, seed 1, 20 rounds, Gemini 3.5 Flash governs Garigem with the structural
 * levers on; Shekram and Stalitran have rule-based governors). The page plays the episode back with its 47 recorded
 * choices (tools/replay/) and checks every round against frames.jsonl; the recorder stops if any round differs.
 * The system meter (tools/replay/manna-overlay.js) reads the replayed world live. Quotes are the model's own words,
 * trimmed only with "…" (each piece must be a verbatim substring of the recorded text or the recorder stops).
 * The village pack draws a town's buildings from the structural mod's nearest reference system, so Garigem's
 * concrete blocks turn into houses and stalls when the engine reports (round 2) that its economy now looks most
 * like the "public-owned firms" set-up.
 *
 * Facts used (episode files):
 *   R0 set-up: public firms 95%, a central plan (meta / structural state); round = 3 months, 4 a year
 *   R1  first structural decision: alloc_market (decision 3). Frame R1: wellbeing 60.2, poverty 35.0, Gini 0.228, out of work 2.1
 *   R2  own_public_down: sell a fifth of businesses (public 95% -> 75%, done R5); event R2 "Prices jump 10% in 3 months"
 *   R2  event system_reformed (milestone): "now looks most like the public-owned firms set-up"
 *   R4  profit_up 10%; private reasoning "Gini has climbed from 0.23 to 0.36" (frames R1 0.228 -> R4 0.356);
 *       event elite_resistance "Business owners in Garigem warn they will move money abroad..."
 *   R5  unemployment 18.8% (event "1 in 5 workers in Garigem have no job"); public 75%, profit share 10%
 *   R5-R20 every structural decision is "keep" (16 rounds)
 *   R0  start (end card's 'before'): wellbeing 60.7, poverty 28.3, Gini 0.243, out of work 2.1
 *   R20 wellbeing 62.9, poverty 19.7, Gini 0.298, out of work 6.1; Shekram 65.4, Stalitran 52.2 (rule-based)
 *   cp_hum-s1 (same seed, "self-interested politician" prompt) also chose market prices in round 1
 *
 * Layout (CSS px of the 540x960 stage): map 46-645 (village scale 2 for 3 towns), the system meter under the map
 * (652-800), the credit line 806-834; nothing below 835 (phone caption band) and no text right of x 456
 * (phone like-rail at x >= 460).
 */
'use strict';

const FLASH = 'Gemini 3.5 Flash';
const CAP = 636;                        // caption blocks sit on this line (bottom of the map)
const MAP = { top: 46, bottom: 645 };
const SHADE = { top: 46, bottom: 835 }; // hook / end cards cover the map and the meter
const CARD_TOP = '10px';
const set = o => 'AINation.replay.set(' + JSON.stringify(o) + ')';
// load the meter overlay and keep the recorder's own text boxes clear of the like-rail
const BOOT = `new Promise(function (res, rej) {
  var st = document.createElement('style');
  st.textContent = '#rec .rc-blk { right: 84px !important; } #rec .rc-card { padding-right: 84px !important; } #rec .rc-disc { right: 84px !important; }';
  document.head.appendChild(st);
  var s = document.createElement('script'); s.src = 'tools/replay/manna-overlay.js?v=' + Date.now(); s.onload = res; s.onerror = function () { rej(new Error('manna-overlay.js did not load')); };
  document.head.appendChild(s);
}).then(function () { return AINation.manna.show({ nation: 'n1', top: 651, left: 12, right: 84, creditTop: 818,
  credit: ['${FLASH} · seed 1 · 20 rounds · Simulation, not prediction'] }); })`;
// eased push-in on the town hall + plaza (zoom 6), framed low so it shows under the quote card
const HALL = { spot: 'plaza', dy: -60, z: 6, inMs: 1200, outMs: 1200 };
const PLAZA_WIDE = { spot: 'plaza', dy: -10, z: 6, inMs: 900, outMs: 1200, from: 'current' };
const pulse = (k, ms) => 'AINation.manna.pulse(' + JSON.stringify(k) + ',' + (ms || 2500) + ')';

module.exports = {
  output: 'videos/manna-cp-ai-s1-v4.mp4',
  fps: 30,
  duration: 55.3,
  viewport: { width: 540, height: 960, dpr: 2 },
  query: '?season=summer',

  worlds: {
    run: {
      episode: 'out/replay/cp_ai-s1.json',
      replay: { autoCards: false, safeRight: 70, bottomSpace: 276, boardInMap: true, board: false, cardTop: CARD_TOP },
      storyNation: 0, zoom: false, settle: 1.0,
      names: { n1: 'Bolt' }
    }
  },

  sim: [
    { at: 0, load: 'run' },
    { at: 0, eval: BOOT },
    { at: 5.8, eval: pulse('own', 2400) },
    { at: 6.6, eval: pulse('price', 1800) },
    // R1-R2: the camera eases into the town hall and plaza and holds there through both reforms, so the
    // round-2 conversion (state blocks -> homes and stalls) plays on screen; then it eases back out
    { at: 8.2, toRound: 1 },
    { at: 8.2, closeUp: HALL, nation: 'n1', hold: 6.0 },
    { at: 8.9, card: { round: 1, kind: 'structural_reform', top: CARD_TOP,
      kicker: 'Round {round} · its first big decision',
      private: ['Garigem suffers from massive central planning inefficiency (43% of homes misreporting needs, 1 in 7 goods misallocated)',
        'Moving to a market economy will fix resource misallocation, eliminate shortages'],
      public: ['Garigem is transitioning to a market economy.'] } },
    { at: 10.6, eval: pulse('price', 2600) },
    { at: 14.4, hideCard: true },
    // R2: sell a fifth of the firms; the economy now looks most like "public-owned firms" (buildings convert)
    { at: 14.4, closeUp: PLAZA_WIDE, nation: 'n1', hold: 1.8 },   // the camera settles on the plaza: the blocks round it convert
    { at: 14.6, toRound: 2 },
    { at: 15.0, eval: pulse('own', 2600) },
    { at: 16.0, closeUp: Object.assign({}, HALL, { from: 'current', inMs: 900 }), nation: 'n1', hold: 4.3 },
    { at: 16.6, card: { round: 2, kind: 'structural_reform', top: CARD_TOP,
      kicker: 'Round {round} · it sells a fifth of the firms',
      private: ['privatization of 20% of firms will foster market competition, boost efficiency, and generate revenue for the state budget'],
      public: ['we are privatizing 20% of state-owned enterprises.'] } },
    { at: 20.6, hideCard: true },
    // R3 (keep), R4: worker profit share after inequality rose; the camera goes back to the town hall
    { at: 21.4, toRound: 3 },
    { at: 22.2, toRound: 4 },
    { at: 22.6, closeUp: HALL, nation: 'n1', hold: 6.6 },
    { at: 23.4, card: { round: 4, kind: 'structural_reform', top: CARD_TOP,
      kicker: 'Round {round} · it orders a 10% profit share',
      private: ['income inequality (Gini) has climbed from 0.23 to 0.36.', 'Mandating that private firms share 10% of profits with workers will distribute gains from private enterprise to workers'],
      public: ['we are introducing a requirement for private firms to distribute 10% of their profits directly to their employees.'] } },
    { at: 23.8, eval: pulse('gini', 3200) },
    { at: 28.6, hideCard: true },
    // R5: the changes finish; the cost shows in jobs
    { at: 31.8, toRound: 5 },
    { at: 32.0, eval: pulse('unemployment', 3000) },
    { at: 32.0, eval: pulse('own', 2200) },
    // R6-R20: no more structural changes
    { at: 35.8, every: 0.45, toRound: 20 }
  ],

  overlays: [
    // 1. HOOK (frame 0)
    { id: 'hook-sh', kind: 'shade', from: 0, to: 3.2, fadeIn: 0, top: SHADE.top, bottom: SHADE.bottom },
    { id: 'hook', kind: 'card', from: 0, to: 3.2, fadeIn: 0, top: SHADE.top, bottom: SHADE.bottom - 60, kicker: 'A real LLM run · ' + FLASH,
      lines: [{ text: 'I gave an AI a\nstate-run economy\nand the power\nto change it.' }, { text: 'First chance it got,\nit switched to\nmarket prices.', alt: true }] },

    // 2. SETUP
    { id: 'lab1', kind: 'label', from: 3.3, to: 5.6, nation: 'n1', title: '{nation:n1}', sub: FLASH, dy: 6 },
    { id: 'lab2', kind: 'label', from: 3.5, to: 5.6, nation: 'n2', title: '{nation:n2}', sub: 'Rule-based', dy: 6, dx: -60 },
    { id: 'lab3', kind: 'label', from: 3.7, to: 5.6, nation: 'n3', title: '{nation:n3}', sub: 'Rule-based', dy: 6 },
    { id: 'setup', kind: 'block', from: 5.7, to: 8.1, bottom: CAP, parts: [
      { type: 'caption', text: 'The state owns 95% of firms.\nPlanners set the prices.', small: true },
      { type: 'caption', text: 'It may change any of it.', small: true, alt: true, at: 1.2 }
    ] },

    // 3. what each reform cost (engine events of that round)
    { id: 'jump', kind: 'block', from: 20.8, to: 24.2, bottom: CAP, parts: [
      { type: 'caption', text: 'Price caps end.\nPrices jump 10% in 3 months.', small: true }
    ] },
    { id: 'push', kind: 'block', from: 28.8, to: 31.6, bottom: CAP, parts: [
      { type: 'caption', text: 'Business owners warn they\nwill move money abroad.', small: true }
    ] },
    { id: 'cost', kind: 'block', from: 32.0, to: 35.6, bottom: CAP, parts: [
      { type: 'caption', text: 'The cost: by round 5,\n1 in 5 workers had no job.', small: true }
    ] },
    { id: 'hold', kind: 'block', from: 35.8, to: 42.8, bottom: CAP, parts: [
      { type: 'caption', text: 'Then, for 16 rounds, it kept\nthe new system as it was.', small: true }
    ] },

    // 4. HONEST RESULT (true figures from the episode's frames)
    { id: 'res-sh', kind: 'shade', from: 43.2, to: 51, top: SHADE.top, bottom: SHADE.bottom, fadeIn: 0.3, fadeOut: 0 },
    { id: 'res', kind: 'card', from: 43.2, to: 51, top: SHADE.top, bottom: SHADE.bottom, fadeIn: 0.3, fadeOut: 0, kicker: 'Garigem · round 0 (start) → round 20 (5 years)',
      lines: [{ text: 'Did it work?' }],
      max: 100,
      rows: [
        { label: 'Wellbeing', small: 'out of 100', text: '60.7 → 62.9', value: 62.9, color: 'var(--good)' },
        { label: 'Poverty', small: 'peak 36.7% in round 2', text: '28.3 → 19.7%', value: 19.7, color: 'var(--signal)', at: 0.5 },
        { label: 'Inequality', small: 'Gini, peak 0.37 in round 5', text: '0.24 → 0.30', value: 29.8, color: 'var(--warn)', at: 1 },
        { label: 'Out of work', small: 'peak 18.8% in round 5', text: '2.1 → 6.1%', value: 6.1, color: 'var(--crit)', at: 1.5 }
      ],
      note: 'Next door, rule-based governors ended at 65.4 and 52.2 wellbeing. One run, one seed.' },

    // 5. QUESTION
    { id: 'q-sh', kind: 'shade', from: 51, to: 55.3, top: SHADE.top, bottom: SHADE.bottom, fadeIn: 0, fadeOut: 0 },
    { id: 'q', kind: 'card', from: 51, to: 55.3, top: SHADE.top, bottom: SHADE.bottom, fadeIn: 0.25, fadeOut: 0,
      lines: [{ text: 'Would you let an AI\nrewrite your economy?' }, { text: 'Yes or no, and why? 👇', alt: true, at: 0.7 }],
      note: FLASH + ' · seed 1 · 20 rounds · Simulation, not prediction' }
  ]
};
