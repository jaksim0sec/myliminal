// 구조물 짓기 화면. 위에서 내려다보는 전용 카메라 + 바닥 격자 + 이름표
//   카드를 누르면 바로 한 채가 서고, 끌면 옮겨지고(반 칸씩), 손잡이로 길이·폭을 바꾸고, 입구끼리 가까우면 저절로 이어짐
const B3 = { on: false, k: 0, fit: null, key: '' },
  PLAN_TILT = 1.02,
  stL = document.getElementById('stL'),
  dkSize = document.getElementById('dkSize');
const planWant = () =>
  UI.editMode &&
  (!!toolOn() ||
    !!(Edit.sel
      ? isStruct(Edit.sel) || (Edit.sel.type === 'wall' && Drawer.tab === 'build')
      : Drawer.open && Drawer.tab === 'build'));
const deckTop = () => innerHeight - (deckH + sheetTabs.offsetHeight + 24);
function planFrame(dt) {
  const w = planWant();
  if (w !== B3.on) {
    B3.on = w;
    document.body.classList.toggle('bcam', w);
    if (w) {
      B3.back = [targetTilt, zoom];
      targetTilt = Math.max(targetTilt, PLAN_TILT);
      if (Edit.sel && isStruct(Edit.sel)) planFit(Edit.sel, false);
      else planAll();
    } else if (UI.editMode) {
      // 짓기 전에 보던 각도로
      [targetTilt, zoom] = B3.back || [EDIT_TILT, 1];
      B3.fit = null;
    }
  }
  B3.k = lerp(B3.k, w ? 1 : 0, 1 - Math.exp(-dt * 6));
  if (B3.fit && Edit.focus) {
    const f = Edit.focus,
      e = 1 - Math.exp(-dt * 7);
    f[0] = lerp(f[0], B3.fit[0], e);
    f[1] = lerp(f[1], B3.fit[1], e);
    if (hypot(f[0] - B3.fit[0], f[1] - B3.fit[1]) < 0.03) B3.fit = null;
  }
  const p = Edit.sel;
  document.body.classList.toggle('isst', !!p && isStruct(p));
  if (p && isStruct(p)) {
    const t = structSize(p);
    if (dkSize.textContent !== t) dkSize.textContent = t;
  }
  planLabels();
}
const m1 = x => (Math.round(x * 10) / 10).toString();
// 옆에 붙은 덩어리까지 포함한 바깥 반폭
const outW = p => {
  const G = structGeo(p);
  return (G.ow ??= G.boxes.reduce((m, b) => Math.max(m, -b.a[0], b.b[0]), 0));
};
const structSize = p => `폭 ${m1(structGeo(p).hw * 2)}m · ${p.meta.inf ? '끝없음' : '길이 ' + m1(p._hl * 2) + 'm'}`;
// 화면의 빈 자리(위 단추 아래 ~ 아래 판 위) 한가운데에 [가로, 세로] 미터가 다 들어오게 맞춤
function planView(x, z, ex, ey, fitZoom = true) {
  const H1 = innerHeight,
    top = 74,
    bot = H1 - deckTop(),
    vis = Math.max(0.3, (H1 - top - bot) / H1),
    asp = innerWidth / H1,
    rg = fitZoom ? clamp(Math.max(((ex / 2) * FOC) / asp, ((ey / 2) * FOC) / vis), 13, 54) : 14.85 / zoom;
  if (fitZoom) zoom = 14.85 / rg;
  const px = (bot - top) / 2,
    k = (2 * rg) / (FOC * H1) / sin(PLAN_TILT);
  B3.fit = [x + sin(yaw) * px * k, z + cos(yaw) * px * k];
}
function planFit(p, fitZoom = true) {
  const a = p.yaw - yaw,
    L = (p.meta.inf ? 26 : p._hl * 2) + 4,
    W = outW(p) * 2 + 2.6,
    s = abs(sin(a)),
    c0 = abs(cos(a));
  planView(p.x, p.z, s * L + c0 * W, c0 * L + s * W, fitZoom);
}
function planAll() {
  const a = structs();
  const f = Edit.focus || [X, Z];
  if (!a.length) {
    planView(f[0], f[1], 15, 20);
    return;
  }
  let u0 = 1e9,
    u1 = -1e9,
    v0 = 1e9,
    v1 = -1e9;
  const cs = cos(yaw),
    sn = sin(yaw);
  for (const p of a) {
    const r = Math.min(p.meta.inf ? 12 : p._hl, 16) + 1.5,
      u2 = cs * p.x - sn * p.z,
      w = sn * p.x + cs * p.z;
    u0 = Math.min(u0, u2 - r);
    u1 = Math.max(u1, u2 + r);
    v0 = Math.min(v0, w - r);
    v1 = Math.max(v1, w + r);
  }
  const U = (u0 + u1) / 2,
    V = (v0 + v1) / 2;
  planView(cs * U + sn * V, -sn * U + cs * V, Math.min(u1 - u0, 24), Math.min(v1 - v0, 34));
}
// ---------- 이름표: 무엇이 어디 있는지. 누르면 고름 ----------
function planLabels() {
  if (!B3.on) {
    if (B3.key) {
      B3.key = '';
      stL.innerHTML = '';
    }
    return;
  }
  const a = structs().filter(p => p !== Edit.sel),
    key = a.map(p => p.uid + p.type + structSize(p)).join('|');
  if (key !== B3.key) {
    B3.key = key;
    stL.innerHTML = '';
    for (const p of a) {
      const d = document.createElement('div'),
        s = document.createElement('small');
      d.textContent = PropTypes.get(p.type).name;
      s.textContent = structSize(p);
      d.appendChild(s);
      d.onclick = () => {
        toolOff();
        editSelect(p);
        planFit(p);
      };
      d._p = p;
      stL.appendChild(d);
    }
  }
  for (const d of stL.children) {
    const p = d._p,
      q = project([p.x, p.y + (structGeo(p).rise * (p.meta.n || 1) || p.meta.h) * 0.5, p.z]),
      on = q && q.x > 20 && q.x < innerWidth - 20 && q.y > 70 && q.y < deckTop();
    d.style.display = on ? 'block' : 'none';
    if (on) d.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`;
  }
}
// 벽이 아니라 안쪽 바닥을 잡아도 그 구조물이 잡힘. 고른 것이 먼저
function planPick(x, y) {
  const h = rayGround(x, y);
  if (!h) return null;
  const a = structs();
  if (Edit.sel && isStruct(Edit.sel)) a.unshift(Edit.sel);
  return (
    a.find(p => {
      const [u2, w] = toLocal(p, h.x, h.z);
      return abs(u2) < outW(p) + 0.2 && abs(w) < (p.meta.inf ? 14 : p._hl + 0.3);
    }) || null
  );
}
// ---------- 드나드는 곳: [옆, 앞뒤, 바깥쪽 방향(옆,앞뒤), 반폭] — 구조물 좌표 ----------
function doorsOf(p) {
  const G = structGeo(p),
    L = p._hl;
  return p.type === 'room'
    ? G.doors
    : p.type === 'stair'
      ? [[0, L, 0, 1, G.hw]]
      : p.meta.inf
        ? []
        : [
            [0, L, 0, 1, G.hw],
            [0, -L, 0, -1, G.hw],
          ];
}
const toWorld = (p, a, b) => {
  const cs = cos(p.yaw),
    sn = sin(p.yaw);
  return [p.x + cs * a + sn * b, p.z - sn * a + cs * b];
};
// ---------- 놓기 ----------
function planCorners(p, pad = 0) {
  const w = outW(p) + pad,
    l = (p.meta.inf ? 14 : p._hl) + pad;
  return [
    [-w, -l],
    [w, -l],
    [w, l],
    [-w, l],
  ].map(q => toWorld(p, ...q));
}
function planHit(A1, B1) {
  for (const P0 of [A1, B1])
    for (let i = 0; i < 2; i++) {
      const e = [P0[i + 1][0] - P0[i][0], P0[i + 1][1] - P0[i][1]],
        pr = Q0 => Q0.map(q => q[0] * e[0] + q[1] * e[1]),
        a = pr(A1),
        b = pr(B1);
      if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return false;
    }
  return true;
}
// 빈자리 고르기: 다른 구조물과 겹치지 않고, 놓아 둔 물건을 삼키지 않는 가장 가까운 곳
function planSpot(p, x, z) {
  const o = structs()
      .filter(q => q !== p)
      .map(q => planCorners(q)),
    things = [
      ...Props.list.filter(q => !isStruct(q)).map(q => [q.x, q.z, 9]),
      ...(Space.ground === 'meadow' ? rocks.map(q => [q[0] + 0.3, q[1] + 0.15, 7]) : []),
      [X, Z, 4],
    ];
  let best = [x, z],
    bs = 1e9;
  for (let i = 0; i < 150; i++) {
    const r = 1.35 * Math.sqrt(i),
      a = i * 2.39996,
      q = [Math.round(x + r * sin(a)), Math.round(z + r * cos(a))];
    if (!inZone(...q)) continue;
    p.x = q[0];
    p.z = q[1];
    const me0 = planCorners(p, 0.4);
    let s = r;
    for (const b of o) if (planHit(me0, b)) s += 100;
    const hw = outW(p) + 0.5,
      hl = p._hl + 0.6;
    for (const t of things) {
      const [u2, w] = toLocal(p, t[0], t[1]);
      if (abs(u2) < hw && abs(w) < hl) s += t[2];
    }
    if (me0.some(k => !inZone(...k))) s += 6;
    if (s < bs) {
      bs = s;
      best = q;
      if (s <= r + 0.01) break;
    }
  }
  return best;
}
function placeStruct(id, at) {
  Hist.commit();
  const f = at || Edit.focus || [X, Z],
    p = Props.add(id, f[0], f[1], { yaw: wrapA(yaw) }),
    q = at ? [p.x, p.z] : planSpot(p, f[0], f[1]);
  Props.update(p, { x: q[0], z: q[1] });
  p._sink = -(p.meta.h - 1);
  p._drag = true;
  p._rise = performance.now();
  Space.dirty = true;
  try {
    navigator.vibrate && navigator.vibrate(12);
  } catch (_) {}
  editSelect(p);
  planFit(p, false);
  hintOnce('plan', '끌어서 옮기고, 흰 손잡이로 크기를 바꿔요');
  return p;
}
// 끌 때: 반 칸씩 + 입구끼리 가까우면 방향까지 맞춰서 딱 이어 붙임
function planSnap(p, x, z) {
  x = Math.round(x * 2) / 2;
  z = Math.round(z * 2) / 2;
  let best = null,
    bd = 1.7;
  for (const d of doorsOf(p)) {
    const cs = cos(p.yaw),
      sn = sin(p.yaw),
      px = x + cs * d[0] + sn * d[1],
      pz = z - sn * d[0] + cs * d[1],
      oa = Math.atan2(cs * d[2] + sn * d[3], -sn * d[2] + cs * d[3]);
    for (const q of structs()) {
      if (q === p) continue;
      for (const e of doorsOf(q)) {
        const [ex, ez] = toWorld(q, e[0], e[1]),
          k = hypot(ex - px, ez - pz);
        if (k > bd) continue;
        const c1 = cos(q.yaw),
          s1 = sin(q.yaw),
          ea = Math.atan2(c1 * e[2] + s1 * e[3], -s1 * e[2] + c1 * e[3]),
          dy = wrapA(ea + PI - oa);
        if (abs(dy) > 0.8) continue;
        bd = k;
        const ny = wrapA(p.yaw + dy),
          c2 = cos(ny),
          s2 = sin(ny);
        best = { yaw: ny, x: ex - c2 * d[0] - s2 * d[1], z: ez + s2 * d[0] - c2 * d[1] };
      }
    }
  }
  if (best && !p._join)
    try {
      navigator.vibrate && navigator.vibrate(10);
    } catch (_) {}
  p._join = !!best;
  return best || { x, z };
}
document.getElementById('dkTurn').onclick = () => {
  const p = Edit.sel;
  if (!p) return;
  Hist.commit();
  const q = PI / 4;
  Props.update(p, { yaw: wrapA((Math.round(p.yaw / q) + 1) * q) });
  propTouchShadow(p);
  Space.dirty = true;
  Hist.commit();
  if (isStruct(p)) planFit(p, false);
};
// ---------- 손잡이 네 개: 앞뒤 = 길이, 양옆 = 폭. 반대쪽은 제자리 ----------
const hdC = document.getElementById('hdC'),
  hdD = document.getElementById('hdD'),
  HDS = [
    [hdA, 0, 1],
    [hdB, 0, -1],
    [hdC, 1, 0],
    [hdD, -1, 0],
  ];
let hd = null;
// Use the camera and horizontal handle plane at pointerdown, not a moving
// terrain intersection. The initial grab offset is preserved at every angle.
function resizeHit(e, view, y) {
  const { o, d } = camRay(e.clientX, e.clientY, view);
  if (abs(d[1]) < 1e-5) return null;
  const t = (y - o[1]) / d[1];
  const x = o[0] + d[0] * t,
    z = o[2] + d[2] * t;
  return t > 0 && Number.isFinite(x) && Number.isFinite(z) ? [x, z] : null;
}
for (const [el, sx, sz] of HDS) {
  el.addEventListener('pointerdown', e => {
    const p = Edit.sel;
    if (!p || !isStruct(p) || hd || p._rise || p.meta.inf || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const G = structGeo(p),
      view = rayView(),
      y = p.y + (sz < 0 && p.type === 'stair' ? G.rise * p.meta.n : 0) + 0.3,
      hit = resizeHit(e, view, y);
    if (!hit) return;
    Hist.commit();
    B3.fit = null;
    const o = { x: p.x, z: p.z, yaw: p.yaw };
    hd = { el, p, o, pointer: e.pointerId, view, y, start: toLocal(o, ...hit), L: p._hl, W: G.hw, n: p.meta.n, per: G.per };
    p._drag = true;
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  el.addEventListener('pointermove', e => {
    if (!hd || hd.el !== el || hd.pointer !== e.pointerId) return;
    const p = hd.p,
      hit = resizeHit(e, hd.view, hd.y);
    if (!hit) return;
    const [a, b] = toLocal(hd.o, ...hit),
      da = (a - hd.start[0]) * sx,
      db = (b - hd.start[1]) * sz;
    if (!Number.isFinite(da) || !Number.isFinite(db)) return;
    let q, m;
    if (sx) {
      const r = { hall: [1.5, 4.5], room: [1.5, 5.5], stair: [1.25, 4.5] }[p.type],
        w = clamp(hd.W + Math.round(da * 2) / 4, Math.min(r[0], hd.W), Math.max(r[1], hd.W));
      if (w === p.meta.w) return;
      q = toWorld(hd.o, (w - hd.W) * sx, 0);
      m = { w };
    } else {
      let L;
      if (p.type === 'room') {
        L = clamp(hd.L * 2 + Math.round(db), 4, 18);
        m = { l: L };
        if (L === p.meta.l) return;
      } else {
        const n = clamp(hd.n + Math.round(db / hd.per), 1, p.type === 'stair' ? 5 : 8);
        if (n === p.meta.n) return;
        L = n * hd.per;
        m = { n };
      }
      q = toWorld(hd.o, 0, (-hd.L + L / 2) * sz);
    }
    // Clamping just the center would move the supposedly fixed opposite edge.
    if (!q.every(Number.isFinite) || !Object.values(m).every(Number.isFinite) || !inZone(...q)) return;
    Props.update(p, { x: q[0], z: q[1], meta: m });
  });
  const up = e => {
    if (!hd || hd.el !== el || hd.pointer !== e.pointerId) return;
    const p = hd.p;
    hd = null;
    p._drag = false;
    Space.dirty = true;
    propTouchShadow(p);
    Hist.commit();
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
}
function handleFrame(p) {
  const on = !!p && UI.editMode && isStruct(p) && !p._sink && !p.meta.inf;
  for (const [el, sx, sz] of HDS) {
    let q = null;
    if (on) {
      const [x, z] = toWorld(p, sx * (structGeo(p).hw + 0.7), sz * (p._hl + 0.8));
      q = project([x, p.y + (sz < 0 && p.type === 'stair' ? structGeo(p).rise * p.meta.n : 0) + 0.3, z]);
    }
    const ok = q && q.x > 4 && q.x < innerWidth - 4 && q.y > 66 && q.y < deckTop() + 6;
    el.style.display = ok ? 'flex' : 'none';
    if (!ok) continue;
    const q0 = project([p.x, p.y + 0.3, p.z]);
    el.style.transform = `translate(${q.x - 26}px,${q.y - 26}px)`;
    if (q0) el.firstChild.style.rotate = Math.atan2(q.y - q0.y, q.x - q0.x) + 'rad';
  }
}
// ---------- 들어가 보기: 화면이 한 번 하얘졌다가 입구 안쪽에 서 있음 ----------
const veil = document.getElementById('veil');
function enterStruct(p) {
  const ds = doorsOf(p),
    d =
      ds.length > 1
        ? ds.slice().sort((a, b) => {
            const f = q => {
              const [x, z] = toWorld(p, q[0], q[1]);
              return hypot(x - X, z - Z);
            };
            return f(a) - f(b);
          })[0]
        : ds[0] || [0, 0, 0, 1, 1];
  Props.save();
  veil.classList.add('on');
  setTimeout(() => {
    setEdit(false);
    const in0 = p.type === 'stair' ? -0.9 : 1.1,
      [x, z] = toWorld(p, d[0] - d[2] * in0, d[1] - d[3] * in0);
    X = x;
    Z = z;
    HY = floorAt(x, z);
    vx = vz = 0;
    const a = p.yaw,
      ox = cos(a) * d[2] + sin(a) * d[3],
      oz = -sin(a) * d[2] + cos(a) * d[3];
    angle = lastAngle = Math.atan2(-ox, -oz);
    yaw = targetYaw = wrapA(angle + PI);
    Space.inP = insideOf(X, Z);
    Space.inK = Space.inP ? 1 : 0;
    Space.cut = 50;
    tilt = targetTilt = restTilt(IDLE_TILT);
    zoom = 1;
    cx = X;
    cz = Z;
    cy = HY + 0.54;
    rangeF = range = Space.inP ? 1.8 : 9;
    manualSit = false;
    idleT = 0;
    lastCam = performance.now();
    setTimeout(() => veil.classList.remove('on'), 160);
  }, 210);
}
document.getElementById('dkEnter').onclick = () => {
  if (Edit.sel) enterStruct(Edit.sel);
};
// ---------- 걷기: 벽에 비스듬히 부딪히면 벽을 따라 미끄러지고, 문틀에 걸리면 가운데로 밀어 줌 ----------
function slideWalk(nx, nz, ok) {
  const mx = nx - X,
    mz = nz - Z,
    ml = hypot(mx, mz);
  if (ml < 1e-6) return [X, Z];
  let best = [X, Z],
    bd = 0;
  const near = structs().filter(p => p.meta.inf || hypot(X - p.x, Z - p.z) < p._R + 2);
  const go = (x, z, d) => {
    if (d > bd && ok(x, z)) {
      bd = d;
      best = [x, z];
    }
  };
  for (const a of [0, ...near.map(p => p.yaw)]) {
    const cs = cos(a),
      sn = sin(a),
      la = cs * mx - sn * mz,
      lb = sn * mx + cs * mz;
    go(X + cs * la, Z - sn * la, abs(la));
    go(X + sn * lb, Z + cs * lb, abs(lb));
  }
  if (bd < ml * 0.6)
    for (const p of near) {
      const cs = cos(p.yaw),
        sn = sin(p.yaw),
        [a, b] = toLocal(p, X, Z);
      for (const d of doorsOf(p)) {
        const u2 = a - d[0],
          w = b - d[1],
          out = u2 * d[2] + w * d[3],
          lat = d[3] ? u2 : w,
          mv = (cs * mx - sn * mz) * d[2] + (sn * mx + cs * mz) * d[3];
        if (abs(out) > 1.3 || abs(lat) > d[4] + 0.9 || abs(lat) < 0.05 || abs(mv) < ml * 0.5) continue;
        const s = -Math.sign(lat) * Math.min(ml * 0.75, abs(lat)),
          x = X + (d[3] ? cs * s : sn * s),
          z = Z + (d[3] ? -sn * s : cs * s);
        if (ok(x, z)) return [x, z];
      }
    }
  return best;
}
// ---------- 바닥 격자·자리·입구 화살표: 땅 위에 그려서 벽에 가려짐 ----------
const V_GRD = `${SP_COM}layout(location=0)in vec3 pos;uniform vec3 eye;out vec2 w;void main(){w=pos.xz;vec3 p=pos;p+=normalize(eye-p)*.75;gl_Position=VP*vec4(p,1.);}`;
const F_GRD = `in vec2 w;out vec4 frag;uniform float amt,time;uniform vec4 zn,bx,bh,dr[4];uniform int dn;
float ln(vec2 p,float s,float t){vec2 g=abs(fract(p/s-.5)-.5)*s,f=fwidth(p)*.75+t;vec2 q=1.-smoothstep(f*.4,f,g);return max(q.x,q.y);}
void main(){float d=length(w-zn.xy),in0=1.-smoothstep(zn.z-.1,zn.z+.1,d);float a=(ln(w,1.,.012)*.10+ln(w,5.,.02)*.22)*in0;float fw=fwidth(d);a=max(a,(1.-smoothstep(.05,.05+fw*1.5,abs(d-zn.z)))*.75);
 if(bh.z>.5){vec2 q=w-bx.xy;vec2 l=vec2(bx.z*q.x-bx.w*q.y,bx.w*q.x+bx.z*q.y);vec2 e=abs(l)-bh.xy;float b=length(max(e,0.))+min(max(e.x,e.y),0.);float bw=fwidth(b);a=max(a,(1.-smoothstep(-bw,bw,b))*.16);a=max(a,1.-smoothstep(.05,.05+bw*1.5,abs(b)));
  for(int i=0;i<dn;i++){vec2 o=dr[i].zw,t=l-dr[i].xy;float y=dot(t,o),x=abs(dot(t,vec2(-o.y,o.x)));float mv=fract(time*.55);for(int k=0;k<3;k++){float c=y-(1.05+float(k)*.62-mv*.62);float v=abs(c-x*.75)-.11;float vw=fwidth(v);float al=(1.-smoothstep(-vw,vw,v))*step(x,.62)*smoothstep(.62,.5,x);float pos=1.05+float(k)*.62-mv*.62;al*=smoothstep(.45,.75,pos)*smoothstep(2.3,1.9,pos);a=max(a,al*.95);}}}
 a*=amt;if(a<.004)discard;frag=vec4(vec3(1.)*a,a);}`;
let grd = null;
function gridDraw() {
  if (B3.k < 0.02 || SHOT) return;
  if (!SPG.grd) {
    spProg('grd', V_GRD, F_GRD);
  }
  const key = FLATS.map(q => q.k).join('|') + Space.ground;
  if (!grd || grd.key !== key) {
    if (grd) {
      g.deleteVertexArray(grd.v);
      g.deleteBuffer(grd.b);
    }
    const N = 54,
      a = [],
      hh = [];
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const x = ZONE.x - 27 + i,
          z = ZONE.z - 27 + j;
        hh.push([x, H(x, z) + 0.04, z]);
      }
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = j * (N + 1) + i;
        for (const q of [k, k + 1, k + N + 2, k, k + N + 2, k + N + 1]) a.push(...hh[q]);
      }
    const b = sgbuf(new Float32Array(a));
    grd = { key, b, n: a.length / 3, v: svao([[0, b, 3, g.FLOAT, 0, 0]]) };
  }
  const l = spUse('grd', false),
    p = Edit.sel,
    on = p && isStruct(p);
  g.uniform1f(l.amt, B3.k);
  g.uniform4f(l.zn, ZONE.x, ZONE.z, ZONE.r, 0);
  const ds = on ? doorsOf(p).slice(0, 4) : [],
    D = new Float32Array(16);
  ds.forEach((d, i) => D.set(d.slice(0, 4), i * 4));
  if (l.dr) g.uniform4fv(l.dr, D);
  if (l.dn) g.uniform1i(l.dn, ds.length);
  if (l.bx) g.uniform4f(l.bx, on ? p.x : 0, on ? p.z : 0, on ? cos(p.yaw) : 1, on ? sin(p.yaw) : 0);
  if (l.bh)
    g.uniform4f(l.bh, on ? outW(p) : 1, on ? (p.meta.inf ? 60 : p._hl + (p.type === 'room' ? 0.38 : 0)) : 1, on ? 1 : 0, 0);
  g.bindVertexArray(grd.v);
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.depthMask(false);
  g.drawArrays(g.TRIANGLES, 0, grd.n);
  g.depthMask(true);
  g.disable(g.BLEND);
  g.bindVertexArray(null);
  g.useProgram(P);
}
// 크기 칩
function structScale(p, f) {
  const m = p.meta,
    k = f < 1 ? 1 / 1.12 : 1.12;
  Props.update(p, {
    meta:
      p.type === 'room'
        ? { w: r3(clamp(m.w * k, 1.3, 5)), h: r3(clamp(m.h * k, 2.4, 7)), l: r3(clamp(m.l * k, 4, 18)) }
        : { w: r3(clamp(m.w * k, 1.1, 4.5)), h: r3(p.type === 'stair' ? m.h : clamp(m.h * k, 2.3, 6.5)) },
  });
}
// 규칙으로 흩뿌리기: 고른 소품을 닮은꼴로 주변에 여러 개 (서로 겹치지 않게)
function scatterProp(p) {
  Hist.commit();
  const R = SRNG(Math.floor(performance.now())),
    fly = p.type === 'door-fly',
    mn = fly ? 2.4 : 1.5,
    put = [];
  for (let i = 0, t = 0; i < 9 && t < 500; t++) {
    const r = 1.6 + Math.pow(R(), 0.8) * 8,
      a = R() * T,
      [x, z] = [p.x + sin(a) * r, p.z + cos(a) * r];
    if (!inZone(x, z) || Props.list.length + put.length > 140) continue;
    if (put.some(q => hypot(q[0] - x, q[1] - z) < mn)) continue;
    const s = p.s * (0.85 + R() * 0.35);
    if (!fly && !groundFree({ type: p.type, s }, x, z)) continue;
    put.push([x, z]);
    i++;
    const m = Object.assign({}, p.meta);
    if ('sd' in m) m.sd = 1 + Math.floor(R() * 999);
    Props.add(p.type, x, z, { yaw: (R() - 0.5) * T, s, h: fly ? Math.max(0.3, p.h + (R() - 0.4) * 5) : p.h, meta: m });
  }
  Hist.commit();
}

const SPACE_PIC = {
  'sp-meadow': asset('space/meadow.jpg'),
  'sp-water': asset('space/water.jpg'),
  'sp-cloud': asset('space/cloud.jpg'),
  'sp-moon': asset('space/moon.jpg'),
};
// 서랍 '공간' 칸: 실제로 렌더한 화면을 작은 사진으로 (따로 만든 모형을 쓰지 않음)
const SPACE_CELL = {
  'sp-meadow': { g: 'meadow' },
  'sp-water': { g: 'water' },
  'sp-cloud': { g: 'cloud' },
  'sp-moon': { k: 'moon', o: 'n' },
};
for (const [id, name] of [
  ['sp-meadow', '초원'],
  ['sp-water', '물'],
  ['sp-cloud', '구름'],
  ['sp-moon', '낮달'],
])
  registerProp({ id, name, cat: 'deco', radius: 1, height: 1, build: () => {}, tool: () => {} });
