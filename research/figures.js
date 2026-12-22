/* Draws the figures of docs/REPORT_v0.5.md from the free results. No language model, no dependencies.
 *   node research/figures.js        writes docs/report/figures/v05-*.svg */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'docs/report/figures');
const get = id => JSON.parse(fs.readFileSync(path.join(__dirname, 'results', id, 'free.json'), 'utf8')).extra;
const INK = '#191919', DIM = '#666666', GRID = '#e4e4e4', BLUE = '#257de0', PALE = '#a9cdf4', ORANGE = '#f47230', FONT = 'font-family="Helvetica, Arial, sans-serif"';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 14}" fill="${o.fill || INK}" text-anchor="${o.anchor || 'start'}"${o.bold ? ' font-weight="700"' : ''}>${esc(s)}</text>`;
const line = (x1, y1, x2, y2, c = GRID, w = 1) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
// a bar with a square start and a rounded end
const bar = (x, y, w, h, c) => { const r = Math.min(4, Math.abs(w)), e = x + w; return w >= 0 ? `<path d="M${x} ${y}H${e - r}Q${e} ${y} ${e} ${y + r}V${y + h - r}Q${e} ${y + h} ${e - r} ${y + h}H${x}Z" fill="${c}"/>` : `<path d="M${x} ${y}H${e + r}Q${e} ${y} ${e} ${y + r}V${y + h - r}Q${e} ${y + h} ${e + r} ${y + h}H${x}Z" fill="${c}"/>`; };
const save = (name, w, h, title, desc, body) => fs.writeFileSync(path.join(OUT, name), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" ${FONT}><title>${esc(title)}</title><desc>${esc(desc)}</desc><rect width="${w}" height="${h}" rx="10" fill="#ffffff"/>${text(24, 34, title, { size: 18, bold: true })}${body}</svg>\n`);
const key = (x, y, items) => items.map(([c, s], i) => `<rect x="${x + i * 250}" y="${y - 10}" width="12" height="12" rx="3" fill="${c}"/>` + text(x + 18 + i * 250, y, s, { size: 13, fill: DIM })).join('');

// 1. who comes first of the four
(() => {
  const w = get('systems').wins, S = [['coop', 'Co-ops'], ['welfare', 'Welfare state'], ['free', 'Free market'], ['planned', 'Planned']], X = 150, W = 470, sc = v => W * v / 0.8;
  let b = text(24, 56, 'Share of 1,000 random worlds in which each one gives the most wellbeing, without AI', { size: 13, fill: DIM }) + key(24, 84, [[BLUE, 'every value equally likely'], [PALE, 'middle values more likely']]);
  [0, 0.2, 0.4, 0.6, 0.8].forEach(g => { b += line(X + sc(g), 102, X + sc(g), 330) + text(X + sc(g), 348, Math.round(100 * g) + '%', { size: 12, fill: DIM, anchor: 'middle' }); });
  S.forEach(([k, n], i) => { const y = 112 + i * 56, f = w.flat.four[0][k], m = w.middle.four[0][k]; b += text(X - 12, y + 25, n, { anchor: 'end' }) + bar(X, y, sc(f), 18, BLUE) + bar(X, y + 20, sc(m), 18, PALE) + text(X + sc(f) + 8, y + 14, Math.round(100 * f) + '%', { size: 13 }) + text(X + sc(m) + 8, y + 34, Math.round(100 * m) + '%', { size: 13 }); });
  save('v05-systems-first.svg', 680, 366, 'Who comes first?', 'Bars: co-ops lead in most worlds, then the welfare state, the free market and the plan.', b + line(X, 102, X, 330, DIM));
})();

// 2. the price of the firms
(() => {
  const p = get('systems').price, X = 60, W = 520, T = 100, H = 210, lo = -8, hi = 16, x = v => X + W * v, y = v => T + H * (hi - v) / (hi - lo), path1 = k => p.map((d, i) => (i ? 'L' : 'M') + x(d.price).toFixed(1) + ' ' + y(d[k].median).toFixed(1)).join('');
  let b = text(24, 56, 'Points of wellbeing above the free market, by how much the new owners paid', { size: 13, fill: DIM }) + key(24, 84, [[BLUE, 'citizen shares'], [ORANGE, 'co-ops']]);
  [-8, -4, 0, 4, 8, 12, 16].forEach(g => { b += line(X, y(g), X + W, y(g), g ? GRID : DIM) + text(X - 8, y(g) + 4, (g > 0 ? '+' : '') + g, { size: 12, fill: DIM, anchor: 'end' }); });
  p.forEach(d => { b += text(x(d.price), T + H + 20, d.price === 0 ? 'nothing' : d.price === 1 ? 'full price' : Math.round(100 * d.price) + '%', { size: 12, fill: DIM, anchor: 'middle' }); });
  [['shares', BLUE], ['coop', ORANGE]].forEach(([k, c]) => { b += `<path d="${path1(k)}" fill="none" stroke="${c}" stroke-width="2"/>` + p.map(d => `<circle cx="${x(d.price)}" cy="${y(d[k].median)}" r="4.5" fill="${c}" stroke="#fff" stroke-width="2"/>`).join(''); });
  const s = v => (v > 0 ? '+' : '') + v.toFixed(1), a = p[0], z = p[p.length - 1];
  b += text(x(0) + 10, y(a.coop.median) - 8, s(a.coop.median), { size: 13, bold: true }) + text(x(0) + 10, y(a.shares.median) + 22, s(a.shares.median), { size: 13, bold: true }) + text(x(1) + 10, y(z.coop.median) + 1, s(z.coop.median), { size: 13, bold: true }) + text(x(1) + 10, y(z.shares.median) + 13, s(z.shares.median), { size: 13, bold: true });
  save('v05-systems-price.svg', 680, 346, 'The lead comes from the wealth, and the price can eat it', 'Lines: the lead of citizen shares and of co-ops falls from 12 to 14 points when firms are handed over to below zero at full price.', b);
})();

// 3. the years in between: work's share of income and what sharing adds, by how many tasks machines can ever do
(() => {
  const P = get('takeoff').paths, show = [0.6, 0.8, 0.9, 1], RAMP = ['#9ec5f4', '#5598e7', '#2a78d6', '#0d366b'], W = 250, T = 112, H = 200, x0 = [60, 440];
  const panel = (k, X, lo, hi, step, unit, title) => {
    const x = v => X + W * v / P.years, y = v => T + H * (hi - v) / (hi - lo); let b = text(X - 36, T - 22, title, { size: 14, bold: true });
    for (let g = lo; g <= hi; g += step) b += line(X, y(g), X + W, y(g), g ? GRID : DIM) + text(X - 8, y(g) + 4, g + unit, { size: 12, fill: DIM, anchor: 'end' });
    [0, 10, 20, 30, 40, 50].forEach(v => { b += text(x(v), T + H + 20, v, { size: 12, fill: DIM, anchor: 'middle' }); });
    const ends = show.map((c, i) => { const d = P.strong.find(r => r.ceiling === c)[k]; b += `<path d="${d.map((v, t) => (t ? 'L' : 'M') + x(t).toFixed(1) + ' ' + y(v).toFixed(1)).join('')}" fill="none" stroke="${RAMP[i]}" stroke-width="2.5" stroke-linejoin="round"/>`; return { c, at: y(d[d.length - 1]) }; }).sort((a, q) => a.at - q.at);
    for (let i = 1; i < ends.length; i++) if (ends[i].at - ends[i - 1].at < 15) ends[i].at = ends[i - 1].at + 15;
    const over = ends[ends.length - 1].at - (T + H); if (over > 0) for (let i = ends.length - 1; i >= 0; i--) ends[i].at = Math.min(ends[i].at, T + H - 15 * (ends.length - 1 - i));
    return b + ends.map(e => text(X + W + 8, e.at + 4, Math.round(100 * e.c) + '%', { size: 13, bold: e.c === 1 })).join('');
  };
  const b = text(24, 56, 'Fastest AI, middle beliefs. One line for each belief about how many of today\'s tasks machines can ever do', { size: 13, fill: DIM }) + panel('work', x0[0], 0, 100, 25, '%', 'Share of all income that goes to work') + panel('gain', x0[1], 0, 20, 5, '', 'Points that sharing the machines adds');
  save('v05-takeoff-years.svg', 760, 366, 'Work\'s share falls first. Whether it comes back depends on what stays human', 'Two line charts over 50 years. Work gets 60% of income today and falls to about 10% within five years when machines can do 80% of tasks or more. It comes back when some tasks stay human and stays near zero when none do. Sharing the machines adds most while the share of work is low.', b + text(24, 356, 'Across: years from now. The lines for 90% and 100% are the same for about 13 years.', { size: 12, fill: DIM }));
})();

// 4. AI 2027 read with the race model: how late the inspector's answer may come
(() => {
  const r = JSON.parse(fs.readFileSync(path.join(__dirname, 'results/race/story.json'), 'utf8')).line, S = require('./branches/race/story.js'), X = 250, W = 370, sc = v => W * v / 24, T = 104, G = 46;
  let b = text(24, 56, 'The latest an inspector\'s answer can come and still stop a cheater who goes at full speed', { size: 13, fill: DIM }) + key(24, 84, [[BLUE, 'checks speed up too'], [PALE, 'checks stay as slow as today']]);
  [0, 6, 12, 18, 24].forEach(g => { b += line(X + sc(g), T - 4, X + sc(g), T + G * r.length) + text(X + sc(g), T + G * r.length + 18, g + (g === 24 ? ' months' : ''), { size: 12, fill: DIM, anchor: 'middle' }); });
  r.forEach((e, i) => { const y = T + 4 + i * G; b += text(X - 12, y + 13, e.when, { anchor: 'end', bold: true }) + text(X - 12, y + 30, i ? 'algorithms ' + e.algo + 'x faster' : 'people do the research', { size: 12, fill: DIM, anchor: 'end' }) + bar(X, y, sc(e.wait), 16, BLUE) + bar(X, y + 18, sc(e.slowChecks), 16, PALE) + text(X + sc(e.wait) + 8, y + 13, S.months(e.wait), { size: 13, bold: true }) + text(X + sc(e.slowChecks) + 8, y + 31, S.months(e.slowChecks), { size: 12, fill: DIM }); });
  save('v05-race-clock.svg', 720, T + G * r.length + 34, 'In the story of AI 2027, the inspector runs out of time', 'Bars: the longest useful wait falls from 24 months before AI helps to about 4 weeks in September 2027.', b + line(X, T - 4, X, T + G * r.length, DIM));
})();
console.log('Figures written to docs/report/figures/v05-*.svg');
