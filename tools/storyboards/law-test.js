/* Storyboard: test clip for the playground (about 20 s, 1080x1920, 30 fps).
 * Render with: node tools/record-video.js tools/storyboards/law-test.js --out out/qa/village/test-clip.mp4
 *
 * The world comes from a playground share link (?cfg=...): Three Systems, seed 42, trade and diplomacy on,
 * and a law stored in the link (basic income, passed at round 3) that replays at the same round. A second
 * law (four-day week) is passed live mid-run by a sim cue, as a viewer's "comment a law" would be.
 * Then the camera holds on a farm for a close-up.
 */
'use strict';

const SPEC = {
  v: 1, env: 'aination/ThreeSystems-v1', seed: 42, nations: [],
  mods: { trade: true, diplomacy: true },
  laws: [{ r: 3, id: 'universal_basic_income', name: 'Basic income for everyone', mods: { universal_basic_income: true }, engine: true }],
  look: { map: 'valley', palette: 'soft' }
};
// the same string the playground's Share tab makes (base64url JSON)
const CFG = Buffer.from(JSON.stringify(SPEC)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const CAP = 770;

module.exports = {
  output: 'qa/village/test-clip.mp4',
  fps: 30,
  duration: 20,
  viewport: { width: 540, height: 960, dpr: 2 },
  query: '?season=summer',

  worlds: {
    main: { cfg: '?cfg=' + CFG, storyNation: 0, zoom: true, preroll: 0, settle: 1.2 }
  },

  sim: [
    { at: 0, load: 'main' },
    { at: 2.2, every: 0.8, toRound: 4 },          // R3: the law from the link replays (LAW #1 banner)
    { at: 9.0, law: 'four_day_week', name: 'Four-day week' },   // LAW #2, passed live
    { at: 13.6, every: 0.8, toRound: 7 },
    { at: 16.2, closeUp: 'farm', nation: 'n1', hold: 3.6 }
  ],

  overlays: [
    { id: 'hook', kind: 'block', from: 0, to: 2.4, fadeIn: 0, bottom: CAP, parts: [
      { type: 'caption', text: 'Comment a law.\nI rerun the town.' }
    ] },
    { id: 'live', kind: 'block', from: 9.0, to: 11.6, bottom: CAP, parts: [
      { type: 'caption', text: 'Passed live, mid-run.', alt: true }
    ] },
    { id: 'farm', kind: 'block', from: 16.6, to: 20, bottom: CAP, parts: [
      { type: 'caption', text: 'Same seed, same link,\nsame run.' }
    ] }
  ]
};
