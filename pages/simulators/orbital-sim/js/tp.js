/* =====================================================================
 * tp.js — « Travail à réaliser » du TP1 : questions du polycopié, réponses
 * calculées automatiquement (config. électronique, cases quantiques, nombres
 * quantiques, nœuds…) et boutons qui configurent le simulateur.
 * ===================================================================== */
(function (root) {
  'use strict';
  const P = Phys, C = Chem;
  const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).split('').map(c => SUPD[+c]).join('');
  let acts = [];

  const isAr = () => I18N.lang === 'ar';
  const X = (fr, ar) => (isAr() && ar) ? ar : fr;
  const nf = (x, d) => (x).toLocaleString(isAr() ? 'en' : I18N.lang, { maximumFractionDigits: d === undefined ? 3 : d });
  const A = P.A0;

  function act(label, state) { acts.push(state); return '<button class="btn" data-a="' + (acts.length - 1) + '">' + label + '</button>'; }
  function name(n, l, m) { return P.orbitalName(n, l, m, false).replace(/_(.+)$/, '<sub>$1</sub>'); }
  function psi(n, l, m) { return 'Ψ<sub>' + n + ',' + l + ',' + (m > 0 ? '+' : '') + m + '</sub>'; }

  function planeTxt(l, m) {
    const pl = X('plan', 'مستوى'), pls = X('plans', 'مستويات');
    if (l === 0) return X('aucun', 'لا يوجد');
    if (l === 1) return pl + ' ' + { '-1': 'xz', '0': 'xy', '1': 'yz' }[m];
    if (l === 2) {
      if (m === 0) return X('2 cônes (θ = 54,74° et 125,26°)', 'مخروطان (θ = 54.74° و 125.26°)');
      if (m === 2) return pls + ' y = x ' + X('et', 'و') + ' y = −x';
      return pls + ' ' + { '-2': 'xz + yz', '-1': 'xy + xz', '1': 'xy + yz' }[m];
    }
    const a = P.angularNodes(l, m, false);
    return a.planes + ' ' + pls + ' + ' + a.cones.map(c => nf(c, 2) + '°').join(' ; ');
  }

  function nodeTable(list, Z) {
    let h = '<table class="obs-table"><tr><th>' + X('Orbitale', 'الفلك') + '</th><th>' + X('nœuds radiaux', 'عقد شعاعية') + '</th><th>' + X('éléments nodaux angulaires', 'العناصر العقدية الزاوية') + '</th><th>' + X('total', 'المجموع') + '</th></tr>';
    for (const [n, l, m] of list) {
      const ri = P.radialInfo(n, l, Z);
      h += '<tr><td>' + name(n, l, m) + '</td><td>' + ri.nodes.length + (ri.nodes.length ? ' (' + ri.nodes.map(r => nf(r * A, 3)).join(' ; ') + ' Å)' : '') + '</td><td>' + planeTxt(l, m) + '</td><td>' + (n - 1) + '</td></tr>';
    }
    return h + '</table>';
  }
  function sizeTable(list, Z) {
    let h = '<table class="obs-table"><tr><th>' + X('Orbitale', 'الفلك') + '</th><th>n</th><th>' + X('nœuds radiaux', 'عقد شعاعية') + '</th><th>⟨r⟩ (Å)</th><th>r<sub>99,95%</sub> (Å)</th></tr>';
    for (const [n, l] of list) {
      const ri = P.radialInfo(n, l, Z);
      h += '<tr><td>' + n + P.LETTERS[l] + '</td><td>' + n + '</td><td>' + ri.nodes.length + '</td><td>' + nf(ri.rMean * A, 3) + '</td><td>' + nf(ri.rExtent * A, 3) + '</td></tr>';
    }
    return h + '</table>';
  }

  /* ---- Textes d'observation ---- */
  const T = {
    points: () => X('Chaque point est une position possible de l\'électron, tirée au hasard selon la densité de probabilité |Ψ|² (méthode Monte-Carlo). Les régions où les points sont serrés sont celles où la probabilité de présence est la plus forte : l\'électron n\'a pas de trajectoire, seulement un <b>nuage de probabilité</b>.',
      'كل نقطة تمثل موضعاً ممكناً للإلكترون يُسحب عشوائياً وفق كثافة الاحتمال |Ψ|² (طريقة مونت-كارلو). المناطق الكثيفة بالنقاط هي الأكثر احتمالاً لتواجد الإلكترون: لا يوجد مسار بل <b>سحابة احتمالية</b>.'),
    poly: () => X('La surface est l\'ensemble des points où Ψ² garde une valeur constante (le seuil <i>Psi^2 probability 10^x</i>). Elle délimite le volume dans lequel l\'électron a une probabilité donnée (ex. 90 %) de se trouver : c\'est la « forme » de l\'orbitale. Plus le seuil est petit (x très négatif), plus la surface est éloignée du noyau.',
      'السطح هو مجموعة النقاط التي تكون عندها Ψ² ثابتة (العتبة <i>Psi^2 probability 10^x</i>). يحدّ حجماً يوجد فيه الإلكترون باحتمال معيّن (مثلاً 90%): إنه «شكل» الفلك. كلما صغرت العتبة ابتعد السطح عن النواة.'),
    cuts1s: () => X('Plane (1/2), Corner (1/4) et Wedge (1/8) retirent successivement une moitié, un quart, un huitième de l\'orbitale. Pour <b>1s</b>, l\'intérieur est plein : la densité décroît régulièrement du noyau vers l\'extérieur (les lignes de niveau sont des cercles concentriques) et il n\'y a <b>aucune surface nodale</b> (n−l−1 = 0).',
      'تُزيل Plane (1/2) وCorner (1/4) وWedge (1/8) على التوالي نصف الفلك ثم ربعه ثم ثمنه. بالنسبة لـ <b>1s</b> الداخل ممتلئ: الكثافة تتناقص بانتظام من النواة نحو الخارج (خطوط المستوى دوائر متمركزة) و<b>لا يوجد سطح عقدي</b> (n−l−1 = 0).'),
    cutsNs: (n, Z) => {
      const ri = P.radialInfo(n, 0, Z), r = ri.nodes.map(x => nf(x * A, 3)).join(' ; ');
      return X('Contrairement à 1s, la coupe de <b>' + n + 's</b> révèle <b>' + ri.nodes.length + ' surface(s) sphérique(s) nodale(s)</b> (n−1), à r = ' + r + ' Å (pour Z = ' + Z + ') : la densité s\'y annule et sépare un cœur dense de coquilles successives. L\'orbitale est aussi bien plus étendue (⟨r⟩ = ' + nf(ri.rMean * A, 3) + ' Å) car ⟨r⟩ croît avec n².',
        'بخلاف 1s يكشف مقطع <b>' + n + 's</b> عن <b>' + ri.nodes.length + ' سطحاً كروياً عقدياً</b> عند r = ' + r + ' Å (من أجل Z = ' + Z + ') تنعدم عندها الكثافة وتفصل قلباً كثيفاً عن قشور متتالية. كما أن الفلك أكثر امتداداً (⟨r⟩ = ' + nf(ri.rMean * A, 3) + ' Å) لأن ⟨r⟩ تزداد مع n².');
    },
    p: () => X('Chaque orbitale 2p a deux lobes de signes opposés (Ψ > 0 / Ψ < 0) alignés sur un axe : <b>2p<sub>x</sub></b> sur x, <b>2p<sub>y</sub></b> sur y, <b>2p<sub>z</sub></b> sur z. Elles ont même forme, même énergie (dégénérées) mais des orientations différentes (m = +1, −1, 0). Le noyau est dans un plan nodal.',
      'لكل فلك 2p فصّان بإشارتين متعاكستين (Ψ > 0 / Ψ < 0) على محور واحد: <b>2p<sub>x</sub></b> على x و<b>2p<sub>y</sub></b> على y و<b>2p<sub>z</sub></b> على z. لها الشكل والطاقة نفسهما (متنكّسة) واتجاهات مختلفة (m = +1, −1, 0). النواة تقع في مستوى عقدي.'),
    d: () => X('Les cinq orbitales 3d (l = 2) ont <b>deux surfaces nodales angulaires</b> : quatre lobes en « trèfle » pour d<sub>xy</sub>, d<sub>xz</sub>, d<sub>yz</sub> (deux plans perpendiculaires) et d<sub>x²−y²</sub> (deux plans diagonaux), et pour d<sub>z²</sub> deux lobes sur z entourés d\'un anneau, avec <b>deux cônes nodaux</b> (θ = 54,74° et 125,26°). Aucun nœud radial (n−l−1 = 0).',
      'للأفلاك 3d الخمسة (l = 2) <b>سطحان عقديان زاويان</b>: أربعة فصوص على شكل «برسيم» لـ d<sub>xy</sub> وd<sub>xz</sub> وd<sub>yz</sub> (مستويان متعامدان) ولـ d<sub>x²−y²</sub> (مستويان قطريان)، أما d<sub>z²</sub> فلها فصّان على z تحيط بهما حلقة مع <b>مخروطين عقديين</b> (θ = 54.74° و125.26°). لا توجد عقد شعاعية (n−l−1 = 0).')
  };

  function elementTitle(Z) {
    return Z === 1 ? X('I. Étude de l\'atome d\'hydrogène (Z=1)', 'I. دراسة ذرة الهيدروجين (Z=1)')
      : Z === 6 ? X('II. Étude de l\'atome du carbone (Z=6)', 'II. دراسة ذرة الكربون (Z=6)')
        : X('III. Étude de l\'atome du fer (Z=26)', 'III. دراسة ذرة الحديد (Z=26)');
  }
  function elName(Z) { return Z === 1 ? X('l\'atome d\'hydrogène', 'ذرة الهيدروجين') : Z === 6 ? X('l\'atome de carbone', 'ذرة الكربون') : X('l\'atome de fer', 'ذرة الحديد'); }

  function q(txt) { return '<div class="tpq">' + txt + '</div>'; }
  function a(txt) { return '<div class="tpa">' + txt + '</div>'; }
  function step(title, inner, open) { return '<details class="tpstep"' + (open ? ' open' : '') + '><summary>' + title + '</summary><div class="in">' + inner + '</div></details>'; }

  function basics(Z) {
    const occ = C.atomOccupancy(Z, true), val = C.valenceShells(Z, occ);
    const cfg = C.cfgString(occ, false), cfgN = C.cfgString(occ, true), cond = C.condensed(occ, Z, false);
    let qn = '';
    for (const k of val) { const n = C.nOf(k), l = C.lOf(k); for (let m = -l; m <= l; m++) qn += '<span class="tag">' + psi(n, l, m) + ' = ' + name(n, l, m) + '</span>'; }
    const valList = val.map(k => k + sup(occ[k] || 0)).join(' ');
    const boxes = '<div class="boxes">' + val.map(k => App.boxesHTML(k, occ[k] || 0)).join('') + '</div>';
    return step('1. ' + X('Configuration électronique', 'التوزيع الإلكتروني'),
      q(X('Écrire la configuration électronique de ', 'اكتب التوزيع الإلكتروني لـ ') + elName(Z) + '.') +
      a('<b>' + cfg + '</b><br><span class="muted">' + X('par n croissant : ', 'حسب n تصاعدياً: ') + cfgN + ' · ' + cond + '</span><br><span class="muted">' + X('Règles : Klechkowski (ordre de remplissage), Pauli (≤ 2 électrons de spins opposés par case), Hund (multiplicité maximale).', 'القواعد: Klechkowski (ترتيب الملء) وPauli (إلكترونان كحد أقصى بسبينين متعاكسين) وHund (أقصى تعدّدية).') + '</span>'), Z === 1) +
      step('2. ' + X('Couche de valence en cases quantiques', 'طبقة التكافؤ بالخانات الكمية'),
        q(X('Écrire sous forme de cases quantiques sa couche de valence.', 'اكتب طبقة التكافؤ على شكل خانات كمية.')) +
        a('<b>' + valList + '</b>' + boxes), false) +
      step('3. ' + X('Nombres quantiques de la couche de valence', 'الأعداد الكمية لطبقة التكافؤ'),
        q(X('Donner les nombres quantiques caractéristiques des orbitales de la couche de valence, sous la forme Ψ<sub>n,l,m</sub>.', 'أعطِ الأعداد الكمية المميّزة لأفلاك طبقة التكافؤ على شكل Ψ<sub>n,l,m</sub>.')) +
        a('<div>' + qn + '</div><div class="muted" style="margin-top:6px">' + X('n : couche · l : sous-couche (0 s, 1 p, 2 d) · m : de −l à +l (orientation)', 'n: الطبقة · l: الطبقة الفرعية (0 s، 1 p، 2 d) · m: من −l إلى +l (التوجّه)') + '</div>' +
          act(X('Visualiser dans le simulateur', 'اعرض في المحاكي'), { Z, n: C.nOf(val[0]), l: C.lOf(val[0]), m: 0, mode: 'polygons' })), false);
  }

  function hydrogen() {
    const Z = 1;
    return basics(Z) +
      step('4. ' + X('Visualisation de l\'orbitale 1s', 'عرض الفلك 1s'),
        q(X('a) Avec Orbital Viewer, visualiser l\'orbitale 1s (modes Points et Polygones).', 'أ) باستعمال Orbital Viewer اعرض الفلك 1s (نمط النقاط ونمط المضلعات).')) +
        '<div class="tp-actions">' + act('1s · ' + X('Points', 'نقاط'), { Z, n: 1, l: 0, m: 0, mode: 'points' }) + act('1s · ' + X('Polygones', 'مضلعات'), { Z, n: 1, l: 0, m: 0, mode: 'polygons' }) + '</div>' +
        q(X('b) Représenter l\'orbitale 1s en mode Points : que représentent ces points ?', 'ب) مثّل 1s بنمط النقاط: ماذا تمثل هذه النقاط؟')) + a(T.points()) +
        q(X('c) Représenter 1s en mode Polygons : que représente cette surface ?', 'ج) مثّل 1s بنمط المضلعات: ماذا يمثل هذا السطح؟')) + a(T.poly()) +
        q(X('d) Vues en coupe de 1s : Plan 1/2, Corner 1/4, Wedge 1/8.', 'د) مقاطع الفلك 1s: Plane 1/2 وCorner 1/4 وWedge 1/8.')) +
        '<div class="tp-actions">' + act('Plane 1/2', { Z, n: 1, l: 0, m: 0, mode: 'polygons', cut: { type: 1 } }) + act('Corner 1/4', { Z, n: 1, l: 0, m: 0, mode: 'polygons', cut: { type: 2 } }) + act('Wedge 1/8', { Z, n: 1, l: 0, m: 0, mode: 'polygons', cut: { type: 3 } }) + '</div>' + a(T.cuts1s()), true);
  }

  function carbon() {
    const Z = 6, st = (n, l, m, o) => Object.assign({ Z, n, l, m, mode: 'polygons' }, o || {});
    return basics(Z) +
      step('4. ' + X('Visualisation de l\'orbitale 2s', 'عرض الفلك 2s'),
        q(X('a) Visualiser et représenter 2s en mode Points et en mode surface polygonale.', 'أ) اعرض ومثّل 2s بنمط النقاط ونمط السطح المضلّع.')) +
        '<div class="tp-actions">' + act('2s · ' + X('Points', 'نقاط'), st(2, 0, 0, { mode: 'points' })) + act('2s · ' + X('Polygones', 'مضلعات'), st(2, 0, 0)) + '</div>' +
        q(X('b) Effectuer les vues en coupe (Plan 1/2, Corner 1/4, Wedge 1/8). Comparer avec 1s : que constatez-vous ?', 'ب) أنجز المقاطع (Plane وCorner وWedge) وقارن مع 1s: ماذا تلاحظ؟')) +
        '<div class="tp-actions">' + act('Plane 1/2', st(2, 0, 0, { cut: { type: 1 } })) + act('Corner 1/4', st(2, 0, 0, { cut: { type: 2 } })) + act('Wedge 1/8', st(2, 0, 0, { cut: { type: 3 } })) + act(X('Comparer : 1s Plane', 'قارن: 1s Plane'), st(1, 0, 0, { cut: { type: 1 } })) + '</div>' +
        a(T.cutsNs(2, Z) + '<br>' + sizeTable([[1, 0], [2, 0]], Z)), false) +
      step('5. ' + X('Visualisation des orbitales 2p', 'عرض الأفلاك 2p'),
        q(X('a) Visualiser et représenter les orbitales 2p en mode Points et en mode surface polygonale.', 'أ) اعرض ومثّل الأفلاك 2p بنمط النقاط ونمط السطح المضلّع.')) +
        '<div class="tp-actions">' + [[-1, 'y'], [0, 'z'], [1, 'x']].map(([m, ax]) => act('2p' + ax + ' · ' + X('Pts', 'نقاط'), st(2, 1, m, { mode: 'points' })) + act('2p' + ax + ' · ' + X('Poly', 'مضلع'), st(2, 1, m))).join('') + '</div>' + a(T.p()) +
        q(X('b) Visualiser les éléments nodaux des 3 OA (Display / Asymptote). Déterminer les éléments nodaux de ces orbitales 2p.', 'ب) اعرض العناصر العقدية للأفلاك الثلاثة (Display / Asymptote) وحدّدها.')) +
        '<div class="tp-actions">' + [[-1, 'y'], [0, 'z'], [1, 'x']].map(([m, ax]) => act(X('nœuds', 'عقد') + ' 2p' + ax, st(2, 1, m, { mode: 'raytraced', nodes: true, shell: 0.35, vol: 0 }))).join('') + '</div>' +
        a(nodeTable([[2, 1, 1], [2, 1, -1], [2, 1, 0]], Z) + '<div class="muted">' + X('Règle : nœuds totaux = n−1 ; angulaires = l ; radiaux = n−l−1.', 'القاعدة: العقد الكلية = n−1 ؛ الزاوية = l ؛ الشعاعية = n−l−1.') + '</div>'), false);
  }

  function iron() {
    const Z = 26, st = (n, l, m, o) => Object.assign({ Z, n, l, m, mode: 'polygons' }, o || {});
    const d5 = [[3, 2, -2], [3, 2, -1], [3, 2, 0], [3, 2, 1], [3, 2, 2]];
    return basics(Z) +
      step('4. ' + X('Visualisation de l\'orbitale 4s', 'عرض الفلك 4s'),
        q(X('a) Visualiser et représenter 4s en mode Points et surface polygonale.', 'أ) اعرض ومثّل 4s بنمط النقاط والسطح المضلّع.')) +
        '<div class="tp-actions">' + act('4s · ' + X('Points', 'نقاط'), st(4, 0, 0, { mode: 'points' })) + act('4s · ' + X('Polygones', 'مضلعات'), st(4, 0, 0)) + '</div>' +
        q(X('b) Vues en coupe Plan 1/2, Corner 1/4, Wedge 1/8. Comparer avec 1s et 2s : que constatez-vous ?', 'ب) المقاطع Plane وCorner وWedge. قارن مع 1s و2s: ماذا تلاحظ؟')) +
        '<div class="tp-actions">' + act('Plane 1/2', st(4, 0, 0, { cut: { type: 1 }, prob: 0.9 })) + act('Corner 1/4', st(4, 0, 0, { cut: { type: 2 } })) + act('Wedge 1/8', st(4, 0, 0, { cut: { type: 3 } })) + act('4s ' + X('translucide', 'شفاف'), st(4, 0, 0, { mode: 'raytraced', nodes: true, vol: 3 })) + '</div>' +
        a(T.cutsNs(4, Z) + '<br>' + sizeTable([[1, 0], [2, 0], [4, 0]], Z) + '<div class="muted">' + X('Remarque : avec Z = 26 (hydrogénoïde), les orbitales sont très contractées. Activez « Charge effective de Slater » (Z_eff(4s) = 3,75) pour une taille réaliste.', 'ملاحظة: مع Z = 26 (هيدروجينية) تكون الأفلاك منكمشة جداً. فعّل «الشحنة الفعلية لـ Slater» (Z_eff(4s) = 3.75) للحصول على حجم واقعي.') + '</div>' +
          act('4s + Slater', st(4, 0, 0, { zeff: true }))), false) +
      step('5. ' + X('Visualisation des orbitales 3d', 'عرض الأفلاك 3d'),
        q(X('a) Visualiser et représenter les orbitales 3d en mode Points et en mode surface polygonale.', 'أ) اعرض ومثّل الأفلاك 3d بنمط النقاط والسطح المضلّع.')) +
        '<div class="tp-actions">' + d5.map(([n, l, m]) => act(name(n, l, m).replace(/<\/?sub>/g, '') + ' · ' + X('Poly', 'مضلع'), st(n, l, m, { zeff: false }))).join('') + '</div>' +
        '<div class="tp-actions">' + d5.map(([n, l, m]) => act(name(n, l, m).replace(/<\/?sub>/g, '') + ' · ' + X('Pts', 'نقاط'), st(n, l, m, { mode: 'points' }))).join('') + '</div>' +
        q(X('b) Visualiser les éléments nodaux pour les 5 OA et les déterminer.', 'ب) اعرض العناصر العقدية للأفلاك الخمسة وحدّدها.')) +
        '<div class="tp-actions">' + d5.map(([n, l, m]) => act(X('nœuds ', 'عقد ') + name(n, l, m).replace(/<\/?sub>/g, ''), st(n, l, m, { mode: 'raytraced', nodes: true, shell: 0.3, vol: 0 }))).join('') + '</div>' +
        a(T.d() + nodeTable(d5, Z)), false);
  }

  function render(el, app) {
    acts = [];
    el.innerHTML = '<h3 style="margin:0 0 4px">' + I18N.t('tpTitle') + '</h3>' +
      '<p class="muted">' + X('Chaque question est liée au simulateur : les boutons configurent l\'orbitale, le mode et la coupe ; les réponses sont calculées à partir des équations de Schrödinger.', 'كل سؤال مرتبط بالمحاكي: الأزرار تضبط الفلك والنمط والمقطع، والأجوبة محسوبة من معادلة شرودنغر.') + '</p>' +
      '<details class="tpstep" open><summary>' + elementTitle(1) + '</summary><div class="in">' + hydrogen() + '</div></details>' +
      '<details class="tpstep"><summary>' + elementTitle(6) + '</summary><div class="in">' + carbon() + '</div></details>' +
      '<details class="tpstep"><summary>' + elementTitle(26) + '</summary><div class="in">' + iron() + '</div></details>';
    el.querySelectorAll('button[data-a]').forEach(b => b.onclick = () => app.load(acts[+b.dataset.a]));
  }

  root.TP = { render, planeTxt };
})(window);
