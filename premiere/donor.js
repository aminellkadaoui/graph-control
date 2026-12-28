/* Graph Control · writes the small helper project whose keyframes carry the wanted curve (pure text work, testable in Node). */
(function (root) {
  var TPS = 254016000000;                         // Premiere ticks in one second
  function num(v) { return String(v); }
  // keys: [{t:BigInt ticks, v:number|[x,y], in:{inf,vel}, out:{inf,vel}, hi:[x,y], ho:[x,y]}]
  function keyText(k, point) {
    var s = [k.t.toString(), point ? num(k.v[0]) + ':' + num(k.v[1]) : num(k.v), 5, 0, num(k.in.vel), num(k.in.inf), num(k.out.vel), num(k.out.inf)];
    if (point) s.push(5, 4, num(k.hi[0]), num(k.hi[1]), num(k.ho[0]), num(k.ho[1]));
    return s.join(',');
  }
  function keysText(list, point) {
    if (!list.length) { var z = { inf: 1 / 6, vel: 0 }, o = [0, 0]; list = [{ t: BigInt(3600) * BigInt(TPS), v: point ? [.5, .5] : 0, in: z, out: z, hi: o, ho: o }]; }
    return list.map(function (k) { return keyText(k, point); }).join(';') + ';';
  }
  function xmlSafe(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function build(template, still, points, numbers) {
    return template.split('__POINT_KEYS__').join(keysText(points, true)).split('__NUMBER_KEYS__').join(keysText(numbers, false)).split('__STILL__').join(xmlSafe(still));
  }
  function utf8(s) {
    var o = [], i, c; for (i = 0; i < s.length; i++) { c = s.codePointAt(i); if (c > 0xffff) i++;
      if (c < 0x80) o.push(c); else if (c < 0x800) o.push(0xc0 | c >> 6, 0x80 | c & 63); else if (c < 0x10000) o.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63); else o.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63); }
    return Uint8Array.from(o);
  }
  var TAB = null;
  function crc(b) { var i, k, c; if (!TAB) { TAB = new Uint32Array(256); for (i = 0; i < 256; i++) { c = i; for (k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; TAB[i] = c >>> 0; } } c = 0xffffffff; for (i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; }
  function gzip(b) { // .prproj is a gzip file; "stored" blocks need no compressor
    var n = Math.max(1, Math.ceil(b.length / 65535)), o = new Uint8Array(10 + n * 5 + b.length + 8), p = 10, i; o.set([31, 139, 8, 0, 0, 0, 0, 0, 0, 255]);
    for (i = 0; i < n; i++) { var part = b.subarray(i * 65535, (i + 1) * 65535), l = part.length; o.set([i === n - 1 ? 1 : 0, l & 255, l >> 8, ~l & 255, ~l >> 8 & 255], p); o.set(part, p + 5); p += 5 + l; }
    var c = crc(b), z = b.length; o.set([c & 255, c >>> 8 & 255, c >>> 16 & 255, c >>> 24, z & 255, z >>> 8 & 255, z >>> 16 & 255, z >>> 24], p); return o;
  }
  root.GC_DONOR = { TPS: TPS, build: build, file: function (t, s, p, n) { return gzip(utf8(build(t, s, p, n))); }, gzip: gzip, utf8: utf8 };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GC_DONOR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
