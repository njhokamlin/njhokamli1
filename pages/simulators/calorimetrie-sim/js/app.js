/* app.js — الواجهة، المحاكاة المتحركة، التقرير */
(function () {
  'use strict';
  const C = window.CONFIG, P = window.PHY, CH = window.CHART;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LANGS = ['ar', 'fr', 'en'], TABS = ['theory', 'e1', 'e2', 'cmp', 'report'];
  const KEY = 'calorimetrie-tp1-v1', num = P.num;
  let S, E1 = {}, E2 = {}, CM = {}, pending = false;
  const sim1 = { running: false, vt: 0, model: null, raf: 0, last: 0, done: false, filled: [] };
  const sim2 = { running: false, vt: 0, model: null, raf: 0, last: 0, done: false, filled: false };

  /* ---------- حالة ---------- */
  function blank() {
    const z = () => ({ v: null, d: null });
    return { lang: C.defaultLang, tab: 'theory', fit: 'free',
      info: { name: '', partner: '', group: '', date: new Date().toISOString().slice(0, 10) },
      e1: { m: z(), Ti: z(), U: z(), I: z(), rows: C.times.map(() => ({ dt: null, T: null, dT: null })) },
      e2: { m1: z(), T1: z(), m2: z(), T2: z(), Tf: z() },
      sim: { mu: C.sim.mu, k: C.sim.loss, noise: C.sim.noise, speed1: C.sim.speed1, speed2: C.sim.speed2, mu0: null, used1: false, used2: false },
      opt: { explain: true, graph: true } };
  }
  function merge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else if (Array.isArray(b[k]) && Array.isArray(a[k])) b[k].forEach((x, i) => { if (a[k][i] && typeof x === 'object') merge(a[k][i], x); else if (i < a[k].length) a[k][i] = x; }); else a[k] = b[k]; } return a; }
  function load() { S = blank(); try { const j = localStorage.getItem(KEY); if (j) merge(S, JSON.parse(j)); } catch (e) {} if (!LANGS.includes(S.lang)) S.lang = C.defaultLang; if (!TABS.includes(S.tab)) S.tab = 'theory'; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  const getP = p => p.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
  function setP(p, v) { const a = p.split('.'), l = a.pop(); a.reduce((o, k) => o[k], S)[l] = v; }
  function parseNum(v) { const s = String(v).trim().replace(',', '.'); if (s === '' || s === '-' || s === '.') return null; const x = Number(s); return isFinite(x) ? x : null; }

  /* ---------- لغة وتنسيق ---------- */
  const L = () => window.I18N[S.lang];
  const t = (k, ...a) => { const v = L()[k] ?? window.I18N.fr[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
  const dec = s => (L().dec === ',' ? String(s).replace('.', ',') : String(s));
  const sg = (x, k = 4) => (isFinite(x) ? dec(String(Number(x.toPrecision(k)))) : '—');
  function pm(v, d) {
    if (!isFinite(v)) return { t: '—' };
    if (!(d > 0)) return { t: sg(v, 4), v: sg(v, 4), d: '0' };
    const e = Math.floor(Math.log10(d)), lead = d / Math.pow(10, e), p = Math.pow(10, lead < 2 ? e - 1 : e);
    const dr = Math.ceil(d / p - 1e-9) * p, nd = Math.max(0, -Math.round(Math.log10(p)));
    const vs = dec(v.toFixed(nd)), ds = dec(dr.toFixed(nd));
    return { t: `(${vs} ± ${ds})`, v: vs, d: ds };
  }
  const rawPM = o => (o && num(o.v) ? dec(o.v) + (num(o.d) && o.d > 0 ? ' ± ' + dec(o.d) : '') : '—');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- مساعدات HTML/رياضيات ---------- */
  const sb = (a, b) => `${a}<sub>${b}</sub>`;
  const frac = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
  const eq = (h, tag) => `<div class="eq math">${h}${tag ? `<span class="tag">${tag}</span>` : ''}</div>`;
  const ans = (q, body) => `<div class="ans"><b class="q">${q}</b>${body}</div>`;
  const note = (k, txt) => `<div class="note ${k}">${txt}</div>`;
  const kpi = (l, v, big) => `<div class="kpi${big ? ' big' : ''}"><small>${l}</small><b>${v}</b></div>`;
  const ce = sb('c', 'e'), Tf = sb('T', 'f'), Ti = sb('T', 'i');
  const missTxt = l => l.map(k => ({ pts: t('miss_pts'), slope: t('miss_slope'), range: t('miss_range') }[k] || k)).join(', ');
  const mmss = s => { s = Math.round(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- ألوان من CSS ---------- */
  let probe;
  function cssColor(name) { if (!probe) { probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe); } probe.style.color = `var(${name})`; return getComputedStyle(probe).color; }
  function rgbOf(name) { const m = cssColor(name).match(/[\d.]+/g).map(Number); return m[0] <= 1 && m[1] <= 1 && m[2] <= 1 && /color\(/.test(cssColor(name)) ? m.slice(0, 3).map(x => x * 255) : m.slice(0, 3); }
  const mix = (a, b, f) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * f)).join(',')})`;
  function palette(paper) {
    const n = paper ? '--paper-chart-' : '--chart-', o = {};
    ['bg', 'grid', 'axis', 'text', 'point', 'fit', 'err', 'mark', 'a', 'b'].forEach(k => { o[k] = cssColor(n + k); });
    o.font = getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'sans-serif';
    o.dec = L().dec; o.dir = L().dir; return o;
  }

  /* ---------- حقول ---------- */
  function fld(path, sym, desc, unit, ph) {
    return `<div class="fld"><div class="fl"><b class="sym">${sym}</b><span>${desc}</span></div><div class="vu"><input type="text" inputmode="decimal" data-p="${path}.v" placeholder="${ph[0]}" aria-label="${esc(desc)}"><i>±</i><input type="text" inputmode="decimal" data-p="${path}.d" placeholder="${ph[1]}"><em>${unit}</em></div></div>`;
  }
  const dm = C.demo;
  function simSettings(speedKey, speeds) {
    return `<details><summary>${t('sim_settings')}</summary><div class="simset">
      <label>${t('sim_mu')}<input type="text" inputmode="decimal" data-p="sim.mu"></label>
      ${speedKey === 'speed1' ? `<label>${t('sim_loss')}<input type="text" inputmode="decimal" data-p="sim.k"></label>` : ''}
      <label>${t('sim_noise')}<input type="text" inputmode="decimal" data-p="sim.noise"></label>
      <label>${t('speed')}<select data-p="sim.${speedKey}">${speeds.map(s => `<option value="${s}">×${s}</option>`).join('')}</select></label>
    </div><p class="hint">${t('sim_hint')}</p></details>`;
  }

  /* ---------- مشهد المسعر SVG ---------- */
  function sceneHTML(id, kind) {
    return `<svg id="${id}" class="sceneSvg" viewBox="0 0 340 290" role="img" aria-label="calorimeter">
<defs><clipPath id="${id}c"><rect x="80" y="100" width="160" height="148" rx="4"/></clipPath></defs>
<rect class="s-jacket" x="58" y="76" width="204" height="190" rx="14"/>
<rect class="s-vessel" x="76" y="92" width="168" height="160" rx="8"/>
<g clip-path="url(#${id}c)"><rect class="s-water" x="80" y="150" width="160" height="100"/></g>
${kind === 1 ? '<path class="s-heater" d="M112 72 V228 Q112 240 120 240 Q128 240 128 228 V72"/>' : ''}
<line class="s-rod" style="stroke:var(--info)" x1="168" y1="60" x2="168" y2="226"/><circle cx="168" cy="228" r="5" style="fill:var(--info)"/>
<line class="s-rod" x1="212" y1="50" x2="212" y2="224"/><ellipse class="s-paddle" cx="212" cy="226" rx="17" ry="4"/>
<rect class="s-lid" x="54" y="68" width="212" height="9" rx="3"/>
<rect class="s-disp" x="6" y="6" width="150" height="48" rx="8"/>
<text class="s-lbl" x="14" y="22">t</text><text class="s-txt" id="${id}t" x="30" y="23" style="font-size:12px">00:00</text>
<text class="s-lbl" x="14" y="46">T</text><text class="s-txt" id="${id}T" x="30" y="46">--.- °C</text>
<rect class="s-disp" x="164" y="6" width="124" height="48" rx="8"/><text class="s-txt" id="${id}P" x="174" y="36" style="font-size:13px"></text>
<rect class="s-tube" x="300" y="64" width="14" height="190" rx="7"/><rect class="s-hg" id="${id}hg" x="304" y="244" width="6" height="0"/>
<circle class="s-hg" cx="307" cy="254" r="11"/>
<text class="s-lbl" x="320" y="72">100</text><text class="s-lbl" x="320" y="248">0</text>
${kind === 2 ? `<g class="s-pour" id="${id}pour"><g transform="rotate(-40 40 112)"><path class="s-beaker" d="M22 92 H58 V136 Q58 142 52 142 H28 Q22 142 22 136Z"/></g><line class="s-stream" x1="78" y1="104" x2="78" y2="150"/><line class="s-stream" x1="78" y1="104" x2="100" y2="104" style="stroke-dasharray:none"/></g>` : ''}
</svg>`;
  }
  let COL = null;
  function setScene(id, o) {
    const svg = document.getElementById(id); if (!svg) return;
    if (!COL) COL = { cold: rgbOf('--cold'), hot: rgbOf('--hot') };
    const f = Math.max(0, Math.min(1, (o.T - 12) / 63)), w = $('.s-water', svg), lv = o.lvl || 0;
    w.style.fill = mix(COL.cold, COL.hot, f); w.style.opacity = .85;
    w.setAttribute('y', 150 - lv * 22); w.setAttribute('height', 100 + lv * 22);
    const h = 178 * Math.max(0, Math.min(1, o.T / 100)), hg = $('#' + id + 'hg', svg); hg.setAttribute('y', 244 - h); hg.setAttribute('height', h);
    $('#' + id + 'T', svg).textContent = (num(o.T) ? o.T.toFixed(1) : '--.-') + ' °C';
    $('#' + id + 't', svg).textContent = mmss(o.t || 0);
    $('#' + id + 'P', svg).textContent = o.txt || '';
    const hz = $('.s-heater', svg); if (hz) { hz.style.stroke = o.pw ? 'var(--hot)' : 'var(--text-muted)'; hz.style.filter = o.pw ? 'drop-shadow(0 0 6px var(--hot))' : 'none'; }
    svg.classList.toggle('stir', !!o.stir);
    const pr = $('#' + id + 'pour', svg); if (pr) pr.classList.toggle('on', !!o.pour);
  }

  /* ---------- بناء اللوحات ---------- */
  const eqs = {
    princ: eq(`${sb('Q', 1)} + ${sb('Q', 2)} = 0`, '(1.1)'),
    diff: eq(`δQ = m·${sb('c', 'p')}·dT &nbsp;⇒&nbsp; Q = m·c·(${Tf} − ${Ti})`, '(1.4)'),
    mu: eq(`${sb('Q', 'cal')} = μ·${ce}·(${sb('T', 2)} − ${sb('T', 1)})`, '(1.5)'),
    el: eq(`(m + μ)·${ce}·(${Tf} − ${Ti}) = U·I·t`, '(1.11)') + eq(`μ = ${frac(`U·I·t`, `${ce}·(${Tf} − ${Ti})`)} − m`),
    el2: eq(`a = ${frac('U·I', `(m + μ)·${ce}`)} &nbsp;⇒&nbsp; μ = ${frac('U·I', `a·${ce}`)} − m`),
    mx: eq(`μ·${ce}(${Tf}−${sb('T', 1)}) + ${sb('m', 1)}${ce}(${Tf}−${sb('T', 1)}) + ${sb('m', 2)}${ce}(${Tf}−${sb('T', 2)}) = 0`, '(1.14)') + eq(`μ = ${frac(`${sb('m', 2)}(${sb('T', 2)} − ${Tf})`, `${Tf} − ${sb('T', 1)}`)} − ${sb('m', 1)}`)
  };
  const ol = a => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`;

  function buildTheory() {
    return `<div class="grid2"><div class="stack">
      <section class="card"><h3>${t('th_goal')}</h3><p>${t('th_goal_p')}</p></section>
      <section class="card"><h3>${t('th_princ_h')}</h3><p>${t('th_princ')}</p>${eqs.princ}
        <h4>${t('th_diff_h')}</h4><p>${t('th_diff')}</p>${eqs.diff}
        <h4>${t('th_mu_h')}</h4><p>${t('th_mu')}</p>${eqs.mu}</section>
      <section class="card"><h3>${t('th_mat_h')}</h3><div class="chips">${t('th_mat').map(x => `<span class="chip">${x}</span>`).join('')}</div></section>
    </div><div class="stack">
      <section class="card"><h3>${t('th_el_h')}</h3><p>${t('th_el')}</p>${eqs.el}<p>${t('th_el2')}</p>${eqs.el2}${note('warn', t('th_rem'))}</section>
      <section class="card"><h3>${t('th_mx_h')}</h3><p>${t('th_mx')}</p>${eqs.mx}</section>
      <section class="card"><h3>${t('th_proto_h')}</h3>
        <details><summary>${t('p1_h')}</summary>${ol(t('p1'))}</details>
        <details><summary>${t('p2_h')}</summary>${ol(t('p2'))}</details></section>
    </div></div>`;
  }

  function buildE1() {
    const T = C.times, row = (lab, key) => `<tr><th class="rh">${lab}</th>${T.map((_, i) => `<td><input type="text" inputmode="decimal" data-p="e1.rows.${i}.${key}"></td>`).join('')}</tr>`;
    return `<div class="grid2">
      <section class="card"><h3>${t('meas')}</h3><div class="fields">
        ${fld('e1.m', 'm', t('lbl_m'), 'g', dm.e1.m)}${fld('e1.Ti', sb('T', 'i'), t('lbl_Ti'), '°C', dm.e1.Ti)}
        ${fld('e1.U', 'U', t('lbl_U'), 'V', dm.e1.U)}${fld('e1.I', 'I', t('lbl_I'), 'A', dm.e1.I)}</div>
        <p class="hint">${t('unc_hint')}</p></section>
      <section class="card"><h3>${t('virtual')}</h3><div class="scene">${sceneHTML('sc1', 1)}</div>
        <div class="progress"><i id="e1prog"></i></div>
        <div class="ctrl"><button class="btn primary" id="e1run"></button><button class="btn" id="e1inst">${t('instant')}</button><button class="btn danger" id="e1reset">${t('reset')}</button></div>
        ${simSettings('speed1', C.sim.speeds1)}</section></div>
      <section class="card" style="margin-bottom:var(--gap)"><h3>${t('table')}</h3><div class="tblwrap"><table class="dt"><thead><tr><th class="rh">${t('col_t')}</th>${T.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>
        ${row('Δt (min)', 'dt')}${row('T (°C)', 'T')}${row('ΔT (°C)', 'dT')}
        <tr><th class="rh">T − Tᵢ (°C)</th>${T.map((_, i) => `<td class="calc" id="e1y${i}">—</td>`).join('')}</tr></tbody></table></div></section>
      <div class="grid2"><section class="card"><h3>${t('graph')}</h3>
        <div class="chartrow"><span>${t('fit')}</span><select data-p="fit" data-t="text"><option value="free">${t('fit_free')}</option><option value="origin">${t('fit_origin')}</option></select></div>
        <canvas class="chart" id="e1chart"></canvas></section>
      <section class="card"><h3>${t('results')}</h3><div id="e1out"></div></section></div>`;
  }

  function buildE2() {
    return `<div class="grid2">
      <section class="card"><h3>${t('meas')}</h3><div class="fields">
        ${fld('e2.m1', sb('m', 1), t('lbl_m1'), 'g', dm.e2.m1)}${fld('e2.T1', sb('T', 1), t('lbl_T1'), '°C', dm.e2.T1)}
        ${fld('e2.m2', sb('m', 2), t('lbl_m2'), 'g', dm.e2.m2)}${fld('e2.T2', sb('T', 2), t('lbl_T2'), '°C', dm.e2.T2)}
        ${fld('e2.Tf', Tf, t('lbl_Tf'), '°C', ['—', dm.e2.Tf[1]])}</div><p class="hint">${t('unc_hint')}</p></section>
      <section class="card"><h3>${t('virtual')}</h3><div class="scene">${sceneHTML('sc2', 2)}</div>
        <div class="progress"><i id="e2prog"></i></div>
        <div class="ctrl"><button class="btn primary" id="e2run"></button><button class="btn" id="e2inst">${t('instant')}</button><button class="btn danger" id="e2reset">${t('reset')}</button></div>
        ${simSettings('speed2', C.sim.speeds2)}</section></div>
      <div class="grid2"><section class="card"><h3>${t('curve2')}</h3><canvas class="chart" id="e2curve"></canvas></section>
      <section class="card"><h3>${t('Qlbl')}</h3><canvas class="chart" id="e2bal"></canvas></section></div>
      <section class="card"><h3>${t('results')}</h3><div id="e2out"></div></section>`;
  }

  const buildCmp = () => `<section class="card"><h3>${t('cmp_title')}</h3><div id="cmpOut"></div><canvas class="chart" id="cmpchart" style="margin-top:12px"></canvas></section>`;

  function buildReport() {
    const ci = (p, l, type) => `<label class="fld"><div class="fl"><span>${l}</span></div><input type="${type || 'text'}" data-p="info.${p}" data-t="text"></label>`;
    return `<section class="card rtools-card"><h3>${t('r_opts')}</h3><div class="rtools">
      ${ci('name', t('r_name'))}${ci('partner', t('r_partner'))}${ci('group', t('r_group'))}${ci('date', t('r_date'), 'date')}</div>
      <div class="ctrl"><label class="chk"><input type="checkbox" data-p="opt.explain">${t('o_expl')}</label><label class="chk"><input type="checkbox" data-p="opt.graph">${t('o_graph')}</label></div>
      <div class="ctrl"><button class="btn primary" id="bPrint">${t('b_print')}</button><button class="btn" id="bHtml">${t('b_html')}</button><button class="btn" id="bJson">${t('b_json')}</button>
        <button class="btn" id="bImp">${t('b_import')}</button><input type="file" id="fImp" accept=".json,application/json" hidden><button class="btn danger" id="bResetAll">${t('b_resetall')}</button></div></section>
      <div class="paperwrap"><div id="reportBox"></div></div>`;
  }

  /* ---------- نتائج التجربة 1 ---------- */
  function e1Answers(r) {
    const w = []; let h = '';
    const { A, B, reg } = r, m = r.m;
    h += ans(t('q1'), `<p>${t('a1', { lin: r.linear, r2: sg(reg.r2, 4), P: sg(r.P, 3) })}</p>`);
    h += ans(t('q2'), `<p>${t('a2', { n: r.pts.length, mode: t(S.fit === 'free' ? 'fit_free' : 'fit_origin') })}</p>`);
    h += ans(t('q3'), `<p>${t('a3')}</p>` + eq(`a = ${frac(`${sb('T', 'B')} − ${sb('T', 'A')}`, `${sb('t', 'B')} − ${sb('t', 'A')}`)} = ${frac(`${sg(B.y)} − ${sg(A.y)}`, `${sg(B.x)} − ${sg(A.x)}`)} = ${sg(r.a)} K/min = ${sg(r.as, 4)} K/s`) +
      `<p class="muted math">A (${sg(A.x)} ; ${sg(A.y)}) · B (${sg(B.x)} ; ${sg(B.y)})</p>`);
    const p = pm(r.mu, r.dmu);
    h += ans(t('q4'), `<p>${t('a4')}</p>` +
      eq(`μ = ${frac('U·I', `a·${ce}`)} − m = ${frac(`${sg(r.U)} × ${sg(r.I)}`, `${sg(r.as, 4)} × ${dec(C.ce)}`)} − ${sg(m)} = ${sg(r.mu)} g`) +
      `<p>${t('uncert')} :</p>` + eq(`Δμ = (μ+m)·(${frac('ΔU', 'U')} + ${frac('ΔI', 'I')} + ${frac('Δa', 'a')}) + Δm = ${sg(r.mu + m)} × (${sg(r.dU)}/${sg(r.U)} + ${sg(r.dI)}/${sg(r.I)} + ${sg(r.da)}/${sg(r.a)}) + ${sg(r.dm)} = ${sg(r.dmu, 3)} g`) +
      `<div class="res math">${sb('μ', 'el')} = <span class="box">${p.t} g</span></div>` +
      (r.muD != null ? `<p class="muted">${t('check')} : μ′ = ${frac('U·I·t', `${ce}·(${Tf}−${Ti})`)} − m = ${sg(r.muD)} g</p>` : ''));
    if (!(r.dU > 0 && r.dI > 0 && r.dm > 0)) w.push(note('warn', t('w_unc')));
    if (!r.linear) w.push(note('warn', t('w_nonlin', sg(reg.r2, 4))));
    if (r.mu < 0) w.push(note('err', t('w_neg'))); else if (r.mu > C.limits.muMax) w.push(note('warn', t('w_big')));
    return h + w.join('');
  }
  function e2Answers(r) {
    const w = [], T = sb('T', 1), T2 = sb('T', 2), m1 = sb('m', 1), m2 = sb('m', 2);
    let h = '';
    h += ans(t('q5'), `<p>${t('a5')}</p>` + eq(`${sb('Q', 1)} = ${m2}·${ce}·(${Tf} − ${T2}) = ${sg(r.m2)} × ${dec(C.ce)} × (${sg(r.Tf)} − ${sg(r.T2)}) = ${sg(r.Q1)} J`));
    h += ans(t('q6'), `<p>${t('a6')}</p>` + eq(`${sb('Q', 2)} = (${m1} + μ)·${ce}·(${Tf} − ${T}) = (${sg(r.m1)} + ${sg(r.mu)}) × ${dec(C.ce)} × (${sg(r.Tf)} − ${sg(r.T1)}) = ${sg(r.Q2)} J`));
    const p = pm(r.mu, r.dmu);
    h += ans(t('q7'), `<p>${t('a7')}</p>` + eq(`${sb('Q', 1)} + ${sb('Q', 2)} = 0 &nbsp;⇒&nbsp; μ = ${frac(`${m2}(${T2} − ${Tf})`, `${Tf} − ${T}`)} − ${m1} = ${frac(`${sg(r.m2)} × (${sg(r.T2)} − ${sg(r.Tf)})`, `${sg(r.Tf)} − ${sg(r.T1)}`)} − ${sg(r.m1)} = ${sg(r.mu)} g`) +
      `<p>${t('uncert')} :</p>` + eq(`Δμ = Δ${m1} + (μ+${m1})·[${frac(`Δ${m2}`, m2)} + ${frac(`Δ${T2}+Δ${Tf}`, `${T2}−${Tf}`)} + ${frac(`Δ${Tf}+Δ${T}`, `${Tf}−${T}`)}] = ${sg(r.dmu, 3)} g`) +
      `<div class="res math">${sb('μ', 'mix')} = <span class="box">${p.t} g</span></div>`);
    if (!(r.dm1 > 0 && r.dm2 > 0 && r.dT1 > 0 && r.dT2 > 0 && r.dTf > 0)) w.push(note('warn', t('w_unc')));
    if (r.T2 < C.limits.T2range[0] || r.T2 > C.limits.T2range[1]) w.push(note('warn', t('w_T2')));
    if (r.Tf - r.T1 < C.limits.minDeltaMix) w.push(note('warn', t('w_small', sg(r.Tf - r.T1, 3))));
    if (r.mu < 0) w.push(note('err', t('w_neg'))); else if (r.mu > C.limits.muMax) w.push(note('warn', t('w_big')));
    return h + w.join('');
  }
  function cmpHTML() {
    if (!CM.ok) return '';
    const p1 = pm(E1.mu, E1.dmu), p2 = pm(E2.mu, E2.dmu), o = { diff: sg(CM.diff, 3), sum: sg(CM.sumD, 3) };
    let h = `<div class="kpis">${kpi(t('k_el'), p1.t + ' g')}${kpi(t('k_mi'), p2.t + ' g')}${kpi(t('k_gap'), sg(CM.rel, 3) + ' %', true)}${(S.sim.used1 || S.sim.used2) && num(S.sim.mu0) ? kpi(t('k_ref'), sg(S.sim.mu0) + ' g') : ''}</div>`;
    h += note(CM.compat ? 'ok' : 'warn', t(CM.compat ? 'v_ok' : 'v_ko', o));
    h += `<p>${t('prec', sg(CM.p1, 3), sg(CM.p2, 3))}</p><h4>${t('c_h')}</h4><ul class="clean">${t('c_src').map(x => `<li>${x}</li>`).join('')}</ul><p>${t('better')}</p>`;
    return h;
  }

  /* ---------- رسم ---------- */
  function e1Cfg(r, pal) {
    return { pts: r.pts || [], fit: r.ok ? { a: r.reg.a, b: r.reg.b } : null, xLabel: 't (min)', yLabel: 'T − Tᵢ (°C)',
      marks: r.ok ? [{ x: r.A.x, y: r.A.y, label: 'A', color: pal.a }, { x: r.B.x, y: r.B.y, label: 'B', color: pal.b }] : [], empty: r.ok ? '' : t('need', missTxt(r.miss || [])) };
  }
  function e2CurveCfg(pal) {
    const m = sim2.model, e = S.e2; if (!m || !num(e.T1.v)) return { empty: t('no_curve'), poly: [], xLabel: t('ax_time_s'), yLabel: 'T (°C)' };
    const poly = []; for (let s = 0; s <= Math.min(180, Math.floor(sim2.vt)); s += 2) poly.push({ x: s, y: m.T[s] });
    const hl = [{ y: e.T1.v, label: 'T₁', color: pal.b }]; if (num(e.T2.v)) hl.push({ y: e.T2.v, label: 'T₂', color: pal.a });
    if (sim2.filled && num(e.Tf.v)) hl.push({ y: e.Tf.v, label: 'T_f', color: pal.mark });
    return { poly, hlines: hl, xmax: 180, ymin: Math.floor(e.T1.v - 2), xLabel: t('ax_time_s'), yLabel: 'T (°C)' };
  }
  const balCfg = r => ({ hot: r.Q1, cold: r.Qc, cal: r.Qk, l1: t('l_hot'), l2: t('l_cold'), lb: t('l_cold1'), lc: t('l_cal') });
  const cmpCfg = (pal) => ({ items: [{ v: E1.mu, d: E1.dmu, label: 'μ ' + t('k_el').replace('μ ', ''), color: pal.point }, { v: E2.mu, d: E2.dmu, label: 'μ ' + t('k_mi').replace('μ ', ''), color: pal.fit }], ref: (S.sim.used1 || S.sim.used2) && num(S.sim.mu0) ? S.sim.mu0 : null });
  function redraw() {
    const pal = palette(false), vis = id => { const c = $(id); return c && c.clientWidth ? c : null; };
    let c = vis('#e1chart'); if (c) CH.line(c, e1Cfg(E1, pal), pal);
    c = vis('#e2curve'); if (c) CH.line(c, e2CurveCfg(pal), pal);
    c = vis('#e2bal'); if (c) { if (E2.ok) { c.style.display = ''; CH.balance(c, balCfg(E2), pal); } else { const g = c.getContext('2d'); c.height = 1; c.style.display = 'none'; } }
    c = vis('#cmpchart'); if (c) { if (CM.ok) { c.style.display = ''; CH.compare(c, cmpCfg(pal), pal); } else c.style.display = 'none'; }
  }

  /* ---------- تحديث ---------- */
  function renderOut() {
    $$('[id^=e1y]').forEach((el, i) => { const r = S.e1.rows[i], Tin = E1.Ti != null ? E1.Ti : null; el.textContent = num(r.T) && Tin != null ? sg(r.T - Tin, 4) : (i === 0 && Tin != null ? '0' : '—'); });
    const o1 = $('#e1out'); if (o1) o1.innerHTML = E1.ok ? e1Answers(E1) : note('info', t('need', missTxt(E1.miss || [])));
    const o2 = $('#e2out'); if (o2) o2.innerHTML = E2.ok ? e2Answers(E2) : note('info', t('need', missTxt(E2.miss || [])));
    const oc = $('#cmpOut'); if (oc) oc.innerHTML = CM.ok ? cmpHTML() : note('info', t('cmp_need')) + (E1.ok || E2.ok ? `<div class="kpis">${E1.ok ? kpi(t('k_el'), pm(E1.mu, E1.dmu).t + ' g') : ''}${E2.ok ? kpi(t('k_mi'), pm(E2.mu, E2.dmu).t + ' g') : ''}</div>` : '');
  }
  function update() {
    E1 = P.e1(S); E2 = P.e2(S); CM = P.cmp(E1, E2);
    renderOut(); redraw(); if (S.tab === 'report') renderReport(); save();
  }
  function schedule() { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; update(); }); }
  function syncInputs() {
    $$('[data-p]').forEach(el => {
      if (el === document.activeElement) return;
      const v = getP(el.dataset.p);
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v == null ? '' : String(v);
    });
  }

  /* ---------- محاكاة التجربة 1 ---------- */
  function e1Ensure() {
    const D = dm.e1, e = S.e1;
    ['m', 'Ti', 'U', 'I'].forEach(k => { if (!num(e[k].v)) e[k].v = D[k][0]; if (!num(e[k].d)) e[k].d = D[k][1]; });
    e.rows.forEach(r => { if (!num(r.dt)) r.dt = D.dt; if (!num(r.dT)) r.dT = D.dT; });
    if (!num(S.sim.mu)) S.sim.mu = C.sim.mu; if (!num(S.sim.k)) S.sim.k = C.sim.loss; if (!num(S.sim.noise)) S.sim.noise = C.sim.noise;
  }
  function e1Model() { const e = S.e1; return P.simE1({ m: e.m.v, U: e.U.v, I: e.I.v, Ti: e.Ti.v, mu: S.sim.mu, k: S.sim.k, noise: S.sim.noise }); }
  function e1Scene() {
    const e = S.e1, m = sim1.model, Tin = num(e.Ti.v) ? e.Ti.v : 20; let T = Tin;
    if (m) { const i = Math.min(600, Math.floor(sim1.vt)), f = sim1.vt - i; T = m.T[i] + (m.T[Math.min(600, i + 1)] - m.T[i]) * f; }
    const Pw = (e.U.v || 0) * (e.I.v || 0);
    setScene('sc1', { T, t: sim1.vt, pw: sim1.running ? Pw : 0, stir: sim1.running, txt: 'P ' + (Pw ? Pw.toFixed(1) : '--') + ' W' });
    const pg = $('#e1prog'); if (pg) pg.style.width = (sim1.vt / 6) + '%';
    const b = $('#e1run'); if (b) b.textContent = sim1.running ? t('pause') : (sim1.vt > 0 && !sim1.done ? t('resume') : t('run'));
  }
  function e1Stop() { sim1.running = false; cancelAnimationFrame(sim1.raf); }
  function e1Begin() {
    e1Stop(); e1Ensure(); S.e1.rows.forEach(r => { r.T = null; });
    sim1.model = e1Model(); sim1.vt = 0; sim1.done = false; sim1.filled = C.times.map(() => false);
    S.sim.used1 = true; S.sim.mu0 = S.sim.mu;
  }
  function e1Tick(ts) {
    if (!sim1.running) return;
    const dt = Math.min(0.1, (ts - sim1.last) / 1000); sim1.last = ts;
    sim1.vt = Math.min(600, sim1.vt + dt * (S.sim.speed1 || 120));
    let ch = false;
    C.times.forEach((tm, i) => { if (!sim1.filled[i] && sim1.vt >= tm * 60) { sim1.filled[i] = true; S.e1.rows[i].T = sim1.model.read[i]; ch = true; } });
    if (sim1.vt >= 600) { sim1.running = false; sim1.done = true; ch = true; }
    e1Scene(); if (ch) { syncInputs(); update(); }
    if (sim1.running) sim1.raf = requestAnimationFrame(e1Tick);
  }
  function e1Run() {
    if (sim1.running) { e1Stop(); e1Scene(); return; }
    if (sim1.done || !sim1.model || sim1.vt === 0) { e1Begin(); syncInputs(); update(); }
    sim1.running = true; sim1.last = performance.now(); sim1.raf = requestAnimationFrame(e1Tick); e1Scene();
  }
  function e1Instant() { e1Begin(); sim1.model.read.forEach((v, i) => { S.e1.rows[i].T = v; sim1.filled[i] = true; }); sim1.vt = 600; sim1.done = true; syncInputs(); update(); e1Scene(); }
  function e1Reset() {
    e1Stop(); sim1.model = null; sim1.vt = 0; sim1.done = false; S.sim.used1 = false;
    const z = () => ({ v: null, d: null }); Object.assign(S.e1, { m: z(), Ti: z(), U: z(), I: z() }); S.e1.rows.forEach(r => { r.dt = r.T = r.dT = null; });
    syncInputs(); update(); e1Scene();
  }

  /* ---------- محاكاة التجربة 2 ---------- */
  function e2Ensure() {
    const D = dm.e2, e = S.e2;
    ['m1', 'T1', 'm2', 'T2'].forEach(k => { if (!num(e[k].v)) e[k].v = D[k][0]; if (!num(e[k].d)) e[k].d = D[k][1]; });
    if (!num(e.Tf.d)) e.Tf.d = D.Tf[1];
    if (!num(S.sim.mu)) S.sim.mu = C.sim.mu; if (!num(S.sim.noise)) S.sim.noise = C.sim.noise;
  }
  function e2Model() { const e = S.e2; return P.simE2({ m1: e.m1.v, T1: e.T1.v, m2: e.m2.v, T2: e.T2.v, mu: S.sim.mu, noise: S.sim.noise }); }
  function e2Scene() {
    const e = S.e2, m = sim2.model, T1 = num(e.T1.v) ? e.T1.v : 20; let T = T1;
    if (m) { const i = Math.min(180, Math.floor(sim2.vt)), f = sim2.vt - i; T = m.T[i] + (m.T[Math.min(180, i + 1)] - m.T[i]) * f; }
    const tp = C.sim.pourAt;
    setScene('sc2', { T, t: sim2.vt, stir: sim2.running && sim2.vt > tp, pour: sim2.running && sim2.vt >= tp && sim2.vt < tp + 6, lvl: m && sim2.vt >= tp + 3 ? 1 : 0, txt: 'T₂ ' + (num(e.T2.v) ? e.T2.v : '--') + ' °C' });
    const pg = $('#e2prog'); if (pg) pg.style.width = (sim2.vt / 1.8) + '%';
    const b = $('#e2run'); if (b) b.textContent = sim2.running ? t('pause') : (sim2.vt > 0 && !sim2.done ? t('resume') : t('run'));
  }
  function e2Stop() { sim2.running = false; cancelAnimationFrame(sim2.raf); }
  function e2Begin() { e2Stop(); e2Ensure(); S.e2.Tf.v = null; sim2.model = e2Model(); sim2.vt = 0; sim2.done = false; sim2.filled = false; S.sim.used2 = true; S.sim.mu0 = S.sim.mu; }
  function e2Tick(ts) {
    if (!sim2.running) return;
    const dt = Math.min(0.1, (ts - sim2.last) / 1000); sim2.last = ts;
    sim2.vt = Math.min(180, sim2.vt + dt * (S.sim.speed2 || 10));
    let ch = false;
    if (!sim2.filled && sim2.vt >= sim2.model.readAt) { sim2.filled = true; S.e2.Tf.v = sim2.model.Tf; ch = true; }
    if (sim2.vt >= 180) { sim2.running = false; sim2.done = true; ch = true; }
    e2Scene(); redraw(); if (ch) { syncInputs(); update(); }
    if (sim2.running) sim2.raf = requestAnimationFrame(e2Tick);
  }
  function e2Run() {
    if (sim2.running) { e2Stop(); e2Scene(); return; }
    if (sim2.done || !sim2.model || sim2.vt === 0) { e2Begin(); syncInputs(); update(); }
    sim2.running = true; sim2.last = performance.now(); sim2.raf = requestAnimationFrame(e2Tick); e2Scene();
  }
  function e2Instant() { e2Begin(); sim2.filled = true; S.e2.Tf.v = sim2.model.Tf; sim2.vt = 180; sim2.done = true; syncInputs(); update(); e2Scene(); }
  function e2Reset() {
    e2Stop(); sim2.model = null; sim2.vt = 0; sim2.done = false; sim2.filled = false; S.sim.used2 = false;
    const z = () => ({ v: null, d: null }); Object.assign(S.e2, { m1: z(), T1: z(), m2: z(), T2: z(), Tf: z() }); syncInputs(); update(); e2Scene();
  }

  /* ---------- التقرير ---------- */
  function tableRep() {
    const T = C.times, map = {}; (E1.pts || []).forEach(p => { map[p.i] = p; });
    const cell = f => T.map((_, i) => `<td>${map[i] ? f(map[i], i) : '—'}</td>`).join('');
    return `<table class="dt"><thead><tr><th class="rh">t (min)</th>${T.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>
      <tr><th class="rh">Δt (min)</th>${cell(p => sg(p.dx, 2))}</tr><tr><th class="rh">T (°C)</th>${cell(p => sg(p.T, 4))}</tr>
      <tr><th class="rh">ΔT (°C)</th>${cell(p => sg(p.dy, 2))}</tr><tr><th class="rh">T − Tᵢ (°C)</th>${cell(p => sg(p.y, 4))}</tr></tbody></table>`;
  }
  function img(fn, cfg, pal, h) { const cv = document.createElement('canvas'); fn(cv, cfg, pal, { w: 760, h, dpr: 1.6 }); return `<img class="fig" alt="" src="${cv.toDataURL('image/png')}">`; }
  function reportHTML() {
    const pal = palette(true), g = S.opt.graph, i = S.info, vals = (arr) => `<div class="vals">${arr.map(([k, o, u]) => `<span>${k} = ${rawPM(o)} ${u}</span>`).join('')}</div>`;
    const e = S.e1, f = S.e2, sub1 = sb('μ', 'el'), sub2 = sb('μ', 'mix');
    let h = `<article class="rp" dir="${L().dir}" lang="${L().code}">
<div class="rp-head"><div class="rp-badge">TP1</div><div><h1>${t('r_title')}</h1><p>${t('r_sub')}</p></div></div>
<table class="id"><tr><td>${t('r_name')}</td><td>${esc(i.name) || '&nbsp;'}</td><td>${t('r_partner')}</td><td>${esc(i.partner) || '&nbsp;'}</td></tr><tr><td>${t('r_group')}</td><td>${esc(i.group) || '&nbsp;'}</td><td>${t('r_date')}</td><td>${esc(i.date)}</td></tr></table>`;
    if (!E1.ok || !E2.ok) h += note('warn', t('r_incomplete'));
    h += `<h2>1. ${t('r_goal_h')}</h2><p>${t('r_goal')}</p>`;
    h += `<h2>2. ${t('r_theory_h')}</h2><p>${t('th_princ')}</p>${eqs.princ}<p>${t('th_mu')}</p>${eqs.mu}<p>${t('th_el')}</p>${eqs.el}<p>${t('th_el2')}</p>${eqs.el2}<p>${t('th_mx')}</p>${eqs.mx}${note('info', t('th_rem'))}`;
    h += `<h2>3. ${t('r_mat_h')}</h2><p>${t('th_mat').join(' · ')}.</p>`;
    h += `<h2>4. ${t('r_e1_h')}</h2><h3>${t('r_proto')}</h3>${ol(t('p1'))}<h3>${t('r_meas')}</h3>`;
    if (S.sim.used1) h += `<p class="muted">${t('r_sim')}</p>`;
    h += vals([['m', e.m, 'g'], [Ti, e.Ti, '°C'], ['U', e.U, 'V'], ['I', e.I, 'A']]) + tableRep();
    if (E1.ok) { if (g) h += img(CH.line, e1Cfg(E1, pal), pal, 430); h += e1Answers(E1); } else h += note('info', t('r_nodata'));
    h += `<h2>5. ${t('r_e2_h')}</h2><h3>${t('r_proto')}</h3>${ol(t('p2'))}<h3>${t('r_meas')}</h3>`;
    if (S.sim.used2) h += `<p class="muted">${t('r_sim')}</p>`;
    h += vals([[sb('m', 1), f.m1, 'g'], [sb('T', 1), f.T1, '°C'], [sb('m', 2), f.m2, 'g'], [sb('T', 2), f.T2, '°C'], [Tf, f.Tf, '°C']]);
    if (E2.ok) {
      if (g) { if (sim2.model && sim2.vt >= C.sim.readAt) h += img(CH.line, e2CurveCfg(pal), pal, 400); h += img(CH.balance, balCfg(E2), pal, 380); }
      h += e2Answers(E2);
    } else h += note('info', t('r_nodata'));
    h += `<h2>6. ${t('r_cmp_h')}</h2>`;
    if (CM.ok) { if (g) h += img(CH.compare, cmpCfg(pal), pal, 250); h += `<h3>${t('q8')}</h3>` + cmpHTML(); } else h += note('info', t('cmp_need'));
    const verdict = CM.ok ? t(CM.compat ? 'v_ok' : 'v_ko', { diff: sg(CM.diff, 3), sum: sg(CM.sumD, 3) }) : '';
    h += `<h2>7. ${t('r_concl_h')}</h2><p>${CM.ok ? t('concl', { m1: pm(E1.mu, E1.dmu).t, m2: pm(E2.mu, E2.dmu).t, verdict }) : t('concl_part')}</p>`;
    if (S.opt.explain) h += `<h2>8. ${t('r_expl_h')}</h2><div class="expl">${t('ex').map(x => `<h3>${x[0]}</h3><p>${x[1]}</p>`).join('')}</div>`;
    return h + '</article>';
  }
  function renderReport() { const b = $('#reportBox'); if (b) b.innerHTML = reportHTML(); }

  function download(name, text, mime) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function exportHTML() {
    const cs = getComputedStyle(document.documentElement), vars = window.RPT_VARS.map(v => `${v}:${cs.getPropertyValue(v).trim()}`).join(';');
    const doc = `<!doctype html><html lang="${L().code}" dir="${L().dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t('r_title'))}</title><style>:root{${vars}}body{margin:0;padding:14px;background:#e8ecef}${window.RPT_CSS}@media print{body{background:#fff;padding:0}@page{size:A4;margin:12mm}}</style></head><body>${reportHTML()}</body></html>`;
    download('rapport-tp1-calorimetrie.html', doc, 'text/html');
  }
  function importJSON(file) {
    const fr = new FileReader();
    fr.onload = () => { try { const o = JSON.parse(fr.result), lang = S.lang, tab = S.tab; S = blank(); merge(S, o); S.lang = lang; S.tab = tab; syncInputs(); update(); } catch (e) { alert('JSON ?'); } };
    fr.readAsText(file);
  }

  /* ---------- تركيب الصفحة ---------- */
  function buildAll() {
    const l = L(); document.documentElement.lang = l.code; document.documentElement.dir = l.dir; document.title = 'ننجحوا كاملين | ' + t('app_title');
    $('#appTitle').textContent = t('app_title'); $('#appSub').textContent = t('app_sub'); $('#accLbl').textContent = t('accent');
    $$('#langSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === S.lang));
    $$('#tabs button').forEach(b => { b.textContent = t('tab_' + b.dataset.tab); b.setAttribute('aria-selected', b.dataset.tab === S.tab); });
    const B = { theory: buildTheory, e1: buildE1, e2: buildE2, cmp: buildCmp, report: buildReport };
    TABS.forEach(k => { const p = $('#panel-' + k); p.innerHTML = B[k](); p.hidden = k !== S.tab; });
    COL = null; syncInputs(); e1Scene(); e2Scene();
  }
  function showTab(k) {
    S.tab = k; $$('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === k)); TABS.forEach(x => { $('#panel-' + x).hidden = x !== k; });
    window.scrollTo({ top: 0 }); update();
  }
  function setLang(l) { S.lang = l; buildAll(); update(); }
  function applyAccent(c) { document.documentElement.style.setProperty('--accent', c); try { localStorage.setItem(KEY + '-accent', c); } catch (e) {} COL = null; update(); }

  function bind() {
    document.addEventListener('input', e => {
      const el = e.target, p = el.dataset && el.dataset.p; if (!p) return;
      if (el.type === 'checkbox') setP(p, el.checked); else if (el.dataset.t === 'text') setP(p, el.value); else setP(p, parseNum(el.value));
      schedule();
    });
    document.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const id = b.id, map = { e1run: e1Run, e1inst: e1Instant, e1reset: e1Reset, e2run: e2Run, e2inst: e2Instant, e2reset: e2Reset,
        bPrint: () => { renderReport(); const old = document.title; document.title = 'rapport-tp1'; window.print(); document.title = old; }, bHtml: exportHTML,
        bJson: () => download('tp1-data.json', JSON.stringify(S, null, 1), 'application/json'), bImp: () => $('#fImp').click(),
        bResetAll: () => { if (confirm(t('confirm_reset'))) { e1Stop(); e2Stop(); const lang = S.lang; S = blank(); S.lang = lang; sim1.model = sim2.model = null; sim1.vt = sim2.vt = 0; buildAll(); update(); } } };
      if (map[id]) return map[id]();
      if (b.dataset.lang) setLang(b.dataset.lang); else if (b.dataset.tab) showTab(b.dataset.tab);
    });
    document.addEventListener('change', e => { if (e.target.id === 'fImp' && e.target.files[0]) importJSON(e.target.files[0]); });
    $('#accPick').addEventListener('input', e => applyAccent(e.target.value));
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(redraw, 120); });
  }

  function init() {
    load();
    let acc = null; try { acc = localStorage.getItem(KEY + '-accent'); } catch (e) {}
    if (acc) document.documentElement.style.setProperty('--accent', acc);
    $('#langSeg').innerHTML = LANGS.map(l => `<button data-lang="${l}" aria-pressed="false">${window.I18N[l].label}</button>`).join('');
    $('#tabs').innerHTML = TABS.map(k => `<button role="tab" data-tab="${k}" aria-selected="false"></button>`).join('');
    const probeAcc = cssColor('--accent').match(/\d+/g); if (probeAcc) $('#accPick').value = '#' + probeAcc.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('');
    bind(); buildAll(); update();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
