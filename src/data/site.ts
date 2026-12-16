/**
 * ---------------------------------------------------------------------------
 *  SITE CONTENT
 * ---------------------------------------------------------------------------
 *  Every piece of personal information on the site lives in this file.
 *  Components only read from here, so replacing the placeholders below with
 *  real resume content is the only step needed to personalise the site.
 *
 *  Placeholder values are written in plain words ("Role Title",
 *  "Company Name") so they are easy to spot and search for.
 *
 *  Style rules for copy: no em dashes, no emoji, no invented metrics.
 * ---------------------------------------------------------------------------
 */

import type { ImageMetadata } from 'astro';
import moon from '../assets/photos/moon.jpg';
import lily from '../assets/photos/lily.jpg';
import signal from '../assets/photos/signal.jpg';
import fireworks from '../assets/photos/fireworks.jpg';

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

export interface Project {
  title: string;
  year: string;
  kind: string;
  summary: string;
  contributions: string[];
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
  period: string;
  detail?: string;
}

export interface Milestone {
  year: string;
  title: string;
  detail: string;
}

/* --------------------------------------------------------------- identity */

export const person = {
  firstName: 'Kavya',
  lastName: 'Surname',
  role: 'Role Title',
  /** Short qualifier shown beside the role, e.g. a discipline or focus. */
  focus: 'Field or Specialism',
  location: 'City, Country',
  /** One concrete sentence: what you do and for whom. */
  intro:
    'Introduction placeholder. One clear sentence on what you make, the problems you work on and the people you make it for.',
  email: 'hello@example.com',
  /** Short line above the email address in the contact section. */
  contactNote: 'Contact note placeholder. Say what you are open to, such as roles or collaborations. Email is the quickest way to reach me.',
  socials: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'Instagram', href: 'https://www.instagram.com/' },
  ] satisfies Link[],
  /** Optional CV file placed in /public, e.g. '/cv.pdf'. Leave empty to hide. */
  resume: '',
};

export const fullName = `${person.firstName} ${person.lastName}`;

/* ------------------------------------------------------------------ meta */

export const meta = {
  title: `${fullName}, ${person.role}`,
  description: `Portfolio of ${fullName}, ${person.role}. Selected work, experience, skills and contact details.`,
  /** Used in the footer copyright line. */
  since: 2026,
  /** Two-letter language code for <html lang>. */
  lang: 'en',
};

/* ---------------------------------------------------------------- photos */

export const photos = {
  hero: {
    src: moon,
    alt: 'Hand-painted full moon in grey and bone tones on a black canvas',
  },
  about: {
    src: lily,
    alt: 'Two pale pink lilies with rain drops, photographed at night',
  },
  achievements: {
    src: fireworks,
    alt: 'Gold fireworks bursting against a black night sky',
  },
  contact: {
    src: signal,
    alt: 'A red traffic light with a heart-shaped lamp beside a glowing street lantern at night',
  },
} satisfies Record<string, Photo>;

/* ----------------------------------------------------------------- about */

export const about = {
  /** Large pull quote. A personal belief or working principle. */
  statement: 'A short working philosophy goes here, in one or two lines that sound like you.',
  paragraphs: [
    'Background placeholder. Where you started, what you studied and what pulled you into this field.',
    'Approach placeholder. How you work, what you care about in a project and what people can expect when they work with you.',
  ],
  interests: ['Area of interest', 'Area of interest', 'Area of interest', 'Area of interest'],
  /** Small, human details shown as a side note. Keep them true. */
  offDuty: ['Something you do away from work', 'Something you collect or make', 'Something you are learning'],
};

/* ------------------------------------------------------------ experience */

export const experience: Role[] = [
  {
    role: 'Role Title',
    company: 'Company Name',
    location: 'City',
    start: 'Mon 2024',
    end: 'Present',
    summary: 'One line on the team, the product and your remit.',
    contributions: [
      'Responsibility or contribution placeholder, written as an action and its result.',
      'Responsibility or contribution placeholder.',
      'Responsibility or contribution placeholder.',
    ],
  },
  {
    role: 'Role Title',
    company: 'Company Name',
    location: 'City',
    start: 'Mon 2022',
    end: 'Mon 2024',
    summary: 'One line on the team, the product and your remit.',
    contributions: [
      'Responsibility or contribution placeholder.',
      'Responsibility or contribution placeholder.',
    ],
  },
  {
    role: 'Role Title',
    company: 'Company Name',
    location: 'City',
    start: 'Mon 2021',
    end: 'Mon 2022',
    summary: 'One line on the team, the product and your remit.',
    contributions: ['Responsibility or contribution placeholder.', 'Responsibility or contribution placeholder.'],
  },
];

/* -------------------------------------------------------------- projects */

export const projects: Project[] = [
  {
    title: 'Project Title One',
    year: '2025',
    kind: 'Project type',
    summary: 'Project description placeholder. The problem, who it was for and what changed because of it.',
    contributions: ['Key contribution placeholder.', 'Key contribution placeholder.', 'Key contribution placeholder.'],
    tools: ['Tool', 'Tool', 'Tool'],
    links: [
      { label: 'Live site', href: 'https://example.com/' },
      { label: 'Source', href: 'https://github.com/' },
    ],
  },
  {
    title: 'Project Title Two',
    year: '2024',
    kind: 'Project type',
    summary: 'Project description placeholder. The problem, who it was for and what changed because of it.',
    contributions: ['Key contribution placeholder.', 'Key contribution placeholder.'],
    tools: ['Tool', 'Tool', 'Tool', 'Tool'],
    links: [{ label: 'Case study', href: 'https://example.com/' }],
  },
  {
    title: 'Project Title Three',
    year: '2024',
    kind: 'Project type',
    summary: 'Project description placeholder. The problem, who it was for and what changed because of it.',
    contributions: ['Key contribution placeholder.', 'Key contribution placeholder.'],
    tools: ['Tool', 'Tool'],
    links: [{ label: 'Source', href: 'https://github.com/' }],
  },
  {
    title: 'Project Title Four',
    year: '2023',
    kind: 'Project type',
    summary: 'Project description placeholder. The problem, who it was for and what changed because of it.',
    contributions: ['Key contribution placeholder.', 'Key contribution placeholder.'],
    tools: ['Tool', 'Tool', 'Tool'],
    links: [{ label: 'Live site', href: 'https://example.com/' }],
  },
];

/* ---------------------------------------------------------------- skills */

export const skills: SkillGroup[] = [
  {
    name: 'Category One',
    note: 'One line on how you use this group of skills.',
    items: ['Skill', 'Skill', 'Skill', 'Skill', 'Skill'],
  },
  {
    name: 'Category Two',
    note: 'One line on how you use this group of skills.',
    items: ['Skill', 'Skill', 'Skill', 'Skill'],
  },
  {
    name: 'Category Three',
    note: 'One line on how you use this group of skills.',
    items: ['Skill', 'Skill', 'Skill', 'Skill'],
  },
  {
    name: 'Category Four',
    note: 'One line on how you use this group of skills.',
    items: ['Skill', 'Skill', 'Skill'],
  },
];

/* ------------------------------------------------------------- education */

export const education: Credential[] = [
  {
    title: 'Degree Name',
    institution: 'University Name',
    period: '2018 to 2022',
    detail: 'Specialisation, thesis or honours placeholder.',
  },
  {
    title: 'Qualification Name',
    institution: 'School or Institution',
    period: '2016 to 2018',
  },
];

export const certifications: Credential[] = [
  { title: 'Certification Name', institution: 'Issuing Body', period: '2024' },
  { title: 'Certification Name', institution: 'Issuing Body', period: '2023' },
];

/* ---------------------------------------------------------- achievements */

export const achievements: Milestone[] = [
  { year: '2025', title: 'Award or recognition', detail: 'Who awarded it and what it was for.' },
  { year: '2024', title: 'Publication, talk or competition', detail: 'Where it appeared and your part in it.' },
  { year: '2023', title: 'Milestone placeholder', detail: 'A short line of context.' },
];

/* ------------------------------------------------------------ navigation */

export const sections = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'work', label: 'Work' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education' },
  { id: 'recognition', label: 'Recognition' },
  { id: 'contact', label: 'Contact' },
] as const;
