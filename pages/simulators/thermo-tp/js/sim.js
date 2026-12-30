/* Canvas simulator: calorimeter scene + live temperature curve. No libraries. */
(function (g) {
  'use strict';
  var W = 700, H1 = 270, H2 = 210, FONT = 'system-ui,"Segoe UI",Tahoma,Arial,sans-serif';
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); }, lerp = function (a, b, x) { return a + (b - a) * x; };
  var ease = function (x) { return x * x * (3 - 2 * x); };
  var METAL = { Al: '#c3cad3', Cu: '#b87333', Fe: '#707882', Zn: '#a3adb7', Pb: '#5e6670' };
  function col(T, lo, hi, a) {
    var x = clamp((T - lo) / ((hi - lo) || 1), 0, 1);
    return 'rgba(' + Math.round(lerp(60, 235, x)) + ',' + Math.round(lerp(150, 90, x)) + ',' + Math.round(lerp(240, 70, x)) + ',' + (a || 0.85) + ')';
  }
  function prep(c, w, h) {
    var dpr = Math.min(2, g.devicePixelRatio || 1); c.width = w * dpr; c.height = h * dpr;
    var x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x;
  }
  function rrect(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }

  function Sim(sc, ch) {
    this.cx = prep(sc, W, H1); this.cy = prep(ch, W, H2); this.t = 0; this.running = false; this.speed = 1;
    this.spec = null; this.done = false; this.onDone = null; this.last = 0; var me = this; this._loop = function (now) { me.loop(now); };
  }
  Sim.prototype.load = function (spec) { this.spec = spec; this.t = 0; this.running = false; this.done = false; this.draw(); };
  Sim.prototype.play = function () {
    if (!this.spec) return;
    if (this.t >= this.spec.tMax) { this.t = 0; this.done = false; }
    this.running = true; this.last = performance.now(); requestAnimationFrame(this._loop);
  };
  Sim.prototype.pause = function () { this.running = false; };
  Sim.prototype.reset = function () { this.t = 0; this.running = false; this.done = false; this.draw(); };
  Sim.prototype.loop = function (now) {
    if (!this.running) return;
    var dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    this.t = Math.min(this.spec.tMax, this.t + dt * 6 * this.speed);
    if (this.t >= this.spec.tMax) { this.running = false; this.done = true; this.draw(); if (this.onDone) this.onDone(); return; }
    this.draw(); requestAnimationFrame(this._loop);
  };
  Sim.prototype.temp = function (t) {
    var s = this.spec; return t < s.tIns ? s.T0 : s.Tf + (s.T0 - s.Tf) * Math.exp(-(t - s.tIns) / s.tau);
  };

  Sim.prototype.draw = function () { if (!this.spec) return; this.drawScene(); this.drawChart(); };

  Sim.prototype.drawScene = function () {
    var x = this.cx, s = this.spec, t = this.t, T = this.temp(t), L = s.labels;
    x.clearRect(0, 0, W, H1); x.fillStyle = '#f6f8fb'; x.fillRect(0, 0, W, H1);
    x.fillStyle = '#d5dbe3'; x.fillRect(190, 238, 320, 8);
    // volume
    var ip = 0, vol = s.vol0;
    if (s.kind === 'pour') { ip = clamp((t - (s.tIns - 3)) / 3, 0, 1); vol = lerp(s.vol0, s.vol1, ip); }
    else if (s.kind === 'ice') { ip = clamp((t - (s.tIns - 2.5)) / 2.5, 0, 1); vol = lerp(s.vol0, s.vol1, clamp((t - s.tIns) / (s.tau * 2.2), 0, 1)); }
    else { ip = clamp((t - (s.tIns - 3)) / 3, 0, 1); vol = lerp(s.vol0, s.vol1, ip); }
    var surf = 227 - 140 * vol;
    // vessel
    x.lineWidth = 2; x.strokeStyle = '#8a94a3'; x.fillStyle = '#e9edf2'; rrect(x, 248, 68, 204, 168, 12); x.fill(); x.stroke();
    x.strokeStyle = '#c0c8d3'; x.fillStyle = '#ffffff'; rrect(x, 261, 78, 178, 150, 6); x.fill(); x.stroke();
    x.fillStyle = col(T, s.clo, s.chi); x.fillRect(262, surf, 176, 227 - surf);
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(262, surf); x.lineTo(438, surf); x.stroke();
    // thermometer
    var ty = lerp(212, 58, clamp((T - s.lo) / ((s.hi - s.lo) || 1), 0, 1));
    x.fillStyle = '#fff'; x.strokeStyle = '#7a8594'; x.lineWidth = 1.5; rrect(x, 285, 40, 12, 186, 6); x.fill(); x.stroke();
    x.fillStyle = '#d9382c'; x.fillRect(289, ty, 4, 214 - ty); x.beginPath(); x.arc(291, 218, 6, 0, 7); x.fill();
    // stirrer
    var sw = (t > s.tIns - 1 && t < s.tIns + s.tau * 3) ? Math.sin(t * 6) * 7 : 0;
    x.strokeStyle = '#6b7482'; x.lineWidth = 3; x.beginPath(); x.moveTo(350 + sw, 44); x.lineTo(350 + sw, 214); x.stroke();
    x.fillStyle = '#6b7482'; x.fillRect(340 + sw, 208, 20, 5);
    // added object
    if (s.kind === 'pour') this.drawPour(x, s, ip, surf);
    else if (s.kind === 'ice') this.drawIce(x, s, t, ip, surf);
    else this.drawMetal(x, s, t, ip);
    // readouts
    x.textAlign = 'left'; x.fillStyle = '#1c2430'; x.font = '700 24px ' + FONT; x.fillText('θ = ' + T.toFixed(1) + ' °C', 14, 124);
    x.font = '13px ' + FONT; x.fillStyle = '#5b6677'; x.fillText('t = ' + Math.round(t) + ' s', 14, 148);
    x.font = '13px ' + FONT; x.fillStyle = '#334155';
    (s.info || []).forEach(function (ln, i) { var y = 30 + i * 20, w = 0; if (ln[0]) { x.fillText(ln[0], 14, y); w = x.measureText(ln[0]).width + 8; } x.fillText(ln[1], 14 + w, y); });
  };

  Sim.prototype.drawPour = function (x, s, ip, surf) {
    var bw = 56, bh = 70, s1 = clamp(ip / 0.3, 0, 1), s2 = clamp((ip - 0.3) / 0.7, 0, 1);
    if (ip >= 1) return;
    var px = lerp(520, 418, ease(s1)), py = lerp(60, 42, ease(s1)), a = 1.15 * s2;
    if (ip > 0 && s2 > 0) {
      x.strokeStyle = col(s.srcT, s.clo, s.chi, .9); x.lineWidth = 5; x.beginPath(); x.moveTo(px - 3, py + 4); x.lineTo(px - 3, surf); x.stroke();
    }
    x.save(); x.translate(px, py); x.rotate(-a);
    x.fillStyle = col(s.srcT, s.clo, s.chi, .9); var lh = (bh - 8) * (1 - .9 * s2); x.fillRect(2, bh - lh - 2, bw - 4, lh);
    x.strokeStyle = '#6f7a8a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, bh); x.lineTo(bw, bh); x.lineTo(bw, 0); x.stroke();
    x.restore();
    if (ip === 0) { x.fillStyle = '#334155'; x.font = '12px ' + FONT; x.textAlign = 'center'; x.fillText(s.srcLabel, 548, 150); x.textAlign = 'left'; }
  };
  Sim.prototype.drawIce = function (x, s, t, ip, surf) {
    var p = t < s.tIns ? 0 : 1 - Math.exp(-(t - s.tIns) / (s.tau * 0.9)), size = 20 * (1 - p);
    if (size < 1.2 && t >= s.tIns) return;
    var xs = [368, 392, 414], y = lerp(18, surf - size * .6, ease(ip));
    x.lineWidth = 1.5; x.strokeStyle = '#8fbad1'; x.fillStyle = 'rgba(232,247,255,.95)';
    for (var i = 0; i < 3; i++) { var yy = y + (t >= s.tIns ? Math.sin(t * 2 + i) * 1.2 : 0) - (i === 1 ? 6 * (1 - ip) : 0); rrect(x, xs[i] - size / 2 + i * 2, yy, size, size, 3); x.fill(); x.stroke(); }
    if (ip === 0) { x.fillStyle = '#334155'; x.font = '12px ' + FONT; x.textAlign = 'center'; x.fillText(s.srcLabel, 548, 150); x.textAlign = 'left'; }
  };
  Sim.prototype.drawMetal = function (x, s, t, ip) {
    var bw = 46, bh = 32, y = lerp(8, 227 - bh, ease(ip)), mx = 392;
    if (t < s.tIns + 1) { x.strokeStyle = '#777'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(mx, 0); x.lineTo(mx, y); x.stroke(); }
    x.fillStyle = METAL[s.metal] || '#9aa4b0'; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; rrect(x, mx - bw / 2, y, bw, bh, 4); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(mx - bw / 2 + 4, y + 4, bw - 8, 5);
    if (ip === 0 || t < s.tIns) { x.fillStyle = '#1c2430'; x.font = '700 12px ' + FONT; x.textAlign = 'center'; x.fillText(s.metal, mx, y + bh / 2 + 4); x.textAlign = 'left'; }
    if (ip === 0) { x.fillStyle = '#334155'; x.font = '12px ' + FONT; x.textAlign = 'center'; x.fillText(s.srcLabel, 548, 150); x.textAlign = 'left'; }
  };

  Sim.prototype.drawChart = function () {
    var x = this.cy, s = this.spec, t = this.t, l = 56, r = 16, tp = 16, b = 36, pw = W - l - r, ph = H2 - tp - b, L = s.labels;
    var X = function (tt) { return l + tt / s.tMax * pw; }, Y = function (v) { return tp + (1 - (v - s.lo) / ((s.hi - s.lo) || 1)) * ph; };
    x.clearRect(0, 0, W, H2); x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H2);
    x.font = '11px ' + FONT; x.textAlign = 'right'; x.fillStyle = '#5b6677'; x.strokeStyle = '#e3e8ef'; x.lineWidth = 1;
    var step = (s.hi - s.lo) / 5;
    for (var i = 0; i <= 5; i++) { var v = s.lo + step * i, yy = Y(v); x.beginPath(); x.moveTo(l, yy); x.lineTo(l + pw, yy); x.stroke(); x.fillText(v.toFixed(1), l - 6, yy + 4); }
    x.textAlign = 'center';
    for (var k = 0; k <= 6; k++) { var tt = s.tMax * k / 6; x.fillText(Math.round(tt), X(tt), tp + ph + 15); }
    x.fillText(L.time, l + pw / 2, H2 - 5);
    x.save(); x.translate(12, tp + ph / 2); x.rotate(-Math.PI / 2); x.fillText(L.temp, 0, 0); x.restore();
    x.strokeStyle = '#94a3b8'; x.lineWidth = 1.5; x.strokeRect(l, tp, pw, ph);
    // insertion marker
    x.setLineDash([4, 4]); x.strokeStyle = '#a5b0c0'; x.beginPath(); x.moveTo(X(s.tIns), tp); x.lineTo(X(s.tIns), tp + ph); x.stroke();
    if (t > s.tIns + s.tau * 3.2) { x.strokeStyle = '#2f9e6b'; x.beginPath(); x.moveTo(l, Y(s.Tf)); x.lineTo(l + pw, Y(s.Tf)); x.stroke(); }
    x.setLineDash([]);
    x.textAlign = 'left'; x.fillStyle = '#7b8798'; x.fillText(L.add, X(s.tIns) + 4, tp + 11);
    // curve
    x.strokeStyle = '#d9482b'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(X(0), Y(this.temp(0)));
    for (var q = 0.5; q < t; q += 0.5) x.lineTo(X(q), Y(this.temp(q)));
    x.lineTo(X(t), Y(this.temp(t))); x.stroke();
    x.fillStyle = '#d9482b'; x.beginPath(); x.arc(X(t), Y(this.temp(t)), 4, 0, 7); x.fill();
    if (t > s.tIns + s.tau * 3.2) { x.fillStyle = '#2f9e6b'; x.textAlign = 'right'; x.font = '700 12px ' + FONT; x.fillText(L.eq + ' = ' + s.Tf.toFixed(1) + ' °C', l + pw - 6, Y(s.Tf) + (s.Tf > (s.lo + s.hi) / 2 ? 15 : -6)); }
  };

  g.Sim = Sim;
})(window);
