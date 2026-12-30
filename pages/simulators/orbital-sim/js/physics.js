/* =====================================================================
 * physics.js — Moteur physique : atome hydrogénoïde (équation de Schrödinger)
 * Ψ(n,l,m) = R_nl(r) · Y_lm(θ,φ)   — unités atomiques (a0 = 1)
 * Aucune dépendance. Fonctionne dans le navigateur et sous Node.js.
 * ===================================================================== */
(function (root) {
  'use strict';

  const A0 = 0.529177210903;      // rayon de Bohr (Å)
  const RY = 13.605693123;        // Rydberg (eV)
  const ME_AMU = 5.48579909e-4;   // masse de l'électron (uma)
  const LETTERS = 'spdfghik';

  const FACT = [1];
  for (let i = 1; i < 40; i++) FACT[i] = FACT[i - 1] * i;

  /* ---- Polynômes de Laguerre généralisés L_k^α(x) (récurrence stable) ---- */
  function laguerre(k, alpha, x) {
    if (k === 0) return 1;
    let l0 = 1, l1 = 1 + alpha - x;
    for (let j = 2; j <= k; j++) {
      const l2 = ((2 * j - 1 + alpha - x) * l1 - (j - 1 + alpha) * l0) / j;
      l0 = l1; l1 = l2;
    }
    return l1;
  }

  /* ---- Fonction radiale normalisée : ∫ R² r² dr = 1  (Zp = Z/k, a0 = 1) ---- */
  function radialNorm(n, l, Zp) {
    return Math.sqrt(Math.pow(2 * Zp / n, 3) * FACT[n - l - 1] / (2 * n * FACT[n + l]));
  }
  function radial(n, l, Zp, r, norm) {
    const rho = 2 * Zp * r / n;
    const N = norm === undefined ? radialNorm(n, l, Zp) : norm;
    return N * Math.exp(-rho / 2) * Math.pow(rho, l) * laguerre(n - l - 1, 2 * l + 1, rho);
  }

  /* ---- Polynômes de Legendre associés P_l^m(x), m ≥ 0, SANS phase de Condon-Shortley ---- */
  function plm(l, m, x) {
    let pmm = 1;
    if (m > 0) {
      const s = Math.sqrt(Math.max(0, 1 - x * x));
      let f = 1;
      for (let i = 1; i <= m; i++) { pmm *= f * s; f += 2; }
    }
    if (l === m) return pmm;
    let pm1 = x * (2 * m + 1) * pmm;
    if (l === m + 1) return pm1;
    let pll = 0;
    for (let ll = m + 2; ll <= l; ll++) {
      pll = (x * (2 * ll - 1) * pm1 - (ll + m - 1) * pmm) / (ll - m);
      pmm = pm1; pm1 = pll;
    }
    return pll;
  }
  function ylmNorm(l, am) {
    return Math.sqrt((2 * l + 1) / (4 * Math.PI) * FACT[l - am] / FACT[l + am]);
  }

  /* ---- Évaluation Ψ d'une composante en un point (écrit [re, im] dans out) ----
   * comp = {n,l,m,Zp,coef,pos:[x,y,z],complex}   (coordonnées en a0) */
  function psiAt(c, x, y, z, out) {
    x -= c.pos[0]; y -= c.pos[1]; z -= c.pos[2];
    const r = Math.sqrt(x * x + y * y + z * z);
    const R = radial(c.n, c.l, c.Zp, r, c._rn);
    const m = c.m, am = Math.abs(m), l = c.l;
    const ct = r > 1e-12 ? z / r : 1;
    const P = plm(l, am, ct) * c._yn;
    const k = c.coef * R * P;
    if (am === 0) { out[0] = k; out[1] = 0; return; }
    const phi = Math.atan2(y, x);
    if (c.complex) {
      // Y_l^{m} = (-1)^m N P e^{imφ} (m>0) ; Y_l^{-m} = N P e^{-imφ}
      const sgn = m > 0 ? ((am & 1) ? -1 : 1) : 1;
      const a = m * phi;
      out[0] = sgn * k * Math.cos(a); out[1] = sgn * k * Math.sin(a);
    } else {
      const s2 = Math.SQRT2 * k;
      out[0] = m > 0 ? s2 * Math.cos(am * phi) : s2 * Math.sin(am * phi);
      out[1] = 0;
    }
  }
  function prepComp(c) {
    c._rn = radialNorm(c.n, c.l, c.Zp);
    c._yn = ylmNorm(c.l, Math.abs(c.m));
    return c;
  }

  /* ---- Étendue spatiale : rayon contenant 99.95 % de la probabilité radiale ---- */
  function radialExtent(n, l, Zp, frac) {
    frac = frac || 0.9995;
    const rmax = Math.max(10 * n * n / Zp, 6);
    const steps = 6000, dr = rmax / steps, nrm = radialNorm(n, l, Zp);
    let cum = 0;
    for (let i = 0; i < steps; i++) {
      const r = (i + 0.5) * dr, R = radial(n, l, Zp, r, nrm);
      cum += R * R * r * r * dr;
      if (cum >= frac) return r;
    }
    return rmax;
  }

  /* ---- Champ 3D : grille N³ de [-L, L]³ (a0). Ordre x le plus rapide. ---- */
  function computeField(comps, N, L, complex) {
    const total = N * N * N;
    const re = new Float32Array(total);
    const im = complex ? new Float32Array(total) : null;
    const dens = new Float32Array(total);
    const out = [0, 0], tmp = [0, 0];
    const step = 2 * L / N;
    comps.forEach(prepComp);
    let maxD = 0, idx = 0;
    for (let iz = 0; iz < N; iz++) {
      const z = -L + (iz + 0.5) * step;
      for (let iy = 0; iy < N; iy++) {
        const y = -L + (iy + 0.5) * step;
        for (let ix = 0; ix < N; ix++, idx++) {
          const x = -L + (ix + 0.5) * step;
          let a = 0, b = 0;
          for (let k = 0; k < comps.length; k++) {
            psiAt(comps[k], x, y, z, tmp);
            a += tmp[0]; b += tmp[1];
          }
          re[idx] = a; if (im) im[idx] = b;
          const d = a * a + b * b;
          dens[idx] = d;
          if (d > maxD) maxD = d;
        }
      }
    }
    const dV = step * step * step;
    let sum = 0;
    for (let i = 0; i < total; i++) sum += dens[i];
    const f = { N, L, re, im, dens, maxD, psiMax: Math.sqrt(maxD), dV, norm: sum * dV, complex: !!complex };
    buildStats(f);
    return f;
  }

  /* Tri des densités → probabilité englobée par un seuil Ψ² */
  function buildStats(f) {
    const sorted = Float32Array.from(f.dens).sort();
    const n = sorted.length;
    const cum = new Float64Array(n + 1);
    for (let i = n - 1; i >= 0; i--) cum[i] = cum[i + 1] + sorted[i];
    f.sorted = sorted; f.cum = cum; f.cumTotal = cum[0];
  }
  function probEnclosed(f, thr) {            // fraction de probabilité où Ψ² ≥ thr
    const s = f.sorted; let lo = 0, hi = s.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (s[mid] < thr) lo = mid + 1; else hi = mid; }
    return f.cumTotal > 0 ? f.cum[lo] / f.cumTotal : 0;
  }
  function thresholdForProb(f, p) {          // seuil Ψ² qui englobe la fraction p
    const s = f.sorted; let lo = 0, hi = s.length - 1;
    while (lo < hi) {                        // cum décroît avec l'indice
      const mid = (lo + hi) >> 1;
      if (f.cum[mid] / f.cumTotal > p) lo = mid + 1; else hi = mid;
    }
    return Math.max(s[lo], 1e-30);
  }

  /* ---- Échantillonnage Monte-Carlo de |Ψ|² (CDF sur la grille) ---- */
  function makeSampler(f) {
    const d = f.dens, n = d.length, cdf = new Float64Array(n);
    let s = 0;
    for (let i = 0; i < n; i++) { s += d[i]; cdf[i] = s; }
    return { cdf, total: s };
  }
  function samplePoints(f, sampler, count) {
    const { N, L } = f, step = 2 * L / N;
    const pos = new Float32Array(count * 3), phase = new Float32Array(count);
    const cdf = sampler.cdf, tot = sampler.total, n = cdf.length;
    for (let k = 0; k < count; k++) {
      const u = Math.random() * tot;
      let lo = 0, hi = n - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid; }
      const ix = lo % N, iy = ((lo / N) | 0) % N, iz = (lo / (N * N)) | 0;
      pos[3 * k] = -L + (ix + Math.random()) * step;
      pos[3 * k + 1] = -L + (iy + Math.random()) * step;
      pos[3 * k + 2] = -L + (iz + Math.random()) * step;
      phase[k] = f.im ? Math.atan2(f.im[lo], f.re[lo]) : (f.re[lo] >= 0 ? 0 : Math.PI);
    }
    return { pos, phase };
  }

  /* ---- Lecture de Ψ par interpolation trilinéaire (coord. a0) ---- */
  function sampleField(f, x, y, z) {
    const { N, L } = f, step = 2 * L / N;
    let fx = (x + L) / step - 0.5, fy = (y + L) / step - 0.5, fz = (z + L) / step - 0.5;
    fx = Math.min(Math.max(fx, 0), N - 1.001); fy = Math.min(Math.max(fy, 0), N - 1.001); fz = Math.min(Math.max(fz, 0), N - 1.001);
    const x0 = fx | 0, y0 = fy | 0, z0 = fz | 0, tx = fx - x0, ty = fy - y0, tz = fz - z0;
    function tri(a) {
      if (!a) return 0;
      const g = (i, j, k) => a[((z0 + k) * N + (y0 + j)) * N + (x0 + i)];
      const c00 = g(0, 0, 0) * (1 - tx) + g(1, 0, 0) * tx, c10 = g(0, 1, 0) * (1 - tx) + g(1, 1, 0) * tx;
      const c01 = g(0, 0, 1) * (1 - tx) + g(1, 0, 1) * tx, c11 = g(0, 1, 1) * (1 - tx) + g(1, 1, 1) * tx;
      return (c00 * (1 - ty) + c10 * ty) * (1 - tz) + (c01 * (1 - ty) + c11 * ty) * tz;
    }
    return [tri(f.re), tri(f.im)];
  }

  /* ---- Analyse radiale ---- */
  function radialInfo(n, l, Zp) {
    const ext = radialExtent(n, l, Zp, 0.9999);
    const nrm = radialNorm(n, l, Zp);
    const M = 12000, rmax = ext * 1.15;
    const nodes = [];
    let prev = radial(n, l, Zp, 1e-7, nrm), pr = 1e-7, best = 0, rBest = 0;
    for (let i = 1; i <= M; i++) {
      const r = rmax * i / M, v = radial(n, l, Zp, r, nrm);
      const P = v * v * r * r;
      if (P > best) { best = P; rBest = r; }
      if (prev * v < 0) {                    // racine par bissection
        let a = pr, b = r, fa = prev;
        for (let k = 0; k < 50; k++) {
          const c = 0.5 * (a + b), fc = radial(n, l, Zp, c, nrm);
          if (fa * fc <= 0) b = c; else { a = c; fa = fc; }
        }
        nodes.push(0.5 * (a + b));
      }
      prev = v; pr = r;
    }
    const ll = l * (l + 1);
    return {
      nodes, rMostProbable: rBest, rExtent: ext,
      rMean: (3 * n * n - ll) / (2 * Zp),
      r2Mean: n * n * (5 * n * n + 1 - 3 * ll) / (2 * Zp * Zp),
      invR: Zp / (n * n)
    };
  }
  function radialCurves(n, l, Zp, rmax, pts) {
    const nrm = radialNorm(n, l, Zp), r = [], R = [], P = [];
    for (let i = 0; i <= pts; i++) {
      const x = rmax * i / pts, v = radial(n, l, Zp, x, nrm);
      r.push(x); R.push(v); P.push(v * v * x * x);
    }
    return { r, R, P };
  }

  /* ---- Éléments nodaux angulaires ---- */
  function angularNodes(l, m, complex) {
    const am = Math.abs(m), cones = [];
    let prev = plm(l, am, -1 + 1e-6), px = -1 + 1e-6;
    const M = 4000;
    for (let i = 1; i <= M; i++) {
      const x = -1 + 1e-6 + (2 - 2e-6) * (i + 0.5137) / M, v = plm(l, am, Math.min(x, 1 - 1e-9));
      if (prev * v < 0) {
        let a = px, b = x, fa = prev;
        for (let k = 0; k < 50; k++) {
          const c = 0.5 * (a + b), fc = plm(l, am, c);
          if (fa * fc <= 0) b = c; else { a = c; fa = fc; }
        }
        cones.push(Math.acos(0.5 * (a + b)) * 180 / Math.PI);
      }
      prev = v; px = x;
    }
    cones.sort((a, b) => a - b);
    return { planes: complex ? 0 : am, cones, total: (complex ? 0 : am) + cones.length };
  }

  /* ---- Nomenclature ---- */
  const SUB = {
    1: { '-1': 'y', '0': 'z', '1': 'x' },
    2: { '-2': 'xy', '-1': 'yz', '0': 'z²', '1': 'xz', '2': 'x²−y²' },
    3: { '-3': 'y(3x²−y²)', '-2': 'xyz', '-1': 'yz²', '0': 'z³', '1': 'xz²', '2': 'z(x²−y²)', '3': 'x(x²−3y²)' }
  };
  function orbitalName(n, l, m, complex) {
    const L = LETTERS[l] || '?';
    if (l === 0) return n + 's';
    if (complex || !SUB[l]) return n + L + '(m=' + (m > 0 ? '+' : '') + m + ')';
    return n + L + '_' + SUB[l][String(m)];
  }
  function psiLabel(n, l, m) { return 'Ψ(' + n + ',' + l + ',' + (m > 0 ? '+' : '') + m + ')'; }

  /* ---- Énergie (eV) avec masse réduite : k = 1 + me/M ---- */
  function energy(n, Z, k) { return -RY * Z * Z / (n * n * (k || 1)); }
  function reducedMassFactor(massAmu) { return massAmu > 0 ? 1 + ME_AMU / massAmu : 1; }

  const api = {
    A0, RY, ME_AMU, LETTERS, laguerre, radial, radialNorm, plm, ylmNorm, psiAt, prepComp,
    radialExtent, computeField, probEnclosed, thresholdForProb, makeSampler, samplePoints, sampleField,
    radialInfo, radialCurves, angularNodes, orbitalName, psiLabel, energy, reducedMassFactor
  };
  root.Phys = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
