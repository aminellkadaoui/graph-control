/* Graph Control · curve maths (no Premiere calls here, so it can be tested in Node).
   A segment between two keyframes = cubic Bezier in normalised time/value:
   P0(0,0)  P1(o, o*vo)  P2(1-i, 1-i*vi)  P3(1,1)      o/i = influence 0..1, vo/vi = speed relative to the straight line. */
(function (root) {
  function bez(t, a, b, c, d) { var m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; }
  function ease(x, o, i, vo, vi) {
    var a = 0, b = 1, t = 0.5, n; vo = vo || 0; vi = vi || 0;
    if (x <= 0) return 0; if (x >= 1) return 1;
    for (n = 0; n < 50; n++) { t = (a + b) / 2; if (bez(t, 0, o, 1 - i, 1) < x) a = t; else b = t; }
    return bez(t, 0, o * vo, 1 - i * vi, 1);
  }
  function solve(A, y) { // small linear system, Gaussian elimination
    var n = y.length, i, j, k; for (i = 0; i < n; i++) {
      var p = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      var t = A[i]; A[i] = A[p]; A[p] = t; t = y[i]; y[i] = y[p]; y[p] = t; if (Math.abs(A[i][i]) < 1e-18) return null;
      for (j = i + 1; j < n; j++) { var f = A[j][i] / A[i][i]; for (k = i; k < n; k++) A[j][k] -= f * A[i][k]; y[j] -= f * y[i]; }
    }
    var x = new Array(n); for (i = n - 1; i >= 0; i--) { var s = y[i]; for (k = i + 1; k < n; k++) s -= A[i][k] * x[k]; x[i] = s / A[i][i]; } return x;
  }
  function lsq(fn, p, lo, hi, rounds) { // Levenberg–Marquardt with bounds
    function cost(r) { var s = 0; for (var k = 0; k < r.length; k++) s += r[k] * r[k]; return s; }
    function clamp(q) { return q.map(function (v, k) { return Math.max(lo[k], Math.min(hi[k], v)); }); }
    var n = p.length, r = fn(p), c = cost(r), lam = 1e-3;
    for (var it = 0; it < rounds && c > 1e-16; it++) {
      var J = [], a, b, k, h = 1e-6;
      for (a = 0; a < n; a++) { var q = p.slice(); var d = (q[a] + h > hi[a]) ? -h : h; q[a] += d; var r2 = fn(q); J.push(r2.map(function (v, m) { return (v - r[m]) / d; })); }
      var better = false;
      for (var tr = 0; tr < 8 && !better; tr++) {
        var M = [], g = []; for (a = 0; a < n; a++) { M.push([]); var s = 0; for (k = 0; k < r.length; k++) s += J[a][k] * r[k]; g.push(-s); for (b = 0; b < n; b++) { var m2 = 0; for (k = 0; k < r.length; k++) m2 += J[a][k] * J[b][k]; M[a].push(m2); } M[a][a] += lam * (M[a][a] + 1e-9); }
        var dx = solve(M, g); if (!dx) { lam *= 10; continue; }
        var np = clamp(p.map(function (v, m) { return v + dx[m]; })), nr = fn(np), nc = cost(nr);
        if (nc < c) { better = true; p = np; r = nr; c = nc; lam = Math.max(lam / 10, 1e-12); } else lam *= 10;
      }
      if (!better) break;
    }
    return { p: p, err: Math.sqrt(c / r.length) };
  }
  // ys = progress 0..1 at equal time steps. Returns the ease that draws it.
  function fitEase(ys) {
    var N = ys.length - 1, k, dev = 0; for (k = 0; k <= N; k++) dev = Math.max(dev, Math.abs(ys[k] - k / N));
    if (dev < 1e-4) return { o: 1 / 6, i: 1 / 6, vo: 1, vi: 1, linear: true, err: dev };
    var best = null, st = [[.33, .33, 0, 0], [.75, .75, 0, 0], [.2, .9, 0, 0], [.9, .2, 0, 0], [.3, .3, 1, 0], [.3, .3, 0, 1]];
    function res0(q) { var r = []; for (var m = 1; m < N; m++) r.push(ease(m / N, q[0], q[1], 0, 0) - ys[m]); return r; }
    for (k = 0; k < 4; k++) { var f0 = lsq(res0, st[k].slice(0, 2), [.001, .001], [1, 1], 40); if (!best || f0.err < best.err) best = { p: [f0.p[0], f0.p[1], 0, 0], err: f0.err }; }
    if (best.err > 2e-5) { // speed is not zero at the keyframes: fit it too
      function res(q) { var r = []; for (var m = 1; m < N; m++) r.push(ease(m / N, q[0], q[1], q[2], q[3]) - ys[m]); return r; }
      for (k = 0; k < st.length; k++) { var f = lsq(res, st[k].slice(), [.001, .001, -20, -20], [1, 1, 20, 20], 60); if (f.err < best.err) best = { p: f.p, err: f.err }; if (best.err < 1e-5) break; }
    }
    return { o: best.p[0], i: best.p[1], vo: best.p[2], vi: best.p[3], linear: false, err: best.err };
  }
  /* ---- motion paths (Position): Premiere stores a handle on each side of a point, and time runs along the path length ---- */
  function autoHandles(P) { // what Premiere itself writes for automatic path points
    return P.map(function (p, k) { var a = P[k - 1], b = P[k + 1], q = (a && b) ? [(b[0] - a[0]) / 6, (b[1] - a[1]) / 6] : null;
      return { i: a ? (q ? [-q[0], -q[1]] : [(a[0] - p[0]) / 6, (a[1] - p[1]) / 6]) : [0, 0], o: b ? (q || [(b[0] - p[0]) / 6, (b[1] - p[1]) / 6]) : [0, 0] }; });
  }
  function line(A, ho, hi, B, n) { var r = []; n = n || 400; for (var k = 0; k <= n; k++) { var t = k / n; r.push([bez(t, A[0], A[0] + ho[0], B[0] + hi[0], B[0]), bez(t, A[1], A[1] + ho[1], B[1] + hi[1], B[1])]); } return r; }
  function dist(p, L) { var d = 1e9; for (var k = 1; k < L.length; k++) { var a = L[k - 1], b = L[k], x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)) : 0, u = p[0] - a[0] - t * x, v = p[1] - a[1] - t * y; d = Math.min(d, u * u + v * v); } return Math.sqrt(d); }
  function offPath(pts, L) { var m = 0; pts.forEach(function (p) { m = Math.max(m, dist(p, L)); }); return m; }
  function length(L) { var s = 0; for (var k = 1; k < L.length; k++) s += Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]); return s; }
  function progress(p, L, total) { // how far along the path a sampled point is, 0..1
    var best = 1e9, at = 0, s = 0; for (var k = 1; k < L.length; k++) { var a = L[k - 1], b = L[k], x = b[0] - a[0], y = b[1] - a[1], l2 = x * x + y * y, l = Math.sqrt(l2), t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l2)) : 0, u = p[0] - a[0] - t * x, v = p[1] - a[1] - t * y, d = u * u + v * v; if (d < best - 1e-18) { best = d; at = s + t * l; } s += l; } return total ? at / total : 0; }
  function fitHandles(A, B, pts) { // path drawn by hand: find the two handles that reproduce it
    var D = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, all = [A].concat(pts, [B]), cum = [0], k; for (k = 1; k < all.length; k++) cum.push(cum[k - 1] + Math.hypot(all[k][0] - all[k - 1][0], all[k][1] - all[k - 1][1]));
    var u = cum.slice(1, -1).map(function (v) { return v / cum[cum.length - 1]; }), h = null;
    for (var it = 0; it < 400; it++) {
      var a11 = 0, a12 = 0, a22 = 0, r1 = [0, 0], r2 = [0, 0];
      pts.forEach(function (p, n) { var t = u[n], m = 1 - t, b1 = 3 * m * m * t, b2 = 3 * m * t * t, c0 = m * m * m + b1, c3 = t * t * t + b2; a11 += b1 * b1; a12 += b1 * b2; a22 += b2 * b2; for (var d = 0; d < 2; d++) { var e = p[d] - c0 * A[d] - c3 * B[d]; r1[d] += b1 * e; r2[d] += b2 * e; } });
      var det = a11 * a22 - a12 * a12; if (Math.abs(det) < 1e-16) return null;
      h = { o: [(r1[0] * a22 - r2[0] * a12) / det, (r1[1] * a22 - r2[1] * a12) / det], i: [(a11 * r2[0] - a12 * r1[0]) / det, (a11 * r2[1] - a12 * r1[1]) / det] };
      var move = 0; pts.forEach(function (p, n) { var t = u[n], P1 = [A[0] + h.o[0], A[1] + h.o[1]], P2 = [B[0] + h.i[0], B[1] + h.i[1]], m = 1 - t, f = 0, g = 0; for (var d = 0; d < 2; d++) { var q = bez(t, A[d], P1[d], P2[d], B[d]) - p[d], q1 = 3 * m * m * (P1[d] - A[d]) + 6 * m * t * (P2[d] - P1[d]) + 3 * t * t * (B[d] - P2[d]); f += q * q1; g += q1 * q1; } if (g) { var nt = Math.max(0, Math.min(1, t - f / g)); move = Math.max(move, Math.abs(nt - t)); u[n] = nt; } });
      if (move < 1e-9 * D) break;
    }
    return h;
  }
  root.GC_EASE = { bez: bez, ease: ease, fitEase: fitEase, autoHandles: autoHandles, line: line, dist: dist, offPath: offPath, length: length, progress: progress, fitHandles: fitHandles };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GC_EASE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
