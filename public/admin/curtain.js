/**
 * Sign-in backdrop: a velvet stage curtain seen from the wings, with the
 * stage light coming in past its edge on the right.
 *
 * The cloth hangs from the top and is a row of masses joined by springs, so
 * brushing it with the pointer sends a real wave along the folds. Reaching for
 * the sign-in button draws the curtain back a little.
 *
 * Without WebGL a plain CSS version of the curtain stays in place.
 */
window.startCurtain = (() => {
  const COLS = 120;

  // The mesh is a strip of columns; each one carries its own sideways swing
  const VERT = `attribute vec3 p;uniform vec2 size;varying vec2 px;varying float swing;
void main(){px=vec2(p.x,.5-p.y*.5)*size;swing=p.z;gl_Position=vec4(p.x*2.-1.,p.y,0.,1.);}`;

  const FRAG = `precision highp float;
varying vec2 px;varying float swing;
uniform vec2 size;uniform float unit,edge,time,power,dpr;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(vec2(i,7.)),hash(vec2(i+1.,7.)),f);}
// Height of the cloth: broad gathered folds with smaller ones riding on them
float cloth(vec2 q){
  float y=q.y;
  float x=q.x+(n1(q.x*.55)-.5)*1.5+(.05*sin(y*.42+q.x*1.3)+.012*sin(y*1.3-q.x*2.1))*(.3+y*.16);
  float a=cos(6.2832*x);
  float b=cos(6.2832*x*2.31+1.3+y*.22);
  float c=cos(6.2832*x*4.7+y*.35+n1(q.x*2.)*4.);
  return a*.62+b*.2*(.4+n1(q.x*.8+20.))+c*.03;
}
void main(){
  float down=px.y/size.y;
  float hang=smoothstep(0.,1.,down)*.75+.25*down;
  float s=swing*hang;
  vec2 q=vec2((px.x-s-edge)/unit,px.y/unit);
  float e=.012;
  float h=cloth(q);
  float dx=(cloth(q+vec2(e,0.))-h)/e;
  float dy=(cloth(q+vec2(0.,e*4.))-h)/(e*4.);
  vec3 n=normalize(vec3(-dx*.27,-dy*.3,1.));

  // Curtain edge: follows the folds and the swing
  float lip=edge+s+unit*(.045*sin(down*3.1+1.)+.012*sin(down*8.));
  float inside=lip-px.x;

  // Light rakes in from the right and dies off across the cloth
  vec3 L=normalize(vec3(1.,(.42-down)*.55,.34));
  float far=max(inside,0.)/size.x;
  float fall=(exp(-far*2.1)*.92+.2)*power;
  float lit=pow(max(dot(n,L)*.8+.2,0.),1.35);
  float sheen=pow(1.-n.z,1.6);
  float deep=smoothstep(-.95,.75,h);
  vec3 wine=vec3(.25,.026,.048);
  vec3 col=wine*(.25+1.35*lit*fall)*mix(.3,1.,deep);
  col+=vec3(.72,.12,.12)*sheen*lit*fall*.5*mix(.35,1.,deep);
  col+=vec3(1.,.62,.30)*pow(lit,6.)*exp(-far*9.)*.22*power;
  // Nap of the velvet
  float nap=hash(floor(gl_FragCoord.xy/dpr*vec2(1.,.45)));
  col*=.9+.2*nap;
  // Darker toward the rail and the floor, so the copy stays easy to read
  col*=mix(.5,1.,smoothstep(0.,.3,down))*mix(1.,.36,smoothstep(.62,1.,down));

  // Beyond the edge: warm, hazy stage light
  float out_=max(-inside,0.)/unit;
  vec3 stage=mix(vec3(.80,.40,.13),vec3(1.,.70,.36),exp(-pow((down-.4)*2.4,2.)))*power;
  stage*=mix(1.,.45,smoothstep(.5,1.,down))*(.82+.18*smoothstep(0.,.7,out_));
  col=mix(stage,col,smoothstep(-1.1,1.1,inside));
  // Glow through the hem and haze spilling around it
  col+=vec3(1.,.42,.16)*exp(-max(inside,0.)/(unit*.07))*.38*power*smoothstep(-1.1,1.1,inside);
  col+=vec3(1.,.50,.22)*exp(-max(inside,0.)/(unit*1.5))*.10*power;
  col+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.016;
  gl_FragColor=vec4(col,1.);
}`;

  return function startCurtain(canvas) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.bindAttribLocation(prog, 0, 'p');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const u = Object.fromEntries(['size', 'unit', 'edge', 'time', 'power', 'dpr'].map((k) => [k, gl.getUniformLocation(prog, k)]));
    const mesh = new Float32Array((COLS + 1) * 6);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    let w = 0;
    let h = 0;
    let unit = 1;
    const x = new Float32Array(COLS + 1); // sideways swing of each column, px
    const v = new Float32Array(COLS + 1);
    let clock = 0;
    let open = 0; // 0 at rest, 1 drawn back
    let speed = 0;
    let hover = 0;

    function measure() {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      unit = Math.max(74, Math.min(150, w * 0.088));
      gl.uniform2f(u.size, w, h);
      gl.uniform1f(u.unit, unit);
      gl.uniform1f(u.dpr, dpr);
    }

    // Opens no further than the page margin, so the light never runs into the title
    const gap = () => {
      const margin = Math.max(20, Math.min(64, w * 0.036));
      return margin * (0.34 + 0.56 * open);
    };

    function paint() {
      for (let i = 0; i <= COLS; i++) {
        const draft = Math.sin(clock * 0.55 + i * 0.085) * 0.05 + Math.sin(clock * 0.83 - i * 0.19) * 0.018;
        const swing = x[i] + draft * unit;
        mesh.set([i / COLS, 1, swing, i / COLS, -1, swing], i * 6);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh);
      gl.uniform1f(u.edge, w - gap());
      gl.uniform1f(u.time, clock);
      // The lights come up over the two seconds of the opening
      const up = still ? 1 : Math.min(1, clock / 2);
      gl.uniform1f(u.power, (0.12 + 0.88 * up * up * (3 - 2 * up)) * (0.92 + 0.4 * open + 0.015 * Math.sin(clock * 1.9)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2);
    }

    /** One small step of the cloth: pulled back to rest, dragged along by its neighbours. */
    function step(dt) {
      for (let i = 0; i <= COLS; i++) {
        const l = x[Math.max(0, i - 1)];
        const r = x[Math.min(COLS, i + 1)];
        v[i] += ((l + r - 2 * x[i]) * 520 - x[i] * 11 - v[i] * 1.7) * dt;
      }
      // Heavy cloth: it never swings further than about half a fold
      const most = unit * 0.55;
      for (let i = 0; i <= COLS; i++) x[i] = Math.max(-most, Math.min(most, x[i] + v[i] * dt));
    }

    let raf = 0;
    let last = 0;
    let seen = true;
    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      clock += dt;
      // The rope: a slightly springy pull toward open or closed
      speed += ((hover - open) * 16 - speed * 6.4) * dt;
      open += speed * dt;
      v[COLS] -= speed * unit * dt * 5;
      const n = Math.max(1, Math.ceil(dt / 0.008));
      for (let k = 0; k < n; k++) step(dt / n);
      paint();
      raf = requestAnimationFrame(tick);
    }
    const run = () => {
      cancelAnimationFrame(raf);
      if (still || !seen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    measure();
    paint();
    canvas.classList.add('is-on');
    new ResizeObserver(() => {
      if (!canvas.clientWidth || (canvas.clientWidth === w && canvas.clientHeight === h)) return;
      measure();
      paint();
    }).observe(canvas);
    new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      run();
    }).observe(canvas);
    document.addEventListener('visibilitychange', run);
    canvas.addEventListener('webglcontextlost', () => {
      seen = false;
      run();
      canvas.classList.remove('is-on');
    });
    if (still) return;

    // The editor's sign-in layer covers this one, so listen on the page
    let from = null;
    addEventListener('pointermove', (e) => {
      if (!seen) return;
      if (from !== null) {
        const push = Math.max(-60, Math.min(60, e.clientX - from));
        const at = (e.clientX / w) * COLS;
        const grip = 0.35 + 0.65 * (e.clientY / h);
        for (let i = 0; i <= COLS; i++) v[i] += push * grip * 5 * Math.exp(-(((i - at) / 6) ** 2));
      }
      from = e.clientX;
    });
    document.documentElement.addEventListener('pointerleave', () => (from = null));
    const onButton = (e) => e.target.closest?.('button[class*="LoginButton"]');
    for (const on of ['pointerover', 'focusin']) document.addEventListener(on, (e) => (hover = onButton(e) ? 1 : 0));
    document.addEventListener('focusout', () => (hover = 0));
  };
})();
