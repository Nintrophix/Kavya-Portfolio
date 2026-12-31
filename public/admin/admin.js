/**
 * The admin's own screens around Decap CMS: sign-in backdrop, dashboard and
 * wording. It never reads the sign-in token; the dashboard uses overview.json,
 * a summary of already published content.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const HOME = '#/collections/portfolio';
  const LAST = 'portfolio-admin-last';
  const SECTIONS = [
    { id: 'site', name: 'Intro and name', blurb: 'The first thing people see' },
    { id: 'work', name: 'Work', blurb: 'Projects, points and pictures' },
    { id: 'about', name: 'About', blurb: 'Your story in your own words' },
    { id: 'experience', name: 'Experience', blurb: 'Roles and what you did' },
    { id: 'skills', name: 'Skills', blurb: 'Grouped however you like' },
    { id: 'education', name: 'Education', blurb: 'Degree and certifications' },
    { id: 'recognition', name: 'Recognition', blurb: 'Milestones worth a firework' },
    { id: 'contact', name: 'Contact', blurb: 'Email, links and your CV' },
  ];

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const store = (key, value) => {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch {
      /* Storage blocked: the shortcut just does not appear */
    }
    return null;
  };

  /* ---------------------------------------------------------- the moon */

  /** Days into the lunar cycle, counted from the new moon of 6 January 2000. */
  const MONTH = 29.530588853;
  const age = ((((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % MONTH) + MONTH) % MONTH;
  const NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  const phaseName = NAMES[Math.floor((age / MONTH) * 8 + 0.5) % 8];
  function phasePath() {
    const t = age / MONTH;
    const waxing = t < 0.5;
    const k = Math.cos(t * 2 * Math.PI); // 1 new, 0 quarter, -1 full
    const outer = waxing ? 1 : 0;
    const inner = k > 0 ? 1 - outer : outer;
    return `M12 2A10 10 0 0 ${outer} 12 22A${Math.max(0.01, Math.abs(k) * 10).toFixed(2)} 10 0 0 ${inner} 12 2Z`;
  }

  /* ----------------------------------------------------- sign-in lights */

  function hangLights() {
    const svg = document.querySelector('.door__lights');
    const w = innerWidth;
    svg.setAttribute('viewBox', `0 0 ${w} 190`);
    let out = '';
    [[-0.03, 34, 0.36, 8, 78], [0.36, 8, 0.7, 14, 92], [0.7, 14, 1.03, 30, 66]].forEach(([a, y0, b, y1, sag]) => {
      const x0 = a * w, x1 = b * w, mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag * 2;
      out += `<path d="M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}"/>`;
      const n = Math.max(4, Math.round((x1 - x0) / 58));
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const x = (u * u * x0 + 2 * u * t * mx + t * t * x1).toFixed(1), y = (u * u * y0 + 2 * u * t * my + t * t * y1 + 6).toFixed(1);
        out += `<g class="b${i % 3}"><circle class="halo" cx="${x}" cy="${y}" r="17"/><circle class="bulb" cx="${x}" cy="${y}" r="3.6"/></g>`;
      }
    });
    svg.innerHTML = out;
  }

  /* ---------------------------------------------------------- dashboard */

  function ago(iso) {
    const mins = Math.round((Date.now() - new Date(iso)) / 6e4);
    const say = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
    if (!(mins >= 0)) return '';
    if (mins < 2) return 'just now';
    if (mins < 60) return say(mins, 'minute');
    if (mins < 60 * 36) return say(Math.round(mins / 60), 'hour');
    return say(Math.round(mins / 1440), 'day');
  }

  function card(s, data, images, i) {
    const li = el('li', `card card--${s.id}`);
    li.style.setProperty('--i', i);
    const a = el('a', 'card__link');
    a.href = `${HOME}/entries/${s.id}`;

    const pics = (data?.gallery || [data?.image]).map((p) => images[p]).filter(Boolean);
    if (pics.length) {
      const art = el('span', pics.length > 1 ? 'card__art card__art--reel' : 'card__art');
      pics.slice(0, 6).forEach((src, n) => {
        const img = el('img');
        img.src = src;
        img.alt = '';
        img.loading = 'lazy';
        img.style.setProperty('--n', n);
        art.append(img);
      });
      a.append(art);
    }
    const body = el('span', 'card__body');
    const top = el('span', 'card__top');
    top.append(el('span', 'tag', data?.note || s.blurb));
    if (data?.hidden) top.append(el('span', 'card__off', 'Hidden'));
    body.append(top, el('strong', 'card__name', s.name));
    const peek = (data?.peek || []).filter(Boolean).slice(0, s.id === 'work' ? 6 : 3);
    if (peek.length && !['about', 'site'].includes(s.id)) {
      const ul = el('span', 'card__peek');
      peek.forEach((t) => ul.append(el('span', '', t)));
      body.append(ul);
    } else body.append(el('span', 'card__blurb', s.blurb));
    a.append(body);
    li.append(a);
    return li;
  }

  function photosCard(i) {
    const li = el('li', 'card card--media');
    li.style.setProperty('--i', i);
    const b = el('button', 'card__link');
    b.type = 'button';
    const body = el('span', 'card__body');
    body.append(el('span', 'tag', 'Library'), el('strong', 'card__name', 'Photos'), el('span', 'card__blurb', 'Upload, browse or tidy up your pictures'));
    b.append(body);
    // Opens the editor's own media library
    b.addEventListener('click', () => [...document.querySelectorAll('#nc-root header button')].find((x) => /media|photos/i.test(x.textContent))?.click());
    li.append(b);
    return li;
  }

  let overview = null;
  function renderHome() {
    const images = overview?.images || {};
    const by = Object.fromEntries((overview?.sections || []).map((s) => [s.id, s]));
    $('cards').replaceChildren(...SECTIONS.map((s, i) => card(s, by[s.id], images, i)), photosCard(SECTIONS.length));
    const hour = new Date().getHours();
    const part = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const name = overview?.firstName;
    $('home-hello').replaceChildren(name ? `${part}, ` : `${part}.`, ...(name ? [el('em', '', `${name}.`)] : []));
    $('home-date').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    $('tonight-moon').setAttribute('d', phasePath());
    $('tonight-name').textContent = phaseName;
    $('home-updated').textContent = overview?.updated ? `Live site last updated ${ago(overview.updated)}` : '';
    const moon = images[by.site?.image];
    if (moon) $('door-moon').src = moon;
  }

  function renderResume() {
    const last = SECTIONS.find((s) => s.id === store(LAST));
    $('resume').hidden = !last;
    if (!last) return;
    $('resume').href = `${HOME}/entries/${last.id}`;
    $('resume').querySelector('strong').textContent = last.name;
  }

  /* ------------------------------------------------- which screen is up */

  // Follows what the editor has on screen, not the address: if someone goes back
  // and then chooses to stay with unpublished changes, the two can differ.
  function route() {
    const root = $('nc-root');
    const view = root?.querySelector('[class*="AuthenticationPage"]')
      ? 'door'
      : !root?.querySelector('header, [class*="EditorContainer"], [class*="AppMainContainer"]')
        ? 'loading'
        : root.querySelector('[class*="CollectionContainer"]')
          ? 'home'
          : 'editor';
    const entry = location.hash.match(/\/entries\/([a-z]+)/)?.[1];
    if (entry && view === 'editor') store(LAST, entry);
    if (document.body.dataset.view === view) return;
    document.body.dataset.view = view;
    $('door').hidden = view !== 'door';
    $('home').hidden = view !== 'home';
    if (view === 'home') {
      renderResume();
      scrollTo(0, 0);
    }
  }

  /* -------------------------------------------------------------- start */

  // Friendlier wording for the editor's own buttons and messages
  const merge = (a, b) => {
    const out = { ...a };
    for (const k in b) out[k] = b[k] && typeof b[k] === 'object' ? merge(a?.[k] || {}, b[k]) : b[k];
    return out;
  };
  const words = {
    auth: { loginWithGitHub: 'Sign in with GitHub', login: 'Sign in' },
    app: { header: { content: 'Home', media: 'Photos' } },
    editor: {
      editorToolbar: { backCollection: 'Back to all sections', unsavedChanges: 'Not published yet', changesSaved: 'All changes published', publishNow: 'Publish now' },
      editorControlPane: { widget: { regexPattern: '%{fieldLabel} is not quite right: %{pattern}.' } },
    },
    mediaLibrary: { mediaLibraryModal: { mediaAssets: 'Your photos', noAssetsFound: 'No photos yet. Upload your first one.' } },
    ui: { toast: { entrySaved: 'Saved', entryPublished: 'Published. The live site updates in about a minute.' } },
  };
  const en = CMS.getLocale('en');
  if (en) CMS.registerLocale('en', merge(en, words));

  // Small screens start with the form alone; the preview can still be turned on
  if (innerWidth < 1000 && !store('cms.right-pane')) store('cms.right-pane', 'none');

  hangLights();
  addEventListener('resize', hangLights);
  renderHome();
  fetch('/admin/overview.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((data) => {
      overview = window.PORTFOLIO_OVERVIEW = data;
      renderHome();
    })
    .catch(() => {
      /* The dashboard still works, just without pictures and counts */
    });

  CMS.init();
  new MutationObserver(route).observe(document.body, { childList: true, subtree: true });
  addEventListener('hashchange', route);
  route();
})();
