import { enc, esc, okName } from './util.js';

// 화면이 부를 수 있는 곳을 정해 둠. 그림은 애플 앨범 사진만 바깥에서 받음 (아무 주소나 넣어 손님을 엿보지 못하게)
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

export async function page(req, env, url) {
  let name = '';
  try {
    name = decodeURIComponent(url.pathname.slice(1).split('/')[0]).toLowerCase();
  } catch {}
  const official=url.pathname==='/world/main';
  if(official) name='@main';
  const row =
    !official && name && okName(name)
      ? await env.DB.prepare('SELECT name,title,descr,cover,listed,at,body FROM worlds WHERE name=?').bind(name).first()
      : null;
  const app = env.APP_NAME || '내 공간',
    self = url.origin + (official ? '/world/main' : '/'+encodeURIComponent(name));
  const title = official?'새해의 언덕 · MyLiminal':row ? row.title || row.name : app + ' | 나만의 3D 공간 꾸미기';
  const desc = official?'새해 소원을 자물쇠에 담아 걸어요. 우리 모두의 공간.':row
    ? row.descr || '들어와서 천천히 둘러보세요'
    : '사진과 좋아하는 노래로 나만의 3D 들판을 꾸며 보세요. 친구에게 링크를 보내고 공간에서 편지를 받아 보세요.';
  const img = row && row.cover ? `${url.origin}/og/${encodeURIComponent(name)}.jpg?v=${esc(row.cover)}` : url.origin + '/og.jpg';
  const index = official || (row ? !!row.listed : !name),
    link = name ? self : url.origin + '/';
  const ld = index
    ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': row ? 'CreativeWork' : 'WebApplication', inLanguage: 'ko', ...(row ? {} : { applicationCategory: 'EntertainmentApplication', operatingSystem: 'Web' }), name: title, description: desc, url: link, image: img, dateModified: row ? new Date(row.at).toISOString() : undefined }).replace(/</g, '\\u003c')}</script>`
    : '';
  const meta =
    `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(link)}"><meta name="robots" content="${index ? 'index,follow,max-image-preview:large' : 'noindex'}">` +
    `<meta property="og:type" content="${row ? 'profile' : 'website'}"><meta property="og:site_name" content="${esc(app)}"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="${esc(link)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="800"><meta property="og:image:height" content="420"><meta property="og:image:alt" content="${esc(title)}">` +
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">` +
    `<link rel="icon" href="/icon-192.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"><meta name="w" content="${esc(name)}">${env.KAKAO_JS_KEY ? `<meta name="kk" content="${esc(env.KAKAO_JS_KEY)}">` : ''}${ld}`;
  const opening = row && /^[a-z0-9]{4,24}$/.test(row.cover) ? '/og/'+encodeURIComponent(name)+'.jpg?v='+row.cover : '/field.jpg';
  const src = new Uint8Array(await (await env.ASSETS.fetch(new Request(url.origin + '/app.html'))).arrayBuffer());
  // 여는 화면에 이름과 그 공간의 시간대를 미리 넣어 둠
  const body = swap(
    swap(src, 'META', meta+'<link rel="preload" as="image" href="'+opening+'"><style>#load{--opening:url("'+opening+'")}</style>'),
    'LOAD',
    `<b ${!name?'data-root ':''}data-h="${row ? daypart(row.body) : ''}">${official||row ? esc(title) : name ? '' : esc(app)}</b>`,
  );
  return new Response(body, {
    status: name && !row && !official ? 404 : 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'content-security-policy': CSP,
    },
  });
}
function swap(src, tag, text) {
  const i = find(src, `<!--${tag}-->`),
    j = find(src, `<!--/${tag}-->`) + tag.length + 8,
    mid = enc.encode(text),
    out = new Uint8Array(src.length - (j - i) + mid.length);
  out.set(src.subarray(0, i));
  out.set(mid, i);
  out.set(src.subarray(j), i + mid.length);
  return out;
}
function daypart(body) {
  try {
    const { tz, env } = JSON.parse(body),
      h =
        env && env.hour >= 0
          ? env.hour
          : +new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'Asia/Seoul', hour: '2-digit', hourCycle: 'h23' }).format();
    return h >= 6 && h < 17 ? 'day' : h >= 5 && h < 20 ? 'dusk' : 'night';
  } catch {
    return '';
  }
}
function find(b, t) {
  const k = enc.encode(t);
  a: for (let i = 0; i < b.length - k.length; i++) {
    for (let q = 0; q < k.length; q++) if (b[i + q] !== k[q]) continue a;
    return i;
  }
  return 0;
}
export async function sitemap(env, url) {
  const r = await env.DB.prepare('SELECT name,at FROM worlds WHERE listed=1 ORDER BY at DESC LIMIT 5000').all();
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url.origin}/</loc></url><url><loc>${url.origin}/help</loc></url><url><loc>${url.origin}/world/main</loc></url>${r.results.map(w => `<url><loc>${esc(url.origin + '/' + encodeURIComponent(w.name))}</loc><lastmod>${new Date(w.at).toISOString()}</lastmod></url>`).join('')}</urlset>`,
    { headers: { 'content-type': 'application/xml' } },
  );
}
export const picture = (d, age) =>
  new Response(d.data instanceof ArrayBuffer ? d.data : new Uint8Array(d.data), {
    headers: {
      'content-type': d.type,
      // s-maxage: Vercel이 하루 동안 대신 내줘서, 같은 사진을 볼 때마다 DB에서 꺼내지 않음
      'cache-control': `public, max-age=${age}, s-maxage=86400`,
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  });
export async function og(req, env, url) {
  const n = decodeURIComponent(url.pathname.slice(4)).replace(/\.jpg$/, '');
  const d = okName(n)
    ? await env.DB.prepare('SELECT p.type,p.data FROM worlds w JOIN pics p ON p.world=w.name AND p.id=w.cover WHERE w.name=?')
        .bind(n)
        .first()
    : null;
  return d ? picture(d, 86400) : env.ASSETS.fetch(new Request(url.origin + '/og.jpg'));
}
