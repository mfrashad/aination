/* Storyboard: story-demo. A SCRIPTED demo of the story director (tools/story/), not a simulation result.
 * It follows the owner's example chain beat for beat: X bribes Y for a law, poverty rises, Y is exposed,
 * impeached, a benevolent Z is elected, X bribes Z, Z exposes X, X goes to jail, poverty falls, then the hypothesis.
 *   node tools/story/render.js tools/storyboards/story-demo.js --out out/videos/story-demo-v1.mp4 --sheet
 */
'use strict';
module.exports = {
  story: 'tools/story/stories/demo.json',
  output: 'videos/story-demo-v1.mp4',
  hook: 'A bribe made the town poorer.\nWatch it come undone.',
  label: 'SCRIPTED DEMO · not a simulation result'
};
