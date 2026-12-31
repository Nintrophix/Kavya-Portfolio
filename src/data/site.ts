/**
 * ---------------------------------------------------------------------------
 *  SITE CONTENT
 * ---------------------------------------------------------------------------
 *  All words and pictures on the site live in the JSON files in
 *  src/data/content/, one per section. They are edited from the admin page
 *  at /admin (see public/admin/config.yml), so no code needs to change to
 *  add, edit or remove anything.
 *
 *  This module only reads those files, resolves photo paths to optimised
 *  images and works out which sections have something to show.
 *
 *  Style rules for copy: no em dashes, no emoji, no invented metrics.
 * ---------------------------------------------------------------------------
 */

import type { ImageMetadata } from 'astro';
import siteFile from './content/site.json';
import aboutFile from './content/about.json';
import experienceFile from './content/experience.json';
import workFile from './content/work.json';
import skillsFile from './content/skills.json';
import educationFile from './content/education.json';
import recognitionFile from './content/recognition.json';
import contactFile from './content/contact.json';

/* ----------------------------------------------------------------- types */

export interface Photo {
  src: ImageMetadata;
  alt: string;
}

export interface Link {
  label: string;
  href: string;
}

export interface Role {
  role: string;
  company: string;
  location?: string;
  start: string;
  end: string;
  summary: string;
  contributions: string[];
}

/** One contribution: a short phrase, with the full text shown when it is opened. */
export interface Point {
  title: string;
  detail?: string;
}

export interface Project {
  title: string;
  /** Optional: a year or a status such as "In progress". */
  year?: string;
  kind: string;
  summary: string;
  contributions: Point[];
  tools: string[];
  links: Link[];
  /** Leave undefined to show the framed placeholder until a real image exists. */
  image?: Photo;
}

export interface SkillGroup {
  name: string;
  note: string;
  items: string[];
}

export interface Credential {
  title: string;
  institution: string;
  period?: string;
  detail?: string;
}

export interface Milestone {
  year: string;
  title: string;
  detail: string;
}

export interface SectionCopy {
  navLabel: string;
  label: string;
  title: string;
  italic?: string;
}

/* ---------------------------------------------------------------- helpers */

/** Every uploaded photo, keyed by the path the admin stores ("/src/assets/photos/name.jpg"). */
const library = import.meta.glob<ImageMetadata>('/src/assets/photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG}', {
  eager: true,
  import: 'default',
});

type RawImage = { src?: string; alt?: string } | undefined | null;

function photo(raw: RawImage): Photo | undefined {
  if (!raw?.src) return undefined;
  const key = raw.src.startsWith('/') ? raw.src : `/${raw.src}`;
  const src = library[key];
  if (!src) {
    console.warn(`[content] Photo not found: ${raw.src}`);
    return undefined;
  }
  return { src, alt: raw.alt ?? '' };
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const list = <T>(v: T[] | undefined | null): T[] => (Array.isArray(v) ? v : []);
const strings = (v: unknown) => list(v as string[]).map(text).filter(Boolean);
/**
 * Content is edited from the admin page, so every address is checked before it
 * reaches a link: only web links, email links and this site's own files pass.
 * Anything else (for example a "javascript:" link) is dropped with a warning.
 */
function safeUrl(raw: unknown): string {
  const v = text(raw);
  if (!v) return '';
  if (/^\/(?![\/\\])/.test(v)) return v;
  try {
    const url = new URL(v);
    if (['https:', 'http:', 'mailto:'].includes(url.protocol)) return url.href;
  } catch {
    // Not a full address.
  }
  console.warn(`[content] Link "${v}" was skipped: use a full https:// address.`);
  return '';
}

function safeEmail(raw: unknown): string {
  const v = text(raw);
  if (!v) return '';
  if (/^[^\s@<>"'()]+@[^\s@<>"'()]+\.[^\s@<>"'()]+$/.test(v)) return v;
  console.warn(`[content] Email "${v}" was skipped: it does not look like an email address.`);
  return '';
}

const links = (v: unknown): Link[] =>
  list(v as Link[])
    .map((l) => ({ label: text(l?.label), href: safeUrl(l?.href) }))
    .filter((l) => l.label && l.href);

const copyOf = (f: { navLabel?: string; label?: string; title?: string; italic?: string }): SectionCopy => ({
  navLabel: text(f.navLabel) || text(f.label),
  label: text(f.label),
  title: text(f.title),
  italic: text(f.italic) || undefined,
});

/* --------------------------------------------------------------- identity */

export const person = {
  firstName: text(siteFile.firstName),
  lastName: text(siteFile.lastName),
  role: text(siteFile.role),
  focus: text(siteFile.focus),
  location: text(siteFile.location),
  intro: text(siteFile.intro),
  email: safeEmail(contactFile.email),
  contactNote: text(contactFile.note),
  socials: links(contactFile.socials),
  /** CV uploaded from the admin page, served from /files. Empty hides the link. */
  resume: safeUrl(contactFile.resume),
};

export const fullName = [person.firstName, person.lastName].filter(Boolean).join(' ');

/** Small pieces of interface text that are editable too. */
export const ui = {
  editionLabel: text(siteFile.editionLabel),
  locationLabel: text(siteFile.locationLabel),
  primaryButton: text(siteFile.primaryButton) || 'Selected work',
  secondaryButton: text(siteFile.secondaryButton) || 'Get in touch',
  footerNote: text(siteFile.footerNote),
  copyLabel: text(contactFile.copyLabel) || 'Copy address',
  resumeLabel: text(contactFile.resumeLabel) || 'Download CV',
  interestsHeading: text(aboutFile.interestsHeading),
  asideHeading: text(aboutFile.asideHeading),
  contributionsHeading: text(workFile.contributionsHeading) || 'Contribution',
  toolsHeading: text(workFile.toolsHeading) || 'Tools',
  educationHeading: text(educationFile.educationHeading) || 'Education',
  certificationsHeading: text(educationFile.certificationsHeading) || 'Certifications',
};

/* ------------------------------------------------------------------ meta */

export const meta = {
  title: [fullName, person.role].filter(Boolean).join(', '),
  description:
    text(siteFile.seoDescription) ||
    `Portfolio of ${fullName}${person.role ? `, ${person.role}` : ''}. Selected work, experience, skills and contact details.`,
  /** Used in the footer copyright line. */
  since: Number.parseInt(text(siteFile.edition), 10) || new Date().getFullYear(),
  /** Shown in the hero ("Edition 2026"). */
  edition: text(siteFile.edition),
  /** Two-letter language code for <html lang>. */
  lang: 'en',
};

/* ---------------------------------------------------------------- photos */

export const photos = {
  hero: photo(siteFile.heroImage),
  about: photo(aboutFile.image),
  achievements: photo(recognitionFile.image),
};

/* -------------------------------------------------------------- sections */

export const about = {
  ...copyOf(aboutFile),
  statement: text(aboutFile.statement),
  paragraphs: strings(aboutFile.paragraphs),
  interests: strings(aboutFile.interests),
  offDuty: strings(aboutFile.aside),
};

export const experienceCopy = copyOf(experienceFile);
export const experience: Role[] = list(experienceFile.items as Role[])
  .filter((r) => text(r?.role) || text(r?.company))
  .map((r) => ({
    role: text(r.role),
    company: text(r.company),
    location: text(r.location) || undefined,
    start: text(r.start),
    end: text(r.end),
    summary: text(r.summary),
    contributions: strings(r.contributions),
  }));

export const workCopy = copyOf(workFile);
/** Plain text is accepted too and simply shows as a line that does not open. */
const points = (v: unknown): Point[] =>
  list(v as (Point | string)[])
    .map((c) =>
      typeof c === 'string' ? { title: text(c) } : { title: text(c?.title) || text(c?.detail), detail: text(c?.title) ? text(c?.detail) || undefined : undefined },
    )
    .filter((c) => c.title);
type RawProject = Omit<Project, 'image'> & { image?: RawImage };
export const projects: Project[] = list(workFile.items as RawProject[])
  .filter((p) => text(p?.title))
  .map((p) => ({
    title: text(p.title),
    year: text(p.year) || undefined,
    kind: text(p.kind),
    summary: text(p.summary),
    contributions: points(p.contributions),
    tools: strings(p.tools),
    links: links(p.links),
    image: photo(p.image),
  }));

export const skillsCopy = copyOf(skillsFile);
export const skills: SkillGroup[] = list(skillsFile.groups as SkillGroup[])
  .filter((g) => text(g?.name))
  .map((g) => ({ name: text(g.name), note: text(g.note), items: strings(g.items) }));

export const educationCopy = copyOf(educationFile);
const credentials = (v: unknown): Credential[] =>
  list(v as Credential[])
    .filter((c) => text(c?.title))
    .map((c) => ({
      title: text(c.title),
      institution: text(c.institution),
      period: text(c.period) || undefined,
      detail: text(c.detail) || undefined,
    }));
export const education = credentials(educationFile.education);
export const certifications = credentials(educationFile.certifications);

export const recognitionCopy = copyOf(recognitionFile);
export const achievements: Milestone[] = list(recognitionFile.items as Milestone[])
  .filter((m) => text(m?.title))
  .map((m) => ({ year: text(m.year), title: text(m.title), detail: text(m.detail) }));

export const contactCopy = copyOf(contactFile);

/* ------------------------------------------------------------ navigation */

const on = (f: { show?: boolean }) => f.show !== false;

/**
 * Sections that have something to show, in page order. A section is left out
 * when it is switched off in the admin or all of its lists are empty; the
 * navigation, scroll rail and moon-phase markers follow automatically.
 */
export const sections = [
  { id: 'about', label: about.navLabel, visible: on(aboutFile) && Boolean(about.statement || about.paragraphs.length) },
  { id: 'experience', label: experienceCopy.navLabel, visible: on(experienceFile) && experience.length > 0 },
  { id: 'work', label: workCopy.navLabel, visible: on(workFile) && projects.length > 0 },
  { id: 'skills', label: skillsCopy.navLabel, visible: on(skillsFile) && skills.length > 0 },
  {
    id: 'education',
    label: educationCopy.navLabel,
    visible: on(educationFile) && education.length + certifications.length > 0,
  },
  { id: 'recognition', label: recognitionCopy.navLabel, visible: on(recognitionFile) && achievements.length > 0 },
  { id: 'contact', label: contactCopy.navLabel, visible: true },
]
  .filter((s) => s.visible)
  .map(({ id, label }) => ({ id, label }));

export type SectionId = 'about' | 'experience' | 'work' | 'skills' | 'education' | 'recognition' | 'contact';

export const isVisible = (id: SectionId) => sections.some((s) => s.id === id);

/** Position of a section among the visible ones, for its moon-phase marker. */
export const sectionIndex = (id: SectionId) => sections.findIndex((s) => s.id === id);
