/**
 * Shared helpers for the admin sign-in functions. Files starting with "_"
 * are not exposed as endpoints by Vercel.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto';

/** The only site allowed to receive a token. Override with SITE_ORIGIN for a custom domain. */
export const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://kavya-portfolio-eight-rosy.vercel.app').replace(/\/+$/, '');

export const CALLBACK_URL = `${SITE_ORIGIN}/api/callback`;

/** "__Host-" cookies must be Secure, have Path=/ and no Domain, so subdomains cannot plant one. */
export const STATE_COOKIE = '__Host-admin_oauth_state';

/** GitHub accounts allowed to sign in, from ALLOWED_GITHUB_USERS (comma separated). */
export function allowedUsers() {
  return (process.env.ALLOWED_GITHUB_USERS || '')
    .split(',')
    .map((u) => u.trim().toLowerCase())
    .filter(Boolean);
}

export function newState() {
  return randomBytes(32).toString('hex');
}

export function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

/** Compares two strings without leaking how much of them matched. */
export function sameValue(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

/** Headers every sign-in response carries. */
export function baseHeaders(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

/** Tells GitHub to cancel a token, used when someone not on the allowlist signs in. */
export async function revokeToken(token) {
  const id = process.env.GITHUB_CLIENT_ID;
  const secret = process.env.GITHUB_CLIENT_SECRET;
  try {
    await fetch(`https://api.github.com/applications/${id}/token`, {
      method: 'DELETE',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/json',
        'User-Agent': 'portfolio-admin',
      },
      body: JSON.stringify({ access_token: token }),
    });
  } catch {
    // The token is never handed out either way.
  }
}
