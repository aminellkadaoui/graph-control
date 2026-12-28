/* One page, two programs. HOST.read() and HOST.apply({in,out,ids,scope}) answer the same way in Premiere and After Effects. */
var HOST = (function () {
    if (window.__adobe_cep__) { // After Effects (CEP)
        var ev = function (s) { return new Promise(function (ok) { window.__adobe_cep__.evalScript(s, function (r) { try { ok(JSON.parse(r)); } catch (e) { ok({ ok: false, err: 'fail', detail: String(r) }); } }); }); };
        return { app: 'ae', load: function () { var s = null; try { s = JSON.parse(localStorage.getItem('gc.saved')); } catch (e) {} return Promise.resolve(s); }, save: function (o) { try { localStorage.setItem('gc.saved', JSON.stringify(o)); } catch (e) {} }, read: function () { return ev('GCX.read()'); }, apply: function (a) { return ev('GCX.apply(' + (+a.in) + ',' + (+a.out) + ',' + JSON.stringify((a.ids || []).join('|')) + ')'); } };
    }
    if (window.uxpHost) { // Premiere (UXP): the panel shell answers by message
        var wait = {}, n = 0;
        window.addEventListener('message', function (e) { var m = e.data; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { return; } } if (m && m.gc === 1 && wait[m.id]) { wait[m.id](m.r); delete wait[m.id]; } });
        var ask = function (cmd, args) { return new Promise(function (ok) { var id = ++n; wait[id] = ok; window.uxpHost.postMessage(JSON.stringify({ gc: 1, id: id, cmd: cmd, args: args || {} })); }); };
        return { app: 'pr', load: function () { return ask('load').then(function (r) { return r && r.ok ? r.saved : null; }); }, save: function (o) { ask('save', o); }, read: function () { return ask('read'); }, apply: function (a) { return ask('apply', a); } };
    }
    return { app: 'none', load: function () { return Promise.resolve(null); }, save: function () {}, read: function () { return Promise.resolve({ ok: false, err: 'host' }); }, apply: function () { return Promise.resolve({ ok: false, err: 'host' }); } };
})();
