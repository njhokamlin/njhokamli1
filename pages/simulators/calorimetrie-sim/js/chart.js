/* chart.js — رسوم Canvas خفيفة بلا مكتبات */
window.CHART = (function () {
  'use strict';
  const FONT = p => `12px ${p.font}`;

  function prep(cv, pal, size, ratio) {
    const dpr = size ? size.dpr : (window.devicePixelRatio || 1);
    const w = size ? size.w : (cv.clientWidth || 640);
    const h = size ? size.h : Math.round(w * (ratio || 0.58));
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    if (!size) cv.style.height = h + 'px';
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = pal.bg; g.fillRect(0, 0, w, h);
    g.font = FONT(pal); g.direction = 'ltr';
    return { g, w, h };
  }
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  function range(lo, hi, n) {
    if (hi <= lo) hi = lo + 1;
    const st = niceStep((hi - lo) / n);
    return { lo: Math.floor(lo / st + 1e-9) * st, hi: Math.ceil(hi / st - 1e-9) * st, st };
  }
  const lab = (v, pal) => { let s = (+v.toFixed(6)).toString(); return pal.dec === ',' ? s.replace('.', ',') : s; };

  function frame(g, w, h, L, R, T, B, X, Y, xr, yr, pal, xl, yl) {
    g.strokeStyle = pal.grid; g.lineWidth = 1; g.fillStyle = pal.text; g.textAlign = 'center'; g.textBaseline = 'top';
    for (let v = xr.lo; v <= xr.hi + 1e-9; v += xr.st) { const x = X(v); g.beginPath(); g.moveTo(x, T); g.lineTo(x, h - B); g.stroke(); g.fillText(lab(v, pal), x, h - B + 6); }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let v = yr.lo; v <= yr.hi + 1e-9; v += yr.st) { const y = Y(v); g.beginPath(); g.moveTo(L, y); g.lineTo(w - R, y); g.stroke(); g.fillText(lab(v, pal), L - 7, y); }
    g.strokeStyle = pal.axis; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, h - B); g.lineTo(w - R, h - B); g.stroke();
    g.fillStyle = pal.text; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(xl || '', L + (w - L - R) / 2, h - 4);
    g.save(); g.translate(13, T + (h - T - B) / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'top'; g.fillText(yl || '', 0, 0); g.restore();
  }

  /* مخطط xy: نقاط + أشرطة خطأ + مستقيم + منحنى + خطوط أفقية + علامات */
  function line(cv, c, pal, size) {
    const { g, w, h } = prep(cv, pal, size);
    const L = 58, R = 18, T = 16, B = 46;
    const pts = c.pts || [], poly = c.poly || [], hl = c.hlines || [];
    const xs = pts.map(p => p.x).concat(poly.map(p => p.x), c.xmax ? [c.xmax] : []);
    const ys = pts.flatMap(p => [p.y + (p.dy || 0), p.y - (p.dy || 0)]).concat(poly.map(p => p.y), hl.map(o => o.y));
    const xr = range(c.xmin ?? 0, Math.max(...xs, 1) * 1.04, 5);
    const lo = c.ymin ?? 0, yr = range(lo, Math.max(...ys, 1) * 1.08 + (c.ymin != null ? 0 : 0), 6);
    const X = v => L + (v - xr.lo) / (xr.hi - xr.lo) * (w - L - R), Y = v => h - B - (v - yr.lo) / (yr.hi - yr.lo) * (h - T - B);
    frame(g, w, h, L, R, T, B, X, Y, xr, yr, pal, c.xLabel, c.yLabel);
    g.save(); g.beginPath(); g.rect(L, T, w - L - R, h - T - B); g.clip();
    hl.forEach(o => { g.strokeStyle = o.color || pal.mark; g.setLineDash([6, 5]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(L, Y(o.y)); g.lineTo(w - R, Y(o.y)); g.stroke(); g.setLineDash([]);
      g.fillStyle = o.color || pal.mark; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(o.label, w - R - 4, Y(o.y) - 3); });
    if (poly.length) { g.strokeStyle = pal.point; g.lineWidth = 2.2; g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.stroke(); }
    if (c.fit) { g.strokeStyle = pal.fit; g.lineWidth = 2; g.beginPath(); g.moveTo(X(xr.lo), Y(c.fit.a * xr.lo + c.fit.b)); g.lineTo(X(xr.hi), Y(c.fit.a * xr.hi + c.fit.b)); g.stroke(); }
    pts.forEach(p => {
      if (p.dy) { g.strokeStyle = pal.err; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X(p.x), Y(p.y - p.dy)); g.lineTo(X(p.x), Y(p.y + p.dy)); g.moveTo(X(p.x) - 4, Y(p.y - p.dy)); g.lineTo(X(p.x) + 4, Y(p.y - p.dy)); g.moveTo(X(p.x) - 4, Y(p.y + p.dy)); g.lineTo(X(p.x) + 4, Y(p.y + p.dy)); g.stroke(); }
      g.fillStyle = p.auto ? pal.err : pal.point; g.beginPath(); g.arc(X(p.x), Y(p.y), 4.5, 0, 7); g.fill();
    });
    (c.marks || []).forEach(m => {
      g.strokeStyle = m.color; g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(X(m.x), Y(m.y)); g.lineTo(X(m.x), h - B); g.moveTo(X(m.x), Y(m.y)); g.lineTo(L, Y(m.y)); g.stroke(); g.setLineDash([]);
      g.fillStyle = m.color; g.beginPath(); g.moveTo(X(m.x), Y(m.y) - 7); g.lineTo(X(m.x) + 6, Y(m.y)); g.lineTo(X(m.x), Y(m.y) + 7); g.lineTo(X(m.x) - 6, Y(m.y)); g.fill();
      g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(m.label, X(m.x) + 9, Y(m.y) - 6);
    });
    g.restore();
    if (!pts.length && !poly.length && c.empty) { g.fillStyle = pal.text; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = pal.dir; g.fillText(c.empty, w / 2, h / 2); }
  }

  /* أعمدة توازن الطاقة: ماء ساخن (يفقد) مقابل ماء بارد + مسعر (يكسبان) */
  function balance(cv, c, pal, size) {
    const { g, w, h } = prep(cv, pal, size, 0.5);
    const L = 62, R = 18, T = 30, B = 48, hot = Math.abs(c.hot), cold = c.cold, cal = Math.max(c.cal, 0);
    const yr = range(0, Math.max(hot, cold + cal) * 1.12, 5);
    const Y = v => h - B - (v - yr.lo) / (yr.hi - yr.lo) * (h - T - B);
    g.direction = pal.dir; g.strokeStyle = pal.grid; g.fillStyle = pal.text; g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let v = yr.lo; v <= yr.hi + 1e-9; v += yr.st) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(w - R, Y(v)); g.stroke(); g.direction = 'ltr'; g.fillText(lab(v, pal), L - 7, Y(v)); }
    g.strokeStyle = pal.axis; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, h - B); g.lineTo(w - R, h - B); g.stroke();
    g.save(); g.translate(13, T + (h - T - B) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'top'; g.direction = 'ltr'; g.fillText('J', 0, 0); g.restore();
    const bw = Math.min(110, (w - L - R) / 4), x1 = L + (w - L - R) * 0.27 - bw / 2, x2 = L + (w - L - R) * 0.73 - bw / 2;
    const bar = (x, v0, v1, col, txt) => { g.fillStyle = col; g.globalAlpha = .88; g.fillRect(x, Y(v1), bw, Y(v0) - Y(v1)); g.globalAlpha = 1; if (txt && Y(v0) - Y(v1) > 16) { g.fillStyle = pal.bg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(txt, x + bw / 2, (Y(v0) + Y(v1)) / 2); } };
    bar(x1, 0, hot, pal.a, Math.round(hot) + ' J');
    bar(x2, 0, cold, pal.b, Math.round(cold) + ' J');
    bar(x2, cold, cold + cal, pal.point, Math.round(cal) + ' J');
    g.fillStyle = pal.text; g.textAlign = 'center'; g.textBaseline = 'top'; g.direction = pal.dir;
    g.fillText(c.l1, x1 + bw / 2, h - B + 8); g.fillText(c.l2, x2 + bw / 2, h - B + 8);
    g.textBaseline = 'bottom'; g.textAlign = 'left'; g.fillStyle = pal.b; g.fillText('■ ' + c.lb, L + 8, T - 8);
    g.fillStyle = pal.point; g.fillText('■ ' + c.lc, L + 8 + g.measureText('■ ' + c.lb).width + 18, T - 8);
  }

  /* مقارنة قيمتين مع أشرطة ارتياب أفقية */
  function compare(cv, c, pal, size) {
    const { g, w, h } = prep(cv, pal, size, 0.36);
    const L = 20, R = 20, T = 18, B = 40;
    const lo = Math.min(...c.items.map(i => i.v - i.d)), hi = Math.max(...c.items.map(i => i.v + i.d));
    const pad = (hi - lo) * 0.25 || 5, xr = range(lo - pad, hi + pad, 6);
    const X = v => L + (v - xr.lo) / (xr.hi - xr.lo) * (w - L - R);
    g.direction = 'ltr'; g.strokeStyle = pal.grid; g.fillStyle = pal.text; g.textAlign = 'center'; g.textBaseline = 'top';
    for (let v = xr.lo; v <= xr.hi + 1e-9; v += xr.st) { g.beginPath(); g.moveTo(X(v), T); g.lineTo(X(v), h - B); g.stroke(); g.fillText(lab(v, pal), X(v), h - B + 6); }
    g.fillText('μ (g)', w / 2, h - 18);
    g.strokeStyle = pal.axis; g.beginPath(); g.moveTo(L, h - B); g.lineTo(w - R, h - B); g.stroke();
    if (c.ref != null) { g.strokeStyle = pal.mark; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(X(c.ref), T); g.lineTo(X(c.ref), h - B); g.stroke(); g.setLineDash([]); g.fillStyle = pal.mark; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('μ₀ = ' + lab(c.ref, pal), X(c.ref), T + 12); }
    const n = c.items.length, bh = (h - T - B) / n;
    c.items.forEach((it, i) => {
      const y = T + bh * (i + 0.5);
      g.strokeStyle = it.color; g.lineWidth = 3; g.beginPath(); g.moveTo(X(it.v - it.d), y); g.lineTo(X(it.v + it.d), y); g.moveTo(X(it.v - it.d), y - 7); g.lineTo(X(it.v - it.d), y + 7); g.moveTo(X(it.v + it.d), y - 7); g.lineTo(X(it.v + it.d), y + 7); g.stroke();
      g.fillStyle = it.color; g.beginPath(); g.arc(X(it.v), y, 6, 0, 7); g.fill();
      g.fillStyle = pal.text; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.direction = pal.dir; g.fillText(it.label, X(it.v), y - 11);
    });
  }

  return { line, balance, compare };
})();
