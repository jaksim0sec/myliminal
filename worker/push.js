import { enc } from './util.js';

const b64u = b =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
// ---------- 알림: 내용 없이 "왔다"는 신호만 보냄. 편지 내용은 푸시 회사를 거치지 않음 ----------
export async function vapid(env, aud, now = Date.now()) {
  const pub = Uint8Array.from(atob(env.VAPID_PUBLIC.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: env.VAPID_PRIVATE },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const part = o => b64u(enc.encode(JSON.stringify(o))),
    head =
      part({ typ: 'JWT', alg: 'ES256' }) +
      '.' +
      part({ aud, exp: Math.floor(now / 1000) + 43200, sub: env.VAPID_SUBJECT || 'mailto:admin@example.com' });
  return `vapid t=${head}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head)))}, k=${env.VAPID_PUBLIC}`;
}
export async function ring(env, name) {
  if (!env.VAPID_PRIVATE || !env.VAPID_PUBLIC) return;
  const r = await env.DB.prepare('SELECT endpoint FROM pushes WHERE world=? ORDER BY at DESC LIMIT 5').bind(name).all();
  await Promise.all(
    r.results.map(async ({ endpoint }) => {
      try {
        const q = await fetch(endpoint, {
          method: 'POST',
          headers: {
            authorization: await vapid(env, new URL(endpoint).origin),
            ttl: '86400',
            urgency: 'normal',
            topic: 'letter',
            'content-length': '0',
          },
        });
        if (q.status === 404 || q.status === 410)
          await env.DB.prepare('DELETE FROM pushes WHERE endpoint=?').bind(endpoint).run();
      } catch (e) {
        console.warn('push', e.message);
      }
    }),
  );
}
