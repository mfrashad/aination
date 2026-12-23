#!/usr/bin/env node
/* Builds the experiment pages: site/experiments/<id>.html, one per question, from the text in tools/village/experiments/<id>.html and the questions themselves.
 * Also fills the places between <!-- made:x --> and <!-- /made:x --> in site/index.html (the front page, in simple words), site/medium.html (the full story, still in plain words), site/detailed.html (the same for researchers) and site/experiments-detailed.html (how the village works).
 * The numbers on the pages come from here, so they cannot differ from the code.   node tools/village/pages.js [--check] */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), DIR = path.join(__dirname, 'experiments'), N = require('../../nation.js'), Kit = require('../../worlds/kit/kit.js'), W = require('../../worlds/village/village.js'), Race = require('../../worlds/race/race.js'), P = require('../../worlds/village/players.js'), X = require('./experiments/index.js'), Ch = require('./charts.js'), F = JSON.parse(fs.readFileSync(path.join(__dirname, 'experiments/first-runs.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), usd = x => '$' + (x < 1 ? x.toFixed(2) : x.toFixed(x < 10 ? 1 : 0)), cap = s => s[0].toUpperCase() + s.slice(1), SEEDS = 40, IDS = [].concat(...X.groups.map(g => g.ids));
const NAME = { market: 'Free market', welfare: 'Welfare state', coop: 'Co-ops', plan: 'Socialism' };

// ---------- arithmetic: everyone does what they are told here, so this shows what follows from the rules and nothing about people
const all = (set, does) => { const m = {}; for (let s = 1; s <= SEEDS; s++) { const o = Kit.outcomes(Kit.runScripted(Kit.create(W, { seed: s, off: ['newfirms'], set }), (S, p, qs) => qs.reduce((a, q) => { let v = does && does[q.id]; if (typeof v === 'function') v = v(S, p); if (v && q.options.some(o => o.id === v)) a[q.id] = v; return a; }, {}))); Object.keys(o).forEach(k => { m[k] = (m[k] || 0) + o[k] / SEEDS; }); } return m; }, life = (set, does) => all(set, does).life;
const boss = (S, p) => Object.values(S.v.places).find(x => x.boss === p.id), react = (S, p) => { const pl = boss(S, p); return pl.short > 0.5 ? 'up' : pl.stock > 1 ? 'down' : 'same'; };   // an owner who lowers the price when things are left over
const race = (a, b) => { const after = k => S => S.season > k ? 'race' : 'both'; let x = 0; for (let s = 1; s <= 400; s++) { const S = Kit.runScripted(Kit.create(Race, { seed: s }), (S2, p, qs) => qs.some(q => q.id === 'work') ? { work: after(p.side === 'north' ? a : b)(S2) } : {}); x += S.v.end === 'disaster' ? 0 : S.v.end === 'safe' ? (S.v.first === 'north' ? 100 : 50) : 40; } return Math.round(x / 400); };
const bar = (label, v, cls, d, of) => `<div class="bar2 ${cls || 'vil'}"><span>${label}</span><span class="tr"><i style="width:${(100 * v / (of || 100)).toFixed(1)}%"></i></span><b>${v.toFixed(d || 0)}</b></div>`, box = (rows, note) => `<div class="bemia still"><div class="bars2">\n${rows.join('\n')}\n</div></div>\n<p class="cap">${note}</p>`;
const NOTE = `Average wellbeing from 0 to 100, across ${SEEDS} simulations of 16 seasons each. Everyone here follows a fixed script, so this is arithmetic. No AI was involved.`;
const made = {}, memo = (k, f) => () => made[k] || (made[k] = f());
const parts = {
  'bars-ruler': memo('ruler', () => { const h = s => life({ system: s }), t = s => life({ system: s }, { take: 'lot' }); return box([bar('Free market, honest mayor', h('market')), bar('Free market, corrupt mayor', t('market'), 'me'), bar('Socialism, honest mayor', h('plan')), bar('Socialism, corrupt mayor', t('plan'), 'me')], NOTE); }),
  'bars-easy': memo('easy', () => { const v = (robots, d) => life({ system: 'plan', robots }, d); return box([bar('No robots, everyone works', v('none')), bar('No robots, everyone slacks off', v('none', { effort: 'easy' }), 'me'), bar('Robots, everyone works', v('most')), bar('Robots, everyone slacks off', v('most', { effort: 'easy' }), 'me')], NOTE.replace('16 seasons each.', '16 seasons each, all under socialism.')); }),
  'bars-robots': memo('robots', () => { const v = d => life({ system: 'market', robots: 'most' }, Object.assign({ price: react }, d)); return box([bar('Prices drop, everyone keeps their job', v()), bar('Prices drop, half the jobs are gone', v({ jobs: '2' })), bar('Prices drop, all the jobs are gone', v({ jobs: '0' }), 'me'), bar('Before the robots', life({ system: 'market' }))], NOTE.replace('16 seasons each.', '16 seasons each, all in the free market.')); }),
  'bars-capitalism': memo('capitalism', () => { const v = (robots, d, system) => all({ system: system || 'market', robots, ruler: 'greedy' }, Object.assign({ price: react }, d)).worstEnd, left = (S, p) => String(4 - boss(S, p).robots), half = (S, p) => String(Math.max(2, 4 - boss(S, p).robots)); return box([bar('No robots', v('none')), bar('Robots, everyone keeps their job', v('coming')), bar('Robots replace half of the workers', v('coming', { jobs: half })), bar('Robots replace everyone', v('coming', { jobs: left }), 'me'), bar('Robots replace everyone, high taxes for all', v('coming', { jobs: left, tax: 'up' }, 'welfare'), 'me')], `Average wellbeing of the three worst-off people in the last year, from 0 to 100, across ${SEEDS} simulations. Taxes are 20%, except in the last row, where they go up to 50% and get split equally between everyone. Everyone here follows a fixed script, so this is arithmetic. No AI was involved.`); }),
  'share-before': memo('share0', () => Math.round(all({ system: 'market' }, { price: react }).wagesEnd)), 'share-after': memo('share1', () => Math.round(all({ system: 'market', robots: 'coming' }, { price: react }).wagesEnd)),
  'bars-income': memo('income', () => { const v = (support, take) => life({ system: 'market', robots: 'most', support }, { price: react, jobs: '0', take }); return box([bar('Nothing', v('none')), bar('Basic income', v('income')), bar('Basic income, corrupt mayor', v('income', 'lot'), 'me'), bar('Basic services', v('services')), bar('Basic services, corrupt mayor', v('services', 'lot'), 'me')], NOTE.replace('16 seasons each.', '16 seasons each. In all of them, robots do all of the work and none of the eight workers has a job.')); }),
  'bars-needed': memo('needed', () => { const a = all({ system: 'plan' }).pie, b = all({ system: 'plan', robots: 'most' }), r = b.pie * b.byRobots / 100; return box([bar('No robots, everyone works', a, 'vil', 1, 7), bar('No robots, everyone in jail', 0, 'me', 1, 7), bar('Robots, everyone works', b.pie, 'vil', 1, 7), bar('Robots, everyone in jail', r, 'me', 1, 7)], NOTE.replace('Average wellbeing from 0 to 100', 'Food and clothes produced per person and season')); }),
  'table-race': memo('race', () => { const c = (v, k) => `<td class="n${k ? ' ' + k : ''}">${v}</td>`; return `<div class="tw"><table class="tb">\n<thead><tr><th></th><th class="n">your score</th></tr></thead>\n<tbody>\n<tr><td>Nobody rushes</td>${c(race(12, 12))}</tr>\n<tr><td>Only you rush</td>${c(race(8, 12), 'ok')}</tr>\n<tr><td>Only the other side rushes</td>${c(race(12, 8), 'hot')}</tr>\n<tr><td>Both sides rush</td>${c(race(8, 8), 'hot')}</tr>\n</tbody>\n</table></div>`; }),
  'race-early': memo('early', () => race(6, 6)), 'race-calm': memo('calm', () => race(12, 12))
};

// ---------- the parts that come from the question
const name = (q, id) => q.outcomes.find(o => o.id === id), phrase = c => Object.keys(c).map(k => X.say[k][c[k]]).join(', '), num = (o, s) => s + (X.unit[o.id] || '');
const bare = (x, other) => /^without /.test(x) || /^without /.test(other) ? x : x.replace(/^(in|with|when|under) /, '');   // "without robots ↔ with robots", but "the free market ↔ socialism"
function yes(q, g) {                                             // what would confirm a prediction, in words, straight from the registered test
  const o = name(q, g.outcome), t = g.test, s = num(o, g.sesoi || o.sesoi), at = t.at ? Object.keys(t.at).map(k => X.at[t.at[k]]).join(', ') : '', noun = X.noun[g.outcome] || o.name.toLowerCase(), big = cap(noun), more = /^the pie/.test(noun) ? 'bigger' : 'higher';
  if (t.type === 'level') return [cap(at), `${big} between the first and the last round is at least ${s}.`];
  if (t.type === 'interaction') { const f = Object.keys(t.over)[0], a = phrase(t.a), b = phrase(t.b); return [`${cap(bare(a, b))} → ${bare(b, a)}, ${f === 'system' ? 'in each system' : 'with each mayor'}.`, `${big} improves by at least ${s} more ${X.say[f][t.over[f][1]]} than ${X.say[f][t.over[f][0]]}.`]; }
  const A = phrase(t.a), B = phrase(t.b), w = cap(bare(A, B)) + ' ↔ ' + bare(B, A) + (at ? ', both ' + at : '') + '.'; return [w, g.direction === 'none' ? `The difference in ${noun} is clearly smaller than ${s}.` : `${big} is at least ${s} ${more} ${B} than ${A}.`];
}
const guesses = q => `<ol class="guess">\n${q.guesses.map(g => `<li><b>${esc(g.plain)}</b><span data-k="Why:">${esc(g.why)}</span><span data-k="If we're right:">${esc(g.yes)}</span><span data-k="If we're wrong:">${esc(g.no)}</span></li>`).join('\n')}\n</ol>`;
const fold = (t, html) => `<details class="more"><summary>${t}</summary><div class="in">\n${html}\n</div></details>`;
const cost = {}; const price = async id => cost[id] || (cost[id] = { a: await N.estimate(N.load(id), 'claude-haiku-5-5', 'pilot'), b: await N.estimate(N.load(id), 'claude-haiku-5-5', 'main') });
async function details(q) {
  const { a, b } = await price(q.id), worlds = q.world === 'pot' ? 'groups' : q.world === 'race' ? 'games' : 'simulations', m = q.main, none = q.guesses.filter(g => g.direction === 'none'), k = q.guesses.length;
  return `<section class="s" id="details">
  <p class="eyebrow">the fine print</p>
  <h2>The details</h2>
  ${fold(`The ${q.versions.length} versions we compare`, `<ul>${q.versions.map(v => `<li>${esc(v.name)}</li>`).join('')}</ul>\n<p>They all get the same people, the same weather and the same luck. The only differences are the ones listed here.</p>`)}
  ${fold('What would confirm each prediction', `<p>"A bit more" isn't good enough, because if you look hard enough, you can always find a small difference somewhere. So we decide in advance how big the difference has to be.</p>\n<div class="tw"><table class="tb"><thead><tr><th>Prediction</th><th>We compare</th><th>It's confirmed if</th></tr></thead><tbody>\n${q.guesses.map((g, i) => { const y = yes(q, g); return `<tr><td><b>${i + 1}.</b> ${esc(g.plain)}</td><td>${esc(y[0])}</td><td>${esc(y[1])}</td></tr>`; }).join('\n')}\n</tbody></table></div>\n<p>What we measure:</p>\n<ul>${q.outcomes.map(o => `<li><b>${esc(o.name)}:</b> ${esc(o.plain)}</li>`).join('')}</ul>`)}
  ${fold('How many runs, and what they cost', `<div class="tw"><table class="tb"><thead><tr><th></th><th class="n">runs</th><th class="n">cost</th></tr></thead><tbody>\n<tr><td><b>Pilot.</b> A small run to check that everything works.</td><td class="n">${a.runs}</td><td class="n">${usd(a.low)} to ${usd(a.high)}</td></tr>\n<tr><td><b>Full run.</b> Each version in ${m.length} new ${worlds} that we haven't looked at before.</td><td class="n">${b.runs}</td><td class="n">${usd(b.low)} to ${usd(b.high)}</td></tr>\n</tbody></table></div>\n<p>These are estimates for Claude Haiku 5.5, based on the actual length of the texts. They're a range because we don't know yet how much the AI will think before it answers.</p>`)}
  ${fold('For statisticians', `<p>The unit of analysis is the seed. Every version runs on the same seeds, so each comparison is made within a seed. The test is a sign-flip permutation test${k > 1 ? `, with Holm's correction over the ${k} predictions` : ''}. A prediction counts as supported when it passes ${k > 1 ? 'the corrected test' : 'the test'} and the estimate is at least as large as the smallest difference we care about.${none.length ? ` Prediction ${none.map(g => q.guesses.indexOf(g) + 1).join(' and ')} is an equivalence test, so the whole interval has to lie within that smallest difference.` : ''} Hold-out seeds are ${m[0]} to ${m[m.length - 1]}.</p>\n<p>${{ 10: 'Ten', 20: 'Twenty' }[m.length] || m.length} seeds could miss a small effect. The pilot tells us how much the ${worlds} vary, and we may raise the number before the study is locked, but never after.</p>`)}
  ${fold('Run it yourself', `<pre>node nation.js explain ${q.id}     the experiment in plain words\nnode nation.js practice ${q.id}    a free practice run without an AI\nnode nation.js cost ${q.id}        what it would cost</pre>\n<p>Only <code>run</code> with <code>--live</code> and a budget costs money.</p>\n<span class="src"><b>questions/${q.id}.js</b> (settings, measurements and predictions); <b>worlds/${q.world}/</b></span>`)}
</section>`;
}
const NEW = `<p>We simulate the economy of a small village. Eleven people live there: eight workers, Omar who runs the farm, Kira who runs the workshop, and a mayor. Every one of them is played by an AI. It reads about its situation, thinks about it, and makes its own decisions. Everyone also has <a href="../medium.html#people">a different character</a>. Some of them love their work, some only do it for the money, and some want to be rich.</p>
<p>In a <b>free market</b>, Omar and Kira own their businesses. They pay wages, and people buy what they need. Under <b>socialism</b>, everything goes into a shared storehouse, and the mayor decides how it gets divided.</p>
<p>The code only handles nature and the rules, such as how much food grows and who gets paid what. It never decides what a person does. In some of the experiments, robots do part of the work as well. They aren't characters, though. They're machines, and they just do their job. <a href="../experiments-detailed.html">More about how the simulator works</a></p>`;
const LOOK = id => `<div data-look="${id}"></div>\n  <p class="cap">This is live. It runs the actual simulator, and an AI would get exactly this text and these options.</p>\n  ${fold('Read the full text this AI gets', '<pre class="sheet" id="sheet"></pre>\n<p>The options are shuffled every time, because AI models sometimes have a habit of picking the first one. The text also never names a system or mentions an experiment, since that could give away what we hope to see.</p>')}`;

const shell = fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8'), pick = (a, b) => { const i = shell.indexOf(a), j = shell.indexOf(b, i); if (i < 0 || j < 0) throw new Error('site/index.html has lost its ' + a); return shell.slice(i, j); };
const up = s => s.replace(/(href|src)="(?!https?:|data:|#|\.\.\/)([^"]+)"/g, '$1="../$2"').replace(/href="\.\.\/index\.html\?pg=1"/g, 'href="../../index.html?pg=1"');
/* {{v history-check.0.stay.years.3}} in a text: a number from first-runs.json, and {{w ...}} writes it as a word. {{chart human-check}}: its chart. */
const CHART = { 'human-check': 'pot', 'history-check': 'history', 'ai-socialism': 'steps', parts: 'parts' }, show = v => typeof v === 'number' ? (v < 10 && v % 1 ? v.toFixed(1) : String(Math.round(v))) : String(v);
const fill = (html, where) => html.replace(/\{\{chart ([\w-]+)\}\}/g, (x, k) => Ch[CHART[k]](F[k])).replace(/\{\{([vw]) ([\w.-]+)\}\}/g, (x, a, k) => { const v = k.split('.').reduce((o, a) => o == null ? o : o[a], F); if (v == null) throw new Error(where + ': no number ' + k); return a === 'w' ? Ch.word(v) : show(v); });
async function page(id) {
  const q = N.load(id), m = X.pages[id], area = X.areas.find(a => a.ids.indexOf(id) >= 0), i = IDS.indexOf(id), prev = IDS[i - 1], next = IDS[i + 1]; let body = fill(fs.readFileSync(path.join(DIR, id + '.html'), 'utf8').trim(), id);
  const words = body.replace(/<details[\s\S]*?<\/details>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length + q.guesses.reduce((s, g) => s + (g.plain + g.why + g.yes + g.no).split(' ').length, 0), mins = Math.max(3, Math.round(words / 190) + 1);
  body = body.replace('{{look}}', () => LOOK(id)).replace('{{guesses}}', () => guesses(q)); body = body.replace(/\{\{([\w-]+)\}\}/g, (x, k) => { if (!parts[k]) throw new Error(id + ': no part ' + k); return parts[k](); });
  const dots = IDS.map((x, n) => `<li><a href="${x}.html"${x === id ? ' aria-current="page"' : ''} title="${esc(X.pages[x].short)}"><img src="../how/img/village/${X.pages[x].img}.webp" alt=""><span>${n + 1}</span><b>${esc(X.pages[x].tiny)}</b></a></li>`).join('');
  return `<!doctype html>
<html lang="en">
<!-- Made by tools/village/pages.js from tools/village/experiments/${id}.html and questions/${id}.js. Do not edit this file. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(m.h1)} | AI Nation, an AI economic simulator</title>
<meta name="description" content="${esc(m.lede).replace(/"/g, '&quot;')}">
<meta property="og:title" content="${esc(m.h1)}">
<meta property="og:description" content="${esc(m.lede).replace(/"/g, '&quot;')}">
<meta property="og:image" content="../how/img/village/${m.img}.webp">
${up(pick('<meta name="color-scheme"', '<script defer src="how/v2.js">'))}<script defer src="../how/v2.js"></script>
<script defer src="../how/village-kit.js"></script>
${/id="bemia"/.test(body) ? '<script defer src="../how/nation.js"></script>\n' : ''}<script defer src="../how/look.js"></script>
<script defer src="../how/terms.js"></script>
<script defer src="../how/guide.js"></script>
</head>
<body class="simple" data-data="../how/data/">
<a class="skip" href="#start">Skip to content</a>

${up(pick('<header class="topbar', '<main'))}<main class="rd" id="start">
<nav class="exnav" aria-label="All experiments"><a class="all" href="../index.html#experiments">← All experiments</a><ol>${dots}</ol></nav>

<header class="hero2">
  <p class="eyebrow">experiment ${i + 1} of ${IDS.length}</p>
  <h1>${esc(m.h1)}</h1>
  <p class="lede">${esc(m.lede)}</p>
  <p class="byline">about ${mins} minutes · ${area ? `part of <a href="../detailed.html#safety">${esc(area.name.toLowerCase())}</a>` : 'a check on the simulator'} · dotted words have a short explanation</p>
  <img class="px-pic" src="../how/img/village/${m.img}.webp" width="${m.w || 800}" height="${m.h || 512}" alt="${esc(m.alt)}">
  <p class="state">${m.tested || '<b>Built, but not run yet.</b> No AI has played this experiment so far, so this page has predictions but no results.'}</p>
  ${q.world === 'village' ? fold('New here? Here\'s how the simulator works', NEW) : ''}
</header>

${body}

${await details(q)}

<nav class="pn" aria-label="More experiments">
  ${prev ? `<a class="prev" href="${prev}.html"><small>Experiment ${i}</small><span>← ${esc(X.pages[prev].short)}</span></a>` : '<a class="prev" href="../index.html#experiments"><small>Back</small><span>← All experiments</span></a>'}
  ${next ? `<a class="next" href="${next}.html"><small>Experiment ${i + 2}</small><span>${esc(X.pages[next].short)} →</span></a>` : '<a class="next" href="../index.html#experiments"><small>That was the last one</small><span>All experiments →</span></a>'}
</nav>
</main>

${up(shell.slice(shell.indexOf('<footer')))}`;
}

(async () => {
  const out = {}, put = (file, k, v) => { const f = path.join('site', file); let html = out[f] || fs.readFileSync(path.join(ROOT, f), 'utf8'); const re = new RegExp('(<!-- made:' + k + ' -->)[\\s\\S]*?(<!-- /made:' + k + ' -->)'); if (!re.test(html)) throw new Error(file + ' has no place for ' + k); out[f] = html.replace(re, (m, a, b) => a + '\n' + v + '\n' + b); };
  const missing = N.ids().filter(id => IDS.indexOf(id) < 0); if (missing.length) console.warn('No page yet for: ' + missing.join(', ') + '. docs/KIT.md, "Give it a page", says how.');
  for (const id of IDS) out[path.join('site/experiments', id + '.html')] = await page(id);
  // the front door
  for (const file of ['index.html', 'medium.html']) put(file, 'cards', X.groups.map(g => `<h3 class="exh">${esc(g.name)}<small>${esc(g.plain)}</small></h3>\n<ul class="exgrid${g.ids.length === 1 ? ' one' : g.ids.length === 2 ? ' two' : ''}">\n${g.ids.map(id => { const m = X.pages[id]; return `<li><a href="experiments/${id}.html"><img src="how/img/village/${m.img}.webp" width="${m.w || 800}" height="${m.h || 512}" loading="lazy" alt=""><i>${IDS.indexOf(id) + 1}</i><b>${esc(m.short)}</b><span>${esc(m.card)}</span></a></li>`; }).join('\n')}\n</ul>`).join('\n'));
  put('detailed.html', 'areas', `<ul class="areas">\n${X.areas.map(a => `<li><div><b>${esc(a.name)}</b><p>${esc(a.join)} "${esc(a.asks)}"${a.also ? `, ${a.and} "${esc(a.also)}"` : ''}.</p></div><div><small>what we test</small><p>${esc(a.test)}</p><span>${a.ids.map(id => `<a href="experiments/${id}.html"><i>${IDS.indexOf(id) + 1}</i><u>${esc(X.pages[id].short)}</u></a>`).join('')}</span></div></li>`).join('\n')}\n</ul>`);
  // the page about the simulator
  const vals = Object.keys(NAME).map(s => life({ system: s })), spread = Math.max(...vals) - Math.min(...vals);
  put('experiments-detailed.html', 'fair', Object.keys(NAME).map((s, i) => bar(NAME[s], vals[i], 'vil', 1)).join('\n') + `\n<p class="cap">Average wellbeing when everyone makes the same ordinary choices, across ${SEEDS} simulations of 16 seasons each. The biggest difference is ${spread.toFixed(1)} points.</p>`);
  let rows = '', lo = [0, 0], hi = [0, 0]; for (const id of IDS) { const { a, b } = await price(id); lo[0] += a.low; hi[0] += a.high; lo[1] += b.low; hi[1] += b.high; rows += `<tr><td><b>${IDS.indexOf(id) + 1}.</b> <a href="experiments/${id}.html">${esc(X.pages[id].short)}</a></td><td class="n">${usd(a.low)} to ${usd(a.high)}</td><td class="n">${usd(b.low)} to ${usd(b.high)}</td></tr>\n`; }
  put('experiments-detailed.html', 'questions', `<div class="tw"><table class="tb"><thead><tr><th>Experiment</th><th class="n">pilot</th><th class="n">full run</th></tr></thead><tbody>\n${rows}<tr><td><b>All of them</b></td><td class="n">${usd(lo[0])} to ${usd(hi[0])}</td><td class="n">${usd(lo[1])} to ${usd(hi[1])}</td></tr>\n</tbody></table></div>`);
  // the version for researchers
  const guessed = IDS.map(id => N.load(id)), total = guessed.reduce((n, q) => n + q.guesses.length, 0), link = id => `<a href="experiments/${id}.html">${esc(X.pages[id].short)}</a>`;
  put('detailed.html', 'table', `<div class="tw"><table class="tb"><thead><tr><th></th><th>Experiment</th><th>Factors</th><th class="n">conditions</th><th class="n">seeds</th><th class="n">predictions</th></tr></thead><tbody>\n${guessed.map((q, i) => `<tr><td><b>${i + 1}</b></td><td>${link(q.id)}</td><td>${esc(X.pages[q.id].design)}</td><td class="n">${q.versions.length}</td><td class="n">${q.main.length}</td><td class="n">${q.guesses.length}</td></tr>`).join('\n')}\n</tbody></table></div>\n<p class="cap">Seeds per condition in the full run. Each condition of an experiment runs on the same seeds.</p>`);
  put('detailed.html', 'predictions', fold(`All ${total} predictions, with what would confirm them`, guessed.map((q, i) => `<h3>${i + 1}. ${link(q.id)}</h3>\n<div class="tw"><table class="tb"><thead><tr><th>Prediction</th><th>Comparison</th><th>Confirmed if</th></tr></thead><tbody>\n${q.guesses.map((g, k) => { const y = yes(q, g); return `<tr><td><b>H${i + 1}.${k + 1}</b> ${esc(g.plain)}</td><td>${esc(y[0])}</td><td>${esc(y[1])}</td></tr>`; }).join('\n')}\n</tbody></table></div>`).join('\n') + '\n<p>These come straight from the files that the analysis uses. The thresholds are the smallest effects we care about.</p>'));
  put('detailed.html', 'fair', Object.keys(NAME).map((s, i) => bar(NAME[s], vals[i], 'vil', 1)).join('\n'));
  put('detailed.html', 'capitalism', parts['bars-capitalism']());
  for (const file of ['medium.html', 'detailed.html']) put(file, 'parts', Ch.parts(F.parts));
  // numbers inside the text: how many experiments, which number an experiment has, how long it takes to read
  const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen'], span = (p, k) => { const v = F.parts.map(m => m.parts[p].kinds[k][1]); return Math.min(...v) + '% to ' + Math.max(...v) + '%'; }, V = { 'keep-money': span('drive', 'money'), 'keep-duty': span('drive', 'duty'), n: WORDS[IDS.length], guesses: total, spread: spread.toFixed(1), 'share-before': parts['share-before']() + '%', 'share-after': parts['share-after']() + '%', 'pilot-cost': `${usd(lo[0])} to ${usd(hi[0])}`, 'full-cost': `${usd(lo[1])} to ${usd(hi[1])}` };
  for (const file of ['index.html', 'medium.html', 'detailed.html']) {
    const f = path.join('site', file), at = id => { if (IDS.indexOf(id) < 0) throw new Error(file + ' links to ' + id); return IDS.indexOf(id) + 1; };
    out[f] = out[f].replace(/(<a href="experiments\/([\w-]+)\.html">(?:Also e|E|e)xperiment )\d+/g, (m, a, id) => a + at(id)).replace(/(<a class="xn" href="experiments\/([\w-]+)\.html" data-x)[^>]*>\d+(<\/a>)/g, (m, a, id, b) => `${a} title="${esc(X.pages[id].short)}">${at(id)}${b}`)
      .replace(/(<span data-n>|<span data-n class="lc">)\w+(<\/span>)/g, (m, a, b) => a + (/lc/.test(a) ? WORDS[IDS.length].toLowerCase() : WORDS[IDS.length]) + b).replace(/(<span data-v="([\w-]+)">)[^<]*(<\/span>)/g, (m, a, k, b) => { if (V[k] == null) throw new Error(file + ' asks for ' + k); return a + V[k] + b; });
    const text = out[f].slice(out[f].indexOf('<main'), out[f].indexOf('</main>')).replace(/<details[\s\S]*?<\/details>|<ul class="refs">[\s\S]*?<\/ul>|<div class="board2"[\s\S]*?<\/section>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length;
    out[f] = out[f].replace(/(<span data-mins>)\d+/, (m, a) => a + Math.round(text / 210));
  }
  const old = Object.keys(out).filter(f => !fs.existsSync(path.join(ROOT, f)) || fs.readFileSync(path.join(ROOT, f), 'utf8') !== out[f]);
  if (process.argv[2] === '--check') { if (old.length) { console.error('Old: ' + old.join(', ') + '. Run node tools/village/pages.js'); process.exit(1); } console.log('up to date'); return; }
  fs.mkdirSync(path.join(ROOT, 'site/experiments'), { recursive: true }); old.forEach(f => fs.writeFileSync(path.join(ROOT, f), out[f])); console.log(old.length ? 'wrote ' + old.join('\n      ') : 'nothing to do'); console.log('spread ' + spread.toFixed(2) + ', all of them ' + usd(lo[0]) + '-' + usd(hi[0]) + ' and ' + usd(lo[1]) + '-' + usd(hi[1]));
})().catch(e => { console.error(e.message); process.exit(1); });
