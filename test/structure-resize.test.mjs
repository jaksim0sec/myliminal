import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/structures/resize.js',import.meta.url),'utf8');
const {resizePlaneHit,resizeStructurePatch}=vm.runInNewContext(source+';({resizePlaneHit,resizeStructurePatch})');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const local=(a,x,z)=>[Math.cos(a)*x+Math.sin(a)*z,-Math.sin(a)*x+Math.cos(a)*z];
const snap=(type,sx,sz,yaw)=>({o:{x:3,z:-7,yaw},hit:[11,-8],W:2.83,L:type==='room'?4.275:7.72,per:7.72,n:2,sx,sz});
function verify(a,type,u,v){
  const [dx,dz]=local(a.o.yaw,u,v);
  const q=resizeStructurePatch(a,[a.hit[0]+dx,a.hit[1]+dz],type);
  assert.ok(q);
  const W=q.meta.w??a.W,L=q.meta.l!==undefined?q.meta.l/2:q.meta.n!==undefined?q.meta.n*a.per/2:a.L;
  const before=local(a.o.yaw,-a.sx*a.W,-a.sz*a.L),after=local(a.o.yaw,-a.sx*W,-a.sz*L);
  close(a.o.x+before[0],q.x+after[0]);close(a.o.z+before[1],q.z+after[1]);
  return q;
}
test('same pointer has zero movement, even non-grid dimensions',()=>{
 for(const type of ['room','hall','stair'])for(const [sx,sz] of [[1,0],[-1,0],[0,1],[0,-1]])for(const yaw of [0,.3,Math.PI/2,2.6]){
   const a=snap(type,sx,sz,yaw),q=verify(a,type,0,0);
   close(q.x,a.o.x);close(q.z,a.o.z);
   if(sx)close(q.meta.w,a.W);else if(type==='room')close(q.meta.l,a.L*2);else assert.equal(q.meta.n,a.n);
 }
});
test('all four handles keep the far edge fixed across rotations, min/max and direction changes',()=>{
 for(const type of ['room','hall','stair'])for(const [sx,sz] of [[1,0],[-1,0],[0,1],[0,-1]])
  for(const yaw of [0,.4,1.57,3.14])for(const d of [-100,-12,-2,-.04,0,.04,2,12,100]){
   const a=snap(type,sx,sz,yaw),q=verify(a,type,d*sx+2*sz,d*sz+2*sx);
   assert.ok([q.x,q.z,...Object.values(q.meta)].every(Number.isFinite));
  }
});
test('plane matches elevated handles, rejects parallel/backward/NaN rays',()=>{
 const a=resizePlaneHit({o:[2,12,-5],d:[.2,-.5,.1]},4);
 close(a[0],5.2);close(a[1],-3.4);
 assert.equal(resizePlaneHit({o:[2,12,-5],d:[.2,0,.1]},4),null);
 assert.equal(resizePlaneHit({o:[2,12,-5],d:[.2,.5,.1]},4),null);
 assert.equal(resizePlaneHit({o:[2,12,-5],d:[NaN,-.5,.1]},4),null);
 assert.equal(resizeStructurePatch(snap('room',1,0,0),[NaN,0],'room'),null);
});
test('structure and scaled prop transforms have distinct names',()=>{
 const a=readFileSync(new URL('../src/space/space.js',import.meta.url),'utf8'),b=readFileSync(new URL('../src/props/models-cafe.js',import.meta.url),'utf8');
 assert.match(a,/function toLocal\(/);assert.doesNotMatch(b,/function toLocal\(/);assert.match(b,/function propToLocal\(/);
});
