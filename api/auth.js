/**
 * Admin sign-in, step 1: send the browser to GitHub to approve access.
 *
 * Needs these environment variables in Vercel (see README, "Admin security"):
 *   GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET  from the GitHub App
 *   ALLOWED_GITHUB_USERS                    who may sign in, e.g. kavya1609gh,Nintrophix
 */
import { CALLBACK_URL, STATE_COOKIE, allowedUsers, baseHeaders, newState } from './_lib.js';

export default function handler(req, res) {
  baseHeaders(res);

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).send('Method not allowed.');
    return;
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId || !process.env.GITHUB_CLIENT_SECRET || allowedUsers().length === 0) {
    res.status(503).send('Admin sign-in is not set up yet.');
    return;
  }

  const state = newState();
  // The state is checked on return, so the callback only finishes a sign-in started here, in this browser.
  res.setHeader('Set-Cookie', `${STATE_COOKIE}=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);

  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', CALLBACK_URL);
  // A GitHub App ignores scope and uses its own repository permissions instead.
  url.searchParams.set('scope', req.query.scope === 'repo' ? 'repo' : 'public_repo');
  url.searchParams.set('state', state);
  url.searchParams.set('allow_signup', 'false');
  res.redirect(302, url.toString());
}
