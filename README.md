# Portfolio

A static personal portfolio built with Astro, deployed on Vercel. No client
framework on the site itself; the only JavaScript is a small inlined script for
scroll effects, navigation and the copy-email button.

## Editing the content (admin page)

Everything on the page is edited at **`/admin`**
(https://kavya-balakrishnan.vercel.app/admin/), with no code involved:

- Each section (Intro, About, Experience, Work, Skills, Education,
  Recognition, Contact) has its own form.
- Every list can be added to, removed from and reordered by dragging: roles,
  projects, skill groups and skills, qualifications, certifications,
  milestones, links.
- Headings, menu names and button text are editable too.
- Photos, project pictures and a CV PDF can be uploaded. Photos are optimised
  automatically.
- Any section can be hidden with **Show this section**. A section with nothing
  in it hides itself, and the menu, scroll rail and moon markers adjust.

Saving commits the change to this repository, and Vercel republishes the site
about a minute later.

The content itself lives in `src/data/content/*.json`, one file per section.
`src/data/site.ts` reads those files; components only read from `site.ts`.

### One-time setup for sign-in

The admin signs in with GitHub. Use a **GitHub App** rather than an OAuth app:
its sign-in tokens can only touch this one repository, can only edit files,
and expire after 8 hours. (An OAuth app's token can write to every public
repository the editor owns and never expires.)

1. **Create the GitHub App** on the account that owns the repository
   (GitHub, Settings, Developer settings, GitHub Apps, New GitHub App):
   - GitHub App name: anything, for example `Kavya Portfolio Admin`
   - Homepage URL: `https://kavya-balakrishnan.vercel.app`
   - Callback URL: `https://kavya-balakrishnan.vercel.app/api/callback`
   - Expire user authorization tokens: **on**
   - Request user authorization (OAuth) during installation: off
   - Webhook, Active: **off**
   - Repository permissions: **Contents: Read and write** (Metadata:
     Read-only is added automatically). Nothing else.
   - Where can this GitHub App be installed: **Only on this account**
2. **Copy the keys.** On the app's page, copy the **Client ID** (not the App
   ID), then Generate a new client secret and copy it. The secret is shown
   once.
3. **Install the app on this repository only.** Install App, Only select
   repositories, `Kavya-Portfolio`.
4. **Add the environment variables** in the Vercel project (Settings,
   Environment Variables, Production, marked Sensitive), then redeploy:
   - `GITHUB_CLIENT_ID`: the Client ID
   - `GITHUB_CLIENT_SECRET`: the client secret
   - `ALLOWED_GITHUB_USERS`: the GitHub accounts allowed in, comma
     separated, for example `kavya1609gh,Nintrophix`
5. **Give the editor write access** to the repository (repository Settings,
   Collaborators, role Write).

Sign-in stays switched off until all three variables are set. Anyone signing
in with an account that is not on the list is refused, and the token GitHub
gave them is cancelled straight away.

If the site moves to a custom domain, update `SITE` in
`scripts/admin-config.mjs` (then run `node scripts/admin-config.mjs`), `site`
in `astro.config.mjs`, the app's Homepage and Callback URLs, and add a
`SITE_ORIGIN` variable in Vercel (for example `https://kavya.dev`).

The sign-in runs through `api/auth.js` and `api/callback.js` (Vercel
functions, sharing `api/_lib.js`). The admin page is `public/admin/index.html`;
its forms are defined in `scripts/admin-config.mjs`, which writes
`public/admin/config.yml`.

The admin's own look lives beside it: `admin.css` (sign-in, dashboard and
editor theme), `admin.js` (dashboard and wording),
`curtain.js` (the stage curtain on the sign-in page) and `preview.js` with
`preview.css` (the live preview next to the form). The dashboard's counts and
pictures come from `src/pages/admin/overview.json.ts`, built from published
content, so it never touches the sign-in token. `admin.css` relies on Decap's
class names, so check it when raising the Decap version in `index.html`.

### Admin security

What protects the site and the admin page:

- **No server or database to break into.** The site is plain files. Edits are
  commits to this repository, so every change is recorded and can be undone.
- **Sign-in:** GitHub handles passwords and two-factor sign-in. The site never
  sees a password. The sign-in check is tied to the browser that started it
  (a one-time code in a secure cookie). Tokens are delivered only to this
  site's own address, and only for accounts on `ALLOWED_GITHUB_USERS`.
- **Limited tokens:** the GitHub App limits a token to this repository's files
  and to 8 hours.
- **Content Security Policy** on every page: only the site's own scripts (by
  hash) can run. The admin page may load only the pinned editor script, which
  is checked against its hash, and may only talk to this site and GitHub. No
  page can be framed by another site.
- **Content checks at build time:** links must be `https://`, `http://`,
  `mailto:` or this site's own files, and email addresses must look like
  email addresses. Anything else (for example a `javascript:` link) is left
  out of the page and reported in the build log. The admin page checks the
  same rules before saving.
- **Headers** (`vercel.json`): HTTPS only (HSTS), no MIME sniffing, no
  framing, a strict referrer policy, and camera, microphone and location
  turned off. `/admin` and `/api` are hidden from search engines and never
  cached.

What only the account owners can do (please do these):

1. **Turn on two-factor sign-in** (a passkey or an authenticator app) for
   every GitHub account on `ALLOWED_GITHUB_USERS`. The admin is only as safe
   as those accounts.
2. **Protect the history of `main`:** repository Settings, Rules, Rulesets,
   New branch ruleset, target `main`, tick **Restrict deletions** and **Block
   force pushes**. Leave "Require a pull request" off, or saving from the
   admin stops working.
3. **Consider making the repository private.** While it is public, anyone can
   read its full history: every earlier version of the content, original
   uploaded photos and CVs, even after they are removed from the site. Vercel's
   free plan builds private repositories on a personal account. Nothing else
   needs to change.
4. **Before uploading:** phone photos can carry the location where they were
   taken. The site's resized copies drop it, but the original is stored in the
   repository, so share photos without location first. A CV is public once
   uploaded, so use a version without a phone number or home address.

If something goes wrong:

- **Undo a bad change:** Vercel, Deployments, pick the last good one, Instant
  Rollback. Then revert the commit on GitHub.
- **A token or account may be compromised:** on the GitHub App's settings
  page, Revoke all user tokens, and generate a new client secret (update it in
  Vercel). Remove the account from `ALLOWED_GITHUB_USERS` if needed.

### Editing locally

To try the admin without signing in, run these in two terminals, then open
http://localhost:4321/admin/index.html. Saves go straight to the files on disk.

```powershell
npm run dev
```

```powershell
npx decap-server
```

## Commands

```powershell
npm install
npm run dev       # local preview at http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve the built site
```

## Other assets

- **Share image and favicons:** edit `public/favicon.svg`, then run
  `node scripts/make-images.mjs` to regenerate the PNG icons and `og.jpg`.
- **Background music:** `public/audio/soundtrack.mp3`, played in a loop by
  the Sound button in the header (`src/components/SoundToggle.astro`). It is
  on by default; browsers block sound until the visitor interacts, so it
  starts on the first click, tap or key press. Muting is remembered. To change the track,
  replace the file and keep the name.
- **Privacy page:** its text is in `src/pages/privacy.astro`. Update it if
  analytics or forms are ever added.

## Design system

Tokens are in `src/styles/tokens.css`.

- **Palette, "After Hours":** warm night black, bone, sodium-lamp gold, and a
  single signal red for live markers.
- **Type:** Instrument Serif (display), Archivo variable with the width axis
  (body and condensed labels), DM Mono (metadata). All self-hosted.
- **Motifs:** the painted moon; moon-phase markers that wax from crescent to
  full instead of numbers; projects in 35mm film frames; a faint film grain.
  Motion respects `prefers-reduced-motion`.

## Structure

```
api/                   admin sign-in (Vercel functions)
public/admin/          admin page and its configuration
src/
  data/content/        all content, one JSON file per section
  data/site.ts         reads the content files
  styles/              tokens and global styles
  layouts/Base.astro   head, SEO, structured data, header, footer
  components/          one component per section
  scripts/             interactions
  pages/               index, privacy, 404, sitemap.xml, robots.txt, llms.txt
scripts/               image and admin-config generators
```
