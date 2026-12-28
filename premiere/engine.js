/* Graph Control · Premiere engine.
   Adobe gives plugins no command for a keyframe's influence. But a keyframe OBJECT carries it, and copying one keyframe to another
   property is official. So: write a small helper project whose keyframes already have the curve, open it, copy those keyframes over
   the same keyframes on the clip (same time, same value), close it. Same number of keyframes, still editable by hand.
   Nothing touches the clip until the helper keyframes were measured and match. */
(function (root) {
  var E = root.GC_EASE, D = root.GC_DONOR, busy = false, HOLD = 4;
  function Err(code) { var e = new Error(code); e.code = code; return e; }
  function make(ppro, files) { // files = { template():string, still():path, write(bytes):path }
    var T = ppro.TickTime;
    function at(ticks) { return T.createWithTicks(ticks.toString()); }
    function big(t) { return BigInt(t.ticks); }
    function val(v) { v = v && v.value !== undefined ? v.value : v; if (Array.isArray(v)) return v.length === 2 ? [v[0], v[1]] : null; if (v && typeof v.x === 'number') return [v.x, v.y]; return typeof v === 'number' ? v : null; }
    async function sampleAt(q, a, b, n) { var r = []; for (var k = 0; k <= n; k++) r.push(val(await q.getValueAtTime(at(a + (b - a) * BigInt(k) / BigInt(n))))); return r; }
    function quietOpen() { var o = new ppro.OpenProjectOptions(); ['setShowConvertProjectDialog', 'setShowLocateFileDialog', 'setShowWarningDialog', 'setAddToMRUList'].forEach(function (f) { o[f](false); }); return o; }
    function quietClose() { var o = new ppro.CloseProjectOptions(); ['setPromptIfDirty', 'setShowCancelButton', 'setSaveWorkspace'].forEach(function (f) { o[f](false); }); return o; }

    async function context() {
      var p = await ppro.Project.getActiveProject().catch(function () { return null; }); if (!p) throw Err('project');
      var s = await p.getActiveSequence().catch(function () { return null; }); if (!s) throw Err('sequence');
      var sel = await s.getSelection(), items = sel ? await sel.getTrackItems() : [], out = [], n;
      for (n = 0; n < items.length; n++) {
        var it = items[n]; if (/audio/i.test(it.constructor && it.constructor.name || '')) continue;
        var chain = null; try { chain = await it.getComponentChain(); } catch (e) { continue; }
        var name = ''; try { name = await it.getName(); } catch (e) {}
        for (var c = 0; c < chain.getComponentCount(); c++) {
          var comp = chain.getComponentAtIndex(c), cn = ''; try { cn = await comp.getDisplayName(); } catch (e) {}
          for (var k = 0; k < comp.getParamCount(); k++) {
            var q = comp.getParam(k), ts = null; try { ts = q.getKeyframeListAsTickTimes(); } catch (e) {} if (!ts || ts.length < 2) continue;
            var keys = ts.map(function (t) { return q.getKeyframePtr(t); }), vs = keys.map(function (x) { return val(x.value); }); if (vs.some(function (v) { return v === null; })) continue;
            out.push({ id: n + ':' + c + ':' + k, item: it, clip: name, comp: cn, name: (q.displayName || '').trim() || cn, q: q, times: ts, ticks: ts.map(big), keys: keys, vals: vs, point: Array.isArray(vs[0]) });
          }
        }
      }
      if (!items.length) throw Err('clip'); if (!out.length) throw Err('keys');
      return { project: p, seq: s, moves: out };
    }
    async function playSegment(ctx, m) { // which pair of keyframes is around the playhead
      var ph = big(await ctx.seq.getPlayerPosition()), st = big(await m.item.getStartTime()), ip = big(await m.item.getInPoint()), sp = 1; try { sp = await m.item.getSpeed(); } catch (e) {}
      var t = ip + BigInt(Math.round(Number(ph - st) * (sp || 1))); for (var k = 0; k < m.ticks.length - 1; k++) if (t >= m.ticks[k] && t < m.ticks[k + 1]) return k; return -1;
    }
    function same(a, b) { return Array.isArray(a) ? a[0] === b[0] && a[1] === b[1] : a === b; }
    // handles of a motion path, taken from Premiere's own automatic rule or fitted to the path that is really there
    async function pathOf(m, samples) {
      var auto = E.autoHandles(m.vals), segs = [], k;
      for (k = 0; k < m.vals.length - 1; k++) {
        var A = m.vals[k], B = m.vals[k + 1], pts = samples[k].slice(1, -1).filter(function (p) { return Math.hypot(p[0] - samples[k][0][0], p[1] - samples[k][0][1]) > 1e-9; }), size = Math.max(Math.hypot(B[0] - A[0], B[1] - A[1]), 1e-6), tol = Math.max(2e-5, size * 4e-4);
        var tries = [{ o: auto[k].o, i: auto[k + 1].i }, { o: [0, 0], i: [0, 0] }], pick = null;
        for (var n = 0; n < tries.length && !pick; n++) if (E.offPath(pts, E.line(A, tries[n].o, tries[n].i, B)) <= tol) pick = tries[n];
        if (!pick) { var f = E.fitHandles(A, B, pts); if (f && E.offPath(pts, E.line(A, f.o, f.i, B)) <= Math.max(tol, size * 1e-3)) pick = f; }
        if (!pick) throw Err('path'); pick.L = E.line(A, pick.o, pick.i, B); pick.len = E.length(pick.L); segs.push(pick);
      }
      return segs;
    }
    async function current(m, k, S, path) { // ease now on segment k
      var A = m.vals[k], B = m.vals[k + 1], ys, key = m.keys[k];
      // point keyframes have no getTemporalInterpolationMode in Premiere 27: a Hold shows in the motion itself (nothing moves until the next key)
      var held = key.getTemporalInterpolationMode ? await key.getTemporalInterpolationMode() === HOLD : !same(A, B) && S[k].slice(0, N).every(function (v) { return m.point ? Math.hypot(v[0] - A[0], v[1] - A[1]) < 1e-6 : v === A; });
      if (held) return { hold: true, o: 1 / 6, i: 1 / 6, vo: 0, vi: 0 }; if (same(A, B)) return { flat: true, o: 1 / 6, i: 1 / 6, vo: 0, vi: 0 };
      if (m.point) ys = S[k].map(function (p) { return E.progress(p, path[k].L, path[k].len); }); else ys = S[k].map(function (v) { return (v - A) / (B - A); });
      return E.fitEase(ys);
    }
    var N = 24;
    async function samplesOf(m) { var S = []; for (var k = 0; k < m.ticks.length - 1; k++) S.push(await sampleAt(m.q, m.ticks[k], m.ticks[k + 1], N)); return S; }

    async function read(opt) {
      var ctx = await context(), out = [];
      for (var n = 0; n < ctx.moves.length; n++) { var m = ctx.moves[n], e = null, seg = await playSegment(ctx, m).catch(function () { return -1; });
        try { var S = await samplesOf(m), P = m.point ? await pathOf(m, S) : null; var list = seg >= 0 ? [seg] : m.vals.map(function (_, k) { return k; }).slice(0, -1); for (var k = 0; k < list.length && !(e && !e.flat && !e.hold); k++) e = await current(m, list[k], S, P); } catch (x) { e = null; }
        e = e || { o: 1 / 3, i: 1 / 3 }; out.push({ id: m.id, name: m.name, layer: m.clip, comp: m.comp, keys: m.ticks.length, picked: 0, in: e.i * 100, out: e.o * 100, linear: !!e.linear, seg: seg }); }
      return { ok: true, selected: false, moves: out };
    }

    async function apply(opt) {
      var ctx = await context(), I = Math.max(.1, Math.min(100, opt.in)) / 100, O = Math.max(.1, Math.min(100, opt.out)) / 100, plan = [], lastP = null, lastN = null, holds = 0;
      var want = ctx.moves.filter(function (m) { return !opt.ids || opt.ids.indexOf(m.id) >= 0; }); if (!want.length) throw Err('none');
      for (var n = 0; n < want.length; n++) {
        var m = want[n], cnt = m.ticks.length, seg = opt.scope === 'playhead' ? await playSegment(ctx, m) : -1; if (opt.scope === 'playhead' && seg < 0) continue;
        var S = await samplesOf(m), P = m.point ? await pathOf(m, S) : null, now = [], k; for (k = 0; k < cnt - 1; k++) now.push(await current(m, k, S, P));
        var on = now.map(function (e, x) { return !e.hold && !(now[x + 1] && now[x + 1].hold) && (seg < 0 || x === seg); }); holds += now.filter(function (e) { return e.hold; }).length;
        var slope = now.map(function (e, x) { var sec = Number(m.ticks[x + 1] - m.ticks[x]) / D.TPS; return (m.point ? P[x].len : m.vals[x + 1] - m.vals[x]) / sec; });
        var specs = []; for (k = 0; k < cnt; k++) {
          var L = k > 0 ? now[k - 1] : null, Rr = k < cnt - 1 ? now[k] : null, onL = L && on[k - 1], onR = Rr && on[k]; var part = onL || onR; if (!part && !on[k - 2] && !on[k + 1]) continue;   // neighbours go into the helper only to be measured
          if (Rr && Rr.hold) continue;                                                                                                               // a Hold keyframe stays a Hold keyframe
          specs.push({ k: k, probe: !part, v: m.vals[k], in: onL ? { inf: I, vel: 0 } : L ? { inf: L.i, vel: L.vi * slope[k - 1] } : { inf: 1 / 6, vel: 0 }, out: onR ? { inf: O, vel: 0 } : Rr ? { inf: Rr.o, vel: Rr.vo * slope[k] } : { inf: 1 / 6, vel: 0 }, hi: P && k > 0 ? P[k - 1].i : [0, 0], ho: P && k < cnt - 1 ? P[k].o : [0, 0] });
        }
        if (!specs.some(function (s) { return !s.probe; })) continue;
        plan.push({ m: m, S: S, P: P, on: on, now: now, specs: specs });
      }
      if (!plan.length) throw Err(opt.scope === 'playhead' ? 'playhead' : 'hold');

      // lay every move after the previous one inside the helper project
      var GAP = BigInt(D.TPS), start = BigInt(3600) * GAP, tP = start, tN = start, points = [], numbers = [];
      plan.forEach(function (pl) { var m = pl.m, base = m.ticks[0], off = (m.point ? tP : tN) - base; pl.off = off; pl.specs.forEach(function (s) { s.t = m.ticks[s.k] + off; (m.point ? points : numbers).push(s); }); var end = m.ticks[m.ticks.length - 1] + off + GAP; if (m.point) tP = end; else tN = end; });

      var path = await files.write(D.file(files.template(), files.still(), points, numbers)), helper = null, before = 0, after = 0, homePath = ctx.project.path;
      try {
        helper = await ppro.Project.open(path, quietOpen()); if (!helper || helper.path === homePath) throw Err('helper');
        var hs = (await helper.getSequences())[0], hc = (await hs.getVideoTrack(0)).getTrackItems(1, false)[0], ch = await hc.getComponentChain(), qP = null, qN = null;
        for (var c = 0; c < ch.getComponentCount(); c++) { var co = ch.getComponentAtIndex(c); if (String(await co.getMatchName()).indexOf('Motion') < 0) continue; for (var j = 0; j < co.getParamCount(); j++) { var q = co.getParam(j), nk = q.getKeyframeListAsTickTimes().length; if (!nk) continue; if (val(q.getKeyframePtr(q.getKeyframeListAsTickTimes()[0]).value) instanceof Array) qP = q; else qN = q; } }
        if (!qP || !qN) throw Err('helper');
        // measure first: the new curve must be right and every untouched part must stay as it was
        for (n = 0; n < plan.length; n++) await check(plan[n], plan[n].m.point ? qP : qN, plan[n].off, I, O, 'helper');
        plan.forEach(function (pl) { var src = pl.m.point ? qP : qN; pl.specs.forEach(function (s) { if (s.probe) return; var key = src.getKeyframePtr(at(s.t)); key.position = pl.m.times[s.k]; s.key = key; }); before += pl.m.ticks.length; });
        var err = null, ok = false;
        ctx.project.lockedAccess(function () { try { ok = ctx.project.executeTransaction(function (ca) { plan.forEach(function (pl) { pl.specs.forEach(function (s) { if (!s.probe) ca.addAction(pl.m.q.createAddKeyframeAction(s.key)); }); }); }, 'Graph Control'); } catch (e) { err = e; } });
        if (err) throw err; if (!ok) throw Err('refused');
      } finally { if (helper) await helper.close(quietClose()); }
      var worst = 0, keys = 0; for (n = 0; n < plan.length; n++) { after += plan[n].m.q.getKeyframeListAsTickTimes().length; keys += plan[n].specs.filter(function (s) { return !s.probe; }).length; worst = Math.max(worst, await check(plan[n], plan[n].m.q, BigInt(0), I, O, 'result')); }
      return { ok: true, props: plan.length, keys: keys, before: before, after: after, off: worst, holds: holds };
    }
    async function check(pl, q, off, I, O, what) { // largest difference from the wanted motion, relative to the size of the move
      var m = pl.m, worst = 0; for (var k = 0; k < m.ticks.length - 1; k++) {
        if (what === 'helper' && (!pl.specs.some(function (s) { return s.k === k; }) || !pl.specs.some(function (s) { return s.k === k + 1; }))) continue;
        if (pl.now[k].hold) continue;
        var got = await sampleAt(q, m.ticks[k] + off, m.ticks[k + 1] + off, N), A = m.vals[k], B = m.vals[k + 1], size = m.point ? Math.max(pl.P[k].len, 1e-6) : Math.max(Math.abs(B - A), 1e-6), bad = 0;
        for (var n = 1; n < N; n++) { var w; if (pl.on[k]) { w = E.ease(n / N, O, I); bad = Math.max(bad, m.point ? Math.max(E.dist(got[n], pl.P[k].L) / size, same(A, B) ? 0 : Math.abs(E.progress(got[n], pl.P[k].L, pl.P[k].len) - w)) : Math.abs(got[n] - (A + (B - A) * w)) / size); } else { var s = pl.S[k][n]; bad = Math.max(bad, (m.point ? Math.hypot(got[n][0] - s[0], got[n][1] - s[1]) : Math.abs(got[n] - s)) / size); } }
        if (what === 'helper' && bad > .004) throw Err(pl.on[k] ? 'curve' : 'keep'); worst = Math.max(worst, bad);
      }
      return worst;
    }
    async function run(fn, a) { if (busy) return { ok: false, err: 'busy' }; busy = true; try { return await fn(a || {}); } catch (e) { return { ok: false, err: e.code || 'fail', detail: e.code ? '' : String(e && e.message || e) }; } finally { busy = false; } }
    return { read: function (a) { return run(read, a); }, apply: function (a) { return run(apply, a); } };
  }
  root.GC_ENGINE = { make: make };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GC_ENGINE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
