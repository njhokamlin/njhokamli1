/* Vérifications numériques du moteur physique.  Usage :  node tests/test-physics.js */
const P = require('../js/physics.js');
const C = require('../js/chem.js');
let fails = 0;
function ok(name, cond, info) {
  console.log((cond ? '  OK  ' : ' FAIL ') + name + (info !== undefined ? '  → ' + info : ''));
  if (!cond) fails++;
}
const close = (a, b, tol) => Math.abs(a - b) <= tol;

console.log('— Fonctions radiales —');
for (const [n, l, Z] of [[1, 0, 1], [2, 0, 1], [2, 1, 1], [3, 2, 1], [4, 3, 1], [4, 0, 3.75], [3, 2, 6.25], [6, 1, 1]]) {
  const nrm = P.radialNorm(n, l, Z), rmax = 60 * n * n / Z, M = 200000, dr = rmax / M;
  let s = 0;
  for (let i = 0; i < M; i++) { const r = (i + .5) * dr, R = P.radial(n, l, Z, r, nrm); s += R * R * r * r * dr; }
  ok(`∫R²r²dr = 1  (n=${n}, l=${l}, Z=${Z})`, close(s, 1, 1e-4), s.toFixed(6));
}
let ov = 0; { // orthogonalité 1s / 2s / 3s
  const f = (n) => { const q = P.radialNorm(n, 0, 1); return r => P.radial(n, 0, 1, r, q); };
  const a = f(1), b = f(2), c = f(3); let s12 = 0, s13 = 0, s23 = 0; const dr = 0.002;
  for (let r = dr / 2; r < 200; r += dr) { s12 += a(r) * b(r) * r * r * dr; s13 += a(r) * c(r) * r * r * dr; s23 += b(r) * c(r) * r * r * dr; }
  ov = Math.max(Math.abs(s12), Math.abs(s13), Math.abs(s23));
}
ok('Orthogonalité des états ns', ov < 1e-4, ov.toExponential(2));

console.log('— Valeurs connues de l\'hydrogène —');
let info = P.radialInfo(1, 0, 1);
ok('<r>(1s) = 1,5 a0', close(info.rMean, 1.5, 1e-12));
ok('r le plus probable (1s) = 1 a0', close(info.rMostProbable, 1, 2e-3), info.rMostProbable.toFixed(4));
info = P.radialInfo(2, 0, 1);
ok('2s : 1 nœud radial à 2 a0', info.nodes.length === 1 && close(info.nodes[0], 2, 1e-6), info.nodes.map(x => x.toFixed(5)));
info = P.radialInfo(3, 0, 1);
ok('3s : nœuds à 1,9 et 7,1 a0 (3∓√3)·... = 1,9& 7,1', info.nodes.length === 2 && close(info.nodes[0], 1.9, 0.01) && close(info.nodes[1], 7.1, 0.01), info.nodes.map(x => x.toFixed(4)));
info = P.radialInfo(3, 1, 1);
ok('3p : 1 nœud à 6 a0', info.nodes.length === 1 && close(info.nodes[0], 6, 1e-6), info.nodes.map(x => x.toFixed(5)));
info = P.radialInfo(3, 2, 1);
ok('3d : aucun nœud radial', info.nodes.length === 0);
info = P.radialInfo(4, 0, 1);
ok('4s : 3 nœuds radiaux (n−l−1)', info.nodes.length === 3, info.nodes.map(x => x.toFixed(3)));
// <r> numérique vs analytique pour 3d
{ const nrm = P.radialNorm(3, 2, 1); let s = 0; const dr = 0.002; for (let r = dr / 2; r < 300; r += dr) { const R = P.radial(3, 2, 1, r, nrm); s += R * R * r * r * r * dr; }
  ok('<r>(3d) numérique = analytique', close(s, P.radialInfo(3, 2, 1).rMean, 1e-3), s.toFixed(5) + ' vs ' + P.radialInfo(3, 2, 1).rMean); }

console.log('— Harmoniques sphériques (normalisation sur la sphère) —');
{
  let worst = 0, worstC = 0;
  for (let l = 0; l <= 5; l++) for (let m = -l; m <= l; m++) {
    const n = 5; const c = { n, l: Math.min(l, n - 1), m, Zp: 1, coef: 1, pos: [0, 0, 0] };
    // intégrale angulaire de Y² avec R=1 : on évalue psiAt/R
    const am = Math.abs(m); let sR = 0, sC = 0; const nt = 400, np = 400;
    for (let it = 0; it < nt; it++) {
      const th = (it + .5) * Math.PI / nt, ct = Math.cos(th);
      const Pl = P.plm(l, am, ct) * P.ylmNorm(l, am);
      for (let ip = 0; ip < np; ip++) {
        const ph = (ip + .5) * 2 * Math.PI / np;
        let yr = m === 0 ? Pl : (m > 0 ? Math.SQRT2 * Pl * Math.cos(am * ph) : Math.SQRT2 * Pl * Math.sin(am * ph));
        sR += yr * yr * Math.sin(th) * (Math.PI / nt) * (2 * Math.PI / np);
        sC += Pl * Pl * Math.sin(th) * (Math.PI / nt) * (2 * Math.PI / np);
      }
    }
    worst = Math.max(worst, Math.abs(sR - 1)); worstC = Math.max(worstC, Math.abs(sC - 1));
  }
  ok('∫|Y_lm réel|²dΩ = 1 (l ≤ 5)', worst < 1e-4, worst.toExponential(2));
  ok('∫|Y_lm complexe|²dΩ = 1 (l ≤ 5)', worstC < 1e-4, worstC.toExponential(2));
}

console.log('— Éléments nodaux angulaires —');
let an = P.angularNodes(2, 0, false);
ok('3d_z² : 2 cônes à 54,74° et 125,26°', an.cones.length === 2 && close(an.cones[0], 54.7356, 1e-3) && close(an.cones[1], 125.2644, 1e-3), an.cones.map(x => x.toFixed(3)));
an = P.angularNodes(2, 2, false);
ok('3d_x²−y² : 2 plans, aucun cône', an.planes === 2 && an.cones.length === 0);
an = P.angularNodes(1, 0, false);
ok('2p_z : 1 cône à 90° (plan xy)', an.cones.length === 1 && close(an.cones[0], 90, 1e-3));
an = P.angularNodes(3, 0, false);
ok('f_z³ : 3 cônes (l nœuds)', an.cones.length === 3, an.cones.map(x => x.toFixed(2)));

console.log('— Champ 3D (grille) —');
for (const [n, l, m, Z, N] of [[1, 0, 0, 1, 96], [2, 1, 0, 1, 96], [3, 2, 0, 1, 96], [4, 0, 0, 1, 128]]) {
  const Zp = Z, L = P.radialExtent(n, l, Zp) * 1.05;
  const f = P.computeField([{ n, l, m, Zp, coef: 1, pos: [0, 0, 0], complex: false }], N, L, false);
  ok(`Σ|Ψ|²dV ≈ 1 sur la grille (n=${n}, l=${l}, m=${m}, N=${N})`, close(f.norm, 1, 0.02), f.norm.toFixed(5));
}
{ // probabilité englobée / seuil inverse
  const n = 2, l = 1, Zp = 1, L = P.radialExtent(n, l, Zp) * 1.05;
  const f = P.computeField([{ n, l, m: 0, Zp, coef: 1, pos: [0, 0, 0], complex: false }], 80, L, false);
  const t = P.thresholdForProb(f, 0.9), p = P.probEnclosed(f, t);
  ok('thresholdForProb ↔ probEnclosed cohérents (90 %)', close(p, 0.9, 0.01), p.toFixed(4));
}
{ // Monte-Carlo : <r> d'un échantillon 1s ≈ 1,5
  const L = P.radialExtent(1, 0, 1) * 1.05;
  const f = P.computeField([{ n: 1, l: 0, m: 0, Zp: 1, coef: 1, pos: [0, 0, 0], complex: false }], 96, L, false);
  const s = P.makeSampler(f), pts = P.samplePoints(f, s, 100000); let sr = 0;
  for (let i = 0; i < 100000; i++) sr += Math.hypot(pts.pos[3 * i], pts.pos[3 * i + 1], pts.pos[3 * i + 2]);
  ok('Monte-Carlo 1s : <r> ≈ 1,5 a0', close(sr / 100000, 1.5, 0.03), (sr / 100000).toFixed(4));
}
{ // complexe : |Ψ|² indépendant de φ
  const c = { n: 2, l: 1, m: 1, Zp: 1, coef: 1, pos: [0, 0, 0], complex: true }; P.prepComp(c); const o1 = [0, 0], o2 = [0, 0];
  P.psiAt(c, 1.2, 0.5, 0.7, o1); P.psiAt(c, -0.5, 1.2, 0.7, o2);
  ok('Orbitale complexe 2p(+1) : |Ψ|² invariant par rotation autour de z', close(o1[0] ** 2 + o1[1] ** 2, o2[0] ** 2 + o2[1] ** 2, 1e-12));
}

console.log('— Chimie —');
ok('118 symboles et 118 noms', C.SYMBOLS.length === 118 && C.NAMES_FR.length === 118, C.SYMBOLS.length + '/' + C.NAMES_FR.length);
ok('H : 1s¹', C.cfgString(C.atomOccupancy(1, true)) === '1s¹');
ok('C : 1s² 2s² 2p²', C.cfgString(C.atomOccupancy(6, true)) === '1s² 2s² 2p²');
ok('Na : 1s² 2s² 2p⁶ 3s¹', C.cfgString(C.atomOccupancy(11, true)) === '1s² 2s² 2p⁶ 3s¹');
ok('Fe (Klechkowski) : …4s² 3d⁶', C.cfgString(C.atomOccupancy(26, true)) === '1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d⁶', C.cfgString(C.atomOccupancy(26, true)));
ok('Fe par n croissant : …3d⁶ 4s²', C.cfgString(C.atomOccupancy(26, true), true) === '1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁶ 4s²');
ok('Fe condensée : [Ar] 4s² 3d⁶', C.condensed(C.atomOccupancy(26, true), 26) === '[Ar] 4s² 3d⁶', C.condensed(C.atomOccupancy(26, true), 26));
ok('Cr exception réelle : 4s¹ 3d⁵', C.cfgString(C.atomOccupancy(24, false)).endsWith('4s¹ 3d⁵'));
ok('Fe³⁺ : [Ar] 3d⁵', C.condensed(C.ionOccupancy(26, 3, true), 26, true) === '[Ar] 3d⁵', C.condensed(C.ionOccupancy(26, 3, true), 26, true));
ok('Cl⁻ : 1s² 2s² 2p⁶ 3s² 3p⁶', C.cfgString(C.ionOccupancy(17, -1, true)) === '1s² 2s² 2p⁶ 3s² 3p⁶');
ok('Li⁺ : 1s²', C.cfgString(C.ionOccupancy(3, 1, true)) === '1s²');
{ const o = C.atomOccupancy(26, true);
  ok('Slater Fe 4s : Zeff = 3,75', close(Z4(o, 4, 0), 3.75, 1e-9), Z4(o, 4, 0));
  ok('Slater Fe 3d : Zeff = 6,25', close(Z4(o, 3, 2), 6.25, 1e-9), Z4(o, 3, 2));
  ok('Slater C 2p : Zeff = 3,25', close(Z4(C.atomOccupancy(6, true), 2, 1), 3.25, 1e-9)); }
function Z4(o, n, l) { return Object.keys(o).reduce((a, k) => a + o[k], 0) - C.slater(o, n, l); }
{ const o = C.atomOccupancy(26, true), b = C.blockOf(26, o);
  ok('Fe : bloc d, période 4, groupe 8', b === 'd' && C.periodOf(26) === 4 && C.groupOf(26, o, b) === 8);
  ok('Fe : valence 4s, 3d', C.valenceShells(26, o).join() === '4s,3d'); }
{ const o = C.atomOccupancy(8, true), b = C.blockOf(8, o);
  ok('O : bloc p, groupe 16, valence 2s 2p', b === 'p' && C.groupOf(8, o, b) === 16 && C.valenceShells(8, o).join() === '2s,2p'); }
{ const bx = C.boxes('2p', 2).map(x => (x.up ? '↑' : '') + (x.down ? '↓' : '')).join('|');
  ok('Hund : C 2p² = ↑|↑|vide', bx === '↑|↑|', bx);
  const b4 = C.boxes('2p', 4).map(x => (x.up ? '↑' : '') + (x.down ? '↓' : '')).join('|');
  ok('Hund : O 2p⁴ = ↑↓|↑|↑', b4 === '↑↓|↑|↑', b4); }

console.log(fails ? `\n${fails} ÉCHEC(S)` : '\nTous les tests passent ✔');
process.exit(fails ? 1 : 0);
