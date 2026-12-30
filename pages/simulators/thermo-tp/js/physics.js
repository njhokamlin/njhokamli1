/* Physics model: calculations + simulated "lab world". Pure functions, no DOM. */
(function (g) {
  'use strict';
  var CW = 4.18;                         // J/(g·K) specific heat of water
  var REF = { Lf: 334, CalDoc: 50.19, dH: -57,
              metals: { Al: 920, Cu: 385, Fe: 449, Zn: 388, Pb: 129 } };      // J/(kg·K)
  var MASS_DEF = { Al: 122.6, Cu: 250, Fe: 200, Zn: 230, Pb: 600 };

  function num(v) { if (v === '' || v === null || v === undefined) return NaN; var x = +String(v).replace(',', '.'); return isFinite(x) ? x : NaN; }
  function bad() { for (var i = 0; i < arguments.length; i++) if (isNaN(arguments[i])) return true; return false; }

  /* ---------- analysis (what the student computes) ---------- */
  function calcCal(d) {
    var mf = num(d.mf), mc = num(d.mc), t1 = num(d.t1), t2 = num(d.t2), te = num(d.te);
    if (bad(mf, mc, t1, t2, te)) return { ok: false };
    var Qh = mc * CW * (te - t2), Qc = mf * CW * (te - t1), den = te - t2;
    if (den === 0) return { ok: false, warn: 'den' };
    var C = -(Qh + Qc) / den, w = [];
    if (!(te > Math.min(t1, t2) && te < Math.max(t1, t2))) w.push('range');
    if (C < 0) w.push('neg');
    return { ok: true, mf: mf, mc: mc, t1: t1, t2: t2, te: te, Qh: Qh, Qc: Qc, C: C, mu: C / CW, warn: w };
  }
  function calcFusion(d, Ccal) {
    var m = num(d.m), t1 = num(d.t1), mg = num(d.mg), t2 = num(d.t2);
    if (bad(m, t1, mg, t2, Ccal) || mg <= 0) return { ok: false };
    var Qw = m * CW * (t2 - t1), Qcal = Ccal * (t2 - t1), Qice = -(Qw + Qcal);
    var L = Qice / mg - CW * t2, w = [];
    if (t2 < 0) w.push('t2neg');
    if (L < 0) w.push('Lneg');
    return { ok: true, m: m, t1: t1, mg: mg, t2: t2, Ccal: Ccal, Qw: Qw, Qcal: Qcal, Qice: Qice, Qf: mg * L, Qh2: mg * CW * t2,
             L: L, err: (L - REF.Lf) / REF.Lf * 100, warn: w };
  }
  function calcMetal(d, Ccal) {
    var me = num(d.me), mm = num(d.mm), Ti = num(d.Te), Tm = num(d.Tm), Teq = num(d.Teq), ref = num(d.ref);
    if (bad(me, mm, Ti, Tm, Teq, Ccal) || mm <= 0) return { ok: false };
    var Hw = Ccal + me * CW, Qw = Hw * (Teq - Ti), den = mm * (Tm - Teq), w = [];
    if (den === 0) return { ok: false };
    var c = Qw / den * 1000;           // J/(kg·K)
    if (!(Teq > Ti && Teq < Tm)) w.push('range');
    var r = { ok: true, me: me, mm: mm, Ti: Ti, Tm: Tm, Teq: Teq, Ccal: Ccal, Hw: Hw, Qw: Qw, den: den, c: c, ref: ref, warn: w };
    r.err = isNaN(ref) ? NaN : (c - ref) / ref * 100;
    return r;
  }
  function calcNeut(d, Ccal) {
    var VA = num(d.VA), CA = num(d.CA), VB = num(d.VB), CB = num(d.CB), mA = num(d.mA), mB = num(d.mB),
        Ta = num(d.Ta), Tb = num(d.Tb), Teq = num(d.Teq), ref = num(d.ref);
    if (bad(mA, mB, Ta, Tb, Teq, Ccal, VA, CA, VB, CB)) return { ok: false };
    var QA = mA * CW * (Teq - Ta), QB = mB * CW * (Teq - Tb), Qc = Ccal * (Teq - Ta), Q = -(QA + QB + Qc);
    var nA = CA * VA / 1000, nB = CB * VB / 1000, n = Math.min(nA, nB);
    if (n <= 0) return { ok: false };
    var dH = Q / n / 1000, w = [];
    var r = { ok: true, mA: mA, mB: mB, Ta: Ta, Tb: Tb, Teq: Teq, Ccal: Ccal, QA: QA, QB: QB, Qc: Qc, Q: Q, nA: nA, nB: nB, n: n,
              lim: (Math.abs(nA - nB) < 1e-9) ? 'both' : (nA < nB ? 'HCl' : 'NaOH'), dH: dH, ref: ref, exo: Q < 0, warn: w };
    r.err = isNaN(ref) ? NaN : (dH - ref) / Math.abs(ref) * 100;
    return r;
  }

  /* ---------- the simulated "lab world" ---------- */
  function lab(realistic) {
    return realistic
      ? { C: REF.CalDoc, Tamb: 21, Thot: 70, pourLoss: 3, leak: 0.005, xfer: 1.0, wet: 0.03 }
      : { C: REF.CalDoc, Tamb: 21, Thot: 70, pourLoss: 0, leak: 0, xfer: 0, wet: 0 };
  }
  function leak(T, L) { return T + L.leak * (L.Tamb - T); }
  var sim = {
    c1a: function (d, L) {
      var mf = num(d.mf), mc = num(d.mc), t1 = num(d.t1), t2 = num(d.t2);
      var H = mc * CW + L.C, T = (H * t2 + mf * CW * t1) / (H + mf * CW);
      return { T: leak(T, L) };
    },
    c1b: function (d, L) {
      var m = num(d.m), t1 = num(d.t1), mg = num(d.mg) * (1 - L.wet), H = m * CW + L.C;
      var T = (H * t1 - mg * REF.Lf) / (H + mg * CW), warn = null;
      if (T < 0) { T = 0; warn = 'ice'; }
      return { T: warn ? 0 : leak(T, L), warn: warn };
    },
    c2a: function (d, L) {
      var me = num(d.me), mm = num(d.mm), Te = num(d.Te), Tm = num(d.Tm) - L.xfer;
      var cm = (REF.metals[d.metal] || num(d.ref)) / 1000, H = L.C + me * CW;
      return { T: leak((H * Te + mm * cm * Tm) / (H + mm * cm), L) };
    },
    c2b: function (d, L) {
      var mA = num(d.mA), mB = num(d.mB), Ta = num(d.Ta), Tb = num(d.Tb);
      var n = Math.min(num(d.CA) * num(d.VA), num(d.CB) * num(d.VB)) / 1000, H = mA * CW + L.C;
      var T = (H * Ta + mB * CW * Tb - REF.dH * 1000 * n) / (H + mB * CW);
      return { T: leak(T, L) };
    }
  };

  function rnd(x, dec) { var p = Math.pow(10, dec); return Math.round(x * p) / p; }
  function fx(x, dec) { return rnd(x, dec).toFixed(dec); }
  function jit(on, a) { return on ? (Math.random() * 2 - 1) * a : 0; }

  /* Complete data set for one experiment: mode 'real' (simulated) or 'corr' (worked example of the handout) */
  function gen(exp, opt) {
    var L = lab(opt.realistic), R = !!opt.random, d = {}, T;
    if (exp === 'c1a') {
      d.mf = fx(140 + jit(R, 0.4), 1); d.mc = fx(160 + jit(R, 0.4), 1);
      d.t1 = fx(L.Tamb + jit(R, 0.6), 1);
      var hot = L.Thot - L.pourLoss + jit(R, 0.5);
      d.t2 = fx(((+d.mc) * CW * hot + L.C * L.Tamb) / ((+d.mc) * CW + L.C), 1);
      T = sim.c1a(d, L).T + jit(R, 0.04); d.te = fx(T, 1);
    } else if (exp === 'c1b') {
      d.m = fx(150 + jit(R, 0.4), 1); d.t1 = fx(L.Tamb + jit(R, 0.6), 1); d.mg = fx(29.6 + jit(R, 3), 1);
      var s = sim.c1b(d, L); d.t2 = fx(s.T + jit(R, 0.04), 1);
    } else if (exp === 'c2a') {
      var mt = opt.metal || 'Al';
      d.metal = mt; d.ref = String(REF.metals[mt]);
      if (opt.corr && mt === 'Al') { d.me = '400'; d.mm = '122.6'; d.Te = '20'; d.Tm = '80'; d.Teq = '24'; return d; }
      d.me = fx(400 + jit(R, 1), 1); d.mm = fx(MASS_DEF[mt] + jit(R, 2), 1);
      d.Te = fx(L.Tamb + jit(R, 0.6), 1); d.Tm = fx(80 + jit(R, 0.8), 1);
      d.Teq = fx(sim.c2a(d, L).T + jit(R, 0.04), 1);
    } else if (exp === 'c2b') {
      d.VA = '50'; d.CA = '0.5'; d.VB = '50'; d.CB = '0.5'; d.ref = String(REF.dH);
      if (opt.corr) { d.mA = '51.8'; d.mB = '52'; d.Ta = '20'; d.Tb = '20'; d.Teq = '26'; return d; }
      d.mA = fx(51.6 + jit(R, 0.3), 1); d.mB = fx(51.8 + jit(R, 0.3), 1);
      d.Ta = fx(L.Tamb + jit(R, 0.6), 1); d.Tb = fx(+d.Ta + jit(R, 0.3), 1);
      d.Teq = fx(sim.c2b(d, L).T + jit(R, 0.04), 1);
    }
    return d;
  }

  g.Phys = { CW: CW, REF: REF, MASS_DEF: MASS_DEF, num: num, calcCal: calcCal, calcFusion: calcFusion, calcMetal: calcMetal,
             calcNeut: calcNeut, lab: lab, sim: sim, gen: gen, fx: fx };
})(typeof window !== 'undefined' ? window : globalThis);
