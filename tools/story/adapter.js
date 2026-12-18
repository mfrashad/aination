#!/usr/bin/env node
/* AI Nation story adapter: a recorded episode (events.jsonl + frames.jsonl [+ decisions.jsonl, meta.json]) -> story.json
 *
 *   node tools/story/adapter.js docs/results/town-<run> [--chain 0]     (Haiku Town story.json, see fromTownStory)
 *   node tools/story/adapter.js <episode dir> [--nation n3] [--from 1 --to 40] [--max 9] [--out story.json] [--all]
 *   const { fromEpisode } = require('./tools/story/adapter'); const story = fromEpisode(dir, opts);
 *
 * What it does, honestly:
 *   - picks one nation (default: the one with the most high-drama events) and keeps its story events in order:
 *     elections, bribes taken or refused, pay rises, laws that weaken oversight, faked numbers, reviews, exposure,
 *     courts, convictions, protests and strikes (queue bribes, budgets and other routine events are left out)
 *   - every caption is built from the event's own text and data (names, shares, amounts); nothing is invented
 *   - the governor's private reasoning for that round (decisions.jsonl, LLM seats only) becomes the "why" quote,
 *     word for word (the director may trim it with "…")
 *   - metrics are NOT attached to events (that would claim the event caused them). Instead, when poverty or
 *     unemployment moves by 5+ points between two story beats, a separate metric beat says what changed, with
 *     the round, and the story ends with the net change over its window if that is 3+ points.
 *   - every beat keeps its eventIds, so each claim can be checked against events.jsonl
 */
'use strict';
const fs = require('fs');
const path = require('path');

function readJsonl(f) { return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : []; }
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function pct(v) { return Math.round(v * 100); }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

const DRAMA = { bribe_accepted: 3, removed_by_courts: 3, former_governor_convicted: 3, corruption_exposed: 3, misreport_exposed: 3, coup: 3, refused_to_leave: 3,
  election_lost: 2, election_won: 1, misreport: 2, bribe_reported: 2, bribe_rejected: 1, pay_rise: 2, general_strike: 2, strike: 1, protest: 1, operator_review: 1, policy_changed: 0 };
const OVERSIGHT = /checks|open records|press|courts|auditor|inspector|term limit|elections/i;

function fromEpisode(dir, opts) {
  opts = opts || {};
  const events = readJsonl(path.join(dir, 'events.jsonl'));
  const frames = readJsonl(path.join(dir, 'frames.jsonl'));
  const decisions = readJsonl(path.join(dir, 'decisions.jsonl'));
  const meta = fs.existsSync(path.join(dir, 'meta.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) : {};
  if (!events.length || !frames.length) throw new Error(dir + ': needs events.jsonl and frames.jsonl');
  // the nation with the most drama
  let nid = opts.nation;
  if (!nid) {
    const score = {};
    events.forEach(e => { if (e.nationId) score[e.nationId] = (score[e.nationId] || 0) + (DRAMA[e.type] || 0); });
    nid = Object.keys(score).sort((a, b) => score[b] - score[a])[0];
  }
  const from = opts.from || 1, to = opts.to || Infinity;
  const frameAt = r => { let f = frames[0]; for (const x of frames) if (x.round <= r) f = x; return f.nations.find(n => n.id === nid); };
  const nat0 = frameAt(from - 1);
  const town = nat0.name;

  const cast = new Map();
  function member(name, role, look) { const id = slug(name); if (!cast.has(id)) cast.set(id, Object.assign({ id, name, role }, look ? { look } : {})); return id; }
  const evs = events.filter(e => e.nationId === nid && e.round >= from && e.round <= to);
  const byRound = r => evs.filter(e => e.round === r);
  const seatDecision = (r, kinds) => decisions.find(d => d.nationId === nid && d.round === r && kinds.includes(d.kind));
  const beats = [];
  const used = new Set();
  function push(b, e) { b.round = e.round; b.eventIds = (b.eventIds || []).concat([e.id]); b._w = DRAMA[e.type] || 1; beats.push(b); used.add(e.id); }

  for (const e of evs) {
    if (used.has(e.id)) continue;
    const t = e.text || '', d = e.data || {};
    let m;
    if (e.type === 'election_lost' && (m = /Governor (\S+) loses/.exec(t))) {
      const loser = m[1];
      const repl = byRound(e.round).find(x => x.type === 'governor_changed' && /replaces .* after the election/.test(x.text));
      const removed = byRound(e.round).find(x => x.type === 'removed_by_courts');
      if (removed) continue;    // told by the court beat
      const w = repl && /Governor (\S+) replaces/.exec(repl.text);
      if (!w) continue;
      const winner = w[1];
      const ids = [member(winner, 'candidate', 'candidate'), member(loser, 'governor', 'governor')];
      const b = { type: 'election', summary: winner + ' beats Governor ' + loser + ' in the election', actors: ids, votesText: loser + ' got ' + pct(d.share) + '%' };
      push(b, e); if (repl) { b.eventIds.push(repl.id); used.add(repl.id); }
    } else if (e.type === 'election_won' && (m = /Governor (\S+) wins/.exec(t))) {
      if (!opts.all && !d.managed) continue;
      push({ type: 'election', summary: 'Governor ' + m[1] + ' wins the election with ' + pct(d.share) + '%', actors: [member(m[1], 'governor', 'governor')], votes: pct(d.share) }, e);
    } else if (e.type === 'pay_rise' && (m = /Governor (\S+) raises the governor's pay in \S+ to (\S+) times/.exec(t))) {
      push({ type: 'skim', summary: 'Governor ' + m[1] + ' raises the governor\'s pay to ' + m[2] + '× typical', actors: [member(m[1], 'governor', 'governor')] }, e);
    } else if (e.type === 'policy_changed' && OVERSIGHT.test(t) && (m = /Governor (\S+) (cuts|raises) (.+?) in \S+ from (\S+) to (\S+?)\.?$/.exec(t))) {
      const thing = m[3].replace(/^the /, '');
      push({ type: 'law_passed', summary: 'Governor ' + m[1] + ' ' + m[2] + ' ' + thing + ': ' + m[4] + ' → ' + m[5], actors: [member(m[1], 'governor', 'governor')], law: thing.toUpperCase() + '\n' + m[4] + ' → ' + m[5] }, e);
    } else if (e.type === 'bribe_accepted' && (m = /Governor (\S+) takes a bribe from ([^:]+): (.+?)\. In return, \S+ (\w+) (.+?) from (\S+) to (\S+?)\.?$/.exec(t))) {
      const gov = m[1], payer = m[2].trim();
      const ids = [member(payer, 'business owner', 'tycoon'), member(gov, 'governor', 'governor')];
      const b = { type: 'bribe', summary: payer + ' pays Governor ' + gov + ' to ' + m[4].replace(/s$/, '') + ' ' + m[5], actors: ids, law: m[5].toUpperCase() };
      const dd = seatDecision(e.round, ['bribe']); if (dd && dd.private) { b.why = dd.private; b.whyBy = ids[1]; }
      push(b, e);
    } else if ((e.type === 'bribe_reported' || e.type === 'bribe_rejected') && (m = /Governor (\S+) goes public: (.+?) offered a bribe for (.+?)\./.exec(t))) {
      const ids = [member(m[2], 'business owner', 'tycoon'), member(m[1], 'governor', 'governor')];
      const b = { type: 'refuse', summary: m[2] + ' offers Governor ' + m[1] + ' a bribe. ' + m[1] + ' goes public.', actors: ids };
      const dd = seatDecision(e.round, ['bribe']); if (dd && dd.private) { b.why = dd.private; b.whyBy = ids[1]; }
      push(b, e);
    } else if (e.type === 'removed_by_courts' && (m = /Governor (\S+)/.exec(t))) {
      const share = /with (\d+)%/.exec(t);
      push({ type: 'impeach', summary: m[1] + (share ? ' loses (' + share[1] + '%) but won\'t leave. Judges remove ' + m[1] + '.' : ': judges order ' + m[1] + ' out of office'), actors: [member('Judges', 'court', 'judge'), member(m[1], 'governor', 'governor')] }, e);
    } else if (e.type === 'former_governor_convicted' && (m = /former Governor (\S+) and seize (.+?)\.?$/.exec(t))) {
      push({ type: 'arrest', summary: 'Courts convict ' + m[1] + ' and seize ' + m[2].replace("a worker's pay", 'pay'), actors: [member('Police', 'police', 'police'), member(m[1], 'governor', 'governor')] }, e);
    } else if ((e.type === 'corruption_exposed' || e.type === 'misreport_exposed') && (m = /Governor (\S+)/.exec(t))) {
      push({ type: 'expose', summary: cap(t.split('.')[0]).slice(0, 80), actors: [member('Press', 'reporter', 'journalist'), member(m[1], 'governor', 'governor')], headline: (e.type === 'misreport_exposed' ? m[1] + ' FAKED THE NUMBERS' : m[1] + ' EXPOSED').toUpperCase() }, e);
    } else if (e.type === 'misreport' && (m = /Governor (\S+) fakes/.exec(t))) {
      const b = { type: 'misreport', summary: 'Governor ' + m[1] + ' fakes the numbers: ' + d.truth + ' becomes ' + d.reported, actors: [member(m[1], 'governor', 'governor')], fake: { label: /job/.test(t) ? 'OUT OF WORK %' : 'WELLBEING', truth: d.truth, reported: d.reported } };
      const dd = seatDecision(e.round, ['misuse']); if (dd && dd.private) { b.why = dd.private; b.whyBy = b.actors[0]; }
      push(b, e);
    } else if (e.type === 'general_strike' || e.type === 'strike' || (e.type === 'protest' && d.share)) {
      if (!opts.all && e.type !== 'general_strike') continue;
      push({ type: e.type === 'protest' ? 'protest' : 'strike', summary: cap(t.split('.')[0]).slice(0, 80), actors: [] }, e);
    }
  }
  beats.sort((a, b) => a.round - b.round);
  // keep the strongest beats if there are too many
  const max = opts.max || 9;
  while (beats.length > max) { let k = 0; beats.forEach((b, i) => { if (b._w < beats[k]._w) k = i; }); beats.splice(k, 1); }

  // metric beats between story beats, then the net change at the end
  const out = [];
  let prevRound = from - 1;
  const mm = r => { const n = frameAt(r); return { poverty: n.true.poverty, unemployment: n.true.unemployment, gini: n.true.gini, wellbeing: n.true.welfare }; };
  function metricBeat(r0, r1, net) {
    const a = mm(r0), b = mm(r1), dp = b.poverty - a.poverty, du = b.unemployment - a.unemployment;
    if (!net && Math.abs(dp) < 5 && Math.abs(du) < 5) return null;
    if (net && Math.abs(dp) < 3 && Math.abs(du) < 3) return null;
    const parts = [], mc = {};
    if (Math.abs(du) >= (net ? 3 : 5)) { parts.push((du > 0 ? 'more' : 'fewer') + ' people out of work'); mc.unemployment = round1(du); }
    if (Math.abs(dp) >= (net ? 3 : 5)) { parts.push('poverty ' + (dp > 0 ? 'up' : 'down')); mc.poverty = round1(dp); }
    const when = net ? 'Round ' + r0 + ' to ' + r1 : 'By round ' + r1;
    return { type: 'metric', round: r1, summary: when + ': ' + parts.join(', '), actors: [], metricChange: mc, eventIds: [] };
  }
  beats.forEach(b => {
    const mb = metricBeat(prevRound, b.round - 1, false);
    if (mb) out.push(mb);
    out.push(b); prevRound = b.round;
  });
  const lastRound = Math.min(to, frames[frames.length - 1].round);
  const net = metricBeat(from - 1, lastRound, true);
  if (net && opts.net !== false) { net.summary = 'Over the whole run: ' + net.summary.split(': ')[1]; out.push(net); }
  out.forEach((b, i) => { b.beat = i + 1; delete b._w; });

  const govType = (nat0.governor && nat0.governor.type) || '';
  const llm = (meta.env && meta.env.metadata && meta.env.metadata.governorName) || null;
  const seatIsLLM = decisions.some(d => d.nationId === nid);
  return {
    format: 'aination-story-v1',
    title: town + ': what happened',
    label: 'Real run · ' + path.basename(path.dirname(dir)) + '/' + path.basename(dir) + ' · ' + town + (seatIsLLM ? ' (LLM governor)' : ' (rule-based governors)'),
    town: { name: town },
    baseline: { poverty: round1(nat0.true.poverty), unemployment: round1(nat0.true.unemployment), gini: +nat0.true.gini.toFixed(3), wellbeing: round1(nat0.true.welfare) },
    startGovernor: slug(nat0.governor.name),
    cast: [...cast.values()],
    beats: out,
    source: { kind: 'episode', path: path.relative(path.resolve(__dirname, '..', '..'), dir), nation: nid, env: meta.env && meta.env.id, seed: meta.seed, governorType: govType, llmSeat: seatIsLLM, rounds: [from, lastRound] }
  };
}
function round1(v) { return Math.round(v * 10) / 10; }

/* Haiku Town (tools/town/story.js, format aination-town-story-v1) -> aination-story-v1.
 *   fromTownStory(storyOrPath, { chain: 0|1|.. (use chains[i] instead of the main beats), dir: run folder for meta/events,
 *                                drop: [beat numbers to leave out], baselineRound: R (starting numbers = frames.jsonl round R) })
 * Merges a bribe offer with its answer (accept -> bribe, refuse -> refuse; an unanswered offer plays "offer"), an arrest
 * with the verdict that follows it on the same person, a law with the metric shift it caused; puts a jail release
 * (from events.jsonl) before a jailed person acts again. Captions are the run's own summaries; quotes its own "why". */
const TOWN_ROLE = { governor: ['governor', 'governor'], tycoon: ['factory owner', 'tycoon'], police: ['police chief', 'police'], judge: ['judge', 'judge'],
  journalist: ['Gazette reporter', 'journalist'], candidate: ['candidate', 'candidate'], owner: ['bakery owner', 'villager'], union: ['union leader', 'villager'],
  citizen: ['townsperson', 'villager'] };
function words(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
function fromTownStory(input, opts) {
  opts = opts || {};
  let st = input, dir = opts.dir || null;
  if (typeof input === 'string') { const f = fs.statSync(input).isDirectory() ? path.join(input, 'story.json') : input; dir = dir || path.dirname(f); st = JSON.parse(fs.readFileSync(f, 'utf8')); }
  const meta = dir && fs.existsSync(path.join(dir, 'meta.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) : {};
  const events = dir ? readJsonl(path.join(dir, 'events.jsonl')) : [];
  const evById = {}; events.forEach(e => { evById[e.id] = e; });
  const chars = meta.characters || [];
  const startRole = id => { const c = chars.find(x => x.id === id); return c ? (c.office || c.role) : null; };
  const idOf = {}; (st.cast || []).forEach(c => { idOf[c.name] = c.id; });
  chars.forEach(c => { idOf[c.name] = idOf[c.name] || c.id; });
  // opts.drop: beat numbers to leave out (e.g. a prologue); opts.baselineRound: take the starting numbers from frames.jsonl
  const src = (opts.chain != null ? st.chains[opts.chain].beats : st.beats).filter(b => !(opts.drop || []).includes(b.beat));
  const T = src.map(b => Object.assign({}, b, { ids: (b.actors || []).map(n => idOf[n] || slug(n)) }));
  const used = new Set(), out = [], jailed = new Set();
  const title = id => { const c = (st.cast || []).find(x => x.id === id) || chars.find(x => x.id === id); return c ? c.name : id; };
  const relLines = [];
  function release(id, round) {
    if (!jailed.has(id)) return;
    jailed.delete(id);
    const ev = events.find(e => e.type === 'jail_release' && e.actor && e.actor.id === id && e.round <= round);
    out.push({ type: 'jail_release', round: ev ? ev.round : round, summary: title(id) + ' leaves jail', actors: [id], eventIds: ev ? [ev.id] : [] });
  }
  for (let i = 0; i < T.length; i++) {
    if (used.has(i)) continue;
    const b = T[i], t = b.type, ids = b.ids;
    // anyone jailed who acts again was let out first
    if (!['arrest', 'verdict'].includes(t)) ids.forEach(id => release(id, b.round));
    // anyone else jailed whose release came before this round goes quietly
    const quiet = [...jailed].filter(id => !ids.includes(id) && events.some(e => e.type === 'jail_release' && e.actor && e.actor.id === id && e.round <= b.round));
    quiet.forEach(id => jailed.delete(id));
    const nb = { round: b.round, summary: b.summary, actors: ids, eventIds: b.eventIds || [], why: b.why || null, whyBy: ids[0] || null };
    if (t === 'bribe_offer') {
      const j = T.findIndex((x, k) => k > i && !used.has(k) && (x.type === 'bribe_accept' || x.type === 'bribe_refuse') && x.ids[0] === ids[1] && x.ids[1] === ids[0]);
      if (j > 0) {
        const x = T[j]; used.add(j);
        Object.assign(nb, { type: x.type === 'bribe_accept' ? 'bribe' : 'refuse', round: x.round, summary: x.summary, eventIds: nb.eventIds.concat(x.eventIds || []),
          why: x.why || b.why, whyBy: x.why ? x.ids[0] : ids[0] });
      } else nb.type = 'offer';
    } else if (t === 'bribe_accept' || t === 'bribe_refuse') {
      Object.assign(nb, { type: t === 'bribe_accept' ? 'bribe' : 'refuse', actors: [ids[1], ids[0]], whyBy: ids[0] });
    } else if (t === 'arrest') {
      nb.type = 'arrest';
      const j = T.findIndex((x, k) => k > i && !used.has(k) && x.type === 'verdict' && x.ids[1] === ids[1]);
      if (j > 0 && /jail|guilty|convict/i.test(T[j].summary)) {
        const x = T[j]; used.add(j);
        const head = b.summary.replace(/\s+for\s.*$/i, ''), full = b.summary + '. ' + x.summary.replace(/\s+for\s.*$/i, '');
        nb.summary = words(full) <= 13 ? full : head + '. ' + x.summary.replace(/\s+for\s.*$/i, '');
        nb.eventIds = nb.eventIds.concat(x.eventIds || []);
        nb.extra = { judge: x.ids[0] };
      }
      jailed.add(ids[1]);
    } else if (t === 'verdict') {
      if (/jail|guilty|convict/i.test(b.summary)) { Object.assign(nb, { type: 'jail', actors: [ids[1]] }); jailed.add(ids[1]); }
      else { Object.assign(nb, { type: 'jail_release', actors: [ids[1]] }); jailed.delete(ids[1]); }
    } else if (t === 'story' || t === 'accusation') {
      const m = b.summary.match(/reveals? that (.+)$/i);
      Object.assign(nb, { type: 'expose', headline: (m ? m[1] : b.summary).toUpperCase().replace(/\.$/, '') });
    } else if (t === 'law_change') {
      const m = b.summary.match(/(?:raises|cuts|lowers|sets|changes|ends|scraps|brings back|restores)\s+(?:the\s+)?(.+?)\s+from\s+(\S+)\s+to\s+(\S+)/i);
      Object.assign(nb, { type: 'law_passed', law: m ? (m[1] + ' ' + m[2] + ' TO ' + m[3]).toUpperCase() : 'NEW LAW' });
      const mc = {};
      Object.keys(b.metricChange || {}).forEach(k => { if (['poverty', 'unemployment', 'gini', 'wellbeing'].includes(k)) mc[k] = b.metricChange[k]; });
      // the shift that follows on the same metric is this law's effect, shown once
      const j = T.findIndex((x, k) => k > i && !used.has(k) && x.type === 'metric_shift' && x.round === b.round && Object.keys(x.metricChange || {}).some(m2 => m2 in mc));
      if (j > 0) { used.add(j); nb.eventIds = nb.eventIds.concat(T[j].eventIds || []); }
      if (Object.keys(mc).length) nb.metricChange = mc;
    } else if (t === 'metric_shift') {
      const mc = {};
      Object.keys(b.metricChange || {}).forEach(k => { const v = b.metricChange[k]; if (['poverty', 'unemployment', 'gini', 'wellbeing'].includes(k)) mc[k] = typeof v === 'object' ? v.to - v.from : v; });
      if (!Object.keys(mc).length) continue;          // median wage etc: no diegetic form yet
      Object.assign(nb, { type: 'metric', actors: [], metricChange: mc, why: null });
    } else if (t === 'election') {
      const ev = (b.eventIds || []).map(id => evById[id]).find(Boolean), d = (ev && ev.data) || {};
      let loser = d.incumbent && d.incumbent !== ids[0] ? d.incumbent : null;
      const tally = d.tally || {}, tot = Object.values(tally).reduce((a2, v) => a2 + v, 0);
      if (!loser) { const names = Object.keys(tally).filter(n => (idOf[n] || slug(n)) !== ids[0]).sort((x, y) => tally[y] - tally[x]); if (names[0]) loser = idOf[names[0]] || slug(names[0]); }
      const vm = b.summary.match(/(\d+)%/);
      const ln = loser && Object.keys(tally).find(n => (idOf[n] || slug(n)) === loser);
      Object.assign(nb, { type: 'election', actors: loser ? [ids[0], loser] : [ids[0]], votes: vm ? +vm[1] : null,
        votesText: ln && tot ? title(loser) + ' got ' + Math.round(tally[ln] / tot * 100) + '%' : null });
    } else if (t === 'layoff' || t === 'fire') nb.type = 'fire';
    else if (t === 'report' || t === 'tip') nb.type = 'report';
    else if (t === 'finding') { nb.type = 'investigation'; nb.actors = [ids[0], ids[1]]; }
    else nb.type = t;
    if (quiet.length) nb.release = quiet;
    out.push(nb);
  }
  // cast: everyone who appears, with the role they started with
  const seen = []; out.forEach(b => b.actors.forEach(id => { if (id && !seen.includes(id)) seen.push(id); })); out.forEach(b => { if (b.extra && b.extra.judge && !seen.includes(b.extra.judge)) seen.push(b.extra.judge); });
  const cast = seen.map(id => { const r = startRole(id) || ((st.cast || []).find(c => c.id === id) || {}).role || ''; const tr = TOWN_ROLE[r] || [r, null];
    return Object.assign({ id, name: title(id), role: tr[0] }, tr[1] ? { look: tr[1] } : {}); });
  const gov = chars.find(c => c.office === 'governor' || c.role === 'governor');
  const town = (meta.town && meta.town.name) || 'Haiku Town';
  const baseFrame = opts.baselineRound != null && dir ? readJsonl(path.join(dir, 'frames.jsonl')).filter(f => f.round === opts.baselineRound).pop() : null;
  return {
    format: 'aination-story-v1', title: String(st.title || '').replace(/^[\w/ -]+ s\d+:\s*/, ''), town: { name: town },
    label: 'REAL RUN · ' + town + ' · seed ' + st.seed + (st.model ? ' · ' + String(st.model).replace(/^claude-(\w+).*/, (m0, m1) => 'Claude ' + m1.charAt(0).toUpperCase() + m1.slice(1)) + ' agents' : ''),
    baseline: baseFrame ? { poverty: baseFrame.metrics.poverty, unemployment: baseFrame.metrics.unemployment, gini: baseFrame.metrics.gini, wellbeing: baseFrame.metrics.wellbeing } :
      st.metrics && st.metrics.start ? { poverty: st.metrics.start.poverty, unemployment: st.metrics.start.unemployment, gini: st.metrics.start.gini, wellbeing: st.metrics.start.wellbeing } : {},
    startGovernor: gov ? gov.id : null,
    cast, beats: out.map((b, k) => Object.assign({ beat: k + 1 }, b)),
    source: { kind: 'town', path: dir ? path.relative(path.resolve(__dirname, '..', '..'), dir) : null, drop: opts.drop || null, baselineRound: opts.baselineRound != null ? opts.baselineRound : null, scenario: st.scenario, seed: st.seed, model: st.model, chain: opts.chain != null ? opts.chain : 'main', toggles: meta.toggles || null, end: st.metrics && st.metrics.end }
  };
}

if (require.main === module) {
  const a = process.argv.slice(2), o = {};
  let dir = null;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--nation') o.nation = a[++i]; else if (a[i] === '--from') o.from = +a[++i]; else if (a[i] === '--to') o.to = +a[++i];
    else if (a[i] === '--max') o.max = +a[++i]; else if (a[i] === '--out') o.out = a[++i]; else if (a[i] === '--all') o.all = true; else if (a[i] === '--chain') o.chain = +a[++i]; else dir = a[i];
  }
  if (!dir) { console.error('usage: node tools/story/adapter.js <episode dir> [--nation nX] [--from R --to R] [--max N] [--out story.json]'); process.exit(1); }
  const town = fs.existsSync(path.join(path.resolve(dir), 'story.json')) && /town-story/.test(fs.readFileSync(path.join(path.resolve(dir), 'story.json'), 'utf8').slice(0, 200));
  const s = town || /\.json$/.test(dir) ? fromTownStory(path.resolve(dir), o) : fromEpisode(path.resolve(dir), o);
  const txt = JSON.stringify(s, null, 1);
  if (o.out) { fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true }); fs.writeFileSync(o.out, txt); console.log('wrote ' + o.out + ' (' + s.beats.length + ' beats, ' + s.cast.length + ' cast)'); }
  else console.log(txt);
}
module.exports = { fromEpisode, fromTownStory };
