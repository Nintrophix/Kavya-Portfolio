# Portfolio

A static personal portfolio built with Astro. No client framework; the only
JavaScript is a small inlined script for scroll reveals, navigation and the
copy-email button. Everything works without it.

## Commands

```powershell
npm install
npm run dev       # local preview at http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve the built site
```

## Replacing the placeholder content

All personal information lives in **`src/data/site.ts`**. Components only read
from there. Search the file for these placeholder words and replace them:
`Surname`, `Role Title`, `Field or Specialism`, `City, Country`,
`placeholder`, `Company Name`, `Project Title`,
`Category`, `Skill`, `Tool`, `Degree Name`, `Certification Name`,
`hello@example.com` and the social links.

- **Domain:** set `site` in `astro.config.mjs`. Canonical URLs, Open Graph,
  `sitemap.xml`, `robots.txt` and `llms.txt` all use it.
- **Project images:** put files in `src/assets/`, import them in `site.ts`
  and add `image: { src, alt }` to a project. Until then a framed placeholder
  is shown. Projects with an image also get a hover preview in the index.
- **Photographs:** swap the files in `src/assets/photos/` or point the
  `photos` object in `site.ts` at new imports. Always write real alt text.
- **CV download:** place a PDF in `public/` and set `person.resume`.
- **Share image and favicons:** edit `public/favicon.svg`, then run
  `node scripts/make-images.mjs` to regenerate the PNG icons and `og.jpg`.
- **Privacy page:** update the "Last updated" date in
  `src/pages/privacy.astro` if you add analytics or forms.

## Design system

Tokens are in `src/styles/tokens.css`.

- **Palette, "After Hours":** warm night black, bone, sodium-lamp gold, and a
  single signal red reserved for live markers and section numbers.
- **Type:** Instrument Serif (display), Archivo variable with the width axis
  (body and condensed labels), DM Mono (metadata). All self-hosted.
- **Motifs:** the painted moon turns slowly like a record; projects are a
  two-sided tracklist shown in 35mm film frames; a faint film grain sits over
  everything. Motion respects `prefers-reduced-motion`.

## Structure

```
src/
  data/site.ts         all content
  styles/              tokens and global styles
  layouts/Base.astro   head, SEO, structured data, header, footer
  components/          one component per section
  scripts/             interactions
  pages/               index, privacy, 404, sitemap.xml, robots.txt, llms.txt
```
