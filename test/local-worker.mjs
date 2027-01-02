// In-process adapter for deterministic integration tests; no external database or network.
// Production and Wrangler API tests remain separate.
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../worker/index.js';
export function localWorker(){
  const db=new DatabaseSync(':memory:');
  for(const f of fs.readdirSync('migrations').sort())db.exec(fs.readFileSync('migrations/'+f,'utf8'));
  const pending=[];
  function prepare(sql){
    const st=db.prepare(sql);let args=[];
    const q={bind(...a){args=a;return q;},async run(){
      if(st.columns().length){const results=st.all(...args);return {results,meta:{changes:results.length}};}
      const r=st.run(...args);return {results:[],meta:{changes:r.changes}};
    },async first(){return (await q.run()).results[0]||null;},all(){return q.run();}};
    return q;
  }
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
  const asset=async req=>{
    const file=path.resolve('public','.'+new URL(req.url).pathname);
    if(!file.startsWith(path.resolve('public')+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return new Response(null,{status:404});
    return new Response(fs.readFileSync(file),{headers:{'content-type':types[path.extname(file)]||'application/octet-stream'}});
  };
  const env={SALT:'test-local-secret',ADMIN_KEY:'test-admin-key-long',APP_NAME:'MyLiminal',DB:{prepare,async batch(qs){db.exec('BEGIN');try{const out=[];for(const q of qs)out.push(await q.run());db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}},ASSETS:{fetch:asset}};
  const origin='https://myliminal.test';
  async function handle(req){const r=await worker.fetch(req,env,{waitUntil:p=>pending.push(p)});await Promise.allSettled(pending.splice(0));return r;}
  return {origin,handle,env,db,async route(page){
    await page.context().route(origin+'/**',async route=>{
      const q=route.request(), method=q.method(), data=q.postDataBuffer();
      try {const req=new Request(q.url(),{method,headers:await q.allHeaders(),body:!['GET','HEAD'].includes(method)&&data?data:undefined});const r=await handle(req);
      await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});}
      catch(e){console.error('route',q.url(),e);await route.abort();}
    });
  }};
}
