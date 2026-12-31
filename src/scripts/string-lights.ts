/**
 * String lights draped around a section, drawn on a transparent canvas.
 * The strands sway a little, bulbs near the pointer glow brighter, and the
 * strings switch on bulb by bulb the first time the section is seen.
 */
interface Strand {
  /** Ends as [x fraction, x px, y fraction, y px] of the section. */
  a: [number, number, number, number];
  b: [number, number, number, number];
  sag: number;
  gap: number;
  size: number;
  dim: number;
}

const STRANDS: Strand[] = [
  // Far strings, small and dim
  { a: [0, -20, 0, 118], b: [0.56, 0, 0, 14], sag: 46, gap: 30, size: 1.5, dim: 0.5 },
  { a: [0.4, 0, 0, 14], b: [1, 20, 0, 150], sag: 40, gap: 30, size: 1.5, dim: 0.5 },
  { a: [0, -20, 1, -74], b: [0.62, 0, 1, -26], sag: 26, gap: 26, size: 1.4, dim: 0.42 },
  { a: [0.5, 0, 1, -30], b: [1, 20, 1, -96], sag: 26, gap: 26, size: 1.4, dim: 0.42 },
  // Down the left side (the sign and scroll rail hold the right)
  { a: [0, 13, 0, 46], b: [0, 15, 1, -20], sag: 0, gap: 58, size: 2.2, dim: 0.75 },
  // Near strings across the top and bottom
  { a: [0, -30, 0, 34], b: [0.34, 0, 0, 10], sag: 62, gap: 54, size: 3.6, dim: 1 },
  { a: [0.34, 0, 0, 10], b: [0.7, 0, 0, 14], sag: 74, gap: 54, size: 3.6, dim: 1 },
  { a: [0.7, 0, 0, 14], b: [1, 30, 0, 26], sag: 58, gap: 54, size: 3.6, dim: 1 },
  { a: [0, -30, 1, -44], b: [0.48, 0, 1, -34], sag: 24, gap: 54, size: 2.8, dim: 0.85 },
  { a: [0.48, 0, 1, -34], b: [1, 30, 1, -50], sag: 24, gap: 54, size: 2.8, dim: 0.85 },
];

export function startStringLights(canvas: HTMLCanvasElement, onFirstSeen?: () => void) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let raf = 0;
  let last = 0;
  let lit = still ? 1e4 : 0;
  const pointer = { x: -1e4, y: -1e4 };
  const wind = STRANDS.map(() => ({ x: 0, v: 0 }));

  // One soft glow, drawn once and reused for every bulb
  const glow = document.createElement('canvas');
  glow.width = glow.height = 96;
  const g = glow.getContext('2d')!;
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, 'rgba(255, 232, 186, 0.9)');
  grad.addColorStop(0.18, 'rgba(255, 196, 108, 0.36)');
  grad.addColorStop(1, 'rgba(255, 160, 60, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);

  function paint(now: number) {
    ctx!.clearRect(0, 0, w, h);
    const scale = Math.min(1, 0.62 + w / 3000);
    STRANDS.forEach((s, i) => {
      // The hanging strand keeps to the page margin, which is narrower on phones
      const margin = s.sag === 0 && w < 700 ? -8 : 0;
      const x0 = s.a[0] * w + s.a[1] + margin;
      const y0 = s.a[2] * h + s.a[3];
      const x1 = s.b[0] * w + s.b[1] + margin;
      const y1 = s.b[2] * h + s.b[3];
      const drift = still ? 0 : Math.sin(now / 2300 + i * 1.7) * (s.sag ? 5 : 2) + wind[i].x;
      // Control point of the curve; the strand passes halfway to it
      const mx = (x0 + x1) / 2 + drift;
      const my = (y0 + y1) / 2 + s.sag * 2 * scale;
      ctx!.globalCompositeOperation = 'source-over';
      ctx!.globalAlpha = s.dim;
      ctx!.strokeStyle = '#3b2b1f';
      ctx!.lineWidth = s.size > 2.5 ? 1.5 : 0.8;
      ctx!.beginPath();
      ctx!.moveTo(x0, y0);
      ctx!.quadraticCurveTo(mx, my, x1, y1);
      ctx!.stroke();

      const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / (s.gap * scale)));
      const r = s.size * (0.8 + scale * 0.2);
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const u = 1 - t;
        const x = u * u * x0 + 2 * u * t * mx + t * t * x1;
        const y = u * u * y0 + 2 * u * t * my + t * t * y1 + r * 1.6;
        const on = Math.min(1, Math.max(0, lit - (x / w) * 26 - i * 0.8));
        const near = Math.max(0, 1 - Math.hypot(pointer.x - x, pointer.y - y) / 170);
        const twinkle = still ? 0.88 : 0.86 + 0.14 * Math.sin(now / 900 + k * 2.4 + i);
        const power = on * s.dim * Math.min(1, twinkle + near * 0.4);
        ctx!.globalCompositeOperation = 'source-over';
        ctx!.globalAlpha = s.dim;
        ctx!.fillStyle = '#6b4526';
        ctx!.beginPath();
        ctx!.arc(x, y, r, 0, 7);
        ctx!.fill();
        if (power <= 0) continue;
        ctx!.globalCompositeOperation = 'lighter';
        const size = r * (13 + near * 9);
        ctx!.globalAlpha = power * 0.8;
        ctx!.drawImage(glow, x - size / 2, y - size / 2, size, size);
        ctx!.globalAlpha = power;
        ctx!.fillStyle = '#fff1d0';
        ctx!.beginPath();
        ctx!.arc(x, y, r * 0.86, 0, 7);
        ctx!.fill();
      }
    });
    ctx!.globalAlpha = 1;
    ctx!.globalCompositeOperation = 'source-over';
  }

  function tick(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (lit < 60) lit += dt * 24;
    for (const m of wind) {
      m.v += (-m.x * 22 - m.v * 1.6) * dt;
      m.x += m.v * dt;
    }
    paint(now);
    raf = requestAnimationFrame(tick);
  }

  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(performance.now());
  }

  let seen = false;
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(
    ([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting && !seen) {
        seen = true;
        onFirstSeen?.();
      }
      if (entry.isIntersecting && !still) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    },
    { rootMargin: '0px 0px -25% 0px' },
  ).observe(canvas);

  // Moving the pointer past a string gives it a gentle push
  canvas.parentElement?.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
    STRANDS.forEach((s, i) => {
      const y = ((s.a[2] + s.b[2]) / 2) * h + (s.a[3] + s.b[3]) / 2 + s.sag;
      const push = Math.max(-14, Math.min(14, e.movementX)) * Math.max(0, 1 - Math.abs(pointer.y - y) / 120);
      wind[i].v = Math.max(-70, Math.min(70, wind[i].v + push * 0.7));
    });
  });
  canvas.parentElement?.addEventListener('pointerleave', () => (pointer.x = pointer.y = -1e4));
}
