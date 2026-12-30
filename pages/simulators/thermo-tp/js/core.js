/* Core: state, i18n helpers, calculation blocks, Q&A, summaries (shared by the UI and the report). */
(function (g) {
  'use strict';
  var P = g.Phys, TX = g.I18N, KEY = 'thermoTP.v1';
  var EXPS = ['c1a', 'c1b', 'c2a', 'c2b'];
  var INIT = { c1a: ['mf', 'mc', 't1', 't2'], c1b: ['m', 't1', 'mg'], c2a: ['me', 'mm', 'Te', 'Tm'], c2b: ['VA', 'CA', 'VB', 'CB', 'mA', 'mB', 'Ta', 'Tb'] };
  var MEAS = { c1a: 'te', c1b: 't2', c2a: 'Teq', c2b: 'Teq' };
  var UNITS = { c1a: { mf: 'g', mc: 'g', t1: '°C', t2: '°C', te: '°C' }, c1b: { m: 'g', t1: '°C', mg: 'g', t2: '°C' },
    c2a: { me: 'g', mm: 'g', Te: '°C', Tm: '°C', Teq: '°C', ref: 'J/kg·K' },
    c2b: { VA: 'mL', CA: 'M', VB: 'mL', CB: 'M', mA: 'g', mB: 'g', Ta: '°C', Tb: '°C', Teq: '°C', ref: 'kJ/mol' } };

  function defData() {
    return { c1a: { mf: '140', mc: '160', t1: '', t2: '', te: '' }, c1b: { m: '150', t1: '', mg: '', t2: '' },
             c2a: { metal: 'Al', me: '400', mm: '', Te: '', Tm: '', Teq: '', ref: '920' },
             c2b: { VA: '50', CA: '0.5', VB: '50', CB: '0.5', mA: '', mB: '', Ta: '', Tb: '', Teq: '', ref: '-57' } };
  }
  function defState() {
    var nl = ((navigator.language || 'ar') + '').slice(0, 2), lang = TX[nl] ? nl : 'ar';
    return { lang: lang, settings: { ccalMode: 'comp', ccalManual: '', mode: 'real', real: 'on', rand: false, autorec: true },
      student: { name: '', group: '', date: new Date().toISOString().slice(0, 10), prof: 'Pr. Karim Chourti' },
      inc: { c1a: true, c1b: true, c2a: true, c2b: true }, incQA: true, notes: '', data: defData() };
  }
  function load() {
    var s = defState();
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var o = JSON.parse(raw);
        ['settings', 'student', 'inc'].forEach(function (k) { Object.assign(s[k], o[k] || {}); });
        if (o.lang && TX[o.lang]) s.lang = o.lang;
        if (typeof o.incQA === 'boolean') s.incQA = o.incQA; if (typeof o.notes === 'string') s.notes = o.notes;
        EXPS.forEach(function (e) { Object.assign(s.data[e], (o.data || {})[e] || {}); }); }
    } catch (x) { }
    return s;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (x) { } }

  function t(k, vars) {
    var v = (TX[S.lang] || TX.en)[k]; if (v === undefined) v = TX.en[k]; if (v === undefined) return k;
    if (typeof v === 'string' && vars) v = v.replace(/\{(\w+)\}/g, function (m, n) { return vars[n] !== undefined ? vars[n] : m; });
    return v;
  }
  function nf(x, d) {
    if (x === undefined || x === null || !isFinite(x)) return '—';
    if (d === undefined) d = 2;
    var s = (+x).toFixed(d); if (/^-0(\.0*)?$/.test(s)) s = s.slice(1);
    s = s.replace('-', '−'); if (S.lang === 'fr') s = s.replace('.', ','); return s;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* C_cal actually used downstream */
  function ccal() {
    var s = S.settings, doc = P.REF.CalDoc;
    if (s.ccalMode === 'doc') return { v: doc, src: 'a_src_doc' };
    if (s.ccalMode === 'man') { var m = P.num(s.ccalManual); return m > 0 ? { v: m, src: 'a_src_man' } : { v: doc, src: 'a_src_fb' }; }
    var c = P.calcCal(S.data.c1a);
    return (c.ok && c.C > 0) ? { v: c.C, src: 'a_src_comp' } : { v: doc, src: 'a_src_fb' };
  }

  var EQ = {
    c1a: [['eq_qh', 'Q_h = m₂·c·(θ_e − θ₂)'], ['eq_qc', 'Q_f = m₁·c·(θ_e − θ₁)'], ['eq_qk', 'Q_cal = C_cal·(θ_e − θ₂)'], ['eq_bal', 'Q_h + Q_f + Q_cal = 0'], ['eq_C', 'C_cal = −(Q_h + Q_f) / (θ_e − θ₂)     μ = C_cal / c']],
    c1b: [['eq_ice', 'Q₁ = m_g·L_f + m_g·c·(θ₂ − 0)'], ['eq_w', "Q_w = m·c·(θ₂ − θ'₁)     Q_cal = C_cal·(θ₂ − θ'₁)"], ['eq_bal', 'Q₁ + Q_w + Q_cal = 0'], ['eq_L', "L_f = −(m·c + C_cal)(θ₂ − θ'₁) / m_g − c·θ₂"]],
    c2a: [['eq_bal', '(C_cal + m_e·c)(θ_eq − θ_i) + m_m·c_m·(θ_eq − θ_m) = 0'], ['eq_cm', 'c_m = (C_cal + m_e·c)(θ_eq − θ_i) / [m_m(θ_m − θ_eq)]']],
    c2b: [['eq_qn', 'Q_neut = −m_A·c·(θ_eq − θ_A) − m_B·c·(θ_eq − θ_B) − C_cal·(θ_eq − θ_A)'], ['eq_n', 'n = min(C_A·V_A , C_B·V_B)'], ['eq_dh', 'ΔH = Q_neut / n']]
  };

  /* Full result of one experiment: rows (formula / substitution / value), headline result, warnings, vars for the Q&A */
  function compute(exp) {
    var d = S.data[exp], C = ccal().v, r, o = { exp: exp, ok: false, rows: [], warns: [], vars: {} }, cw = '4.18';
    if (exp === 'c1a') {
      r = P.calcCal(d); if (!r.ok) { if (r.warn) o.warns.push('w_den'); return fin(o); }
      o.ok = true;
      o.rows = [['r_qh', 'Q_h = m₂·c·(θ_e − θ₂)', nf(r.mc, 1) + ' × ' + cw + ' × (' + nf(r.te, 1) + ' − ' + nf(r.t2, 1) + ')', nf(r.Qh, 1) + ' J'],
        ['r_qc', 'Q_f = m₁·c·(θ_e − θ₁)', nf(r.mf, 1) + ' × ' + cw + ' × (' + nf(r.te, 1) + ' − ' + nf(r.t1, 1) + ')', nf(r.Qc, 1) + ' J'],
        ['r_ccal', 'C_cal = −(Q_h + Q_f) / (θ_e − θ₂)', '−(' + nf(r.Qh, 1) + ' + ' + nf(r.Qc, 1) + ') / (' + nf(r.te, 1) + ' − ' + nf(r.t2, 1) + ')', nf(r.C, 1) + ' J/K'],
        ['r_mu', 'μ = C_cal / c', nf(r.C, 1) + ' / ' + cw, nf(r.mu, 1) + ' g']];
      o.head = { label: 'rr_c1a', val: nf(r.C, 1), unit: 'J/K' }; o.res = r;
      o.vars = { Qh: nf(r.Qh, 1), Qc: nf(r.Qc, 1), Ccal: nf(r.C, 1), mu: nf(r.mu, 1) };
      r.warn.forEach(function (w) { o.warns.push(w === 'range' ? 'w_range' : 'w_neg'); });
    } else if (exp === 'c1b') {
      r = P.calcFusion(d, C); if (!r.ok) return fin(o);
      o.ok = true;
      o.rows = [['r_qw', "Q_w = m·c·(θ₂ − θ'₁)", nf(r.m, 1) + ' × ' + cw + ' × (' + nf(r.t2, 1) + ' − ' + nf(r.t1, 1) + ')', nf(r.Qw, 1) + ' J'],
        ['r_qcal', "Q_cal = C_cal·(θ₂ − θ'₁)", nf(C, 2) + ' × (' + nf(r.t2, 1) + ' − ' + nf(r.t1, 1) + ')', nf(r.Qcal, 1) + ' J'],
        ['r_qice', 'Q₁ = −(Q_w + Q_cal)', '−(' + nf(r.Qw, 1) + ' + ' + nf(r.Qcal, 1) + ')', nf(r.Qice, 1) + ' J'],
        ['r_L', 'L_f = Q₁ / m_g − c·θ₂', nf(r.Qice, 1) + ' / ' + nf(r.mg, 1) + ' − ' + cw + ' × ' + nf(r.t2, 1), nf(r.L, 1) + ' J/g = ' + nf(r.L, 1) + ' kJ/kg']];
      o.head = { label: 'rr_c1b', val: nf(r.L, 1), unit: 'kJ/kg', ref: P.REF.Lf, refTxt: nf(P.REF.Lf, 0) + ' kJ/kg', err: r.err }; o.res = r;
      o.vars = { Qice: nf(r.Qice, 1), Qcal: nf(r.Qcal, 1), Qw: nf(r.Qw, 1), L: nf(r.L, 1), err: nf(r.err, 1) };
      r.warn.forEach(function (w) { o.warns.push(w === 't2neg' ? 'w_t2neg' : 'w_neg'); });
    } else if (exp === 'c2a') {
      r = P.calcMetal(d, C); if (!r.ok) return fin(o);
      o.ok = true;
      o.rows = [['r_hw', 'Q = (C_cal + m_e·c)(θ_eq − θ_i)', '(' + nf(C, 2) + ' + ' + nf(r.me, 1) + ' × ' + cw + ') × (' + nf(r.Teq, 1) + ' − ' + nf(r.Ti, 1) + ')', nf(r.Qw, 1) + ' J'],
        ['r_cm', 'c_m = Q / [m_m(θ_m − θ_eq)]', nf(r.Qw, 1) + ' / [' + nf(r.mm, 1) + ' × (' + nf(r.Tm, 1) + ' − ' + nf(r.Teq, 1) + ')]', nf(r.c / 1000, 4) + ' J/(g·K) = ' + nf(r.c, 0) + ' J/(kg·K)']];
      o.head = { label: 'rr_c2a', val: nf(r.c, 0), unit: 'J/(kg·K)', ref: r.ref, refTxt: isNaN(r.ref) ? '' : nf(r.ref, 0) + ' J/(kg·K)', err: r.err }; o.res = r;
      o.vars = { cm: nf(r.c, 0), ref: nf(r.ref, 0), err: nf(r.err, 1) };
      r.warn.forEach(function () { o.warns.push('w_range'); });
    } else if (exp === 'c2b') {
      r = P.calcNeut(d, C); if (!r.ok) return fin(o);
      var lim = r.lim === 'both' ? t('lim_both') : r.lim;
      o.ok = true;
      o.rows = [['r_qa', 'Q_A = m_A·c·(θ_eq − θ_A)', nf(r.mA, 1) + ' × ' + cw + ' × (' + nf(r.Teq, 1) + ' − ' + nf(r.Ta, 1) + ')', nf(r.QA, 1) + ' J'],
        ['r_qb', 'Q_B = m_B·c·(θ_eq − θ_B)', nf(r.mB, 1) + ' × ' + cw + ' × (' + nf(r.Teq, 1) + ' − ' + nf(r.Tb, 1) + ')', nf(r.QB, 1) + ' J'],
        ['r_qk', 'Q_cal = C_cal·(θ_eq − θ_A)', nf(C, 2) + ' × (' + nf(r.Teq, 1) + ' − ' + nf(r.Ta, 1) + ')', nf(r.Qc, 1) + ' J'],
        ['r_qn', 'Q_neut = −(Q_A + Q_B + Q_cal)', '−(' + nf(r.QA, 1) + ' + ' + nf(r.QB, 1) + ' + ' + nf(r.Qc, 1) + ')', nf(r.Q, 1) + ' J  (' + t(r.exo ? 'exo' : 'endo') + ')'],
        ['r_nn', 'n = min(C_A·V_A , C_B·V_B)', 'min(' + nf(r.nA, 4) + ' ; ' + nf(r.nB, 4) + ')', nf(r.n, 4) + ' mol  [' + lim + ']'],
        ['r_dh', 'ΔH = Q_neut / n', nf(r.Q, 1) + ' / ' + nf(r.n, 4) + ' / 1000', nf(r.dH, 1) + ' kJ/mol']];
      o.head = { label: 'rr_c2b', val: nf(r.dH, 1), unit: 'kJ/mol', ref: r.ref, refTxt: isNaN(r.ref) ? '' : nf(r.ref, 0) + ' kJ/mol', err: r.err }; o.res = r;
      o.vars = { Q: nf(r.Q, 0), sign: r.Q < 0 ? '<' : '>', kind: t(r.exo ? 'exo' : 'endo'), lim: lim, n: nf(r.n, 4), dH: nf(r.dH, 1), ref: nf(r.ref, 0), err: nf(r.err, 1) };
    }
    return fin(o);
    function fin(o) { return o; }
  }
  function qa(exp) {
    var o = compute(exp), list = t(exp + '_qa'), vars = o.ok ? o.vars : null;
    return list.map(function (it) {
      var rep = function (s) { return s.replace(/\{(\w+)\}/g, function (m, n) { return vars && vars[n] !== undefined ? vars[n] : '…'; }); };
      return { q: it.q, a: rep(it.a) };
    });
  }
  function conclusion(exp) {
    var o = compute(exp); if (!o.ok) return '';
    var v = o.vars, h = o.head, k = { v: h.val };
    if (exp === 'c1a') k.mu = v.mu; if (exp !== 'c1a') { k.err = v.err; }
    if (exp === 'c2a') k.metal = S.data.c2a.metal; if (exp === 'c2b') { k.kind = v.kind; k.ref = v.ref; }
    return t('cc_' + exp, k);
  }
  function summaryRow(exp) {
    var o = compute(exp); if (!o.ok) return null;
    var h = o.head;
    return { exp: exp, title: t('ttl_' + exp), res: h.val + ' ' + h.unit, ref: h.refTxt || '—', err: (h.err !== undefined && isFinite(h.err)) ? nf(h.err, 1) + ' %' : '—' };
  }

  /* data helpers */
  function clearExp(e) { S.data[e] = defData()[e]; if (e === 'c2a') S.data.c2a.metal = 'Al'; save(); }
  function autofill(e, keepMetal) {
    var st = S.settings, opt = { realistic: st.real === 'on', random: !!st.rand, corr: st.mode === 'corr', metal: S.data.c2a.metal };
    Object.assign(S.data[e], P.gen(e, opt));
    if (st.mode === 'corr' && (e === 'c2a' || e === 'c2b')) st.ccalMode = 'doc';
    save();
  }
  function ensureInitial(e) {
    var d = S.data[e], need = INIT[e].some(function (k) { return String(d[k]).trim() === ''; });
    if (!need) return;
    var st = S.settings, gen = P.gen(e, { realistic: st.real === 'on', random: !!st.rand, corr: false, metal: S.data.c2a.metal });
    INIT[e].forEach(function (k) { if (String(d[k]).trim() === '') d[k] = gen[k]; });
    save();
  }
  /* measured final temperature as the simulated thermometer would show it */
  function measure(e) {
    var st = S.settings, L = P.lab(st.real === 'on'), d = S.data[e], s = P.sim[e](d, L), T = s.T;
    if (st.rand) T += (Math.random() * 2 - 1) * 0.04;
    return { T: Math.round(T * 10) / 10, warn: s.warn, ideal: s.T };
  }

  g.TP = { S: S, EXPS: EXPS, INIT: INIT, MEAS: MEAS, UNITS: UNITS, EQ: EQ, t: t, nf: nf, esc: esc, save: save, ccal: ccal, compute: compute, qa: qa,
           conclusion: conclusion, summaryRow: summaryRow, clearExp: clearExp, autofill: autofill, ensureInitial: ensureInitial, measure: measure,
           defData: defData, P: P };
})(window);
