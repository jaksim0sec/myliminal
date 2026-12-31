import assert from 'node:assert/strict';
import {test} from 'node:test';
import {localWorker} from './local-worker.mjs';
const S=localWorker(), key='ABCD2345WXYZ', fixture='a'.repeat(24), dev='b'.repeat(32);
async function call(method,path,b,key0){
 const r=await S.handle(new Request(S.origin+path,{method,headers:{'content-type':'application/json','cf-connecting-ip':'127.0.0.1',...(key0?{authorization:'Bearer '+key0}:{})},body:b===undefined?undefined:JSON.stringify(b)}));
 return {status:r.status,j:await r.json().catch(()=>null)};
}
test('official route has real metadata and no fabricated locks',async()=>{
 const r=await S.handle(new Request(S.origin+'/world/main'));assert.equal(r.status,200);assert.match(await r.text(),/새해의 언덕/);
 assert.equal((await call('GET','/api/wishes/%40main')).j.total,0);
 const b={device:dev,request:'c'.repeat(32),slot:2,shape:'heart',color:1,wish:'secret',engraving:'private',visible:false};
 const path='/api/wishes/%40main/plaza-01';
 const a=await call('POST',path,b);assert.equal(a.status,200);
 const again=await call('POST',path,b);assert.equal(again.j.lock.id,a.j.lock.id);
 assert.equal((await call('POST',path,{...b,request:'d'.repeat(32)})).status,409);
 const list=await call('GET',path);assert.equal(list.j.total,1);assert.equal(list.j.locks[0].engraving,'');assert.ok(!('wish' in list.j.locks[0]));
 assert.equal((await call('POST',path+'/read/'+a.j.lock.id,{device:'e'.repeat(32)})).j.wish,'');
 assert.equal((await call('POST',path+'/read/'+a.j.lock.id,{device:dev})).j.wish,'secret');
 assert.equal((await call('POST',path+'/remove/'+a.j.lock.id,{device:'e'.repeat(32)})).status,401);
 assert.equal((await call('POST',path+'/remove/'+a.j.lock.id,{device:dev})).status,200);
 assert.equal((await call('GET','/api/wishes/%40main')).j.total,0);
});
test('personal fixture persists when moved, discovery opt-in is separate, invalid fixture denied',async()=>{
 assert.equal((await call('POST','/api/w',{name:'newspace',key,agree:true})).status,200);
 const props=[{id:'wish-rail',x:1,y:2,m:{fid:fixture}}];
 const world={props,env:{},index:true,title:'Quiet home',discover:false};
 assert.equal((await call('PUT','/api/w/newspace',world,key)).status,200);
 assert.equal((await call('GET','/api/discover')).j.spaces.length,0);
 assert.equal((await call('POST','/api/wishes/newspace/'+('f'.repeat(24)),{})).status,404);
 const p='/api/wishes/newspace/'+fixture,b={device:dev,request:'e'.repeat(32),slot:6,shape:'round',color:3,wish:'행복',visible:true};
 const lock=await call('POST',p,b);assert.equal(lock.status,200);
 assert.equal((await call('PUT','/api/w/newspace',{...world,props:[{...props[0],x:5,s:1.6}],discover:true},key)).status,200);
 assert.equal((await call('GET',p)).j.locks[0].id,lock.j.lock.id);
 assert.equal((await call('GET','/api/discover')).j.spaces[0].name,'newspace');
 assert.equal((await call('POST',p+'/read/'+lock.j.lock.id,{})).j.wish,'행복');
 assert.equal((await call('PUT','/api/w/newspace',{...world,discover:false},key)).status,200);
 assert.equal((await call('GET','/api/discover')).j.spaces.length,0);
});
