/**
 * Summary of the published content for the admin dashboard: what each section
 * holds, plus small versions of the photos. Everything here is already public
 * on the site, so the dashboard needs no access to GitHub to show it.
 */
import type { APIRoute } from 'astro';
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import site from '../../data/content/site.json';
import about from '../../data/content/about.json';
import experience from '../../data/content/experience.json';
import work from '../../data/content/work.json';
import skills from '../../data/content/skills.json';
import education from '../../data/content/education.json';
import recognition from '../../data/content/recognition.json';
import contact from '../../data/content/contact.json';

type Loose = Record<string, any>;
const files = import.meta.glob<ImageMetadata>('/src/assets/photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}', { eager: true, import: 'default' });
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const count = (n: number, one: string, many = `${one}s`) => (n === 0 ? `No ${many} yet` : `${n} ${n === 1 ? one : many}`);
const heading = (f: Loose) => [f.title, f.italic].filter(Boolean).join(' ');

export const GET: APIRoute = async () => {
  const images: Record<string, string> = {};
  for (const [path, src] of Object.entries(files)) images[path] = (await getImage({ src, width: Math.min(640, src.width), format: 'webp' })).src;

  const s: Loose = site;
  const a: Loose = about;
  const x: Loose = experience;
  const w: Loose = work;
  const k: Loose = skills;
  const e: Loose = education;
  const r: Loose = recognition;
  const c: Loose = contact;
  const sections = [
    { id: 'site', note: [s.role, s.focus].filter(Boolean).join(', '), peek: [s.location], image: s.heroImage?.src },
    { id: 'about', heading: heading(a), note: count(list(a.interests).length, 'interest'), peek: [a.statement], image: a.image?.src, hidden: a.show === false },
    { id: 'experience', heading: heading(x), note: count(list(x.items).length, 'role'), peek: list(x.items).map((i) => i.role), hidden: x.show === false },
    {
      id: 'work',
      heading: heading(w),
      note: count(list(w.items).length, 'project'),
      peek: list(w.items).map((i) => i.title),
      gallery: list(w.items).map((i) => i.image?.src).filter(Boolean),
      hidden: w.show === false,
    },
    { id: 'skills', heading: heading(k), note: count(list(k.groups).length, 'group'), peek: list(k.groups).map((i) => i.name), hidden: k.show === false },
    {
      id: 'education',
      heading: heading(e),
      note: count(list(e.certifications).length, 'certification'),
      peek: [...list(e.education), ...list(e.certifications)].map((i) => i.title),
      hidden: e.show === false,
    },
    { id: 'recognition', heading: heading(r), note: count(list(r.items).length, 'milestone'), peek: list(r.items).map((i) => i.title), image: r.image?.src, hidden: r.show === false },
    { id: 'contact', heading: heading(c), note: c.resume ? 'CV uploaded' : 'No CV yet', peek: list(c.socials).map((i) => i.label) },
  ];
  return new Response(JSON.stringify({ updated: new Date().toISOString(), firstName: s.firstName, sections, images }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
