// 정점 버퍼와 모델링 프리미티브 (v, tri, surface, ball, tube...) — 소품 모델이 공유
let A = [],
  B = [],
  rgb = (v, l = 1) => [((v >> 16) * l) / 255, (((v >> 8) & 255) * l) / 255, ((v & 255) * l) / 255];
function v(p, c, k = 0, r = 0, b = A, gp = 0) {
  b.push(p[0], p[1], p[2], c[0], c[1], c[2], k, r, gp);
}
function gpack(gx, gz) {
  return 1 + Math.round(clamp(gx * 256 + 2048, 0, 4095)) * 4096 + Math.round(clamp(gz * 256 + 2048, 0, 4095));
}
function tri(a, b, d, c, k = 0) {
  v(a, c, k);
  v(b, c, k);
  v(d, c, k);
}
function mesh(a) {
  let b = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, b);
  g.bufferData(g.ARRAY_BUFFER, a instanceof Float32Array ? a : new Float32Array(a), g.STATIC_DRAW);
  return [b, a.length / 9];
}
// 세 번째 칸이 있으면 마감한 소품(craft.js): 점마다 4칸이 더 붙어 있음
function draw([b, m, fine], mode = 4, count = m) {
  g.bindBuffer(g.ARRAY_BUFFER, b);
  for (let i = 0; i < 3; i++) {
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, 3, g.FLOAT, false, fine ? 52 : 36, i * 12);
  }
  if (fine) {
    g.enableVertexAttribArray(3);
    g.vertexAttribPointer(3, 4, g.FLOAT, false, 52, 36);
  } else g.vertexAttrib4f(3, 0, 0, 0, 0);
  g.drawArrays(mode, 0, count);
  if (fine) g.disableVertexAttribArray(3);
}

const rocks = [
  [-3, -1],
  [5, -10],
  [5, -24],
  [-5, -18],
  [-4, 4],
  [3, -7],
  [-5, -27],
  [6, -27],
];
function soil(x, z) {
  return noise(x * 0.38, z * 0.38) * 0.69 + 0.31 * noise(x * 1.14, z * 1.14);
}
function mix3(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
function groundColor(x, z, y, gx, gz) {
  let f = soil(x, z),
    d = edge(x, z),
    s = hypot(gx, gz);
  let c = rgb(f > 0.63 ? 0xa8ce4b : f > 0.43 ? 0x83bf4a : 0x66ad50, 0.94);
  if(TerrainTheme.id==='garden') c=mix3(c,rgb(0x819657),.62);
  if(TerrainTheme.id==='plaza') c=mix3(c,rgb(0x879b69),.58);
  if(TerrainTheme.id==='winter') c=mix3(c,rgb(0xd0dad7),.86);
  c = mix3(c, [0.6, 0.72, 0.44], smooth(3.5, 10, y) * 0.42);
  let rock = smooth(0.78, 1.55, s + 0.3 * (noise(x * 0.7, z * 0.7) - 0.5));
  if (rock > 0) c = mix3(c, rgb(noise(x * 0.3, z * 0.9) > 0.5 ? 0x9c8a66 : 0x84775d), rock * 0.86);
  let sand = smooth(0.12, -0.34, y);
  if (sand > 0) c = mix3(c, rgb(0xd9c891), sand);
  let wet = smooth(-0.36, -0.55, y);
  if (wet > 0) {
    let dn = noise(x * 0.23 + 5, z * 0.23 + 9),
      sn = noise(x * 0.9, z * 0.9);
    let uc = mix3(rgb(0xcdb98b), rgb(0x8e7956), smooth(0.35, 0.78, dn));
    uc = mix3(uc, rgb(0x6f6b4e), smooth(-1.3, -3, y) * 0.6);
    uc = mix3(uc, rgb(0x5d7846), smooth(0.62, 0.82, sn) * smooth(-0.6, -1.5, y) * 0.55);
    c = mix3(c, uc, wet);
  }
  let blend = smooth(-0.17, 0.24, d + 0.16 * (R() - 0.5)),
    dirt = rgb(0xe0b871, 0.87 + R() * 0.1);
  return mix3(dirt, c, blend);
}
let K = 7,
  origin = null,
  angle = Math.PI;
function world([x, y, z]) {
  return origin
    ? [origin[0] + x * cos(angle) + z * sin(angle), origin[1] + y, origin[2] + z * cos(angle) - x * sin(angle)]
    : [x, y, z];
}
let XF = p => p,
  MATR = 0;
function npack(n) {
  let a = abs(n[0]) + abs(n[1]) + abs(n[2]) || 1,
    x = n[0] / a,
    y = n[1] / a;
  if (n[2] < 0) {
    const ox = (1 - abs(y)) * (x >= 0 ? 1 : -1),
      oy = (1 - abs(x)) * (y >= 0 ? 1 : -1);
    x = ox;
    y = oy;
  }
  return -(1 + Math.round((x * 0.5 + 0.5) * 4095) * 4096 + Math.round((y * 0.5 + 0.5) * 4095));
}
// 정령 전용 빠른 길. 매 장면 새로 만드는 몸이라 배열을 새로 잡지 않고 한 자리에 계속 씀
//   점은 격자마다 한 번만 구하고, 법선은 옆 점들과의 차이로 구함
const Body = { on: false, lx: 0, lz: 0, buf: new Float32Array(9 * 40000), n: 0, p: new Float32Array(3 * 49 * 33), q: new Float32Array(49 * 33), c: new Float32Array(3 * 49 * 33) };
// knit: fn이 [x,y,z,코,단,끝에서 거리]를 돌려줌. 색 대신 이 셋을 싣고, 색은 MATR에 담아 셰이더가 뜨개질을 그림
function bodySurface(fn, n, m, col, knit) {
  const P = Body.p,
    U = Body.c,
    N = Body.q,
    w = n + 1,
    ca = cos(angle),
    sa = sin(angle),
    r = (col >> 16) / 255,
    gr = ((col >> 8) & 255) / 255,
    b = (col & 255) / 255,
    [ox, oy, oz] = origin;
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const o = (j * w + i) * 3,
        q = i === n && !knit ? null : fn((T * i) / n, j / m);
      if (knit) for (let k = 0; k < 3; k++) U[o + k] = q[3 + k];
      if (q) {
        // 발은 땅에 두고 위로 갈수록 기울임
        const h = q[1] > 0.2 ? q[1] - 0.2 : 0;
        q[0] += Body.lx * h;
        q[2] += Body.lz * h;
        P[o] = ox + q[0] * ca + q[2] * sa;
        P[o + 1] = oy + q[1];
        P[o + 2] = oz + q[2] * ca - q[0] * sa;
      } else for (let k = 0; k < 3; k++) P[o + k] = P[o - n * 3 + k];
    }
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const a = (j * w + ((i + 1) % n)) * 3,
        c = (j * w + ((i + n - 1) % n)) * 3,
        d = (Math.min(j + 1, m) * w + i) * 3,
        e = (Math.max(j - 1, 0) * w + i) * 3;
      let ux = P[a] - P[c],
        uy = P[a + 1] - P[c + 1],
        uz = P[a + 2] - P[c + 2];
      if (ux * ux + uy * uy + uz * uz < 1e-9) {
        // 끝이 한 점으로 모인 자리: 바로 옆 줄의 방향을 빌림
        const s = (j ? -w : w) * 3;
        ux = P[a + s] - P[c + s];
        uy = P[a + s + 1] - P[c + s + 1];
        uz = P[a + s + 2] - P[c + s + 2];
      }
      const vx = P[d] - P[e],
        vy = P[d + 1] - P[e + 1],
        vz = P[d + 2] - P[e + 2];
      let x = uy * vz - uz * vy,
        y = uz * vx - ux * vz;
      const z = ux * vy - uy * vx,
        l = abs(x) + abs(y) + abs(z) || 1;
      x /= l;
      y /= l;
      if (z < 0) {
        const t = (1 - abs(y)) * (x >= 0 ? 1 : -1);
        y = (1 - abs(x)) * (y >= 0 ? 1 : -1);
        x = t;
      }
      N[j * w + i] = -(1 + Math.round((x * 0.5 + 0.5) * 4095) * 4096 + Math.round((y * 0.5 + 0.5) * 4095));
    }
  if (Body.n + n * m * 54 > Body.buf.length) {
    const s = new Float32Array(Body.buf.length * 2);
    s.set(Body.buf);
    Body.buf = s;
  }
  const B = Body.buf;
  let o = Body.n;
  const put = k => {
    B[o++] = P[k * 3];
    B[o++] = P[k * 3 + 1];
    B[o++] = P[k * 3 + 2];
    B[o++] = knit ? U[k * 3] : r;
    B[o++] = knit ? U[k * 3 + 1] : gr;
    B[o++] = knit ? U[k * 3 + 2] : b;
    B[o++] = K;
    B[o++] = MATR;
    B[o++] = N[k];
  };
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = j * w + i;
      put(a);
      put(a + 1);
      put(a + w);
      put(a + w);
      put(a + 1);
      put(a + w + 1);
    }
  Body.n = o;
}
function surface(fn, n, m, col) {
  if (Body.on) return bodySurface(fn, n, m, col);
  const q = (a, b) => world(XF(fn((T * a) / n, b / m)));
  if (K !== 6 && K < 13) {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        let a = q(i, j),
          b = q(i + 1, j),
          d = q(i, j + 1),
          e = q(i + 1, j + 1);
        let c = rgb(col, 0.72 + (0.32 * (j + 0.5)) / m - 0.15 * sin((T * i) / n));
        tri(a, b, d, c, K);
        tri(d, b, e, c, K);
      }
    return;
  }
  const g0 = A.length / 9;
  const cf = typeof col === 'function' ? col : null,
    c = cf ? null : rgb(col),
    G = [];
  for (let j = 0; j <= m; j++) {
    const row = (G[j] = []);
    for (let i = 0; i <= n; i++) {
      const jj = Math.min(Math.max(j, 0.04), m - 0.04);
      const du = sub3(q(i + 0.25, jj), q(i - 0.25, jj)),
        dv = sub3(q(i, Math.min(jj + 0.25, m)), q(i, Math.max(jj - 0.25, 0)));
      row[i] = [q(i, j), npack(norm3(cross3(du, dv))), cf ? cf(j / m) : c];
    }
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = G[j][i],
        b = G[j][i + 1],
        d = G[j + 1][i],
        e = G[j + 1][i + 1];
      for (const [p, np, cc] of [a, b, d, d, b, e]) v(p, cc, K, K === 15 ? clamp((p[1] - lampLow) / 0.12) : MATR, A, np);
    }
  if (K === 13) {
    partsOpen();
    Parts.g.push([g0, A.length / 9]);
  }
}
let lampLow = 0;
function facet(a, b, d, col) {
  a = world(XF(a));
  b = world(XF(b));
  d = world(XF(d));
  const np = npack(norm3(cross3(sub3(b, a), sub3(d, a)))),
    c = rgb(col);
  v(a, c, K, MATR, A, np);
  v(b, c, K, MATR, A, np);
  v(d, c, K, MATR, A, np);
}
function ball(x, y, z, w, h, d, col, n = 10) {
  surface((a, b) => [x + w * sin(a) * sin(PI * b), y - h * cos(PI * b), z + d * cos(a) * sin(PI * b)], n, n / 2, col);
}
function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm3(v) {
  let l = hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function tube(a, b, r0, r1, col, n = 12) {
  const d = sub3(b, a),
    ax = norm3(d),
    uu = norm3(cross3(ax, abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    ww = cross3(ax, uu),
    fine = K === 13;
  if (fine) {
    const o = world(XF(a)),
      f = q => norm3(sub3(world(XF(v3add(a, q))), o));
    partMark(o, f(ax), f(uu), f(ww));
  }
  surface(
    (ang, t) => {
      const r = r0 + (r1 - r0) * t,
        c = cos(ang) * r,
        sn = sin(ang) * r;
      return [
        a[0] + d[0] * t + uu[0] * c + ww[0] * sn,
        a[1] + d[1] * t + uu[1] * c + ww[1] * sn,
        a[2] + d[2] * t + uu[2] * c + ww[2] * sn,
      ];
    },
    n,
    1,
    col,
  );
  if (!fine) return;
  // 끝이 뚫려 보이지 않게 막음
  if (n > 5)
    for (const [p, r] of [
      [a, r0],
      [b, r1],
    ]) {
      if (r < 0.004) continue;
      const q = i => v3add(v3add(p, uu, cos((T * i) / n) * r), ww, sin((T * i) / n) * r);
      for (let i = 1; i < n - 1; i++) p === a ? facet(q(0), q(i + 1), q(i), col) : facet(q(0), q(i), q(i + 1), col);
    }
  partMark();
}
function torus(x, y, z, R0, r, col, n = 24, m = 8) {
  surface(
    (a, u) => {
      const c = R0 + r * cos(u * T);
      return [x + sin(a) * c, y + r * sin(u * T), z + cos(a) * c];
    },
    n,
    m,
    col,
  );
}
function rod(x, y, z, u, t, s, w, r, col) {
  surface(
    (a, b) => [x + (u - x) * b + sin(a) * (w + (r - w) * b), y + (t - y) * b, z + (s - z) * b + cos(a) * (w + (r - w) * b)],
    K === 6 ? 28 : 12,
    K === 6 ? 3 : 1,
    col,
  );
}
function box(x, y, z, w, h, d, col) {
  let p = i => world([x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2]);
  for (let [i, j, k, l, f] of [
    [0, 1, 5, 4, 0.5],
    [2, 3, 7, 6, 1.16],
    [0, 2, 6, 4, 0.83],
    [1, 3, 7, 5, 0.63],
    [4, 5, 7, 6, 0.77],
    [0, 1, 3, 2, 0.75],
  ]) {
    tri(p(i), p(j), p(k), rgb(col, f), K);
    tri(p(i), p(k), p(l), rgb(col, f), K);
  }
}
