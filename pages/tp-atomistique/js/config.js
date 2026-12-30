const CONFIG = {
  themeKey: 'theme',
  defaultTheme: 'dark',
  sim: {
    points: 14000, pointSize: 2, sliceThickness: 0.03, size: 600,
    phaseColors: { positive: '#a3e635', negative: '#c084fc' },
    axisColor: '#888', axisLength: 0.7, startAngle: { a: 0.6, b: 0.35 }
  }
};
// radial: الدالة الشعاعية, max: أقصى نصف قطر للرسم, angular: الجزء الزاوي,
// peak: أكبر قيمة لمربع الجزء الزاوي, nodes: [شعاعية, زاوية], slice: محور الشريحة (0=x,1=y,2=z)
const p2 = r => r * Math.exp(-r / 2), d3 = r => r * r * Math.exp(-r / 3), one = () => 1;
const orb = (radial, max, angular, peak, nodes, slice = 1, zoom = 360) => ({ radial, max, angular, peak, nodes, slice, zoom });
const ORBITALS = {
  '1s': orb(r => Math.exp(-r), 8, one, 1, [0, 0], 1, 330),
  '2s': orb(r => (2 - r) * Math.exp(-r / 2), 18, one, 1, [1, 0]),
  '4s': orb(r => (1 - .75 * r + r * r / 8 - r ** 3 / 192) * Math.exp(-r / 4), 50, one, 1, [3, 0]),
  '2px': orb(p2, 16, (x, y, z) => x, 1, [0, 1]),
  '2py': orb(p2, 16, (x, y, z) => y, 1, [0, 1], 0),
  '2pz': orb(p2, 16, (x, y, z) => z, 1, [0, 1]),
  '3dxy': orb(d3, 32, (x, y, z) => x * y, .25, [0, 2], 2),
  '3dxz': orb(d3, 32, (x, y, z) => x * z, .25, [0, 2]),
  '3dyz': orb(d3, 32, (x, y, z) => y * z, .25, [0, 2], 0),
  '3dx²-y²': orb(d3, 32, (x, y, z) => x * x - y * y, 1, [0, 2], 2),
  '3dz²': orb(d3, 32, (x, y, z) => 3 * z * z - 1, 4, [0, 2])
};
