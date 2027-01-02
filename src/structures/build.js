// 바닥에 그으면 구조물이 서는 도구. 그은 길이만큼 마디가 늘어남
const sMeta = {
  hall: { w: 2, h: 2.95, m: 1, sd: 0, n: 3, inf: false },
  room: { w: 2.75, h: 3.6, l: 8, m: 0, sd: 0 },
  stair: { w: 2, h: 6, m: 2, sd: 0, n: 1, inf: false },
};
// Reject non-finite persisted dimensions before generating geometry.
function normalizeStructMeta(p){
  const m=p.meta,d=sMeta[p.type];
  for(const k of ['w','h','l','n','sd','m'])if(k in d&&!Number.isFinite(m[k]))m[k]=d[k];
  m.w=clamp(m.w,p.type==='room'?1.3:1.1,p.type==='room'?5.5:4.5);
  m.h=clamp(m.h,2.3,p.type==='room'?7:6.5);
  if(p.type==='room')m.l=clamp(m.l,4,18);
  else m.n=clamp(Math.round(m.n),1,p.type==='stair'?5:8);
}
for (const [id, name, tn] of [
  ['hall', '복도', 2],
  ['room', '방', 1],
  ['stair', '계단', 1],
])
  registerProp({
    id,
    name,
    cat: 'deco',
    radius: 1.6,
    height: 2.7,
    scale: [1, 1],
    meta: sMeta[id],
    build: () => {},
    derive: structDerive,
    own: p => (p.thumb ? structThumb(p) : structPick(p)),
    tool: () => setBuild(id),
    thumbMeta: Object.assign({}, sMeta[id], { n: tn }),
  });
const Build = { on: null, stroke: null };
function setBuild(id) {
  if (id === Build.on) return;
  if (!id && Build.stroke) buildCancel();
  Build.on = id;
  document.body.classList.toggle('walling', !!id);
  if (id) {
    document.body.classList.remove('walled');
    editSelect(null);
    wallHint.textContent = {
      hall: '긋는 만큼 복도가 이어져요',
      room: '긋는 만큼 방이 깊어져요',
      stair: '올라갈 방향으로 그어요',
    }[id];
  }
  deckUI();
}
function buildDown(e) {
  if (e.pointerType === 'touch') {
    const o = [...contacts.values()].filter(q => q.touch);
    if (o.length) {
      if (Build.stroke) {
        Build.stroke.a.build = false;
        buildCancel();
      }
      return false;
    }
  }
  const hit = rayGround(e.clientX, e.clientY),
    a = { build: true, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, btn: 0 };
  contacts.set(e.pointerId, a);
  try {
    c.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (hit) {
    Hist.commit();
    Build.stroke = { a, p0: clampZone(hit.x, hit.z), p: null };
  }
  return true;
}
// 시작점과 끝점 → 자리·방향·마디 수
function buildFit(id, a, b, mt) {
  const dx0 = b[0] - a[0],
    dz0 = b[1] - a[1],
    len = hypot(dx0, dz0);
  let yw = Math.atan2(-dx0, -dz0);
  const s = yaw + (Math.round(wrapA(yw - yaw) / (PI / 4)) * PI) / 4;
  if (abs(wrapA(yw - s)) < 0.17) yw = s;
  yw = wrapA(yw);
  const m = {};
  let L;
  if (id === 'room') {
    L = clamp(len, 4, 16);
    m.l = r3(L);
  } else {
    const per = STRUCT[id](mt || sMeta[id]).per;
    m.n = Math.max(1, Math.min(id === 'stair' ? 5 : 8, Math.round(len / per)));
    L = m.n * per;
  }
  return { x: a[0] - (sin(yw) * L) / 2, z: a[1] - (cos(yw) * L) / 2, yaw: yw, meta: m, L };
}
function buildMove(a, e) {
  const s = Build.stroke;
  a.x = e.clientX;
  a.y = e.clientY;
  if (!s || s.a !== a) return;
  const hit = rayGround(e.clientX, e.clientY);
  if (!hit) return;
  const q = clampZone(hit.x, hit.z);
  if (hypot(q[0] - s.p0[0], q[1] - s.p0[1]) < 1.2) return;
  const f = buildFit(Build.on, s.p0, q);
  if (!s.p) {
    s.p = Props.add(Build.on, f.x, f.z, f);
    s.p._drag = true;
    s.p._sink = -(s.p.meta.h - 1);
  } else Props.update(s.p, f);
  Props.update(s.p,planSnap(s.p,f.x,f.z,f.yaw));
}
function buildCancel() {
  const s = Build.stroke;
  Build.stroke = null;
  if (s && s.p) {
    s.p._drag = false;
    Props.remove(s.p);
    Hist.commit();
  }
}
function buildUp(a, e) {
  const s = Build.stroke;
  if (!s || s.a !== a) return;
  if (e.type !== 'pointerup') {
    buildCancel();
    return;
  }
  if (!s.p) {
    const f = buildFit(Build.on, s.p0, [
      s.p0[0] - sin(yaw) * (Build.on === 'room' ? 7.5 : Build.on === 'hall' ? 20 : 7),
      s.p0[1] - cos(yaw) * (Build.on === 'room' ? 7.5 : Build.on === 'hall' ? 20 : 7),
    ]);
    s.p = Props.add(Build.on, f.x, f.z, f);
    s.p._sink = -(s.p.meta.h - 1);
  }
  Build.stroke = null;
  if(!s.p._snap)Props.update(s.p,planSnap(s.p,s.p.x,s.p.z,s.p.yaw));
  assemblyCommit(s.p);
  s.p._drag = true;
  s.p._rise = performance.now();
  Space.dirty = true;
  document.body.classList.add('walled');
  const p = s.p;
  setBuild(null);
  editSelect(p);
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') setBuild(null);
});
Props.on((k, p) => {
  if (k === 'load' || (p && isStruct(p))) Space.dirty = true;
});
function structFrame() {
  if (!Space.dirty || Props.list.some(p => isStruct(p) && p._drag && !p._rise)) return;
  Space.dirty = false;
  if (flatUpdate()) {
    for (const p of Props.list) if (!isStruct(p)) propDerive(p);
    bakedOff = [99, 99];
  }
}
