// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // The live address. Change it here (and in scripts/admin-config.mjs) if a
  // custom domain is added. Used for canonical URLs, Open Graph tags,
  // sitemap.xml, robots.txt and llms.txt.
  site: 'https://kavya-portfolio-eight-rosy.vercel.app',
  trailingSlash: 'never',
  build: { format: 'file' },
  compressHTML: true,
  devToolbar: { enabled: false },
  // No code blocks on the site; Shiki's inline styles would also clash with the CSP.
  markdown: { syntaxHighlight: false },
  // Content Security Policy: every page gets a <meta> policy that only runs
  // this site's own scripts and styles (by hash), so injected code cannot run.
  // Server headers in vercel.json add the rules a <meta> tag cannot carry.
  security: {
    csp: {
      algorithm: 'SHA-384',
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      styleDirective: {
        resources: [
          { resource: "'self'", kind: 'element' },
          // Inline style attributes only set animation delays; <style> elements stay hashed.
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
  vite: {
    build: { sourcemap: false },
  },
});
