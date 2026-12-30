/* =====================================================================
 * renderer.js — Rendu 3D WebGL2 des orbitales atomiques
 *  • Polygones  : isosurface Ψ² = cte (ray-marching dans une texture 3D du champ Ψ)
 *  • Points     : nuage Monte-Carlo échantillonné selon |Ψ|²
 *  • Raytracé   : isosurface translucide + densité volumique + nœuds
 *  • Coupes     : Plane (1/2), Corner (1/4), Wedge (1/8), Invert, rotation α β γ
 *  • Nœuds      : surfaces nodales détectées par changement de signe de Ψ
 * ===================================================================== */
(function (root) {
  'use strict';

  const VS_QUAD = `#version 300 es
out vec2 vUv;
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const COMMON = `
uniform vec3 uCam, uRight, uUp, uFwd;
uniform float uTan, uAspect;
uniform int uComplex, uCutType, uCutInv;
uniform mat3 uCutRot;
uniform vec3 uCutPos, uColPos, uColNeg;
const float PI = 3.14159265359;
bool cutAt(vec3 p){
  if(uCutType == 0) return false;
  vec3 q = uCutRot * (p - uCutPos);
  bool c;
  if(uCutType == 1) c = q.x > 0.0;
  else if(uCutType == 2) c = (q.x > 0.0 && q.y > 0.0);
  else c = (q.x > 0.0 && q.y > 0.0 && q.z > 0.0);
  return uCutInv == 1 ? !c : c;
}
vec3 hsv2rgb(vec3 c){
  vec4 K = vec4(1.0, 2.0/3.0, 1.0/3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
vec3 phaseColor(float ph){ return hsv2rgb(vec3(fract(ph / (2.0*PI) + 1.0), 0.72, 1.0)); }
`;

  const FS_RAY = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 outColor;
uniform sampler3D uTex;
uniform float uThr, uShell, uVol, uNodeGate, uTexel, uLight;
uniform int uMode, uNodes, uSteps;
uniform vec3 uBgA, uBgB;
${COMMON}
vec2 fld(vec3 p){ return texture(uTex, p * 0.5 + 0.5).rg; }
float magOf(vec2 f){ return uComplex == 1 ? length(f) : abs(f.x); }
float mg(vec3 p){ return magOf(fld(p)); }
vec3 colorOf(vec2 f){ return uComplex == 1 ? phaseColor(atan(f.y, f.x)) : (f.x >= 0.0 ? uColPos : uColNeg); }
vec2 boxHit(vec3 ro, vec3 rd){
  vec3 inv = 1.0 / rd;
  vec3 t0 = (-1.0 - ro) * inv, t1 = (1.0 - ro) * inv;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  return vec2(max(max(tmin.x, tmin.y), tmin.z), min(min(tmax.x, tmax.y), tmax.z));
}
void main(){
  vec3 bg = mix(uBgB, uBgA, clamp(vUv.y, 0.0, 1.0));
  if(uMode < 0){ outColor = vec4(bg, 1.0); return; }
  vec2 uv = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uFwd + uv.x * uTan * uAspect * uRight + uv.y * uTan * uUp);
  vec3 ro = uCam;
  vec2 tb = boxHit(ro, rd);
  vec4 acc = vec4(0.0);
  if(tb.x < tb.y && tb.y > 0.0){
    float t0 = max(tb.x, 0.0);
    float dt = (tb.y - t0) / float(uSteps);
    float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    float t = t0 + dt * jit;
    vec3 p = ro + rd * t, pp = p;
    vec2 fPrev = fld(p);
    bool cutPrev = cutAt(p);
    bool sPrev = false;
    for(int i = 0; i < 700; i++){
      if(i >= uSteps) break;
      t += dt;
      p = ro + rd * t;
      vec2 f = fld(p);
      float m = magOf(f);
      bool cut = cutAt(p);
      bool s = (m >= uThr) && !cut;

      if(uVol > 0.0 && !cut){
        float a = 1.0 - exp(-uVol * m * m * dt * 8.0);
        acc.rgb += (1.0 - acc.a) * a * colorOf(f);
        acc.a   += (1.0 - acc.a) * a;
      }

      if(uNodes == 1 && uComplex == 0 && !cut && !cutPrev && f.x * fPrev.x < 0.0 &&
         max(abs(f.x), abs(fPrev.x)) > uNodeGate){
        float al = 0.45;
        acc.rgb += (1.0 - acc.a) * al * vec3(0.40, 0.95, 1.0);
        acc.a   += (1.0 - acc.a) * al;
      }

      if(s && !sPrev){
        vec3 lo = pp, hi = p;
        for(int k = 0; k < 9; k++){
          vec3 mid = 0.5 * (lo + hi);
          if(mg(mid) >= uThr && !cutAt(mid)) hi = mid; else lo = mid;
        }
        vec2 fh = fld(hi);
        float mh = magOf(fh);
        bool cap = cutAt(lo) && (mh > uThr * 1.08);
        vec3 n;
        vec3 base = colorOf(fh);
        vec3 L1 = normalize(-rd * 0.8 + uUp * 0.6 - uRight * 0.4);
        vec3 sh;
        if(cap){
          vec3 q = uCutRot * (hi - uCutPos);
          float qa = q.x; int ax = 0;
          if(uCutType >= 2 && q.y < qa){ qa = q.y; ax = 1; }
          if(uCutType >= 3 && q.z < qa){ qa = q.z; ax = 2; }
          vec3 axw = vec3(uCutRot[0][ax], uCutRot[1][ax], uCutRot[2][ax]);
          n = (uCutInv == 1) ? -axw : axw;
          float lv = log2(max(mh, uThr) / uThr);
          float fr = fract(lv);
          float ln = smoothstep(0.0, 0.09, fr) * smoothstep(0.0, 0.09, 1.0 - fr);
          vec3 cb = base * (0.40 + 0.11 * min(lv, 5.0)) * mix(0.55, 1.0, ln);
          float dif = max(dot(n, L1), 0.0);
          sh = cb * (0.60 + 0.40 * dif);
        } else {
          float h = uTexel;
          vec3 g = vec3(mg(hi + vec3(h,0,0)) - mg(hi - vec3(h,0,0)),
                        mg(hi + vec3(0,h,0)) - mg(hi - vec3(0,h,0)),
                        mg(hi + vec3(0,0,h)) - mg(hi - vec3(0,0,h)));
          n = (dot(g, g) > 1e-18) ? -normalize(g) : -rd;
          if(dot(n, rd) > 0.0) n = -n;
          float dif = max(dot(n, L1), 0.0);
          float dif2 = max(dot(n, -rd), 0.0) * 0.30;
          vec3 H = normalize(L1 - rd);
          float sp = pow(max(dot(n, H), 0.0), 56.0) * 0.55 * uLight;
          float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0) * 0.35;
          sh = base * (0.20 + 0.78 * dif + dif2) + vec3(sp) + base * rim;
        }
        acc.rgb += (1.0 - acc.a) * uShell * sh;
        acc.a   += (1.0 - acc.a) * uShell;
      }
      sPrev = s; cutPrev = cut; fPrev = f; pp = p;
      if(acc.a > 0.985) break;
    }
  }
  outColor = vec4(acc.rgb + (1.0 - acc.a) * bg, 1.0);
}`;

  const VS_PTS = `#version 300 es
in vec3 aPos;
in float aPh;
uniform float uSize, uAlpha;
out vec4 vCol;
${COMMON}
void main(){
  vec3 d = aPos - uCam;
  float zv = dot(d, uFwd), xv = dot(d, uRight), yv = dot(d, uUp);
  if(cutAt(aPos) || zv < 0.05){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vCol = vec4(0.0); return; }
  gl_Position = vec4(xv / (uTan * uAspect), yv / uTan, 0.0, zv);
  gl_PointSize = clamp(uSize * 3.6 / zv, 1.0, 40.0);
  vec3 c = (uComplex == 1) ? phaseColor(aPh) : (cos(aPh) > 0.0 ? uColPos : uColNeg);
  float depth = clamp(1.25 - 0.17 * (zv - 2.0), 0.55, 1.25);
  vCol = vec4(c * depth, uAlpha);
}`;
  const FS_PTS = `#version 300 es
precision highp float;
in vec4 vCol;
out vec4 outColor;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if(r2 > 1.0) discard;
  outColor = vec4(vCol.rgb, vCol.a * (1.0 - 0.75 * r2));
}`;

  function hex2rgb(h) {
    const v = parseInt(h.replace('#', ''), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }
  function mat3FromRows(R) {            // rangées → tableau colonne-majeur pour GLSL
    const a = new Float32Array(9);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) a[c * 3 + r] = R[r][c];
    return a;
  }
  function mul3(A, B) {
    const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) R[i][j] += A[i][k] * B[k][j];
    return R;
  }
  function rotMatrix(aDeg, bDeg, gDeg) {
    const a = aDeg * Math.PI / 180, b = bDeg * Math.PI / 180, g = gDeg * Math.PI / 180;
    const Rx = [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
    const Ry = [[Math.cos(b), 0, Math.sin(b)], [0, 1, 0], [-Math.sin(b), 0, Math.cos(b)]];
    const Rz = [[Math.cos(g), -Math.sin(g), 0], [Math.sin(g), Math.cos(g), 0], [0, 0, 1]];
    return mul3(Rz, mul3(Ry, Rx));
  }

  function create(canvas, overlay) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const octx = overlay.getContext('2d');

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s);
        throw new Error('Shader : ' + log);
      }
      return s;
    }
    function program(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link : ' + gl.getProgramInfoLog(p));
      const cache = {};
      p.u = name => (name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(p, name)));
      return p;
    }
    const progRay = program(VS_QUAD, FS_RAY);
    const progPts = program(VS_PTS, FS_PTS);

    const tex = gl.createTexture();
    const vao = gl.createVertexArray();
    const posBuf = gl.createBuffer(), phBuf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    const aPos = gl.getAttribLocation(progPts, 'aPos');
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, phBuf);
    const aPh = gl.getAttribLocation(progPts, 'aPh');
    gl.enableVertexAttribArray(aPh); gl.vertexAttribPointer(aPh, 1, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    const emptyVao = gl.createVertexArray();

    const R = {
      gl, canvas, overlay,
      field: null, nPoints: 0, visiblePoints: 0, dirty: true,
      cam: { az: 0.62, el: 0.38, dist: 3.7, auto: false },
      view: { tan: Math.tan(20 * Math.PI / 180) },
      p: {
        mode: 'polygons', thrAmp: 0.1, complex: false, shell: 1, vol: 0, nodes: false, light: 1,
        cutType: 0, cutInv: false, cutRot: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], cutPos: [0, 0, 0],
        colPos: '#3d8bff', colNeg: '#ff6a3d', bgA: '#0b1020', bgB: '#02030a', theme: 'dark',
        pointSize: 2.2, pointAlpha: 0.55, quality: 1, axes: true, ticks: true, nuclei: [], showLabels: true
      },
      interacting: false, lastInteract: 0, pointsAnim: false, animSpeed: 0
    };

    /* ---- Champ 3D → texture RG16F normalisée par ψmax ---- */
    R.setField = function (f) {
      R.field = f;
      const n3 = f.N * f.N * f.N, data = new Float32Array(2 * n3), inv = 1 / f.psiMax;
      for (let i = 0; i < n3; i++) { data[2 * i] = f.re[i] * inv; data[2 * i + 1] = f.im ? f.im[i] * inv : 0; }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG16F, f.N, f.N, f.N, 0, gl.RG, gl.FLOAT, data);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
      R.dirty = true;
    };
    R.setPoints = function (pos, phase, L) {
      const n = phase.length, p = new Float32Array(3 * n), inv = 1 / L;
      for (let i = 0; i < 3 * n; i++) p[i] = pos[i] * inv;
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf); gl.bufferData(gl.ARRAY_BUFFER, p, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, phBuf); gl.bufferData(gl.ARRAY_BUFFER, phase, gl.STATIC_DRAW);
      R.nPoints = n; R.visiblePoints = R.pointsAnim ? 0 : n; R.dirty = true;
    };
    R.restartAnim = function () { R.visiblePoints = 0; R.dirty = true; };
    R.set = function (o) { Object.assign(R.p, o); R.dirty = true; };
    R.invalidate = function () { R.dirty = true; };

    /* ---- Caméra ---- */
    function camBasis() {
      const { az, el, dist } = R.cam;
      const dir = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
      const cam = dir.map(v => v * dist);
      const fwd = dir.map(v => -v);
      let right = [fwd[1] * 1 - fwd[2] * 0, fwd[2] * 0 - fwd[0] * 1, 0];      // fwd × (0,0,1)
      const rl = Math.hypot(right[0], right[1], right[2]) || 1; right = right.map(v => v / rl);
      const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
      return { cam, fwd, right, up };
    }
    R.orbit = function (dx, dy) {
      R.cam.az -= dx * 0.008; R.cam.el = Math.max(-1.5, Math.min(1.5, R.cam.el + dy * 0.008));
      R.touch();
    };
    R.zoom = function (f) { R.cam.dist = Math.max(1.9, Math.min(12, R.cam.dist * f)); R.touch(); };
    R.setView = function (az, el) { R.cam.az = az; R.cam.el = Math.max(-1.5, Math.min(1.5, el)); R.touch(); };
    R.reset = function () { R.cam.az = 0.62; R.cam.el = 0.38; R.cam.dist = 3.7; R.touch(); };
    R.touch = function () { R.interacting = true; R.lastInteract = performance.now(); R.dirty = true; };

    R.project = function (p, b) {              // p en unités boîte → pixels CSS
      b = b || camBasis();
      const d = [p[0] - b.cam[0], p[1] - b.cam[1], p[2] - b.cam[2]];
      const zv = d[0] * b.fwd[0] + d[1] * b.fwd[1] + d[2] * b.fwd[2];
      const xv = d[0] * b.right[0] + d[1] * b.right[1] + d[2] * b.right[2];
      const yv = d[0] * b.up[0] + d[1] * b.up[1] + d[2] * b.up[2];
      const W = overlay.clientWidth, H = overlay.clientHeight, asp = W / H;
      const nx = xv / (R.view.tan * asp * zv), ny = yv / (R.view.tan * zv);
      return [(nx * 0.5 + 0.5) * W, (1 - (ny * 0.5 + 0.5)) * H, zv];
    };

    /* ---- Redimensionnement ---- */
    R.resize = function () {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = canvas.clientWidth, H = canvas.clientHeight;
      const q = R.interacting ? Math.min(R.p.quality, 0.55) : R.p.quality;
      const cw = Math.max(2, Math.round(W * dpr * q)), ch = Math.max(2, Math.round(H * dpr * q));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const ow = Math.round(W * dpr), oh = Math.round(H * dpr);
      if (overlay.width !== ow || overlay.height !== oh) { overlay.width = ow; overlay.height = oh; }
      return dpr;
    };

    function setCommon(prog, b, aspect) {
      const p = R.p;
      gl.uniform3fv(prog.u('uCam'), b.cam); gl.uniform3fv(prog.u('uRight'), b.right);
      gl.uniform3fv(prog.u('uUp'), b.up); gl.uniform3fv(prog.u('uFwd'), b.fwd);
      gl.uniform1f(prog.u('uTan'), R.view.tan); gl.uniform1f(prog.u('uAspect'), aspect);
      gl.uniform1i(prog.u('uComplex'), p.complex ? 1 : 0);
      gl.uniform1i(prog.u('uCutType'), p.cutType); gl.uniform1i(prog.u('uCutInv'), p.cutInv ? 1 : 0);
      gl.uniformMatrix3fv(prog.u('uCutRot'), false, mat3FromRows(p.cutRot));
      gl.uniform3fv(prog.u('uCutPos'), p.cutPos);
      gl.uniform3fv(prog.u('uColPos'), hex2rgb(p.colPos)); gl.uniform3fv(prog.u('uColNeg'), hex2rgb(p.colNeg));
    }

    /* ---- Rendu ---- */
    R.render = function () {
      const dpr = R.resize(), p = R.p, f = R.field, b = camBasis();
      const W = canvas.width, H = canvas.height, aspect = W / H;
      gl.viewport(0, 0, W, H);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);

      gl.useProgram(progRay);
      gl.bindVertexArray(emptyVao);
      setCommon(progRay, b, aspect);
      gl.uniform3fv(progRay.u('uBgA'), hex2rgb(p.bgA)); gl.uniform3fv(progRay.u('uBgB'), hex2rgb(p.bgB));
      const isPts = p.mode === 'points';
      gl.uniform1i(progRay.u('uMode'), (isPts || !f) ? -1 : 1);
      if (f && !isPts) {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, tex);
        gl.uniform1i(progRay.u('uTex'), 0);
        gl.uniform1f(progRay.u('uThr'), p.thrAmp);
        gl.uniform1f(progRay.u('uShell'), p.shell);
        gl.uniform1f(progRay.u('uVol'), p.mode === 'raytraced' ? p.vol : 0);
        gl.uniform1f(progRay.u('uNodeGate'), p.thrAmp * 0.04);
        gl.uniform1i(progRay.u('uNodes'), p.nodes ? 1 : 0);
        gl.uniform1f(progRay.u('uTexel'), 2 / f.N);
        gl.uniform1f(progRay.u('uLight'), p.light);
        gl.uniform1i(progRay.u('uSteps'), Math.min(700, Math.round(f.N * 1.8)));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (isPts && R.nPoints > 0) {
        gl.useProgram(progPts);
        gl.bindVertexArray(vao);
        setCommon(progPts, b, aspect);
        gl.uniform1f(progPts.u('uSize'), p.pointSize * dpr * Math.min(1, R.canvas.width / (canvas.clientWidth * dpr || 1)) * 1.0);
        gl.uniform1f(progPts.u('uAlpha'), p.pointAlpha);
        gl.enable(gl.BLEND);
        if (p.theme === 'dark') gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.POINTS, 0, Math.min(R.visiblePoints, R.nPoints));
        gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null);
      drawOverlay(b, dpr);
    };

    /* ---- Superposition 2D : axes, graduations, noyaux ---- */
    function niceStep(range) {
      const raw = range / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
      for (const m of [1, 2, 5, 10]) if (raw <= m * mag) return m * mag;
      return 10 * mag;
    }
    function drawOverlay(b, dpr) {
      const W = overlay.width, H = overlay.height;
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, W / dpr, H / dpr);
      const f = R.field, p = R.p;
      if (!f) return;
      const light = p.theme !== 'dark';
      const col = light ? '20,30,50' : '230,238,255';
      octx.font = '12px system-ui, sans-serif'; octx.textBaseline = 'middle';
      if (p.axes) {
        const axes = [[1, 0, 0, '#ff5d5d', 'x'], [0, 1, 0, '#4cd97b', 'y'], [0, 0, 1, '#5aa2ff', 'z']];
        const Ang = f.L * 0.5291772109, step = niceStep(Ang * 0.95);
        for (const [x, y, z, c, name] of axes) {
          const o = R.project([0, 0, 0], b), e = R.project([x * 0.97, y * 0.97, z * 0.97], b);
          octx.strokeStyle = c; octx.globalAlpha = 0.65; octx.lineWidth = 1.4;
          octx.beginPath(); octx.moveTo(o[0], o[1]); octx.lineTo(e[0], e[1]); octx.stroke();
          const tip = R.project([x * 1.06, y * 1.06, z * 1.06], b);
          octx.globalAlpha = 0.95; octx.fillStyle = c; octx.font = 'bold 13px system-ui, sans-serif';
          octx.textAlign = 'center'; octx.fillText(name, tip[0], tip[1]);
          if (p.ticks) {
            octx.font = '10px system-ui, sans-serif'; octx.globalAlpha = 0.7;
            for (let v = step; v < Ang * 0.95; v += step) {
              const u = v / Ang, tp = R.project([x * u, y * u, z * u], b);
              octx.fillStyle = c; octx.beginPath(); octx.arc(tp[0], tp[1], 2, 0, 6.2832); octx.fill();
              if (name !== 'y' || true) { octx.fillStyle = 'rgba(' + col + ',0.75)'; octx.fillText(+v.toFixed(2) + ' Å', tp[0] + 14, tp[1] - 6); }
            }
          }
        }
        octx.globalAlpha = 1;
      }
      if (p.nuclei && p.nuclei.length) {
        for (const nu of p.nuclei) {
          const q = R.project([nu[0] / f.L, nu[1] / f.L, nu[2] / f.L], b);
          const g = octx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 9);
          g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,214,90,0.95)'); g.addColorStop(1, 'rgba(255,170,0,0)');
          octx.fillStyle = g; octx.beginPath(); octx.arc(q[0], q[1], 9, 0, 6.2832); octx.fill();
        }
      }
      octx.textAlign = 'start';
    }

    /* ---- Capture PNG (3D + superposition) ---- */
    R.screenshot = function () {
      R.interacting = false; R.render();
      const c = document.createElement('canvas');
      c.width = overlay.width; c.height = overlay.height;
      const x = c.getContext('2d');
      x.drawImage(canvas, 0, 0, c.width, c.height);
      x.drawImage(overlay, 0, 0);
      return c.toDataURL('image/png');
    };

    /* ---- Boucle d'animation (rendu à la demande) ---- */
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (R.cam.auto) { R.cam.az += dt * 0.45; R.dirty = true; }
      if (R.interacting && now - R.lastInteract > 160) { R.interacting = false; R.dirty = true; }
      if (R.p.mode === 'points' && R.pointsAnim && R.visiblePoints < R.nPoints) {
        R.visiblePoints = Math.min(R.nPoints, R.visiblePoints + Math.max(200, R.nPoints * dt * 0.35)); R.dirty = true;
      }
      if (R.dirty) { R.dirty = false; try { R.render(); } catch (e) { console.error(e); } }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    /* ---- Interactions souris / tactile ---- */
    const ptrs = new Map(); let lastPinch = 0;
    overlay.addEventListener('pointerdown', e => { overlay.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); lastPinch = 0; R.cam.auto = R.cam.auto && false; if (R.onUserInteract) R.onUserInteract(); });
    overlay.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); lastPinch = 0; });
    overlay.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); });
    overlay.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) R.orbit(e.clientX - prev[0], e.clientY - prev[1]);
      else if (ptrs.size === 2) {
        const [a, b2] = [...ptrs.values()], d = Math.hypot(a[0] - b2[0], a[1] - b2[1]);
        if (lastPinch) R.zoom(lastPinch / d); lastPinch = d;
      }
    });
    overlay.addEventListener('wheel', e => { e.preventDefault(); R.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
    overlay.addEventListener('dblclick', () => R.reset());
    window.addEventListener('resize', () => { R.dirty = true; });
    if (window.ResizeObserver) new ResizeObserver(() => { R.dirty = true; }).observe(canvas.parentElement);

    R.rotMatrix = rotMatrix;
    return R;
  }

  root.Rend = { create, rotMatrix };
})(window);
