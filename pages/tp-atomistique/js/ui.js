const $ = id => document.getElementById(id);
// تحويل $...$ إلى MathML (الجدول MATH يولده tools/build_math.py)
const tex = html => html.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, f => MATH[f] || f);
const list = items => `<ol>${items.map(i => `<li>${i}</li>`).join('')}</ol>`;
const table = rows => `<div class="w"><table>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const boxes = code => `<span class="bx" dir="ltr">${[...code].map(c => `<i>${{ 2: '↑↓', 1: '↑' }[c] || '&nbsp;'}</i>`).join('')}</span>`;
const french = text => `<p class="fr" dir="ltr" lang="fr"><b>À écrire : </b>${text}</p>`;
const periodicGrid = cells => `<div class="w"><div class="pt" dir="ltr">${cells.map(([n, r, c]) => `<b style="grid-area:${r}/${c}">${n}</b>`).join('')}</div></div>`;
const details = ({ title, open, html }) => title
  ? `<details${open ? ' open' : ''}><summary>${title}</summary><div>${html}</div></details>` : html;
const renderCards = (id, cards) => $(id).insertAdjacentHTML('beforeend', tex(cards.map(details).join('')));
