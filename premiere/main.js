/* Graph Control · Premiere panel shell: hosts the shared page and answers its two questions (read / apply). */
const ppro = require('premierepro'), fs = require('fs'), uxp = require('uxp');
let data = '', plug = '';
const files = {
  template: () => fs.readFileSync('plugin:/donor/template.xml', 'utf-8'),
  still: () => plug + '/donor/gc-still.png',
  write: async bytes => { fs.writeFileSync('plugin-data:/Graph Control.prproj', bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)); return data + '/Graph Control.prproj'; }
};
const SAVED = 'plugin-data:/presets.json';   // the panel page has no localStorage in Premiere
const load = () => { try { return { ok: true, saved: JSON.parse(fs.readFileSync(SAVED, 'utf-8')) }; } catch (x) { return { ok: true, saved: null }; } };
const save = o => { try { fs.writeFileSync(SAVED, JSON.stringify(o)); return { ok: true }; } catch (x) { return { ok: false, err: 'fail', detail: String(x) }; } };
const ready = (async () => { const l = uxp.storage.localFileSystem; data = (await l.getDataFolder()).nativePath.replace(/\/$/, ''); plug = (await l.getPluginFolder()).nativePath.replace(/\/$/, ''); return GC_ENGINE.make(ppro, files); })();
window.addEventListener('message', async e => {
  const m = typeof e.data === 'string' ? (() => { try { return JSON.parse(e.data); } catch (x) { return null; } })() : e.data;
  if (!m || m.gc !== 1 || !m.cmd) return;
  const eng = await ready, r = m.cmd === 'read' ? await eng.read(m.args) : m.cmd === 'apply' ? await eng.apply(m.args) : m.cmd === 'load' ? load() : m.cmd === 'save' ? save(m.args) : { ok: false, err: 'cmd' };
  try { fs.writeFileSync('plugin-data:/last.json', JSON.stringify({ at: Date.now(), cmd: m.cmd, ok: r.ok, err: r.err, detail: r.detail })); } catch (x) {}   // last answer, for support
  document.getElementById('ui').postMessage(JSON.stringify({ gc: 1, id: m.id, r }), '*');
});
