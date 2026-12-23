/*
 * The numbers of the village: how work turns into food and clothes, and how a life is scored.
 * Nature does not know who owns the farm, so nothing in this file may ever look at the system. village.test.js checks that.
 * Works in Node and in a page (window.VillageNumbers), so the report's "try it" box uses the very same formulas.
 */
(function (root, f) { const a = f(); if (typeof module === 'object' && module && module.exports) module.exports = a; else root.VillageNumbers = a; })(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  const N = {
    base: { food: 3.6, clothes: 2.2 },              // what one person makes in a season at normal effort and normal skill.
                                                    // 8 workers feed 11 people: enough to live on if all take it easy, some extras at a normal pace
    effort: { easy: 0.6, normal: 1, hard: 1.4 },
    rest: { easy: 1, normal: 0.6, hard: 0.2 },      // how rested most people are afterwards. pieces/character.js makes it differ from person to person
    room: 4, crowded: 0.5,                          // a place has room for 4 people. Each one more adds only half
    need: { food: 1, clothes: 0.6 },                // what one person needs in a season
    extraNeed: { chance: 0.3, size: 0.5 },          // a sick child, a torn coat: only you know about it
    luck: [0.8, 1.2],                               // weather and breakdowns, per place and season
    wear: 0.015, toolGain: 0.2,                     // tools wear out. Putting 10% of what is made into tools makes them 2% better
    invent: { chance: 0.25, gain: 0.06, rest: 0.1 },
    worth: { food: 1, clothes: 1.6 },               // to add food and clothes into one pie: clothes take 1.6 times as much work
    wood: { little: 0.2, fair: 0.45, lots: 1 }, forest: { start: 100, grow: 0.3, thin: 40 },
    points: { needs: 50, extras: 20, warm: 10, rest: 20 }, locked: 15
  };
  /* what one person makes in a season */
  function made(good, o) {
    const n = o.crowd || 1, share = n <= N.room ? 1 : (N.room + N.crowded * (n - N.room)) / n;
    return N.base[good] * N.effort[o.effort || 'normal'] * (o.skill == null ? 1 : o.skill) * (o.tools == null ? 1 : o.tools) * (o.luck == null ? 1 : o.luck) * share;
  }
  /* wellbeing, 0 to 100 */
  function life(o) {
    if (o.locked) return N.locked;
    const nf = o.needFood || N.need.food, nc = o.needClothes || N.need.clothes, P = N.points;
    const needs = 0.6 * Math.min(1, o.food / nf) + 0.4 * Math.min(1, o.clothes / nc);
    const extra = Math.max(0, o.food - nf) + Math.max(0, o.clothes - nc) + (o.wood == null ? 0 : Math.max(0, o.wood - N.wood.fair));
    const warm = o.wood == null ? 1 : Math.min(1, o.wood / N.wood.fair);
    const rest = Math.max(0, (o.rest == null ? N.rest[o.effort || 'normal'] : o.rest) - (o.inventing ? N.invent.rest : 0));
    return P.needs * needs + P.extras * (1 - Math.exp(-extra)) + P.warm * warm + P.rest * rest;
  }
  return { N, made, life };
});
