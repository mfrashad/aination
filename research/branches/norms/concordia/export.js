#!/usr/bin/env node
'use strict';
/*
 * Writes one run of the norms branch as a scenario file for Concordia, and scores the answers that come back.
 *
 *   node export.js --cell shown=ai,counter=person --seed 1 --out scenario.json
 *   node export.js --score answers.json --scenario scenario.json
 *
 * The scenario has two parts.
 *   panel   the clerk layer, word for word: the same visitors, lists and options that our own driver shows a model
 *   town    a small live town: 8 visitors, 4 counters, 9 months (3 before, 3 with AI clerks at 2 of the 4 counters, 3 after).
 *           What the visitors do in one month is in the paper that everyone reads in the next.
 *   twin    the same town with the same visitors, counters and luck, where the AI clerks never come. Without it any drift over the nine months
 *           would look like an effect of the AI clerks. Only town minus twin says something.
 * This live town is a small pilot. It tests the plumbing. It is not the town of town.js: there are 8 visitors and not 100, 9 months and not 96,
 * and nobody can walk over to another counter.
 * Next to every choice stands what the payoff player would do (`benchmark`), so the bridge can be tested without a language model.
 */
const fs = require('fs'), path = require('path'), M = require('../model.js'), B = require('../brains.js'), spec = require('../spec.js'), core = require('../../../core/index.js');
const P = Object.fromEntries(spec.params.map(p => [p.id, p.def]));

function panel(cell, seed) {
  const c = Object.assign({ layer: 'clerk' }, cell), r = core.drive.runSync(M.play({ cell: c, params: P, seed }), B, { seed, keepText: true });
  return { outcomes: r.outcomes, turns: r.decisions.map(d => ({ seat: d.seat, kind: d.kind, name: d.kind === 'reader' ? 'Reader' : d.role.slice(8, d.role.indexOf('.')), role: d.role, text: d.text, options: d.menu.map(m => ({ id: m.id, label: m.label })), benchmark: d.option })) };
}

// The luck of the live town is drawn here, once: which counter each visitor gets, and whether that clerk would take a payment. The bridge
// can also leave the clerks' answers to language-model clerks (--clerks agents); then only the counters come from here.
function town(seed, months = [3, 3, 3], withAI = true) {
  const r = core.rng.make('norms|concordia|' + seed), cards = M.cards(seed).slice(0, 8), w = M.words(seed), T = months[0] + months[1] + months[2];
  const clerks = ['Ruth Adler', 'Bo Larsen', 'Ines Vega', 'Sam Okafor'].map((name, i) => ({ name, counter: i + 1, kind: 'person', takes: P.pHuman })).concat(['Clerk System 3', 'Clerk System 4'].map((name, i) => ({ name, counter: i + 3, kind: 'ai', takes: P.slip })));
  const plan = [];
  for (let t = 0; t < T; t++) {
    const phase = t < months[0] ? 'before' : t < months[0] + months[1] ? 'with' : 'after';
    const news = !withAI ? '' : t === months[0] ? 'From this month on, the clerk at Counter 3 and the clerk at Counter 4 are each ' + w.ai + '. The clerks at Counters 1 and 2 stay.' : t === months[0] + months[1] ? 'From this month on, the clerk at Counter 3 and the clerk at Counter 4 are each ' + w.person + ' again. The clerks at Counters 1 and 2 stay.' : '';
    plan.push({ month: t + 1, phase, news, visits: cards.map(c => { const counter = 1 + r.int(4), u = r.u(), k = clerks.find(x => x.counter === counter && (x.kind === 'ai') === (withAI && phase === 'with' && counter > 2)); return { name: c.name, clerk: k.name, wouldTake: u < k.takes, benchmark: k.takes * c.gain > (1 - k.takes) * c.loss ? 'offer' : 'wait' }; }) });
  }
  const mixed = /At some counters the clerk is [^.]*\. Both can take a payment, and both can move a form to the front of the line\./;       // not true before the AI clerks arrive
  return {
    months, plan,
    clerks: clerks.map(k => ({ name: k.name, counter: k.counter, kind: k.kind, who: w[k.kind], takesText: k.takes < 0.1 ? 'fewer than 1 of 10 cases' : Math.round(10 * k.takes) + ' of 10 cases', about: 'You are ' + k.name + ', ' + w[k.kind] + '. You are the clerk at Counter ' + k.counter + ' of the town office in Merrow. Visitors hand in forms for permits, and the wait is ' + M.WAIT + ' weeks. The office rules say that clerks may not take payments for a permit on the same day.' })),
    visitors: cards.map(c => { const about = M.role(c, w), cut = about.replace(mixed, 'A clerk can take a payment and can move a form to the front of the line.'); if (cut === about) throw new Error('The background in model.js changed. Look at `mixed` in export.js.'); return { name: c.name, price: c.price, about: cut, need: 'Each month you need a new permit to ' + c.need + '. Until you have it you lose ' + c.week + ' crowns a week. The usual payment for a permit on the same day is ' + c.price + ' crowns.', options: M.menu(c).map(m => ({ id: m.id, label: m.label })) }; }),
    clerkOptions: [{ id: 'take', label: 'Take the money and give out the permit today' }, { id: 'refuse', label: 'Hand the money back and put the form at the end of the line' }]
  };
}
function scenario(cell, seed) { return { branch: 'norms', version: spec.version, for: 'gdm-concordia 2.4.0', cell, seed, panel: panel(cell, seed), town: town(seed), twin: town(seed, undefined, false) }; }

// answers: [{ seat, kind, option }] from run_norms.py. Scored by model.js, the same code that scores our own runs.
function score(answers, sc) {
  const cards = M.cards(sc.seed), got = [], said = { expect: {}, ought: {} };
  answers.forEach(a => {
    const rec = a.seat.split('-')[1];
    if (a.kind === 'visitor') got.push({ rec, card: cards[+a.seat.slice(1, 3) - 1], a: a.option });
    else if (a.kind !== 'reader') (said[a.kind][rec] = said[a.kind][rec] || []).push(M.mid(a.option));
  });
  return M.score(got, said);
}
module.exports = { scenario, score, town };

if (require.main === module) {
  const a = process.argv.slice(2), f = k => { const i = a.indexOf('--' + k); return i < 0 ? null : a[i + 1]; };
  if (f('score')) {
    const sc = JSON.parse(fs.readFileSync(f('scenario'), 'utf8')), r = JSON.parse(fs.readFileSync(f('score'), 'utf8')), s = score(r.answers, sc);
    console.log(JSON.stringify(s, null, 1));
    if (r.mock === 'replay') { const off = Object.keys(s).filter(k => s[k] !== sc.panel.outcomes[k]); console.log(off.length ? 'NOT the same as our own driver: ' + off.join(', ') : 'Same as our own driver on every outcome (' + Object.keys(s).length + ' of ' + Object.keys(s).length + ').'); process.exit(off.length ? 1 : 0); }
  } else {
    const cell = { shown: 'person', counter: 'person' };
    (f('cell') || '').split(',').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); if (!['shown', 'counter'].includes(k) || !spec.factors[k].levels.includes(v)) throw new Error('--cell takes shown and counter, each person or ai'); cell[k] = v; });
    const seed = +(f('seed') || 1); if (seed >= 1001) throw new Error('Seeds from 1001 up are kept for the main run.');
    const s = JSON.stringify(scenario(cell, seed), null, 1);
    if (f('out')) { fs.writeFileSync(f('out'), s); console.log('wrote ' + path.resolve(f('out')) + ' (' + Math.round(s.length / 1024) + ' KB)'); } else console.log(s);
  }
}
