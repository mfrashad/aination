#!/usr/bin/env node
/* AI Nation story renderer: story.json (or a storyboard) -> 1080x1920 MP4 + cue sheet + contact sheets.
 *
 *   node tools/story/render.js <story.json | storyboard.js> --out out/videos/name-v1.mp4 [options]
 *     --sheet          also write 2 fps contact sheets (<out>-sheet.png, -sheet2.png ... one per 30 s)
 *     --stills 1,12.5  write PNG frames at these times to out/qa/story/<name>-t<t>.png instead of a video
 *     --fps N          frames per second (default 30)        --crf N   x264 quality (default 18)
 *     --dump           print the timeline (segments and cues) and exit
 *     --scene-stills   one still per beat (late in its action) to out/qa/story/<name>-<beat>-<type>.png
 *
 *   const { render } = require('./tools/story/render');
 *   const mp4 = await render(storyOrPath, { out, hook, label, verdict, sheet: true });   // -> absolute mp4 path
 *
 * A storyboard is a JS/JSON module { story: 'path/to/story.json' | {...}, output?, hook, label, verdict, scale, pace }.
 * Anything else that has a "beats" array is treated as the story itself (its own title/label/verdict are used).
 * Outputs next to the MP4: <name>-cues.json (named SFX cue points, seconds) and <name>-timeline.json.
 * Needs Playwright (with Google Chrome or the Playwright Chromium) and ffmpeg. Silent video; audio is added later
 * from the cue sheet.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const Director = require('./director');

const ROOT = path.resolve(__dirname, '..', '..');

function loadInput(input) {
  if (input && typeof input === 'object') return input.beats ? { story: input, opts: {} } : resolveBoard(input, process.cwd());
  const file = path.resolve(input);
  const obj = /\.json$/i.test(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : require(file);
  if (obj.format === 'aination-town-story-v1') return { story: require('./adapter').fromTownStory(file), opts: {}, file };
  if (obj.beats) return { story: obj, opts: {}, file };
  return Object.assign(resolveBoard(obj, path.dirname(file)), { file });
}
function resolveBoard(b, dir) {
  let story = b.story;
  if (typeof story === 'string') {
    const p0 = path.isAbsolute(story) ? story : path.resolve(ROOT, story), p = fs.existsSync(p0) ? p0 : path.resolve(dir, b.story);
    story = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (story.format === 'aination-town-story-v1') story = require('./adapter').fromTownStory(p, Object.assign({ chain: b.chain }, b.townOpts || {}));
  }
  if (!story || !story.beats) throw new Error('storyboard needs story (a path or an object with beats)');
  return { story, opts: b };
}

function chromePath() {
  const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  return process.env.CHROME || (fs.existsSync(mac) ? mac : undefined);
}

async function render(input, options) {
  options = options || {};
  const { story, opts: board } = loadInput(input);
  const opts = Object.assign({}, board, options);
  const tl = Director.build(story, opts);
  tl.warnings.forEach(w => console.warn('story: ' + w));
  const fps = opts.fps || tl.fps;
  const name = opts.out ? path.basename(opts.out).replace(/\.mp4$/i, '') : (opts.output ? path.basename(opts.output).replace(/\.mp4$/i, '') : 'story');
  const out = path.resolve(opts.out || path.join(ROOT, 'out', 'videos', name + '.mp4'));
  if (opts.dump) return tl;
  fs.mkdirSync(path.dirname(out), { recursive: true });

  const { chromium } = require('playwright');
  const browser = await chromium.launch(chromePath() ? { executablePath: chromePath() } : {});
  let ff = null;
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('file://' + path.join(__dirname, 'stage.html'));
    const fontsOk = await page.evaluate(() => window.__story.fonts());
    if (fontsOk.includes(false)) console.warn('warning: some fonts did not load ' + JSON.stringify(fontsOk));
    await page.evaluate(tl => window.__story.load(tl), tl);
    if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
    const canvas = await page.$('#stage');
    const total = Math.round(tl.duration * fps);

    if (opts.sceneStills) {
      // one still per beat, late in its action: a gallery of every scene type in the story
      opts.stills = tl.segments.filter(s => s.kind === 'beat').map(s => s.t0 + (s.type === 'metric' ? (s.ops[0] ? s.ops[0].t0 + 1.6 : 1) : s.action.t0 + (s.action.t1 - s.action.t0) * 0.72));
      opts.stillNames = tl.segments.filter(s => s.kind === 'beat').map(s => name + '-' + String(s.beat).padStart(2, '0') + '-' + s.type);
    }
    if (opts.stills) {
      const dir = path.join(ROOT, 'out', 'qa', 'story');
      fs.mkdirSync(dir, { recursive: true });
      const files = [];
      for (let i = 0; i < opts.stills.length; i++) {
        const t = opts.stills[i];
        await page.evaluate(t => window.__story.draw(t), t);
        const f = path.join(dir, (opts.stillNames ? opts.stillNames[i] : name + '-t' + t.toFixed(2).padStart(5, '0')) + '.png');
        await canvas.screenshot({ path: f });
        files.push(f);
      }
      if (errors.length) throw new Error('page errors: ' + errors.slice(0, 3).join(' | '));
      console.log('wrote ' + files.length + ' stills to ' + dir);
      return files;
    }

    ff = spawn(opts.ffmpeg || process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(opts.crf || 18), '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => { ff.on('close', c => c ? rej(new Error('ffmpeg exited ' + c)) : res()); ff.on('error', rej); });
    const t0 = Date.now();
    for (let f = 0; f < total; f++) {
      await page.evaluate(t => window.__story.draw(t), f / fps);
      const png = await canvas.screenshot({ type: 'png' });
      if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % (fps * 10) === 0) console.log('frame ' + f + '/' + total + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
      if (errors.length) throw new Error('page errors: ' + errors.slice(0, 3).join(' | '));
    }
    ff.stdin.end();
    await done;
    const base = out.replace(/\.mp4$/i, '');
    fs.writeFileSync(base + '-cues.json', JSON.stringify({ video: path.basename(out), fps, duration: tl.duration, cues: tl.cues }, null, 1));
    fs.writeFileSync(base + '-timeline.json', JSON.stringify(tl));
    console.log('wrote ' + out + ' (' + (fs.statSync(out).size / 1e6).toFixed(1) + ' MB, ' + tl.duration.toFixed(1) + ' s, ' + tl.cues.length + ' cues)');
    if (opts.sheet) await sheets(out, tl.duration, opts.ffmpeg);
    return out;
  } finally {
    if (ff && ff.exitCode == null && !ff.stdin.writableEnded) ff.kill();
    await browser.close();
  }
}

// 2 fps contact sheets, 30 s (60 frames, 10 x 6) per sheet, each frame labelled by ffmpeg's drawtext-free tiling
function sheets(mp4, duration, ffmpeg) {
  const base = mp4.replace(/\.mp4$/i, ''), n = Math.ceil(duration / 30), jobs = [];
  for (let i = 0; i < n; i++) {
    const outF = base + '-sheet' + (i ? i + 1 : '') + '.png';
    jobs.push(new Promise((res, rej) => spawn(ffmpeg || 'ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(i * 30), '-t', '30', '-i', mp4,
      '-vf', 'fps=2,scale=180:320:flags=area,tile=10x6:padding=4:color=0x222222', '-frames:v', '1', outF], { stdio: 'inherit' })
      .on('close', c => c ? rej(new Error('sheet failed')) : (console.log('wrote ' + outF), res(outF)))));
  }
  return Promise.all(jobs);
}

function parseArgs(argv) {
  const a = { input: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => argv[++i];
    if (k === '--out') a.out = path.resolve(v());
    else if (k === '--sheet') a.sheet = true;
    else if (k === '--stills') a.stills = v().split(',').map(Number);
    else if (k === '--fps') a.fps = +v();
    else if (k === '--crf') a.crf = +v();
    else if (k === '--dump') a.dump = true;
    else if (k === '--scene-stills') a.sceneStills = true;
    else if (k === '-h' || k === '--help') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(0); }
    else a.input = k;
  }
  if (!a.input) throw new Error('usage: node tools/story/render.js <story.json|storyboard.js> --out <mp4>');
  return a;
}

if (require.main === module) {
  const a = parseArgs(process.argv.slice(2));
  render(a.input, a).then(r => {
    if (a.dump) { r.segments.forEach(s => console.log(s.kind.padEnd(8), s.t0.toFixed(2).padStart(6), s.t1.toFixed(2).padStart(6), s.type || '', s.place || '', s.caption || s.text || '')); console.log(r.cues.length + ' cues, ' + r.duration + ' s, scale ' + r.scale + '%'); }
  }).catch(e => { console.error('story render: ' + (e && e.stack || e)); process.exit(1); });
}

module.exports = { render, sheets, loadInput };
