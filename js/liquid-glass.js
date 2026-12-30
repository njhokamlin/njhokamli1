(() => {
  const glassSelector = [
    ".header__inner", ".button", ".card", ".badge", ".subject", ".step",
    ".resource-item", ".icon-button", ".menu-button", ".closing-band__inner",
    ".community-card", ".community-empty", ".community-hero__copy",
    ".community-article__content", ".community-article__back", ".community-category",
    ".resource-card", ".resource-section", ".resource-search", ".resources-hero__copy",
    ".tools-hero__inner", ".tools-search", ".tool-card", ".grade-result", ".grade-course",
    ".grade-course__remove", ".bibliography-panel", ".bibliography-item",
    ".bibliography-doi__button", ".bibliography-copy", ".bibliography-item__remove",
    ".quiz-runner", ".quiz-mode-card", ".quiz-question", ".quiz-result"
  ].join(",");

  function applyGlass(root) {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches(glassSelector)) root.classList.add("glass");
    root.querySelectorAll(glassSelector).forEach((element) => {
      element.classList.add("glass");
    });
  }

  applyGlass(document.body);
  new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(applyGlass);
  }).observe(document.body, { childList: true, subtree: true });

  const canvas = document.createElement("canvas");
  canvas.id = "liquid-glass-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) {
    document.body.classList.add("no-gl");
    return;
  }

  const limit = 6;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vertexSource = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fragmentSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform vec2 res;
    uniform float px,time,scroll,dark;
    uniform vec4 r[${limit}];
    uniform float rad[${limit}];
    uniform vec3 drop[5];
    vec3 scene(vec2 p){
      vec2 q=(p+vec2(0.,scroll*.45))/px;
      float t=time*.12;
      float w=q.y+46.*sin(q.x/190.+t)+28.*sin(q.x/83.-q.y/240.-t*1.4);
      float line=1.-smoothstep(.6,1.9,abs(fract(w/34.)-.5)*34.);
      float shade=.5+.5*sin(q.x/310.+sin(q.y/260.+t));
      vec3 c=mix(vec3(.82,.83,.845),vec3(.95,.953,.958),shade);
      vec3 night=mix(vec3(.035,.04,.05),vec3(.11,.117,.13),shade)+line*.14;
      return mix(c-line*.2,night,dark);
    }
    vec3 frost(vec2 p){
      vec3 c=vec3(0.);
      for(int i=0;i<8;i++){
        float f=float(i),a=f*2.39996;
        c+=scene(p+vec2(cos(a),sin(a))*sqrt((f+.5)/8.)*1.6*px);
      }
      return c/8.;
    }
    float box(vec2 p,vec4 b,float k){
      vec2 q=abs(p-b.xy)-b.zw+k;
      return length(max(q,0.))+min(max(q.x,q.y),0.)-k;
    }
    float smin(float a,float b,float k){
      float h=clamp(.5+.5*(b-a)/k,0.,1.);
      return mix(b,a,h)-k*h*(1.-h);
    }
    float field(vec2 p){
      float d=1e5,k=30.*px;
      for(int i=0;i<${limit};i++)d=smin(d,box(p,r[i],rad[i]),k);
      for(int i=0;i<5;i++)d=smin(d,length(p-drop[i].xy)-drop[i].z,k*1.5);
      return d+1.7*px*sin(p.x/(37.*px)+time*1.9)*sin(p.y/(29.*px)-time*1.4);
    }
    void main(){
      vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
      float d=field(p);
      if(d>1.){
        float sh=field(p-vec2(5.*px,16.*px));
        gl_FragColor=vec4(scene(p)*(1.-mix(.17,.45,dark)*exp(-max(sh,0.)/(16.*px))),1.);
        return;
      }
      vec2 e=vec2(1.5*px,0.);
      vec2 g=vec2(field(p+e.xy)-field(p-e.xy),field(p+e.yx)-field(p-e.yx));
      vec2 n=g/max(length(g),1e-4);
      float t=clamp(-d/(34.*px),0.,1.);
      vec3 col=frost(p-n*pow(1.-t,2.2)*58.*px);
      col=mix(col,vec3(1.),mix(.1,.035,dark));
      float facing=dot(n,normalize(vec2(-.6,-.8)));
      col-=pow(1.-t,2.)*mix(.2,.05,dark)*(1.-.6*abs(facing));
      col+=(1.-smoothstep(0.,2.4*px,-d))*pow(abs(facing),2.)*mix(.7,.5,dark);
      col+=smoothstep(.55,.95,1.-t)*pow(max(-facing,0.),3.)*mix(.3,.14,dark);
      col+=pow(1.-t,3.)*pow(max(facing,0.),8.)*mix(.55,.35,dark);
      gl_FragColor=vec4(mix(col,scene(p),smoothstep(-1.,1.,d)),1.);
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) {
    document.body.classList.add("no-gl");
    return;
  }
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    document.body.classList.add("no-gl");
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const getUniform = (name) => gl.getUniformLocation(program, name);
  const uniforms = {
    resolution: getUniform("res"),
    pixelRatio: getUniform("px"),
    time: getUniform("time"),
    scroll: getUniform("scroll"),
    rectangles: getUniform("r"),
    radii: getUniform("rad"),
    droplets: getUniform("drop"),
    dark: getUniform("dark")
  };
  let pointerX = innerWidth * .82;
  let pointerY = innerHeight * .3;
  const lead = { x: pointerX, y: pointerY };
  const trail = { x: pointerX, y: pointerY };
  const drops = new Float32Array(15);
  for (const type of ["pointermove", "pointerdown"]) {
    addEventListener(type, (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
    }, { passive: true });
  }

  function frame(now) {
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.round(canvas.clientWidth * pixelRatio);
    const height = Math.round(canvas.clientHeight * pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    const rectangles = new Float32Array(limit * 4).fill(-1e5);
    const radii = new Float32Array(limit);
    let index = 0;
    for (const element of document.querySelectorAll(".glass")) {
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      if (rect.bottom < -40 || rect.top > innerHeight + 40) continue;
      if (index >= limit) break;
      const halfWidth = rect.width / 2;
      const halfHeight = rect.height / 2;
      rectangles.set([
        (rect.left + halfWidth) * pixelRatio,
        (rect.top + halfHeight) * pixelRatio,
        halfWidth * pixelRatio,
        halfHeight * pixelRatio
      ], index * 4);
      radii[index] = Math.min(
        parseFloat(getComputedStyle(element).borderRadius) || 32,
        halfWidth,
        halfHeight
      ) * pixelRatio;
      index++;
    }

    gl.uniform2f(uniforms.resolution, width, height);
    gl.uniform1f(uniforms.pixelRatio, pixelRatio);
    gl.uniform1f(uniforms.time, reducedMotion ? 0 : now / 1000);
    gl.uniform1f(uniforms.scroll, scrollY * pixelRatio);
    gl.uniform4fv(uniforms.rectangles, rectangles);
    gl.uniform1fv(uniforms.radii, radii);

    const scale = Math.min(1, Math.max(.6, innerWidth / 900));
    const time = reducedMotion ? 0 : now / 1000;
    lead.x += (pointerX - lead.x) * .12;
    lead.y += (pointerY - lead.y) * .12;
    trail.x += (lead.x - trail.x) * .09;
    trail.y += (lead.y - trail.y) * .09;
    const setDrop = (dropIndex, x, y, radius) => {
      drops.set([x * pixelRatio, y * pixelRatio, radius * scale * pixelRatio], dropIndex * 3);
    };
    setDrop(0, lead.x, lead.y, 48);
    setDrop(1, trail.x, trail.y, 28);
    [[.13, .3, 62], [.84, .74, 84], [.2, .86, 40]].forEach(([x, y, radius], index) => {
      setDrop(
        index + 2,
        x * innerWidth + 50 * Math.sin(time * .37 + index * 2),
        y * innerHeight + 60 * Math.sin(time * .29 + index * 4),
        radius
      );
    });
    gl.uniform3fv(uniforms.droplets, drops);
    gl.uniform1f(uniforms.dark, document.documentElement.dataset.theme === "dark" ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
