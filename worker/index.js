// Cloudflare Worker + D1
//   /              첫 화면 (아직 주소가 없는 사람)
//   /name          그 공간. 링크 미리보기용 제목·소개·사진을 HTML에 심어서 보냄
//   /og/name.jpg   링크 미리보기 사진
//   /a/...         이름에 지문이 붙은 파일 (평생 기억해도 됨)
//   /api/...       api.js
import { help, privacy } from './help.js';
import { api } from './api.js';
import { page, og, sitemap } from './page.js';
import { json } from './util.js';

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url),
      p = url.pathname;
    try {
      if (p === '/help') return help(url);
      if (p === '/privacy') return privacy(url, env);
      if (p.startsWith('/api/')) return await api(req, env, ctx, url);
      if (p.startsWith('/og/')) return await og(req, env, url);
      if (p === '/robots.txt') return new Response(`User-agent: *\nDisallow: /api/\nSitemap: ${url.origin}/sitemap.xml\n`);
      if (p === '/sitemap.xml') return await sitemap(env, url);
      if (p.startsWith('/a/') || (/^\/[^/]+\.[a-z0-9]+$/i.test(p) && p !== '/app.html')) {
        const r = await env.ASSETS.fetch(req);
        if (!r.ok || !p.startsWith('/a/')) return r;
        const q = new Response(r.body, r);
        q.headers.set('cache-control', 'public, max-age=31536000, immutable');
        return q;
      }
      return await page(req, env, url);
    } catch (e) {
      console.error(e && e.stack);
      return json({ error: 'server' }, 500);
    }
  },
  // 하루 한 번(wrangler.toml의 crons) 지난 기록 정리
  async scheduled(_, env) {
    const now = Date.now(),
      s = Math.floor(now / 1000);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM hits WHERE until<?').bind(s),
      env.DB.prepare('DELETE FROM here WHERE until<?').bind(now),
      env.DB.prepare('DELETE FROM pics WHERE world NOT IN (SELECT name FROM worlds)'),
      env.DB.prepare('DELETE FROM worlds WHERE at=0 AND made<?').bind(now - 7 * 864e5),
      env.DB.prepare("DELETE FROM wish_locks WHERE world<>'@main' AND world NOT IN (SELECT name FROM worlds)"),
      env.DB.prepare('DELETE FROM wish_reports WHERE lock_id NOT IN (SELECT id FROM wish_locks)'), // 만들기만 하고 한 번도 저장 안 된 주소
    ]);
  },
};
