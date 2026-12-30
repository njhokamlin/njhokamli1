function initOrbitals() {
  const cfg = CONFIG.sim, select = $('o'), cut = $('k'), canvas = $('cv'), g = canvas.getContext('2d');
  let points = [], { a, b } = cfg.startAngle, last = null;
  const current = () => ORBITALS[select.value];

  function sample() {
    const { radial, max, angular, peak, nodes } = current(), sum = [];
    let total = 0;
    for (let i = 1; i <= 1000; i++) { const r = i * max / 1000; total += (r * radial(r)) ** 2; sum.push(total); }
    points = [];
    while (points.length < cfg.points) {
      const u = Math.random() * total;
      const r = (sum.findIndex(v => v >= u) + Math.random()) * max / 1000;
      const z = 2 * Math.random() - 1, phi = 2 * Math.PI * Math.random(), h = Math.sqrt(1 - z * z);
      const x = h * Math.cos(phi), y = h * Math.sin(phi), ang = angular(x, y, z);
      if (Math.random() * peak <= ang * ang)
        points.push([x * r / max, y * r / max, z * r / max, ang * radial(r) > 0]);
    }
    $('inf').textContent = `عقد شعاعية: ${nodes[0]} ، عقد زاوية: ${nodes[1]} ، اللونان = طورا Ψ`;
    draw();
  }

  // هل النقطة ظاهرة حسب نوع القطع؟
  const visible = p => {
    const [x, y, z] = p;
    return [true, y >= 0, !(x > 0 && y < 0), !(x > 0 && y < 0 && z > 0),
      Math.abs(p[current().slice]) <= cfg.sliceThickness][+cut.value];
  };

  function draw() {
    const mid = cfg.size / 2, S = current().zoom;
    const project = (x, y, z) => {
      const X = x * Math.cos(a) - y * Math.sin(a), D = x * Math.sin(a) + y * Math.cos(a);
      return [mid + X * S, mid - (z * Math.cos(b) - D * Math.sin(b)) * S];
    };
    g.clearRect(0, 0, cfg.size, cfg.size);
    points.filter(visible).forEach(([x, y, z, positive]) => {
      g.fillStyle = cfg.phaseColors[positive ? 'positive' : 'negative'];
      g.fillRect(...project(x, y, z), cfg.pointSize, cfg.pointSize);
    });
    g.strokeStyle = g.fillStyle = cfg.axisColor;
    g.font = '20px sans-serif';
    ['x', 'y', 'z'].forEach((name, i) => {
      const end = project(...[0, 1, 2].map(k => k === i ? cfg.axisLength : 0));
      g.beginPath(); g.moveTo(mid, mid); g.lineTo(...end); g.stroke(); g.fillText(name, ...end);
    });
  }

  // عند اختيار الشريحة نواجه مستواها
  function face() {
    if (cut.value !== '4') return;
    const axis = current().slice;
    a = axis === 0 ? -Math.PI / 2 : 0;
    b = axis === 2 ? -Math.PI / 2 : 0;
  }

  Object.keys(ORBITALS).forEach(name => select.add(new Option(name)));
  canvas.width = canvas.height = cfg.size;
  canvas.onpointerdown = e => { last = e; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointerup = canvas.onpointercancel = () => last = null;
  canvas.onpointermove = e => {
    if (!last) return;
    a += (e.clientX - last.clientX) / 100; b += (e.clientY - last.clientY) / 100;
    last = e; draw();
  };
  select.onchange = () => { face(); sample(); };
  cut.onchange = () => { face(); draw(); };
  sample();
}
