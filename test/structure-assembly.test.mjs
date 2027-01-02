import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const src = p => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const extract = (p, a, b) => {
  const s = src(p);
  return s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
};
function runtime() {
  const init = `
 const {sin,cos,abs,hypot,PI}=Math,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),wrapA=a=>Math.atan2(sin(a),cos(a)),lerp=(a,b,t)=>a+(b-a)*t;
 const Space={ground:'water'}, Hland=()=>0,cloudH=()=>2,H=()=>0,landAt=()=>Space.ground==='water'?-.46:0;
 const isStruct=p=>!!STRUCT[p.type], structGeo=p=>p._geo&&p._key===key(p)?p._geo:(p._key=key(p),p._geo=structCollisionGeometry(p)),key=p=>JSON.stringify([p.type,p.meta,p._assemblyY!==undefined]);
 const toWorld=(p,a,b)=>[p.x+cos(p.yaw)*a+sin(p.yaw)*b,p.z-sin(p.yaw)*a+cos(p.yaw)*b];
 const document={title:'test'},location={pathname:'/'},PropTypes=new Map(),hashI=()=>0,wallFree=()=>{},shadowC=[0,0],Trail={list:[]},
 themeTerrain=()=>{},setSpace=o=>{Space.ground=o.g},COV0=0,trailRedraw=()=>{},trailDump=()=>[],spaceDump=()=>[{id:'space',m:{g:Space.ground}}],trailLoad=()=>{},
 Edit={sel:null},buildChips=()=>{},Hist={},ridersOf=()=>[],ride=()=>{},performance={now:()=>0};
 let HY=0,bakedOff=[99,99];
 function registerProp(d){PropTypes.set(d.id,d);}
 function structPick(){}function structThumb(){}function setBuild(){}
 `;
  const store = extract('props/store.js', 'const ZONE =', '// 처음 열었을 때의 배치.');
  return vm.runInNewContext(
    init +
      src('structures/rules.js') +
      extract('structures/build.js', 'const sMeta =', 'const Build =') +
      extract('space/space.js', 'function structCollisionGeometry(p)', 'function structGeo(p)') +
      extract('space/space.js', 'const INF_N =', '// ---------- 고르기') +
      store +
      src('structures/assembly.js') +
      src('structures/walk.js') +
      extract('world/streaming.js', 'function floorAt(', 'function* plantJob') +
      ';({Props,Space,assemblyCandidate,assemblyPose,assemblyCommit,assemblyParent,assemblyPorts,toWorld,floorAt,sweepStructureWalk,inZone,structPenetrations,structGeo,assemblySolidOverlap,assemblyDetach,assemblyClash,assemblyGroundPose})',
    { crypto: globalThis.crypto, console },
  );
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, [a, b].join(' != '));
function aligned(R, p, q) {
  const [, i, j] = p.meta.joint,
    a = R.assemblyPorts(p)[i],
    b = R.assemblyPorts(q)[j],
    A = R.toWorld(p, a[0], a[1]),
    B = R.toWorld(q, b[0], b[1]);
  close(A[0], B[0]);
  close(A[1], B[1]);
  close(p.y + a[5], q.y + b[5]);
}
test('arbitrary rotation, upper stair floor, joint movement, resize, save and restore', () => {
  const R = runtime(),
    { Props: P } = R,
    st = P.add('stair', 0, -6, { yaw: 0 }),
    h = P.add('hall', 0, -20, { yaw: Math.PI / 2, meta: { n: 1 } });
  const pose = R.assemblyPose(h, 0, st, 1),
    c = R.assemblyCandidate(h, pose.x, pose.z, h.yaw);
  assert.ok(c);
  assert.equal(c.target, st);
  h._snap = c;
  P.update(h, { x: c.pose.x, z: c.pose.z, yaw: c.pose.yaw });
  R.assemblyCommit(h);
  aligned(R, h, st);
  assert.ok(h.y > 1.8);
  close(R.floorAt(h.x, h.z, h.y), h.y);
  P.update(st, { x: 3, z: -5, yaw: 0.73, meta: { n: 2 } });
  aligned(R, h, st);
  const sid = h.meta.sid,
    pid = st.meta.sid,
    saved = JSON.parse(JSON.stringify(P.dump()));
  P.load(saved);
  const H = P.list.find(p => p.meta.sid === sid),
    S = P.list.find(p => p.meta.sid === pid);
  aligned(R, H, S);
  assert.equal(R.assemblyParent(H), S);
  P.remove(S);
  assert.ok(!H.meta.joint);
  close(H.y, H._groundY);
});
test('swept walk climbs every stair, blocks thin walls and rejects deeper existing penetration', () => {
  const R = runtime(),
    P = R.Props,
    st = P.add('stair', 0, 0, { yaw: 0 });
  const start = st._hl - 0.05,
    end = -st._hl + 0.1,
    move = R.sweepStructureWalk(0, start, 0, end, 0.17, false);
  assert.ok(move.z < end + 0.15 && move.y > 1.8, JSON.stringify(move));
  P.clear();
  R.Space.ground = 'meadow';
  const room = P.add('room', 0, 0, { yaw: 0 }),
    wallx = -room.meta.w - 0.19;
  const a = R.sweepStructureWalk(wallx + 0.3, 0, wallx - 0.9, 0, 0, false);
  assert.ok(a.x > wallx, JSON.stringify(a));
  const b = R.sweepStructureWalk(0, 0, -6, 0, 0, false);
  assert.ok(b.x > wallx, JSON.stringify(b));
  const c = R.sweepStructureWalk(wallx + 0.3, 0, 0, 0, 0, false);
  assert.ok(c.x > -0.5, JSON.stringify(c));
});
test('square zone corners are accessible, port occupancy blocks duplicate joints and cycles are removed', () => {
  const R = runtime(),
    P = R.Props;
  assert.ok(R.inZone(25, 13));
  assert.ok(!R.inZone(27, 13));
  const a = P.add('hall', 0, -5, { meta: { n: 1 } }),
    b = P.add('hall', 0, -15, { meta: { n: 1 } }),
    c = P.add('hall', 0, -20, { meta: { n: 1 } });
  P.update(b, { meta: { joint: [a.meta.sid, 0, 1] } });
  assert.ok(b.meta.joint);
  P.update(c, { meta: { joint: [a.meta.sid, 0, 1] } });
  assert.equal([b, c].filter(p => p.meta.joint).length, 1);
  P.update(a, { meta: { joint: [b.meta.sid, 1, 0] } });
  assert.ok(!a.meta.joint || !b.meta.joint);
});

test('two stair flights connect to room doorway with a walkable elevated threshold', () => {
  const R = runtime(),
    P = R.Props,
    st = P.add('stair', 0, 0, { yaw: 0, meta: { n: 2 } }),
    room = P.add('room', 0, -22, { yaw: 0 });
  const pose = R.assemblyPose(room, 0, st, 1);
  assert.ok(!R.assemblyClash(room, pose, room, P.list));
  P.update(room, { meta: { joint: [st.meta.sid, 0, 1] } });
  aligned(R, room, st);
  const start = st._hl - 0.05,
    end = -st._hl - 1.1,
    move = R.sweepStructureWalk(0, start, 0, end, 0.17, false);
  assert.ok(move.z < end + 0.15, JSON.stringify(move));
  close(move.y, room.y);
});
test('prevent positive volume clashes, allow separated vertical levels and exact port contact', () => {
  const R = runtime(),
    P = R.Props,
    a = P.add('hall', 0, -5, { meta: { n: 1 } }),
    b = P.add('hall', 0, -20, { meta: { n: 1 } });
  assert.ok(R.assemblyClash(b, { x: a.x, z: a.z, yaw: a.yaw, y: a.y }, b, P.list));
  assert.ok(!R.assemblyClash(b, { x: a.x, z: a.z, yaw: a.yaw, y: a.y + 5 }, b, P.list));
  assert.ok(!R.assemblyClash(b, R.assemblyPose(b, 0, a, 1), b, P.list));
});
