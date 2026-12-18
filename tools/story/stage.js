/* AI Nation story stage: draws a director timeline (tools/story/director.js) at any time t, deterministically.
 *
 *   StoryStage.create(canvas, timeline) -> { draw(t), seg(t) }
 *
 * The town is one map (StoryDirector.LAYOUT) drawn with the village pack art (packs/village/art.js) and the
 * story-scale folk (packs/village/folk.js). The camera flies between places; each beat plays its scene as a
 * function of time; the street of villagers shows the metrics (poverty, jobs, inequality) as clothes, poses and
 * houses. Text (captions, name tags, one number chip, quote cards, headlines) is drawn on top in screen space,
 * kept out of the right rail (x >= 920) and the bottom 250 px.
 */
(function () {
  'use strict';
  var F = window.VillageFolk, VA = window.VillageArt, D = window.StoryDirector;
  var W = 1080, H = 1920, SAFE_R = 900, SAFE_B = 1650, CAP_Y = 250;
  var FONT_D = '"Bricolage Grotesque", "IBM Plex Sans", sans-serif', FONT_M = '"IBM Plex Mono", monospace', FONT_P = '"Pixelify Sans", "IBM Plex Mono", monospace', FONT_N = '"Playfair Display", Georgia, serif';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(p) { p = clamp(p, 0, 1); return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function easeOut(p) { p = clamp(p, 0, 1); return 1 - Math.pow(1 - p, 3); }
  function back(p) { p = clamp(p, 0, 1); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function win(a, t0, t1) { return clamp((a - t0) / (t1 - t0), 0, 1); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function create(canvas, TL) {
    var g = canvas.getContext('2d'), L = TL.layout, castById = {};
    TL.cast.forEach(function (c) { castById[c.id] = c; });
    var ground = makeGround(L);
    var trees = makeTrees(L);

    // ------------------------------------------------------------ camera
    var cam = { x: 200, y: 300, s: 3 };
    function camAt(seg, u) {
      var k = seg.cam;
      if (u <= k[0].u) return k[0];
      for (var i = 1; i < k.length; i++) {
        if (u <= k[i].u) {
          if (k[i].cut) return k[i - 1];
          var p = ease((u - k[i - 1].u) / Math.max(0.001, k[i].u - k[i - 1].u));
          return { x: lerp(k[i - 1].x, k[i].x, p), y: lerp(k[i - 1].y, k[i].y, p), s: Math.exp(lerp(Math.log(k[i - 1].s), Math.log(k[i].s), p)) };
        }
      }
      return k[k.length - 1];
    }
    function sx(x) { return (x - cam.x) * cam.s + W / 2; }
    function sy(y) { return (y - cam.y) * cam.s + H / 2; }
    function sprite(cv, x, y, alpha, scale) {
      if (!cv) return;
      var s = cam.s * (scale || 1), X = Math.round(sx(x) - cv.ax * s), Y = Math.round(sy(y) - cv.ay * s);
      if (X > W || Y > H || X + cv.width * s < 0 || Y + cv.height * s < 0) return;
      if (alpha != null && alpha < 1) { if (alpha <= 0) return; g.globalAlpha = alpha; }
      g.drawImage(cv, X, Y, Math.round(cv.width * s), Math.round(cv.height * s));
      g.globalAlpha = 1;
    }

    // ------------------------------------------------------------ persistent world
    var HOUSE_KIND = ['hut', 'cottage', 'house'], TY_KIND = [['cottage', 0], ['house', 0], ['mansion', 0], ['mansion', 1]];
    function bld(kind, o) { return F.building(kind, o || {}); }
    function worldStatic(list, st, opt) {
      opt = opt || {};
      var B = L.buildings;
      list.push({ y: B.court.y, cv: bld('court'), x: B.court.x });
      list.push({ y: B.hall.y, cv: bld('hall', { roof: VA.C('#3a6ab0') }), x: B.hall.x });
      list.push({ y: B.press.y, cv: bld('press'), x: B.press.x });
      list.push({ y: B.jail.y, cv: bld('jail'), x: B.jail.x, jail: true });
      list.push({ y: B.factory.y, cv: bld('factory', { closed: !!opt.factoryClosed }), x: B.factory.x });
      var ty = opt.tycoonOverride || TY_KIND[clamp(st.tycoon, 0, 3)];
      if (!opt.hideTycoon) list.push({ y: B.mansion.y, cv: bld(ty[0], { gold: !!ty[1], v: 3, roof: VA.C('#7a4a8a') }), x: B.mansion.x });
      L.houses.forEach(function (h, i) {
        if (opt.houseOverride && opt.houseOverride[i]) { list.push(opt.houseOverride[i]); return; }
        var hs = st.houses[i] || { tier: 1 };
        list.push({ y: h.y, cv: bld(HOUSE_KIND[hs.tier], { v: i, cracked: hs.cracked }), x: h.x });
      });
      trees.forEach(function (t) { list.push(t); });
      // props on the plaza
      list.push({ y: L.props.board.y, cv: F.prop('board'), x: L.props.board.x, board: true });
      if (!opt.boardBusy) [[-8, -10], [4, -12], [10, -8]].forEach(function (d, k) { list.push({ y: L.props.board.y + 0.1 + k * 0.01, x: L.props.board.x + d[0], cv: F.prop('paper'), z: 1, yd: d[1], pin: true }); });
    }

    // ------------------------------------------------------------ characters
    function lookOf(id) { var c = castById[id]; return c ? c.look : 'villager'; }
    function ch(id, x, y, o) {
      o = o || {};
      var c = castById[id] || { look: 'villager', name: id };
      var spec = { look: c.look, v: o.v != null ? o.v : (VA.hash(id) % 10), tier: o.tier, view: o.view || 'side', face: o.face || 'right', pose: o.pose || 'stand', f: o.f || 0, expr: o.expr || 'neutral', sash: o.sash, cuffs: o.cuffs };
      if (spec.view === 'front') spec.face = null;
      var cv = F.char(spec);
      return { y: y, x: x, cv: cv, ch: true, id: id, tag: o.tag, alpha: o.alpha, hold: o.hold, holdA: o.holdA, bubble: o.bubble, bubbleA: o.bubbleA, z: o.z || 0 };
    }
    function walkPos(a, t0, t1, p0, p1) {
      var p = clamp((a - t0) / (t1 - t0), 0, 1), moving = a > t0 && a < t1;
      return { x: lerp(p0.x, p1.x, p), y: lerp(p0.y, p1.y, p), moving: moving, f: moving ? [1, 0, 3, 2][Math.floor(a * 8) % 4] : 0, face: p1.x >= p0.x ? 'right' : 'left' };
    }
    function hand(e) { return { x: e.x + e.cv.hand[0], y: e.y + e.cv.hand[1] }; }
    function headTop(e) { return { x: e.x, y: e.y + e.cv.top }; }

    // ------------------------------------------------------------ the street (diegetic metrics)
    function slotOf(i) { return { x: L.slots[i][0], y: L.slots[i][1] }; }
    function curbOf(i, st) {
      // jobless villagers fill the curb in the order they lost their jobs (stable per villager)
      var order = [6, 2, 8, 4, 1, 9, 3, 0, 7, 5], k = order.indexOf(i);
      return { x: L.curb[k][0], y: L.curb[k][1] };
    }
    function vilExpr(v) { return v.jobless || v.tier === 0 ? 'sad' : v.tier === 2 ? 'happy' : 'neutral'; }
    function villagerEnt(i, v, extra) {
      extra = extra || {};
      var p = v.jobless ? curbOf(i) : slotOf(i), pose = v.jobless ? 'sit' : v.tier === 0 ? 'beg' : 'stand';
      var spec = { look: 'villager', v: i, tier: v.tier, view: 'front', pose: pose, expr: extra.expr || vilExpr(v) };
      var cv = F.char(spec), e = { x: p.x, y: p.y, cv: cv, ch: true, vil: i, alpha: extra.alpha };
      if (pose === 'beg') e.hold = 'bowl';
      if (v.jobless) e.sign = true;
      return e;
    }
    // the street at local time u of a segment: before-state plus the metric ops played so far
    function streetAt(seg, u, list, fx) {
      var st = JSON.parse(JSON.stringify(seg.before || seg.state || TL.start)), anim = {}, houseOv = {}, tyOv = null;
      (seg.ops || []).forEach(function (o) {
        var a = u - o.t0;
        if (a < 0) return;
        if (o.metric === 'poverty' || o.metric === 'wellbeing') {
          o.ids.forEach(function (id, c) {
            var tc = 0.25 + c * 0.32;
            if (o.metric === 'poverty' && a >= tc + 0.12) st.vil[id].tier = o.delta > 0 ? 0 : (st.vil[id].tier === 0 ? 1 : st.vil[id].tier);
            if (a >= tc - 0.05 && a < tc + 0.45 && o.metric === 'poverty') fx.push({ kind: 'puff', x: slotOf(id).x, y: slotOf(id).y - 8, f: Math.floor((a - tc + 0.05) / 0.12) });
            if (a >= tc + 0.15 && a < 2.6) anim[id] = { bubble: o.metric === 'wellbeing' ? (o.delta > 0 ? 'heart' : 'tear') : (o.delta > 0 ? 'tear' : 'heart'), bA: win(a, tc + 0.15, tc + 0.3), expr: o.metric === 'wellbeing' ? (o.delta > 0 ? 'happy' : 'sad') : null };
          });
          (o.extra || []).forEach(function (id, c) {
            var tc = 1.3 + c * 0.25;
            if (a >= tc + 0.12) st.vil[id].tier = 2;
            if (a >= tc - 0.05 && a < tc + 0.45) fx.push({ kind: 'puff', x: slotOf(id).x, y: slotOf(id).y - 8, f: Math.floor((a - tc + 0.05) / 0.12) });
          });
        }
        if (o.metric === 'unemployment') {
          o.ids.forEach(function (id, c) {
            var tc = 0.2 + c * 0.32, door = { x: L.buildings.factory.x, y: L.buildings.factory.y + 2 }, curb = curbOf(id);
            if (o.delta > 0) {
              if (a >= tc) { st.vil[id].jobless = true; anim[id] = { walkFrom: door, walkTo: curb, w0: tc, w1: tc + 1.3, a: a, drop: tc + 0.55 }; }
            } else if (a >= tc) {
              st.vil[id].jobless = a < tc + 1.2; anim[id] = a < tc + 1.2 ? { walkFrom: curb, walkTo: door, w0: tc, w1: tc + 1.1, a: a, happy: true } : null;
              if (a >= tc + 1.2 && a < tc + 1.6) fx.push({ kind: 'puff', x: slotOf(id).x, y: slotOf(id).y - 8, f: Math.floor((a - tc - 1.2) / 0.1) });
            }
          });
        }
        if (o.houses && o.houses.length && o.metric !== 'gini') {
          var hc = 1.1;
          o.houses.forEach(function (h) {
            var before = st.houses[h], afterH = seg.after.houses[h], hp = L.houses[h];
            if (a < hc) return;
            if (o.metric === 'poverty' && o.delta < 0 && afterH.tier !== before.tier) {
              var p = clamp((a - hc) / 1.1, 0, 1);
              if (p < 1) { houseOv[h] = { y: hp.y, x: hp.x, cv: bld(HOUSE_KIND[afterH.tier], { v: h, stage: Math.max(0.12, p) }) }; fx.push({ kind: 'scaffold', x: hp.x, y: hp.y, w: 44, h: 46, a: 1 - p * 0.6 }); }
              if (a >= hc + 1.1 && a < hc + 1.5) fx.push({ kind: 'puff', x: hp.x, y: hp.y - 14, f: Math.floor((a - hc - 1.1) / 0.1), big: true });
              if (a >= hc + 1.1) { before.tier = afterH.tier; before.cracked = false; }
            } else {
              if (a >= hc) { before.cracked = afterH.cracked; }
              if (a >= hc && a < hc + 0.45) fx.push({ kind: 'puff', x: hp.x, y: hp.y - 6, f: Math.floor((a - hc) / 0.11), dust: true });
            }
          });
        }
        if (o.metric === 'gini' && o.tycoon) {
          var tc2 = 0.5, B = L.buildings.mansion;
          if (a >= tc2 && a < tc2 + 0.5) fx.push({ kind: 'puff', x: B.x, y: B.y - 18, f: Math.floor((a - tc2) / 0.12), big: true });
          if (a < tc2 + 0.15) tyOv = TY_KIND[o.tycoon.from]; else st.tycoon = o.tycoon.to;
          if (o.delta > 0 && a >= tc2 + 0.2 && a < tc2 + 1.6) for (var k = 0; k < 4; k++) fx.push({ kind: 'sparkle', x: B.x - 20 + ((k * 13) % 40), y: B.y - 30 - ((k * 7) % 18), f: Math.floor((a * 10 + k) % 4) });
          (o.houses || []).forEach(function (h) { if (a >= 1.2) st.houses[h].cracked = seg.after.houses[h].cracked; if (a >= 1.2 && a < 1.6) fx.push({ kind: 'puff', x: L.houses[h].x, y: L.houses[h].y - 6, f: Math.floor((a - 1.2) / 0.1), dust: true }); });
        }
      });
      // villagers
      st.vil.forEach(function (v, i) {
        var an = anim[i];
        if (an && an.walkFrom) {
          var w = walkPos(an.a, an.w0, an.w1, an.walkFrom, an.walkTo);
          if (w.moving || an.a < an.w0) {
            var cv = F.char({ look: 'villager', v: i, tier: v.tier, view: 'side', face: w.face, pose: 'walk', f: w.f, expr: an.happy ? 'happy' : (an.a > an.drop ? 'sad' : 'neutral') });
            var e = { x: w.x, y: w.y, cv: cv, ch: true, vil: i };
            if (!an.happy && an.a < an.drop) e.hold = 'hammer';
            list.push(e);
            if (!an.happy && an.a >= an.drop) fx.push({ kind: 'drop', name: 'hammer', x: lerp(an.walkFrom.x, an.walkTo.x, clamp((an.drop - an.w0) / (an.w1 - an.w0), 0, 1)), y: lerp(an.walkFrom.y, an.walkTo.y, clamp((an.drop - an.w0) / (an.w1 - an.w0), 0, 1)), a: an.a - an.drop });
            if (!an.happy && an.a >= an.drop + 0.1) list[list.length - 1].bubble = 'tear';
            return;
          }
          if (an.happy) return;   // gone into the factory
          var se = villagerEnt(i, v); se.bubble = 'tear'; list.push(se);
          return;
        }
        var ve = villagerEnt(i, v, an && an.expr ? { expr: an.expr } : null);
        if (an && an.bubble) { ve.bubble = an.bubble; ve.bubbleA = an.bA; }
        list.push(ve);
      });
      return { st: st, houseOv: houseOv, tyOv: tyOv };
    }

    // ------------------------------------------------------------ scenes (a = seconds into the action)
    var SC = {};
    function govSash(id, seg, a) { return (a < seg.action.t1 - seg.action.t0 ? seg.before.gov : seg.after.gov) === id; }
    SC.bribe = SC.refuse = function (seg, a, list, fx, ov, refuse) {
      refuse = refuse || seg.type === 'refuse';
      var P = L.places[seg.place], X = seg.actors[0], Y = seg.actors[1];
      var tx = P.x + 12, xEnd = P.x - 10;
      var xw = walkPos(a, 0.05, 1.1, { x: P.x - 64, y: P.y + 2 }, { x: xEnd, y: P.y + 2 });
      var giving = a >= 1.1 && a < (refuse ? 2.5 : 1.9);
      var xExpr = refuse ? (a > 1.8 ? 'nervous' : 'smug') : (a > 1.9 ? 'happy' : 'smug');
      var ex = ch(X, xw.x, xw.y, { face: 'right', pose: xw.moving ? 'walk' : giving ? 'give' : 'stand', f: xw.f, expr: xExpr, tag: true, sash: govSash(X, seg, a) });
      var yPose = refuse ? (a >= 1.5 && a < 2.3 ? 'push' : 'stand') : (a >= 1.35 && a < 1.95 ? 'take' : 'stand');
      var yExpr = refuse ? (a >= 1.5 ? 'angry' : 'neutral') : (a >= 1.9 ? 'smug' : a >= 1.2 ? 'nervous' : 'neutral');
      var ey = ch(Y, tx, P.y + 2, { face: 'left', pose: yPose, expr: yExpr, tag: true, sash: govSash(Y, seg, a) });
      list.push(ex, ey);
      // the bag: in Kira's hand, then across (bribe) or pushed back (refuse)
      var hx = hand(ex), hy = hand(ey), bag;
      if (refuse) {
        bag = { x: hx.x + 2, y: hx.y + 6 };
        if (a >= 1.5 && a < 1.65) bag.x += 2 * Math.sin(a * 60);
        list.push({ x: bag.x, y: bag.y, cv: F.prop('bag'), prop: true, z: 1 });
        if (a >= 1.65 && a < 3.0) fx.push({ kind: 'xmark', x: (hx.x + hy.x) / 2 + 3, y: bag.y - 16, p: back((a - 1.65) / 0.25) });
        if (a >= 1.9) ex.bubble = 'sweat';
      } else {
        var p = clamp((a - 1.5) / 0.4, 0, 1), arc = Math.sin(p * Math.PI) * 6;
        bag = { x: lerp(hx.x + 2, hy.x - 2, ease(p)), y: lerp(hx.y + 6, hy.y + 6, ease(p)) - arc };
        list.push({ x: bag.x, y: bag.y, cv: F.prop('bag'), prop: true, z: 1 });
        if (a >= 1.9 && a < 3.0) for (var k = 0; k < 3; k++) fx.push({ kind: 'sparkle', x: bag.x - 7 + k * 7, y: bag.y - 12 - (k % 2) * 4, f: Math.floor(a * 12 + k * 2) % 4 });
        if (a >= 2.0) ey.bubble = 'cash';
      }
    };
    SC.offer = function (seg, a, list, fx) {
      // a bribe held out, not (yet) taken: the bag stays in the giver's hand
      var P = L.places[seg.place], X = seg.actors[0], Y = seg.actors[1];
      var xw = walkPos(a, 0.05, 1.1, { x: P.x - 64, y: P.y + 2 }, { x: P.x - 10, y: P.y + 2 });
      var ex = ch(X, xw.x, xw.y, { face: 'right', pose: xw.moving ? 'walk' : a >= 1.1 ? 'give' : 'stand', f: xw.f, expr: 'smug', tag: true, sash: govSash(X, seg, a) });
      var ey = ch(Y, P.x + 12, P.y + 2, { face: 'left', pose: 'stand', expr: a >= 1.3 ? 'shocked' : 'neutral', tag: true, sash: govSash(Y, seg, a) });
      list.push(ex, ey);
      var hx = hand(ex), wob = a >= 1.25 && a < 1.6 ? Math.round(1.5 * Math.sin(a * 50)) : 0;
      list.push({ x: hx.x + 2 + wob, y: hx.y + 6, cv: F.prop('bag'), prop: true, z: 1 });
      if (a >= 1.25 && a < 2.2) for (var k = 0; k < 2; k++) fx.push({ kind: 'sparkle', x: hx.x - 3 + k * 9, y: hx.y - 6 - k * 3, f: Math.floor(a * 12 + k * 2) % 4 });
      if (a >= 1.5) ey.bubble = 'quest';
      if (a >= 1.3) ex.bubble = 'cash';
    };
    SC.report = function (seg, a, list, fx) {
      // X walks a paper over to Y (the police), who reads it
      var P = L.places[seg.place], X = seg.actors[0], Y = seg.actors[1] || seg.actors[0];
      var xw = walkPos(a, 0.05, 1.1, { x: P.x + 64, y: P.y + 4 }, { x: P.x + 14, y: P.y + 4 });
      var ex = ch(X, xw.x, xw.y, { face: 'left', pose: xw.moving ? 'walk' : a < 1.6 ? 'give' : 'point', f: xw.f, expr: 'angry', tag: true, sash: govSash(X, seg, a) });
      var ey = ch(Y, P.x - 10, P.y + 2, { face: 'right', pose: a >= 1.5 ? 'inspect' : 'stand', expr: a >= 1.8 ? 'shocked' : 'neutral', tag: true, sash: govSash(Y, seg, a) });
      list.push(ex, ey);
      var hx = hand(ex), hy = hand(ey), p = clamp((a - 1.2) / 0.35, 0, 1);
      if (a < 2.0) list.push({ x: lerp(hx.x - 2, hy.x + 2, ease(p)), y: lerp(hx.y - 4, hy.y - 4, ease(p)), cv: F.prop('paper'), prop: true, z: 2 });
      if (a >= 1.8) ey.bubble = 'bang';
    };
    SC.donation = function (seg, a, list, fx) {
      var P = L.places[seg.place], X = seg.actors[0], Y = seg.actors[1] || seg.actors[0];
      var xw = walkPos(a, 0.05, 1.4, { x: P.x - 62, y: P.y + 6 }, { x: P.x - 12, y: P.y + 6 });
      var ex = ch(X, xw.x, xw.y, { face: 'right', pose: xw.moving ? 'walk' : a < 1.6 ? 'carry' : 'stand', f: xw.f, expr: 'smug', tag: true });
      var ey = ch(Y, P.x + 8, P.y - 2, { face: 'left', pose: a > 1.7 ? 'cheer' : 'stand', expr: a > 1.7 ? 'happy' : 'neutral', tag: true, sash: govSash(Y, seg, a) });
      list.push(ex, ey);
      var sackPos = a < 1.6 ? { x: hand(ex).x, y: hand(ex).y + 2 } : { x: P.x - 1, y: P.y + 3 };
      list.push({ x: sackPos.x, y: sackPos.y, cv: F.prop('sack'), prop: true, z: 1 });
      if (a >= 1.7) { ey.bubble = 'heart'; for (var k = 0; k < 3; k++) fx.push({ kind: 'sparkle', x: P.x - 8 + k * 7, y: P.y - 14, f: Math.floor(a * 12 + k) % 4 }); }
    };
    SC.law_passed = function (seg, a, list, fx, ov) {
      var B = L.props.board, X = seg.actors[0];
      var dx = B.x + 34, dy = B.y + 10;
      var ex = ch(X, dx + 4, dy - 4, { face: 'left', pose: a < 1.8 ? 'write' : 'point', f: Math.floor(a * 6) % 2, expr: 'smug', tag: true, sash: govSash(X, seg, a) });
      list.push({ x: dx - 6, y: dy + 2, cv: F.prop('desk'), prop: true }, ex);
      if (a < 1.9) list.push({ x: dx - 10, y: dy - 9, cv: F.prop('paper'), prop: true, z: 2 });
      else if (a < 2.3) { var p = ease((a - 1.9) / 0.4); list.push({ x: lerp(dx - 10, B.x, p), y: lerp(dy - 9, B.y - 12, p) - Math.sin(p * Math.PI) * 14, cv: F.prop('paper'), prop: true, z: 3 }); }
      if (a >= 2.3) ov.boardText = { text: seg.law || 'NEW LAW', p: back((a - 2.3) / 0.3) };
    };
    SC.misreport = function (seg, a, list, fx, ov) {
      var B = L.props.board, X = seg.actors[0], fk = seg.fake || { label: 'WELLBEING', truth: 61, reported: 67 };
      var ex = ch(X, B.x + 20, B.y + 8, { face: 'left', pose: a > 0.5 && a < 2.4 ? 'write' : 'stand', f: Math.floor(a * 6) % 2, expr: a > 2.4 ? 'smug' : 'nervous', tag: true, sash: govSash(X, seg, a) });
      list.push(ex);
      ov.boardText = { text: fk.label + '\n' + (a < 1.6 ? fk.truth : fk.reported), strike: a >= 1.1 && a < 1.6, p: 1, fake: a >= 1.6 };
      if (a > 2.4) ex.bubble = 'sweat';
    };
    SC.review = function (seg, a, list, fx, ov) {
      var B = L.props.board, X = seg.actors[0] || 'inspector', ok = !(seg.extra && seg.extra.failed);
      var xw = walkPos(a, 0, 0.9, { x: B.x + 60, y: B.y + 8 }, { x: B.x + 22, y: B.y + 8 });
      var ex = ch(X, xw.x, xw.y, { face: 'left', pose: xw.moving ? 'walk' : 'inspect', f: xw.f, expr: 'neutral', tag: true });
      list.push(ex);
      if (seg.fake) ov.boardText = { text: (seg.fake.label || 'WELLBEING') + '\n' + seg.fake.reported, p: 1, fake: true };
      if (a > 0.9 && a < 1.8) ex.bubble = 'quest';
      if (a >= 1.8) fx.push({ kind: ok ? 'check' : 'xmark', x: B.x, y: B.y - 30, p: back((a - 1.8) / 0.25) });
    };
    SC.expose = function (seg, a, list, fx, ov) {
      var P = L.places[seg.place], J = seg.actors[0], Y = seg.actors[1], jl = lookOf(J);
      var cam = jl === 'journalist';
      var yx = P.x - 12;
      var ey = ch(Y, yx, P.y + 2, { face: 'right', pose: a > 1.25 && a < 2.0 ? 'take' : 'stand', expr: a >= 1.2 ? (a >= 2.1 ? 'shocked' : 'nervous') : 'neutral', tag: true, sash: govSash(Y, seg, a) });
      var jw = walkPos(a, 0.05, 1.0, { x: P.x + 64, y: P.y + 2 }, { x: P.x + 16, y: P.y + 2 });
      var ej = ch(J, jw.x, jw.y, { face: 'left', pose: jw.moving ? 'walk' : cam ? (a < 2.0 ? 'photo' : 'point') : 'point', f: jw.f, expr: cam ? 'neutral' : 'angry', tag: true, sash: govSash(J, seg, a) });
      list.push(ey, ej);
      if (a >= 1.2) ey.bubble = 'sweat';
      if (cam && ej.cv.cam) [1.2, 1.6].forEach(function (tf) { if (a >= tf && a < tf + 0.22) fx.push({ kind: 'flash', x: ej.x + ej.cv.cam[0], y: ej.y + ej.cv.cam[1], p: (a - tf) / 0.22 }); });
      if (!cam && a > 1.1 && a < 2.0) ej.bubble = 'bang';
      if (a >= 2.0) ov.paper = { headline: seg.headline || 'EXPOSED', p: (a - 2.0) / 0.35 };
    };
    SC.investigation = function (seg, a, list, fx) {
      var P = L.places[seg.place], I = seg.actors[0], Y = seg.actors[1];
      var ey = ch(Y, P.x - 10, P.y + 2, { face: 'right', expr: a > 1 ? 'nervous' : 'neutral', tag: true, sash: govSash(Y, seg, a) });
      var iw = walkPos(a, 0.05, 1.0, { x: P.x + 60, y: P.y + 4 }, { x: P.x + 12, y: P.y + 4 });
      var ei = ch(I, iw.x, iw.y, { face: 'left', pose: iw.moving ? 'walk' : 'inspect', f: iw.f, tag: true });
      list.push(ey, ei);
      if (a > 1.0) ei.bubble = 'quest';
      if (a > 1.4) ey.bubble = 'sweat';
    };
    SC.arrest = function (seg, a, list, fx, ov) {
      var P = L.places[seg.place], O = seg.actors[0], X = seg.actors[1] || seg.actors[0], J = L.places.jail, Bj = L.buildings.jail;
      if (a < 2.0) {
        var ex = ch(X, P.x - 8, P.y + 2, { face: a < 1.15 ? 'right' : 'right', view: a >= 1.15 ? 'front' : 'side', pose: a >= 1.15 ? 'cuffed' : 'stand', cuffs: a >= 1.15, expr: a >= 1.15 ? 'sad' : a > 0.6 ? 'nervous' : 'neutral', tag: true });
        var ow = walkPos(a, 0.05, 1.0, { x: P.x + 64, y: P.y + 2 }, { x: P.x + 8, y: P.y + 2 });
        var eo = ch(O, ow.x, ow.y, { face: 'left', pose: ow.moving ? 'walk' : a < 1.3 ? 'give' : 'stand', f: ow.f, expr: 'neutral', tag: true });
        list.push(ex, eo);
        if (a >= 1.15 && a < 1.5) fx.push({ kind: 'sparkle', x: P.x - 8, y: P.y - 8, f: Math.floor((a - 1.15) * 14) % 4 });
        if (a >= 1.2) ex.bubble = 'tear';
        if (a >= 1.15 && a < 1.9) ov.click = { x: P.x - 8, y: P.y - 6, p: (a - 1.15) / 0.75 };
        return;
      }
      // cut to the jail: the officer leads them in, the cell door closes
      var cell = bld('jail').cell, cx = Bj.x + cell.x + cell.w / 2, cy = Bj.y + 1;
      var b = a - 2.0;
      var pw = walkPos(b, 0, 1.2, { x: Bj.x - 70, y: J.y + 4 }, { x: cx - 4, y: J.y + 4 });
      var inCell = b >= 1.35;
      var xp = inCell ? { x: cx, y: cy } : { x: pw.x, y: pw.y };
      if (b >= 1.2 && b < 1.35) xp = { x: lerp(cx - 4, cx, (b - 1.2) / 0.15), y: lerp(J.y + 4, cy, (b - 1.2) / 0.15) };
      var ex2 = ch(X, xp.x, xp.y, { view: inCell ? 'front' : 'side', face: 'right', pose: pw.moving ? 'walk' : 'cuffed', f: pw.f, cuffs: true, expr: 'sad', tag: true });
      var eo2 = ch(O, (inCell ? cx - 26 : pw.x - 15), J.y + 6, { face: 'right', pose: pw.moving ? 'walk' : 'stand', f: pw.f, expr: 'neutral', tag: true });
      ex2.inCell = inCell; ex2.z = inCell ? -1 : 0;
      list.push(ex2, eo2);
      ov.bars = { close: clamp((b - 1.5) / 0.3, 0, 1) };
      if (b >= 1.8) ex2.bubble = 'tear';
    };
    SC.jail = function (seg, a, list, fx, ov) { SC.arrest(Object.assign({}, seg, { actors: [seg.actors[1] ? seg.actors[0] : 'police', seg.actors[1] || seg.actors[0]] }), a + 2.0, list, fx, ov); };
    SC.jail_release = function (seg, a, list, fx, ov) {
      var X = seg.actors[seg.actors.length - 1], Bj = L.buildings.jail, cell = bld('jail').cell, cx = Bj.x + cell.x + cell.w / 2, J = L.places.jail;
      ov.bars = { close: 1 - clamp((a - 0.3) / 0.3, 0, 1) };
      var w = walkPos(a, 0.7, 2.0, { x: cx, y: J.y + 4 }, { x: cx + 26, y: J.y + 10 });
      var e = a < 0.7 ? ch(X, cx, Bj.y + 1, { view: 'front', expr: 'shocked', tag: true }) : ch(X, w.x, w.y, { face: 'right', pose: w.moving ? 'walk' : 'cheer', f: w.f, expr: 'happy', tag: true });
      e.inCell = a < 0.7; e.z = a < 0.7 ? -1 : 0;
      list.push(e);
    };
    SC.impeach = function (seg, a, list, fx, ov) {
      var P = L.places.court, Jd = seg.actors[0], Y = seg.actors[1] || seg.actors[0];
      var ej = ch(Jd, P.x + 14, P.y - 2, { face: 'left', pose: 'gavel', f: (a > 0.75 && a < 0.95) || (a > 1.15 && a < 1.35) ? 1 : 0, expr: 'angry', tag: true });
      var yw = walkPos(a, 2.1, 3.5, { x: P.x - 10, y: P.y + 4 }, { x: P.x - 76, y: P.y + 10 });
      var ey = ch(Y, yw.x, yw.y, { face: a < 2.1 ? 'right' : 'left', view: 'side', pose: yw.moving ? 'walk' : a > 1.5 ? 'slump' : 'stand', f: yw.f, expr: a > 1.4 ? 'sad' : 'nervous', sash: a < 1.5, tag: true });
      list.push({ x: P.x + 10, y: P.y + 3, cv: F.prop('desk'), prop: true, z: 2 }, ej, ey);
      ej.z = -1;
      if (a >= 0.95 && a < 1.15) fx.push({ kind: 'bang', x: P.x + 22, y: P.y - 10 });
      if (a >= 1.35 && a < 1.55) fx.push({ kind: 'bang', x: P.x + 22, y: P.y - 10 });
      if (a >= 1.5) { var p = clamp((a - 1.5) / 0.9, 0, 1); fx.push({ kind: 'sashfly', x: P.x - 10 - p * 16, y: P.y - 12 - Math.sin(p * Math.PI) * 18 + p * 14, rot: p }); }
      if (a >= 1.6) ey.bubble = 'tear';
    };
    SC.election = function (seg, a, list, fx, ov) {
      var P = L.places.stage, Z = seg.actors[0], box = { x: P.x + 10, y: P.y + 8 };
      list.push({ x: box.x, y: box.y, cv: F.prop('ballotbox'), prop: true, z: 1 });
      var zIn = a >= 2.4;
      var ez = ch(Z, P.x - 14, P.y - 2, { face: 'right', view: zIn ? 'front' : 'side', pose: zIn ? 'cheer' : 'stand', expr: zIn ? 'happy' : 'nervous', sash: a >= 2.6 || seg.before.gov === Z, tag: true });
      list.push(ez);
      [0, 1, 2, 3].forEach(function (k) {
        var t0 = 0.1 + k * 0.5, vid = [1, 4, 8, 2][k];
        var w = walkPos(a, t0, t0 + 0.45, { x: box.x + 60, y: box.y + 4 }, { x: box.x + 10, y: box.y + 4 });
        var voting = a >= t0 + 0.45 && a < t0 + 0.75;
        var w2 = walkPos(a, t0 + 0.75, t0 + 1.25, { x: box.x + 10, y: box.y + 4 }, { x: box.x + 30 + k * 9, y: box.y + 18 });
        var pos = a < t0 + 0.75 ? w : w2, gone = a < t0;
        if (gone) return;
        var cv = F.char({ look: 'villager', v: vid, tier: 1, view: 'side', face: pos === w2 && a > t0 + 0.75 ? 'right' : 'left', pose: pos.moving ? 'walk' : voting ? 'vote' : 'stand', f: pos.f, expr: a > 2.4 ? 'happy' : 'neutral' });
        list.push({ x: pos.x, y: pos.y, cv: cv, ch: true, vil: vid });
        if (voting) { var p = (a - t0 - 0.45) / 0.3; list.push({ x: box.x + 4, y: box.y - 16 + p * 6, cv: F.prop('ballot'), prop: true, z: 2 }); }
      });
      if (a >= 2.4) for (var k = 0; k < 18; k++) { var tt = a - 2.4, ang = k * 2.39; fx.push({ kind: 'confetti', x: P.x - 14 + Math.cos(ang) * (8 + tt * 30) * (1 + (k % 3) * 0.3), y: P.y - 30 + Math.sin(ang) * 10 + tt * tt * 40 - tt * 30, c: k % 5 }); }
      if (a >= 2.6 && a < 3.0) fx.push({ kind: 'sparkle', x: P.x - 14, y: P.y - 12, f: Math.floor((a - 2.6) * 10) % 4 });
      if (seg.actors[1]) { var lo = ch(seg.actors[1], P.x - 38, P.y + 2, { face: 'right', pose: a > 2.5 ? 'slump' : 'stand', expr: a > 2.4 ? 'sad' : 'nervous', sash: a < 2.6 && seg.before.gov === seg.actors[1], tag: true }); list.push(lo); if (a > 2.7) lo.bubble = 'tear'; }
      if (a >= 2.5 && (seg.votes || seg.votesText)) ov.chipVotes = { text: seg.votesText || seg.votes + '% of the vote', x: P.x - 14, y: P.y - 34, p: (a - 2.5) / 0.3 };
    };
    SC.strike = SC.protest = function (seg, a, list, fx, ov) {
      var P = L.places[seg.place], text = seg.placard || (seg.type === 'strike' ? 'STRIKE!' : 'FAIR PAY!');
      [0, 1, 2, 3].forEach(function (k) {
        var vid = [2, 6, 9, 4][k], x = P.x - 30 + k * 20, y = P.y + 6 + (k % 2) * 6, f = (Math.floor(a * 3 + k) % 2);
        var cv = F.char({ look: 'villager', v: vid, tier: 1, view: 'front', pose: 'sign', expr: 'angry' });
        var e = { x: x, y: y - f, cv: cv, ch: true, vil: vid, placard: k % 2 === 0 ? text : null };
        list.push(e);
        if (k % 2 === 0) ov.placards = (ov.placards || []).concat([{ x: x, y: y - f + cv.top - 1, text: text }]);
        if (a > 0.4 + k * 0.2) e.bubble = k % 2 ? 'angry' : null;
      });
      if (seg.actors[0]) list.push(ch(seg.actors[0], P.x + 40, P.y + 2, { face: 'left', expr: 'nervous', tag: true, sash: govSash(seg.actors[0], seg, a) }));
    };
    SC.fire = SC.wage_cut = function (seg, a, list, fx, ov) {
      var P = L.places.factory, X = seg.actors[0], vid = 3;
      var ex = ch(X, P.x + 20, P.y - 2, { face: 'left', pose: a > 0.7 && a < 1.6 ? 'point' : 'stand', expr: 'smug', tag: true });
      list.push(ex);
      var w = walkPos(a, 1.4, 2.6, { x: P.x - 4, y: P.y + 2 }, { x: P.x - 50, y: P.y + 10 });
      var cv = F.char({ look: 'villager', v: vid, tier: 1, view: 'side', face: a < 1.4 ? 'right' : 'left', pose: w.moving ? 'walk' : a > 2.6 ? 'slump' : 'stand', f: w.f, expr: a > 1.2 ? 'sad' : 'neutral' });
      var ew = { x: w.x, y: w.y, cv: cv, ch: true, vil: vid };
      list.push(ew);
      if (seg.type === 'fire') { if (a < 1.3) ew.hold = 'hammer'; else fx.push({ kind: 'drop', name: 'hammer', x: P.x - 4, y: P.y + 2, a: a - 1.3 }); }
      else { var p = clamp((a - 0.8) / 0.4, 0, 1); if (a > 0.8 && a < 1.6) list.push({ x: lerp(ex.x - 6, P.x, p), y: P.y - 8, cv: F.prop('coin'), prop: true, z: 2 }); }
      if (a > 1.4) ew.bubble = 'tear';
    };
    SC.skim = function (seg, a, list, fx) {
      var P = L.places.hall, X = seg.actors[0], chest = { x: P.x - 12, y: P.y + 4 };
      list.push({ x: chest.x, y: chest.y, cv: F.prop('chest'), prop: true });
      var ex = ch(X, P.x + 8, P.y + 2, { face: 'left', pose: a > 0.6 && a < 2.0 ? 'take' : 'stand', expr: 'smug', tag: true, sash: govSash(X, seg, a) });
      list.push(ex);
      for (var k = 0; k < 6; k++) { var t0 = 0.7 + k * 0.2, p = clamp((a - t0) / 0.35, 0, 1); if (a >= t0 && p < 1) list.push({ x: lerp(chest.x, hand(ex).x, p), y: lerp(chest.y - 10, hand(ex).y, p) - Math.sin(p * Math.PI) * 10, cv: F.prop('coin'), prop: true, z: 3 }); }
      if (a > 1.8) ex.bubble = 'cash';
    };
    SC.generic = function (seg, a, list, fx) {
      var P = L.places[seg.place] || L.places.hall;
      seg.actors.slice(0, 2).forEach(function (id, k) { list.push(ch(id, P.x - 12 + k * 24, P.y + 2, { face: k ? 'left' : 'right', expr: 'neutral', tag: true, sash: govSash(id, seg, a) })); });
    };
    SC.metric = function () {};

    // ------------------------------------------------------------ main draw
    function segAt(t) { var S = TL.segments; for (var i = 0; i < S.length; i++) if (t < S[i].t1) return S[i]; return S[S.length - 1]; }
    function draw(t) {
      var seg = segAt(t), u = t - seg.t0;
      var c = camAt(seg, u); cam = { x: c.x, y: c.y, s: c.s };
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#6f9150'; g.fillRect(0, 0, W, H);
      // ground
      var s = cam.s;
      g.drawImage(ground, Math.round(sx(0)), Math.round(sy(0)), Math.round(L.W * s), Math.round(L.H * s));
      var list = [], fx = [], ov = {};
      // state for the persistent world
      var st = seg.kind === 'beat' ? (u < seg.action.t1 ? seg.before : seg.after) : (seg.state || TL.start);
      var street = null;
      if (seg.kind === 'beat' && seg.ops.length) street = streetAt(seg, u, list, fx);
      else street = streetAt({ before: st, ops: [], after: st }, 0, list, fx);
      var wopt = { houseOverride: street.houseOv, tycoonOverride: street.tyOv };
      worldStatic(list, street.st, wopt);
      // jailed people stay in their cell
      var jailed = (seg.kind === 'beat' ? (u < seg.action.t1 ? seg.before : seg.after) : (seg.state || TL.start)).jailed || [];
      var Bj = L.buildings.jail, jc = bld('jail').cell;
      var actorsNow = seg.kind === 'beat' && u >= seg.action.t0 && u < seg.action.t1 + (seg.why ? seg.why.t1 - seg.why.t0 : 0) + 0.01 ? seg.actors : [];
      if (seg.kind === 'beat' && (seg.type === 'arrest' || seg.type === 'jail')) actorsNow = seg.actors;
      jailed.forEach(function (id, k) { if (actorsNow.indexOf(id) >= 0) return; var e = ch(id, Bj.x + jc.x + jc.w / 2 + (k - (jailed.length - 1) / 2) * 12, Bj.y + 1, { view: 'front', expr: 'sad' }); e.inCell = true; e.z = -1; list.push(e); });
      var barsClose = 1;
      // the beat's scene
      if (seg.kind === 'beat' && seg.type !== 'metric') {
        var a = u - seg.action.t0, A = seg.action.t1 - seg.action.t0;
        if (u >= seg.action.t0 - 0.0) {
          var hold = Math.min(a, A);   // after the action the last pose holds (quote card, consequences)
          var before = list.length;
          (SC[seg.type] || SC.generic)(seg, hold < A ? a : A - 0.001, list, fx, ov);
          if (seg.why && u >= seg.why.t0) for (var q = before; q < list.length; q++) if (list[q].ch) list[q].tag = list[q].id === seg.why.by;
          if (u > seg.action.t1 + 0.3 && seg.ops.length) for (var q2 = before; q2 < list.length; q2++) list[q2].tag = false;
        } else {
          // camera on its way: the actors wait at their marks
          (SC[seg.type] || SC.generic)(seg, 0, list, fx, ov);
          for (var q3 = 0; q3 < list.length; q3++) list[q3].tag = false;
        }
        if (ov.bars) barsClose = ov.bars.close;
      }
      if (seg.kind === 'cast') drawCastWorld(seg, u, list);
      // depth sort and draw
      list.sort(function (p, q) { return (p.y + (p.z || 0) * 0.01) - (q.y + (q.z || 0) * 0.01); });
      var tags = [], bubbles = [], signs = [];
      list.forEach(function (e) {
        if (e.ch) shadow(e.x, e.y);
        if (e.inCell) { drawInCell(e); }
        else if (e.pin) { if (!ov.boardText) sprite(e.cv, e.x, L.props.board.y + e.yd, 1); }
        else sprite(e.cv, e.x, e.y, e.alpha);
        if (e.jail) { var bc = clamp(barsClose, 0, 1), cl = bld('jail').cell, bars = F.prop('bars', { w: cl.w, h: cl.h }); var off = (1 - bc) * cl.w; sprite(bars, e.x + cl.x + cl.w / 2 - off, e.y + cl.y + cl.h); }
        if (e.hold && e.cv.hand) { var hp = { x: e.x + e.cv.hand[0], y: e.y + e.cv.hand[1] }; var pc = F.prop(e.hold); sprite(pc, hp.x, hp.y + (e.hold === 'bowl' ? 2 : 3)); }
        if (e.sign) signs.push(e);
        if (e.tag) tags.push(e);
        if (e.bubble) bubbles.push(e);
      });
      signs.forEach(function (e) { sprite(F.prop('cardboard'), e.x, e.y + 1); });
      drawFx(fx);
      bubbles.forEach(function (e) { var p = e.bubbleA == null ? 1 : e.bubbleA; sprite(F.bubble(e.bubble), e.x + 3, e.y + e.cv.top - 1 - (1 - p) * 3, p); });
      // ----- screen-space overlays
      signs.forEach(function (e) { if (cam.s >= 3.5) signText(e); });
      if (ov.boardText) boardText(ov.boardText);
      (ov.placards || []).forEach(placardText);
      if (seg.kind === 'beat') beatOverlay(seg, u, tags, ov);
      if (seg.kind === 'hook') hookOverlay(seg, u);
      if (seg.kind === 'cast') castOverlay(seg, u);
      if (seg.kind === 'street') streetOverlay(seg, u);
      if (seg.kind === 'verdict') verdictOverlay(seg, u);
      labelOverlay(seg, u, t);
    }

    // ------------------------------------------------------------ world drawing helpers
    function shadow(x, y) {
      var s = cam.s;
      g.fillStyle = 'rgba(30,40,20,0.28)';
      for (var i = -5; i <= 5; i++) { var hh = i * i > 16 ? 1 : 2; g.fillRect(Math.round(sx(x + i - 0.5)), Math.round(sy(y - hh / 2 + 0.5)), Math.ceil(s), Math.ceil(hh * s)); }
    }
    function drawInCell(e) {
      var Bj = L.buildings.jail, cl = bld('jail').cell;
      g.save(); g.beginPath();
      g.rect(sx(Bj.x + cl.x + 1), sy(Bj.y + cl.y + 1), (cl.w - 2) * cam.s, (cl.h - 2) * cam.s); g.clip();
      sprite(e.cv, e.x, e.y, e.alpha);
      g.restore();
    }
    function drawFx(fx) {
      fx.forEach(function (f) {
        if (f.kind === 'puff') { if (f.f >= 0 && f.f < 4) sprite(F.prop('puff', f.f), f.x, f.y + 8, f.dust ? 0.85 : 1, f.big ? 1.6 : 1); }
        else if (f.kind === 'sparkle') sprite(F.prop('sparkle', ((f.f % 4) + 4) % 4), f.x, f.y);
        else if (f.kind === 'xmark' || f.kind === 'check') { var cv = F.prop(f.kind); sprite(cv, f.x, f.y + cv.height / 2 * 0, 1, Math.max(0.01, f.p)); }
        else if (f.kind === 'flash') {
          var X = sx(f.x), Y = sy(f.y), r = (1 - f.p) * 0 + 40 + f.p * 120, a = 1 - f.p;
          var gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, 'rgba(255,255,240,' + a + ')'); gr.addColorStop(0.35, 'rgba(255,250,200,' + a * 0.7 + ')'); gr.addColorStop(1, 'rgba(255,250,200,0)');
          g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2);
          g.fillStyle = 'rgba(255,255,255,' + a + ')'; var s = cam.s; g.fillRect(X - 9 * s * a, Y - s / 2, 18 * s * a, s); g.fillRect(X - s / 2, Y - 9 * s * a, s, 18 * s * a);
        } else if (f.kind === 'bang') {
          var bx = sx(f.x), by = sy(f.y), s2 = cam.s; g.fillStyle = '#fff2a0';
          [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4], [1.4, 0], [-1.4, 0]].forEach(function (d) { g.fillRect(bx + d[0] * 5 * s2, by + d[1] * 5 * s2, s2 * 1.5, s2 * 1.5); });
        } else if (f.kind === 'sashfly') {
          var cv2 = F.prop('sash'); g.save(); g.translate(sx(f.x), sy(f.y)); g.rotate(f.rot * 2.5); g.drawImage(cv2, -cv2.width * cam.s / 2, -cv2.height * cam.s / 2, cv2.width * cam.s, cv2.height * cam.s); g.restore();
        } else if (f.kind === 'confetti') {
          g.fillStyle = ['#e8445a', '#f2c13d', '#3a6ad8', '#3ac85a', '#ffffff'][f.c]; g.fillRect(Math.round(sx(f.x)), Math.round(sy(f.y)), Math.ceil(cam.s), Math.ceil(cam.s * 1.5));
        } else if (f.kind === 'drop') {
          var p = clamp(f.a / 0.3, 0, 1); sprite(F.prop(f.name), f.x + 4 * p, f.y - 8 + 8 * (p * p));
        } else if (f.kind === 'scaffold') {
          var s3 = cam.s, x0 = sx(f.x - f.w / 2), y1 = sy(f.y), y0 = sy(f.y - f.h);
          g.globalAlpha = f.a; g.fillStyle = '#8a5a34';
          for (var k = 0; k <= 4; k++) g.fillRect(Math.round(x0 + k * f.w / 4 * s3), y0, Math.ceil(s3), y1 - y0);
          for (var j = 1; j <= 3; j++) g.fillRect(x0, Math.round(y0 + j * (y1 - y0) / 4), f.w * s3, Math.ceil(s3));
          g.globalAlpha = 1;
        }
      });
    }
    function drawCastWorld(seg, u, list) { /* the cast panel draws its own sprites */ }

    // ------------------------------------------------------------ text helpers
    function fitLines(text, font, maxW) {
      g.font = font;
      var out = [];
      String(text).split('\n').forEach(function (para) {
        var ws = para.split(' '), line = '';
        ws.forEach(function (w) { var tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > maxW && line) { out.push(line); line = w; } else line = tt; });
        out.push(line);
      });
      return out;
    }
    function plate(x, y, w, h, alpha, r) { g.fillStyle = 'rgba(14,20,30,' + (alpha == null ? 0.88 : alpha) + ')'; rr(g, x, y, w, h, r || 22); g.fill(); }
    function caption(text, u0, u, opt) {
      opt = opt || {};
      var p = easeOut((u - u0) / 0.35);
      if (p <= 0) return 0;
      var size = opt.size || 64, font = '800 ' + size + 'px ' + FONT_D, lines = fitLines(text, font, 790);
      var lh = size * 1.08, h = lines.length * lh + 44, y = (opt.y || CAP_Y) + (1 - p) * 18;
      g.globalAlpha = p;
      plate(48, y, 852, h, 0.9);
      g.fillStyle = opt.color || '#ffffff'; g.font = font; g.textBaseline = 'top';
      lines.forEach(function (l, i) { g.fillText(l, 78, y + 24 + i * lh); });
      g.globalAlpha = 1;
      return y + h;
    }
    // the role follows the office: a candidate who wins reads GOVERNOR, a removed governor FORMER GOVERNOR
    function roleNow(c, id, govNow) {
      var r = c.role || '', isGovRole = /governor|mayor/i.test(r);
      if (govNow === undefined) return r;
      if (govNow === id && !isGovRole) return 'governor';
      if (govNow !== id && isGovRole && !/former/i.test(r)) return 'former ' + r;
      return r;
    }
    var curGov;
    function tag(e, a, placed, govNow) {
      var c = castById[e.id]; if (!c) return null;
      if (govNow !== undefined) c = { name: c.name, role: roleNow(c, e.id, govNow) };
      var top = sy(e.y + e.cv.top) - 18 - (e.bubble ? 15 * cam.s : 0), X = sx(e.x);
      if (X < -10 || X > W + 10) return null;            // walking in from off-screen: no tag yet
      g.font = '600 40px ' + FONT_P; var w1 = g.measureText(c.name).width;
      g.font = '500 24px ' + FONT_M; var role = (c.role || '').toUpperCase(), w2 = g.measureText(role).width;
      var w = Math.max(w1, w2) + 36, h = role ? 88 : 60, x = clamp(X - w / 2, 30, SAFE_R - w), y = top - h;
      // a clash with a tag already placed: slide sideways (tags are placed left to right), stack up only if there is no room
      var hit = function (r) { return x < r.x + r.w + 8 && x + w > r.x - 8 && y < r.y + r.h + 8 && y + h > r.y - 8; };
      (placed || []).forEach(function (r) {
        if (!hit(r)) return;
        if (r.x + r.w + 12 + w <= SAFE_R) x = r.x + r.w + 12;
        else if (r.x - 12 - w >= 30 && X < r.x + r.w / 2) x = r.x - 12 - w;
        else y = r.y - h - 14;
      });
      g.globalAlpha = a;
      var tx = clamp(X, x + 20, x + w - 20);
      if (Math.abs(tx - X) > 4 || y + h + 14 < top - 4) { g.strokeStyle = 'rgba(14,20,30,0.9)'; g.lineWidth = 5; g.beginPath(); g.moveTo(tx, y + h + 10); g.lineTo(X, top + 6); g.stroke(); }
      plate(x, y, w, h, 0.9, 14);
      g.fillStyle = 'rgba(14,20,30,0.9)'; g.beginPath(); g.moveTo(tx - 12, y + h); g.lineTo(tx + 12, y + h); g.lineTo(tx, y + h + 14); g.fill();
      g.textBaseline = 'top'; g.fillStyle = '#ffffff'; g.font = '600 40px ' + FONT_P; g.fillText(c.name, x + (w - w1) / 2, y + 8);
      if (role) { g.fillStyle = '#f2c13d'; g.font = '500 24px ' + FONT_M; g.fillText(role, x + (w - w2) / 2, y + 54); }
      g.globalAlpha = 1;
      return { x: x, y: y, w: w, h: h };
    }
    function chip(text, good, x, y, p) {
      if (p <= 0) return;
      g.font = '700 46px ' + FONT_M; var w = g.measureText(text).width + 40, h = 72;
      x = clamp(x - w / 2, 40, SAFE_R - w); y = clamp(y - h, 300, SAFE_B - h);
      g.globalAlpha = clamp(p, 0, 1);
      g.save(); g.translate(x + w / 2, y + h / 2); var sc = back(p); g.scale(sc, sc);
      g.fillStyle = good ? '#1f7a44' : '#b8323a'; rr(g, -w / 2, -h / 2, w, h, 36); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; rr(g, -w / 2, -h / 2, w, h, 36); g.stroke();
      g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, -w / 2 + 20, 2);
      g.restore(); g.globalAlpha = 1;
    }
    function boardText(b) {
      var B = L.props.board, x0 = sx(B.x - 13), y0 = sy(B.y - 18), w = 26 * cam.s, h = 11 * cam.s;
      var sc = clamp(b.p, 0, 1.2);
      g.save(); g.translate(x0 + w / 2, y0 + h / 2); g.scale(sc, sc);
      g.fillStyle = '#fbf8f0'; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = b.fake ? '#b8323a' : '#20202a'; g.textBaseline = 'middle';
      var lines = String(b.text).split('\n'), size = Math.min(h / (lines.length * 1.15), 44 * cam.s / 8);
      g.font = '700 ' + size + 'px ' + FONT_P;
      lines.forEach(function (l, i) { var tw = g.measureText(l).width, fs = Math.min(1, (w - 12) / tw); g.save(); g.scale(fs, 1); g.fillText(l, -tw / 2, (i - (lines.length - 1) / 2) * size * 1.1); g.restore(); });
      if (b.strike) { g.strokeStyle = '#b8323a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-w / 4, size * 0.55); g.lineTo(w / 4, size * 0.55); g.stroke(); }
      g.restore();
    }
    function placardText(p) {
      var X = sx(p.x), Y = sy(p.y), w = 26 * cam.s, h = 12 * cam.s;
      var x = X - w / 2, y = Y - h;
      g.fillStyle = '#3a2614'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
      g.fillStyle = '#f2ead6'; g.fillRect(x, y, w, h);
      g.fillStyle = '#b8323a'; g.font = '700 ' + Math.round(h * 0.5) + 'px ' + FONT_P; g.textBaseline = 'middle';
      var tw = g.measureText(p.text).width, fs = Math.min(1, (w - 10) / tw); g.save(); g.translate(X, y + h / 2); g.scale(fs, 1); g.fillText(p.text, -tw / 2, 0); g.restore();
    }
    function signText(e) {
      var X = sx(e.x), Y = sy(e.y + 1 - 4), s = cam.s;
      g.fillStyle = '#4a2a14'; g.font = '700 ' + Math.round(3.4 * s) + 'px ' + FONT_P; g.textBaseline = 'middle';
      var t = 'NO JOB', tw = g.measureText(t).width; g.fillText(t, X - tw / 2, Y);
    }
    function newspaper(n) {
      var p = clamp(n.p, 0, 1), sc = back(p);
      if (p <= 0) return;
      var w = 800, h = 380, x = 60, y = 560;
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((1 - p) * -0.25 + 0.02); g.scale(sc, sc);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-w / 2 + 12, -h / 2 + 14, w, h);
      g.fillStyle = '#f4efe0'; g.fillRect(-w / 2, -h / 2, w, h);
      g.fillStyle = '#20202a'; g.fillRect(-w / 2 + 24, -h / 2 + 86, w - 48, 4); g.fillRect(-w / 2 + 24, -h / 2 + 96, w - 48, 2);
      g.font = '900 52px ' + FONT_N; g.textBaseline = 'top'; var m = 'The ' + TL.town + ' Daily', mw = g.measureText(m).width; g.fillText(m, -mw / 2, -h / 2 + 22);
      var lines = fitLines(n.headline, '900 70px ' + FONT_D, w - 70);
      g.font = '900 70px ' + FONT_D; g.fillStyle = '#14141a';
      lines.slice(0, 3).forEach(function (l, i) { var lw = g.measureText(l).width; g.fillText(l, -lw / 2, -h / 2 + 122 + i * 76); });
      g.fillStyle = '#b8b2a2'; for (var k = 0; k < 3; k++) g.fillRect(-w / 2 + 24, h / 2 - 70 + k * 18, w - 48 - (k === 2 ? 200 : 0), 8);
      g.restore();
    }
    function quoteCard(q, u, y) {
      var p = easeOut((u - q.t0) / 0.3) * (1 - easeOut((u - q.t1 + 0.25) / 0.25));
      if (p <= 0) return;
      var c = castById[q.by] || { name: q.by || '' };
      var font = 'italic 500 42px ' + FONT_D, lines = fitLines('“' + q.text + '”', font, 740), lh = 52, h = lines.length * lh + 110;
      g.globalAlpha = p;
      g.fillStyle = '#fbf8f0'; rr(g, 60, y, 820, h, 18); g.fill();
      g.fillStyle = '#f2c13d'; g.fillRect(60, y + 18, 10, h - 36);
      g.fillStyle = '#1c1c24'; g.font = font; g.textBaseline = 'top';
      lines.forEach(function (l, i) { g.fillText(l, 100, y + 28 + i * lh); });
      g.font = '600 28px ' + FONT_M; g.fillStyle = '#6a5a3a'; var qr = castById[q.by] ? roleNow(c, q.by, curGov) : c.role; g.fillText('— ' + c.name.toUpperCase() + (qr ? ', ' + qr.toUpperCase() : ''), 100, y + 40 + lines.length * lh);
      g.globalAlpha = 1;
    }

    // ------------------------------------------------------------ overlays per segment kind
    function beatOverlay(seg, u, tags, ov) {
      var capEnd = caption(seg.caption, 0.15, u);
      var tagA = easeOut((u - seg.action.t0) / 0.3);
      tags.sort(function (p, q) { return p.x - q.x; });
      var placed = [];
      var govNow = curGov = (u < seg.action.t1 ? seg.before : seg.after).gov;
      tags.forEach(function (e) { var r = tag(e, tagA, placed, govNow); if (r) placed.push(r); });
      if (ov.paper) newspaper(ov.paper);
      if (ov.click) { var p = ov.click.p, X = sx(ov.click.x), Y = sy(ov.click.y); g.globalAlpha = 1 - p; g.font = '800 54px ' + FONT_P; g.fillStyle = '#ffffff'; g.strokeStyle = '#14141a'; g.lineWidth = 8; g.strokeText('CLICK', X + 30, Y - 120 - p * 30); g.fillText('CLICK', X + 30, Y - 120 - p * 30); g.globalAlpha = 1; }
      if (ov.chipVotes) chip(ov.chipVotes.text, true, sx(ov.chipVotes.x), sy(ov.chipVotes.y) - 120, ov.chipVotes.p);
      if (seg.why) quoteCard(seg.why, u, Math.max(capEnd + 24, 520));
      // the one number chip: over the people who changed
      seg.ops.forEach(function (o) {
        if (!o.chip) return;
        var a = u - o.t0, xs = [], ys = [];
        var ids = o.metric === 'gini' ? [] : o.ids;
        ids.forEach(function (id) { var e = o.metric === 'unemployment' ? null : L.slots[id]; if (e) { xs.push(e[0]); ys.push(e[1]); } });
        if (o.metric === 'unemployment') { xs = [L.buildings.factory.x]; ys = [L.curb[0][1]]; }
        if (o.metric === 'gini') { xs = [L.buildings.mansion.x - 30]; ys = [L.buildings.mansion.y - 50]; }
        if (!xs.length) { xs = [200]; ys = [420]; }
        var cx = xs.reduce(function (s, v) { return s + v; }, 0) / xs.length, cy = Math.min.apply(null, ys) - 30;
        chip(o.chip.text, o.chip.good, sx(cx), sy(cy), (a - 0.1) / 0.3);
      });
    }
    function hookOverlay(seg, u) {
      var p = 1 - easeOut((u - (seg.t1 - seg.t0) + 0.35) / 0.35);
      g.globalAlpha = p;
      var lines = fitLines(seg.text, '800 92px ' + FONT_D, 800), lh = 98, h = lines.length * lh + 80, y = 560;
      plate(48, y, 852, h, 0.9, 28);
      g.fillStyle = '#ffffff'; g.font = '800 92px ' + FONT_D; g.textBaseline = 'top';
      lines.forEach(function (l, i) { g.fillStyle = i === lines.length - 1 && lines.length > 1 ? '#f2c13d' : '#ffffff'; g.fillText(l, 84, y + 40 + i * lh); });
      g.globalAlpha = 1;
    }
    function castOverlay(seg, u) {
      var D = seg.t1 - seg.t0, out = 1 - easeOut((u - D + 0.3) / 0.3);
      var n = seg.members.length, rowH = Math.min(190, 1080 / n), y0 = 300;
      g.globalAlpha = out;
      plate(48, y0 - 30, 852, n * rowH + 110, 0.9, 28);
      g.fillStyle = '#f2c13d'; g.font = '600 30px ' + FONT_M; g.textBaseline = 'top'; g.fillText('WHO IS WHO', 84, y0);
      seg.members.forEach(function (id, i) {
        var c = castById[id], p = easeOut((u - 0.25 - i * 0.4) / 0.3);
        if (p <= 0) return;
        var y = y0 + 60 + i * rowH;
        g.globalAlpha = out * p;
        var cv = F.char({ look: c.look, v: VA.hash(id) % 10, view: 'front', expr: 'neutral', sash: TL.startGov === id });
        var s = Math.floor((rowH - 16) / 30);
        g.drawImage(cv, Math.round(120 - cv.ax * s + (1 - p) * -40), Math.round(y + rowH - 14 - cv.ay * s), cv.width * s, cv.height * s);
        g.fillStyle = '#ffffff'; g.font = '700 62px ' + FONT_P; g.fillText(c.name, 260, y + rowH / 2 - 52);
        g.fillStyle = '#c8d0dc'; g.font = '500 36px ' + FONT_D; g.fillText(c.role, 262, y + rowH / 2 + 12);
      });
      g.globalAlpha = 1;
    }
    function streetOverlay(seg, u) {
      caption(seg.text, 0.5, u, { size: 58 });
      var p = easeOut((u - 1.1) / 0.4);
      if (p > 0) {
        g.globalAlpha = p; g.font = '500 34px ' + FONT_D; g.fillStyle = '#ffffff';
        var lines = ['Rags + a bowl = poor', 'Sitting by the factory = no job'];
        plate(48, 1440, 620, 120, 0.85, 18);
        lines.forEach(function (l, i) { g.fillStyle = '#ffffff'; g.fillText(l, 76, 1458 + i * 46); });
        g.globalAlpha = 1;
      }
    }
    function verdictOverlay(seg, u) {
      var p = easeOut(u / 0.5);
      g.globalAlpha = p;
      g.fillStyle = 'rgba(12,18,28,0.93)'; g.fillRect(0, 0, W, H);
      var y = 300;
      g.fillStyle = '#f2c13d'; g.font = '600 32px ' + FONT_M; g.textBaseline = 'top'; g.fillText('HYPOTHESIS', 70, y); y += 56;
      var hl = fitLines(seg.hypothesis, '800 72px ' + FONT_D, 800); g.font = '800 72px ' + FONT_D; g.fillStyle = '#ffffff';
      hl.forEach(function (l) { g.fillText(l, 70, y); y += 80; });
      y += 40;
      if (seg.evidence.length) { g.fillStyle = '#f2c13d'; g.font = '600 32px ' + FONT_M; g.fillText('EVIDENCE', 70, y); y += 56; }
      seg.evidence.forEach(function (ev, i) {
        var pe = easeOut((u - 0.8 - i * 0.9) / 0.4); if (pe <= 0) return;
        g.globalAlpha = p * pe;
        var ls = fitLines(ev, '500 44px ' + FONT_D, 760); g.font = '500 44px ' + FONT_D; g.fillStyle = '#e8ecf2';
        g.fillRect(70, y + 14, 14, 14);
        ls.forEach(function (l) { g.fillText(l, 106, y); y += 54; });
        y += 22;
      });
      g.globalAlpha = p;
      if (seg.note) { var nl = fitLines(seg.note, '500 30px ' + FONT_M, 800); g.font = '500 30px ' + FONT_M; g.fillStyle = '#9aa4b4'; y = Math.max(y + 20, 1380); nl.forEach(function (l) { g.fillText(l, 70, y); y += 40; }); }
      g.font = '800 56px ' + FONT_D; g.fillStyle = '#ffffff'; g.fillText('AI Nation', 70, 1560);
      g.globalAlpha = 1;
    }
    function labelOverlay(seg, u, t) {
      if (!TL.label) return;
      g.font = '600 24px ' + FONT_M; var w = g.measureText(TL.label).width + 32;
      g.fillStyle = 'rgba(14,20,30,0.82)'; rr(g, 48, 188, Math.min(w, 852), 44, 22); g.fill();
      g.fillStyle = '#f2c13d'; g.textBaseline = 'middle'; g.fillText(TL.label, 64, 211);
    }

    return { draw: draw, seg: segAt };
  }

  // ------------------------------------------------------------ ground: grass, dirt roads, a cobbled plaza
  function makeGround(L) {
    var C = VA.C, mix = VA.mix, hash = VA.hash;
    var cv = document.createElement('canvas'); cv.width = L.W; cv.height = L.H;
    var g = cv.getContext('2d'), img = g.createImageData(L.W, L.H), d = img.data;
    var P = { base: C('#86a660'), light: C('#93b16b'), dark: C('#789856'), deep: C('#6b8a4c') }, dirt = [C('#c4a074'), C('#b88e5e'), C('#d2b086')], cob = [C('#b8b2a8'), C('#a8a298'), C('#c8c2b6')];
    function lat(i, j) { return (hash(i * 374761 + j * 668265 + 99) % 1000) / 1000; }
    function vnoise(x, y) { var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      return lat(i, j) * (1 - fx) * (1 - fy) + lat(i + 1, j) * fx * (1 - fy) + lat(i, j + 1) * (1 - fx) * fy + lat(i + 1, j + 1) * fx * fy; }
    function road(x, y) {
      // the main roads: a vertical street, the plaza, the lane in front of the houses and the factory road
      if (Math.abs(x - 200) < 12 && y > 150 && y < 470) return 1;
      if (y > 312 && y < 334 && x > 30 && x < 370) return 1;
      if (y > 450 && y < 466 && x > 90 && x < 316) return 1;
      if (y > 146 && y < 162 && x > 30 && x < 370) return 1;
      var dx = (x - 205) / 120, dy = (y - 196) / 40; if (dx * dx + dy * dy < 1) return 2;
      return 0;
    }
    for (var y = 0; y < L.H; y++) for (var x = 0; x < L.W; x++) {
      var h = hash(x * 7919 + y * 104729) % 1000, v = vnoise(x / 14, y / 14) * 0.62 + vnoise(x / 5 + 40, y / 5) * 0.26 + (h % 100) / 100 * 0.12;
      var c = v > 0.6 ? P.light : v > 0.44 ? P.base : v > 0.34 ? P.dark : P.deep;
      var r = road(x, y);
      if (r === 1) c = h < 120 ? dirt[1] : h > 900 ? dirt[2] : dirt[0];
      if (r === 2) c = ((x >> 2) + (y >> 2)) % 2 ? cob[0] : (h < 300 ? cob[1] : cob[2]);
      if (!r && h > 997) c = mix(c, [C('#e8cf62'), C('#e2a8bc')][h % 2], 0.6);
      var i = (y * L.W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return cv;
  }
  function makeTrees(L) {
    var out = [], hash = VA.hash;
    var spots = [[14, 60], [30, 200], [20, 350], [24, 470], [10, 560], [386, 70], [380, 210], [392, 360], [376, 480], [388, 590], [130, 560], [250, 580], [60, 600], [330, 540], [190, 600], [140, 40], [270, 30], [18, 260], [384, 270]];
    spots.forEach(function (p, i) { out.push({ x: p[0], y: p[1], y2: p[1], cv: F.tree(i), tree: true, y_: p[1] }); out[out.length - 1].y = p[1]; });
    return out;
  }

  window.StoryStage = { create: create };
})();
