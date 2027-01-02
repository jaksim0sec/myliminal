// Both production Postgres and local D1 support the same atomic slot insertion.
import { cut, line, fail, json, limit, newId, okName, readBody, sha, same } from './util.js';
import { tokens, check } from './session.js';
export const MAIN_WORLD = '@main';
export const LOCK_CAPACITY = 96;
export const MAIN_FIXTURES = 18;
const fixtureOK = id => /^[a-f0-9]{24}$/.test(id);
const isOfficialFixture = id => /^plaza-(0[1-9]|1[0-8])$/.test(id);
const deviceOK = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
const shapes = ['heart','square','round','vintage','ribbon'];
const event = '2027';
const clean = row => ({id:row.id,slot:row.slot,shape:row.shape,color:row.color,visible:!!row.visible,engraving:row.visible ? row.engraving : '',at:row.at});
async function isOwner(req, env, row) {
  if (!row) return false;
  const k = (req.headers.get('authorization') || '').replace(/^Bearer /,'').replace(/[^0-9A-Z]/g,'');
  if (k.length === 12 && same(await sha(row.name + ':' + k), row.keyhash)) return true;
  if(req.headers.get('origin')!==new URL(req.url).origin)return false;
  const t = tokens(req)[row.name];
  return !!(t && await check(env,t,'s',row));
}
export async function wishAPI(req,env,url,seg,ip) {
  const db=env.DB, method=req.method, world=seg[1], fixture=seg[2], act=seg[3], id=seg[4];
  const official=world===MAIN_WORLD;
  if (!official && !okName(world||'')) return fail('bad',400);
  let row=null, valid=[];
  if (!official) {
    row=await db.prepare('SELECT name,keyhash,body FROM worlds WHERE name=?').bind(world).first();
    if (!row) return fail('not found',404);
    valid=(JSON.parse(row.body).props||[]).filter(p=>p.id==='wish-rail'&&fixtureOK(p.m?.fid)).map(p=>p.m.fid);
  }
  const validFixture=f=>official?isOfficialFixture(f):valid.includes(f);
  if (!fixture && method==='GET') {
    const r=await db.prepare('SELECT fixture,COUNT(*) n FROM wish_locks WHERE world=? GROUP BY fixture').bind(world).all();
    const fixtures=r.results.filter(q=>validFixture(q.fixture));
    return json({fixtures,total:fixtures.reduce((n,q)=>n+q.n,0),capacity:LOCK_CAPACITY});
  }
  if (!fixture || !validFixture(fixture)) return fail('fixture',404);
  if (!act && method==='GET') {
    const r=await db.prepare('SELECT id,slot,shape,color,visible,engraving,at FROM wish_locks WHERE world=? AND fixture=? ORDER BY slot').bind(world,fixture).all();
    return json({locks:r.results.map(clean),total:r.results.length,capacity:LOCK_CAPACITY});
  }
  if (!act && method==='POST') {
    const b=await readBody(req,4000);
    if (!b || !deviceOK(b.device) || !deviceOK(b.request) || !shapes.includes(b.shape) || !Number.isInteger(b.color) || b.color<0 || b.color>9 || !Number.isInteger(b.slot) || b.slot<0 || b.slot>=LOCK_CAPACITY) return fail('bad',400);
    const author=await sha([env.SALT||'',world,b.device].join('|'));
    const existing=()=>db.prepare('SELECT id,slot,shape,color,visible,engraving,at FROM wish_locks WHERE world=? AND fixture=? AND author=? AND request_id=?').bind(world,fixture,author,b.request).first();
    let old=await existing();
    if(old) return json({lock:clean(old)});
    if (!await limit(env,'wish',ip,3600,30) || !await limit(env,'wish-device',author,86400,8)) return fail('limit',429);
    const wish=cut(b.wish,140).trim(), engraving=line(b.engraving,18).trim();
    if (!wish && !engraving) return fail('empty',400);
    const r=await db.prepare('INSERT INTO wish_locks(id,world,fixture,slot,event,shape,color,engraving,wish,visible,author,request_id,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id,slot,shape,color,visible,engraving,at')
      .bind(newId(),world,fixture,b.slot,event,b.shape,b.color,engraving,wish,b.visible===true?1:0,author,b.request,Date.now()).first();
    if(r) return json({lock:clean(r)});
    old=await existing();
    return old?json({lock:clean(old)}):fail('occupied',409);
  }
  if (!id || !/^[a-f0-9]{20}$/.test(id)) return fail('bad',400);
  const lock=await db.prepare('SELECT * FROM wish_locks WHERE world=? AND fixture=? AND id=?').bind(world,fixture,id).first();
  if(!lock) return fail('not found',404);
  if (act==='read' && method==='POST') {
    const b=await readBody(req,256);
    const mine=deviceOK(b?.device)&&same(await sha([env.SALT||'',world,b.device].join('|')),lock.author);
    return json({...clean(lock),wish:lock.visible||mine?lock.wish:'',engraving:lock.visible||mine?lock.engraving:'',mine:!!mine});
  }
  if(act==='report' && method==='POST') {
    if(!lock.visible) return fail('private',403);
    if(!await limit(env,'wish-report',ip,86400,15)) return fail('limit',429);
    await db.prepare('INSERT INTO wish_reports(lock_id,who,at) VALUES(?,?,?) ON CONFLICT(lock_id,who) DO NOTHING').bind(id,await sha(ip+(env.SALT||'')),Date.now()).run();
    // Automatically hide repeatedly reported text, retain the physical lock.
    const n=await db.prepare('SELECT COUNT(*) n FROM wish_reports WHERE lock_id=?').bind(id).first();
    if(n.n>=3) await db.prepare('UPDATE wish_locks SET visible=0 WHERE id=?').bind(id).run();
    return json({ok:true});
  }
  if(act==='remove' && method==='POST') {
    const b=await readBody(req,256);
    const mine=deviceOK(b?.device)&&same(await sha([env.SALT||'',world,b.device].join('|')),lock.author);
    const admin=env.ADMIN_KEY && same(await sha((req.headers.get('authorization')||'').replace(/^Bearer /,'')),await sha(env.ADMIN_KEY));
    if(!mine && !admin && !await isOwner(req,env,row)) return fail('key',401);
    await db.batch([db.prepare('DELETE FROM wish_reports WHERE lock_id=?').bind(id),db.prepare('DELETE FROM wish_locks WHERE id=?').bind(id)]);
    return json({ok:true});
  }
  return fail('not found',404);
}
export async function discoverAPI(req,env) {
  if(req.method!=='GET')return fail('method',405);
  const r=await env.DB.prepare('SELECT name,title,descr,cover,visits FROM worlds WHERE discover=1 AND at>0 ORDER BY at DESC LIMIT 48').all();
  return json({spaces:r.results.map(w=>({name:w.name,title:w.title||w.name,desc:w.descr,cover:w.cover,visits:w.visits}))});
}
