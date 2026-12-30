// Dependency-free regression: actual source handlers in module load order,
// with DOM and WebGL geometry allocation replaced by small test doubles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const store = read('props/store.js'),
  space = read('space/space.js'),
  plan = read('structures/plan.js'),
  cafe = read('props/models-cafe.js'),
  build = read('structures/build.js');
const context = vm.createContext({ console, performance, document: { title: 'test', getElementById: () => element() } });
function element() {
  const handlers = {};
  return {
    addEventListener: (name, fn) => (handlers[name] = fn),
    setPointerCapture() {},
    dispatchEvent(e) {
      handlers[e.type]({ ...e, stopPropagation() {}, preventDefault() {} });
    },
  };
}
const code = [
  `const {sin,cos,abs,hypot,PI}=Math, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),
    wrapA=a=>Math.atan2(sin(a),cos(a)), hashI=()=>1;
    const c={getBoundingClientRect:()=>({left:0,top:0,width:900,height:900})},
      Hist={commit(){}}, Edit={sel:null}, UI={}, B3={}, Space={ground:'meadow'},
      PropTypes=new Map(), propTouchShadow=()=>{}, wallFree=()=>{}, Trail={list:[]},
      spaceDump=()=>[], trailDump=()=>[], H=()=>0, Hland=()=>0;
    let cx,cz,cameraY,range,rangeF,look,tilt,yaw,targetYaw,zoom,FOC=2.67;
    const hdA=document.getElementById('hdA'),hdB=document.getElementById('hdB');
    const isStruct=p=>!!STRUCT[p.type], structGeo=p=>STRUCT[p.type](p.meta);
    const propDerive=p=>structDerive(p);
    function registerProp(def){PropTypes.set(def.id,def)}`,
  read('structures/rules.js'),
  between(store, 'const ZONE', 'const envDump'),
  between(store, 'const Props =', '  save() {') + '};',
  between(space, 'function structSpan', 'function cellRange'),
  between(space, 'function structDerive', 'const structs'),
  between(build, 'const sMeta', 'const Build'),
  // Module concatenation order matters: the cafe function was overwriting toLocal.
  between(cafe, 'function propToLocal', '// 끌어서 옮기기'),
  between(read('render/shadows.js'), 'function camDir', 'let bakedOff'),
  read('camera/project.js'),
  between(plan, 'const toWorld', '// ---------- 놓기'),
  between(plan, 'const hdC', 'function handleFrame'),
  `(()=>{
    // Isolate the actual handlers and geometry from unrelated frame timing.
    UI.editMode = true;
    Edit.focus = [0, -12];
    B3.on = true;
    cx = 0; cz = -12; cameraY = 0.5; range = rangeF = 35; look = tilt = 1.02; yaw = targetYaw = 0.3;
    zoom = 0.7;
    const stats = [];
    const move = (el, name, q) => el.dispatchEvent({ type: name,
      clientX: q.x, clientY: q.y, pointerId: 1, button: 0, pointerType: 'mouse', bubbles: true,
    });
    for (const type of ['room', 'hall', 'stair']) {
      const p = Props.add(type, 0, -12, { yaw: 0.61 });
      Edit.sel = p;
      for (const [el, sx, sz] of HDS) {
        const start = { x: p.x, z: p.z, yaw: p.yaw }, G = structGeo(p),
          W = G.hw, L = p._hl,
          y = p.y + (sz < 0 && type === 'stair' ? G.rise * p.meta.n : 0) + 0.3,
          q0 = toWorld(p, sx * (W + 0.7), sz * (L + 0.8)),
          delta = sx ? 1 : type === 'room' ? 2 : G.per,
          q1 = toWorld(p, sx * (W + 0.7 + delta), sz * (L + 0.8 + delta)),
          anchor0 = toWorld(p, -sx * W, -sz * L);
        const a = project([q0[0], y, q0[1]]), b = project([q1[0], y, q1[1]]);
        // Test a stationary move at a point slightly off-center of the handle.
        a.x += 4; b.x += 4;
        move(el, 'pointerdown', a);
        move(el, 'pointermove', a);
        const stationary = p.x === start.x && p.z === start.z && G.hw === structGeo(p).hw && L === p._hl;
        move(el, 'pointermove', b);
        move(el, 'pointerup', b);
        const nextW = structGeo(p).hw, nextL = p._hl, anchor1 = toWorld(p, -sx * nextW, -sz * nextL);
        stats.push({ type, sx, sz, stationary, finite: [p.x,p.z,nextW,nextL].every(Number.isFinite),
          grown: sx ? nextW > W : nextL > L,
          anchorError: Math.hypot(anchor0[0]-anchor1[0], anchor0[1]-anchor1[1]), zoom });
      }
      Props.remove(p);
    }
    const recovered = Props.add('room', null, null, { meta: { w: null, h: 0, l: NaN } });
    const before = JSON.stringify(Props.dump());
    Props.update(recovered, { x: NaN, meta: { l: NaN } });
    return { stats, recovered: [recovered.x, recovered.z, recovered.meta.w, recovered.meta.h, recovered.meta.l],
      rejected: before === JSON.stringify(Props.dump()), local: toLocal({ x: 0, z: 0, yaw: 0 }, 2, 3),
      scaled: propToLocal({x:0,z:0,yaw:0,s:2},2,4) };
  })()`,
].join('\n');
const result = JSON.parse(JSON.stringify(vm.runInContext(code, context)));
console.log(JSON.stringify(result, null, 2));
for (const row of result.stats) {
  assert.ok(row.stationary && row.finite && row.grown && row.anchorError < 1e-6 && row.zoom === 0.7, JSON.stringify(row));
}
assert.ok(result.recovered.every(Number.isFinite));
assert.ok(result.rejected);
assert.deepEqual(result.local, [2, 3]);
assert.deepEqual(result.scaled, [1, 2]);
console.log('PASS: 12 resize handlers, fixed opposite edges, unchanged zoom, invalid data recovery');
