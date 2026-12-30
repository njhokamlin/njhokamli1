/* physics.js — الحسابات والمحاكاة (دوال خالصة بلا DOM) */
window.PHY = (function () {
  'use strict';
  const C = window.CONFIG;
  const num = v => typeof v === 'number' && isFinite(v);
  const sum = a => a.reduce((s, x) => s + x, 0);
  const mean = a => sum(a) / a.length;
  const g = o => (o && num(o.v) ? o.v : null);
  const d = o => (o && num(o.d) && o.d > 0 ? o.d : 0);

  /* انحدار خطي بالمربعات الصغرى: mode = 'free' | 'origin' */
  function regress(xs, ys, mode) {
    const n = xs.length;
    if (mode === 'origin') {
      const sxx = sum(xs.map(x => x * x)), sxy = sum(xs.map((x, i) => x * ys[i]));
      const a = sxy / sxx;
      const res = sum(ys.map((y, i) => (y - a * xs[i]) ** 2));
      const syy = sum(ys.map(y => y * y));
      return { a, b: 0, sa: n > 1 ? Math.sqrt(res / (n - 1) / sxx) : 0, r2: syy ? 1 - res / syy : 1, n };
    }
    const mx = mean(xs), my = mean(ys);
    const sxx = sum(xs.map(x => (x - mx) ** 2)), sxy = sum(xs.map((x, i) => (x - mx) * (ys[i] - my)));
    const a = sxy / sxx, b = my - a * mx;
    const res = sum(ys.map((y, i) => (y - a * xs[i] - b) ** 2));
    const syy = sum(ys.map(y => (y - my) ** 2));
    return { a, b, sa: n > 2 ? Math.sqrt(res / (n - 2) / sxx) : 0, r2: syy ? 1 - res / syy : 1, n };
  }

  /* ---------- التجربة 1: الطريقة الكهربائية ---------- */
  function e1(S) {
    const e = S.e1, ce = C.ce, times = C.times, miss = [], rows = e.rows;
    const m = g(e.m), U = g(e.U), I = g(e.I);
    let Ti = g(e.Ti);
    if (Ti == null && num(rows[0].T)) Ti = rows[0].T;
    if (m == null) miss.push('m'); if (U == null) miss.push('U');
    if (I == null) miss.push('I'); if (Ti == null) miss.push('Ti');
    const fDT = (rows.find(r => num(r.dT)) || {}).dT ?? d(e.Ti);
    const fDt = (rows.find(r => num(r.dt)) || {}).dt ?? 0;
    const pts = [];
    if (Ti != null) {
      rows.forEach((r, i) => { if (num(r.T)) pts.push({ x: times[i], y: r.T - Ti, dy: num(r.dT) ? r.dT : fDT, dx: num(r.dt) ? r.dt : fDt, T: r.T, i }); });
      if (!pts.some(p => p.i === 0)) pts.unshift({ x: 0, y: 0, dy: d(e.Ti), dx: 0, T: Ti, i: 0, auto: true });
    }
    if (pts.filter(p => !p.auto).length < 2) miss.push('pts');
    const out = { ok: false, miss, m, U, I, Ti, pts, ce, P: U != null && I != null ? U * I : null,
      dm: d(e.m), dU: d(e.U), dI: d(e.I), dTi: d(e.Ti) };
    if (miss.length) return out;
    const reg = regress(pts.map(p => p.x), pts.map(p => p.y), S.fit);
    out.reg = reg;
    if (!(reg.a > 0)) { out.miss = ['slope']; return out; }
    const first = pts[0], last = pts[pts.length - 1], span = last.x - first.x;
    const dInst = span > 0 ? (first.dy + last.dy) / span : 0;
    out.a = reg.a; out.da = Math.max(reg.sa, dInst);
    out.as = out.a / 60; out.das = out.da / 60;
    out.mu = out.P / (out.as * ce) - m;
    out.dmu = (out.mu + m) * (out.dU / U + out.dI / I + out.da / out.a) + out.dm;
    const xA = first.x + 0.1 * span, xB = last.x - 0.1 * span;
    out.A = { x: xA, y: reg.a * xA + reg.b }; out.B = { x: xB, y: reg.a * xB + reg.b };
    out.tEnd = last.x; out.yEnd = last.y; out.W = out.P * last.x * 60;
    out.muD = last.y > 0 ? out.P * (last.x * 60) / (ce * last.y) - m : null;
    out.linear = reg.r2 >= C.limits.linearR2;
    out.ok = true;
    return out;
  }

  /* ---------- التجربة 2: طريقة الخلط ---------- */
  function e2(S) {
    const e = S.e2, ce = C.ce, miss = [];
    const k = ['m1', 'T1', 'm2', 'T2', 'Tf'], v = {};
    k.forEach(n => { v[n] = g(e[n]); if (v[n] == null) miss.push(n); });
    const out = Object.assign({ ok: false, miss, ce }, v, {
      dm1: d(e.m1), dT1: d(e.T1), dm2: d(e.m2), dT2: d(e.T2), dTf: d(e.Tf) });
    if (miss.length) return out;
    if (!(v.Tf > v.T1 && v.T2 > v.Tf)) { out.miss = ['range']; return out; }
    out.mu = v.m2 * (v.T2 - v.Tf) / (v.Tf - v.T1) - v.m1;
    out.dmu = out.dm1 + (out.mu + v.m1) * (out.dm2 / v.m2 + (out.dT2 + out.dTf) / (v.T2 - v.Tf) + (out.dTf + out.dT1) / (v.Tf - v.T1));
    out.Q1 = v.m2 * ce * (v.Tf - v.T2);
    out.Qc = v.m1 * ce * (v.Tf - v.T1);
    out.Qk = out.mu * ce * (v.Tf - v.T1);
    out.Q2 = out.Qc + out.Qk;
    out.ok = true;
    return out;
  }

  function cmp(r1, r2) {
    if (!(r1.ok && r2.ok)) return { ok: false };
    const diff = Math.abs(r1.mu - r2.mu), mm = (r1.mu + r2.mu) / 2;
    return { ok: true, diff, mean: mm, rel: mm ? diff / Math.abs(mm) * 100 : NaN,
      sumD: r1.dmu + r2.dmu, compat: diff <= r1.dmu + r2.dmu,
      p1: Math.abs(r1.dmu / r1.mu) * 100, p2: Math.abs(r2.dmu / r2.mu) * 100 };
  }

  /* ---------- المحاكاة ---------- */
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  const q = (x, res) => +(Math.round(x / res) * res).toFixed(6);

  /* dT/dt = (P − k(T−Ti)) / ((m+μ)·ce)   — خطوة 1 ثانية */
  function simE1(p) {
    const Cc = (p.m + p.mu) * C.ce, P = p.U * p.I, T = new Float64Array(601);
    T[0] = p.Ti;
    for (let s = 1; s <= 600; s++) T[s] = T[s - 1] + (P - p.k * (T[s - 1] - p.Ti)) / Cc;
    const read = C.times.map((tm, i) => i === 0 ? q(p.Ti, C.sim.res) : q(T[tm * 60] + gauss() * p.noise, C.sim.res));
    return { T, read };
  }

  function simE2(p) {
    const s = C.sim, tp = s.pourAt;
    const Tf0 = ((p.m1 + p.mu) * p.T1 + p.m2 * p.T2) / (p.m1 + p.m2 + p.mu);
    const T = new Float64Array(181);
    for (let t = 0; t <= 180; t++) T[t] = t < tp ? p.T1 : p.T1 + (Tf0 - p.T1) * (1 - Math.exp(-(t - tp) / s.tau)) - s.mixCool * (t - tp) / 60;
    return { T, Tf0, tp, readAt: s.readAt, Tf: q(T[s.readAt] + gauss() * p.noise, s.res), T1r: q(p.T1 + gauss() * p.noise, s.res) };
  }

  return { regress, e1, e2, cmp, simE1, simE2, num };
})();
