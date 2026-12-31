/**
 * Long exposure: the sign-in title photographed with the shutter open.
 *
 * The title stays real text. This draws only the light behind it: every bright
 * point on the letters traces the same path, the way all highlights in a
 * hand-held long exposure share one camera shake. Moving the pointer moves the
 * camera; reaching for the sign-in button holds the shutter open for longer.
 *
 * Without WebGL the title simply stands on the plain background.
 */
window.startExposure = (() => {
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';

/** Smears the letters along the camera path. Runs at a quarter of the height. */
const TRAIL = `precision highp float;
varying vec2 v;uniform sampler2D src;uniform vec2 size;uniform float unit,len,time,bend,open;
const int N=72;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float path(float t){
  float s=sin(t*7.+time*.31)*.020+sin(t*17.-time*.23+1.7)*.0085+sin(t*41.+time*.17)*.0028;
  return (s*smoothstep(0.,.18,t)+bend*pow(t,1.7))*unit;
}
void main(){
  vec2 px=v*size;vec3 sum=vec3(0.);
  float j=hash(gl_FragCoord.xy);
  for(int i=0;i<N;i++){
    float t=(float(i)+j)/float(N);t*=t*.35+.65;
    vec4 m=texture2D(src,(px-vec2(path(t),t*len))/size);
    if(m.b<.004)continue;
    float reach=m.g/m.b;
    float w=m.r*exp(-t*mix(15.,2.1,reach))*(1.-smoothstep(.72,1.,t));
    vec3 c=mix(vec3(1.,.84,.56),vec3(1.,.58,.24),smoothstep(0.,.35,t));
    c=mix(c,vec3(.62,.16,.17),smoothstep(.4,1.,t));
    sum+=c*w;
  }
  gl_FragColor=vec4(sum/float(N)*9.*open,1.);
}`;

const BLUR = `precision highp float;
varying vec2 v;uniform sampler2D src;uniform vec2 dir;
void main(){vec3 s=vec3(0.);float n=0.;
  for(int i=-6;i<=6;i++){float f=float(i);float w=exp(-f*f/14.);s+=texture2D(src,v+dir*f).rgb*w;n+=w;}
  gl_FragColor=vec4(s/n,1.);}`;

const FINAL = `precision highp float;
varying vec2 v;uniform sampler2D src,glow;uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec3 c=texture2D(src,v).rgb*1.5+texture2D(glow,v).rgb*.6;
  c*=smoothstep(0.,.2,v.y);
  c=1.-exp(-c*1.35);
  c+=vec3(.0549,.0431,.0353)+(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.012;
  gl_FragColor=vec4(c,1.);
}`;

/** Repeatable noise, so the light falls the same way on every visit. */
const rand = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (x) => {
  const i = Math.floor(x);
  const f = x - i;
  return rand(i) + (rand(i + 1) - rand(i)) * f * f * (3 - 2 * f);
};

function startExposure(canvas, line) {
  const hero = canvas.parentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  const program = (frag) => {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    const at = {};
    return { p, ok: gl.getProgramParameter(p, gl.LINK_STATUS), u: (n) => (at[n] ??= gl.getUniformLocation(p, n)) };
  };
  const trail = program(TRAIL);
  const blur = program(BLUR);
  const final = program(FINAL);
  if (!trail.ok || !blur.ok || !final.ok) return;

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  };
  const target = () => ({ tex: texture(), fb: gl.createFramebuffer(), w: 1, h: 1 });
  const letters = texture();
  const trails = target();
  const glowA = target();
  const glowB = target();
  const fit = (t, w, h) => {
    t.w = Math.max(1, Math.round(w));
    t.h = Math.max(1, Math.round(h));
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, t.w, t.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
  };

  let w = 0;
  let h = 0;
  let unit = 1;
  let reach = 1;

  /** Copies the heading's exact letter positions into a texture of light sources. */
  function measure() {
    const box = hero.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, box.width < 700 ? 2 : 1.5);
    w = Math.round(box.width);
    h = Math.round(box.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    unit = parseFloat(getComputedStyle(line).fontSize);

    const sheet = document.createElement('canvas');
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    const ctx = sheet.getContext('2d', { willReadFrequently: true });
    ctx.scale(dpr, dpr);
    ctx.font = `${unit}px "Instrument Serif"`;
    ctx.fillStyle = '#fff';
    const ascent = ctx.measureText('K').fontBoundingBoxAscent;
    const range = document.createRange();
    let top = h;
    const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        ctx.fillText(node.data[i], r.left - box.left, r.top - box.top + ascent);
        top = Math.min(top, r.top - box.top + ascent - unit * 0.7);
      }
    }
    // Trails run from the letters to just past the top of the page
    reach = Math.max(unit * 0.9, top + unit * 0.62);

    const img = ctx.getImageData(0, 0, sheet.width, sheet.height);
    const d = img.data;
    const spark = new Float32Array(sheet.width);
    const long = new Float32Array(sheet.width);
    for (let x = 0; x < sheet.width; x++) {
      const c = x / dpr;
      // Mostly darkness, crossed by a few bright hairlines of very different lengths
      const line = smooth(c * 0.55 + 40) ** 9;
      const hair = smooth(c * 0.9 + 211) ** 5;
      const group = smooth(c * 0.045 + 9);
      spark[x] = Math.min(1, 0.004 + line * 1.9 * (0.4 + group) + hair * 0.1 * group);
      long[x] = Math.min(1, 0.12 + 0.55 * smooth(c * 0.017 + 3) ** 1.4 + 0.65 * smooth(c * 0.12 + 77) ** 3);
    }
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a) {
        const x = (i / 4) % sheet.width;
        d[i] = a * spark[x];
        d[i + 1] = a * long[x];
        d[i + 2] = a;
      }
      d[i + 3] = 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, letters);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    fit(trails, canvas.width, canvas.height / 4);
    fit(glowA, w / 10, h / 10);
    fit(glowB, w / 10, h / 10);
  }

  const pass = (prog, to, tex) => {
    gl.useProgram(prog.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fb ?? null);
    gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(prog.u('src'), 0);
  };
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  let bend = 0;
  let bendTo = 0;
  let shutter = still ? 1 : 0;
  let hold = 0;
  let holdTo = 0;

  function paint(sec) {
    // The shutter opens on a long, bright exposure and settles into the name
    const e = 1 - (1 - Math.min(1, shutter)) ** 3;
    pass(trail, trails, letters);
    gl.uniform2f(trail.u('size'), w, h);
    gl.uniform1f(trail.u('unit'), unit);
    gl.uniform1f(trail.u('len'), reach * (1.9 - 0.9 * e + hold * 0.8));
    gl.uniform1f(trail.u('time'), sec);
    gl.uniform1f(trail.u('bend'), bend + (1 - e) * 0.22);
    gl.uniform1f(trail.u('open'), Math.min(1, shutter * 5) * (1.9 - 0.9 * e));
    draw();
    pass(blur, glowA, trails.tex);
    gl.uniform2f(blur.u('dir'), 1.5 / glowA.w, 0);
    draw();
    pass(blur, glowB, glowA.tex);
    gl.uniform2f(blur.u('dir'), 0, 1.5 / glowA.h);
    draw();
    pass(final, null, trails.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, glowB.tex);
    gl.uniform1i(final.u('glow'), 1);
    gl.uniform1f(final.u('time'), sec);
    draw();
  }

  let raf = 0;
  let last = 0;
  let clock = 3;
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    shutter = Math.min(1, shutter + dt / 2.4);
    bend += (bendTo - bend) * (1 - Math.exp(-dt * 2.6));
    hold += (holdTo - hold) * (1 - Math.exp(-dt * 3.2));
    paint(clock);
    raf = requestAnimationFrame(tick);
  }

  let seen = true;
  const run = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (still || !seen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  measure();
  paint(clock);
  canvas.classList.add('is-on');

  new ResizeObserver(() => {
    const r = hero.getBoundingClientRect();
    if (!r.width || Math.round(r.width) === w && Math.round(r.height) === h) return;
    measure();
    paint(clock);
  }).observe(hero);
  new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    run();
  }).observe(hero);
  document.addEventListener('visibilitychange', run);
  canvas.addEventListener('webglcontextlost', () => {
    seen = false;
    run();
    canvas.classList.remove('is-on');
  });

  if (still) return;
  // The editor's sign-in layer covers this one, so listen on the page
  const onButton = (e) => e.target.closest?.('button[class*="LoginButton"]');
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && seen) bendTo = (e.clientX / w - 0.5) * 0.5;
  });
  document.documentElement.addEventListener('pointerleave', () => (bendTo = 0));
  for (const on of ['pointerover', 'focusin']) document.addEventListener(on, (e) => (holdTo = onButton(e) ? 1 : 0));
  document.addEventListener('focusout', () => (holdTo = 0));
}

return startExposure;
})();
