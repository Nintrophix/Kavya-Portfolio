/**
 * Generates public/admin/config.yml, the admin page's configuration.
 * Run `node scripts/admin-config.mjs` after changing the fields below.
 * (JSON is valid YAML, so the output is written as pretty JSON.)
 */
import { writeFileSync } from 'node:fs';

const SITE = 'https://kavya-balakrishnan.vercel.app';
const REPO = 'Nintrophix/Kavya-Portfolio';

const str = (label, name, extra = {}) => ({ label, name, widget: 'string', ...extra });
const txt = (label, name, extra = {}) => ({ label, name, widget: 'text', ...extra });
const opt = { required: false };
// Checked in the editor before saving; the site re-checks them when it builds.
const URL_RULE = ['^https://[^\\s<>"]+$', 'Use a full web address starting with https://'];
const EMAIL_RULE = ['^$|^[^\\s@<>"\'()]+@[^\\s@<>"\'()]+\\.[^\\s@<>"\'()]+$', 'Use an email address like name@example.com'];
const strings = (label, name, item, widget = 'string') => ({
  label,
  name,
  widget: 'list',
  required: false,
  field: { label: item, name: 'value', widget },
});
const photo = (label, name = 'image') => ({
  label,
  name,
  widget: 'object',
  required: false,
  collapsed: false,
  fields: [
    { label: 'Image', name: 'src', widget: 'image', required: false, choose_url: false },
    str('Description of the photo, for screen readers', 'alt', opt),
  ],
});
const heading = () => [
  { label: 'Show this section', name: 'show', widget: 'boolean', default: true, hint: 'Turn off to hide the whole section and its menu link.' },
  str('Menu name', 'navLabel', { hint: 'Shown in the side scroll bar, the menu and the footer.' }),
  str('Small label above the heading', 'label'),
  str('Heading', 'title'),
  str('Heading, italic part', 'italic', { ...opt, hint: 'Shown after the heading, in italics.' }),
];
const credential = () => [
  str('Title', 'title'),
  str('Institution or issuer', 'institution'),
  str('Dates', 'period', { ...opt, hint: 'For example Aug 2024 to May 2028. Leave empty to hide.' }),
  txt('Details', 'detail', opt),
];
const file = (name, label, fields) => ({ name, label, file: `src/data/content/${name}.json`, format: 'json', fields });

const config = {
  backend: {
    name: 'github',
    repo: REPO,
    branch: 'main',
    base_url: SITE,
    auth_endpoint: 'api/auth',
    commit_messages: {
      update: 'Update {{slug}} from the admin page',
      uploadMedia: 'Upload {{path}}',
      deleteMedia: 'Delete {{path}}',
    },
  },
  // Used only when `npx decap-server` is running locally: edits go straight to disk.
  local_backend: true,
  site_url: SITE,
  display_url: SITE,
  logo_url: '/favicon.svg',
  media_folder: 'src/assets/photos',
  public_folder: '/src/assets/photos',
  collections: [
    {
      name: 'portfolio',
      label: 'Portfolio',
      description: 'Everything on the portfolio page, one section at a time. After saving, the live site updates in about a minute.',
      editor: { preview: false },
      files: [
        file('site', 'Intro and name', [
          str('First name', 'firstName', { hint: 'Shown large at the top of the page.' }),
          str('Last name', 'lastName', { hint: 'Used in the logo, the footer and the page title.' }),
          str('Role', 'role'),
          str('Focus', 'focus', { ...opt, hint: 'Shown in gold beside the role.' }),
          str('Location', 'location', opt),
          txt('Introduction', 'intro'),
          str('Edition year', 'edition', { ...opt, hint: 'Shown as "Edition 2026" at the top.' }),
          str('Label before the edition', 'editionLabel', opt),
          str('Label before the location', 'locationLabel', opt),
          str('First button text', 'primaryButton'),
          str('Second button text', 'secondaryButton'),
          photo('Moon picture', 'heroImage'),
          str('Footer note', 'footerNote', opt),
          txt('Search engine description', 'seoDescription', { ...opt, hint: 'Optional. One or two sentences shown in search results.' }),
        ]),
        file('about', 'About', [
          ...heading(),
          txt('Pull quote', 'statement', opt),
          strings('Paragraphs', 'paragraphs', 'Paragraph', 'text'),
          str('Interests heading', 'interestsHeading', opt),
          strings('Interests', 'interests', 'Interest'),
          str('Side notes heading', 'asideHeading', opt),
          strings('Side notes', 'aside', 'Note'),
          photo('Photo'),
        ]),
        file('experience', 'Experience', [
          ...heading(),
          {
            label: 'Roles',
            label_singular: 'role',
            name: 'items',
            widget: 'list',
            required: false,
            summary: '{{fields.role}}, {{fields.company}}',
            fields: [
              str('Role', 'role'),
              str('Organisation', 'company'),
              str('Place', 'location', opt),
              str('Start', 'start', { hint: 'For example Aug 2024' }),
              str('End', 'end', { hint: 'Write "Present" for a current role.' }),
              txt('Summary', 'summary', opt),
              strings('What you did', 'contributions', 'Point', 'text'),
            ],
          },
        ]),
        file('work', 'Work', [
          ...heading(),
          str('Contribution heading', 'contributionsHeading'),
          str('Tools heading', 'toolsHeading'),
          {
            label: 'Projects',
            label_singular: 'project',
            name: 'items',
            widget: 'list',
            required: false,
            summary: '{{fields.title}}',
            hint: 'Drag projects to reorder them.',
            fields: [
              str('Title', 'title'),
              str('Year or status', 'year', { ...opt, hint: 'For example 2025 or In progress. Leave empty to hide.' }),
              str('Type', 'kind', { hint: 'For example Machine learning' }),
              txt('Summary', 'summary'),
              {
                label: 'Contributions',
                label_singular: 'point',
                name: 'contributions',
                widget: 'list',
                required: false,
                collapsed: true,
                summary: '{{fields.title}}',
                fields: [
                  str('Short phrase', 'title', { hint: 'Always visible. Two to five words work best.' }),
                  txt('Full text', 'detail', { ...opt, hint: 'Shown when a visitor opens the point.' }),
                ],
              },
              strings('Tools', 'tools', 'Tool'),
              {
                label: 'Links',
                label_singular: 'link',
                name: 'links',
                widget: 'list',
                required: false,
                summary: '{{fields.label}}',
                fields: [
                  str('Button text', 'label', { hint: 'For example Source or Live site' }),
                  str('Web address', 'href', { hint: 'Starting with https://', pattern: URL_RULE }),
                ],
              },
              photo('Picture'),
            ],
          },
        ]),
        file('skills', 'Skills', [
          ...heading(),
          {
            label: 'Skill groups',
            label_singular: 'group',
            name: 'groups',
            widget: 'list',
            required: false,
            summary: '{{fields.name}}',
            fields: [str('Group name', 'name'), str('Short note', 'note', opt), strings('Skills', 'items', 'Skill')],
          },
        ]),
        file('education', 'Education', [
          ...heading(),
          str('Education column heading', 'educationHeading'),
          {
            label: 'Education',
            label_singular: 'qualification',
            name: 'education',
            widget: 'list',
            required: false,
            summary: '{{fields.title}}',
            fields: credential(),
          },
          str('Certifications column heading', 'certificationsHeading'),
          {
            label: 'Certifications',
            label_singular: 'certification',
            name: 'certifications',
            widget: 'list',
            required: false,
            summary: '{{fields.title}}, {{fields.institution}}',
            fields: credential(),
          },
        ]),
        file('recognition', 'Recognition', [
          ...heading(),
          {
            label: 'Milestones',
            label_singular: 'milestone',
            name: 'items',
            widget: 'list',
            required: false,
            summary: '{{fields.year}} {{fields.title}}',
            fields: [str('Year', 'year'), str('Title', 'title'), txt('Details', 'detail', opt)],
          },
          photo('Photo'),
        ]),
        file('contact', 'Contact', [
          str('Menu name', 'navLabel'),
          str('Small label above the heading', 'label'),
          str('Heading', 'title'),
          str('Heading, italic part', 'italic', opt),
          txt('Note', 'note', opt),
          str('Email address', 'email', { ...opt, pattern: EMAIL_RULE }),
          str('Copy button text', 'copyLabel'),
          {
            label: 'Profiles and links',
            label_singular: 'link',
            name: 'socials',
            widget: 'list',
            required: false,
            summary: '{{fields.label}}',
            fields: [str('Name', 'label', { hint: 'For example LinkedIn' }), str('Web address', 'href', { hint: 'Starting with https://', pattern: URL_RULE })],
          },
          {
            label: 'CV file (PDF)',
            name: 'resume',
            widget: 'file',
            required: false,
            choose_url: false,
            media_folder: '/public/files',
            public_folder: '/files',
            hint: 'Upload a PDF to show a download link. Remove it to hide the link.',
          },
          str('CV link text', 'resumeLabel'),
        ]),
      ],
    },
  ],
};

const header = `# Admin page configuration (served at /admin).
# Generated by scripts/admin-config.mjs. Edit that script, then run:
#   node scripts/admin-config.mjs
# Each save in the admin commits to ${REPO} and Vercel rebuilds the site.
`;
writeFileSync(new URL('../public/admin/config.yml', import.meta.url), header + JSON.stringify(config, null, 2) + '\n');
console.log('Wrote public/admin/config.yml');
