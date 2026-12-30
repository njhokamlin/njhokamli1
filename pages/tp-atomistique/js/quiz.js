function initQuiz() {
  let ok = 0, done = 0;
  const box = $('quiz');
  const score = () => $('sc').textContent = `النتيجة: ${ok} / ${done} (من ${QUIZ.length} سؤالاً)`;
  const render = () => {
    ok = done = 0;
    box.innerHTML = tex(QUIZ.map((item, i) => {
      const n = item.options.length;
      const buttons = item.options.map((_, k) => (k + i) % n)
        .map(k => `<button data-ok="${+(k === 0)}">${item.options[k]}</button>`).join(' ');
      return `<div class="q"><p><b>${i + 1}. ${item.q}</b></p>${buttons}<p hidden class="n">${item.why}</p></div>`;
    }).join(''));
    score();
  };
  box.onclick = e => {
    const btn = e.target.closest('button'), q = btn?.closest('.q');
    if (!q || q.dataset.done) return;
    q.dataset.done = 1; done++;
    if (btn.dataset.ok === '1') ok++; else { btn.classList.add('r'); btn.prepend('✗ '); }
    const right = q.querySelector('[data-ok="1"]');
    right.classList.add('g'); right.prepend('✓ ');
    q.querySelector('[hidden]').hidden = false;
    score();
  };
  $('rs').onclick = () => { render(); $('qz').scrollIntoView(); };
  render();
}
