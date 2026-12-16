// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Replace with the real domain before deploying. Used for canonical URLs,
  // Open Graph tags, sitemap.xml, robots.txt and llms.txt.
  site: 'https://www.example.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  compressHTML: true,
  devToolbar: { enabled: false },
  vite: {
    build: { sourcemap: false },
  },
});
