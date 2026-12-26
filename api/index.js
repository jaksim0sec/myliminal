import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const template = readFileSync(join(process.cwd(), 'public', 'app.html'), 'utf8');

// Supabase supplies per-space metadata and loading text. Keep the UI and hashed assets together.
function currentPage(html) {
  const start = html.indexOf('<title>');
  const end = html.indexOf('<link rel="preload" as="script" href="/a/app.', start);
  const loading = html.match(/<div id="load">(<b[^>]*>[^<]*<\/b>)<\/div>/);
  if (start < 0 || end <= start || !loading) return html;
  return template
    .replace(/<!--LOAD-->[\s\S]*?<!--\/LOAD-->/, () => loading[1])
    .replace(/<!--META-->[\s\S]*?<!--\/META-->/, () => html.slice(start, end));
}

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://t1.kakaocdn.net",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob: https://*.mzstatic.com https://*.kakaocdn.net",
  "connect-src 'self' data: blob: https://*.kakao.com",
  'frame-src https://www.youtube-nocookie.com',
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://*.kakao.com",
].join('; ');
export default async function handler(req, res) {
  const u = new URL(req.url, 'https://' + req.headers.host);
  const origin = 'https://' + req.headers.host;
  const path = u.pathname;
  const secret = process.env.EDGE_SECRET;
  if (!secret) return res.status(503).end();
  if (
    path === '/internal/cleanup' &&
    (!process.env.CRON_SECRET || req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET)
  )
    return res.status(403).end();
  if (path.startsWith('/internal') && path !== '/internal/cleanup') return res.status(404).end();
  if (path.startsWith('//') || path.includes('..') || path === '/app.html') return res.status(404).end();
  if (!['GET', 'HEAD', 'PUT', 'POST', 'DELETE'].includes(req.method)) return res.status(405).end();
  const headers = {
    'x-admin-key': process.env.ADMIN_KEY || '',
    'x-pub': process.env.VAPID_PUBLIC || '',
    'x-priv': process.env.VAPID_PRIVATE || '',
    'x-site': origin,
    'x-route': path + u.search,
    'x-edge-secret': secret,
    'x-owner': req.headers.authorization || '',
    'x-client': (req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || '').split(',')[0],
    'x-kakao': process.env.KAKAO_JS_KEY || '',
    'x-who': encodeURIComponent([process.env.OPERATOR || '', process.env.CONTACT || '', process.env.DB_REGION || ''].join('\n')),
    // 로그인 쿠키만 골라서 넘김
    'x-ml-cookie': (req.headers.cookie || '')
      .split(';')
      .filter(c => /^\s*ml_/.test(c))
      .join(';')
      .slice(0, 4000),
  };
  if (req.headers.origin) headers['x-browser-origin'] = req.headers.origin;
  let body;
  if (!['GET', 'HEAD'].includes(req.method)) {
    const chunks = [];
    let n = 0;
    for await (const chunk of req) {
      n += chunk.length;
      if (n > 3900000) return res.status(413).end();
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks);
  }
  const r = await fetch('https://xpqjjfcyiirospxzykqd.supabase.co/functions/v1/myliminal', {
    method: req.method === 'HEAD' ? 'GET' : req.method,
    headers,
    body,
    signal: AbortSignal.timeout(26000),
  });
  if (path.startsWith('/og/') && r.status === 404) {
    res.setHeader('location', '/og.jpg');
    return res.status(302).end();
  }
  for (const k of ['cache-control', 'referrer-policy', 'x-content-type-options', 'content-security-policy', 'content-type'])
    if (r.headers.has(k)) res.setHeader(k, r.headers.get(k));
  const cookies = r.headers.has('x-ml-set') ? JSON.parse(decodeURIComponent(r.headers.get('x-ml-set'))) : r.headers.getSetCookie();
  if (cookies.length) res.setHeader('set-cookie', cookies);
  if (!path.startsWith('/api/') && !path.startsWith('/og/') && !path.includes('.') && (r.ok || r.status === 404)) {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.setHeader('content-security-policy', CSP);
    if (r.headers.get('content-type')?.includes('text/html') && req.method === 'GET') {
      const html = await r.text();
      const page = currentPage(html);
      if (page !== html && path === '/' && r.ok) res.setHeader('Vercel-CDN-Cache-Control', 'max-age=300');
      res.statusCode = r.status;
      return res.end(page);
    }
    if (path === '/' && r.ok) res.setHeader('Vercel-CDN-Cache-Control', 'max-age=300');
  }
  if (path === '/sitemap.xml') res.setHeader('content-type', 'application/xml; charset=utf-8');
  if (path === '/robots.txt') res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.statusCode = r.status;
  res.end(req.method === 'HEAD' ? undefined : Buffer.from(await r.arrayBuffer()));
}
