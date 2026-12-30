/* UI: pages, events, simulation wiring. */
(function (g) {
  'use strict';
  var TP = g.TP, S = TP.S, t = TP.t, nf = TP.nf, esc = TP.esc, R = TP.report, P = TP.P, EXPS = TP.EXPS;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var sims = {}, pend = {}, current = 'guide', gbOpen = false;
  var TABS = ['guide'].concat(EXPS, ['report']);

  /* ---------- small builders ---------- */
  function lbl(e, k) { return t('f_' + e + '_' + k).replace(/\s*\((g|mL|M|kJ\/mol)\)/, ''); }
  function fld(e, k) {
    var v = S.data[e][k], u = TP.UNITS[e][k] || '';
    if (k === 'metal') return '<label class="fld"><span>' + esc(lbl(e, k)) + '</span><span class="inp"><select data-exp="' + e + '" data-key="metal">' +
      Object.keys(P.REF.metals).map(function (m) { return '<option value="' + m + '"' + (m === v ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></span></label>';
    return '<label class="fld"><span>' + esc(lbl(e, k)) + '</span><span class="inp"><input type="number" step="any" inputmode="decimal" data-exp="' + e + '" data-key="' + k + '" value="' + esc(v) + '"><em>' + u + '</em></span></label>';
  }
  function list(a, tag) { return '<' + (tag || 'ul') + '>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</' + (tag || 'ul') + '>'; }
  function opt(v, cur, key) { return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + esc(t(key)) + '</option>'; }

  /* ---------- pages ---------- */
  function pageGuide() {
    var h = '<section class="page" id="p-guide"><div class="card hero"><h3>' + esc(t('g_how_h')) + '</h3>' + list(t('g_how'), 'ol') + '</div>';
    h += '<h3 class="sec">' + esc(t('g_exps')) + '</h3><div class="grid4">' + EXPS.map(function (e) {
      return '<div class="card exp"><h4>' + esc(t('ttl_' + e)) + '</h4><p>' + esc(t(e + '_obj')) + '</p><button class="btn pri" data-go="' + e + '">' + esc(t('g_go')) + ' →</button></div>'; }).join('') + '</div>';
    h += '<div class="card"><h3>' + esc(t('g_prin_h')) + '</h3><p>' + esc(t('g_prin_p')) + '</p><h4>' + esc(t('g_eq_h')) + '</h4><div class="eqs">' +
      t('g_eq').map(function (x) { return '<div class="eq"><span class="el">' + esc(x.n) + '</span><span class="m">' + esc(x.e) + '</span></div>'; }).join('') + '</div></div>';
    h += '<div class="card"><h3>' + esc(t('g_def_h')) + '</h3><dl>' + t('g_def').map(function (x) { return '<dt>' + esc(x.k) + '</dt><dd>' + esc(x.v) + '</dd>'; }).join('') + '</dl></div>';
    h += '<div class="card"><h3>' + esc(t('g_prec_h')) + '</h3>' + list(t('g_prec')) + '</div>';
    var m = P.REF.metals;
    h += '<div class="card"><h3>' + esc(t('g_ref_h')) + '</h3><table class="reft"><tbody>' +
      '<tr><td>' + esc(t('g_ref_c')) + '</td><td class="m">4.18 J/(g·K) = 4180 J/(kg·K)</td></tr>' +
      '<tr><td>' + esc(t('g_ref_L')) + '</td><td class="m">334 kJ/kg</td></tr>' +
      '<tr><td>' + esc(t('g_ref_dh')) + '</td><td class="m">≈ −57 kJ/mol</td></tr>' +
      '<tr><td>' + esc(t('g_ref_cal')) + '</td><td class="m">50.19 J/K</td></tr>' +
      '<tr><td>' + esc(t('g_ref_m')) + '</td><td class="m">' + Object.keys(m).map(function (k) { return k + ' ' + m[k]; }).join(' · ') + ' J/(kg·K)</td></tr></tbody></table></div></section>';
    return h;
  }
  function pageExp(e) {
    var h = '<section class="page" id="p-' + e + '"><h2>' + esc(t('ttl_' + e)) + '</h2>';
    h += '<div class="card"><h3>' + esc(t('s_explain')) + '</h3><p>' + esc(t(e + '_obj')) + '</p><div class="cols"><div><h4>' + esc(t('h_mat')) + '</h4>' + list(t(e + '_mat')) +
      '</div><div><h4>' + esc(t('h_steps')) + '</h4>' + list(t(e + '_steps'), 'ol') + '</div></div><h4>' + esc(t('h_eq')) + '</h4><div class="eqs">' + R.eqHTML(e) + '</div></div>';
    h += '<div class="card"><h3>' + esc(t('s_sim')) + '</h3><div class="simbox"><canvas id="sc-' + e + '"></canvas><canvas id="ch-' + e + '"></canvas></div>' +
      '<div class="simbar"><button class="btn pri" data-act="run" data-exp="' + e + '">' + esc(t('b_run')) + '</button><button class="btn" data-act="pause" data-exp="' + e + '">' + esc(t('b_pause')) + '</button>' +
      '<button class="btn" data-act="reset" data-exp="' + e + '">' + esc(t('b_reset')) + '</button><label class="spd">' + esc(t('speed')) + ' <select data-act="speed" data-exp="' + e + '"><option>1</option><option>2</option><option>4</option></select>×</label></div>' +
      '<div class="simmsg" id="sm-' + e + '">' + esc(t('sim_idle')) + '</div></div>';
    h += '<div class="card"><h3>' + esc(t('s_data')) + '</h3><div class="simbar"><button class="btn pri" data-act="fill" data-exp="' + e + '">' + esc(t('b_fill')) + '</button>' +
      '<button class="btn" data-act="clear" data-exp="' + e + '">' + esc(t('b_clear')) + '</button></div><div class="fgrid">' +
      (e === 'c2a' ? fld(e, 'metal') : '') + Object.keys(TP.UNITS[e]).map(function (k) { return fld(e, k); }).join('') + '</div></div>';
    h += '<div class="card"><h3>' + esc(t('s_calc')) + '</h3><div id="res-' + e + '"></div><h4>' + esc(t('h_errors')) + '</h4>' + list(t(e + '_err')) + '</div>';
    h += '<details class="card"><summary><h3>' + esc(t('s_qa')) + '</h3></summary><div class="qa" id="qa-' + e + '"></div></details></section>';
    return h;
  }
  function pageReport() {
    var st = S.student, h = '<section class="page" id="p-report"><h2>' + esc(t('r_h')) + '</h2><div class="card noprint"><h3>' + esc(t('r_info')) + '</h3><div class="fgrid">';
    [['name', 'r_name', 'text'], ['group', 'r_group', 'text'], ['date', 'r_date', 'date'], ['prof', 'r_prof', 'text']].forEach(function (f) {
      h += '<label class="fld"><span>' + esc(t(f[1])) + '</span><span class="inp"><input type="' + f[2] + '" data-st="' + f[0] + '" value="' + esc(st[f[0]] || '') + '"></span></label>'; });
    h += '</div><h4>' + esc(t('r_inc')) + '</h4><div class="chk">' + EXPS.map(function (e) {
      return '<label><input type="checkbox" data-inc="' + e + '"' + (S.inc[e] ? ' checked' : '') + '> ' + esc(t('nav_' + e)) + ' — ' + esc(t('ttl_' + e).replace(/^TP \d · \w — /, '')) + '</label>'; }).join('') +
      '<label><input type="checkbox" data-incqa' + (S.incQA ? ' checked' : '') + '> ' + esc(t('r_qaopt')) + '</label></div>' +
      '<label class="fld wide"><span>' + esc(t('r_notes')) + '</span><textarea rows="4" data-notes>' + esc(S.notes) + '</textarea></label>' +
      '<div class="simbar"><button class="btn pri" data-act="print">' + esc(t('b_print')) + '</button><button class="btn" data-act="download">' + esc(t('b_download')) + '</button><button class="btn" data-act="refresh">' + esc(t('b_refresh')) + '</button></div>' +
      '<p class="note">' + esc(t('r_hint')) + '</p></div><div class="paper"><div id="rp-paper"></div></div></section>';
    return h;
  }
  function gbar() {
    var s = S.settings;
    return '<details id="gb"' + (gbOpen ? ' open' : '') + '><summary>' + esc(t('a_title')) + ' <small id="gb-cc"></small></summary><div class="gb-grid">' +
      '<div><label>' + esc(t('a_ccal')) + '</label><select data-set="ccalMode">' + opt('comp', s.ccalMode, 'a_ccal_comp') + opt('doc', s.ccalMode, 'a_ccal_doc') + opt('man', s.ccalMode, 'a_ccal_man') + '</select>' +
      '<input type="number" step="any" data-set="ccalManual" value="' + esc(s.ccalManual) + '" placeholder="J/K"' + (s.ccalMode === 'man' ? '' : ' hidden') + '></div>' +
      '<div><label>' + esc(t('a_mode')) + '</label><select data-set="mode">' + opt('real', s.mode, 'a_mode_real') + opt('corr', s.mode, 'a_mode_corr') + '</select></div>' +
      '<div><label>' + esc(t('a_real')) + '</label><select data-set="real">' + opt('on', s.real, 'a_real_on') + opt('off', s.real, 'a_real_off') + '</select></div>' +
      '<div class="chk"><label><input type="checkbox" data-set="rand"' + (s.rand ? ' checked' : '') + '> ' + esc(t('a_rand')) + '</label>' +
      '<label><input type="checkbox" data-set="autorec"' + (s.autorec ? ' checked' : '') + '> ' + esc(t('a_autorec')) + '</label></div>' +
      '<div class="simbar"><button class="btn pri" data-act="fillall">' + esc(t('b_fillall')) + '</button><button class="btn" data-act="clearall">' + esc(t('b_clearall')) + '</button></div>' +
      '</div><p class="note">' + esc(t('a_note')) + '</p></details>';
  }

  /* ---------- render ---------- */
  function render() {
    document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr'; document.title = t('title');
    $('#head').innerHTML = '<div class="brand"><h1>' + esc(t('title')) + '</h1><p>' + esc(t('sub')) + '</p><small>' + [t('uni2'), t('uni3'), t('year')].map(esc).join(' · ') + '</small></div>' +
      '<div class="langs">' + ['ar', 'fr', 'en'].map(function (l) { return '<button data-lang="' + l + '" class="' + (l === S.lang ? 'on' : '') + '">' + l.toUpperCase() + '</button>'; }).join('') + '</div>';
    $('#tabs').innerHTML = TABS.map(function (k) { return '<button data-tab="' + k + '" title="' + esc(k === 'guide' || k === 'report' ? t('nav_' + k) : t('ttl_' + k)) + '">' + esc(t('nav_' + k)) + '</button>'; }).join('');
    $('#gbar').innerHTML = gbar();
    $('#app').innerHTML = pageGuide() + EXPS.map(pageExp).join('') + pageReport();
    $('#foot').textContent = t('foot');
    initSims(); refreshAll(); show(current);
  }
  function refreshAll() {
    EXPS.forEach(function (e) {
      var o = TP.compute(e); $('#res-' + e).innerHTML = R.calcHTML(o);
      $('#qa-' + e).innerHTML = TP.qa(e).map(function (x, i) { return '<div class="q">' + (i + 1) + '. ' + esc(x.q) + '</div><div class="a">' + x.a + '</div>'; }).join('');
    });
    var c = TP.ccal(); $('#gb-cc').textContent = '— C_cal = ' + nf(c.v, 2) + ' J/K (' + t(c.src) + ')';
    if (current === 'report') refreshReport();
  }
  function refreshReport() { var p = $('#rp-paper'); if (p) p.innerHTML = R.body(); }
  function show(tab) {
    if (TABS.indexOf(tab) < 0) tab = 'guide';
    EXPS.forEach(function (e) { if (sims[e] && e !== tab) sims[e].pause(); });
    current = tab;
    $$('.page').forEach(function (p) { p.classList.toggle('active', p.id === 'p-' + tab); });
    $$('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    if (tab === 'report') refreshReport();
    try { history.replaceState(null, '', '#' + tab); } catch (x) { }
    g.scrollTo(0, 0);
  }

  /* ---------- simulation wiring ---------- */
  function workingData(e) {
    var d = Object.assign({}, S.data[e]);
    if (TP.INIT[e].some(function (k) { return String(d[k]).trim() === ''; })) {
      var st = S.settings, gen = P.gen(e, { realistic: st.real === 'on', random: false, corr: false, metal: S.data.c2a.metal });
      TP.INIT[e].forEach(function (k) { if (String(d[k]).trim() === '') d[k] = gen[k]; });
      if (e === 'c2a' && String(d.ref).trim() === '') d.ref = gen.ref;
    }
    return d;
  }
  function measureD(e, d) {
    var st = S.settings, s = P.sim[e](d, P.lab(st.real === 'on')), T = s.T;
    if (st.rand) T += (Math.random() * 2 - 1) * 0.04;
    return { T: Math.round(T * 10) / 10, warn: s.warn };
  }
  function buildSpec(e, d, m) {
    var n = function (k) { return P.num(d[k]); }, f1 = function (k) { return nf(n(k), 1); };
    var sp = { tIns: 10, tau: 5.5, tMax: 60, labels: { time: t('sim_time'), temp: t('sim_temp'), eq: t('sim_eq') }, Tf: m.T };
    if (e === 'c1a') {
      Object.assign(sp, { kind: 'pour', T0: n('t2'), vol0: n('mc') / 320, vol1: Math.min(1, (n('mc') + n('mf')) / 320), srcT: n('t1'), srcLabel: t('sim_cold') + ' · ' + f1('mf') + ' g' });
      sp.labels.add = t('sim_cold'); sp.info = [[t('sim_hot'), f1('mc') + ' g, ' + f1('t2') + ' °C'], [t('sim_cold'), f1('mf') + ' g, ' + f1('t1') + ' °C']];
    } else if (e === 'c1b') {
      Object.assign(sp, { kind: 'ice', T0: n('t1'), tau: 7, vol0: n('m') / 260, vol1: Math.min(1, (n('m') + n('mg')) / 260), srcT: 0, srcLabel: t('sim_ice') + ' · ' + f1('mg') + ' g · 0 °C' });
      sp.labels.add = t('sim_ice'); sp.info = [['', f1('m') + ' g, ' + f1('t1') + ' °C'], [t('sim_ice'), f1('mg') + ' g, 0 °C']];
    } else if (e === 'c2a') {
      var v0 = n('me') / 520;
      Object.assign(sp, { kind: 'metal', metal: d.metal, T0: n('Te'), vol0: v0, vol1: Math.min(1, v0 + 0.04), srcLabel: d.metal + ' · ' + f1('mm') + ' g · ' + f1('Tm') + ' °C' });
      sp.labels.add = d.metal; sp.info = [['', f1('me') + ' g, ' + f1('Te') + ' °C'], [d.metal, f1('mm') + ' g, ' + f1('Tm') + ' °C']];
    } else {
      Object.assign(sp, { kind: 'pour', T0: n('Ta'), vol0: n('mA') / 150, vol1: Math.min(1, (n('mA') + n('mB')) / 150), srcT: n('Tb'), srcLabel: t('sim_base') + ' · ' + f1('mB') + ' g' });
      sp.labels.add = t('sim_base'); sp.info = [[t('sim_acid'), f1('mA') + ' g, ' + f1('Ta') + ' °C'], [t('sim_base'), f1('mB') + ' g, ' + f1('Tb') + ' °C']];
    }
    var vals = [sp.T0, sp.Tf]; if (e === 'c1b') vals.push(0);
    var lo = Math.floor(Math.min.apply(null, vals) - 1.5), hi = Math.ceil(Math.max.apply(null, vals) + 1.5); if (hi - lo < 4) hi = lo + 4;
    sp.lo = lo; sp.hi = hi;
    var cv = [sp.T0, sp.Tf]; if (isFinite(sp.srcT)) cv.push(sp.srcT);
    sp.clo = Math.min.apply(null, cv) - 4; sp.chi = Math.max.apply(null, cv) + 4;
    return sp;
  }
  function loadPreview(e) { var d = workingData(e), m = measureD(e, d); pend[e] = { T: m.T, warn: m.warn, d: d }; sims[e].load(buildSpec(e, d, m)); setMsg(e, t('sim_idle')); }
  function setMsg(e, html, warn) { var el = $('#sm-' + e); if (el) { el.innerHTML = html; el.className = 'simmsg' + (warn ? ' warn' : ''); } }
  function initSims() {
    EXPS.forEach(function (e) {
      var sim = new g.Sim($('#sc-' + e), $('#ch-' + e)); sims[e] = sim; sim.onDone = function () { onDone(e); }; loadPreview(e);
    });
  }
  function syncAll() { $$('[data-exp][data-key]').forEach(function (el) { el.value = S.data[el.dataset.exp][el.dataset.key]; }); }
  function onDone(e) {
    var m = pend[e], msg = esc(t('sim_done', { v: nf(m.T, 1) })), warn = false;
    if (m.warn === 'ice') { msg += ' ' + esc(t('sim_warn_ice')); warn = true; }
    else if (S.settings.autorec) { S.data[e][TP.MEAS[e]] = m.T.toFixed(1); TP.save(); syncAll(); msg += ' ' + esc(t('sim_recorded')); refreshAll(); }
    else msg += ' <button class="btn sm" data-act="rec" data-exp="' + e + '">' + esc(t('sim_rec_btn')) + '</button>';
    setMsg(e, msg, warn);
  }
  function prepareRun(e) {
    TP.ensureInitial(e); syncAll(); var d = workingData(e), m = measureD(e, d);
    pend[e] = { T: m.T, warn: m.warn, d: d }; sims[e].load(buildSpec(e, d, m)); refreshAll(); setMsg(e, t('sim_running'));
  }

  /* ---------- events ---------- */
  function afterDataChange(e) { refreshAll(); if (sims[e] && !sims[e].running) loadPreview(e); }
  function download() {
    var name = (S.student.name || 'report').replace(/[^\w؀-ۿ-]+/g, '_').slice(0, 40) || 'report';
    var blob = new Blob([R.doc()], { type: 'text/html;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'thermochimie-tp-' + name + '.html'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function init() {
    var app = document.body;
    app.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-act],[data-tab],[data-lang],[data-go]'); if (!b) return;
      var e = b.dataset.exp, a = b.dataset.act;
      if (b.dataset.tab) return show(b.dataset.tab);
      if (b.dataset.go) return show(b.dataset.go);
      if (b.dataset.lang) { S.lang = b.dataset.lang; TP.save(); gbOpen = $('#gb') ? $('#gb').open : false; return render(); }
      if (a === 'run') { var sm = sims[e]; if (!sm.running && (sm.t === 0 || sm.done)) prepareRun(e); else setMsg(e, t('sim_running')); sm.play(); setMsg(e, t('sim_running')); }
      else if (a === 'pause') sims[e].pause();
      else if (a === 'reset') { sims[e].pause(); loadPreview(e); }
      else if (a === 'fill') { TP.autofill(e); syncAll(); afterDataChange(e); updateGb(); }
      else if (a === 'clear') { TP.clearExp(e); syncAll(); afterDataChange(e); }
      else if (a === 'fillall') { EXPS.forEach(function (x) { TP.autofill(x); }); syncAll(); updateGb(); refreshAll(); EXPS.forEach(function (x) { if (!sims[x].running) loadPreview(x); }); }
      else if (a === 'clearall') { EXPS.forEach(TP.clearExp); syncAll(); refreshAll(); EXPS.forEach(function (x) { loadPreview(x); }); }
      else if (a === 'rec') { S.data[e][TP.MEAS[e]] = pend[e].T.toFixed(1); TP.save(); syncAll(); refreshAll(); setMsg(e, esc(t('sim_recorded'))); }
      else if (a === 'print') { show('report'); refreshReport(); setTimeout(function () { g.print(); }, 50); }
      else if (a === 'download') download();
      else if (a === 'refresh') refreshReport();
    });
    app.addEventListener('change', function (ev) {
      var el = ev.target;
      if (el.dataset.act === 'speed') sims[el.dataset.exp].speed = +el.value;
      else if (el.dataset.exp && el.dataset.key === 'metal') {
        S.data.c2a.metal = el.value; S.data.c2a.ref = String(P.REF.metals[el.value]); TP.save(); syncAll(); afterDataChange('c2a');
      } else if (el.dataset.set) {
        var k = el.dataset.set; S.settings[k] = el.type === 'checkbox' ? el.checked : el.value; TP.save();
        if (k === 'ccalMode') { var mi = $('[data-set="ccalManual"]'); if (mi) mi.hidden = el.value !== 'man'; }
        refreshAll(); EXPS.forEach(function (x) { if (!sims[x].running) loadPreview(x); });
      } else if (el.dataset.inc) { S.inc[el.dataset.inc] = el.checked; TP.save(); refreshReport(); }
      else if ('incqa' in el.dataset) { S.incQA = el.checked; TP.save(); refreshReport(); }
    });
    app.addEventListener('input', function (ev) {
      var el = ev.target;
      if (el.dataset.exp && el.dataset.key && el.dataset.key !== 'metal') { S.data[el.dataset.exp][el.dataset.key] = el.value; TP.save(); afterDataChange(el.dataset.exp); }
      else if (el.dataset.set === 'ccalManual') { S.settings.ccalManual = el.value; TP.save(); refreshAll(); }
      else if (el.dataset.st) { S.student[el.dataset.st] = el.value; TP.save(); refreshReport(); }
      else if ('notes' in el.dataset) { S.notes = el.value; TP.save(); refreshReport(); }
    });
    g.addEventListener('hashchange', function () { show((location.hash || '').slice(1)); });
    current = (location.hash || '').slice(1) || 'guide';
    render();
  }
  function updateGb() {
    var s = $('[data-set="ccalMode"]'); if (s) { s.value = S.settings.ccalMode; var mi = $('[data-set="ccalManual"]'); if (mi) mi.hidden = s.value !== 'man'; }
    refreshAll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
