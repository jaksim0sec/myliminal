// 메시 캐시, 그리기, 광원, 충돌, 선택
const propMeshes = new Map();
// rough: 마감 없이 (자리마다 새로 만드는 큰 유적). 아니면 그려질 때 craft.js가 뒤에서 마감함
function finishMesh(A, cy, rough, ground) {
  const m = mesh(A);
  if (!rough && CRAFT.on) m.raw = { A: Float32Array.from(A), marks: Parts.a === A ? Parts.l : [], groups: Parts.a === A ? Parts.g : [], ground };
  m.pos = new Float32Array(A.length / 3);
  for (let i = 0, j = 0; i < A.length; i += 9) {
    m.pos[j++] = A[i];
    m.pos[j++] = A[i + 1];
    m.pos[j++] = A[i + 2];
  }
  m.cy = cy;
  m.R = 0;
  for (let i = 0; i < m.pos.length; i += 3) m.R = Math.max(m.R, hypot(m.pos[i], m.pos[i + 1] - cy, m.pos[i + 2]));
  return m;
}
function propMesh(p) {
  const def = PropTypes.get(p.type);
  if (def.own) return def.own(p);
  const key = p.type + '|' + def.variant(p.meta);
  let m = propMeshes.get(key);
  if (m) return m;
  const make = () => {
    const sa = A;
    A = [];
    try {
      def.build(p.meta);
      return [A, Parts.a === A ? Parts.l : [], Parts.a === A ? Parts.g : []];
    } finally {
      A = sa;
    }
  };
  m = finishMesh(make()[0], def.height / 2, false, !def.small);
  if (m.raw) m.raw.make = make;
  propMeshes.set(key, m);
  return m;
}
// 화면에서 작게 보이거나 그림자·물에 비친 모습이면 줄인 모양으로
let lodAll = false,
  reflecting = false;
function propLod(m, p) {
  if (!lodAll) craftWant(m);
  if (!m.lod) return m;
  if (lodAll) return m.lod;
  const ex = p.x - cx,
    ez = p.z - cz,
    dep = range + (-ex * sin(yaw) - ez * cos(yaw)) * cos(look);
  return dep > m.R * p.s * [10, 8, 6, 4, 3][Perf.lv] ? m.lod : m;
}
function drawOne(p, flat) {
  g.uniform1f(u('selHL'), typeof Edit !== 'undefined' && Edit.sel === p && UI.editMode ? 1 : 0);
  const pd = PropTypes.get(p.type).paint;
  if (pd) {
    pd(p, flat);
    return;
  }
  g.uniform1f(u('rotY'), p.yaw);
  g.uniform1f(u('objS'), p.s);
  g.uniform3f(u('shift'), p.x, p.y + (p._sink || 0), p.z);
  draw(propLod(propMesh(p), p));
}
// shadowPass=true: 태양 그림자맵 굽기(구역 근처만), false: 본 패스(시야 컬링)
// 본 패스 시야 판정: 카메라 뒤(dep<0)와 화면 좌우 바깥만 버림. 거리 상한은 PROP_VIEW
const PROP_VIEW = 160;
let aspectNow = 1;
function drawProps(shadowPass) {
  lodAll = shadowPass || reflecting;
  aspectNow = c.width / Math.max(1, c.height);
  for (const arr of [Props.list, Props.wild])
    for (const p of arr) {
      if (isStruct(p)) continue;
      if (shadowPass) {
        if (hypot(p.x - shadowC[0], p.z - shadowC[1]) > 36) continue;
      } else {
        const ex = p.x - cx,
          ez = p.z - cz,
          al = -ex * sin(yaw) - ez * cos(yaw),
          ac = ex * cos(yaw) - ez * sin(yaw),
          dep = range + al * cos(look),
          rr = (p._R || PropTypes.get(p.type).radius * p.s) + 1;
        if (hypot(ex, ez) > PROP_VIEW || dep < -rr || abs(ac) > rr + ((Math.max(0, dep) * aspectNow) / FOC) * 1.15) continue;
      }
      drawOne(p, shadowPass);
    }
  lodAll = false;
  g.uniform1f(u('selHL'), 0);
  g.uniform1f(u('rotY'), 0);
  g.uniform1f(u('objS'), 1);
  g.uniform3f(u('shift'), 0, 0, 0);
}
// 가까운 광원 4개를 셰이더로
const LP4 = new Float32Array(16),
  LD4 = new Float32Array(16),
  LC4 = new Float32Array(12);
function uploadPropLights(t) {
  const near = [];
  for (const arr of [Props.list, Props.wild])
    for (const p of arr) {
      if (!p._lp) continue;
      const d = hypot(p.x - cx, p.z - cz);
      if (d < 55) near.push([d, p]);
    }
  near.sort((a, b) => a[0] - b[0]);
  LP4.fill(0);
  LD4.fill(0);
  LC4.fill(0);
  const dim = lerp(1, 0.3, sky(hour).day); // 낮에는 전구 빛이 햇빛에 묻힘
  near.slice(0, 4).forEach(([d, p], i) => {
    const L0 = p._L,
      sd = p._seed,
      fl = L0.flicker ? 0.88 + 0.12 * sin(t * 57 + sd * 40) * sin(t * 3.1 + sd * 9) : 1;
    LP4.set([p._lp[0], p._lp[1], p._lp[2], L0.power * fl * p.s * (L0.warm ? dim : 1)], i * 4);
    LD4.set(p._ld, i * 4);
    LC4.set(L0.color, i * 3);
  });
  g.uniform4fv(u('tvP'), LP4);
  g.uniform4fv(u('tvD'), LD4);
  g.uniform3fv(u('tvC'), LC4);
}
// 정령 이동 충돌용
function propObstacles(x, z, out) {
  if (Mk.on && abs(Mk.x - x) < 2 && abs(Mk.z - z) < 2) out.push([Mk.x, Mk.z, 0.48]);
  for (const arr of [Props.list, Props.wild])
    for (const p of arr) {
      if (p.h > 0.05 || isStruct(p)) continue;
      if (RUINS[p.type]) {
        if (abs(p.x - x) < 14 && abs(p.z - z) < 14) ruinObst(p, x, z, out);
        continue;
      }
      if (p.type === 'door') {
        if (abs(p.x - x) < 4 && abs(p.z - z) < 4) doorPosts(p, out);
        continue;
      }
      if (p.type === 'wall') {
        if (!p._sink) wallNear(p, x, z, 1.2, (a, b) => out.push([a, b, WALL_T + 0.24]));
        continue;
      }
      const def = PropTypes.get(p.type);
      if (def.solid) {
        const R0 = (def.span || def.radius) * p.s + 2.5;
        if (abs(p.x - x) > R0 || abs(p.z - z) > R0) continue;
        const cs = cos(p.yaw),
          sn = sin(p.yaw);
        for (const [a, b, r] of typeof def.solid === 'function' ? def.solid(p.meta) : def.solid)
          out.push([p.x + (cs * a + sn * b) * p.s, p.z + (cs * b - sn * a) * p.s, r * p.s + 0.18]);
        continue;
      }
      if (abs(p.x - x) < 2.5 && abs(p.z - z) < 2.5) out.push([p.x, p.z, PropTypes.get(p.type).radius * p.s + 0.18]);
    }
}
// 화면 좌표로 소품 고르기 (편집 UI용). 실제 모델 삼각형으로 판정하고, 빗나가면 손끝 여유(tol px)만큼 둘레를 훑음
function rayProp(o, d, p) {
  const m = propMesh(p),
    wx = p.x - o[0],
    wy = p.y + m.cy * p.s - o[1],
    wz = p.z - o[2],
    al = wx * d[0] + wy * d[1] + wz * d[2],
    R = m.R * p.s;
  if (al < -R || wx * wx + wy * wy + wz * wz - al * al > R * R) return 1e9;
  const cs = cos(p.yaw),
    sn = sin(p.yaw),
    k = 1 / p.s,
    rx = o[0] - p.x,
    rz = o[2] - p.z;
  const ox = (cs * rx - sn * rz) * k,
    oy = (o[1] - p.y) * k,
    oz = (sn * rx + cs * rz) * k,
    dx = (cs * d[0] - sn * d[2]) * k,
    dy = d[1] * k,
    dz = (sn * d[0] + cs * d[2]) * k,
    V = m.pos;
  let best = 1e9;
  for (let i = 0; i < V.length; i += 9) {
    const ax = V[i],
      ay = V[i + 1],
      az = V[i + 2],
      e1 = V[i + 3] - ax,
      e2 = V[i + 4] - ay,
      e3 = V[i + 5] - az,
      f1 = V[i + 6] - ax,
      f2 = V[i + 7] - ay,
      f3 = V[i + 8] - az;
    const p1 = dy * f3 - dz * f2,
      p2 = dz * f1 - dx * f3,
      p3 = dx * f2 - dy * f1,
      det = e1 * p1 + e2 * p2 + e3 * p3;
    if (det > -1e-12 && det < 1e-12) continue;
    const q = 1 / det,
      t1 = ox - ax,
      t2 = oy - ay,
      t3 = oz - az,
      U = (t1 * p1 + t2 * p2 + t3 * p3) * q;
    if (U < 0 || U > 1) continue;
    const q1 = t2 * e3 - t3 * e2,
      q2 = t3 * e1 - t1 * e3,
      q3 = t1 * e2 - t2 * e1,
      W = (dx * q1 + dy * q2 + dz * q3) * q;
    if (W < 0 || U + W > 1) continue;
    const t = (f1 * q1 + f2 * q2 + f3 * q3) * q;
    if (t > 0 && t < best) best = t;
  }
  return best;
}
function pickProp(px, py, tol = [10, 20]) {
  const at = (x, y) => {
    const { o, d } = camRay(x, y);
    let b = null,
      bt = 1e9;
    for (const p of Props.list) {
      const t = rayProp(o, d, p);
      if (t < bt) {
        bt = t;
        b = p;
      }
    }
    return b && { p: b, t: bt };
  };
  const h = at(px, py);
  if (h) return h.p;
  for (const r of tol) {
    let b = null;
    for (let i = 0; i < 8; i++) {
      const q = at(px + r * cos((i * PI) / 4), py + r * sin((i * PI) / 4));
      if (q && (!b || q.t < b.t)) b = q;
    }
    if (b) return b.p;
  }
  return null;
}
// 매 프레임: 자연 TV 동기화(0.5초 간격), 저장 예약 처리
let wildT = 0;
function propsFrame(dt) {
  if ((wildT -= dt) < 0) {
    wildT = 0.5;
    syncWildProps();
    snowmanKeep();
  }
  if (Props._saveT > 0 && (Props._saveT -= dt) <= 0) Props.save();
}
// 개발용: 콘솔에서 Props.add('crt-sphere',0,-6) 식으로 시험
window.Props = Props;
window.PropTypes = PropTypes;
window.pickProp = pickProp;
window.rayGround = rayGround;
