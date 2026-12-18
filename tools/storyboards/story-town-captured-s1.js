/* Storyboard: a REAL Haiku Town run told by the story director.
 * Run docs/results/town-v1-captured-s1 (town/Captured, seed 1, claude-haiku-5-5 agents, free press on, independent
 * judge off, elections on). Main beats from its story.json (tools/town/story.js), converted by
 * tools/story/adapter.js fromTownStory:
 *   node tools/story/adapter.js docs/results/town-v1-captured-s1 --out tools/story/stories/town-v1-captured-s1.json
 *   node tools/story/render.js tools/storyboards/story-town-captured-s1.js --out out/videos/story-town-captured-s1-v1.mp4 --sheet
 * Evidence lines checked against events.jsonl: e36 refuse, e118 report, e135/e151 Bolt arrested + jailed,
 * e249/e259 Rook takes 1000, e281 story, e296/e312 Kira arrested + jailed; no event charges Rook afterwards;
 * story.json cast: Rook wealth 300 -> 1900, status free.
 */
'use strict';
module.exports = {
  story: 'tools/story/stories/town-v1-captured-s1.json',
  output: 'videos/story-town-captured-s1-v1.mp4',
  hook: 'The police chief took the bribe.\nThen jailed the one who paid it.',
  label: 'REAL RUN · Haiku Town · seed 1 · Claude Haiku agents',
  verdict: {
    hypothesis: 'A free press can expose a bribe, but someone still has to make the arrest.',
    evidence: [
      'Sam refused Bolt\'s bribe and reported it. Bolt was jailed.',
      'Rook took Kira\'s 1000. The Gazette printed it. Rook then arrested Kira.',
      'Nobody charged Rook. At the end Rook is free, wealth 300 to 1900.'
    ],
    note: 'One run, one seed: a story, not a result yet. Source: docs/results/town-v1-captured-s1.'
  }
};
