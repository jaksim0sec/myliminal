export const enc = new TextEncoder();
const RESERVED = new Set([
  'a',
  'api',
  'og',
  'admin',
  'robots',
  'sitemap',
  'static',
  'assets',
  'index',
  'app',
  'sw',
  'manifest',
  'about',
  'help',
  'login',
  'privacy',
  'terms',
]);
export const okName = n => /^[0-9a-z_-]{2,20}$/.test(n) && !RESERVED.has(n);
export const okId = s => /^[0-9a-z]{4,24}$/.test(s);
// 보이지 않는 글자를 지우고 n자까지
export const cut = (s, n) =>
  [...String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')].slice(0, n).join('');
export const line = (s, n) => cut(s, n).replace(/\n/g, ' ');
export const json = (o, status = 200, h = {}) =>
  new Response(JSON.stringify(o), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h },
  });
export const fail = (error, status) => json({ error }, status);
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const newId = () => hex(crypto.getRandomValues(new Uint8Array(10)));
export const esc = s =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// 걸린 시간으로 답을 짐작하지 못하게 끝까지 비교
export function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export async function readBody(req, max = 20_000) {
  if (+(req.headers.get('content-length') || 0) > max) return null;
  const t = await req.text();
  if (t.length > max) return null;
  try {
    const j = JSON.parse(t);
    return j && typeof j === 'object' ? j : null;
  } catch {
    return null;
  }
}
const slotKey = async (env, what, who, slot) => (await sha([what, who, slot, env.SALT || ''].join('|'))).slice(0, 32);
// 횟수 제한: (무엇, 누가, 시간 칸)마다 세어서 max를 넘으면 false
export async function limit(env, what, who, sec, max) {
  const slot = Math.floor(Date.now() / 1000 / sec);
  const r = await env.DB.prepare('INSERT INTO hits(k,n,until) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n')
    .bind(await slotKey(env, what, who, slot), (slot + 1) * sec)
    .first();
  return r.n <= max;
}
export async function tries(env, what, who, sec) {
  const r = await env.DB.prepare('SELECT n FROM hits WHERE k=?')
    .bind(await slotKey(env, what, who, Math.floor(Date.now() / 1000 / sec)))
    .first();
  return r ? r.n : 0;
}
