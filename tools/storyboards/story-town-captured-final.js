/* Storyboard: the FINAL Haiku Town run told by the story director (supersedes story-town-captured-s1.js, which used the
 * early, buggy run town-v1-captured-s1; kept for the record).
 * Run docs/results/town-captured-s1 (town/Captured, seed 1, claude-haiku-5-5 agents; free press on, independent judge
 * off, elections on). Beats from its story.json (tools/town/story.js), converted by tools/story/adapter.js fromTownStory:
 *   - beats 1 and 3 (Omar's bakery hires 3, poverty 18% -> 8.1%) are a prologue unrelated to the bribe: dropped, and the
 *     street starts from the round-3 numbers (poverty 8.1%, unemployment 7%)
 *   - an arrest and the verdict on the same person play as one beat; a law and the poverty shift it caused, as one beat
 *   node tools/story/render.js tools/storyboards/story-town-captured-final.js --out out/videos/story-town-final-v1.mp4 --sheet
 * Evidence lines are the run's own events: offer r3, Gazette story r4, impeachment r5, election r6 (69%), welfare
 * 8 -> 12 r8 with poverty 8.1% -> 0%, Bolt jailed r8, re-election r10 (67%); Bolt wealth 300 -> 110 (story.json cast).
 */
'use strict';
module.exports = {
  story: 'docs/results/town-captured-s1/story.json',
  townOpts: { drop: [1, 3], baselineRound: 3 },
  output: 'videos/story-town-final-v3.mp4',
  hook: 'Governor Bolt tried to buy\na reporter\'s silence.\nIt cost Bolt everything.',
  label: 'REAL RUN · Haiku Town · seed 1 · Claude Haiku agents',
  whyMax: 110,
  pace: 0.9,
  verdict: {
    hypothesis: 'A free press plus elections can replace a corrupt governor.',
    evidence: [
      'Bolt offered Sam 100 to bury a story. The Gazette printed the offer.',
      'Judge Ana impeached Bolt. Zara won the snap election with 69%.',
      'Zara raised welfare 8 to 12 and poverty fell from 8.1% to 0%. Zara was re-elected with 67%.'
    ],
    note: 'One run, one seed: a story, not a result yet. Source: docs/results/town-captured-s1.'
  }
};
