import type { APIRoute } from 'astro';
import { person, fullName, about, experience, projects, skills, education, certifications, achievements } from '../data/site';

/** Plain-text summary of the site for language models, generated from the same content file. */
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://www.example.com');
  const lines: string[] = [
    `# ${fullName}`,
    '',
    `> ${person.role}, ${person.focus}. Based in ${person.location}. ${person.intro}`,
    '',
    '## Pages',
    `- [Portfolio](${new URL('/', base).href}): about, experience, selected work, skills, education, recognition and contact`,
    `- [Privacy policy](${new URL('/privacy', base).href})`,
    '',
    '## About',
    ...about.paragraphs,
    '',
    '## Experience',
    ...experience.map((r) => `- ${r.role}, ${r.company} (${r.start} to ${r.end}): ${r.summary}`),
    '',
    '## Selected work',
    ...projects.map((p) => `- ${p.title} (${[p.year, p.kind].filter(Boolean).join(', ')}): ${p.summary} Tools: ${p.tools.join(', ')}.`),
    '',
    '## Skills',
    ...skills.map((g) => `- ${g.name}: ${g.items.join(', ')}`),
    '',
    '## Education and certifications',
    ...[...education, ...certifications].map((c) => `- ${c.title}, ${c.institution}${c.period ? ` (${c.period})` : ''}`),
    '',
    '## Recognition',
    ...achievements.map((a) => `- ${a.year}: ${a.title}. ${a.detail}`),
    '',
    '## Contact',
    `- Email: ${person.email}`,
    ...person.socials.map((s) => `- ${s.label}: ${s.href}`),
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
