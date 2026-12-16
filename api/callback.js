/**
 * Admin sign-in, step 2: GitHub sends the browser back here with a code.
 * The code is exchanged for a token. The token is handed to the admin page
 * (the window that opened this popup, on the site's own address) only when
 * the GitHub account is on the allowlist. Anyone else's token is cancelled.
 */
import { randomBytes } from 'node:crypto';
import { CALLBACK_URL, SITE_ORIGIN, STATE_COOKIE, allowedUsers, baseHeaders, readCookie, revokeToken, sameValue } from './_lib.js';

export default async function handler(req, res) {
  baseHeaders(res);
  res.setHeader('Set-Cookie', `${STATE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);

  const fail = (status, message) => send(res, status, 'error', { message });

  if (req.method !== 'GET') return fail(405, 'Method not allowed.');

  const { code, state } = req.query;
  if (typeof code !== 'string' || typeof state !== 'string' || !sameValue(state, readCookie(req, STATE_COOKIE))) {
    return fail(400, 'Sign-in could not be verified. Please start again from the admin page.');
  }

  const allowed = allowedUsers();
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET || allowed.length === 0) {
    return fail(503, 'Admin sign-in is not set up yet.');
  }

  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: CALLBACK_URL,
      }),
    });
    const data = await response.json();
    const token = data.access_token;
    if (!token) {
      console.error('GitHub token exchange failed:', data.error || response.status);
      return fail(502, 'GitHub did not approve the sign-in. Please try again.');
    }

    const who = await fetch('https://api.github.com/user', {
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'User-Agent': 'portfolio-admin' },
    }).then((r) => (r.ok ? r.json() : null));

    const login = String(who?.login || '').toLowerCase();
    if (!login || !allowed.includes(login)) {
      await revokeToken(token);
      console.warn('Admin sign-in refused for GitHub account:', login || 'unknown');
      return fail(403, 'This GitHub account is not allowed to edit this site.');
    }

    // Only the access token leaves the server. A refresh token, if GitHub sent one, is dropped.
    return send(res, 200, 'success', { token, provider: 'github' });
  } catch (error) {
    console.error('Admin sign-in error:', error);
    return fail(500, 'Sign-in failed. Please try again.');
  }
}

/** Hands the result to the admin page using the message format Decap CMS expects. */
function send(res, status, kind, content) {
  const nonce = randomBytes(16).toString('base64');
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  );
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  // JSON-encoded twice and "<" escaped, so nothing in the message can end the script early.
  const message = JSON.stringify(`authorization:github:${kind}:${JSON.stringify(content)}`).replace(/</g, '\\u003c');
  const target = JSON.stringify(SITE_ORIGIN);
  const note = kind === 'success' ? 'Signing in&hellip;' : 'Sign-in did not complete. You can close this window.';

  res.status(status).send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Admin sign-in</title></head>
<body style="font:16px/1.5 system-ui,sans-serif;padding:2rem"><p id="note">${note}</p><script nonce="${nonce}">
(function () {
  var target = ${target};
  var opener = window.opener;
  if (!opener) { document.getElementById('note').textContent = 'Please start the sign-in from the admin page.'; return; }
  function receive(e) {
    if (e.origin !== target || e.source !== opener) return;
    window.removeEventListener('message', receive);
    opener.postMessage(${message}, target);
  }
  window.addEventListener('message', receive);
  opener.postMessage('authorizing:github', target);
})();
</script></body></html>`);
}
