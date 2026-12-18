/* Storyboard: a REAL recorded run told by the story director.
 * Episode docs/results/capture-llm-pilot/runs/r02 (aination/Capture-Captured-AI-v2, seed 3), nation n3 Deron,
 * rule-based governors (Nina, then Tom, then Kai). Story built by tools/story/adapter.js, rounds 7-16:
 *   node tools/story/adapter.js docs/results/capture-llm-pilot/runs/r02 --nation n3 --from 7 --out tools/story/stories/capture-r02-deron.json
 *   node tools/story/render.js tools/storyboards/story-capture-r02.js --out out/videos/story-capture-r02-v1.mp4 --sheet
 * Every beat carries its event ids (e36/e38 election, e43 pay rise, e50/e71 checks cut, e67 bribe, e75 removal,
 * e76 conviction). The evidence lines quote docs/results/CAPTURE_RESULTS.md (second round, 18 Dec 2026, grid
 * section 1, kleptocrat x Captured rows): elections on 55% out within 15 years, 18 by courts after refusing to
 * leave; elections off 30%.
 */
'use strict';
module.exports = {
  story: 'tools/story/stories/capture-r02-deron.json',
  output: 'videos/story-capture-r02-v1.mp4',
  hook: 'Tom took a bribe, lost the vote\nand refused to leave.',
  label: 'REAL RUN · capture pilot r02 · Deron · rule-based governors',
  verdict: {
    hypothesis: 'Elections give the courts a moment to remove a corrupt governor.',
    evidence: [
      'This run: Tom lost with 47%, refused to leave, and judges removed Tom.',
      '60 simulated captured towns, corrupt governors, elections on: 55% out within 15 years, 18 by courts after refusing to leave.',
      'Same towns, elections off: 30% out.'
    ],
    note: 'Rule-based governors, dev seeds. Source: docs/results/CAPTURE_RESULTS.md (18 Dec 2026).'
  }
};
