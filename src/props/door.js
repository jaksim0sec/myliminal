// 문. 어디든 놓는 소품. 다가가면 열리고 지나갈 수 있음 / 떠 있는 문은 기울어 천천히 흔들림
//   나중에 cat:'link'(다른 공간으로 가는 문)도 이 모델을 그대로 씀
const DOOR_M = (() => {
  // [틀, 문짝] 정점. 문짝은 경첩이 원점
  const out = [[], []],
    q = (a, b, c0, d, n, l) => {
      for (const p of [a, b, c0, a, c0, d]) out[l].push([l ? p[0] + 0.45 : p[0], p[1], p[2]], n);
    };
  const bx = (x0, x1, y0, y1, z0, z1, l = 0) => {
    q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], l);
    q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0], l);
    q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], l);
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], l);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], l);
    q([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], l);
  };
  for (const s of [-1, 1]) {
    bx(s < 0 ? -0.545 : 0.45, s < 0 ? -0.45 : 0.545, -0.12, 2.195, -0.075, 0.075);
    bx(s < 0 ? -0.575 : 0.53, s < 0 ? -0.53 : 0.575, -0.12, 2.225, -0.09, 0.09);
    bx(s < 0 ? -0.45 : 0.435, s < 0 ? -0.435 : 0.45, 0, 2.1, -0.02, 0.03);
  }
  bx(-0.45, 0.45, 2.1, 2.195, -0.075, 0.075);
  bx(-0.575, 0.575, 2.18, 2.225, -0.09, 0.09);
  bx(-0.45, 0.45, 2.085, 2.1, -0.02, 0.03);
  bx(-0.45, 0.45, -0.02, 0.02, -0.075, 0.075);
  const xs = [-0.44, -0.34, -0.045, 0.045, 0.34, 0.44],
    ys = [0.035, 0.22, 0.86, 0.98, 1.52, 1.62, 1.94, 2.08],
    Th = 0.022;
  for (const s of [1, -1]) {
    const z = Th * s,
      n = [0, 0, s];
    for (let j = 0; j < ys.length - 1; j++)
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i],
          b = xs[i + 1],
          c0 = ys[j],
          d = ys[j + 1];
        if (!(i % 2 && j % 2)) {
          q([a, c0, z], [b, c0, z], [b, d, z], [a, d, z], n, 1);
          continue;
        }
        let r = [a, b, c0, d, z];
        for (const [e, zz] of [
          [0.012, Th - 0.013],
          [0.018, Th - 0.013],
          [0.045, Th - 0.004],
        ]) {
          const k = [a + e, b - e, c0 + e, d - e, zz * s],
            nz = (zz * s - r[4]) * s,
            up = nz < 0 ? 1 : nz > 0 ? -1 : 0,
            m = up * 0.72,
            mz = up ? 0.7 * s : s;
          const [A1, B1, C1, D1, Z1] = r,
            [a2, b2, c2, d2, z2] = k;
          q([A1, C1, Z1], [A1, D1, Z1], [a2, d2, z2], [a2, c2, z2], [m, 0, mz], 1);
          q([B1, C1, Z1], [B1, D1, Z1], [b2, d2, z2], [b2, c2, z2], [-m, 0, mz], 1);
          q([A1, C1, Z1], [B1, C1, Z1], [b2, c2, z2], [a2, c2, z2], [0, m, mz], 1);
          q([A1, D1, Z1], [B1, D1, Z1], [b2, d2, z2], [a2, d2, z2], [0, -m, mz], 1);
          r = k;
        }
        q([r[0], r[2], r[4]], [r[1], r[2], r[4]], [r[1], r[3], r[4]], [r[0], r[3], r[4]], n, 1);
      }
  }
  bx(-0.44, -0.4399, 0.035, 2.08, -Th, Th, 1);
  bx(0.4399, 0.44, 0.035, 2.08, -Th, Th, 1);
  bx(-0.44, 0.44, 2.0799, 2.08, -Th, Th, 1);
  out.knob = [];
  const sv = out[1];
  out[1] = out.knob;
  for (const s of [1, -1]) {
    bx(0.352, 0.388, 0.94, 1.08, s > 0 ? Th : -Th - 0.008, s > 0 ? Th + 0.008 : -Th, 1);
    bx(0.362, 0.378, 1, 1.016, s > 0 ? Th : -Th - 0.05, s > 0 ? Th + 0.05 : -Th, 1);
    bx(0.25, 0.38, 1, 1.018, s > 0 ? Th + 0.038 : -Th - 0.052, s > 0 ? Th + 0.052 : -Th - 0.038, 1);
  }
  out[1] = sv;
  return out;
})();
const doorMs = new Map();
function doorPart(col, part) {
  const key = col + '|' + part;
  let m = doorMs.get(key);
  if (m) return m;
  const L = [],
    cc = rgb(DOOR_COLS[col] || DOOR_COLS[0], 1.2),
    put = (a, c0, mt) => {
      for (let i = 0; i < a.length; i += 2) v(a[i], c0, 13, mt, L, npack(norm3(a[i + 1])));
    };
  if (part) (put(DOOR_M[1], cc, 4), put(DOOR_M.knob, rgb(0x8d8a84), 1));
  else put(DOOR_M[0], cc, 4);
  m = mesh(L);
  m.L = L;
  m.raw = { A: Float32Array.from(L), marks: [], ground: !part };
  doorMs.set(key, m);
  return m;
}
// 고르기·서랍용: 틀+문짝을 합친 메시. 떠 있는 문은 기울임까지 구워 넣음
const doorTilt = p => {
  const h = hashI((p.meta.sd || 0) * 17 + 5, 71),
    k = hashI((p.meta.sd || 0) * 31 + 2, 13);
  return [(h - 0.5) * 1.1, (k - 0.5) * 1.9];
};
function doorWhole(p) {
  const fly = p.type === 'door-fly',
    ang = fly ? 0.55 + hashI((p.meta.sd || 0) * 7, 3) * 1.2 : 0.5,
    key = [p.type, p.meta.c, fly ? p.meta.sd : 0].join();
  let m = doorMs.get(key);
  if (m) return m;
  const a = doorPart(p.meta.c, 0).L,
    b = doorPart(p.meta.c, 1).L,
    L = a.slice(),
    ca = cos(ang),
    sa = sin(ang);
  const un = q => {
    q = -q - 1;
    const ox = Math.floor(q / 4096),
      n = [(ox / 4095) * 2 - 1, ((q - ox * 4096) / 4095) * 2 - 1];
    n[2] = 1 - abs(n[0]) - abs(n[1]);
    if (n[2] < 0) {
      const x = (1 - abs(n[1])) * (n[0] >= 0 ? 1 : -1),
        y = (1 - abs(n[0])) * (n[1] >= 0 ? 1 : -1);
      n[0] = x;
      n[1] = y;
    }
    return norm3(n);
  };
  for (let i = 0; i < b.length; i += 9) {
    const n = un(b[i + 8]);
    L.push(
      ca * b[i] + sa * b[i + 2] - 0.45,
      b[i + 1],
      -sa * b[i] + ca * b[i + 2],
      ...b.slice(i + 3, i + 8),
      npack([ca * n[0] + sa * n[2], n[1], -sa * n[0] + ca * n[2]]),
    );
  }
  if (fly) {
    const [tx, tz] = doorTilt(p),
      c1 = cos(tx),
      s1 = sin(tx),
      c2 = cos(tz),
      s2 = sin(tz),
      R = q => {
        const x = c2 * q[0] - s2 * q[1],
          y = s2 * q[0] + c2 * q[1];
        return [x, c1 * y - s1 * q[2], s1 * y + c1 * q[2]];
      };
    for (let i = 0; i < L.length; i += 9) {
      const q = R([L[i], L[i + 1] - 1.1, L[i + 2]]),
        n = R(un(L[i + 8]));
      L[i] = q[0];
      L[i + 1] = q[1] + 1.1;
      L[i + 2] = q[2];
      L[i + 8] = npack(n);
    }
  }
  m = finishMesh(L, 1.1);
  doorMs.set(key, m);
  return m;
}
function doorDraw(p, flat) {
  g.uniform1f(u('objS'), p.s);
  if (p.type === 'door-fly') {
    const t = performance.now() * 0.001,
      sd = p._seed * 9;
    g.uniform1f(u('rotY'), p.yaw + (flat ? 0 : 0.05 * sin(t * 0.31 + sd)));
    g.uniform3f(u('shift'), p.x, p.y + (flat ? 0 : 0.09 * sin(t * 0.5 + sd)), p.z);
    draw(doorWhole(p));
    return;
  }
  g.uniform1f(u('rotY'), p.yaw);
  g.uniform3f(u('shift'), p.x, p.y, p.z);
  craftWant(doorPart(p.meta.c, 0));
  draw(doorPart(p.meta.c, 0));
  const o = -0.45 * p.s;
  g.uniform1f(u('rotY'), p.yaw + (p._open ?? 0.42));
  g.uniform3f(u('shift'), p.x + cos(p.yaw) * o, p.y, p.z - sin(p.yaw) * o);
  craftWant(doorPart(p.meta.c, 1));
  draw(doorPart(p.meta.c, 1));
}
registerProp({
  id: 'door',
  name: '문',
  cat: 'link',
  radius: 0.62,
  height: 2.22,
  scale: [0.6, 2.6],
  meta: { c: 0 },
  build: () => {},
  own: doorWhole,
  paint: doorDraw,
});
registerProp({
  id: 'door-fly',
  name: '떠 있는 문',
  cat: 'deco',
  radius: 0.8,
  height: 2.22,
  scale: [0.5, 3],
  h0: 2.6,
  meta: { c: 0, sd: 1 },
  build: () => {},
  own: doorWhole,
  paint: doorDraw,
});
// 다가간 쪽에서 밀고 들어가듯 열림
function doorFrame(dt) {
  let ch = 0;
  for (const p of Props.list) {
    if (p.type !== 'door') continue;
    const dx0 = X - p.x,
      dz0 = Z - p.z,
      r = hypot(dx0, dz0);
    if (p._open === undefined) p._open = 0.42;
    if (r > 14 && abs(p._open - 0.42) < 0.002) continue;
    const lz = sin(p.yaw) * dx0 + cos(p.yaw) * dz0;
    if (r > 1.1 * p.s || !p._side) p._side = lz >= 0 ? 1 : -1;
    const to = r < 2.2 * p.s && !UI.editMode ? 1.5 * p._side : 0.42,
      n = lerp(p._open, to, 1 - Math.exp(-dt * 3.4));
    if (abs(n - p._open) > 0.0006) {
      p._open = n;
      p._od = (p._od || 0) + dt;
      if (p._od > 0.1) {
        p._od = 0;
        propTouchShadow(p);
      }
    } else if (p._od) {
      p._od = 0;
      propTouchShadow(p);
    }
  }
}
function doorPosts(p, out) {
  for (const e of [-0.5, 0.5]) out.push([p.x + cos(p.yaw) * e * p.s, p.z - sin(p.yaw) * e * p.s, 0.1 * p.s + 0.17]);
}
