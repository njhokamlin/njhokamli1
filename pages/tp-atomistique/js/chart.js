function drawChart({ elements, first, second }) {
  const x = i => 30 + i * 55, y = v => 230 - v / 22;
  const series = [[first, 'var(--chart-1)'], [second, 'var(--chart-2)']].map(([values, color]) =>
    `<polyline fill="none" stroke="${color}" stroke-width="3" points="${values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>` +
    values.map((v, i) => `<text x="${x(i) - 12}" y="${y(v) - 8}">${v}</text>`).join('')).join('');
  const labels = elements.map((n, i) => `<text x="${x(i) - 5}" y="250">${n}</text>`).join('');
  $('ch').innerHTML = `<svg viewBox="0 0 440 260" direction="ltr" fill="currentColor" font-size="11">${series}${labels}</svg><p class="n">kJ/mol: الأخضر EI1 والبنفسجي EI2</p>`;
}
