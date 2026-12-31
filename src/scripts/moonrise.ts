/**
 * Loading on the landing page: the moon waxes from new to full in two seconds,
 * then the rest of the page appears.
 *
 * The phase is lit like a real sphere: a light travels from behind the moon to
 * in front of it, and the shadow it leaves is painted over the picture. The
 * "is-loading" class on <html> is set in Base.astro before the first paint.
 */
const LENGTH = 2000;
const SIZE = 180;
/** The waxing edge leans a little, as it does in the evening sky. */
const TILT = -0.32;

export function startMoonrise() {
  const root = document.documentElement;
  if (!root.classList.contains('is-loading')) return;
  const done = () => root.classList.remove('is-loading');

  const figure = document.querySelector<HTMLElement>('[data-moon]');
  const shade = figure?.querySelector<HTMLCanvasElement>('[data-moon-shade]');
  const ctx = shade?.getContext('2d');
  if (!figure || !shade || !ctx) return done();

  shade.width = shade.height = SIZE;
  const picture = ctx.createImageData(SIZE, SIZE);
  // The night around it (--ink), so an unlit moon cannot be seen at all
  for (let i = 0; i < picture.data.length; i += 4) picture.data.set([14, 11, 9, 255], i);

  const cos = Math.cos(TILT);
  const sin = Math.sin(TILT);
  /** p: 0 new moon, 1 full moon */
  const light = (p: number) => {
    const angle = Math.PI * (1 - p);
    const lx = Math.sin(angle);
    const lz = Math.cos(angle);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const nx = ((x + 0.5) / SIZE) * 2 - 1;
        const ny = ((y + 0.5) / SIZE) * 2 - 1;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const facing = (nx * cos + ny * sin) * lx + nz * lz;
        const t = Math.min(1, Math.max(0, (facing + 0.02) / 0.4));
        picture.data[(y * SIZE + x) * 4 + 3] = 255 * (1 - t * t * (3 - 2 * t)) * Math.min(1, (1 - p) * 9);
      }
    }
    ctx.putImageData(picture, 0, 0);
    figure.style.setProperty('--lit', p.toFixed(3));
  };
  light(0);

  let at = 0;
  let last = 0;
  let pace = 1;
  // Anyone who starts scrolling or typing does not have to wait
  const hurry = () => (pace = 6);
  const signs = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
  signs.forEach((s) => addEventListener(s, hurry, { passive: true }));

  const tick = (now: number) => {
    at += Math.min(now - last, 100) * pace;
    last = now;
    const t = Math.min(1, at / LENGTH);
    light(t * t * (3 - 2 * t) * 0.6 + t * 0.4);
    if (t < 1) return void requestAnimationFrame(tick);
    signs.forEach((s) => removeEventListener(s, hurry));
    figure.style.removeProperty('--lit');
    done();
  };
  const begin = () =>
    requestAnimationFrame((now) => {
      last = now;
      tick(now);
    });
  // Wait for the picture, but not for long on a slow connection
  const img = figure.querySelector('img');
  Promise.race([img?.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(begin);
}
