/* Graph Control · After Effects engine.
   Changes the temporal ease of the EXISTING keyframes. Never adds, removes or moves a keyframe.
   Every public function returns a JSON string and never throws (no dialogs). AE 27: never join text + object. */
var GCX = (function () {
    var BZ = KeyframeInterpolationType.BEZIER;
    function q(s) { return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '"'; }
    function fail(code) { return '{"ok":false,"err":' + q(code) + '}'; }
    function inf(v) { v = parseFloat(v); if (isNaN(v) || v < 0.1) return 0.1; return v > 100 ? 100 : v; }

    function keyed(group, out) {
        for (var i = 1; i <= group.numProperties; i++) {
            var p = null; try { p = group.property(i); } catch (e) {}
            if (!p) continue;
            if (p.propertyType === PropertyType.PROPERTY) { if (p.numKeys > 1 && p.canVaryOverTime) out.push(p); }
            else if (p.numProperties) keyed(p, out);
        }
    }
    // selected keyframes win; with none selected, every move of the selected layers
    function moves() {
        var c = app.project.activeItem, res = { err: '', sel: false, list: [] }, l, i, k;
        if (!(c && c instanceof CompItem)) { res.err = 'comp'; return res; }
        l = c.selectedLayers; if (!l.length) { res.err = 'layer'; return res; }
        for (i = 0; i < l.length; i++) {
            var sp = l[i].selectedProperties || [];
            for (k = 0; k < sp.length; k++) {
                var p = sp[k];
                if (!p || p.propertyType !== PropertyType.PROPERTY || !p.numKeys) continue;
                var s = p.selectedKeys || [];
                if (s.length) res.list.push({ p: p, layer: l[i], keys: s, picked: true });
            }
        }
        if (res.list.length) { res.sel = true; return res; }
        for (i = 0; i < l.length; i++) {
            var a = []; keyed(l[i], a);
            for (k = 0; k < a.length; k++) { var ks = []; for (var n = 1; n <= a[k].numKeys; n++) ks.push(n); res.list.push({ p: a[k], layer: l[i], keys: ks, picked: false }); }
        }
        if (!res.list.length) res.err = 'keys';
        return res;
    }
    function idOf(m) { var path = [], p = m.p; while (p && p.parentProperty) { path.unshift(p.propertyIndex); p = p.parentProperty; } return m.layer.index + ':' + path.join('.'); }
    function has(a, v) { for (var i = 0; i < a.length; i++) if (a[i] === v) return true; return false; }

    // in/out = null keeps that side as it is
    function setKey(p, k, vIn, vOut) {
        var it = p.keyInInterpolationType(k), ot = p.keyOutInterpolationType(k), ie = p.keyInTemporalEase(k), oe = p.keyOutTemporalEase(k), ni = [], no = [], d;
        try { p.setTemporalAutoBezierAtKey(k, false); p.setTemporalContinuousAtKey(k, false); } catch (e) {}
        for (d = 0; d < ie.length; d++) ni.push(vIn === null ? new KeyframeEase(ie[d].speed, inf(ie[d].influence)) : new KeyframeEase(0, inf(vIn)));
        for (d = 0; d < oe.length; d++) no.push(vOut === null ? new KeyframeEase(oe[d].speed, inf(oe[d].influence)) : new KeyframeEase(0, inf(vOut)));
        p.setTemporalEaseAtKey(k, ni, no);
        p.setInterpolationTypeAtKey(k, vIn === null ? it : BZ, vOut === null ? ot : BZ);
    }
    function apply(vIn, vOut, ids) {
        var m = moves(), want = ids ? String(ids).split('|') : null, before = 0, after = 0, props = 0, done = 0, i, j, k, bad = 0;
        if (m.err) return fail(m.err);
        for (i = 0; i < m.list.length; i++) {
            var it = m.list[i]; if (want && !has(want, idOf(it))) continue;
            before += it.p.numKeys; props++;
            for (j = 0; j < it.keys.length; j++) {
                k = it.keys[j];
                var one = it.keys.length === 1, prev = has(it.keys, k - 1), next = has(it.keys, k + 1);
                try { setKey(it.p, k, (one || prev) ? vIn : null, (one || next) ? vOut : null); done++; } catch (e) { bad++; }
            }
            after += it.p.numKeys;
        }
        if (!props) return fail('none');
        return '{"ok":' + (done > 0) + ',"props":' + props + ',"keys":' + done + ',"failed":' + bad + ',"before":' + before + ',"after":' + after + '}';
    }
    function read() {
        var m = moves(), out = [], i, first = null;
        if (m.err) return fail(m.err);
        for (i = 0; i < m.list.length; i++) {
            var it = m.list[i], a = it.keys[0], b = it.keys.length > 1 ? it.keys[1] : a, o = 33, n = 33, lin = false;
            try { o = it.p.keyOutTemporalEase(a)[0].influence; n = it.p.keyInTemporalEase(b)[0].influence; lin = it.p.keyOutInterpolationType(a) !== BZ && it.p.keyInInterpolationType(b) !== BZ; } catch (e) {}
            out.push('{"id":' + q(idOf(it)) + ',"name":' + q(it.p.name) + ',"layer":' + q(it.layer.name) + ',"keys":' + it.p.numKeys + ',"picked":' + (it.picked ? it.keys.length : 0) + ',"in":' + n + ',"out":' + o + ',"linear":' + lin + '}');
        }
        return '{"ok":true,"selected":' + m.sel + ',"moves":[' + out.join(',') + ']}';
    }
    function step(name, fn) { var r; app.beginUndoGroup(name); try { r = fn(); } catch (e) { r = fail(e.message); } app.endUndoGroup(); return r; }
    return {
        read: function () { try { return read(); } catch (e) { return fail(e.message); } },
        apply: function (i, o, ids) { return step('Graph Control', function () { return apply(i, o, ids); }); },
        _apply: apply   // same work without its own undo group (for callers that already opened one)
    };
})();
