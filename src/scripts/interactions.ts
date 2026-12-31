/**
 * Small, dependency-free interaction layer.
 * Everything here is progressive: the site is fully usable without it.
 */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;

import { phasePath } from '../lib/phase';

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** One shared scroll/resize loop, throttled to animation frames. */
const scrollTasks: (() => void)[] = [];
const resizeTasks: (() => void)[] = [];
let frame = 0;
const runScroll = () => {
  frame = 0;
  scrollTasks.forEach((t) => t());
};
const requestScroll = () => {
  if (!frame) frame = requestAnimationFrame(runScroll);
};
window.addEventListener('scroll', requestScroll, { passive: true });
window.addEventListener(
  'resize',
  () => {
    resizeTasks.forEach((t) => t());
    requestScroll();
  },
  { passive: true },
);

/* ------------------------------------------------------------- reveals */

function initReveals() {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduceMotion) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  // Clipped elements start with zero visible area, which some browsers
  // report as "not intersecting". Observe their parent instead.
  const clipped = new Set(['mask', 'unveil']);
  const targets = new Map<Element, HTMLElement[]>();
  els.forEach((el) => {
    const key = clipped.has(el.dataset.reveal ?? '') && el.parentElement ? el.parentElement : el;
    targets.set(key, [...(targets.get(key) ?? []), el]);
  });

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          targets.get(entry.target)?.forEach((el) => el.classList.add('is-in'));
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
  );
  targets.forEach((els, key) => {
    // Anything already on screen at load reveals straight away
    if (key.getBoundingClientRect().top < window.innerHeight) {
      els.forEach((el) => el.classList.add('is-in'));
    } else {
      io.observe(key);
    }
  });
}

/* ------------------------------------------------- scroll-linked motion */

/**
 * Attributes:
 *  data-scroll-x / data-scroll-y = k   moves by scrollY * k (top-of-page elements)
 *  data-drift = k                      vertical parallax around the viewport centre
 *  data-slide = k                      horizontal drift around the viewport centre
 *  data-progress                       exposes --p (0 to 1) as the element enters
 *  data-progress="end"                 --p reaches 1 exactly at the bottom of the page
 *  data-words                          words light up one by one while scrolling
 */
function initScrollFx() {
  if (reduceMotion) return;

  const byScroll = [...document.querySelectorAll<HTMLElement>('[data-scroll-x], [data-scroll-y]')];
  const centred = [...document.querySelectorAll<HTMLElement>('[data-drift], [data-slide]')];
  const progress = [...document.querySelectorAll<HTMLElement>('[data-progress]')];

  // Split word-highlight blocks into spans once
  const wordBlocks = [...document.querySelectorAll<HTMLElement>('[data-words]')].map((block) => {
    const target = block.querySelector('p') ?? block;
    const words = (target.textContent ?? '').trim().split(/\s+/);
    target.textContent = '';
    const spans = words.map((w, i) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = w;
      target.append(span);
      if (i < words.length - 1) target.append(' ');
      return span;
    });
    block.classList.add('is-split');
    return { block, spans };
  });

  const update = () => {
    const vh = window.innerHeight;
    const y = window.scrollY;

    for (const el of byScroll) {
      if (y > vh * 1.5) continue;
      const kx = Number(el.dataset.scrollX ?? 0);
      const ky = Number(el.dataset.scrollY ?? 0);
      el.style.translate = `${(y * kx).toFixed(1)}px ${(y * ky).toFixed(1)}px`;
    }

    for (const el of centred) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const offset = r.top + r.height / 2 - vh / 2;
      const dx = el.dataset.slide ? -offset * Number(el.dataset.slide) : 0;
      const dy = el.dataset.drift ? -offset * Number(el.dataset.drift) : 0;
      el.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    }

    const maxScroll = root.scrollHeight - vh;
    for (const el of progress) {
      const r = el.getBoundingClientRect();
      if (r.top > vh + 100) continue;
      const p = el.dataset.progress === 'end' ? 1 - (maxScroll - y) / (vh * 0.45) : (vh - r.top) / (vh * 0.6);
      el.style.setProperty('--p', clamp(p).toFixed(3));
    }

    for (const { block, spans } of wordBlocks) {
      const r = block.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      // Fully lit once the block's top reaches 35% of the viewport
      const p = clamp((vh * 0.85 - r.top) / (vh * 0.5 + r.height * 0.5));
      const lit = p * spans.length;
      spans.forEach((s, i) => {
        s.style.opacity = String(0.18 + 0.82 * clamp(lit - i));
      });
    }
  };

  scrollTasks.push(update);
  update();
}

/* ------------------------------------------------------------ header */

function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;

  const bar = header.querySelector<HTMLElement>('[data-progress-bar]');
  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    const max = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--p', String(max > 0 ? clamp(y / max) : 0));
  };
  scrollTasks.push(update);
  update();

  // Index menu (touch devices, narrow screens and pages without the rail)
  const btn = header.querySelector<HTMLButtonElement>('[data-menu-btn]');
  const menu = header.querySelector<HTMLElement>('[data-menu]');
  if (!btn || !menu) return;

  const setOpen = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    header.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector<HTMLElement>('a')?.focus();
  };

  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      btn.focus();
    }
  });
}

/* ------------------------------------------------------- scroll rail */

function initRail() {
  const rail = document.querySelector<HTMLElement>('[data-rail]');
  if (!rail || !finePointer) return;

  const track = rail.querySelector<HTMLElement>('[data-rail-track]')!;
  const thumb = rail.querySelector<HTMLElement>('[data-rail-thumb]')!;
  const pct = rail.querySelector<HTMLElement>('[data-rail-pct]');
  const items = [...rail.querySelectorAll<HTMLElement>('[data-rail-item]')].map((item) => ({
    item,
    link: item.querySelector<HTMLAnchorElement>('a')!,
    section: document.getElementById(item.dataset.railItem!),
    tick: rail.querySelector<HTMLElement>(`[data-rail-tick="${item.dataset.railItem}"]`),
    label: item.querySelector('.rail__label')?.textContent ?? '',
    phase: item.querySelector('.rail__num .phase__lit')?.getAttribute('d') ?? '',
    top: 0,
  }));
  const now = document.querySelector<HTMLElement>('[data-now]');
  const nowNum = document.querySelector<SVGPathElement>('[data-now-phase]');
  const nowLabel = document.querySelector<HTMLElement>('[data-now-label]');

  rail.hidden = false;
  root.classList.add('has-rail');

  let docH = 1;
  let vh = 1;
  let railH = 1;
  let thumbH = 40;
  let active = -1;

  const measure = () => {
    docH = root.scrollHeight;
    vh = window.innerHeight;
    railH = track.clientHeight;
    thumbH = Math.max(28, (vh / docH) * railH);
    thumb.style.setProperty('--th', `${thumbH}px`);
    // Place one marker per section, keeping labels from colliding
    let last = -Infinity;
    for (const it of items) {
      it.top = it.section ? it.section.getBoundingClientRect().top + window.scrollY : 0;
      let y = (it.top / Math.max(1, docH - vh)) * (railH - thumbH);
      y = Math.max(y, last + 26);
      const pos = `${Math.min(y, railH).toFixed(1)}px`;
      it.item.style.setProperty('--y', pos);
      it.tick?.style.setProperty('--y', pos);
      last = y;
    }
  };

  const render = () => {
    const max = Math.max(1, docH - vh);
    const ratio = clamp(window.scrollY / max);
    thumb.style.setProperty('--ty', `${(ratio * (railH - thumbH)).toFixed(1)}px`);
    if (pct) pct.setAttribute('d', phasePath(ratio));

    // The active section is the last one whose top has passed 40% of the screen
    const probe = window.scrollY + vh * 0.4;
    let idx = -1;
    items.forEach((it, i) => {
      if (it.section && it.top <= probe) idx = i;
    });
    if (idx !== active) {
      active = idx;
      items.forEach((it, i) => {
        it.item.classList.toggle('is-active', i === idx);
        it.tick?.classList.toggle('is-active', i === idx);
        if (i === idx) it.link.setAttribute('aria-current', 'true');
        else it.link.removeAttribute('aria-current');
      });
      if (now && nowNum && nowLabel) {
        now.classList.toggle('is-visible', idx >= 0);
        if (idx >= 0) {
          nowNum.setAttribute('d', items[idx].phase);
          nowLabel.textContent = items[idx].label;
          nowLabel.classList.remove('is-changing');
          void nowLabel.offsetWidth;
          nowLabel.classList.add('is-changing');
        }
      }
    }
  };

  const toScroll = (clientY: number) => {
    const r = track.getBoundingClientRect();
    const ratio = clamp((clientY - r.top - thumbH / 2) / (railH - thumbH));
    return ratio * (docH - vh);
  };

  // Click the track to jump, drag the thumb to scrub
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const onThumb = e.target === thumb;
    const startY = e.clientY;
    const startScroll = window.scrollY;
    if (!onThumb) {
      window.scrollTo({ top: toScroll(e.clientY), behavior: reduceMotion ? 'instant' : 'smooth' });
      return;
    }
    rail.classList.add('is-dragging');
    track.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const delta = ((ev.clientY - startY) / Math.max(1, railH - thumbH)) * (docH - vh);
      window.scrollTo({ top: startScroll + delta, behavior: 'instant' });
    };
    const up = () => {
      rail.classList.remove('is-dragging');
      if (!rail.matches(':hover')) close();
      track.removeEventListener('pointermove', move);
      track.removeEventListener('pointerup', up);
      track.removeEventListener('pointercancel', up);
    };
    track.addEventListener('pointermove', move);
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
  });

  // Open on hover over either layer or on keyboard focus; close with a short grace period
  let closeTimer = 0;
  const open = () => {
    window.clearTimeout(closeTimer);
    rail.classList.add('is-open');
  };
  const close = () => {
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      if (!rail.classList.contains('is-dragging') && !rail.contains(document.activeElement)) {
        rail.classList.remove('is-open');
      }
    }, 140);
  };
  rail.querySelectorAll<HTMLElement>('.rail__bar, .rail__ui').forEach((layer) => {
    layer.addEventListener('pointerenter', open);
    layer.addEventListener('pointerleave', close);
  });
  rail.addEventListener('focusin', open);
  rail.addEventListener('focusout', close);

  // Close the panel after a label is chosen
  items.forEach(({ link }) =>
    link.addEventListener('click', () => {
      link.blur();
      rail.classList.remove('is-open');
    }),
  );

  measure();
  render();
  scrollTasks.push(render);
  resizeTasks.push(measure);
  // Images and fonts change the page height after load
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      measure();
      render();
    }).observe(document.body);
  }
}

/* ------------------------------------------------------------ cursor */

/**
 * Adapted from the 21st.dev "Fluid Magnetic Cursor": spring-follow with
 * velocity stretch, a caret over text, and magnetic snapping that wraps
 * [data-magnetic] targets and pulls them toward the pointer.
 */
function initCursor() {
  const cursor = document.querySelector<HTMLElement>('[data-cursor]');
  if (!cursor || !finePointer || reduceMotion) return;
  const shape = cursor.querySelector<HTMLElement>('[data-cursor-shape]')!;
  const label = cursor.querySelector<HTMLElement>('[data-cursor-label]')!;
  root.classList.add('has-cursor');

  const pos = { x: -100, y: -100 };
  const target = { x: -100, y: -100 };
  const prev = { x: -100, y: -100 };
  let magnet: HTMLElement | null = null;
  let running = false;
  let seen = false;

  const setSize = (w: number, h: number, r: string) => {
    shape.style.setProperty('--w', `${w}px`);
    shape.style.setProperty('--h', `${h}px`);
    shape.style.setProperty('--r', r);
  };
  const reset = () => setSize(14, 14, '50%');

  const tick = () => {
    if (magnet) {
      const b = magnet.getBoundingClientRect();
      target.x = b.left + b.width / 2;
      target.y = b.top + b.height / 2;
    }
    pos.x = lerp(pos.x, target.x, magnet ? 0.3 : 0.2);
    pos.y = lerp(pos.y, target.y, magnet ? 0.3 : 0.2);
    const dx = pos.x - prev.x;
    const dy = pos.y - prev.y;
    prev.x = pos.x;
    prev.y = pos.y;
    cursor.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;

    // Stretch along the direction of travel
    const speed = magnet ? 0 : Math.min(Math.hypot(dx, dy) * 0.025, 0.6);
    shape.style.setProperty('--rot', magnet ? '0deg' : `${(Math.atan2(dy, dx) * 180) / Math.PI}deg`);
    shape.style.setProperty('--sx', String(1 + speed));
    shape.style.setProperty('--sy', String(1 - speed * 0.5));

    if (Math.abs(target.x - pos.x) + Math.abs(target.y - pos.y) > 0.1 || magnet) {
      requestAnimationFrame(tick);
    } else {
      running = false;
    }
  };
  const start = () => {
    if (!running) {
      running = true;
      requestAnimationFrame(tick);
    }
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!seen) {
        seen = true;
        pos.x = prev.x = e.clientX;
        pos.y = prev.y = e.clientY;
      }
      cursor.classList.remove('is-hidden');
      start();
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
  window.addEventListener('blur', () => cursor.classList.add('is-hidden'));
  window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));

  // State changes based on what is under the pointer
  const textTags = new Set(['P', 'LI', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'EM', 'SPAN', 'TIME']);
  document.addEventListener('pointerover', (e) => {
    if (magnet) return;
    const el = e.target as HTMLElement;
    const link = el.closest<HTMLElement>('a, button, [data-rail-track]');
    const caption = el.closest<HTMLElement>('[data-cursor-text]');
    label.textContent = caption?.dataset.cursorText ?? '';
    cursor.classList.toggle('has-label', Boolean(caption));

    if (el.closest('[data-lens-host]')) {
      cursor.classList.add('is-hidden');
      return;
    }
    cursor.classList.remove('is-hidden');
    // Quiet controls (sound toggle, project list, contributions) keep the plain dot instead of the hover disc
    if (el.closest('[data-cursor-quiet]')) {
      reset();
    } else if (link) {
      setSize(44, 44, '50%');
    } else if (textTags.has(el.tagName) && el.textContent?.trim()) {
      const size = Math.min(48, Math.max(18, parseFloat(getComputedStyle(el).fontSize) * 1.1));
      setSize(2, size, '1px');
    } else {
      reset();
    }
  });

  // Magnetic targets: the cursor wraps the element, which leans toward the pointer
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const pad = 10;
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      magnet = el;
      const b = el.getBoundingClientRect();
      setSize(b.width + pad * 2, b.height + pad * 2, getComputedStyle(el).borderRadius || '0px');
      cursor.classList.add('is-magnet');
      start();
    });
    el.addEventListener('pointermove', (e) => {
      if (magnet !== el) return;
      const b = el.getBoundingClientRect();
      const mx = (e.clientX - (b.left + b.width / 2)) * 0.28;
      const my = (e.clientY - (b.top + b.height / 2)) * 0.28;
      el.style.translate = `${mx.toFixed(1)}px ${my.toFixed(1)}px`;
    });
    el.addEventListener('pointerleave', () => {
      if (magnet !== el) return;
      magnet = null;
      el.style.translate = '';
      cursor.classList.remove('is-magnet');
      reset();
    });
  });
}

/* ---------------------------------------------- hero name lens reveal */

/** Adapted from the 21st.dev "Morphing Cursor": a disc that reveals an inverted copy. */
function initLens() {
  const host = document.querySelector<HTMLElement>('[data-lens-host]');
  if (!host || !finePointer || reduceMotion) return;
  const lens = host.querySelector<HTMLElement>('[data-lens]')!;
  const inner = host.querySelector<HTMLElement>('[data-lens-inner]')!;
  const tgt = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };
  let raf = 0;

  const size = () => {
    inner.style.setProperty('--hw', `${host.clientWidth}px`);
  };
  size();
  resizeTasks.push(size);

  const tick = () => {
    cur.x = lerp(cur.x, tgt.x, 0.15);
    cur.y = lerp(cur.y, tgt.y, 0.15);
    lens.style.setProperty('--lx', `${cur.x.toFixed(1)}px`);
    lens.style.setProperty('--ly', `${cur.y.toFixed(1)}px`);
    inner.style.setProperty('--lx', `${cur.x.toFixed(1)}px`);
    inner.style.setProperty('--ly', `${cur.y.toFixed(1)}px`);
    raf = host.classList.contains('is-lensing') || Math.abs(tgt.x - cur.x) > 0.2 ? requestAnimationFrame(tick) : 0;
  };

  const local = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  host.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    const p = local(e);
    tgt.x = cur.x = p.x;
    tgt.y = cur.y = p.y;
    host.classList.add('is-lensing');
    if (!raf) raf = requestAnimationFrame(tick);
  });
  host.addEventListener('pointermove', (e) => {
    const p = local(e);
    tgt.x = p.x;
    tgt.y = p.y;
  });
  host.addEventListener('pointerleave', () => host.classList.remove('is-lensing'));
}

/* ------------------------------------------------------- copy email */

function initCopy() {
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    const label = btn.querySelector<HTMLElement>('[data-copy-label]');
    const status = btn.parentElement?.querySelector<HTMLElement>('[data-copy-status]');
    const original = label?.textContent ?? '';
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy ?? '');
        if (label) label.textContent = 'Copied';
        if (status) status.textContent = 'Email address copied to clipboard';
        btn.classList.add('is-copied');
        window.setTimeout(() => {
          if (label) label.textContent = original;
          if (status) status.textContent = '';
          btn.classList.remove('is-copied');
        }, 2000);
      } catch {
        window.location.href = `mailto:${btn.dataset.copy}`;
      }
    });
  });
}

/* ------------------------------------------------- flower in About */

/**
 * The flower opens as it scrolls into view, and a lantern light moves over it:
 * toward the pointer when there is one, wandering slowly by itself otherwise.
 */
function initBloom() {
  const bloom = document.querySelector<HTMLElement>('[data-bloom]');
  const section = bloom?.closest<HTMLElement>('section');
  if (!bloom || !section || reduceMotion) return;
  const sway = bloom.firstElementChild as HTMLElement;

  // Offsets ignore transforms, so the opening does not feed back into its own measurement
  let top = 0;
  let height = 1;
  const measure = () => {
    height = bloom.offsetHeight;
    top = section.getBoundingClientRect().top + window.scrollY + bloom.offsetTop;
  };
  const open = () => {
    const vh = window.innerHeight;
    const seen = (window.scrollY + vh - top) / (Math.min(height, vh) * 0.95);
    const t = clamp((seen - 0.1) / 0.9);
    bloom.style.setProperty('--open', (1 - (1 - t) ** 2).toFixed(3));
  };
  measure();
  open();
  resizeTasks.push(measure);
  scrollTasks.push(open);
  new ResizeObserver(() => {
    measure();
    requestScroll();
  }).observe(document.body);

  const light = { x: 62, y: 40 };
  let pointer: { x: number; y: number } | null = null;
  let raf = 0;
  const tick = (now: number) => {
    let to = { x: 48 + Math.sin(now / 3400) * 20, y: 50 + Math.cos(now / 2600) * 13 };
    if (pointer) {
      const r = sway.getBoundingClientRect();
      to = { x: ((pointer.x - r.left) / r.width) * 100, y: ((pointer.y - r.top) / r.height) * 100 };
    }
    const k = pointer ? 0.12 : 0.03;
    light.x = lerp(light.x, to.x, k);
    light.y = lerp(light.y, to.y, k);
    bloom.style.setProperty('--lx', `${light.x.toFixed(2)}%`);
    bloom.style.setProperty('--ly', `${light.y.toFixed(2)}%`);
    raf = requestAnimationFrame(tick);
  };

  if (finePointer) {
    section.addEventListener('pointermove', (e) => {
      // Over the text column the light goes back to wandering
      const r = sway.getBoundingClientRect();
      const near = e.clientX > r.left && e.clientY > r.top && e.clientY < r.bottom;
      pointer = near ? { x: e.clientX, y: e.clientY } : null;
    });
    section.addEventListener('pointerleave', () => (pointer = null));
  }

  // Only runs while the flower is on screen
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    raf = entry.isIntersecting ? requestAnimationFrame(tick) : 0;
  }).observe(bloom);
}

initReveals();
initScrollFx();
initHeader();
initRail();
initCursor();
initLens();
initCopy();
initBloom();
