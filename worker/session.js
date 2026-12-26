// 이 기기의 로그인. 열쇠 대신 서버가 심는 쿠키로 주인인지 앎
//   HttpOnly라서 화면의 스크립트는 읽지 못하고, 사파리가 7일 뒤 저장소를 비워도 남음
//   DB에는 아무것도 적지 않음: 표에 열쇠 해시를 섞어 서명하므로, 열쇠를 바꾸면 모든 기기의 로그인이 풀림
//   표 = 쓰임.공간.끝나는때.아무숫자.서명   쓰임: s 로그인(1년, 쓰는 동안 늘어남) · p 다른 브라우저로 넘기기(10분, 한 번)
import { enc, hex, newId, okName, same } from './util.js';

const DAY = 86400,
  LIFE = 365 * DAY,
  RENEW = 30 * DAY,
  MAX = 8;
export const PASS = 600;
const nowS = () => Math.floor(Date.now() / 1000);
async function sign(env, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode('session|' + env.SALT), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(text)));
}
export async function mint(env, use, w, sec = LIFE) {
  if (!env.SALT) return '';
  const t = [use, w.name, nowS() + sec, newId()].join('.');
  return t + '.' + (await sign(env, t + '|' + w.keyhash));
}
// 맞으면 {exp, id}, 아니면 null
export async function check(env, token, use, w) {
  const q = String(token || '').split('.');
  if (!env.SALT || q.length !== 5 || q[0] !== use || q[1] !== w.name || !(+q[2] > nowS())) return null;
  return same(await sign(env, q.slice(0, 4).join('.') + '|' + w.keyhash), q[4]) ? { exp: +q[2], id: q[3] } : null;
}
// 이 기기가 가진 표들 {공간: 표}. 운영판은 앞단이 우리 쿠키만 골라 x-ml-cookie로 넘겨줌
export function tokens(req) {
  const o = {};
  for (const c of (req.headers.get('x-ml-cookie') || req.headers.get('cookie') || '').split(';')) {
    const m = /^\s*ml_([0-9a-z_-]{2,20})=([\w.-]{60,160})\s*$/.exec(c);
    if (m && okName(m[1])) o[m[1]] = m[2];
  }
  return o;
}
const attrs = (url, age) => `; Path=/; Max-Age=${age}; SameSite=Lax` + (url.protocol === 'https:' ? '; Secure' : '');
// 답에 로그인을 실어 보냄. ml=1은 화면이 "로그인이 있나"만 알아보는 표시 (값에 비밀 없음)
export async function login(res, env, req, url, w) {
  const t = await mint(env, 's', w);
  if (!t) return res;
  res.headers.append('set-cookie', `ml_${w.name}=${t}; HttpOnly` + attrs(url, LIFE));
  res.headers.append('set-cookie', 'ml=1' + attrs(url, LIFE));
  // 오래된 공간의 표는 치워서 쿠키가 끝없이 늘지 않게
  const old = Object.entries(tokens(req))
    .filter(([n]) => n !== w.name)
    .sort((a, b) => b[1].split('.')[2] - a[1].split('.')[2]);
  for (const [n] of old.slice(MAX - 1)) logout(res, url, n);
  return res;
}
export function logout(res, url, name) {
  res.headers.append('set-cookie', `ml_${name}=; HttpOnly` + attrs(url, 0));
  return res;
}
export const stale = s => s && s.exp - nowS() < LIFE - RENEW;
// 이 기기로 주인인 공간들. 마지막에 로그인한 순서
export async function mine(req, env) {
  const t = tokens(req),
    names = Object.keys(t).slice(0, MAX + 4);
  if (!names.length || !env.SALT) return [];
  const r = await env.DB.prepare(`SELECT name,keyhash,title FROM worlds WHERE name IN (${names.map(() => '?').join()})`)
    .bind(...names)
    .all();
  const out = [];
  for (const w of r.results) {
    const s = await check(env, t[w.name], 's', w);
    if (s) out.push({ name: w.name, title: w.title, exp: s.exp });
  }
  return out.sort((a, b) => b.exp - a.exp).map(({ name, title }) => ({ name, title }));
}
