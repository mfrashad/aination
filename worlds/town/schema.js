/*
 * Haiku Town story-ready event schema (events.jsonl), frame shape (frames.jsonl) and story.json shape.
 *
 * event: {id:"e12", round, type, actor:{id,name,role}, target:{id,name,role}|null, law:{id,name}|null, amount:number|null,
 *         summary:"<= 14 words, plain", why:"<the actor's own one-line reason, verbatim>"|null (null = a rule outcome),
 *         causes:[earlier event ids], effects:{poverty:+2.1, ...}|null, visible:boolean,
 *         secret?:true (it was a private act), knownBy?:[ids], exposedBy?:event id, exposedRound?:n, data?:{...}}
 * A secret act has visible:false and secret:true until someone exposes it; then visible flips to true and exposedBy
 * names the exposing event (whose causes include the secret act).
 */
'use strict';
const TYPES = ['bribe_offer', 'bribe_accept', 'bribe_refuse', 'law_change', 'contract_award', 'contract_end', 'appoint', 'close_gazette',
  'wage_cut', 'wage_raise', 'hire', 'fire', 'fire_named', 'layoff', 'propose', 'lobby', 'donation', 'campaign', 'protest', 'strike',
  'investigate', 'finding', 'rumour', 'tip', 'report', 'accusation', 'story', 'hold', 'censored', 'arrest', 'release', 'verdict', 'impeach',
  'election', 'jail_release', 'metric_shift', 'message'];
const METRICS = ['poverty', 'unemployment', 'gini', 'wellbeing', 'medianWage'];
const isRef = r => r && typeof r.id === 'string' && typeof r.name === 'string' && typeof r.role === 'string';
const num = x => typeof x === 'number' && isFinite(x);
const idn = id => +String(id).slice(1);

function validateEvent(e, known) {
  const err = [];
  if (!/^e\d+$/.test(e.id)) err.push('id');
  if (!Number.isInteger(e.round) || e.round < 0) err.push('round');
  if (TYPES.indexOf(e.type) < 0) err.push('type ' + e.type);
  if (!isRef(e.actor)) err.push('actor');
  if (e.target !== null && !isRef(e.target)) err.push('target');
  if (e.law !== null && !(e.law && typeof e.law.id === 'string' && typeof e.law.name === 'string')) err.push('law');
  if (e.amount !== null && !num(e.amount)) err.push('amount');
  if (typeof e.summary !== 'string' || !e.summary.trim()) err.push('summary');
  else if (e.summary.trim().split(/\s+/).length > 14) err.push('summary > 14 words');
  if (e.why !== null && typeof e.why !== 'string') err.push('why');
  if (!Array.isArray(e.causes) || e.causes.some(c => !/^e\d+$/.test(c) || idn(c) >= idn(e.id) || (known && !known.has(c)))) err.push('causes');
  if (e.effects !== null && (typeof e.effects !== 'object' || Object.keys(e.effects).some(k => METRICS.indexOf(k) < 0 || !num(e.effects[k])))) err.push('effects');
  if (typeof e.visible !== 'boolean') err.push('visible');
  if (e.secret && !Array.isArray(e.knownBy)) err.push('knownBy');
  if (e.exposedBy && (!e.visible || !e.secret)) err.push('exposedBy');
  return err;
}
function validateEvents(events) {
  const known = new Set(), out = [];
  events.forEach(e => { const er = validateEvent(e, known); if (er.length) out.push(e.id + ': ' + er.join(', ')); known.add(e.id); });
  return out;
}
function validateFrame(f) {
  const err = [];
  if (!Number.isInteger(f.round)) err.push('round');
  ['poverty', 'unemployment', 'gini', 'wellbeing', 'medianWage'].forEach(k => { if (!num(f.metrics && f.metrics[k])) err.push('metrics.' + k); });
  if (!f.characters || typeof f.characters !== 'object') err.push('characters');
  else Object.keys(f.characters).forEach(id => { const c = f.characters[id]; if (!num(c.wealth) || ['free', 'charged', 'jailed'].indexOf(c.status) < 0) err.push('character ' + id); });
  return err;
}
function validateStory(st) {
  const err = [];
  if (!Array.isArray(st.beats) || !st.beats.length) return ['beats'];
  st.beats.forEach((b, i) => {
    if (b.beat !== i + 1) err.push('beat number ' + i);
    if (!Number.isInteger(b.round)) err.push('round ' + i);
    if (typeof b.summary !== 'string' || !b.summary) err.push('summary ' + i);
    if (!Array.isArray(b.actors) || !Array.isArray(b.eventIds) || !b.eventIds.length) err.push('actors/eventIds ' + i);
    if (i && b.round < st.beats[i - 1].round) err.push('order ' + i);
  });
  return err;
}
module.exports = { TYPES, METRICS, validateEvent, validateEvents, validateFrame, validateStory };
