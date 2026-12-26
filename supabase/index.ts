import postgres from 'npm:postgres@3.4.7';
import worker from './worker/index.js';
import { sha, same } from './worker/util.js';
import { html, secretHash } from './generated.js';
const pg = postgres(Deno.env.get('SUPABASE_DB_URL')!, {
  prepare: false,
  max: 2,
  idle_timeout: 15,
  connect_timeout: 7,
  types: { bigint: { to: 20, from: [20], serialize: String, parse: Number } },
});
const conflict = {
  reports: '(world,who) do update set why=excluded.why,at=excluded.at',
  pushes: '(endpoint) do update set world=excluded.world,at=excluded.at',
  pics: '(world,id) do update set type=excluded.type,data=excluded.data,at=excluded.at',
};
function prepare(src) {
  let i = 0;
  const table = src.match(/^INSERT OR REPLACE INTO (\w+)/)?.[1];
  let sql = src
    .replace('INSERT OR REPLACE', 'INSERT')
    .replace('GROUP_CONCAT(why, " / ")', "string_agg(why, ' / ')")
    .replace('SET n=n+1', 'SET n=hits.n+1')
    .replace(/\?/g, () => '$' + ++i);
  if (table) sql += ' ON CONFLICT ' + conflict[table];
  return {
    sql,
    args: [],
    bind(...a) {
      this.args = a;
      return this;
    },
    async run() {
      return (await batch([this]))[0];
    },
    async first() {
      return (await this.run()).results[0];
    },
    all() {
      return this.run();
    },
  };
}
function batch(qs) {
  return pg.begin(async tx => {
    await tx.unsafe('set local search_path=myliminal,pg_catalog');
    const out = [];
    for (const q of qs) {
      const rows = await tx.unsafe(q.sql, q.args);
      out.push({ results: rows, meta: { changes: rows.count } });
    }
    return out;
  });
}
const ctx = { waitUntil: p => EdgeRuntime.waitUntil(p) };
Deno.serve(async req => {
  const h = req.headers;
  if (!same(await sha(h.get('x-edge-secret') || ''), secretHash)) return new Response(null, { status: 403 });
  try {
    const path = h.get('x-route') || '/';
    const origin = h.get('x-site');
    const headers = new Headers({
      'cf-connecting-ip': h.get('x-client') || 'unknown',
      authorization: h.get('x-owner') || '',
      'content-type': 'application/json',
    });
    if (h.has('x-ml-cookie')) headers.set('x-ml-cookie', h.get('x-ml-cookie'));
    if (h.has('x-browser-origin')) headers.set('origin', h.get('x-browser-origin'));
    const input = new Request(origin + path, { method: req.method, headers, body: req.body });
    const [OPERATOR, CONTACT, DB_REGION] = decodeURIComponent(h.get('x-who') || '').split('\n');
    const env = {
      OPERATOR,
      CONTACT,
      DB_REGION,
      DB: { prepare, batch },
      SALT: h.get('x-edge-secret'),
      ADMIN_KEY: h.get('x-admin-key'),
      VAPID_PUBLIC: h.get('x-pub'),
      VAPID_PRIVATE: h.get('x-priv'),
      VAPID_SUBJECT: origin + '/',
      APP_NAME: 'MyLiminal',
      KAKAO_JS_KEY: h.get('x-kakao') || '',
      ASSETS: {
        fetch: r => (new URL(r.url).pathname === '/app.html' ? new Response(html) : new Response(null, { status: 404 })),
      },
    };

    if (path === '/internal/cleanup') {
      await worker.scheduled(null, env);
      return new Response('ok');
    }
    const r = await worker.fetch(input, env, ctx),
      set = r.headers.getSetCookie();
    if (!set.length) return r;
    // 중간에서 쿠키 머리말이 사라져도 닿도록 따로도 실어 보냄
    const q = new Response(r.body, r);
    q.headers.set('x-ml-set', encodeURIComponent(JSON.stringify(set)));
    return q;
  } catch (e) {
    console.error(e.code, e.name);
    return Response.json({ error: 'unavailable', code: e.code }, { status: 503 });
  }
});
