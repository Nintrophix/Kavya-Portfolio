// Minimal canvas fireworks. The canvas remains transparent.
export function startFireworks(canvas) {
  if (!(canvas instanceof HTMLCanvasElement)) throw new TypeError("A canvas is required");
  const ctx = canvas.getContext("2d");
  const colors = ["#d9ab5f", "#ece3d3", "#b8ac98"];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0, height = 0, dpr = 1, raf = 0, last = 0, next = 0;
  let visible = false, stopped = false, particles = [];

  const TRAIL = 0.26; // seconds of travel shown as a streak
  const random = (min, max) => min + Math.random() * (max - min);
  const active = () => !stopped && visible && !document.hidden && !reduce;

  function size() {
    const box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width || canvas.width || 1);
    height = Math.max(1, box.height || canvas.height || 1);
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (reduce) drawStatic();
  }

  function burst() {
    const x = random(width * 0.25, width * 0.75);
    const y = random(height * 0.2, height * 0.62);
    const count = Math.floor(random(30, 51));
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, speed = random(52, 125);
      particles.push({ x, y, vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed, age: 0, life: random(2400, 3400),
        color: Math.random() < 0.08 ? "#d4391f" : colors[i % colors.length] });
    }
  }

  function drawStatic() {
    const x = width * 0.5, y = height * 0.46;
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * Math.PI * 2 + random(-0.08, 0.08);
      const r = random(20, Math.min(width, height) * 0.23);
      ctx.strokeStyle = colors[i % colors.length];
      ctx.globalAlpha = random(0.16, 0.34);
      ctx.lineWidth = random(0.6, 1.4);
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }

  function draw(now) {
    // Clear the frame id when stopping here, so resume() can start the loop again
    if (!active()) { raf = 0; return; }
    const dt = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    ctx.clearRect(0, 0, width, height);
    if (now >= next) { burst(); next = now + random(2000, 4000); }
    ctx.lineCap = "round";
    particles = particles.filter(p => {
      p.age += dt * 1000;
      if (p.age >= p.life) return false;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 13 * dt;
      // Air drag: sparks burst out fast, then slow and drift
      const drag = 1 - 0.7 * dt;
      p.vx *= drag; p.vy *= drag;
      const alpha = (1 - (p.age / p.life) ** 2) * 0.85;
      ctx.strokeStyle = p.color; ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.45; ctx.shadowColor = p.color; ctx.shadowBlur = 9;
      // Each spark is a short streak behind its direction of travel
      ctx.beginPath(); ctx.moveTo(p.x - p.vx * TRAIL, p.y - p.vy * TRAIL); ctx.lineTo(p.x, p.y); ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    raf = requestAnimationFrame(draw);
  }

  function resume() {
    if (!active() || raf) return;
    last = performance.now();
    next = last + random(350, 900);
    raf = requestAnimationFrame(draw);
  }
  function pause() { cancelAnimationFrame(raf); raf = 0; }
  function onVisibility() { document.hidden ? pause() : resume(); }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? resume() : pause();
  }, { threshold: 0.01 });
  const resize = new ResizeObserver(size);
  observer.observe(canvas); resize.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);
  size();
  if (!reduce) resume();

  return function stop() {
    stopped = true; pause(); observer.disconnect(); resize.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    ctx.clearRect(0, 0, width, height);
  };
}
