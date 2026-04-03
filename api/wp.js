// api/wp.js — Vercel Serverless Proxy for WordPress REST API
// ─────────────────────────────────────────────────────────────
// This file solves CORS permanently. The browser never talks to
// WordPress directly — it talks to this proxy on the same Vercel
// domain, which then talks to WordPress server-to-server.
//
// HOW TO DEPLOY:
//   1. In your Vercel project, create a folder called "api"
//   2. Place this file inside it: api/wp.js
//   3. Deploy — Vercel auto-detects and serves it at /api/wp
//
// No environment variables needed. Credentials are passed per-request
// from the browser via x-wp-url and x-wp-auth headers.

export default async function handler(req, res) {
  // Allow the browser to call this proxy from any origin
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-wp-url, x-wp-auth');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const wpUrl  = req.headers['x-wp-url'];
  const wpAuth = req.headers['x-wp-auth'];
  const wpPath = req.query.path || '/wp-json/wp/v2/posts';
  const method = req.method;

  if (!wpUrl || !wpAuth) {
    return res.status(400).json({ error: 'Missing x-wp-url or x-wp-auth headers' });
  }

  try {
    const targetUrl = wpUrl.replace(/\/+$/, '') + wpPath;

    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': wpAuth,
        'User-Agent': 'TEM-Article-Engine/1.0',
      },
    };

    if (method !== 'GET' && req.body) {
      options.body = typeof req.body === 'string'
        ? req.body
        : JSON.stringify(req.body);
    }

    const wpRes  = await fetch(targetUrl, options);
    const text   = await wpRes.text();

    let data;
    try { data = JSON.parse(text); }
    catch { data = { raw: text }; }

    return res.status(wpRes.status).json(data);

  } catch (err) {
    return res.status(500).json({ error: err.message || 'Proxy error' });
  }
}
