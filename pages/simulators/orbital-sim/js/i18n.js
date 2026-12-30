/* i18n.js — Français (langue du TP) · العربية · English */
(function (root) {
  'use strict';
  const D = {
    fr: {
      appTitle: 'Orbital Lab', appSub: 'Simulation des orbitales atomiques · TP1 Atomistique · SMPC S1',
      secOrbital: 'Orbitale', secMix: 'Hybridation & molécule', secRender: 'Rendu', secCut: 'Coupes (Cutaway)', secView: 'Vue',
      quick: 'Choix rapide', n: 'n — nombre quantique principal', l: 'l — nombre quantique secondaire', m: 'm — nombre quantique magnétique',
      nShort: 'n', lShort: 'l', mShort: 'm', Z: 'Protons (Z)', mass: 'Masse du noyau (uma)', massHint: 'vide = noyau de masse infinie',
      realOrb: 'Réelles', complexOrb: 'Complexes (phase)', orbType: 'Type d\'orbitales', zeff: 'Charge effective de Slater (Z_eff)',
      hybrid: 'Hybridation (n ≥ 2)', none: 'Aucune', second: 'Ajouter un 2ᵉ atome (Add)', dist: 'Distance internucléaire (Å)',
      axis: 'Axe de liaison', factor: 'Facteur (±1)', factorHint: '−1 inverse les phases de l\'orbitale',
      mode: 'Mode d\'affichage', mPoints: 'Points', mPoly: 'Polygones', mRay: 'Raytracé',
      thr: 'Seuil Ψ² (10^x a₀⁻³)', prob: 'Probabilité englobée par la surface', nPts: 'Nombre de points', ptSize: 'Taille des points',
      ptAlpha: 'Opacité des points', anim: 'Apparition progressive des points', resample: 'Retirer les points',
      res: 'Résolution de la grille', quality: 'Qualité du rendu', shell: 'Opacité de la surface', vol: 'Densité volumique',
      nodes: 'Surfaces nodales (asymptotes)', nodesCplx: 'Indisponible en mode complexe', axes: 'Axes', ticks: 'Graduations (Å)', nuclei: 'Noyau',
      palette: 'Couleurs (phase +/−)', theme: 'Thème', dark: 'Sombre', light: 'Clair',
      cutType: 'Type de coupe', cNone: 'Aucune', cPlane: 'Plane — retire 1/2', cCorner: 'Corner — retire 1/4', cWedge: 'Wedge — retire 1/8',
      invert: 'Invert (inverser la coupe)', rot: 'Orientation (α, β, γ)', loc: 'Position (x, y, z)',
      resetView: 'Réinitialiser la vue', auto: 'Rotation automatique', shot: 'Capturer (PNG)', full: 'Plein écran',
      tabInfo: 'Infos', tabRadial: 'Radial', tabSlice: 'Coupe 2D', tabAtom: 'Atome', tabTP: 'TP', tabReport: 'Rapport',
      computing: 'Calcul de Ψ…', noWebgl: 'WebGL2 est requis. Utilisez Chrome, Edge ou Firefox récents (accélération matérielle activée).',
      // infos
      iName: 'Orbitale', iShell: 'Couche', iSub: 'Sous-couche', iDeg: 'Dégénérescence (cases)', iElec: 'Capacité', iEnergy: 'Énergie E', iZeff: 'Z utilisé',
      iBohr: 'Rayon de Bohr n²a₀/Z', iMean: '⟨r⟩', iRms: 'r quadratique √⟨r²⟩', iMp: 'r le plus probable', iExt: 'Extension (99,95 %)',
      iNodesR: 'Nœuds radiaux (n−l−1)', iNodesA: 'Nœuds angulaires (l)', iNodesT: 'Nœuds totaux (n−1)', iPlanes: 'plans nodaux', iCones: 'cônes nodaux',
      iPlaneXY: 'plan xy', iNorm: 'Normalisation ∫|Ψ|²dV', iEnc: 'Probabilité dans la surface', iPsiMax: '|Ψ|max', iUnit: 'Unité de longueur',
      iFormula: 'Fonction d\'onde', none0: 'aucun', shellWord: 'couche', degenWord: 'orbitales', copyInfo: 'Copier la fiche',
      // radial
      rRadial: 'Fonction radiale R(r)', rProb: 'Densité radiale P(r)=r²R²', rMC: 'Histogramme Monte-Carlo', rNodes: 'nœuds', rMean: '⟨r⟩', rMp: 'r max', rBohr: 'Bohr',
      rHint: 'Les nœuds radiaux sont les zéros de R(r) : surfaces sphériques où la probabilité de présence est nulle.',
      // slice
      sPlane: 'Plan de coupe', sPos: 'Position du plan', sHint: 'Rouge/bleu = signe de Ψ. Contour blanc = surface Ψ² = seuil. Cyan = nœuds.', sProbe: 'Sonde',
      // atom
      aZ: 'Numéro atomique Z', aQ: 'Charge de l\'ion', aStrict: 'Règle de Klechkowski stricte (cours)', aCfg: 'Configuration électronique', aCfgN: 'Ordre des couches (n croissant)',
      aCond: 'Notation condensée', aVal: 'Couche de valence', aBoxes: 'Cases quantiques (Pauli + Hund)', aQN: 'Orbitales de la couche de valence (cliquer pour visualiser)',
      aPos: 'Position', aPeriod: 'Période', aGroup: 'Groupe', aBlock: 'Bloc', aIon: 'Ion monoatomique stable prévu', aSlater: 'Charges effectives de Slater',
      aExcept: 'Exception réelle à Klechkowski (état fondamental expérimental) — activez le mode non strict pour la voir.', aElectrons: 'électrons', aCore: 'Cœur', aVE: 'électrons de valence',
      aLoad: 'Visualiser', aFam: 'Famille',
      // tp / report
      tpTitle: 'Travail à réaliser — TP1', rep: 'Rapport de TP', repHint: 'Capturez des vues (bouton PNG ou ici) puis exportez un rapport HTML imprimable avec vos captures et les fiches orbitales.',
      repAdd: 'Ajouter la vue actuelle', repExport: 'Exporter le rapport (HTML)', repEmpty: 'Aucune capture pour le moment.', repName: 'Nom / Groupe', repDel: 'Supprimer', repNote: 'Légende',
      help: 'Aide', helpBody: 'Souris : glisser = tourner · molette = zoom · double-clic = réinitialiser. Tactile : un doigt = tourner, deux doigts = zoom.',
      legendPos: 'Ψ > 0', legendNeg: 'Ψ < 0', legendNode: 'nœud', unitA: 'Å', unitA0: 'a₀', shown: 'affichés', calcDone: 'Prêt',
      kShell: 'K L M N O P Q'
    },
    ar: {
      appTitle: 'Orbital Lab', appSub: 'محاكاة الأفلاك الذرية · TP1 الذرية · SMPC S1',
      secOrbital: 'الفلك', secMix: 'التهجين والجزيء', secRender: 'العرض', secCut: 'المقاطع (Cutaway)', secView: 'المشهد',
      quick: 'اختيار سريع', n: 'n — العدد الكمي الرئيسي', l: 'l — العدد الكمي الثانوي', m: 'm — العدد الكمي المغنطيسي',
      nShort: 'n', lShort: 'l', mShort: 'm', Z: 'عدد البروتونات (Z)', mass: 'كتلة النواة (uma)', massHint: 'فارغ = كتلة لانهائية',
      realOrb: 'حقيقية', complexOrb: 'عقدية (الطور)', orbType: 'نوع الأفلاك', zeff: 'الشحنة الفعلية لـ Slater (Z_eff)',
      hybrid: 'التهجين (n ≥ 2)', none: 'بدون', second: 'إضافة ذرة ثانية (Add)', dist: 'المسافة بين النواتين (Å)',
      axis: 'محور الرابطة', factor: 'العامل (±1)', factorHint: '‎−1‎ يعكس أطوار الفلك',
      mode: 'نمط العرض', mPoints: 'نقاط', mPoly: 'مضلعات', mRay: 'تتبع الأشعة',
      thr: 'عتبة Ψ² (10^x a₀⁻³)', prob: 'الاحتمال داخل السطح', nPts: 'عدد النقاط', ptSize: 'حجم النقاط',
      ptAlpha: 'شفافية النقاط', anim: 'ظهور تدريجي للنقاط', resample: 'إعادة السحب',
      res: 'دقة الشبكة', quality: 'جودة العرض', shell: 'شفافية السطح', vol: 'الكثافة الحجمية',
      nodes: 'الأسطح العقدية (Asymptote)', nodesCplx: 'غير متاح في النمط العقدي', axes: 'المحاور', ticks: 'التدريج (Å)', nuclei: 'النواة',
      palette: 'الألوان (الطور +/−)', theme: 'السمة', dark: 'داكن', light: 'فاتح',
      cutType: 'نوع المقطع', cNone: 'بدون', cPlane: 'Plane — يزيل 1/2', cCorner: 'Corner — يزيل 1/4', cWedge: 'Wedge — يزيل 1/8',
      invert: 'Invert (عكس المقطع)', rot: 'التوجيه (α, β, γ)', loc: 'الموضع (x, y, z)',
      resetView: 'إعادة ضبط المشهد', auto: 'دوران تلقائي', shot: 'التقاط (PNG)', full: 'ملء الشاشة',
      tabInfo: 'معلومات', tabRadial: 'شعاعي', tabSlice: 'مقطع 2D', tabAtom: 'الذرة', tabTP: 'TP', tabReport: 'التقرير',
      computing: 'حساب Ψ…', noWebgl: 'يتطلب WebGL2. استعمل Chrome أو Edge أو Firefox حديثاً.',
      iName: 'الفلك', iShell: 'الطبقة', iSub: 'الطبقة الفرعية', iDeg: 'التنكّس (الخانات)', iElec: 'السعة', iEnergy: 'الطاقة E', iZeff: 'Z المستعمل',
      iBohr: 'نصف قطر بور n²a₀/Z', iMean: '⟨r⟩', iRms: 'r التربيعي √⟨r²⟩', iMp: 'r الأكثر احتمالاً', iExt: 'الامتداد (99.95%)',
      iNodesR: 'العقد الشعاعية (n−l−1)', iNodesA: 'العقد الزاوية (l)', iNodesT: 'مجموع العقد (n−1)', iPlanes: 'مستويات عقدية', iCones: 'مخاريط عقدية',
      iPlaneXY: 'المستوى xy', iNorm: 'التطبيع ∫|Ψ|²dV', iEnc: 'الاحتمال داخل السطح', iPsiMax: '|Ψ| الأعظمي', iUnit: 'وحدة الطول',
      iFormula: 'الدالة الموجية', none0: 'لا يوجد', shellWord: 'طبقة', degenWord: 'أفلاك', copyInfo: 'نسخ البطاقة',
      rRadial: 'الدالة الشعاعية R(r)', rProb: 'الكثافة الشعاعية P(r)=r²R²', rMC: 'مدرج مونت-كارلو', rNodes: 'عقد', rMean: '⟨r⟩', rMp: 'r الأعظمي', rBohr: 'بور',
      rHint: 'العقد الشعاعية هي أصفار R(r): أسطح كروية ينعدم عندها احتمال التواجد.',
      sPlane: 'مستوى المقطع', sPos: 'موضع المستوى', sHint: 'أحمر/أزرق = إشارة Ψ. الخط الأبيض = السطح Ψ² = العتبة. السماوي = العقد.', sProbe: 'مسبار',
      aZ: 'العدد الذري Z', aQ: 'شحنة الأيون', aStrict: 'قاعدة Klechkowski الصارمة (الدرس)', aCfg: 'التوزيع الإلكتروني', aCfgN: 'ترتيب الطبقات (n تصاعدي)',
      aCond: 'الكتابة المختصرة', aVal: 'طبقة التكافؤ', aBoxes: 'الخانات الكمية (Pauli + Hund)', aQN: 'أفلاك طبقة التكافؤ (اضغط للعرض)',
      aPos: 'الموضع', aPeriod: 'الدورة', aGroup: 'المجموعة', aBlock: 'القطاع', aIon: 'الأيون الأحادي الذرة المستقر', aSlater: 'شحنات Slater الفعلية',
      aExcept: 'استثناء تجريبي لقاعدة Klechkowski — ألغِ الوضع الصارم لرؤيته.', aElectrons: 'إلكترون', aCore: 'القلب', aVE: 'إلكترونات التكافؤ',
      aLoad: 'عرض', aFam: 'العائلة',
      tpTitle: 'العمل المطلوب — TP1', rep: 'تقرير TP', repHint: 'التقط مشاهد ثم صدّر تقرير HTML قابلاً للطباعة يضم لقطاتك وبطاقات الأفلاك.',
      repAdd: 'إضافة المشهد الحالي', repExport: 'تصدير التقرير (HTML)', repEmpty: 'لا توجد لقطات بعد.', repName: 'الاسم / الفوج', repDel: 'حذف', repNote: 'تعليق',
      help: 'مساعدة', helpBody: 'الفأرة: سحب = تدوير · عجلة = تكبير · نقر مزدوج = إعادة الضبط. اللمس: إصبع = تدوير، إصبعان = تكبير.',
      legendPos: 'Ψ > 0', legendNeg: 'Ψ < 0', legendNode: 'عقدة', unitA: 'Å', unitA0: 'a₀', shown: 'معروضة', calcDone: 'جاهز',
      kShell: 'K L M N O P Q'
    },
    en: {
      appTitle: 'Orbital Lab', appSub: 'Atomic orbital simulation · Lab 1 Atomistics · SMPC S1',
      secOrbital: 'Orbital', secMix: 'Hybridisation & molecule', secRender: 'Rendering', secCut: 'Cutaways', secView: 'View',
      quick: 'Quick pick', n: 'n — principal quantum number', l: 'l — azimuthal quantum number', m: 'm — magnetic quantum number',
      nShort: 'n', lShort: 'l', mShort: 'm', Z: 'Protons (Z)', mass: 'Nuclear mass (amu)', massHint: 'empty = infinite mass',
      realOrb: 'Real', complexOrb: 'Complex (phase)', orbType: 'Orbital type', zeff: 'Slater effective charge (Z_eff)',
      hybrid: 'Hybridisation (n ≥ 2)', none: 'None', second: 'Add a 2nd atom', dist: 'Internuclear distance (Å)',
      axis: 'Bond axis', factor: 'Factor (±1)', factorHint: '−1 inverts the orbital phases',
      mode: 'Display mode', mPoints: 'Points', mPoly: 'Polygons', mRay: 'Raytraced',
      thr: 'Ψ² threshold (10^x a₀⁻³)', prob: 'Probability enclosed by the surface', nPts: 'Number of points', ptSize: 'Point size',
      ptAlpha: 'Point opacity', anim: 'Progressive point build-up', resample: 'Redraw points',
      res: 'Grid resolution', quality: 'Render quality', shell: 'Surface opacity', vol: 'Volume density',
      nodes: 'Nodal surfaces (asymptotes)', nodesCplx: 'Unavailable in complex mode', axes: 'Axes', ticks: 'Ticks (Å)', nuclei: 'Nucleus',
      palette: 'Colours (phase +/−)', theme: 'Theme', dark: 'Dark', light: 'Light',
      cutType: 'Cut type', cNone: 'None', cPlane: 'Plane — removes 1/2', cCorner: 'Corner — removes 1/4', cWedge: 'Wedge — removes 1/8',
      invert: 'Invert the cut', rot: 'Orientation (α, β, γ)', loc: 'Position (x, y, z)',
      resetView: 'Reset view', auto: 'Auto-rotate', shot: 'Capture (PNG)', full: 'Fullscreen',
      tabInfo: 'Info', tabRadial: 'Radial', tabSlice: '2D slice', tabAtom: 'Atom', tabTP: 'Lab', tabReport: 'Report',
      computing: 'Computing Ψ…', noWebgl: 'WebGL2 is required. Use a recent Chrome, Edge or Firefox.',
      iName: 'Orbital', iShell: 'Shell', iSub: 'Subshell', iDeg: 'Degeneracy (boxes)', iElec: 'Capacity', iEnergy: 'Energy E', iZeff: 'Z used',
      iBohr: 'Bohr radius n²a₀/Z', iMean: '⟨r⟩', iRms: 'rms radius √⟨r²⟩', iMp: 'Most probable r', iExt: 'Extent (99.95 %)',
      iNodesR: 'Radial nodes (n−l−1)', iNodesA: 'Angular nodes (l)', iNodesT: 'Total nodes (n−1)', iPlanes: 'nodal planes', iCones: 'nodal cones',
      iPlaneXY: 'xy plane', iNorm: 'Normalisation ∫|Ψ|²dV', iEnc: 'Probability inside surface', iPsiMax: '|Ψ|max', iUnit: 'Length unit',
      iFormula: 'Wavefunction', none0: 'none', shellWord: 'shell', degenWord: 'orbitals', copyInfo: 'Copy sheet',
      rRadial: 'Radial function R(r)', rProb: 'Radial density P(r)=r²R²', rMC: 'Monte-Carlo histogram', rNodes: 'nodes', rMean: '⟨r⟩', rMp: 'r max', rBohr: 'Bohr',
      rHint: 'Radial nodes are the zeros of R(r): spherical surfaces with zero probability of presence.',
      sPlane: 'Slice plane', sPos: 'Plane position', sHint: 'Red/blue = sign of Ψ. White contour = surface Ψ² = threshold. Cyan = nodes.', sProbe: 'Probe',
      aZ: 'Atomic number Z', aQ: 'Ion charge', aStrict: 'Strict Klechkowski rule (course)', aCfg: 'Electron configuration', aCfgN: 'Shell order (increasing n)',
      aCond: 'Condensed notation', aVal: 'Valence shell', aBoxes: 'Quantum boxes (Pauli + Hund)', aQN: 'Valence-shell orbitals (click to display)',
      aPos: 'Position', aPeriod: 'Period', aGroup: 'Group', aBlock: 'Block', aIon: 'Expected stable monoatomic ion', aSlater: 'Slater effective charges',
      aExcept: 'Real exception to Klechkowski (experimental ground state) — turn off strict mode to see it.', aElectrons: 'electrons', aCore: 'Core', aVE: 'valence electrons',
      aLoad: 'Display', aFam: 'Family',
      tpTitle: 'Work to carry out — Lab 1', rep: 'Lab report', repHint: 'Capture views then export a printable HTML report with your captures and orbital sheets.',
      repAdd: 'Add current view', repExport: 'Export report (HTML)', repEmpty: 'No capture yet.', repName: 'Name / Group', repDel: 'Delete', repNote: 'Caption',
      help: 'Help', helpBody: 'Mouse: drag = rotate · wheel = zoom · double-click = reset. Touch: one finger = rotate, two = zoom.',
      legendPos: 'Ψ > 0', legendNeg: 'Ψ < 0', legendNode: 'node', unitA: 'Å', unitA0: 'a₀', shown: 'shown', calcDone: 'Ready',
      kShell: 'K L M N O P Q'
    }
  };
  let lang = 'fr';
  const I = {
    D,
    get lang() { return lang; },
    set lang(v) { lang = D[v] ? v : 'fr'; },
    t(k) { return (D[lang] && D[lang][k]) || D.fr[k] || k; },
    apply(rootEl) {
      (rootEl || document).querySelectorAll('[data-i18n]').forEach(el => { el.textContent = I.t(el.getAttribute('data-i18n')); });
      (rootEl || document).querySelectorAll('[data-i18n-title]').forEach(el => { el.title = I.t(el.getAttribute('data-i18n-title')); });
      (rootEl || document).querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = I.t(el.getAttribute('data-i18n-ph')); });
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }
  };
  root.I18N = I;
})(window);
