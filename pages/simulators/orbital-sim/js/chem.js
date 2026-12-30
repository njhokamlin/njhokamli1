/* =====================================================================
 * chem.js — Éléments, configuration électronique (Klechkowski / Pauli / Hund),
 * couche de valence, cases quantiques, ions, charge effective de Slater.
 * ===================================================================== */
(function (root) {
  'use strict';

  const SYMBOLS = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
    'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu ' +
    'Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr ' +
    'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');

  const NAMES_FR = ('Hydrogène,Hélium,Lithium,Béryllium,Bore,Carbone,Azote,Oxygène,Fluor,Néon,Sodium,Magnésium,Aluminium,Silicium,Phosphore,Soufre,Chlore,Argon,' +
    'Potassium,Calcium,Scandium,Titane,Vanadium,Chrome,Manganèse,Fer,Cobalt,Nickel,Cuivre,Zinc,Gallium,Germanium,Arsenic,Sélénium,Brome,Krypton,' +
    'Rubidium,Strontium,Yttrium,Zirconium,Niobium,Molybdène,Technétium,Ruthénium,Rhodium,Palladium,Argent,Cadmium,Indium,Étain,Antimoine,Tellure,Iode,Xénon,' +
    'Césium,Baryum,Lanthane,Cérium,Praséodyme,Néodyme,Prométhium,Samarium,Europium,Gadolinium,Terbium,Dysprosium,Holmium,Erbium,Thulium,Ytterbium,Lutécium,' +
    'Hafnium,Tantale,Tungstène,Rhénium,Osmium,Iridium,Platine,Or,Mercure,Thallium,Plomb,Bismuth,Polonium,Astate,Radon,' +
    'Francium,Radium,Actinium,Thorium,Protactinium,Uranium,Neptunium,Plutonium,Américium,Curium,Berkélium,Californium,Einsteinium,Fermium,Mendélévium,Nobélium,Lawrencium,' +
    'Rutherfordium,Dubnium,Seaborgium,Bohrium,Hassium,Meitnérium,Darmstadtium,Roentgenium,Copernicium,Nihonium,Flérovium,Moscovium,Livermorium,Tennesse,Oganesson').split(',');

  const NOBLE = [2, 10, 18, 36, 54, 86, 118];
  const LET = 'spdf';
  // Ordre de Klechkowski (règle de Madelung : n+l croissant, puis n croissant)
  const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
  const cap = key => 2 * (2 * LET.indexOf(key[1]) + 1);
  const nOf = key => +key[0];
  const lOf = key => LET.indexOf(key[1]);

  // Exceptions réelles à la règle de Klechkowski (état fondamental expérimental)
  const EXCEPT = {
    24: { '4s': 1, '3d': 5 }, 29: { '4s': 1, '3d': 10 }, 41: { '5s': 1, '4d': 4 }, 42: { '5s': 1, '4d': 5 },
    44: { '5s': 1, '4d': 7 }, 45: { '5s': 1, '4d': 8 }, 46: { '5s': 0, '4d': 10 }, 47: { '5s': 1, '4d': 10 },
    57: { '4f': 0, '5d': 1 }, 58: { '4f': 1, '5d': 1 }, 64: { '4f': 7, '5d': 1 }, 78: { '6s': 1, '5d': 9 },
    79: { '6s': 1, '5d': 10 }, 89: { '5f': 0, '6d': 1 }, 90: { '5f': 0, '6d': 2 }, 91: { '5f': 2, '6d': 1 },
    92: { '5f': 3, '6d': 1 }, 93: { '5f': 4, '6d': 1 }, 96: { '5f': 7, '6d': 1 }, 103: { '6d': 0, '7p': 1 }
  };

  /* Remplissage par électrons (Klechkowski) → objet {'1s':2,...} */
  function fillElectrons(ne) {
    const occ = {};
    let left = ne;
    for (const k of ORDER) {
      if (left <= 0) break;
      const t = Math.min(cap(k), left);
      occ[k] = t; left -= t;
    }
    return occ;
  }
  function atomOccupancy(Z, strict) {
    const occ = fillElectrons(Z);
    if (!strict && EXCEPT[Z]) Object.assign(occ, EXCEPT[Z]);
    for (const k of Object.keys(occ)) if (occ[k] === 0) delete occ[k];
    return occ;
  }
  function isException(Z) { return !!EXCEPT[Z]; }

  /* Ion de charge q (q>0 cation : on retire les électrons de n le plus élevé) */
  function ionOccupancy(Z, q, strict) {
    if (!q) return atomOccupancy(Z, strict);
    if (q < 0) return fillElectrons(Z - q);
    const occ = Object.assign({}, atomOccupancy(Z, strict));
    let rem = q;
    while (rem > 0) {
      const keys = Object.keys(occ).sort((a, b) => nOf(b) - nOf(a) || lOf(b) - lOf(a));
      if (!keys.length) break;
      const k = keys[0], t = Math.min(occ[k], rem);
      occ[k] -= t; rem -= t;
      if (occ[k] === 0) delete occ[k];
    }
    return occ;
  }

  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = n => String(n).split('').map(c => SUP[c]).join('');
  function cfgString(occ, byN) {
    const keys = Object.keys(occ);
    const ordered = byN ? keys.sort((a, b) => nOf(a) - nOf(b) || lOf(a) - lOf(b))
                        : ORDER.filter(k => occ[k] !== undefined);
    return ordered.map(k => k + sup(occ[k])).join(' ');
  }
  function nobleCore(Z) {                         // plus grand gaz noble strictement inférieur à Z
    let g = 0;
    for (const z of NOBLE) if (z < Z) g = z;
    return g;
  }
  const NOBLE_SYM = { 2: 'He', 10: 'Ne', 18: 'Ar', 36: 'Kr', 54: 'Xe', 86: 'Rn' };
  function condensed(occ, Z, byN) {
    const g = nobleCore(Z);
    if (!g) return cfgString(occ, byN);
    const core = fillElectrons(g), rest = {};
    for (const k of Object.keys(occ)) {
      const d = occ[k] - (core[k] || 0);
      if (d > 0) rest[k] = d;
    }
    return '[' + NOBLE_SYM[g] + '] ' + cfgString(rest, byN);
  }

  /* Bloc, période, groupe (selon le cours) */
  function periodOf(Z) { for (let i = 0; i < NOBLE.length; i++) if (Z <= NOBLE[i]) return i + 1; return 7; }
  function blockOf(Z, occ) {
    if ((Z >= 57 && Z <= 71) || (Z >= 89 && Z <= 103)) return 'f';
    if (Z === 2) return 's';
    let last = null;
    for (const k of ORDER) if (occ[k]) last = k;
    return last ? last[1] : 's';
  }
  function groupOf(Z, occ, block) {
    if (block === 'f') return null;
    const per = periodOf(Z), ns = occ[per + 's'] || 0;
    if (Z === 2) return 18;
    if (block === 's') return ns;
    if (block === 'p') return 12 + (occ[per + 'p'] || 0);
    return Math.min(12, ns + (occ[(per - 1) + 'd'] || 0));
  }
  /* Sous-couches de valence : s → ns ; p → ns np ; d → ns (n-1)d ; f → ns (n-1)d (n-2)f */
  function valenceShells(Z, occ) {
    const n = periodOf(Z), block = blockOf(Z, occ), res = [];
    res.push(n + 's');
    if (block === 'p') res.push(n + 'p');
    if (block === 'd') res.push((n - 1) + 'd');
    if (block === 'f') { res.push((n - 1) + 'd'); res.push((n - 2) + 'f'); }
    return res.filter(k => k !== '1d');
  }

  /* Cases quantiques : règle de Hund puis Pauli. Cases ordonnées m = −l … +l */
  function boxes(key, electrons) {
    const l = lOf(key), nb = 2 * l + 1, b = [];
    for (let i = 0; i < nb; i++) b.push({ m: i - l, up: false, down: false });
    let e = electrons;
    for (let i = 0; i < nb && e > 0; i++, e--) b[i].up = true;      // Hund : un électron ↑ par case
    for (let i = 0; i < nb && e > 0; i++, e--) b[i].down = true;    // puis appariement ↓
    return b;
  }

  /* ---- Charge effective de Slater pour l'orbitale (n,l) ---- */
  function slater(occ, n, l) {
    const key = (nn, ll) => nn * 10 + (ll <= 1 ? 0 : ll);
    const K = key(n, l);
    let S = 0, same = 0;
    for (const k of Object.keys(occ)) {
      const cnt = occ[k], en = nOf(k), el = lOf(k), kk = key(en, el);
      if (kk === K) { same += cnt; continue; }
      if (l <= 1) {
        if (en === n - 1) S += cnt * 0.85;
        else if (en <= n - 2) S += cnt * 1.0;
      } else if (kk < K) S += cnt * 1.0;
    }
    S += Math.max(same - 1, 0) * (n === 1 ? 0.30 : 0.35);
    return S;
  }

  /* Ion monoatomique stable prévu (règles de l'octet / du duet) */
  function stableIon(Z, occ) {
    const block = blockOf(Z, occ), g = groupOf(Z, occ, block);
    if (Z === 1) return '+1 / −1';
    if (Z === 2 || g === 18) return '0';
    if (block === 's') return '+' + g;
    if (block === 'p') {
      if (g === 13) return '+3';
      if (g === 14) return '±4';
      return String(g - 18);
    }
    return 'variable (+2, +3 …)';
  }

  root.Chem = {
    SYMBOLS, NAMES_FR, ORDER, LET, cap, nOf, lOf, atomOccupancy, ionOccupancy, isException, cfgString,
    condensed, nobleCore, periodOf, blockOf, groupOf, valenceShells, boxes, slater, stableIon, fillElectrons
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Chem;
})(typeof window !== 'undefined' ? window : globalThis);
