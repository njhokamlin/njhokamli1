/* Report builder (printable HTML) + shared HTML snippets for calculations. */
(function (g) {
  'use strict';
  var TP = g.TP, t = TP.t, nf = TP.nf, esc = TP.esc, S = TP.S;
  var FIELD_ORDER = { c1a: ['mf', 'mc', 't1', 't2', 'te'], c1b: ['m', 't1', 'mg', 't2'], c2a: ['metal', 'me', 'mm', 'Te', 'Tm', 'Teq', 'ref'],
                      c2b: ['VA', 'CA', 'VB', 'CB', 'mA', 'mB', 'Ta', 'Tb', 'Teq', 'ref'] };

  var CSS =
    '.m{direction:ltr;unicode-bidi:isolate;font-family:"Cambria Math","STIX Two Math","Times New Roman",serif}' +
    '.rp{font-family:"Segoe UI",Tahoma,"Noto Naskh Arabic",Arial,sans-serif;color:#111;background:#fff;line-height:1.55;font-size:13px}' +
    '.rp-head{text-align:center;border-bottom:2px solid #1f3a5f;padding-bottom:10px;margin-bottom:12px}' +
    '.rp-head .u{font-size:12px;color:#333;line-height:1.45}.rp-head h1{font-size:21px;margin:8px 0 2px;color:#1f3a5f}.rp-head .y{font-size:12px;color:#555}' +
    '.rp-meta{width:100%;border-collapse:collapse;margin:8px 0 14px}.rp-meta td{border:1px solid #bbb;padding:5px 8px}' +
    '.rp-meta td.k{background:#f0f4f9;width:18%;font-weight:600}' +
    '.rp h2{font-size:16px;color:#1f3a5f;border-bottom:1px solid #1f3a5f;margin:20px 0 8px;padding-bottom:3px;break-after:avoid;page-break-after:avoid}' +
    '.rp h3{font-size:13px;margin:11px 0 4px;color:#333;break-after:avoid;page-break-after:avoid}' +
    '.rp table.dt{border-collapse:collapse;width:100%;break-inside:avoid}.rp table.dt th,.rp table.dt td{border:1px solid #bbb;padding:4px 8px;text-align:start}' +
    '.rp table.dt th{background:#f0f4f9}.rp table.dt td.u{width:1%;white-space:nowrap;color:#555}' +
    '.rp ol,.rp ul{margin:4px 0;padding-inline-start:22px}.rp p{margin:4px 0}' +
    '.crow{break-inside:avoid;page-break-inside:avoid;margin:6px 0;padding:6px 10px;border-inline-start:3px solid #1f3a5f;background:#f6f8fb}' +
    '.crow .cl{font-weight:600;font-size:12px;color:#334155}.crow .m{display:block;text-align:left;font-size:14px}.crow .m.sub{color:#555}.crow .m.val{font-weight:700}' +
    '.resbox{margin:8px 0 4px;padding:8px 12px;border:2px solid #1f3a5f;border-radius:6px;display:flex;justify-content:space-between;gap:12px;align-items:center;break-inside:avoid;background:#eef4fb}' +
    '.resbox b{font-size:17px}.refline{font-size:12.5px;margin:3px 0 6px}' +
    '.warn{background:#fff4e0;border:1px solid #e6a23c;color:#7a4b00;padding:5px 9px;border-radius:5px;margin:5px 0;font-size:12px}' +
    '.muted{color:#777;font-style:italic}.qa{break-inside:avoid}.qa .q{font-weight:600;margin-top:6px}.qa .a{margin:1px 0 4px}' +
    '.eq{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;padding:3px 0;border-bottom:1px dotted #d3d9e2}.eq .el{font-size:11.5px;color:#5b6677;min-width:150px}.eq .m{font-size:14px}' +
    '.rp-foot{margin-top:18px;border-top:1px solid #ccc;padding-top:6px;font-size:11px;color:#666;text-align:center}';

  function calcHTML(o) {
    if (!o.ok) return '<p class="muted">' + esc(t('no_data')) + '</p>' + o.warns.map(function (w) { return '<div class="warn">⚠ ' + esc(t(w)) + '</div>'; }).join('');
    var h = '';
    o.rows.forEach(function (r) {
      h += '<div class="crow"><div class="cl">' + esc(t(r[0])) + '</div><div class="m">' + esc(r[1]) + '</div><div class="m sub">= ' + esc(r[2]) + '</div><div class="m val">= ' + esc(r[3]) + '</div></div>';
    });
    o.warns.forEach(function (w) { h += '<div class="warn">⚠ ' + esc(t(w)) + '</div>'; });
    h += '<div class="resbox"><span>' + esc(t(o.head.label)) + '</span><b class="m">' + esc(o.head.val + ' ' + o.head.unit) + '</b></div>';
    if (o.head.refTxt) h += '<div class="refline">' + esc(t('ref_val')) + ' : <span class="m">' + esc(o.head.refTxt) + '</span> &nbsp;·&nbsp; ' + esc(t('ref_dev')) + ' : <b class="m">' + esc(nf(o.head.err, 1)) + ' %</b></div>';
    return h;
  }
  function eqHTML(exp) {
    return TP.EQ[exp].map(function (e) { return '<div class="eq"><span class="el">' + esc(t(e[0])) + '</span><span class="m">' + esc(e[1]) + '</span></div>'; }).join('');
  }
  function dataTable(exp) {
    var d = S.data[exp], rows = '';
    FIELD_ORDER[exp].forEach(function (k) {
      var v = d[k]; if (String(v).trim() === '') v = '—';
      rows += '<tr><td>' + esc(t('f_' + exp + '_' + k)) + '</td><td class="m">' + esc(k === 'metal' ? v : v) + '</td><td class="u">' + esc(k === 'metal' ? '' : (TP.UNITS[exp][k] || '')) + '</td></tr>';
    });
    if (exp !== 'c1a') { var c = TP.ccal(); rows += '<tr><td>C<sub>cal</sub> (' + esc(t(c.src)) + ')</td><td class="m">' + esc(nf(c.v, 2)) + '</td><td class="u">J/K</td></tr>'; }
    return '<table class="dt"><tbody>' + rows + '</tbody></table>';
  }
  function hasData(exp) { var d = S.data[exp]; return TP.INIT[exp].some(function (k) { return String(d[k]).trim() !== ''; }) || String(d[TP.MEAS[exp]]).trim() !== ''; }

  function expSection(exp) {
    var o = TP.compute(exp), h = '<section class="rp-exp"><h2>' + esc(t('ttl_' + exp)) + '</h2>';
    h += '<h3>' + esc(t('h_obj')) + '</h3><p>' + esc(t(exp + '_obj')) + '</p>';
    h += '<h3>' + esc(t('h_steps')) + '</h3><ol>' + t(exp + '_steps').map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    h += '<h3>' + esc(t('h_eq')) + '</h3>' + eqHTML(exp);
    if (!hasData(exp)) return h + '<p class="muted">' + esc(t('r_nodata')) + '</p></section>';
    h += '<h3>' + esc(t('r_data')) + '</h3>' + dataTable(exp);
    h += '<h3>' + esc(t('r_calc')) + '</h3>' + calcHTML(o);
    h += '<h3>' + esc(t('h_errors')) + '</h3><ul>' + t(exp + '_err').map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
    if (S.incQA) {
      h += '<h3>' + esc(t('s_qa')) + '</h3><div class="qa">' + TP.qa(exp).map(function (x, i) { return '<div class="q">' + (i + 1) + '. ' + esc(x.q) + '</div><div class="a">' + x.a + '</div>'; }).join('') + '</div>';
    }
    return h + '</section>';
  }

  function body() {
    var st = S.student, h = '<div class="rp"><div class="rp-head"><div class="u">' + [t('uni1'), t('uni2'), t('uni3'), t('uni4')].map(esc).join('<br>') + '</div>';
    h += '<h1>' + esc(t('tpTitle')) + ' — ' + esc(t('level')) + '</h1><div class="y">' + esc(t('year')) + '</div></div>';
    h += '<table class="rp-meta"><tbody><tr><td class="k">' + esc(t('r_name')) + '</td><td>' + esc(st.name || '') + '</td><td class="k">' + esc(t('r_group')) + '</td><td>' + esc(st.group || '') + '</td></tr>' +
         '<tr><td class="k">' + esc(t('r_date')) + '</td><td>' + esc(st.date || '') + '</td><td class="k">' + esc(t('r_prof')) + '</td><td>' + esc(st.prof || '') + '</td></tr></tbody></table>';
    var inc = TP.EXPS.filter(function (e) { return S.inc[e]; });
    var rows = inc.map(TP.summaryRow).filter(Boolean);
    if (rows.length) {
      h += '<h2>' + esc(t('r_summary')) + '</h2><table class="dt"><thead><tr><th>' + esc(t('r_col_exp')) + '</th><th>' + esc(t('r_col_res')) + '</th><th>' + esc(t('r_col_ref')) + '</th><th>' + esc(t('r_col_err')) + '</th></tr></thead><tbody>' +
           rows.map(function (r) { return '<tr><td>' + esc(r.title) + '</td><td class="m">' + esc(r.res) + '</td><td class="m">' + esc(r.ref) + '</td><td class="m">' + esc(r.err) + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    inc.forEach(function (e) { h += expSection(e); });
    var cc = inc.map(TP.conclusion).filter(Boolean);
    if (cc.length || (S.notes || '').trim()) {
      h += '<h2>' + esc(t('r_conc')) + '</h2>' + cc.map(function (c) { return '<p>' + esc(c) + '</p>'; }).join('');
      if ((S.notes || '').trim()) h += '<h3>' + esc(t('r_obs')) + '</h3><p>' + esc(S.notes).replace(/\n/g, '<br>') + '</p>';
    }
    return h + '<div class="rp-foot">' + esc(t('r_gen')) + '</div></div>';
  }
  function doc() {
    var dir = S.lang === 'ar' ? 'rtl' : 'ltr';
    return '<!DOCTYPE html>\n<html lang="' + S.lang + '" dir="' + dir + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(t('tpTitle')) + ' — ' + esc(S.student.name || '') + '</title><style>' +
      CSS + 'body{margin:0;background:#e9edf2;padding:20px}.rp{max-width:820px;margin:0 auto;background:#fff;padding:26px 32px;box-shadow:0 2px 12px rgba(0,0,0,.15)}' +
      '.noprint{text-align:center;margin-bottom:12px}.noprint button{font:600 14px system-ui,Arial;padding:8px 18px;border-radius:8px;border:1px solid #1f3a5f;background:#1f3a5f;color:#fff;cursor:pointer}' +
      '@page{size:A4;margin:14mm}@media print{body{background:#fff;padding:0}.rp{box-shadow:none;padding:0;max-width:none}.noprint{display:none}}' +
      '</style></head><body><div class="noprint"><button onclick="window.print()">🖨 ' + esc(t('b_print')) + '</button></div>' + body() + '</body></html>';
  }
  TP.report = { css: CSS, body: body, doc: doc, calcHTML: calcHTML, eqHTML: eqHTML };
})(window);
