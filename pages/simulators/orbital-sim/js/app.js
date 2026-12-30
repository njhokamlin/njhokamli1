/* =====================================================================
 * app.js — Interface, état, pipeline de calcul, panneaux d'analyse
 * ===================================================================== */
(function () {
  'use strict';
  const P = Phys, C = Chem, $ = id => document.getElementById(id), t = k => I18N.t(k);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const sup = n => String(n).split('').map(c => SUPD[+c]).join('');

  const PALETTES = { a: ['#3d8bff', '#ff7a3d'], b: ['#19e3ff', '#ff3fd0'], c: ['#3ddc84', '#ff4d4d'], d: ['#ffc94d', '#9b6bff'] };
  const HYB = (() => {
    const s2 = 1 / Math.SQRT2, s3 = 1 / Math.sqrt(3), s6 = 1 / Math.sqrt(6), s23 = Math.sqrt(2 / 3);
    const S_ = c => ({ l: 0, m: 0, c }), X = c => ({ l: 1, m: 1, c }), Y = c => ({ l: 1, m: -1, c }), Zz = c => ({ l: 1, m: 0, c });
    return {
      sp_1: [S_(s2), Zz(s2)], sp_2: [S_(s2), Zz(-s2)],
      sp2_1: [S_(s3), X(s23)], sp2_2: [S_(s3), X(-s6), Y(s2)], sp2_3: [S_(s3), X(-s6), Y(-s2)],
      sp3_1: [S_(.5), X(.5), Y(.5), Zz(.5)], sp3_2: [S_(.5), X(.5), Y(-.5), Zz(-.5)],
      sp3_3: [S_(.5), X(-.5), Y(.5), Zz(-.5)], sp3_4: [S_(.5), X(-.5), Y(-.5), Zz(.5)]
    };
  })();

  /* ------------------------------ État ------------------------------ */
  const S = {
    n: 1, l: 0, m: 0, Z: 1, mass: 0, zeff: false, complex: false, hybrid: 'none',
    second: { on: false, n: 1, l: 0, m: 0, Z: 1, dist: 1.4, axis: 'z', factor: 1 },
    mode: 'polygons', prob: 0.9, logThr: -2, points: 120000, pointSize: 2.2, pointAlpha: 0.28, anim: false,
    res: 96, quality: 1, shell: 1, vol: 3, nodes: false, axes: true, ticks: true, nuclei: true, palette: 'a', theme: 'dark',
    cut: { type: 0, inv: false, a: 0, b: 0, g: 0, x: 0, y: 0, z: 0 },
    unit: 'A', plane: 'xz', slpos: 0, q: 0, strict: true, tab: 'info', shots: [], k: 1, cplx: false
  };
  let R = null, field = null, sampler = null, points = null, pointsStale = true, token = 0, rebuildTimer = null, ana = null;

  /* ------------------------------ Utilitaires ------------------------------ */
  function nf(x, d) {
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a < 1e-3 || a >= 1e7) return x.toExponential(2).replace('e', ' ×10^').replace('+', '');
    return x.toLocaleString(I18N.lang === 'ar' ? 'en' : I18N.lang, { maximumFractionDigits: d === undefined ? 3 : d });
  }
  const unitLabel = () => S.unit === 'A' ? 'Å' : 'a₀';
  const len = a0 => S.unit === 'A' ? a0 * P.A0 : a0;
  const lenS = (a0, d) => nf(len(a0), d === undefined ? 3 : d) + ' ' + unitLabel();
  function nameHTML(n, l, m, cplx) {
    return P.orbitalName(n, l, m, cplx).replace(/_(.+)$/, '<sub>$1</sub>');
  }
  const hybLabel = h => h.replace('_', ' #').replace('sp2', 'sp²').replace('sp3', 'sp³');
  function zeffFor(n, l) {
    const occ = C.atomOccupancy(S.Z, S.strict);
    const z = S.Z - C.slater(occ, n, l);
    return S.Z === 1 ? 1 : Math.max(1, z);
  }
  function clampAll() {
    S.n = clamp(Math.round(S.n) || 1, 1, 7); S.l = clamp(Math.round(S.l) || 0, 0, S.n - 1); S.m = clamp(Math.round(S.m) || 0, -S.l, S.l);
    S.Z = clamp(Math.round(S.Z) || 1, 1, 118);
    const s = S.second;
    s.n = clamp(Math.round(s.n) || 1, 1, 7); s.l = clamp(Math.round(s.l) || 0, 0, s.n - 1); s.m = clamp(Math.round(s.m) || 0, -s.l, s.l);
    s.Z = clamp(Math.round(s.Z) || 1, 1, 118);
  }

  /* ------------------------------ Pipeline de calcul ------------------------------ */
  function buildComps() {
    const k = P.reducedMassFactor(S.mass);
    const Zeff1 = S.zeff ? zeffFor(S.n, S.l) : S.Z, Zp1 = Zeff1 / k;
    const s2 = S.second, cplx = S.complex && S.hybrid === 'none' && !s2.on;
    const half = s2.on ? s2.dist / P.A0 / 2 : 0, ai = { x: 0, y: 1, z: 2 }[s2.axis];
    const pos = sg => { const p = [0, 0, 0]; if (s2.on) p[ai] = sg * half; return p; };
    const list = [];
    if (S.hybrid !== 'none') {
      const n = Math.max(2, S.n);
      for (const h of HYB[S.hybrid]) list.push({ n, l: h.l, m: h.m, Zp: Zp1, coef: h.c, pos: pos(-1), complex: false });
    } else list.push({ n: S.n, l: S.l, m: S.m, Zp: Zp1, coef: 1, pos: pos(-1), complex: cplx });
    if (s2.on) list.push({ n: s2.n, l: s2.l, m: s2.m, Zp: s2.Z / k, coef: s2.factor, pos: pos(+1), complex: false });
    return { list, cplx, k };
  }
  function showBusy(v) { $('busy').classList.toggle('hidden', !v); }
  function showFatal(msg) { const f = $('fatal'); f.innerHTML = '<b>⚠</b><span></span>'; f.lastChild.textContent = msg; f.classList.remove('hidden'); }
  function scheduleRebuild() { clearTimeout(rebuildTimer); rebuildTimer = setTimeout(rebuild, 25); }

  function rebuild() {
    const my = ++token;
    showBusy(true);
    setTimeout(() => {
      if (my !== token) return;
      try {
        clampAll();
        const { list, cplx, k } = buildComps();
        let L = 0;
        for (const c of list) {
          const e = P.radialExtent(c.n, c.l, c.Zp), off = Math.max(Math.abs(c.pos[0]), Math.abs(c.pos[1]), Math.abs(c.pos[2]));
          L = Math.max(L, e + off);
        }
        L = Math.max(L * 1.05, 0.5);
        field = P.computeField(list, S.res, L, cplx);
        S.cplx = cplx; S.k = k;
        R.setField(field);
        sampler = P.makeSampler(field); pointsStale = true;
        const nuc = [list[0].pos]; if (S.second.on) nuc.push(list[list.length - 1].pos);
        R.set({ complex: cplx, nuclei: S.nuclei ? nuc : [] });
        setupThreshold();
        if (S.mode === 'points') regenPoints();
        ana = analysis();
        refreshAll();
        saveHash();
        $('fatal').classList.add('hidden');
      } catch (e) { console.error(e); showFatal(e.message); }
      showBusy(false);
    }, 20);
  }
  function regenPoints() {
    if (!field) return;
    points = P.samplePoints(field, sampler, S.points);
    R.setPoints(points.pos, points.phase, field.L);
    pointsStale = false;
    if (S.anim) R.restartAnim();
    updateHUD(); drawRadial();
  }
  function setupThreshold() {
    const lm = Math.log10(field.maxD), el = $('rg-thr');
    el.min = (lm - 9).toFixed(2); el.max = (lm - 0.01).toFixed(2);
    S.logThr = clamp(Math.log10(P.thresholdForProb(field, S.prob)), lm - 9, lm - 0.01);
    el.value = S.logThr;
    applyThr(false);
  }
  function applyThr(fromSlider) {
    if (!field) return;
    const thr = Math.pow(10, S.logThr), enc = P.probEnclosed(field, thr);
    if (fromSlider) S.prob = enc;
    R.set({ thrAmp: Math.sqrt(thr) / field.psiMax });
    $('v-thr').textContent = nf(S.logThr, 2);
    $('thr-read').textContent = 'Ψ² = ' + nf(thr, 4) + ' a₀⁻³  →  ' + nf(enc * 100, 1) + ' % ' + (I18N.lang === 'fr' ? 'de la probabilité' : I18N.lang === 'ar' ? 'من الاحتمال' : 'of the probability');
    document.querySelectorAll('#prob-chips button').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.p - enc) < 0.006));
    drawSlice(); updateInfoEnc();
  }

  /* ------------------------------ Analyse physique ------------------------------ */
  function analysis() {
    const k = S.k || 1, Zeff = S.zeff ? zeffFor(S.n, S.l) : S.Z, Zp = Zeff / k;
    return { ri: P.radialInfo(S.n, S.l, Zp), an: P.angularNodes(S.l, S.m, S.cplx), Zeff, Zp, k };
  }
  const NODE_TXT = {
    '1,-1': 'plan xz', '1,0': 'plan xy', '1,1': 'plan yz',
    '2,-2': 'plans xz + yz', '2,-1': 'plans xy + xz', '2,0': '2 cônes (θ = 54,74° et 125,26°)', '2,1': 'plans xy + yz', '2,2': 'plans y = x et y = −x'
  };
  function angDesc() {
    const a = ana.an;
    if (S.cplx) return a.cones.length ? a.cones.map(c => nf(c, 2) + '°').join(' ; ') : t('none0');
    if (S.l === 0) return t('none0');
    if (window.TP && S.l <= 2) return TP.planeTxt(S.l, S.m);
    const key = S.l + ',' + S.m;
    let txt = NODE_TXT[key];
    if (!txt) {
      const parts = [];
      if (a.planes) parts.push(a.planes + ' ' + t('iPlanes') + ' (z)');
      if (a.cones.length) parts.push(a.cones.map(c => Math.abs(c - 90) < 0.01 ? t('iPlaneXY') : nf(c, 2) + '°').join(' ; '));
      txt = parts.join(' + ');
    }
    return txt;
  }

  /* ------------------------------ HUD & infos ------------------------------ */
  function mainName() {
    if (S.hybrid !== 'none') return hybLabel(S.hybrid) + ' <small style="font-size:14px;font-weight:500">(n=' + Math.max(2, S.n) + ')</small>';
    return nameHTML(S.n, S.l, S.m, S.cplx);
  }
  function updateHUD() {
    let sub = S.hybrid !== 'none' ? 'Z=' + S.Z : 'n=' + S.n + ' · l=' + S.l + ' · m=' + (S.m > 0 ? '+' : '') + S.m + ' · Z=' + S.Z;
    if (S.second.on) sub += ' + ' + nameHTML(S.second.n, S.second.l, S.second.m, false) + ' (Z=' + S.second.Z + ', ' + (S.second.factor > 0 ? '+' : '−') + ')';
    if (S.mode === 'points' && points) sub += ' · ' + nf(S.points, 0) + ' pts';
    $('hud-name').innerHTML = mainName();
    $('hud-sub').innerHTML = sub;
    const pal = PALETTES[S.palette];
    $('lg-pos').style.background = pal[0]; $('lg-neg').style.background = pal[1];
    $('lg-phase').classList.toggle('hidden', !S.cplx);
    $('lg-pos').parentElement.classList.toggle('hidden', S.cplx);
    $('lg-neg').parentElement.classList.toggle('hidden', S.cplx);
    $('lg-node').classList.toggle('hidden', !(S.nodes && !S.cplx && S.mode !== 'points'));
  }
  function infoRows() {
    const { ri, an, Zeff, Zp, k } = ana;
    const E = P.energy(S.n, Zeff, k), sh = t('kShell').split(' ')[S.n - 1] || '?';
    const nodesTxt = ri.nodes.length ? ri.nodes.map(r => nf(len(r), 3)).join(' ; ') + ' ' + unitLabel() : t('none0');
    return [
      [t('iShell'), sh + ' (n=' + S.n + ')'],
      [t('iSub'), S.n + P.LETTERS[S.l] + ' (l=' + S.l + ')'],
      [t('iDeg'), (2 * S.l + 1) + ' ' + t('degenWord') + ' · ' + t('iElec') + ' ' + 2 * (2 * S.l + 1) + ' e⁻'],
      [t('iEnergy'), nf(E, 3) + ' eV  (' + nf(E * 96.4853, 1) + ' kJ/mol)'],
      [t('iZeff'), nf(Zeff, 2) + (S.zeff ? ' (Slater)' : '')],
      [t('iBohr'), lenS(S.n * S.n / Zp)],
      [t('iMean'), lenS(ri.rMean)],
      [t('iRms'), lenS(Math.sqrt(ri.r2Mean))],
      [t('iMp'), lenS(ri.rMostProbable)],
      [t('iExt'), lenS(ri.rExtent)],
      [t('iNodesR'), ri.nodes.length + (ri.nodes.length ? ' → ' + nodesTxt : '')],
      [t('iNodesA'), S.l + (S.l ? ' → ' + angDesc() : '')],
      [t('iNodesT'), String(S.n - 1)]
    ];
  }
  function renderInfo() {
    if (!ana) return;
    const complexNote = (S.complex && !S.cplx) ? '<span class="tag warn">' + (I18N.lang === 'fr' ? 'Complexe indisponible avec hybridation / 2ᵉ atome' : I18N.lang === 'ar' ? 'النمط العقدي غير متاح مع التهجين' : 'Complex unavailable with hybridisation / 2nd atom') + '</span>' : '';
    const occ = C.atomOccupancy(S.Z, S.strict), inGS = occ[S.n + P.LETTERS[S.l]] !== undefined;
    const warn = (!inGS && S.hybrid === 'none') ? '<span class="tag warn">' + (I18N.lang === 'fr' ? 'orbitale non occupée dans l\'état fondamental de ' : I18N.lang === 'ar' ? 'فلك غير مشغول في الحالة الأساسية لـ ' : 'orbital not occupied in the ground state of ') + C.SYMBOLS[S.Z - 1] + '</span>' : '';
    const nrm = ana.Zp, N = P.radialNorm(S.n, S.l, nrm);
    const formula = 'Ψ<sub>n,l,m</sub>(r,θ,φ) = R<sub>n,l</sub>(r)·Y<sub>l</sub><sup>m</sup>(θ,φ)<br>' +
      'R<sub>' + S.n + ',' + S.l + '</sub>(r) = ' + nf(N, 4) + ' · e<sup>−ρ/2</sup> · ρ<sup>' + S.l + '</sup> · L<sub>' + (S.n - S.l - 1) + '</sub><sup>' + (2 * S.l + 1) + '</sup>(ρ)<br>' +
      'ρ = 2Z<sub>p</sub>r/(n·a₀) = ' + nf(2 * nrm / S.n, 4) + ' · r (a₀)';
    let h = '<div class="big">' + mainName() + '</div>' +
      '<div><span class="tag">' + P.psiLabel(S.n, S.l, S.m) + '</span>' + (S.cplx ? '<span class="tag">complexe</span>' : '<span class="tag">réelle</span>') + complexNote + warn + '</div>' +
      '<div class="h4">' + t('iFormula') + '</div><div class="formula">' + formula + '</div>' +
      '<div class="muted" style="margin-bottom:6px">' + t('iUnit') + ': <select id="sel-unit"><option value="A"' + (S.unit === 'A' ? ' selected' : '') + '>Å</option><option value="a0"' + (S.unit === 'a0' ? ' selected' : '') + '>a₀</option></select></div>' +
      '<table class="kv">' + infoRows().map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') +
      '<tr><td>' + t('iNorm') + '</td><td id="i-norm"></td></tr><tr><td>' + t('iEnc') + '</td><td id="i-enc"></td></tr><tr><td>' + t('iPsiMax') + '</td><td id="i-pmax"></td></tr></table>' +
      '<p style="margin-top:10px"><button class="btn" id="btn-copy">' + t('copyInfo') + '</button></p>';
    $('info').innerHTML = h;
    $('sel-unit').onchange = e => { S.unit = e.target.value; renderInfo(); drawRadial(); drawSlice(); };
    $('btn-copy').onclick = copyInfo;
    updateInfoEnc();
  }
  function updateInfoEnc() {
    if (!field || !$('i-norm')) return;
    $('i-norm').textContent = nf(field.norm, 4);
    $('i-enc').textContent = nf(P.probEnclosed(field, Math.pow(10, S.logThr)) * 100, 1) + ' %';
    $('i-pmax').textContent = nf(field.psiMax, 4) + ' a₀^−3/2';
  }
  function plainInfo() {
    const nm = $('hud-name').textContent;
    return nm + '  [' + P.psiLabel(S.n, S.l, S.m) + ', Z=' + S.Z + ']\n' + infoRows().map(r => r[0] + ' : ' + r[1].replace(/<[^>]+>/g, '')).join('\n');
  }
  function copyInfo() { try { navigator.clipboard.writeText(plainInfo()); } catch (e) { /* ignore */ } }

  /* ------------------------------ Courbe radiale ------------------------------ */
  function niceTicks(max, count) {
    const raw = max / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    let step = 10 * mag; for (const m of [1, 2, 5, 10]) if (raw <= m * mag) { step = m * mag; break; }
    const r = []; for (let v = 0; v <= max + 1e-9; v += step) r.push(v); return r;
  }
  function drawRadial() {
    const cv = $('cv-radial'); if (!cv || !ana) return;
    const W = cv.clientWidth || 560, H = Math.round(W * 0.62), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ml = 14, mr = 14, mt = 22, mb = 30, pw = W - ml - mr, ph = H - mt - mb;
    const { ri, Zp } = ana, rmax = ri.rExtent * 1.05;
    const cu = P.radialCurves(S.n, S.l, Zp, rmax, 600);
    let Rm = 0, Pm = 0; for (let i = 0; i < cu.r.length; i++) { Rm = Math.max(Rm, Math.abs(cu.R[i])); Pm = Math.max(Pm, cu.P[i]); }
    const X = r => ml + r / rmax * pw, Y = v => mt + ph * (0.5 - v * 0.47);
    g.fillStyle = '#060914'; g.fillRect(0, 0, W, H);
    const pal = PALETTES[S.palette];
    // histogramme Monte-Carlo (orbitale simple, mode points)
    const mcOK = points && S.hybrid === 'none' && !S.second.on && S.mode === 'points';
    if (mcOK) {
      const nb = 70, bins = new Float64Array(nb), cnt = Math.min(points.phase.length, 200000);
      for (let i = 0; i < cnt; i++) {
        const r = Math.hypot(points.pos[3 * i], points.pos[3 * i + 1], points.pos[3 * i + 2]), b = Math.floor(r / rmax * nb);
        if (b >= 0 && b < nb) bins[b]++;
      }
      let mx = 0; for (const v of bins) mx = Math.max(mx, v);
      g.fillStyle = 'rgba(255,255,255,.14)';
      for (let b = 0; b < nb; b++) { const x0 = X(b / nb * rmax), x1 = X((b + 1) / nb * rmax), h = bins[b] / mx * 0.94; g.fillRect(x0 + 0.5, Y(h), x1 - x0 - 1, Y(0) - Y(h)); }
    }
    // P(r)
    g.beginPath(); g.moveTo(X(0), Y(0));
    for (let i = 0; i < cu.r.length; i++) g.lineTo(X(cu.r[i]), Y(cu.P[i] / Pm * 0.94));
    g.lineTo(X(rmax), Y(0)); g.closePath(); g.fillStyle = 'rgba(255,201,77,.22)'; g.fill();
    g.beginPath(); for (let i = 0; i < cu.r.length; i++) { const x = X(cu.r[i]), y = Y(cu.P[i] / Pm * 0.94); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = '#ffc94d'; g.lineWidth = 2; g.stroke();
    // axe zéro
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ml, Y(0)); g.lineTo(W - mr, Y(0)); g.stroke();
    // R(r)
    g.beginPath(); for (let i = 0; i < cu.r.length; i++) { const x = X(cu.r[i]), y = Y(cu.R[i] / Rm * 0.94); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = pal[0]; g.lineWidth = 2; g.stroke();
    // repères
    g.font = '11px system-ui'; g.textAlign = 'center';
    g.setLineDash([4, 4]); g.lineWidth = 1;
    for (const r of ri.nodes) {
      g.strokeStyle = '#66f2ff'; g.beginPath(); g.moveTo(X(r), mt - 4); g.lineTo(X(r), H - mb); g.stroke();
      g.fillStyle = '#66f2ff'; g.fillText(nf(len(r), 2), X(r), mt - 8);
    }
    g.strokeStyle = '#4cd97b'; g.beginPath(); g.moveTo(X(ri.rMean), mt + 6); g.lineTo(X(ri.rMean), H - mb); g.stroke();
    g.fillStyle = '#4cd97b'; g.fillText('⟨r⟩', X(ri.rMean), H - mb - 6);
    g.setLineDash([1, 3]); const rb = S.n * S.n / Zp;
    if (rb < rmax) { g.strokeStyle = '#aab6d6'; g.beginPath(); g.moveTo(X(rb), mt + 6); g.lineTo(X(rb), H - mb); g.stroke(); g.fillStyle = '#aab6d6'; g.fillText('n²a₀/Z', X(rb), mt + 4); }
    g.setLineDash([]);
    g.beginPath(); g.arc(X(ri.rMostProbable), Y(0.94), 4, 0, 6.3); g.fillStyle = '#ffc94d'; g.fill();
    // axe x
    g.fillStyle = '#93a0c4'; g.strokeStyle = '#93a0c4';
    const unitMax = len(rmax);
    for (const v of niceTicks(unitMax, 6)) {
      const r = S.unit === 'A' ? v / P.A0 : v; if (r > rmax) continue;
      g.beginPath(); g.moveTo(X(r), H - mb); g.lineTo(X(r), H - mb + 4); g.stroke(); g.fillText(nf(v, 2), X(r), H - mb + 16);
    }
    g.textAlign = 'end'; g.fillText('r (' + unitLabel() + ')', W - mr, H - 4);
    $('radial-legend').innerHTML = '<span style="color:' + pal[0] + '">━ R(r)</span> &nbsp; <span style="color:#ffc94d">▇ P(r)=r²R²</span> &nbsp; <span style="color:#66f2ff">┆ ' + t('rNodes') + ' (' + ri.nodes.length + ')</span> &nbsp; <span style="color:#4cd97b">┆ ⟨r⟩</span>' + (mcOK ? ' &nbsp; <span style="color:#ccd">▮ ' + t('rMC') + '</span>' : '');
  }

  /* ------------------------------ Coupe 2D ------------------------------ */
  function sliceMap(px, py) {                // px,py ∈ [-1,1] → coordonnées a0
    const L = field.L, u = px * L, v = py * L, w = S.slpos * L;
    if (S.plane === 'xz') return [u, w, v];
    if (S.plane === 'xy') return [u, v, w];
    return [w, u, v];
  }
  function hsv(h, s, v) {
    const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), u = v * (1 - (1 - f) * s);
    return [[v, u, p], [q, v, p], [p, v, u], [p, q, v], [u, p, v], [v, p, q]][i % 6].map(x => Math.round(x * 255));
  }
  function hexRGB(h) { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
  function drawSlice() {
    const cv = $('cv-slice'); if (!cv || !field) return;
    const Wp = 360, g = cv.getContext('2d'); cv.width = Wp; cv.height = Wp;
    const img = g.createImageData(Wp, Wp), d = img.data, pal = PALETTES[S.palette].map(hexRGB);
    const thrA = Math.sqrt(Math.pow(10, S.logThr)) / field.psiMax;
    const mag = new Float32Array(Wp * Wp), sgn = new Float32Array(Wp * Wp);
    for (let j = 0; j < Wp; j++) for (let i = 0; i < Wp; i++) {
      const c = sliceMap((i + 0.5) / Wp * 2 - 1, 1 - (j + 0.5) / Wp * 2), v = P.sampleField(field, c[0], c[1], c[2]);
      const re = v[0] / field.psiMax, im = v[1] / field.psiMax, m = Math.hypot(re, im), a = Math.pow(Math.min(1, m), 0.5);
      const k = j * Wp + i; mag[k] = m; sgn[k] = re;
      let col;
      if (S.cplx) col = hsv(((Math.atan2(im, re) / (2 * Math.PI)) + 1) % 1, 0.75, 1);
      else col = re >= 0 ? pal[0] : pal[1];
      d[4 * k] = 8 + (col[0] - 8) * a; d[4 * k + 1] = 11 + (col[1] - 11) * a; d[4 * k + 2] = 24 + (col[2] - 24) * a; d[4 * k + 3] = 255;
    }
    for (let j = 0; j < Wp - 1; j++) for (let i = 0; i < Wp - 1; i++) {
      const k = j * Wp + i, here = mag[k] >= thrA, r = mag[k + 1] >= thrA, b = mag[k + Wp] >= thrA;
      if (here !== r || here !== b) { d[4 * k] = d[4 * k + 1] = d[4 * k + 2] = 255; }
      else if (!S.cplx && (sgn[k] * sgn[k + 1] < 0 || sgn[k] * sgn[k + Wp] < 0) && Math.max(mag[k], mag[k + 1]) > 0.02) { d[4 * k] = 102; d[4 * k + 1] = 242; d[4 * k + 2] = 255; }
    }
    g.putImageData(img, 0, 0);
    g.font = '12px system-ui'; g.fillStyle = '#cfd8ff'; g.textAlign = 'start';
    const ax = S.plane.split(''); g.fillText(ax[0] + ' →', Wp - 34, Wp / 2 - 6); g.fillText(ax[1] + ' ↑', Wp / 2 + 6, 14);
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(0, Wp / 2); g.lineTo(Wp, Wp / 2); g.moveTo(Wp / 2, 0); g.lineTo(Wp / 2, Wp); g.stroke();
    const third = { xz: 'y', xy: 'z', yz: 'x' }[S.plane];
    $('v-slpos').textContent = third + ' = ' + nf(len(S.slpos * field.L), 2) + ' ' + unitLabel();
  }
  function sliceHover(e) {
    if (!field) return;
    const cv = $('cv-slice'), rc = cv.getBoundingClientRect();
    const px = (e.clientX - rc.left) / rc.width * 2 - 1, py = 1 - (e.clientY - rc.top) / rc.height * 2;
    const c = sliceMap(px, py), v = P.sampleField(field, c[0], c[1], c[2]), d2 = v[0] * v[0] + v[1] * v[1];
    $('slice-read').textContent = 'x=' + nf(len(c[0]), 2) + ' y=' + nf(len(c[1]), 2) + ' z=' + nf(len(c[2]), 2) + ' ' + unitLabel() +
      '  |  Ψ=' + nf(v[0], 4) + (S.cplx ? (v[1] >= 0 ? '+' : '') + nf(v[1], 4) + 'i' : '') + '  |  Ψ²=' + nf(d2, 4) + ' a₀⁻³';
  }

  /* ------------------------------ Onglet Atome ------------------------------ */
  function qbHTML(b) {
    return '<div class="qcell"><div class="qb ' + (b.up || b.down ? '' : 'empty') + '"><span>' + (b.up ? '↑' : '') + (b.down ? '↓' : '') + '</span></div><div class="ml">' + (b.m > 0 ? '+' : '') + b.m + '</div></div>';
  }
  function boxesHTML(key, e) {
    return '<div class="boxgrp"><div class="boxrow">' + C.boxes(key, e).map(qbHTML).join('') + '</div><div class="boxlab">' + key + sup(e) + '</div></div>';
  }
  function renderAtom() {
    const Z = S.Z, q = S.q || 0, gs = C.atomOccupancy(Z, S.strict), occ = C.ionOccupancy(Z, q, S.strict);
    const sym = C.SYMBOLS[Z - 1], name = C.NAMES_FR[Z - 1], block = C.blockOf(Z, gs), grp = C.groupOf(Z, gs, block);
    const ionTxt = q === 0 ? sym : sym + (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '⁺' : '⁻');
    const val = C.valenceShells(Z, gs), ne = Z - q;
    const valE = val.reduce((a, k) => a + (occ[k] || 0), 0);
    const FAM = { 1: 'alcalins', 2: 'alcalino-terreux', 13: 'terreux', 14: 'carbonides', 15: 'azotides', 16: 'sulfurides', 17: 'halogènes', 18: 'gaz rares' };
    let h = '<div class="elchip"><div class="elbox"><small>' + Z + '</small>' + sym + '</div><div><b>' + name + '</b> <span class="muted">(' + ionTxt + ')</span><br><span class="muted">' + ne + ' ' + t('aElectrons') + '</span></div></div>' +
      '<div class="row2" style="margin-top:8px"><div><label class="lbl">' + t('aQ') + '</label><input id="in-q" type="number" min="-4" max="' + Math.min(10, Z) + '" value="' + q + '" class="full"></div>' +
      '<div style="align-self:end"><label class="check"><input type="checkbox" id="cb-strict"' + (S.strict ? ' checked' : '') + '><span>' + t('aStrict') + '</span></label></div></div>';
    if (C.isException(Z) && S.strict) h += '<p><span class="tag warn">' + t('aExcept') + '</span></p>';
    h += '<div class="h4">' + t('aCfg') + '</div><div class="cfg">' + C.cfgString(occ, false) + '</div>' +
      '<div class="muted">' + t('aCfgN') + ' : ' + C.cfgString(occ, true) + '</div>' +
      '<div class="muted">' + t('aCond') + ' : <b>' + C.condensed(occ, Z, false) + '</b></div>';
    h += '<div class="h4">' + t('aVal') + ' — ' + valE + ' ' + t('aVE') + '</div><div class="cfg">' + val.map(k => k + sup(occ[k] || 0)).join(' ') + '</div>';
    h += '<div class="h4">' + t('aBoxes') + '</div><div class="boxes">' + val.map(k => boxesHTML(k, occ[k] || 0)).join('') + '</div>';
    h += '<div class="h4">' + t('aQN') + '</div><div class="qn">';
    for (const k of val) { const n = C.nOf(k), l = C.lOf(k); for (let m = -l; m <= l; m++) h += '<button data-n="' + n + '" data-l="' + l + '" data-m="' + m + '">' + P.psiLabel(n, l, m) + ' · ' + nameHTML(n, l, m, false) + '</button>'; }
    h += '</div>';
    h += '<div class="h4">' + t('aPos') + '</div><table class="kv"><tr><td>' + t('aPeriod') + '</td><td>' + C.periodOf(Z) + '</td></tr><tr><td>' + t('aBlock') + '</td><td>' + block + '</td></tr>' +
      '<tr><td>' + t('aGroup') + '</td><td>' + (grp === null ? 'f' : grp) + (FAM[grp] ? ' (' + FAM[grp] + ')' : '') + '</td></tr>' +
      '<tr><td>' + t('aIon') + '</td><td>' + C.stableIon(Z, gs) + '</td></tr></table>';
    h += '<div class="h4">' + t('aSlater') + '</div><table class="kv">' + val.map(k => '<tr><td>' + k + '</td><td>Z_eff = ' + nf(Math.max(1, Z === 1 ? 1 : Z - C.slater(gs, C.nOf(k), C.lOf(k))), 2) + '</td></tr>').join('') + '</table>';
    $('atom').innerHTML = h;
    $('in-q').onchange = e => { S.q = clamp(parseInt(e.target.value) || 0, -4, Z); renderAtom(); };
    $('cb-strict').onchange = e => { S.strict = e.target.checked; renderAtom(); renderInfo(); if (S.zeff) scheduleRebuild(); };
    $('atom').querySelectorAll('.qn button').forEach(b => b.onclick = () => App.load({ n: +b.dataset.n, l: +b.dataset.l, m: +b.dataset.m }));
  }

  /* ------------------------------ Contrôles ↔ état ------------------------------ */
  function buildQuick() {
    const q = $('quick'); q.innerHTML = '';
    for (let n = 1; n <= 5; n++) for (let l = 0; l <= Math.min(n - 1, 3); l++) {
      const b = document.createElement('button'); b.textContent = n + P.LETTERS[l]; b.dataset.n = n; b.dataset.l = l;
      b.onclick = () => App.load({ n, l, m: 0 }); q.appendChild(b);
    }
  }
  function buildMButtons() {
    const c = $('mbtns'); c.innerHTML = '';
    for (let m = -S.l; m <= S.l; m++) {
      const b = document.createElement('button');
      b.textContent = S.cplx || S.l === 0 || S.l > 3 ? (m > 0 ? '+' : '') + m : (P.orbitalName(S.n, S.l, m, false).split('_')[1] || '0');
      b.title = 'm=' + m; b.classList.toggle('on', m === S.m); b.onclick = () => { S.m = m; syncControls(); scheduleRebuild(); };
      c.appendChild(b);
    }
  }
  function syncControls() {
    clampAll();
    $('in-n').value = S.n; $('in-l').value = S.l; $('in-l').max = S.n - 1; $('in-m').value = S.m; $('in-m').min = -S.l; $('in-m').max = S.l;
    $('in-Z').value = S.Z; $('in-mass').value = S.mass || '';
    document.querySelectorAll('#seg-type button').forEach(b => b.classList.toggle('on', b.dataset.v === (S.complex ? 'complex' : 'real')));
    $('cb-zeff').checked = S.zeff; $('zeff-val').textContent = S.zeff ? '= ' + nf(zeffFor(S.n, S.l), 2) : '';
    $('sel-hyb').value = S.hybrid;
    const s = S.second; $('cb-second').checked = s.on; $('second-opts').classList.toggle('hidden', !s.on);
    $('in-n2').value = s.n; $('in-l2').value = s.l; $('in-m2').value = s.m; $('in-Z2').value = s.Z;
    $('rg-dist').value = s.dist; $('v-dist').textContent = s.dist.toFixed(2); $('sel-axis').value = s.axis; $('sel-factor').value = s.factor;
    document.querySelectorAll('#seg-mode button').forEach(b => b.classList.toggle('on', b.dataset.v === S.mode));
    $('grp-iso').classList.toggle('hidden', S.mode === 'points'); $('grp-pts').classList.toggle('hidden', S.mode !== 'points');
    $('grp-vol').classList.toggle('hidden', S.mode !== 'raytraced');
    $('rg-shell').value = S.shell; $('v-shell').textContent = S.shell.toFixed(2); $('rg-vol').value = S.vol; $('v-vol').textContent = S.vol.toFixed(1);
    $('cb-nodes').checked = S.nodes; $('rg-pts').value = S.points; $('v-pts').textContent = nf(S.points, 0);
    $('rg-psz').value = S.pointSize; $('v-psz').textContent = S.pointSize.toFixed(1); $('rg-pal').value = S.pointAlpha; $('v-pal').textContent = S.pointAlpha.toFixed(2);
    $('cb-anim').checked = S.anim; $('sel-res').value = S.res; $('sel-q').value = S.quality; $('sel-pal').value = S.palette;
    $('cb-axes').checked = S.axes; $('cb-ticks').checked = S.ticks; $('cb-nuc').checked = S.nuclei;
    const c = S.cut; $('sel-cut').value = c.type; $('cb-inv').checked = c.inv;
    for (const [id, k] of [['ca', 'a'], ['cb', 'b'], ['cg', 'g'], ['cx', 'x'], ['cy', 'y'], ['cz', 'z']]) $('rg-' + id).value = c[k];
    const cplxOK = S.hybrid === 'none' && !S.second.on;
    $('seg-type').style.opacity = cplxOK ? 1 : 0.5;
    $('cb-nodes').disabled = S.complex && cplxOK; $('cb-nodes').parentElement.title = (S.complex && cplxOK) ? t('nodesCplx') : '';
    buildMButtons();
    document.querySelectorAll('#quick button').forEach(b => b.classList.toggle('on', +b.dataset.n === S.n && +b.dataset.l === S.l));
    $('elChip').innerHTML = '<div class="elbox"><small>' + S.Z + '</small>' + C.SYMBOLS[S.Z - 1] + '</div><div><b>' + C.NAMES_FR[S.Z - 1] + '</b><br><span class="muted">' + C.condensed(C.atomOccupancy(S.Z, S.strict), S.Z, false) + '</span></div>';
    pushRenderParams();
  }
  function pushRenderParams() {
    if (!R) return;
    const pal = PALETTES[S.palette], c = S.cut, dark = S.theme === 'dark';
    const cplx = S.complex && S.hybrid === 'none' && !S.second.on;
    R.set({
      mode: S.mode, shell: S.shell, vol: S.vol, nodes: S.nodes && !cplx, complex: cplx,
      colPos: pal[0], colNeg: pal[1], theme: S.theme, bgA: dark ? '#141f45' : '#f4f7ff', bgB: dark ? '#03040b' : '#c9d6f3',
      pointSize: S.pointSize, pointAlpha: S.pointAlpha, quality: S.quality, axes: S.axes, ticks: S.ticks,
      cutType: c.type, cutInv: c.inv, cutRot: Rend.rotMatrix(c.a, c.b, c.g), cutPos: [c.x, c.y, c.z]
    });
    R.pointsAnim = S.anim;
    updateHUD();
  }
  function refreshAll() {
    syncControls(); renderInfo(); drawRadial(); drawSlice(); renderAtom();
    if (window.TP) TP.render($('tp'), App);
  }

  function bind() {
    // steppers
    document.querySelectorAll('[data-step]').forEach(b => b.onclick = () => {
      const [k, d] = b.dataset.step.split(':'); S[k] = (+S[k]) + (+d);
      if (k === 'n') { S.l = Math.min(S.l, S.n - 1); }
      if (k === 'l') { S.m = clamp(S.m, -S.l, S.l); }
      syncControls(); scheduleRebuild();
    });
    const num = (id, fn) => $(id).addEventListener('change', e => { fn(parseFloat(e.target.value)); syncControls(); scheduleRebuild(); });
    num('in-n', v => S.n = v); num('in-l', v => S.l = v); num('in-m', v => S.m = v); num('in-Z', v => S.Z = v);
    $('in-mass').addEventListener('change', e => { S.mass = Math.max(0, parseFloat(e.target.value) || 0); scheduleRebuild(); });
    document.querySelectorAll('#seg-type button').forEach(b => b.onclick = () => { S.complex = b.dataset.v === 'complex'; syncControls(); scheduleRebuild(); });
    $('cb-zeff').onchange = e => { S.zeff = e.target.checked; syncControls(); scheduleRebuild(); };
    $('sel-hyb').onchange = e => { S.hybrid = e.target.value; syncControls(); scheduleRebuild(); };
    $('cb-second').onchange = e => { S.second.on = e.target.checked; syncControls(); scheduleRebuild(); };
    for (const [id, k] of [['n2', 'n'], ['l2', 'l'], ['m2', 'm'], ['Z2', 'Z']]) num('in-' + id, v => S.second[k] = v);
    $('rg-dist').oninput = e => { S.second.dist = +e.target.value; $('v-dist').textContent = S.second.dist.toFixed(2); scheduleRebuild(); };
    $('sel-axis').onchange = e => { S.second.axis = e.target.value; scheduleRebuild(); };
    $('sel-factor').onchange = e => { S.second.factor = +e.target.value; scheduleRebuild(); };

    document.querySelectorAll('#seg-mode button').forEach(b => b.onclick = () => App.setMode(b.dataset.v));
    $('rg-thr').oninput = e => { S.logThr = +e.target.value; applyThr(true); };
    document.querySelectorAll('#prob-chips button').forEach(b => b.onclick = () => { S.prob = +b.dataset.p; setupThreshold(); });
    $('rg-shell').oninput = e => { S.shell = +e.target.value; syncLite(); };
    $('rg-vol').oninput = e => { S.vol = +e.target.value; syncLite(); };
    $('cb-nodes').onchange = e => { S.nodes = e.target.checked; if (S.nodes && S.mode !== 'points' && S.shell > 0.7) S.shell = 0.45; syncControls(); };
    $('rg-pts').oninput = e => { S.points = +e.target.value; $('v-pts').textContent = nf(S.points, 0); clearTimeout(bind.t); bind.t = setTimeout(regenPoints, 120); };
    $('rg-psz').oninput = e => { S.pointSize = +e.target.value; syncLite(); };
    $('rg-pal').oninput = e => { S.pointAlpha = +e.target.value; syncLite(); };
    $('cb-anim').onchange = e => { S.anim = e.target.checked; R.pointsAnim = S.anim; if (S.anim) R.restartAnim(); else { R.visiblePoints = R.nPoints; R.invalidate(); } };
    $('btn-resample').onclick = regenPoints;
    $('sel-res').onchange = e => { S.res = +e.target.value; scheduleRebuild(); };
    $('sel-q').onchange = e => { S.quality = +e.target.value; syncLite(); };
    $('sel-pal').onchange = e => { S.palette = e.target.value; syncLite(); drawSlice(); drawRadial(); };
    $('cb-axes').onchange = e => { S.axes = e.target.checked; syncLite(); };
    $('cb-ticks').onchange = e => { S.ticks = e.target.checked; syncLite(); };
    $('cb-nuc').onchange = e => { S.nuclei = e.target.checked; scheduleRebuild(); };
    $('sel-cut').onchange = e => { S.cut.type = +e.target.value; syncLite(); drawSlice(); };
    $('cb-inv').onchange = e => { S.cut.inv = e.target.checked; syncLite(); };
    for (const [id, k] of [['ca', 'a'], ['cb', 'b'], ['cg', 'g'], ['cx', 'x'], ['cy', 'y'], ['cz', 'z']]) $('rg-' + id).oninput = e => { S.cut[k] = +e.target.value; syncLite(); };

    // scène
    $('tb-reset').onclick = () => R.reset();
    $('tb-auto').onclick = () => { R.cam.auto = !R.cam.auto; $('tb-auto').classList.toggle('on', R.cam.auto); };
    R.onUserInteract = () => { $('tb-auto').classList.remove('on'); };
    $('tb-full').onclick = () => { const v = $('viewport'); if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen(); };
    $('tb-vx').onclick = () => R.setView(0, 0); $('tb-vy').onclick = () => R.setView(Math.PI / 2, 0); $('tb-vz').onclick = () => R.setView(0.001, 1.5);
    $('tb-shot').onclick = () => { const url = R.screenshot(); const a = document.createElement('a'); a.href = url; a.download = 'orbitale_' + P.orbitalName(S.n, S.l, S.m, S.cplx).replace(/[^\w]/g, '') + '.png'; a.click(); addShot(url); };

    // onglets
    document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => App.tab(b.dataset.tab));
    $('sel-plane').onchange = e => { S.plane = e.target.value; drawSlice(); };
    $('rg-slpos').oninput = e => { S.slpos = +e.target.value; drawSlice(); };
    $('cv-slice').addEventListener('mousemove', sliceHover);
    $('btn-addshot').onclick = () => addShot(R.screenshot());
    $('btn-export').onclick = exportReport;
    $('btn-help').onclick = () => { $('help-body').textContent = t('helpBody'); $('dlg-help').showModal(); };
    $('btn-theme').onclick = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; document.body.dataset.theme = S.theme; pushRenderParams(); };
    $('sel-lang').onchange = e => setLang(e.target.value);
    window.addEventListener('resize', () => { drawRadial(); });
  }
  function syncLite() {                       // met à jour affichage sans recalcul du champ
    $('v-shell').textContent = S.shell.toFixed(2); $('v-vol').textContent = S.vol.toFixed(1);
    $('v-psz').textContent = S.pointSize.toFixed(1); $('v-pal').textContent = S.pointAlpha.toFixed(2);
    pushRenderParams(); $('zeff-val').textContent = S.zeff ? '= ' + nf(zeffFor(S.n, S.l), 2) : '';
  }

  /* ------------------------------ Rapport ------------------------------ */
  function snapshotMeta() {
    const cutNames = ['—', 'Plane (1/2)', 'Corner (1/4)', 'Wedge (1/8)'];
    return {
      title: $('hud-name').textContent, psi: P.psiLabel(S.n, S.l, S.m), Z: S.Z, mode: S.mode,
      thr: 'Ψ² = ' + nf(Math.pow(10, S.logThr), 4) + ' a₀⁻³ (' + nf(S.prob * 100, 1) + ' %)',
      cut: cutNames[S.cut.type] + (S.cut.inv ? ' (invert)' : ''), info: plainInfo(), note: ''
    };
  }
  function addShot(url) { S.shots.push(Object.assign({ img: url }, snapshotMeta())); renderGallery(); }
  function renderGallery() {
    const g = $('gallery');
    if (!S.shots.length) { g.innerHTML = '<p class="muted">' + t('repEmpty') + '</p>'; return; }
    g.innerHTML = S.shots.map((s, i) => '<div class="shot"><img src="' + s.img + '" alt=""><div class="meta"><b>' + s.title + '</b> · ' + s.psi + ' · ' + s.mode + (S.cut ? ' · ' + s.cut : '') +
      '<input type="text" data-i="' + i + '" placeholder="' + t('repNote') + '" value="' + (s.note || '').replace(/"/g, '&quot;') + '"><button class="btn" data-del="' + i + '">' + t('repDel') + '</button></div></div>').join('');
    g.querySelectorAll('input').forEach(inp => inp.oninput = () => { S.shots[+inp.dataset.i].note = inp.value; });
    g.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { S.shots.splice(+b.dataset.del, 1); renderGallery(); });
  }
  function exportReport() {
    const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const who = esc($('in-student').value || ''), date = new Date().toLocaleDateString(I18N.lang === 'ar' ? 'ar-MA' : I18N.lang);
    const body = S.shots.map((s, i) => '<section><h2>' + (i + 1) + '. ' + esc(s.title) + ' <small>' + esc(s.psi) + ' · Z=' + s.Z + '</small></h2><img src="' + s.img + '">' +
      '<p class="m">Mode : ' + esc(s.mode) + ' · ' + esc(s.thr) + ' · Coupe : ' + esc(s.cut) + '</p>' + (s.note ? '<p class="n">' + esc(s.note) + '</p>' : '') +
      '<pre>' + esc(s.info) + '</pre></section>').join('');
    const html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Rapport TP1 — Orbitales atomiques</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#111}' +
      'h1{margin:0}header{border-bottom:2px solid #2f6df0;margin-bottom:16px;padding-bottom:8px}section{page-break-inside:avoid;margin:22px 0}img{width:100%;border-radius:8px;background:#000}small{color:#666;font-weight:400}pre{background:#f3f5fb;padding:10px;border-radius:8px;white-space:pre-wrap;font-size:12.5px}.m{color:#444}.n{background:#fff8dc;padding:6px 10px;border-radius:6px}</style></head><body>' +
      '<header><h1>Travaux pratiques — Atomistique · Simulation des orbitales atomiques</h1><div>Université Mohammed Premier · FSA Nador · SMPC S1 &nbsp;|&nbsp; ' + who + ' &nbsp;|&nbsp; ' + date + '</div></header>' + body +
      '<footer style="color:#777;font-size:12px">Généré par Orbital Lab (fonctions d\'onde hydrogénoïdes exactes, unités atomiques).</footer></body></html>';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'rapport_TP1_orbitales.html'; a.click();
  }

  /* ------------------------------ Hash / langue ------------------------------ */
  function saveHash() {
    try { history.replaceState(null, '', '#n=' + S.n + '&l=' + S.l + '&m=' + S.m + '&Z=' + S.Z + '&mode=' + S.mode + (S.complex ? '&c=1' : '') + '&lang=' + I18N.lang); } catch (e) { /* file:// */ }
  }
  function loadHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.has('n')) S.n = +h.get('n'); if (h.has('l')) S.l = +h.get('l'); if (h.has('m')) S.m = +h.get('m'); if (h.has('Z')) S.Z = +h.get('Z');
    if (['points', 'polygons', 'raytraced'].includes(h.get('mode'))) S.mode = h.get('mode');
    if (h.get('c') === '1') S.complex = true;
    if (h.get('lang')) I18N.lang = h.get('lang');
    else { try { const l = localStorage.getItem('ol-lang'); if (l) I18N.lang = l; } catch (e) { /* ignore */ } }
  }
  function setLang(v) {
    I18N.lang = v; try { localStorage.setItem('ol-lang', v); } catch (e) { /* ignore */ }
    I18N.apply(); $('sel-lang').value = I18N.lang; $('help-body').textContent = t('helpBody');
    refreshAll(); renderGallery(); applyThr(false); saveHash();
  }

  /* ------------------------------ API publique (TP) ------------------------------ */
  const App = {
    S, t, nf, boxesHTML, nameHTML, hybLabel,
    load(o) {
      o = o || {};
      for (const k of ['n', 'l', 'm', 'Z', 'zeff', 'complex', 'nodes', 'shell', 'vol']) if (k in o) S[k] = o[k];
      S.hybrid = o.hybrid || 'none'; S.second.on = !!o.second;
      if (o.second) Object.assign(S.second, o.second);
      if (!('zeff' in o)) S.zeff = false; if (!('complex' in o)) S.complex = false;
      if ('nodes' in o) S.nodes = o.nodes; else S.nodes = false;
      if (o.cut !== undefined) S.cut = Object.assign({ type: 0, inv: false, a: 0, b: 0, g: 0, x: 0, y: 0, z: 0 }, o.cut);
      else S.cut = { type: 0, inv: false, a: 0, b: 0, g: 0, x: 0, y: 0, z: 0 };
      if (o.mode) { S.mode = o.mode; if (!('shell' in o)) S.shell = o.mode === 'raytraced' ? 0.55 : 1; }
      if (o.prob) S.prob = o.prob;
      if (S.nodes && S.mode !== 'points' && !('shell' in o)) S.shell = 0.4;
      syncControls(); scheduleRebuild();
    },
    setMode(m) {
      S.mode = m; S.shell = m === 'raytraced' ? 0.55 : 1; syncControls();
      if (m === 'points' && pointsStale && field) regenPoints();
      R.invalidate(); drawRadial();
    },
    tab(name) {
      S.tab = name;
      document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
      document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + name));
      if (name === 'radial') drawRadial(); if (name === 'slice') drawSlice();
    }
  };
  window.App = App;

  /* ------------------------------ Démarrage ------------------------------ */
  function init() {
    loadHash();
    const gl = document.createElement('canvas').getContext('webgl2');
    I18N.apply(); $('sel-lang').value = I18N.lang; $('help-body').textContent = t('helpBody');
    if (!gl) { $('fatal').classList.remove('hidden'); $('fatal').textContent = t('noWebgl'); return; }
    try { R = Rend.create($('gl'), $('ov')); } catch (e) { console.error(e); $('fatal').classList.remove('hidden'); $('fatal').textContent = 'WebGL : ' + e.message; return; }
    buildQuick(); bind(); renderGallery();
    S.mode = S.mode || 'polygons'; if (S.mode === 'raytraced') S.shell = 0.55;
    syncControls(); App.tab('info');
    rebuild();
  }
  window.addEventListener('DOMContentLoaded', init);
})();
