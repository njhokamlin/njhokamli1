/* ==========================================================================
 *  QUANTUM ATOM LAB — script.js
 *  Sections:
 *   0 Helpers · 1 Localisation · 2 Elements (H…Z>118) · 3 Extended Aufbau/Madelung
 *   4 Slater Zeff · 5 Orbital sampler (hydrogenic ψ, real harmonics s,p,d,f,g)
 *   6 Nuclear model (SEMF + shells) · 7 State · 8 Theme/sprites · 9 Renderer
 *   10 Decay engine & FX pool · 11 UI · 12 Main loop
 *
 *  Performance: single 2D canvas, pre-sampled particle pools (zero per-frame
 *  allocation in hot loops), batched rect paths, counting-sort for nucleons,
 *  sprite caches, pooled FX objects and an adaptive particle budget.
 * ========================================================================== */
(() => {
'use strict';

/* ============================ 0. HELPERS ============================ */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TAU = Math.PI * 2;
const sup = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const v = parseInt(h, 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgbStr = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const LIMITS = { Z: 220, N: 400, E: 240 };
const dirty = { cloud: true, info: true };

/* ============================ 1. LOCALISATION ============================ */
const I18N = { data: null, lang: 'en' };
const langData = () => I18N.data && I18N.data.languages && I18N.data.languages[I18N.lang];
function t(k, def) { const L = langData(); const v = L && L.ui && L.ui[k]; return v !== undefined ? v : (def !== undefined ? def : k); }
async function loadLang() {
  try { const r = await fetch('lang.json'); I18N.data = await r.json(); }
  catch (e) { console.warn('lang.json not loaded (use a local server). Falling back to built-in English.', e); }
}
function applyLang(code) {
  if (I18N.data && I18N.data.languages[code]) I18N.lang = code;
  const meta = (langData() && langData().meta) || {};
  document.documentElement.lang = I18N.lang;
  document.documentElement.dir = meta.dir || 'ltr';
  $$('[data-i18n]').forEach(el => { if (el.dataset.def === undefined) el.dataset.def = el.textContent; el.textContent = t(el.dataset.i18n, el.dataset.def); });
  $$('[data-i18n-ph]').forEach(el => { if (el.dataset.def === undefined) el.dataset.def = el.placeholder; el.placeholder = t(el.dataset.i18nPh, el.dataset.def); });
  $$('[data-i18n-title]').forEach(el => { if (el.dataset.def === undefined) el.dataset.def = el.title; el.title = t(el.dataset.i18nTitle, el.dataset.def); el.setAttribute('aria-label', el.title); });
  try { localStorage.setItem('qal-lang', I18N.lang); } catch (e) {}
  dirty.info = true; renderLog(); updateLabInfo();
}

/* ============================ 2. ELEMENTS ============================ */
const SYM = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
const NAMES_EN = 'Hydrogen Helium Lithium Beryllium Boron Carbon Nitrogen Oxygen Fluorine Neon Sodium Magnesium Aluminium Silicon Phosphorus Sulfur Chlorine Argon Potassium Calcium Scandium Titanium Vanadium Chromium Manganese Iron Cobalt Nickel Copper Zinc Gallium Germanium Arsenic Selenium Bromine Krypton Rubidium Strontium Yttrium Zirconium Niobium Molybdenum Technetium Ruthenium Rhodium Palladium Silver Cadmium Indium Tin Antimony Tellurium Iodine Xenon Caesium Barium Lanthanum Cerium Praseodymium Neodymium Promethium Samarium Europium Gadolinium Terbium Dysprosium Holmium Erbium Thulium Ytterbium Lutetium Hafnium Tantalum Tungsten Rhenium Osmium Iridium Platinum Gold Mercury Thallium Lead Bismuth Polonium Astatine Radon Francium Radium Actinium Thorium Protactinium Uranium Neptunium Plutonium Americium Curium Berkelium Californium Einsteinium Fermium Mendelevium Nobelium Lawrencium Rutherfordium Dubnium Seaborgium Bohrium Hassium Meitnerium Darmstadtium Roentgenium Copernicium Nihonium Flerovium Moscovium Livermorium Tennessine Oganesson'.split(' ');
/* IUPAC systematic nomenclature for Z > 118 (e.g. 119 → Ununennium, Uue) */
const ROOTS = ['nil', 'un', 'bi', 'tri', 'quad', 'pent', 'hex', 'sept', 'oct', 'enn'], RL = 'nubtqphsoe';
function sysName(z) { let s = String(z).split('').map(d => ROOTS[+d]).join(''); if (s.endsWith('i')) s = s.slice(0, -1); s += 'ium'; return s[0].toUpperCase() + s.slice(1); }
function sysSym(z) { const s = String(z).split('').map(d => RL[+d]).join(''); return s[0].toUpperCase() + s.slice(1); }
const elSym = z => z === 0 ? 'n' : z <= 118 ? SYM[z - 1] : sysSym(z);
function elName(z) {
  if (z === 0) return t('el.neutron', 'Neutron');
  const L = langData();
  if (L && L.elements && L.elements[z - 1]) return L.elements[z - 1];
  if (z <= 118) return NAMES_EN[z - 1];
  return I18N.lang === 'en' ? sysName(z) : t('el.hyp', 'Element {z}').replace('{z}', z) + ' (' + sysName(z) + ')';
}
function findElement(q) {
  q = q.trim().toLowerCase(); if (!q) return -1;
  if (/^\d+$/.test(q)) return clamp(+q, 0, LIMITS.Z);
  for (let z = 1; z <= LIMITS.Z; z++) if (elSym(z).toLowerCase() === q || elName(z).toLowerCase() === q || (z <= 118 && NAMES_EN[z - 1].toLowerCase() === q) || (z > 118 && sysName(z).toLowerCase() === q)) return z;
  return -1;
}

/* ============================ 3. EXTENDED AUFBAU / MADELUNG ============================ */
/* Sub-shells sorted by (n+l, then n). Supports l = s,p,d,f,g and n ≤ 12 → Z up to ~240.
   Capacity sums: …(n+l=8) ends at Z=120, (n+l=9) at 170, (n+l=10) at 220. */
const LET = 'spdfg';
const SUBSHELLS = (() => { const a = []; for (let n = 1; n <= 12; n++) for (let l = 0; l <= Math.min(n - 1, 4); l++) a.push({ n, l, cap: 2 * (2 * l + 1), key: n + LET[l] }); return a.sort((p, q) => (p.n + p.l) - (q.n + q.l) || p.n - q.n); })();
/* Known experimental exceptions for NEUTRAL atoms (Z ≤ 118): [from, to, electrons moved] */
const EXC = { 24: [['4s', '3d', 1]], 29: [['4s', '3d', 1]], 41: [['5s', '4d', 1]], 42: [['5s', '4d', 1]], 44: [['5s', '4d', 1]], 45: [['5s', '4d', 1]], 46: [['5s', '4d', 2]], 47: [['5s', '4d', 1]], 57: [['4f', '5d', 1]], 58: [['4f', '5d', 1]], 64: [['4f', '5d', 1]], 78: [['6s', '5d', 1]], 79: [['6s', '5d', 1]], 89: [['5f', '6d', 1]], 90: [['5f', '6d', 2]], 91: [['5f', '6d', 1]], 92: [['5f', '6d', 1]], 93: [['5f', '6d', 1]], 96: [['5f', '6d', 1]], 103: [['6d', '7p', 1]] };
function electronConfig(e, Z) {
  const occ = {}; let rem = e;
  for (const s of SUBSHELLS) { if (rem <= 0) break; const o = Math.min(s.cap, rem); occ[s.key] = o; rem -= o; }
  if (e === Z && EXC[Z]) for (const [f, to, c] of EXC[Z]) { occ[f] = (occ[f] || 0) - c; occ[to] = (occ[to] || 0) + c; }
  return SUBSHELLS.filter(s => occ[s.key] > 0).map(s => ({ n: s.n, l: s.l, key: s.key, occ: occ[s.key], cap: s.cap }));
}
const NOBLE = [[168, 'Uho'], [118, 'Og'], [86, 'Rn'], [54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']];
const sortDisp = cfg => cfg.slice().sort((a, b) => a.n - b.n || a.l - b.l);
const shHTML = s => `<span class="sh">${s.key}<sup>${s.occ}</sup></span>`;
function shorthandHTML(disp, e) {
  for (const [nz, sym] of NOBLE) if (e > nz) {
    let c = 0; const core = new Set();
    for (const s of SUBSHELLS) { if (c >= nz) break; core.add(s.key); c += s.cap; }
    return `<span class="sh">[${sym}]</span>` + disp.filter(s => !core.has(s.key)).map(shHTML).join('');
  }
  return disp.map(shHTML).join('');
}

/* ============================ 4. SLATER EFFECTIVE CHARGE ============================ */
const nStar = n => n <= 3 ? n : n === 4 ? 3.7 : n === 5 ? 4.0 : n === 6 ? 4.2 : 4.2 + 0.2 * (n - 6);
function slaterZeff(cfg, Z) {
  const grp = s => s.n * 10 + (s.l <= 1 ? 0 : s.l);
  return cfg.map(s => {
    let sg = 0; const g = grp(s);
    for (const o of cfg) {
      const cnt = o.occ - (o === s ? 1 : 0), og = grp(o);
      if (og === g) sg += cnt * (s.n === 1 ? 0.30 : 0.35);
      else if (s.l <= 1) { if (o.n === s.n - 1) sg += cnt * 0.85; else if (o.n < s.n - 1) sg += cnt; }
      else if (og < g) sg += cnt;
    }
    return Math.max(0.6, Z - sg);
  });
}

/* ============================ 5. ORBITAL SAMPLER ============================ */
/* ψ(r,θ,φ) = R_nl(r) · Y_lm(θ,φ). Radial part: exact hydrogenic form
   e^{-ρ/2} ρ^l L^{2l+1}_{n-l-1}(ρ), ρ = 2r/n, sampled by inverse CDF of r²R².
   Angular part: real harmonics (unnormalised polynomials) sampled by rejection.
   Samples are normalised so <r> = 1; renderer scales them per sub-shell. */
const ANG = [
  [() => 1],
  [(x, y) => y, (x, y, z) => z, x => x],
  [(x, y) => x * y, (x, y, z) => y * z, (x, y, z) => 3 * z * z - 1, (x, y, z) => x * z, (x, y) => x * x - y * y],
  [(x, y) => y * (3 * x * x - y * y), (x, y, z) => x * y * z, (x, y, z) => y * (5 * z * z - 1), (x, y, z) => z * (5 * z * z - 3), (x, y, z) => x * (5 * z * z - 1), (x, y, z) => z * (x * x - y * y), x_ => x_ * 0],
  [(x, y) => x * y * (x * x - y * y), (x, y, z) => y * z * (3 * x * x - y * y), (x, y, z) => x * y * (7 * z * z - 1), (x, y, z) => y * z * (7 * z * z - 3), (x, y, z) => 35 * z ** 4 - 30 * z * z + 3, (x, y, z) => x * z * (7 * z * z - 3), (x, y, z) => (x * x - y * y) * (7 * z * z - 1), (x, y, z) => x * z * (x * x - 3 * y * y), (x, y) => x ** 4 - 6 * x * x * y * y + y ** 4]
];
ANG[3][6] = (x, y) => x * (x * x - 3 * y * y);
function laguerre(k, a, x) { if (k === 0) return 1; let p0 = 1, p1 = 1 + a - x; for (let i = 1; i < k; i++) { const p2 = ((2 * i + 1 + a - x) * p1 - (i + a) * p0) / (i + 1); p0 = p1; p1 = p2; } return p1; }
const RAD_CACHE = new Map();
function radialTable(n, l) {
  const key = n * 10 + l; let T = RAD_CACHE.get(key); if (T) return T;
  const G = 900, rhoMax = 6 * n + 30, dr = rhoMax / G;
  const cdf = new Float64Array(G + 1), sign = new Int8Array(G + 1), Rv = new Float64Array(G + 1);
  let sumP = 0, sumRP = 0;
  for (let i = 0; i <= G; i++) {
    const rho = i * dr, R = Math.exp(-rho / 2) * Math.pow(rho, l) * laguerre(n - l - 1, 2 * l + 1, rho);
    Rv[i] = R; sign[i] = R >= 0 ? 1 : -1;
    const p = rho * rho * R * R; sumP += p; sumRP += rho * p; cdf[i] = sumP;
  }
  for (let i = 0; i <= G; i++) cdf[i] /= sumP;
  const mean = sumRP / sumP, nodes = [];
  for (let i = 1; i <= G; i++) if (Rv[i - 1] * Rv[i] < 0) nodes.push(((i - 1) + Math.abs(Rv[i - 1]) / (Math.abs(Rv[i - 1]) + Math.abs(Rv[i]))) * dr / mean);
  T = { G, dr, cdf, sign, mean, nodes }; RAD_CACHE.set(key, T); return T;
}
function sampleRho(T, u) {
  let lo = 0, hi = T.G; while (lo < hi) { const mid = (lo + hi) >> 1; if (T.cdf[mid] < u) lo = mid + 1; else hi = mid; }
  const c0 = lo > 0 ? T.cdf[lo - 1] : 0, c1 = T.cdf[lo], f = c1 > c0 ? (u - c0) / (c1 - c0) : 0;
  return (lo - 1 + f + 1 * (lo === 0 ? 1 : 0)) * T.dr;
}
const ORB_CACHE = new Map();
function genOrbital(n, l, m, P) {
  const key = n + ',' + l + ',' + m + ',' + P; let o = ORB_CACHE.get(key); if (o) return o;
  if (ORB_CACHE.size > 260) ORB_CACHE.clear();
  const T = radialTable(n, l), f = ANG[l][m + l], rnd = mulberry32((n * 131 + l * 17 + m + 50) * 7919);
  let fmax = 1e-9;
  for (let i = 0; i < 3000; i++) { const z = 2 * rnd() - 1, a = TAU * rnd(), s = Math.sqrt(1 - z * z); fmax = Math.max(fmax, Math.abs(f(s * Math.cos(a), s * Math.sin(a), z))); }
  const fm2 = fmax * fmax * 1.17;
  const xyz = new Float32Array(P * 3), sg = new Int8Array(P);
  for (let i = 0; i < P; i++) {
    let rho, r; do { rho = Math.max(0, sampleRho(T, rnd())); r = rho / T.mean; } while (r > 3.4);
    let x, y, z, fv;
    for (let tries = 0; tries < 200; tries++) {
      z = 2 * rnd() - 1; const a = TAU * rnd(), s = Math.sqrt(1 - z * z); x = s * Math.cos(a); y = s * Math.sin(a);
      fv = f(x, y, z); if (l === 0 || rnd() * fm2 <= fv * fv) break;
    }
    xyz[i * 3] = x * r; xyz[i * 3 + 1] = -z * r; xyz[i * 3 + 2] = y * r;   /* z_math → screen up */
    sg[i] = T.sign[Math.min(T.G, Math.round(rho / T.dr))] * (fv >= 0 ? 1 : -1);
  }
  o = { xyz, sg, P, nodes: T.nodes }; ORB_CACHE.set(key, o); return o;
}

/* ============================ 6. NUCLEAR MODEL ============================ */
/* Bethe–Weizsäcker liquid drop + Gaussian shell bonus near magic numbers + pairing.
   Q-values from mass excesses; half-lives from Viola–Seaborg (α), calibrated
   Sargent-like law (β), and a fissility law (SF). Educational approximation. */
const MZ = [2, 8, 20, 28, 50, 82, 114], MN = [2, 8, 20, 28, 50, 82, 126, 184];
const gm = (x, M) => { let d = 1e9; for (const m of M) d = Math.min(d, Math.abs(x - m)); return Math.exp(-d * d / 1.8); };
const LIGHT = { '1,1': 2.224, '1,2': 8.482, '2,1': 7.718, '2,2': 28.296 };
function binding(Z, N) {
  if (Z < 0 || N < 0) return 0; const A = Z + N; if (A < 2) return 0;
  const k = Z + ',' + N; if (LIGHT[k] !== undefined) return LIGHT[k]; if (A < 4) return 0;
  const a3 = Math.cbrt(A);
  let B = 15.75 * A - 17.8 * a3 * a3 - 0.711 * Z * (Z - 1) / a3 - 23.7 * (A - 2 * Z) ** 2 / A;
  const pair = ((Z & 1) === 0 && (N & 1) === 0) ? 1 : ((Z & 1) && (N & 1)) ? -1 : 0;
  B += pair * 11.18 / Math.sqrt(A) + 1.6 * (gm(Z, MZ) + gm(N, MN));
  return Math.max(0, B);
}
const D_H = 7.28897, D_N = 8.07132, D_HE4 = 2.4249, M_E2 = 1.022;
const massExcess = (Z, N) => Z * D_H + N * D_N - binding(Z, N);
function analyze(Z, N) {
  const A = Z + N, out = { A, ba: binding(Z, N) / Math.max(1, A), zs: A / (1.98 + 0.0155 * Math.pow(A, 2 / 3)), ch: [], best: null, stable: true, score: 100, status: 'stable', logT: 99 };
  const ch = out.ch, B = binding(Z, N);
  if (A >= 2 && B <= 0) ch.push({ mode: Z > N ? 'p' : 'n', logT: -22, Q: 0 });
  else {
    const M = massExcess(Z, N);
    if (N >= 1 && A >= 2) { const S = massExcess(Z, N - 1) + D_N - M; if (S < 0) ch.push({ mode: 'n', logT: -21, Q: -S }); }
    if (Z >= 1 && A >= 2) { const S = massExcess(Z - 1, N) + D_H - M; if (S < 0) ch.push({ mode: 'p', logT: -21, Q: -S }); }
    if (Z >= 2 && N >= 2) { const Q = M - massExcess(Z - 2, N - 2) - D_HE4; if (Q > 0) ch.push({ mode: 'alpha', logT: Math.max(-21, (1.66175 * Z - 8.5166) / Math.sqrt(Q) - 0.20228 * Z - 33.9069), Q }); }
    if (N >= 1) { const Q = M - massExcess(Z + 1, N - 1); if (Q > 0.05) ch.push({ mode: 'betam', logT: Math.max(-6, 2.37 - 3.9 * Math.log10(Q)), Q }); }
    if (Z >= 1) {
      const Qec = M - massExcess(Z - 1, N + 1), Qb = Qec - M_E2;
      if (Qb > 0.05) ch.push({ mode: 'betap', logT: Math.max(-6, 2.37 - 3.9 * Math.log10(Qb)), Q: Qb });
      else if (Qec > 0.05) ch.push({ mode: 'ec', logT: Math.max(-6, 3.1 - 3.9 * Math.log10(Qec)), Q: Qec });
    }
    if (Z >= 70) { const I = (N - Z) / A, x = (Z * Z / A) / (50.88 * (1 - 1.7826 * I * I)), lt = Math.max(-21, 23.5 - 240 * (x - 0.77)); if (lt < 60) ch.push({ mode: 'sf', logT: lt, Q: x }); }
  }
  if (ch.length) {
    out.best = ch.reduce((a, b) => b.logT < a.logT ? b : a);
    let w = 0; for (const c of ch) { c.w = Math.pow(10, out.best.logT - c.logT); w += c.w; }
    out.logT = out.best.logT - Math.log10(w);
    out.stable = out.logT > 17.5;
  }
  if (out.stable) { out.status = 'stable'; out.score = 100; }
  else {
    out.score = clamp(Math.round((out.logT + 21) / 38.5 * 100), 1, 99);
    out.status = out.logT <= -20 ? 'unbound' : out.logT < -3 ? 'very' : out.logT > 7.5 ? 'long' : 'unstable';
  }
  return out;
}
function mostStableN(Z) {
  if (Z <= 1) return Z === 1 ? 0 : 1;
  let bN = Z, bK = -1e9;
  for (let N = Math.max(0, Z - 3); N <= Math.min(LIMITS.N, Math.round(Z * 2.7) + 6); N++) {
    const a = analyze(Z, N), lt = a.stable ? 99 : a.logT, A = Z + N;
    const k = lt * 100 - Math.abs(Z - A / (1.98 + 0.0155 * Math.pow(A, 2 / 3))) + (a.stable ? a.ba : 0);
    if (k > bK) { bK = k; bN = N; }
  }
  return bN;
}
function fmtN(v) { return v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2); }
function fmtT(lt) {
  if (lt < -21.5) return '<1 zs';
  const U = [[-24, 'ys'], [-21, 'zs'], [-18, 'as'], [-15, 'fs'], [-12, 'ps'], [-9, 'ns'], [-6, 'µs'], [-3, 'ms']];
  if (lt < 0) { for (let i = 0; i < U.length; i++) { const nx = i + 1 < U.length ? U[i + 1][0] : 0; if (lt < nx) return fmtN(Math.pow(10, lt - U[i][0])) + ' ' + U[i][1]; } }
  const s = Math.pow(10, lt);
  if (s < 60) return fmtN(s) + ' s'; if (s < 3600) return fmtN(s / 60) + ' min'; if (s < 86400) return fmtN(s / 3600) + ' h';
  if (s < 3.156e7) return fmtN(s / 86400) + ' d'; const y = s / 3.156e7;
  if (y < 1e3) return fmtN(y) + ' y'; if (y < 1e6) return fmtN(y / 1e3) + ' ky'; if (y < 1e9) return fmtN(y / 1e6) + ' My'; if (y < 1e12) return fmtN(y / 1e9) + ' Gy';
  return '10^' + lt.toFixed(1) + ' s';
}

/* ============================ 7. STATE ============================ */
const state = { Z: 6, N: 6, e: 6, scale: 1, mode: 'atom', lab: { n: 3, l: 1, m: 0 }, orbitalScope: 'selected', orbitalStyle: 'shape', excited: false, rotate: true, nucleus: true, clouds: true, nodes: true, lockNeutral: true, hud: false };
const D = { A: 12, nucR: 10, cfg: [], cfgDisp: [], zeff: [], Rsub: [], Rmax: 45, an: null };
const Q = { mode: 'auto', budget: 6000, max: 14000 };
const QPRESET = { low: 2500, medium: 6000, high: 14000 };
const POOL = 3600, LAB_POOL = 14000, MAXA = 640;
const CL = { subs: [], lab: null, count: 0 };
const NUC = { n: 0, x: new Float32Array(MAXA), y: new Float32Array(MAXA), z: new Float32Array(MAXA), t: new Uint8Array(MAXA), phx: new Float32Array(MAXA), phy: new Float32Array(MAXA), phz: new Float32Array(MAXA), sx: new Float32Array(MAXA), sy: new Float32Array(MAXA), sz: new Float32Array(MAXA) };
{ const r = mulberry32(42); for (let i = 0; i < MAXA; i++) { NUC.phx[i] = r() * TAU; NUC.phy[i] = r() * TAU; NUC.phz[i] = r() * TAU; } }
const DEC = { anim: null, chain: false, steps: 0, wait: 0, shake: 0, flash: 0, log: [], origin: { Z: 6, N: 6, e: 6 } };

function recompute() {
  const { Z, N, e } = state, A = Math.max(1, Z + N);
  D.A = A; D.nucR = 2 + 2.4 * Math.cbrt(A);
  D.cfg = electronConfig(e, Z); D.cfgDisp = sortDisp(D.cfg);
  D.zeff = slaterZeff(D.cfg, Z);
  D.Rsub = D.cfg.map((s, i) => D.nucR + 12 + 26 * Math.sqrt(nStar(s.n) ** 2 / D.zeff[i]));
  D.Rmax = Math.max(45, ...D.Rsub);
  D.an = analyze(Z, N);
  updateAtomicOrbitalOptions();
  buildNucleus(); dirty.cloud = true; dirty.info = true;
}
function buildNucleus() {
  const A = Math.min(MAXA, D.A), Zc = state.Z, rs = Math.min(1, 0.3 + 0.1 * A); NUC.n = A;
  for (let i = 0; i < A; i++) {
    const u = (i * 0.7548776662466927 + 0.13) % 1, v = (i * 0.5698402909980532 + 0.29) % 1, w = (i * 0.6180339887498949 + 0.41) % 1;
    const ph = TAU * u, ct = 1 - 2 * v, st = Math.sqrt(1 - ct * ct), r = Math.cbrt(w) * rs;
    NUC.x[i] = A === 1 ? 0 : st * Math.cos(ph) * r; NUC.y[i] = A === 1 ? 0 : ct * r; NUC.z[i] = A === 1 ? 0 : st * Math.sin(ph) * r;
    NUC.t[i] = (Math.floor((i + 1) * Zc / A) > Math.floor(i * Zc / A)) ? 1 : 0;
  }
}
function buildCloud() {
  CL.subs = []; CL.lab = null; CL.count = 0;
  if (state.mode === 'lab') {
    if (state.orbitalScope === 'all') {
      CL.labs = [];
      D.cfg.forEach(s => {
        const nm = 2 * s.l + 1, occupancy = new Array(nm).fill(0);
        let rem = s.occ;
        for (let a = 0; a < nm && rem > 0; a++) { occupancy[a] = 1; rem--; }
        for (let a = 0; a < nm && rem > 0; a++) { occupancy[a]++; rem--; }
        for (let a = 0; a < nm; a++) {
          if (occupancy[a] && CL.labs.length < 20) {
            const m = a - s.l;
            CL.labs.push({ n: s.n, l: s.l, m, orbital: genOrbital(s.n, s.l, m, LAB_POOL) });
          }
        }
      });
    } else {
      const { n, l, m } = state.lab;
      CL.lab = genOrbital(n, l, m, LAB_POOL); CL.labOff = 0;
    }
    return;
  }
  const E = Math.max(1, state.e);
  D.cfg.forEach((s, i) => {
    const nm = 2 * s.l + 1, arr = new Array(nm).fill(0); let r = s.occ;
    for (let a = 0; a < nm && r > 0; a++) { arr[a] = 1; r--; }          /* Hund: single occupancy first */
    for (let a = 0; a < nm && r > 0; a++) { arr[a]++; r--; }
    const orbs = [];
    for (let a = 0; a < nm; a++) if (arr[a]) {
      const k = clamp(Math.round(Q.budget * arr[a] / E), 24, 3200);
      orbs.push({ pool: genOrbital(s.n, s.l, a - s.l, POOL), k, off: (Math.random() * POOL) | 0 }); CL.count += k;
    }
    CL.subs.push({ n: s.n, R: D.Rsub[i], orbs });
  });
}

/* ============================ 8. THEME & SPRITES ============================ */
const TH = {}, SP = {};
function glowSprite(rgb, size = 64) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, rgbStr(rgb, .95)); gr.addColorStop(.55, rgbStr(rgb, .25)); gr.addColorStop(1, rgbStr(rgb, 0)); g.fillStyle = gr; g.fillRect(0, 0, size, size); return c; }
function ballSprite(rgb, size = 48) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), gr = g.createRadialGradient(size * .38, size * .34, size * .04, size / 2, size / 2, size * .5); gr.addColorStop(0, rgbStr(mixRgb(rgb, [255, 255, 255], .65))); gr.addColorStop(.55, rgbStr(rgb)); gr.addColorStop(1, rgbStr(mixRgb(rgb, [0, 0, 0], .5))); g.fillStyle = gr; g.beginPath(); g.arc(size / 2, size / 2, size / 2 - 1, 0, TAU); g.fill(); return c; }
function haloSprite(rgb, size = 128) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); gr.addColorStop(0, rgbStr(rgb, .6)); gr.addColorStop(.4, rgbStr(rgb, .2)); gr.addColorStop(1, rgbStr(rgb, 0)); g.fillStyle = gr; g.fillRect(0, 0, size, size); return c; }
function readTheme() {
  TH.bg = hexRgb(cssVar('--canvas-bg')); TH.trail = parseFloat(cssVar('--canvas-trail')) || .34; TH.alpha = parseFloat(cssVar('--cloud-alpha')) || .6;
  TH.blend = cssVar('--cloud-blend') || 'lighter'; TH.size = parseFloat(cssVar('--cloud-size')) || 1.5;
  TH.orb = []; for (let i = 1; i <= 10; i++) TH.orb.push(hexRgb(cssVar('--orb-' + i)));
  TH.pos = hexRgb(cssVar('--phase-pos')); TH.neg = hexRgb(cssVar('--phase-neg')); TH.node = cssVar('--node-line'); TH.gamma = cssVar('--gamma');
  const c = n => hexRgb(cssVar(n));
  SP.proton = ballSprite(c('--proton')); SP.neutron = ballSprite(c('--neutron'));
  SP.haloOk = haloSprite(c('--ok')); SP.haloWarn = haloSprite(c('--warn')); SP.haloBad = haloSprite(c('--bad')); SP.haloExc = haloSprite(c('--electron'));
  SP.electron = glowSprite(c('--electron')); SP.positron = glowSprite(c('--positron')); SP.neutrino = glowSprite(c('--neutrino'));
  SP.gamma = glowSprite(c('--gamma')); SP.alpha = glowSprite(c('--alpha')); SP.fragment = glowSprite(c('--fragment'));
  TH.ring = { alpha: cssVar('--alpha'), fragment: cssVar('--fragment'), gamma: cssVar('--gamma'), electron: cssVar('--electron') };
  dirty.cloud = true;
}

/* ============================ 9. RENDERER ============================ */
const cv = $('#stage'), ctx = cv.getContext('2d', { alpha: false });
let W = 0, H = 0, DPR = 1, CX = 0, CY = 0, UNIT = 1, CAM = 2000, time = 0;
const VIEW = { yaw: 0.6, pitch: 0.35, vyaw: 0 };
let CY_ = 1, SY_ = 0, CP_ = 1, SP_ = 0;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, Q.mode === 'low' ? 1 : 2);
  const w = Math.round(cv.clientWidth * DPR), h = Math.round(cv.clientHeight * DPR);
  if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; }
  CX = W / 2; CY = H / 2; CAM = 2.2 * Math.max(W, H);
}
new ResizeObserver(resize).observe(cv);

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.fillStyle = rgbStr(TH.bg, TH.trail); ctx.fillRect(0, 0, W, H);
  CY_ = Math.cos(VIEW.yaw); SY_ = Math.sin(VIEW.yaw); CP_ = Math.cos(VIEW.pitch); SP_ = Math.sin(VIEW.pitch);
  UNIT = state.scale * 0.30 * Math.min(W, H) / (state.mode === 'lab' ? 70 : D.Rmax);
  if (state.clouds || state.mode === 'lab') (state.mode === 'lab' ? drawLab() : drawAtom());
  if (state.nucleus) drawNucleus();
  drawFx();
}
function drawAtom() {
  ctx.globalCompositeOperation = TH.blend; ctx.globalAlpha = TH.alpha;
  const s0 = TH.size * DPR, breath = 1 + 0.015 * Math.sin(time * 1.7);
  for (const sub of CL.subs) {
    const Ru = sub.R * UNIT * breath; ctx.fillStyle = rgbStr(TH.orb[(sub.n - 1) % 10]);
    for (const o of sub.orbs) {
      const p = o.pool.xyz, P = o.pool.P; ctx.beginPath();
      for (let i = 0, j = o.off; i < o.k; i++, j++) {
        if (j >= P) j -= P; const q = j * 3, x = p[q] * Ru, y = p[q + 1] * Ru, z = p[q + 2] * Ru;
        const x1 = x * CY_ + z * SY_, z1 = z * CY_ - x * SY_, y1 = y * CP_ - z1 * SP_, z2 = y * SP_ + z1 * CP_;
        const f = CAM / (CAM + z2), s = s0 * f; ctx.rect(CX + x1 * f - s * .5, CY + y1 * f - s * .5, s, s);
      }
      ctx.fill(); o.off = (o.off + Math.max(8, o.k >> 3)) % P;   /* sliding window → shimmering probability cloud */
    }
  }
  ctx.globalAlpha = 1;
}
function projectPoint(x, y, z) {
  const x1 = x * CY_ + z * SY_, z1 = z * CY_ - x * SY_;
  const y1 = y * CP_ - z1 * SP_, z2 = y * SP_ + z1 * CP_;
  const f = CAM / (CAM + z2);
  return [CX + x1 * f, CY + y1 * f, f];
}
function drawOrbitalShape(n, l, m, Ru, offset = 0) {
  const f = ANG[l] && ANG[l][m + l];
  if (!f) return;
  const radialScale = Ru * (0.82 + n * 0.055);

  const latSteps = 24, lonSteps = 36, grid = new Array(latSteps + 1);
  for (let iy = 0; iy <= latSteps; iy++) {
    grid[iy] = new Array(lonSteps);
    const theta = iy / latSteps * Math.PI;
    const st = Math.sin(theta), ct = Math.cos(theta);
    for (let ix = 0; ix < lonSteps; ix++) {
      const phi = ix / lonSteps * TAU;
      const x = st * Math.cos(phi), y = st * Math.sin(phi), z = ct;
      const fv = f(x, y, z);
      const amp = l === 0 ? 1 : Math.pow(Math.max(0.035, Math.abs(fv)), 0.34);
      const radius = radialScale * amp;
      const px = x * radius + offset, py = y * radius, pz = z * radius;
      const projected = projectPoint(px, py, pz);
      const z1 = pz * CY_ - px * SY_;
      const depth = py * SP_ + z1 * CP_;
      grid[iy][ix] = { sign: fv >= 0 ? 1 : -1, projected, depth };
    }
  }

  const triangles = [];
  for (let iy = 0; iy < latSteps; iy++) {
    for (let ix = 0; ix < lonSteps; ix++) {
      const a = grid[iy][ix], b = grid[iy][(ix + 1) % lonSteps], c = grid[iy + 1][(ix + 1) % lonSteps], d = grid[iy + 1][ix];
      if (a.sign === b.sign && a.sign === c.sign) triangles.push({ sign: a.sign, points: [a, b, c], depth: (a.depth + b.depth + c.depth) / 3 });
      if (a.sign === c.sign && a.sign === d.sign) triangles.push({ sign: a.sign, points: [a, c, d], depth: (a.depth + c.depth + d.depth) / 3 });
    }
  }
  triangles.sort((a, b) => a.depth - b.depth);

  ctx.globalCompositeOperation = TH.blend;
  ctx.lineWidth = Math.max(1, DPR);
  for (const tri of triangles) {
    const path = new Path2D();
    const pts = tri.points.map(p => p.projected);
    path.moveTo(pts[0][0], pts[0][1]);
    path.lineTo(pts[1][0], pts[1][1]);
    path.lineTo(pts[2][0], pts[2][1]);
    path.closePath();
    ctx.globalAlpha = 0.68;
    ctx.fillStyle = tri.sign > 0 ? rgbStr(TH.pos) : rgbStr(TH.neg);
    ctx.fill(path);
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = tri.sign > 0 ? rgbStr(TH.pos) : rgbStr(TH.neg);
    ctx.stroke(path);
  }
  ctx.globalAlpha = 1;
  ctx.setLineDash([4 * DPR, 5 * DPR]);
  ctx.strokeStyle = TH.node;
  for (const u of radialTable(n, l).nodes) {
    ctx.beginPath(); ctx.arc(CX + offset, CY, u * radialScale, 0, TAU); ctx.stroke();
  }
  ctx.setLineDash([]);
}
function drawLab() {
  if (state.orbitalScope === 'all' && CL.labs) {
    if (state.orbitalStyle === 'shape') {
      ctx.globalCompositeOperation = TH.blend;
      CL.labs.forEach((entry, i) => {
        const shellScale = 60 * UNIT * (0.74 + entry.n * 0.055);
        const angle = i * 0.37;
        drawOrbitalShape(entry.n, entry.l, entry.m, shellScale, Math.sin(angle) * 3 * UNIT);
      });
    } else {
      ctx.globalCompositeOperation = TH.blend;
      ctx.globalAlpha = TH.alpha;
      for (const entry of CL.labs) {
        const o = entry.orbital, Ru = 60 * UNIT * (0.74 + entry.n * 0.055);
        const s0 = TH.size * DPR * 1.05;
        ctx.beginPath();
        for (let i = 0; i < Math.min(1200, o.P); i++) {
          const q = i * 3, x = o.xyz[q] * Ru, y = o.xyz[q + 1] * Ru, z = o.xyz[q + 2] * Ru;
          const p = projectPoint(x, y, z), s = s0 * p[2];
          ctx.rect(p[0] - s * .5, p[1] - s * .5, s, s);
        }
        ctx.fillStyle = entry.m >= 0 ? rgbStr(TH.pos) : rgbStr(TH.neg);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return;
  }
  const o = CL.lab; if (!o) return;
  if (state.orbitalStyle === 'shape') {
    drawOrbitalShape(state.lab.n, state.lab.l, state.lab.m, 60 * UNIT);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return;
  }
  ctx.globalCompositeOperation = TH.blend; ctx.globalAlpha = TH.alpha;
  const Ru = 60 * UNIT * (1 + 0.012 * Math.sin(time * 1.7)), s0 = TH.size * DPR * 1.05, k = clamp(Math.round(Q.budget * 1.2), 3000, o.P), P = o.P;
  const pp = new Path2D(), pn = new Path2D();
  for (let i = 0, j = CL.labOff; i < k; i++, j++) {
    if (j >= P) j -= P; const q = j * 3, x = o.xyz[q] * Ru, y = o.xyz[q + 1] * Ru, z = o.xyz[q + 2] * Ru;
    const x1 = x * CY_ + z * SY_, z1 = z * CY_ - x * SY_, y1 = y * CP_ - z1 * SP_, z2 = y * SP_ + z1 * CP_;
    const f = CAM / (CAM + z2), s = s0 * f; (o.sg[j] > 0 ? pp : pn).rect(CX + x1 * f - s * .5, CY + y1 * f - s * .5, s, s);
  }
  CL.labOff = (CL.labOff + (k >> 4) + 11) % P; CL.count = k;
  ctx.fillStyle = rgbStr(TH.pos); ctx.fill(pp); ctx.fillStyle = rgbStr(TH.neg); ctx.fill(pn);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (state.nodes && o.nodes.length) {            /* radial nodal spheres (n − l − 1 of them) */
    ctx.strokeStyle = TH.node; ctx.lineWidth = 1 * DPR; ctx.setLineDash([4 * DPR, 5 * DPR]);
    for (const u of o.nodes) { ctx.beginPath(); ctx.arc(CX, CY, u * 60 * UNIT, 0, TAU); ctx.stroke(); }
    ctx.setLineDash([]);
  }
}
/* Nucleus: depth-sorted (counting sort) sprite nucleons with thermal + decay jitter */
const NB = 24, CNT = new Uint16Array(NB + 2), ORD = new Uint16Array(MAXA), BKT = new Uint8Array(MAXA);
function drawNucleus() {
  const A = NUC.n, S = D.nucR * UNIT, st = D.an ? 1 - D.an.score / 100 : 0;
  const J = (0.25 + st * 0.9 + DEC.shake * 2.2) * UNIT;
  const halo = state.excited ? SP.haloExc : (D.an.status === 'stable' ? SP.haloOk : (D.an.status === 'long' || D.an.status === 'unstable') ? SP.haloWarn : SP.haloBad);
  ctx.globalCompositeOperation = TH.blend; ctx.globalAlpha = clamp(.55 + .25 * Math.sin(time * (2 + st * 8)) + DEC.flash, 0, 1);
  const hs = S * (3.3 + DEC.flash * 3); ctx.drawImage(halo, CX - hs, CY - hs, hs * 2, hs * 2);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  CNT.fill(0);
  for (let i = 0; i < A; i++) {
    const x = NUC.x[i] * S + Math.sin(time * 8 + NUC.phx[i]) * J, y = NUC.y[i] * S + Math.sin(time * 9 + NUC.phy[i]) * J, z = NUC.z[i] * S + Math.sin(time * 7 + NUC.phz[i]) * J;
    const x1 = x * CY_ + z * SY_, z1 = z * CY_ - x * SY_; NUC.sx[i] = x1; NUC.sy[i] = y * CP_ - z1 * SP_; NUC.sz[i] = y * SP_ + z1 * CP_;
    const b = clamp(Math.floor((NUC.sz[i] / (S * 1.2 + 1) + 1) * 0.5 * NB), 0, NB - 1); BKT[i] = b; CNT[b + 1]++;
  }
  for (let b = 0; b < NB; b++) CNT[b + 1] += CNT[b];
  for (let i = 0; i < A; i++) ORD[CNT[BKT[i]]++] = i;
  const rn = Math.max(1.4 * DPR, 1.55 * UNIT);
  for (let k = A - 1; k >= 0; k--) {          /* far → near */
    const i = ORD[k], f = CAM / (CAM + NUC.sz[i]), r = rn * f;
    ctx.drawImage(NUC.t[i] ? SP.proton : SP.neutron, CX + NUC.sx[i] * f - r, CY + NUC.sy[i] * f - r, r * 2, r * 2);
  }
}

/* ============================ 10. DECAY ENGINE & FX ============================ */
const FX = Array.from({ length: 256 }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 1, sp: null }));
const PH = Array.from({ length: 8 }, () => ({ on: false, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, px: 0, py: 0, pz: 0, t: 0, life: 0, speed: 130 }));
const RG = Array.from({ length: 6 }, () => ({ on: false, t: 0, life: 1, speed: 160, color: '#fff' }));
function spawn(sp, x, y, z, vx, vy, vz, life, size) { for (const f of FX) if (!f.on) { f.on = true; f.sp = sp; f.x = x; f.y = y; f.z = z; f.vx = vx; f.vy = vy; f.vz = vz; f.life = f.max = life; f.size = size; return; } }
function spawnPhoton(d, o) { for (const p of PH) if (!p.on) { p.on = true; p.x = o[0]; p.y = o[1]; p.z = o[2]; p.dx = d[0]; p.dy = d[1]; p.dz = d[2]; let px = d[1] * .3 - d[2], py = d[2] * 0 - d[0] * .3, pz = d[0]; const l = Math.hypot(px, py, pz) || 1; p.px = px / l; p.py = py / l; p.pz = pz / l; p.t = 0; p.life = 2.2; return; } }
function spawnRing(color, speed) { for (const r of RG) if (!r.on) { r.on = true; r.t = 0; r.life = 1.3; r.color = color; r.speed = speed; return; } }
function randDir() { const z = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; }
function updateFx(dt) {
  for (const f of FX) if (f.on) { f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.life -= dt; if (f.life <= 0) f.on = false; }
  for (const p of PH) if (p.on) { p.t += dt; p.life -= dt; if (p.life <= 0) p.on = false; }
  for (const r of RG) if (r.on) { r.t += dt; r.life -= dt; if (r.life <= 0) r.on = false; }
}
function drawFx() {
  ctx.globalCompositeOperation = TH.blend;
  for (const f of FX) if (f.on) {
    const x = f.x * UNIT, y = f.y * UNIT, z = f.z * UNIT, x1 = x * CY_ + z * SY_, z1 = z * CY_ - x * SY_, y1 = y * CP_ - z1 * SP_, z2 = y * SP_ + z1 * CP_;
    const fp = CAM / (CAM + z2), s = Math.max(2 * DPR, f.size * UNIT * fp * 2);
    ctx.globalAlpha = clamp(f.life / f.max * 1.8, 0, 1); ctx.drawImage(f.sp, CX + x1 * fp - s, CY + y1 * fp - s, s * 2, s * 2);
  }
  ctx.lineWidth = 1.8 * DPR; ctx.strokeStyle = TH.gamma; ctx.lineJoin = 'round';
  for (const p of PH) if (p.on) {                      /* γ photon: travelling sinusoidal wave packet */
    const head = p.t * 130, len = 34; ctx.globalAlpha = clamp(p.life * 1.2, 0, 1); ctx.beginPath(); let started = false;
    for (let i = 0; i <= 24; i++) {
      const s = head - len * i / 24; if (s < 0) continue; const w = Math.sin(s * 1.2 - p.t * 18) * 3.4 * (1 - i / 28);
      const x = (p.x + p.dx * s + p.px * w) * UNIT, y = (p.y + p.dy * s + p.py * w) * UNIT, z = (p.z + p.dz * s + p.pz * w) * UNIT;
      const x1 = x * CY_ + z * SY_, z1 = z * CY_ - x * SY_, y1 = y * CP_ - z1 * SP_, z2 = y * SP_ + z1 * CP_, fp = CAM / (CAM + z2);
      if (!started) { ctx.moveTo(CX + x1 * fp, CY + y1 * fp); started = true; } else ctx.lineTo(CX + x1 * fp, CY + y1 * fp);
    }
    ctx.stroke();
  }
  for (const r of RG) if (r.on) { ctx.globalAlpha = clamp(r.life * .7, 0, .8); ctx.strokeStyle = r.color; ctx.lineWidth = 2 * DPR; ctx.beginPath(); ctx.arc(CX, CY, (6 + r.t * r.speed) * UNIT, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

function canDecay() { return state.excited || (D.an.best && !D.an.stable); }
function startDecay() {
  if (DEC.anim) return;
  if (!canDecay()) { toast(t('toast.stable', 'Nucleus is stable — nothing to decay')); stopChain(); return; }
  let mode;
  if (state.excited) mode = 'gamma';
  else { let r = Math.random() * D.an.ch.reduce((s, c) => s + c.w, 0); mode = D.an.best.mode; for (const c of D.an.ch) { r -= c.w; if (r <= 0) { mode = c.mode; break; } } }
  DEC.anim = { t: 0, mode, emitted: false }; DEC.steps++;
}
function applyDecay(mode) {
  const s = state; let prod = '';
  switch (mode) {
    case 'alpha': s.Z -= 2; s.N -= 2; prod = 'α'; break;
    case 'betam': s.Z += 1; s.N -= 1; prod = 'β⁻ + ν̄'; break;
    case 'betap': s.Z -= 1; s.N += 1; prod = 'β⁺ + ν'; break;
    case 'ec': s.Z -= 1; s.N += 1; prod = 'e⁻ → ν'; break;
    case 'gamma': prod = 'γ'; break;
    case 'n': s.N -= 1; prod = 'n'; break;
    case 'p': s.Z -= 1; prod = 'p'; break;
    case 'sf': {
      const nu = 2 + (Math.random() < .5 ? 1 : 0), Nn = s.N - nu, Zh = Math.round(s.Z * .58), Nh = Math.round(Nn * .58), Zl = s.Z - Zh, Nl = Nn - Nh;
      prod = `${sup(Zl + Nl)}${elSym(Zl)} + ${nu}n`; s.Z = Zh; s.N = Nh; break;
    }
  }
  s.Z = clamp(s.Z, 0, LIMITS.Z); s.N = clamp(s.N, 0, LIMITS.N); if (s.Z + s.N < 1) s.N = 1;
  if (s.lockNeutral) s.e = s.Z; s.e = clamp(s.e, 0, LIMITS.E);
  return prod;
}
function doEmit(mode) {
  const bZ = state.Z, bA = state.Z + state.N, prod = applyDecay(mode);
  state.excited = mode !== 'gamma' && Math.random() < .4;
  recompute(); syncUI();
  DEC.log.unshift(`${sup(bA)}${elSym(bZ)} → ${sup(state.Z + state.N)}${elSym(state.Z)} + ${prod}`); if (DEC.log.length > 12) DEC.log.pop(); renderLog();
  DEC.flash = 1;
  const R = D.nucR, d = randDir(), o = [d[0] * R * .8, d[1] * R * .8, d[2] * R * .8], v = (k) => [d[0] * k, d[1] * k, d[2] * k];
  switch (mode) {
    case 'alpha': { const vv = v(95); for (let i = 0; i < 4; i++) spawn(i < 2 ? SP.proton : SP.neutron, o[0] + (Math.random() - .5) * 2.4, o[1] + (Math.random() - .5) * 2.4, o[2] + (Math.random() - .5) * 2.4, vv[0], vv[1], vv[2], 3.2, 1.6); spawn(SP.alpha, o[0], o[1], o[2], vv[0], vv[1], vv[2], 3.2, 7); spawnRing(TH.ring.alpha, 150); break; }
    case 'betam': { const e = v(170), n = randDir(); spawn(SP.electron, o[0], o[1], o[2], e[0], e[1], e[2], 2.6, 3.2); spawn(SP.neutrino, o[0], o[1], o[2], n[0] * 150, n[1] * 150, n[2] * 150, 3, 2.2); spawnRing(TH.ring.electron, 140); break; }
    case 'betap': { const e = v(170), n = randDir(); spawn(SP.positron, o[0], o[1], o[2], e[0], e[1], e[2], 2.6, 3.2); spawn(SP.neutrino, o[0], o[1], o[2], n[0] * 150, n[1] * 150, n[2] * 150, 3, 2.2); spawnRing(TH.ring.electron, 140); break; }
    case 'ec': { const n = randDir(), s = (D.Rsub[0] || 30) * 1.2, i = randDir(); spawn(SP.electron, i[0] * s, i[1] * s, i[2] * s, -i[0] * s * 2.2, -i[1] * s * 2.2, -i[2] * s * 2.2, .45, 3); spawn(SP.neutrino, 0, 0, 0, n[0] * 150, n[1] * 150, n[2] * 150, 3, 2.2); spawnPhoton(randDir(), [0, 0, 0]); break; }
    case 'gamma': spawnPhoton(d, o); spawnRing(TH.ring.gamma, 220); break;
    case 'n': { const vv = v(110); spawn(SP.neutron, o[0], o[1], o[2], vv[0], vv[1], vv[2], 3, 2); break; }
    case 'p': { const vv = v(110); spawn(SP.proton, o[0], o[1], o[2], vv[0], vv[1], vv[2], 3, 2); break; }
    case 'sf': {
      const vv = v(45); for (let i = 0; i < 24; i++) spawn(i & 1 ? SP.proton : SP.neutron, o[0] + (Math.random() - .5) * 8, o[1] + (Math.random() - .5) * 8, o[2] + (Math.random() - .5) * 8, vv[0], vv[1], vv[2], 3.6, 1.6);
      spawn(SP.fragment, o[0], o[1], o[2], vv[0], vv[1], vv[2], 3.6, 12);
      for (let i = 0; i < 3; i++) { const n = randDir(); spawn(SP.neutron, 0, 0, 0, n[0] * 120, n[1] * 120, n[2] * 120, 2.8, 2); }
      spawnPhoton(randDir(), [0, 0, 0]); spawnPhoton(randDir(), [0, 0, 0]); spawnRing(TH.ring.fragment, 200); break;
    }
  }
}
function updateDecay(dt) {
  DEC.flash = Math.max(0, DEC.flash - dt * 1.8);
  const a = DEC.anim;
  if (a) {
    a.t += dt; DEC.shake = a.emitted ? Math.max(0, 1 - (a.t - .9) / .7) : Math.min(1, a.t / .9);
    if (!a.emitted && a.t >= .9) { a.emitted = true; doEmit(a.mode); }
    if (a.t >= 2.6) { DEC.anim = null; DEC.shake = 0; DEC.wait = .5; }
  } else if (DEC.chain) {
    DEC.wait -= dt;
    if (DEC.wait <= 0) { if (DEC.steps >= 60 || !canDecay()) { if (!canDecay()) toast(t('toast.done', 'Stable nuclide reached')); stopChain(); } else startDecay(); }
  }
}
function stopChain() { DEC.chain = false; const b = $('#btn-chain'); b.textContent = t('btn.chain', 'Run decay chain'); b.classList.remove('is-active'); }

/* ============================ 11. UI ============================ */
const ui = { z: $('#rng-z'), n: $('#rng-n'), e: $('#rng-e'), s: $('#rng-s') };
function syncUI() {
  ui.z.value = state.Z; ui.n.value = state.N; ui.e.value = state.e; ui.s.value = state.scale;
  $('#out-z').textContent = state.Z; $('#out-n').textContent = state.N; $('#out-e').textContent = state.e; $('#out-s').textContent = '×' + state.scale.toFixed(2);
}
function setParticles(p, user = true) {
  const oldZ = state.Z, wasNeutral = state.e === oldZ;
  if (p.Z !== undefined) state.Z = clamp(p.Z | 0, 0, LIMITS.Z);
  if (p.N !== undefined) state.N = clamp(p.N | 0, 0, LIMITS.N);
  if (p.e !== undefined) state.e = clamp(p.e | 0, 0, LIMITS.E);
  else if (p.Z !== undefined && wasNeutral) state.e = state.Z;
  if (state.Z + state.N < 1) state.N = 1;
  if (user) { DEC.origin = { Z: state.Z, N: state.N, e: state.e }; state.excited = false; stopChain(); }
  recompute(); syncUI();
}
let toastT = 0;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }
function renderLog() { const ol = $('#decay-log'); ol.innerHTML = DEC.log.length ? DEC.log.map(s => `<li>${s}</li>`).join('') : `<li class="muted">${t('log.empty', 'No decays yet')}</li>`; }
function updateLabInfo() {
  const { n, l, m } = state.lab, T = radialTable(n, l);
  $('#lab-info').textContent = t('lab.info', 'ψ(n={n}, l={l}, mₗ={m}) · radial nodes: {r} · angular nodes: {a}').replace('{n}', n).replace('{l}', l).replace('{m}', m).replace('{r}', T.nodes.length).replace('{a}', l);
  $('#out-ln').textContent = n; $('#out-ll').textContent = LET[l] + ' (' + l + ')'; $('#out-lm').textContent = m;
}
function updateAtomicOrbitalOptions() {
  const sel = $('#atom-orbital');
  if (!sel) return;
  const occupied = D.cfg.filter(s => s.occ > 0);
  if (!occupied.length) { sel.innerHTML = '<option value="">—</option>'; return; }
  if (!occupied.some(s => s.n === state.lab.n && s.l === state.lab.l)) {
    const s = occupied[occupied.length - 1];
    state.lab.n = s.n; state.lab.l = s.l; state.lab.m = 0;
  }
  sel.innerHTML = occupied.map(s =>
    `<option value="${s.n},${s.l},0">${s.key} · ${s.occ}/${s.cap}</option>`
  ).join('');
  sel.value = `${state.lab.n},${state.lab.l},0`;
}
function syncLabRanges() {
  const L = state.lab; L.l = clamp(L.l, 0, Math.min(4, L.n - 1)); L.m = clamp(L.m, -L.l, L.l);
  const el = $('#lab-l'); el.max = Math.min(4, L.n - 1); el.value = L.l; const em = $('#lab-m'); em.min = -L.l; em.max = L.l; em.value = L.m; $('#lab-n').value = L.n; updateLabInfo();
}
function updateInfo() {
  const { Z, N, e } = state, an = D.an;
  $('#el-sym').textContent = elSym(Z); $('#el-name').textContent = elName(Z); $('#el-zan').textContent = `Z=${Z} · N=${N} · A=${Z + N}`;
  const chips = []; if (MZ.includes(Z)) chips.push(t('magic.z', 'Magic Z')); if (MN.includes(N)) chips.push(t('magic.n', 'Magic N')); if (MZ.includes(Z) && MN.includes(N)) chips.push(t('magic.double', 'Doubly magic'));
  $('#el-chips').innerHTML = chips.map(c => `<span class="chip static">${c}</span>`).join('');
  const st = $('#st-status'); let label = t('status.' + an.status, an.status); if (state.excited) label += ' · ' + t('status.excited', 'Excited ✶');
  st.textContent = label; st.dataset.state = state.excited ? 'warn' : an.status === 'stable' ? 'ok' : (an.status === 'long' || an.status === 'unstable') ? 'warn' : 'bad';
  $('#st-ba').textContent = an.ba.toFixed(2) + ' MeV'; $('#st-nz').textContent = Z > 0 ? (N / Z).toFixed(2) : '∞'; $('#st-zs').textContent = an.zs.toFixed(1);
  $('#st-mode').textContent = state.excited ? t('dm.gamma', 'Gamma (γ)') : an.best ? t('dm.' + an.best.mode, an.best.mode) + (an.stable ? ' *' : '') : t('dm.none', 'None');
  $('#st-t').textContent = an.stable ? '∞' : fmtT(an.logT); const ch = Z - e; $('#st-charge').textContent = (ch > 0 ? '+' : '') + ch;
  $('#meter-fill').style.width = an.score + '%';
  const disp = D.cfgDisp;
  $('#cfg-short').innerHTML = e ? shorthandHTML(disp, e) : '—'; $('#cfg-full').innerHTML = e ? disp.map(shHTML).join('') : '—';
  $('#cfg-boxes').innerHTML = disp.map(s => {
    const nm = 2 * s.l + 1, arr = new Array(nm).fill(0); let r = s.occ; for (let a = 0; a < nm && r > 0; a++) { arr[a] = 1; r--; } for (let a = 0; a < nm && r > 0; a++) { arr[a]++; r--; }
    return `<div class="ob"><b>${s.key}</b>${arr.map(c => `<i>${c === 2 ? '↑↓' : c === 1 ? '↑' : '·'}</i>`).join('')}</div>`;
  }).join('');
}
function setView(mode) {
  state.mode = mode; $('#view-atom').classList.toggle('is-active', mode === 'atom'); $('#view-lab').classList.toggle('is-active', mode === 'lab');
  $('#view-atom').setAttribute('aria-pressed', mode === 'atom'); $('#view-lab').setAttribute('aria-pressed', mode === 'lab'); $('#lab-box').hidden = mode !== 'lab';
  if (mode === 'lab') { updateAtomicOrbitalOptions(); syncLabRanges(); } dirty.cloud = true;
}
function addDroppedParticle(type) {
  if (type === 'proton') {
    if (state.Z >= LIMITS.Z) return;
    setParticles({ Z: state.Z + 1 });
  } else if (type === 'neutron') {
    if (state.N >= LIMITS.N) return;
    setParticles({ N: state.N + 1 });
  } else if (type === 'electron') {
    if (state.e >= LIMITS.E) return;
    setParticles({ e: state.e + 1 });
  } else return;
  const label = t('particle.' + type, type);
  toast(t('particle.added', '{particle} added').replace('{particle}', label));
}
function setupParticleDrag() {
  const cards = $$('.particle-token');
  cards.forEach(card => {
    card.addEventListener('dragstart', e => {
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/plain', card.dataset.particle);
    });
  });
  cv.addEventListener('dragover', e => { e.preventDefault(); cv.classList.add('drag-target'); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; });
  cv.addEventListener('dragleave', e => { if (!cv.contains(e.relatedTarget)) cv.classList.remove('drag-target'); });
  cv.addEventListener('drop', e => { e.preventDefault(); cv.classList.remove('drag-target'); addDroppedParticle(e.dataTransfer && e.dataTransfer.getData('text/plain')); });

  cards.forEach(card => {
    card.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      const type = card.dataset.particle;
      const ghost = document.createElement('div');
      ghost.className = 'particle-ghost ' + type;
      ghost.textContent = type === 'proton' ? 'p⁺' : type === 'neutron' ? 'n⁰' : 'e⁻';
      document.body.appendChild(ghost);
      const move = ev => { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; const r = cv.getBoundingClientRect(); cv.classList.toggle('drag-target', ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom); };
      const up = ev => {
        const r = cv.getBoundingClientRect();
        if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) addDroppedParticle(type);
        ghost.remove(); cv.classList.remove('drag-target'); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      };
      move(e); document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  });
}
function setupUI() {
  ui.z.addEventListener('input', () => setParticles({ Z: +ui.z.value }));
  ui.n.addEventListener('input', () => setParticles({ N: +ui.n.value }));
  ui.e.addEventListener('input', () => setParticles({ e: +ui.e.value }));
  ui.s.addEventListener('input', () => { state.scale = +ui.s.value; $('#out-s').textContent = '×' + state.scale.toFixed(2); });
  $('#btn-neutral').onclick = () => setParticles({ e: state.Z });
  $('#btn-stable').onclick = () => setParticles({ N: mostStableN(state.Z) });
  $('#btn-reset').onclick = () => { setParticles({ Z: 6, N: 6, e: 6 }); state.scale = 1; VIEW.yaw = .6; VIEW.pitch = .35; syncUI(); };
  const doSearch = () => { const z = findElement($('#el-search').value); if (z < 0) return toast(t('toast.nf', 'Element not found')); setParticles({ Z: z, N: mostStableN(z), e: z }); };
  $('#btn-search').onclick = doSearch; $('#el-search').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
  $$('.presets .chip').forEach(b => b.onclick = () => setParticles({ Z: +b.dataset.z, N: +b.dataset.n, e: +b.dataset.z }));
  $('#view-atom').onclick = () => setView('atom'); $('#view-lab').onclick = () => setView('lab');
  const setOrbitalScope = scope => {
    state.orbitalScope = scope;
    $('#orbit-selected').classList.toggle('is-active', scope === 'selected');
    $('#orbit-all').classList.toggle('is-active', scope === 'all');
    $('#orbit-selected').setAttribute('aria-pressed', scope === 'selected');
    $('#orbit-all').setAttribute('aria-pressed', scope === 'all');
    $('#atom-orbital').disabled = scope === 'all';
    $('#lab-n').disabled = scope === 'all';
    $('#lab-l').disabled = scope === 'all';
    $('#lab-m').disabled = scope === 'all';
    dirty.cloud = true;
  };
  $('#orbit-selected').onclick = () => setOrbitalScope('selected');
  $('#orbit-all').onclick = () => setOrbitalScope('all');
  const setOrbitalStyle = style => {
    state.orbitalStyle = style;
    $('#render-shape').classList.toggle('is-active', style === 'shape');
    $('#render-cloud').classList.toggle('is-active', style === 'cloud');
    $('#render-shape').setAttribute('aria-pressed', style === 'shape');
    $('#render-cloud').setAttribute('aria-pressed', style === 'cloud');
    dirty.cloud = true;
  };
  $('#render-shape').onclick = () => setOrbitalStyle('shape');
  $('#render-cloud').onclick = () => setOrbitalStyle('cloud');
  $('#lab-n').addEventListener('input', e => { state.lab.n = +e.target.value; syncLabRanges(); dirty.cloud = true; });
  $('#lab-l').addEventListener('input', e => { state.lab.l = +e.target.value; syncLabRanges(); dirty.cloud = true; });
  $('#lab-m').addEventListener('input', e => { state.lab.m = +e.target.value; syncLabRanges(); dirty.cloud = true; });
  $('#atom-orbital').addEventListener('change', e => {
    const [n, l, m] = e.target.value.split(',').map(Number);
    state.lab.n = n; state.lab.l = l; state.lab.m = m;
    syncLabRanges(); dirty.cloud = true;
  });
  const bind = (id, key, after) => $(id).addEventListener('change', e => { state[key] = e.target.checked; if (after) after(); });
  bind('#opt-rotate', 'rotate'); bind('#opt-nucleus', 'nucleus'); bind('#opt-clouds', 'clouds'); bind('#opt-nodes', 'nodes'); bind('#opt-neutral', 'lockNeutral');
  bind('#opt-hud', 'hud', () => { $('#hud').hidden = !state.hud; });
  $('#sel-quality').addEventListener('change', e => { Q.mode = e.target.value; if (Q.mode !== 'auto') Q.budget = QPRESET[Q.mode]; else Q.budget = 6000; resize(); dirty.cloud = true; });
  $('#btn-decay').onclick = () => startDecay();
  $('#btn-chain').onclick = () => { if (DEC.chain) return stopChain(); DEC.chain = true; DEC.steps = 0; DEC.wait = 0; const b = $('#btn-chain'); b.textContent = t('btn.stop', 'Stop'); b.classList.add('is-active'); };
  $('#btn-excite').onclick = () => { state.excited = true; dirty.info = true; DEC.flash = .8; };
  $('#btn-restore').onclick = () => { stopChain(); DEC.anim = null; state.excited = false; setParticles(DEC.origin, false); };
  $('#btn-theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('qal-theme', r.dataset.theme); } catch (e) {} readTheme(); };
  $('#sel-lang').addEventListener('change', e => applyLang(e.target.value));
  $$('.tabbar button').forEach(b => b.onclick = () => {
    $$('.tabbar button').forEach(x => x.classList.toggle('is-active', x === b));
    $$('.panel').forEach(p => p.classList.toggle('is-open', p.dataset.panel === b.dataset.tab));
  });
  /* Pointer: drag = rotate, wheel / pinch = global scale */
  const ptrs = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); cv.classList.add('dragging'); VIEW.vyaw = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) { VIEW.yaw += dx * .008; VIEW.pitch = clamp(VIEW.pitch + dy * .008, -1.45, 1.45); VIEW.vyaw = dx * .008 * 20; }
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { state.scale = clamp(state.scale * d / pinch, .3, 3); syncUI(); } pinch = d; }
  });
  const up = e => { ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) cv.classList.remove('dragging'); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); state.scale = clamp(state.scale * Math.exp(-e.deltaY * .0012), .3, 3); syncUI(); }, { passive: false });
  setupParticleDrag();
}

/* ============================ 12. MAIN LOOP ============================ */
let last = performance.now(), fAcc = 0, fCnt = 0, fps = 60, hudT = 0;
function perf(dt) {
  fAcc += dt; fCnt++;
  if (fCnt >= 30) {
    const avg = fAcc / fCnt * 1000; fps = 1000 / avg; fAcc = 0; fCnt = 0;
    if (Q.mode === 'auto') {                                   /* adaptive particle budget keeps ~60 FPS */
      if (avg > 20 && Q.budget > 1800) { Q.budget = Math.max(1800, Q.budget * .82 | 0); dirty.cloud = true; }
      else if (avg < 13.5 && Q.budget < Q.max) { Q.budget = Math.min(Q.max, Q.budget * 1.1 | 0); dirty.cloud = true; }
    }
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
  perf(dt);
  if (dirty.cloud) { buildCloud(); dirty.cloud = false; }
  if (dirty.info) { updateInfo(); dirty.info = false; }
  if (state.rotate && !cv.classList.contains('dragging')) VIEW.yaw += dt * .18;
  if (!cv.classList.contains('dragging') && Math.abs(VIEW.vyaw) > .001) { VIEW.yaw += VIEW.vyaw * dt; VIEW.vyaw *= .94; }
  updateDecay(dt); updateFx(dt); draw();
  if (state.hud && (hudT += dt) > .4) { hudT = 0; const outer = D.zeff.length ? D.zeff[D.zeff.length - 1].toFixed(2) : '—'; $('#hud').textContent = `${fps.toFixed(0)} FPS · ${CL.count} ${t('hud.particles', 'particles')} · budget ${Q.budget} · Zeff(out) ${outer}`; }
}
async function init() {
  try { const th = localStorage.getItem('qal-theme'); if (th) document.documentElement.dataset.theme = th; } catch (e) {}
  readTheme(); resize(); setupUI();
  await loadLang();
  if (I18N.data) { const sel = $('#sel-lang'); sel.innerHTML = Object.entries(I18N.data.languages).map(([c, L]) => `<option value="${c}">${(L.meta && (L.meta.nativeName || L.meta.name)) || c}</option>`).join(''); }
  let saved = 'ar'; try { saved = localStorage.getItem('qal-lang') || (I18N.data && I18N.data.defaultLanguage) || 'ar'; } catch (e) {}
  applyLang(saved); $('#sel-lang').value = I18N.lang;
  state.lockNeutral = $('#opt-neutral').checked;
  recompute(); syncUI(); syncLabRanges(); renderLog();
  requestAnimationFrame(frame);
}
init();
})();