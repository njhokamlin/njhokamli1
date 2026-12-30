function initTheme() {
  let theme = CONFIG.defaultTheme;
  try { theme = localStorage.getItem(CONFIG.themeKey) || theme; } catch (e) {}
  const apply = () => document.documentElement.dataset.t = theme;
  $('th_').onclick = () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    apply();
    try { localStorage.setItem(CONFIG.themeKey, theme); } catch (e) {}
  };
  apply();
}
initTheme();
renderCards('th', THEORY_CARDS);
renderCards('dp', DEEP_CARDS);
renderCards('t1', TP1_CARDS);
renderCards('t2', TP2_CARDS);
renderCards('xo', EXERCISES.map((e, i) => ({ title: `تمرين ${i + 1}: ${e.q}`, html: `<p>${e.a}</p>` })));
renderCards('mk', MOCK_CARDS);
renderCards('ex', REVIEW.map(e => ({ title: e.q, html: e.a })));
drawChart(IONIZATION);
initQuiz();
initOrbitals();
