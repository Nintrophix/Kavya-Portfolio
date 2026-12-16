// Generates favicon PNGs and the Open Graph image from source assets.
// Run with: node scripts/make-images.mjs
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const svg = await readFile('public/favicon.svg');
await sharp(svg, { density: 400 }).resize(32, 32).png().toFile('public/favicon-32.png');
await sharp(svg, { density: 800 }).resize(180, 180).flatten({ background: '#0e0b09' }).png().toFile('public/apple-touch-icon.png');

const W = 1200, H = 630, D = 540;
const mask = Buffer.from(`<svg width="${D}" height="${D}"><circle cx="${D / 2}" cy="${D / 2}" r="${D / 2 - 3}" fill="#fff"/></svg>`);
const moon = await sharp('src/assets/photos/moon.jpg')
  .resize(D, D)
  .composite([{ input: mask, blend: 'dest-in' }])
  .png()
  .toBuffer();
const lines = Buffer.from(
  `<svg width="${W}" height="${H}"><rect x="64" y="64" width="${W - 128}" height="1" fill="#ece3d3" fill-opacity="0.18"/><rect x="64" y="${H - 64}" width="${W - 128}" height="1" fill="#ece3d3" fill-opacity="0.18"/><circle cx="80" cy="${H - 96}" r="7" fill="#d4391f"/></svg>`,
);
await sharp({ create: { width: W, height: H, channels: 3, background: '#0e0b09' } })
  .composite([
    { input: moon, left: W - D - 90, top: (H - D) / 2 },
    { input: lines, left: 0, top: 0 },
  ])
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile('public/og.jpg');

console.log('Images written to public/');
