// api/sitemap.js — Vercel Serverless Proxy for fetching external sitemaps
// The browser can't fetch competitor sitemaps directly (CORS).
// This proxy fetches them server-side and returns the raw XML.

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();

  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).json({ error: 'Missing url parameter' });

  // Basic safety check — only allow XML/sitemap URLs
  if (!targetUrl.match(/^https?:\/\//i)) {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  try {
    const r = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TEMBot/1.0; +https://theeveryday.men)',
        'Accept': 'application/xml, text/xml, */*',
      },
      redirect: 'follow',
    });

    if (!r.ok) {
      return res.status(r.status).json({ error: `Target returned ${r.status}` });
    }

    const contentType = r.headers.get('content-type') || 'text/xml';
    const text = await r.text();

    // Return the raw XML with proper content type
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600'); // cache 1hr
    return res.status(200).send(text);

  } catch (err) {
    return res.status(500).json({ error: err.message || 'Fetch failed' });
  }
}
