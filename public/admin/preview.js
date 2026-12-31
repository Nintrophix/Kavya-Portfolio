/**
 * Live preview beside the form: a simplified version of each section, redrawn
 * as Kavya types. `h` and `createClass` are provided by Decap CMS.
 */
(() => {
  const list = (v) => (Array.isArray(v) ? v : []);
  const has = (v) => typeof v === 'string' && v.trim() !== '';
  const each = (v, fn) => list(v).map((x, i) => fn(x, i));

  // Published photos come from the site; new uploads come from the editor
  const picture = (props, img, cls) => {
    const path = typeof img?.src === 'string' ? img.src : '';
    if (!path) return null;
    const known = window.PORTFOLIO_OVERVIEW?.images?.[path];
    const src = known || String(props.getAsset(path) || '');
    return src ? h('img', { className: cls, src, alt: img.alt || '' }) : h('div', { className: `${cls} empty` }, 'Picture loading');
  };
  const head = (d) =>
    h('header', { className: 'head' }, has(d.label) && h('p', { className: 'label dot' }, d.label), h('h2', {}, d.title, ' ', has(d.italic) && h('em', {}, d.italic)));
  const tags = (v) => h('p', { className: 'tools' }, each(v, (t, i) => h('span', { key: i }, t)));

  const views = {
    site: (d, p) =>
      h('section', { className: 'hero' },
        picture(p, d.heroImage, 'moon'),
        h('p', { className: 'meta' }, has(d.edition) && h('span', {}, h('span', { className: 'label' }, d.editionLabel), h('i', {}, ` Edition ${d.edition}`)), has(d.location) && h('span', {}, h('span', { className: 'label' }, d.locationLabel), h('i', {}, ` ${d.location}`))),
        h('h1', {}, d.firstName),
        h('p', { className: 'label role' }, d.role, has(d.focus) && h('b', {}, d.focus)),
        h('p', { className: 'lede' }, d.intro),
        h('p', { className: 'row' }, h('span', { className: 'btn solid' }, d.primaryButton), h('span', { className: 'btn' }, d.secondaryButton)),
        h('footer', { className: 'sign' }, `${d.firstName || ''} `, h('em', {}, d.lastName), has(d.footerNote) && h('small', {}, d.footerNote))),
    about: (d, p) =>
      h('section', {}, head(d), has(d.statement) && h('blockquote', {}, d.statement), picture(p, d.image, 'flower'), each(d.paragraphs, (t, i) => h('p', { key: i }, t)),
        h('div', { className: 'two' },
          h('div', {}, h('h4', { className: 'label' }, d.interestsHeading), each(d.interests, (t, i) => h('p', { key: i, className: 'serif' }, t))),
          h('div', {}, h('h4', { className: 'label' }, d.asideHeading), each(d.aside, (t, i) => h('p', { key: i, className: 'slash' }, t))))),
    experience: (d) =>
      h('section', {}, head(d), each(d.items, (r, i) =>
        h('article', { key: i }, h('p', { className: 'label' }, [r?.start, r?.end].filter(has).join(' to ')), h('h3', {}, r?.role), h('p', {}, [r?.company, r?.location].filter(has).join(', ')), h('p', {}, r?.summary), h('ul', {}, each(r?.contributions, (t, n) => h('li', { key: n }, t)))))),
    work: (d, p) =>
      h('section', {}, head(d), each(d.items, (r, i) =>
        h('article', { key: i, className: 'project' }, picture(p, r?.image, 'shot'), h('p', { className: 'label' }, [r?.kind, r?.year].filter(has).join(' / ')), h('h3', {}, r?.title), h('p', {}, r?.summary),
          list(r?.contributions).length > 0 && h('div', {}, h('h4', { className: 'label' }, d.contributionsHeading), each(r.contributions, (c, n) => h('details', { key: n }, h('summary', {}, c?.title || 'New point'), h('p', {}, c?.detail)))),
          list(r?.tools).length > 0 && h('div', {}, h('h4', { className: 'label' }, d.toolsHeading), tags(r.tools)),
          h('p', { className: 'row' }, each(r?.links, (l, n) => h('span', { key: n, className: 'btn' }, l?.label)))))),
    skills: (d) => h('section', {}, head(d), each(d.groups, (g, i) => h('article', { key: i }, h('h3', {}, g?.name), has(g?.note) && h('p', {}, g.note), tags(g?.items)))),
    education: (d) => {
      const col = (title, items) => h('div', {}, h('h4', { className: 'label' }, title), each(items, (c, i) => h('article', { key: i }, has(c?.period) && h('p', { className: 'label' }, c.period), h('h3', {}, c?.title), h('p', {}, c?.institution), has(c?.detail) && h('p', { className: 'quiet' }, c.detail))));
      return h('section', {}, head(d), col(d.educationHeading, d.education), col(d.certificationsHeading, d.certifications));
    },
    recognition: (d, p) => h('section', {}, picture(p, d.image, 'burst'), head(d), each(d.items, (m, i) => h('article', { key: i, className: 'mile' }, h('strong', {}, m?.year), h('div', {}, h('h3', {}, m?.title), h('p', {}, m?.detail))))),
    contact: (d) =>
      h('section', { className: 'contact' }, h('div', { className: 'lights' }, Array.from({ length: 14 }, (_, i) => h('i', { key: i }))), has(d.label) && h('p', { className: 'label dot' }, d.label), h('h1', {}, d.title, has(d.italic) && h('em', {}, d.italic)), h('p', { className: 'lede' }, d.note),
        has(d.email) && h('p', { className: 'mail' }, d.email), has(d.email) && h('span', { className: 'btn' }, d.copyLabel),
        h('p', { className: 'row label' }, each(d.socials, (s, i) => h('span', { key: i }, `${s?.label || ''} \u2197`)), has(d.resume) && h('span', {}, `${d.resumeLabel} \u2193`))),
  };

  for (const [name, view] of Object.entries(views)) {
    CMS.registerPreviewTemplate(
      name,
      createClass({
        render() {
          const d = this.props.entry.getIn(['data'])?.toJS?.() || {};
          return h('div', { className: 'page' },
            h('p', { className: 'note' }, 'Live preview, simplified. Changes are not public until you publish.'),
            d.show === false && h('p', { className: 'note off' }, 'This section is hidden on the site.'),
            view(d, this.props));
        },
      }),
    );
  }
  CMS.registerPreviewStyle('/admin/preview.css');
})();
