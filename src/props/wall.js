// 하얀 대리석 벽 + 바닥에 그어서 세우는 벽 브러시
//   저장: {id:'wall', x, y, m:{pts:[[x,z],...] 중심 기준, h 높이}}. 메시는 벽마다 따로 만들고 바뀌면 버림
//   윗면은 항상 수평, 아랫면은 땅 모양을 따라 묻힘
const WALL_T = 0.1,
  WALL_H = 2.6,
  WALL_L = [
    [-0.9, 0.55],
    [0.35, 0.55],
    [0.35, -0.7],
  ];
registerProp({
  id: 'wall',
  name: '하얀 벽',
  cat: 'deco',
  radius: 1.2,
  height: WALL_H,
  scale: [1, 1],
  meta: { pts: WALL_L, h: WALL_H },
  build: () => {},
  own: wallMesh,
  derive: p => wallDerive(p),
  tool: () => setWall(true),
});
function wallWorld(p) {
  const cs = cos(p.yaw || 0),
    sn = sin(p.yaw || 0);
  return p.meta.pts.map(([a, b]) => [p.x + cs * a + sn * b, p.z - sn * a + cs * b]);
}
function wallDivide(pts, st = 0.5) {
  const o = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      n = Math.max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / st));
    for (let k = 1; k <= n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  }
  return o;
}
function wallDerive(p) {
  let y = -1e9,
    R = 0;
  for (const [x, z] of wallDivide(wallWorld(p), 1)) {
    y = Math.max(y, H(x, z));
    R = Math.max(R, hypot(x - p.x, z - p.z));
  }
  p.y = y;
  p._R = R + 0.2;
}
function wallMesh(p) {
  const key = p.thumb ? 't' : [p.x, p.z, p.yaw].map(v => v.toFixed(2)).join() + p.meta.h + JSON.stringify(p.meta.pts);
  if (p._mk === key && p._mesh) return p._mesh;
  if (p._mesh) g.deleteBuffer(p._mesh[0]);
  p._mk = key;
  const P0 = wallDivide(p.meta.pts),
    n = P0.length,
    h = p.meta.h,
    cs = cos(p.yaw || 0),
    sn = sin(p.yaw || 0),
    L = [];
  const G = P0.map(([a, b]) => (p.thumb ? 0 : H(p.x + cs * a + sn * b, p.z - sn * a + cs * b) - p.y));
  const dir = [];
  for (let i = 0; i < n - 1; i++) {
    const d = [P0[i + 1][0] - P0[i][0], P0[i + 1][1] - P0[i][1]],
      l = hypot(...d) || 1;
    dir.push([d[0] / l, d[1] / l]);
  }
  const nor = i => [dir[i][1], -dir[i][0]],
    BV = 0.022;
  // 모서리는 연귀(miter)로 맞물리고, 완만한 곡선은 법선을 이어서 매끈하게
  const off = [],
    soft = [];
  for (let i = 0; i < n; i++) {
    const a = nor(Math.max(0, i - 1)),
      b = nor(Math.min(n - 2, i)),
      m = [a[0] + b[0], a[1] + b[1]],
      l = hypot(...m) || 1,
      u = [m[0] / l, m[1] / l],
      c0 = Math.max(0.35, u[0] * a[0] + u[1] * a[1]);
    off.push([u[0] / c0, u[1] / c0]);
    soft.push(a[0] * b[0] + a[1] * b[1] > 0.8 ? u : null);
  }
  const put = (q, nm, s) => v(q, [0.88 * s, 0.885 * s, 0.875 * s], 13, 7, L, npack(nm));
  const quad4 = (a, b, c2, d, na, nb, sa, sb, sc, sd) => {
    put(a, na, sa);
    put(b, nb, sb);
    put(c2, nb, sc);
    put(a, na, sa);
    put(c2, nb, sc);
    put(d, na, sd);
  };
  for (const s of [1, -1])
    for (let i = 0; i < n - 1; i++) {
      const N0 = nor(i).map(x => x * s),
        na = (soft[i] || nor(i)).map(x => (soft[i] ? x * s : x)),
        nb = (soft[i + 1] || nor(i)).map(x => (soft[i + 1] ? x * s : x));
      const dn = p.thumb ? 0 : -1.2,
        NA = soft[i] ? [na[0], 0, na[1]] : [N0[0], 0, N0[1]],
        NB = soft[i + 1] ? [nb[0], 0, nb[1]] : [N0[0], 0, N0[1]];
      const at = (k, y, t) => [P0[k][0] + off[k][0] * s * t, y, P0[k][1] + off[k][1] * s * t];
      const ra = [G[i] + dn, G[i], G[i] + 0.12, G[i] + 0.55],
        rb = [G[i + 1] + dn, G[i + 1], G[i + 1] + 0.12, G[i + 1] + 0.55],
        sh = [0.6, 0.66, 0.86, 1];
      ra.push(h - BV);
      rb.push(h - BV);
      sh.push(1);
      for (let r = 0; r < 4; r++)
        quad4(
          at(i, ra[r], WALL_T),
          at(i + 1, rb[r], WALL_T),
          at(i + 1, rb[r + 1], WALL_T),
          at(i, ra[r + 1], WALL_T),
          NA,
          NB,
          sh[r],
          sh[r],
          sh[r + 1],
          sh[r + 1],
        );
      const BA = norm3([NA[0], 1, NA[2]]),
        BB = norm3([NB[0], 1, NB[2]]);
      quad4(
        at(i, h - BV, WALL_T),
        at(i + 1, h - BV, WALL_T),
        at(i + 1, h, WALL_T - BV),
        at(i, h, WALL_T - BV),
        BA,
        BB,
        1,
        1,
        1,
        1,
      );
      if (s === 1) {
        const o = (k, t) => [P0[k][0] + off[k][0] * t, h, P0[k][1] + off[k][1] * t],
          t = WALL_T - BV,
          U = [0, 1, 0];
        quad4(o(i, t), o(i + 1, t), o(i + 1, -t), o(i, -t), U, U, 1, 1, 1, 1);
      }
    }
  for (const [k, d] of [
    [0, -1],
    [n - 1, 1],
  ]) {
    const D = dir[k ? n - 2 : 0],
      N = [D[0] * d, 0, D[1] * d],
      at = (y, s) => [P0[k][0] + off[k][0] * s * WALL_T, y, P0[k][1] + off[k][1] * s * WALL_T],
      y = [G[k] - (p.thumb ? 0 : 1.2), G[k], G[k] + 0.55, h],
      sh = [0.6, 0.66, 1, 1];
    for (let r = 0; r < 3; r++)
      quad4(at(y[r], 1), at(y[r], -1), at(y[r + 1], -1), at(y[r + 1], 1), N, N, sh[r], sh[r], sh[r + 1], sh[r + 1]);
  }
  return (p._mesh = finishMesh(L, h / 2, true));
}
function wallFree(p) {
  if (p._mesh) {
    g.deleteBuffer(p._mesh[0]);
    p._mesh = null;
  }
}
// (x,z)에서 가장 가까운 벽 위의 점들
function wallNear(p, x, z, r, fn) {
  if (abs(x - p.x) > p._R + r || abs(z - p.z) > p._R + r) return;
  const w = wallWorld(p);
  for (let i = 1; i < w.length; i++) {
    const a = w[i - 1],
      b = w[i],
      ux = b[0] - a[0],
      uz = b[1] - a[1],
      t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1)),
      nx = a[0] + ux * t,
      nz = a[1] + uz * t;
    if (hypot(x - nx, z - nz) < r) fn(nx, nz);
  }
}

// ---------- 그은 선 다듬기 ----------
function wallRDP(p, e) {
  if (p.length < 3) return p.slice();
  const a = p[0],
    b = p[p.length - 1],
    l = hypot(b[0] - a[0], b[1] - a[1]);
  let m = 0,
    k = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d =
      l < 1e-3
        ? hypot(p[i][0] - a[0], p[i][1] - a[1])
        : abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l;
    if (d > m) {
      m = d;
      k = i;
    }
  }
  return m < e
    ? [a, b]
    : wallRDP(p.slice(0, k + 1), e)
        .slice(0, -1)
        .concat(wallRDP(p.slice(k), e));
}
function wallFit(raw) {
  const q = wallRDP(raw, 0.32),
    ang = i => Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]);
  let hard = true;
  for (let i = 1; i < q.length - 1; i++) if (abs(wrapA(ang(i) - ang(i - 1))) < 0.85) hard = false;
  // 접은 선이 실제로 그은 선에서 많이 벗어나면 곡선으로 봄
  if (hard)
    for (const r of raw) {
      let m = 1e9;
      for (let i = 1; i < q.length; i++) {
        const a = q[i - 1],
          b = q[i],
          ux = b[0] - a[0],
          uz = b[1] - a[1],
          L = hypot(ux, uz) || 1,
          t = clamp(((r[0] - a[0]) * ux + (r[1] - a[1]) * uz) / (L * L));
        m = Math.min(m, hypot(r[0] - a[0] - ux * t, r[1] - a[1] - uz * t) - Math.max(0.13, L * 0.035));
      }
      if (m > 0) {
        hard = false;
        break;
      }
    }
  if (hard) {
    // 직선·직각 벽: 각도를 반듯하게 맞춤
    const o = [q[0]];
    let pa = null;
    for (let i = 0; i < q.length - 1; i++) {
      let a = ang(i);
      const base = pa === null ? -yaw : pa,
        st = pa === null ? PI / 4 : PI / 2,
        s = base + Math.round((a - base) / st) * st;
      if (abs(wrapA(a - s)) < (pa === null ? 0.16 : 0.4)) a = s;
      const L = o[i],
        dx = q[i + 1][0] - L[0],
        dz = q[i + 1][1] - L[1],
        l = dx * cos(a) + dz * sin(a);
      o.push([L[0] + cos(a) * l, L[1] + sin(a) * l]);
      pa = a;
    }
    return o;
  }
  let s = wallRDP(raw, 0.14);
  for (let k = 0; k < 3; k++) {
    const o = [s[0]];
    for (let i = 0; i < s.length - 1; i++) {
      const a = s[i],
        b = s[i + 1];
      if (i) o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      if (i < s.length - 2) o.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    o.push(s[s.length - 1]);
    s = o;
  }
  return s.filter((p, i) => !i || i === s.length - 1 || hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) > 0.04);
}

// ---------- 브러시 ----------
const Wall = { on: false, stroke: null };
const wallHint = document.getElementById('wallHint');
function setWall(o) {
  if (o === Wall.on) return;
  Wall.on = o;
  if (!o && Wall.stroke) wallCancel();
  document.body.classList.toggle('walling', o);
  if (o) {
    editSelect(null);
    wallHint.textContent = '바닥을 그으면 벽이 서요';
  }
  deckUI();
}
// 이미 있는 벽 끝에 가까우면 딱 붙임
function wallSnap(q, skip) {
  let b = q,
    bd = 0.95;
  for (const p of Props.list) {
    if (p.type !== 'wall' || p === skip) continue;
    const w = wallWorld(p);
    for (const e of [w[0], w[w.length - 1]]) {
      const d = hypot(e[0] - q[0], e[1] - q[1]);
      if (d < bd) {
        bd = d;
        b = e.slice();
      }
    }
  }
  return b;
}
function wallDown(e) {
  if (e.pointerType === 'touch') {
    const o = [...contacts.values()].filter(v => v.touch);
    if (o.length) {
      if (Wall.stroke) {
        Wall.stroke.a.wall = false;
        wallCancel();
      }
      return false;
    }
  } // 두 번째 손가락 = 카메라
  const hit = rayGround(e.clientX, e.clientY),
    a = { wall: true, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, btn: 0 };
  contacts.set(e.pointerId, a);
  try {
    c.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (hit) {
    Hist.commit();
    Wall.stroke = { a, raw: [wallSnap(clampZone(hit.x, hit.z))], len: 0, p: null };
  }
  return true;
}
function wallMove(a, e) {
  a.x = e.clientX;
  a.y = e.clientY;
  const s = Wall.stroke;
  if (!s || s.a !== a || s.len > 60) return;
  const hit = rayGround(e.clientX, e.clientY);
  if (!hit) return;
  const q = clampZone(hit.x, hit.z),
    l = s.raw[s.raw.length - 1],
    d = hypot(q[0] - l[0], q[1] - l[1]);
  if (d < 0.1) return;
  s.raw.push(q);
  s.len += d;
  if (s.len > 0.45) wallApply(s, wallFit(s.raw));
}
function wallApply(s, w) {
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const [x, z] of w) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    meta = { pts: w.map(p => [r3(p[0] - x), r3(p[1] - z)]) };
  if (!s.p) {
    s.p = Props.add('wall', x, z, { meta });
    s.p._drag = true;
    s.p._sink = -(WALL_H - 0.22);
  } else Props.update(s.p, { x, z, meta });
}
function wallCancel() {
  const s = Wall.stroke;
  Wall.stroke = null;
  if (s && s.p) {
    s.p._drag = false;
    Props.remove(s.p);
    Hist.commit();
  }
}
function wallUp(a, e) {
  const s = Wall.stroke;
  if (!s || s.a !== a) return;
  if (e.type !== 'pointerup' || !s.p) {
    wallCancel();
    return;
  }
  Wall.stroke = null;
  const w = wallFit(s.raw),
    n = w.length - 1,
    end = wallSnap(w[n], s.p);
  if (end !== w[n]) {
    w[n] = end;
  }
  if (n < 1 || wallDivide(w).length < 2 || s.len < 0.6) {
    Wall.stroke = s;
    wallCancel();
    return;
  }
  wallApply(s, w);
  s.p._rise = performance.now();
  document.body.classList.add('walled');
}
// 놓으면 땅에서 천천히 솟아오름
function wallFrame() {
  for (const p of Props.list)
    if (p._rise) {
      const t = clamp((performance.now() - p._rise) / 900),
        e = 1 - Math.pow(1 - t, 3);
      p._sink = -(p.meta.h - (isStruct(p) ? 1 : 0.22)) * (1 - e);
      if (t >= 1) {
        p._rise = 0;
        p._sink = 0;
        p._drag = false;
        Hist.commit();
      }
      propTouchShadow(p);
    }
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') setWall(false);
});
