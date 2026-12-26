// 노래 검색·인기곡. 브라우저가 애플 서버를 직접 부르면 막히는 곳이 있어서 서버가 대신 묻고 잠깐 기억해 둠
import { fail, json, limit } from './util.js';

const CHARTS = [
  'https://rss.marketingtools.apple.com/api/v2/kr/music/most-played/100/songs.json',
  'https://rss.applemarketingtools.com/api/v2/kr/music/most-played/100/songs.json',
  'https://itunes.apple.com/kr/rss/topsongs/limit=100/json',
];
const pic = u => (/^https:\/\//.test(u || '') ? u : '');
export function chartRows(j) {
  const f = (j && j.feed) || {};
  if (Array.isArray(f.results))
    return f.results.map(r => ({
      id: String(r.id || ''),
      t: r.name || '',
      a: r.artistName || '',
      art: pic(r.artworkUrl100),
      p: '',
    }));
  if (!Array.isArray(f.entry)) return [];
  return f.entry.map(r => {
    const im = r['im:image'] || [],
      link = [].concat(r.link || []).find(l => l.attributes?.rel === 'enclosure');
    return {
      id: r.id?.attributes?.['im:id'] || '',
      t: r['im:name']?.label || '',
      a: r['im:artist']?.label || '',
      art: pic(im.at(-1)?.label),
      p: pic(link?.attributes?.href),
    };
  });
}
export const searchRows = j =>
  (j.results || [])
    .filter(r => r.trackName)
    .map(r => ({
      id: String(r.trackId || ''),
      t: r.trackName,
      a: r.artistName || '',
      art: pic(r.artworkUrl100),
      p: pic(r.previewUrl),
    }));

const entries = new Map();
const memory = {
  async match(req) {
    const item = entries.get(req.url);
    if (item && item.until > Date.now()) return new Response(item.text, { headers: item.headers });
    entries.delete(req.url);
  },
  async put(req, response) {
    const text = await response.text();
    if (entries.size >= 48) entries.delete(entries.keys().next().value);
    const ttl = Number(response.headers.get('cache-control').split('max-age=')[1]);
    entries.set(req.url, { text, headers: response.headers, until: Date.now() + ttl * 1000 });
  },
};
async function cached(ctx, key, sec, make) {
  const c = globalThis.caches?.default || memory,
    req = new Request(key),
    hit = await c.match(req);
  if (hit) return hit;
  const rows = await make();
  if (!rows || !rows.length) return json({ songs: [] });
  const r = json({ songs: rows }, 200, { 'cache-control': `public, max-age=${sec}` });
  ctx.waitUntil(c.put(req, r.clone()));
  return r;
}
const get = async u => {
  const r = await fetch(u, { signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw Error(r.status);
  return r.json();
};

export async function music(req, env, ctx, url, what, ip) {
  if (req.method !== 'GET') return fail('not found', 404);
  if (what === 'chart')
    return cached(ctx, url.origin + '/api/music/chart', 21600, async () => {
      for (const u of env.MUSIC_CHART ? [env.MUSIC_CHART] : CHARTS)
        try {
          const l = chartRows(await get(u))
            .filter(s => s.t)
            .slice(0, 100);
          if (l.length) return l;
        } catch (e) {
          console.warn('chart', u, e.message);
        }
      return null;
    });
  if (what === 'search') {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
    if (!q) return json({ songs: [] });
    if (!(await limit(env, 'music', ip, 600, 120))) return fail('limit', 429);
    try {
      return await cached(ctx, url.origin + '/api/music/search?q=' + encodeURIComponent(q.toLowerCase()), 86400, async () => {
        const term = encodeURIComponent(q);
        const sources = env.MUSIC_SEARCH
          ? [env.MUSIC_SEARCH]
          : ['kr', 'us', 'jp'].map(
              c => 'https://itunes.apple.com/search?media=music&entity=song&country=' + c + '&limit=25&term=',
            );
        let available = false;
        for (const source of sources) {
          try {
            const rows = searchRows(await get(source + term));
            available = true;
            if (rows.length) return rows;
          } catch {}
        }
        if (!available) throw Error('catalog unavailable');
        return [];
      });
    } catch (e) {
      console.warn('search', e.message);
      return fail('upstream', 502);
    }
  }
  return fail('not found', 404);
}
