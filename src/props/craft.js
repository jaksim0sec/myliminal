// 소품 마감. 모델 코드가 쌓은 삼각형을 받아 모든 소품에 똑같이 해 주는 일
//   부품 결   상자·막대마다 자기 좌표(긴 쪽이 x)와 번호를 가짐 → 나뭇결이 널빤지마다 다르고 길이 방향으로 흐름
//   틈 그늘   소품을 작은 칸으로 채워 놓고 점마다 바깥이 얼마나 트였는지 재서 구석을 어둡게 (한 번만 재서 점에 적음)
//   모서리    obox가 얇게 깎아 놓은 자리를 표시해서 빛이 맺히고 손때가 타게
//   점마다 4칸을 더 실음: 부품 좌표 xyz + (1 + 그늘 0~63 + 모서리 0~15 ×64 + 번호 0~63 ×1024)
let Parts = { a: null, l: [], n: 0, g: [] };
const PART0 = { o: [0, 0, 0], x: [0, 1, 0], y: [1, 0, 0], z: [0, 0, 1], sd: 0, w: 0 };
const partsOpen = () => Parts.a !== A && (Parts = { a: A, l: [], n: 0, g: [] });
// 지금부터 쌓는 점은 이 부품에 속함. 없으면 소품 전체 좌표(결이 위로 흐름)
function partMark(o, x, y, z, w = 0, sd) {
  partsOpen();
  const i = A.length / 9;
  if (!o) {
    Parts.l.push([i, PART0]);
    return 0;
  }
  if (sd === undefined) sd = 1 + (Parts.n++ % 63);
  Parts.l.push([i, { o, x, y, z, sd, w }]);
  return sd;
}
const CRAFT = { bevel: true, on: true, q: [] };
// 모서리를 깎은 상자. 깎은 면의 법선을 양옆 면에서 빌려 와 둥글게 보임
function bevelBox(c0, ux, uy, uz, col) {
  const F = p => world(XF(p)),
    o = F(c0),
    ax = [ux, uy, uz].map(q => sub3(F(v3add(c0, q)), o)),
    ln = ax.map(q => hypot(...q)),
    mn = Math.min(...ln),
    mx = Math.max(...ln);
  if (mn < 1e-5) return false;
  const b = mn < 0.0045 || !CRAFT.bevel ? 0 : Math.min(mn * 0.42, 0.005 + 0.008 * Math.min(1, mx)),
    d = ax.map((q, i) => q.map(t => t / ln[i])),
    nr = [0, 1, 2].map(i => {
      const q = norm3(cross3(d[(i + 1) % 3], d[(i + 2) % 3]));
      return q[0] * d[i][0] + q[1] * d[i][1] + q[2] * d[i][2] < 0 ? q.map(t => -t) : q;
    }),
    cc = rgb(col),
    long = ln.indexOf(mx),
    k1 = (long + 1) % 3,
    k2 = (long + 2) % 3,
    np = {},
    N = (i, s) => (np[i * 2 + (s > 0 ? 1 : 0)] ??= npack(s > 0 ? nr[i] : nr[i].map(t => -t))),
    // 면 f에 놓인 꼭짓점. s는 세 축의 부호
    at = (f, s) => {
      const q = [o[0], o[1], o[2]];
      for (let i = 0; i < 3; i++) {
        const l = s[i] * (ln[i] - (i === f ? 0 : b));
        for (let j = 0; j < 3; j++) q[j] += d[i][j] * l;
      }
      return q;
    },
    put = (f, s) => v(at(f, s), cc, K, MATR, A, N(f, s[f]));
  const sd = partMark(o, d[long], d[k1], d[k2]);
  for (let f = 0; f < 3; f++)
    for (const s of [1, -1]) {
      const i = (f + 1) % 3,
        j = (f + 2) % 3,
        q = (a, e) => {
          const r = [0, 0, 0];
          r[f] = s;
          r[i] = a;
          r[j] = e;
          return r;
        };
      for (const [a, e] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ])
        put(f, q(a, e));
    }
  if (!b) {
    partMark();
    return true;
  }
  partMark(o, d[long], d[k1], d[k2], 1, sd);
  for (let t = 0; t < 3; t++) {
    const i = (t + 1) % 3,
      j = (t + 2) % 3;
    for (const si of [1, -1])
      for (const sj of [1, -1]) {
        const q = e => {
          const r = [0, 0, 0];
          r[t] = e;
          r[i] = si;
          r[j] = sj;
          return r;
        };
        put(i, q(-1));
        put(i, q(1));
        put(j, q(1));
        put(i, q(-1));
        put(j, q(1));
        put(j, q(-1));
      }
  }
  for (const a of [1, -1]) for (const e of [1, -1]) for (const h of [1, -1]) for (let f = 0; f < 3; f++) put(f, [a, e, h]);
  partMark();
  return true;
}
const nUnpack = q => {
  q = -q - 1;
  const ox = Math.floor(q / 4096);
  let x = (ox / 4095) * 2 - 1,
    y = ((q - ox * 4096) / 4095) * 2 - 1;
  const z = 1 - abs(x) - abs(y);
  if (z < 0) {
    const t = (1 - abs(y)) * (x >= 0 ? 1 : -1);
    y = (1 - abs(x)) * (y >= 0 ? 1 : -1);
    x = t;
  }
  const l = hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
// 삼각형들을 칸으로 채움. 단계마다 두 배로 뭉쳐서 먼 곳은 대충 봄
function* occGrid(A, sz, lo) {
  const N = 58,
    vs = Math.max(sz / (N - 6), 0.009),
    L = [],
    g0 = new Float32Array(N * N * N),
    o = lo.map(t => t - vs * 3);
  for (let i = 0; i < A.length; i += 27) {
    if (i % 16200 === 0) yield;
    if (A[i + 6] !== 13 && A[i + 6] !== 16) continue;
    const mt = A[i + 7];
    if (mt === 10) continue;
    const e1x = A[i + 9] - A[i],
      e1y = A[i + 10] - A[i + 1],
      e1z = A[i + 11] - A[i + 2],
      e2x = A[i + 18] - A[i],
      e2y = A[i + 19] - A[i + 1],
      e2z = A[i + 20] - A[i + 2],
      l1 = hypot(e1x, e1y, e1z),
      l2 = hypot(e2x, e2y, e2z),
      l3 = hypot(e1x - e2x, e1y - e2y, e1z - e2z),
      n = Math.min(80, Math.max(1, Math.ceil(Math.max(l1, l2, l3) / (vs * 0.8)))),
      ar = hypot(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x) / 2,
      add = Math.min(1, (ar / (vs * vs) / ((n + 1) * (n + 2) * 0.5)) * 1.6); // 잎처럼 작은 조각은 조금만 막음
    for (let a = 0; a <= n; a++)
      for (let b = 0; b <= n - a; b++) {
        const s = a / n,
          t = b / n,
          x = ((A[i] + e1x * s + e2x * t - o[0]) / vs) | 0,
          y = ((A[i + 1] + e1y * s + e2y * t - o[1]) / vs) | 0,
          z = ((A[i + 2] + e1z * s + e2z * t - o[2]) / vs) | 0;
        if (x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= N) continue;
        const k = (z * N + y) * N + x;
        g0[k] = Math.min(1, g0[k] + add);
      }
  }
  L.push([g0, N]);
  for (let l = 1; l < 4; l++) {
    const [p, m] = L[l - 1],
      w = m >> 1,
      q = new Float32Array(w * w * w);
    yield;
    for (let z = 0; z < w; z++)
      for (let y = 0; y < w; y++)
        for (let x = 0; x < w; x++) {
          let s = 0;
          for (let h = 0; h < 8; h++) s += p[((z * 2 + (h >> 2)) * m + y * 2 + ((h >> 1) & 1)) * m + x * 2 + (h & 1)];
          q[(z * w + y) * w + x] = Math.min(1, s * 0.21); // 얇은 판도 뭉칠수록 사라지지 않게
        }
    L.push([q, w]);
  }
  return { L, vs, o };
}
function occAt(G, l, x, y, z) {
  const [q, m] = G.L[l],
    k = 1 / (G.vs * (1 << l));
  x = (x - G.o[0]) * k - 0.5;
  y = (y - G.o[1]) * k - 0.5;
  z = (z - G.o[2]) * k - 0.5;
  const i = Math.floor(x),
    j = Math.floor(y),
    h = Math.floor(z);
  if (i < 0 || j < 0 || h < 0 || i > m - 2 || j > m - 2 || h > m - 2) return 0;
  x -= i;
  y -= j;
  z -= h;
  const a = (h * m + j) * m + i,
    b = a + m,
    c = a + m * m,
    d = c + m;
  return (
    ((q[a] * (1 - x) + q[a + 1] * x) * (1 - y) + (q[b] * (1 - x) + q[b + 1] * x) * y) * (1 - z) +
    ((q[c] * (1 - x) + q[c + 1] * x) * (1 - y) + (q[d] * (1 - x) + q[d + 1] * x) * y) * z
  );
}
// 점 p에서 법선 쪽 다섯 갈래로 나아가며 막힌 만큼 빼고 남은 빛 (0~1)
function openAt(G, px, py, pz, n) {
  const t = abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
    a = norm3(cross3(n, t)),
    b = cross3(n, a);
  let s = 0;
  px += n[0] * G.vs * 1.15;
  py += n[1] * G.vs * 1.15;
  pz += n[2] * G.vs * 1.15;
  for (let i = 0; i < 5; i++) {
    const ca = i ? [1, 0, -1, 0][i - 1] : 0,
      sa = i ? [0, 1, 0, -1][i - 1] : 0,
      f = i ? 0.62 : 1,
      e = i ? 0.785 : 0,
      dx = n[0] * f + (a[0] * ca + b[0] * sa) * e,
      dy = n[1] * f + (a[1] * ca + b[1] * sa) * e,
      dz = n[2] * f + (a[2] * ca + b[2] * sa) * e;
    let T0 = 1;
    for (let l = 0; l < 4; l++) {
      const d = G.vs * 1.7 * (1 << l);
      T0 *= 1 - Math.min(1, occAt(G, l, px + dx * d, py + dy * d, pz + dz * d) * 1.25) * (1 - l * 0.13);
    }
    s += T0 * (i ? 0.17 : 0.32);
  }
  return s;
}
const craftMat = m => m < 5.5 || (m > 7.5 && m < 9.5) || (m > 12.5 && m < 13.5);
// 마감까지 끝낸 점 버퍼 (13칸짜리). 너무 크거나 마감할 것이 없으면 null
//   오래 걸리는 일이라 중간중간 멈출 수 있게 나눠 둠
function* craftBuffer(A, marks, ground, groups = []) {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  let any = 0;
  for (let i = 0; i < A.length; i += 9) {
    if (A[i + 6] !== 13) continue;
    any++;
    for (let j = 0; j < 3; j++) {
      lo[j] = Math.min(lo[j], A[i + j]);
      hi[j] = Math.max(hi[j], A[i + j]);
    }
  }
  const sz = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  if (!any || !(sz < 9)) return null;
  const G = yield* occGrid(A, sz, lo);
  let O = new Float32Array(Math.max(4096, (A.length / 9) * 13 * 2)),
    on = 0,
    mi = 0,
    pt = PART0;
  const room = (90000 - A.length / 9) / 3; // 나눠서 늘려도 되는 삼각형 수
  let more = 0;
  // 둥근 면은 만든 방향에 따라 안쪽을 볼 때가 있음. 몇 점을 재서 더 트인 쪽을 겉으로 삼음
  const turn = groups.map(([i0, i1]) => {
    let s = 0;
    const st = Math.max(1, Math.floor((i1 - i0) / 28));
    for (let i = i0; i < i1; i += st) {
      const j = i * 9,
        n = nUnpack(A[j + 8]);
      s += openAt(G, A[j], A[j + 1], A[j + 2], n) - openAt(G, A[j], A[j + 1], A[j + 2], [-n[0], -n[1], -n[2]]);
    }
    return s < -0.3;
  });
  let gi = 0;
  const minE = Math.max(sz * 0.022, 0.012);
  const mk = (x, y, z, r, gr, b, n) => {
    const o = openAt(G, x, y, z, n);
    return { x, y, z, r, gr, b, n, o: ground ? o * (1 - 0.42 * Math.exp(-Math.max(y, 0) / 0.075)) : o };
  };
  const mid = (p, q) => mk((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, (p.r + q.r) / 2, (p.gr + q.gr) / 2, (p.b + q.b) / 2, p.n === q.n ? p.n : norm3([p.n[0] + q.n[0], p.n[1] + q.n[1], p.n[2] + q.n[2]]));
  const len = (p, q) => hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  const grow = () => {
    if (on + 39 < O.length) return;
    const q = new Float32Array(O.length * 2);
    q.set(O);
    O = q;
  };
  const vert = (x, y, z, r, gr, b, k, mt, np, o, w) => {
    const X = x - pt.o[0],
      Y = y - pt.o[1],
      Z = z - pt.o[2];
    O[on++] = x;
    O[on++] = y;
    O[on++] = z;
    O[on++] = r;
    O[on++] = gr;
    O[on++] = b;
    O[on++] = k;
    O[on++] = mt;
    O[on++] = np;
    O[on++] = X * pt.x[0] + Y * pt.x[1] + Z * pt.x[2];
    O[on++] = X * pt.y[0] + Y * pt.y[1] + Z * pt.y[2];
    O[on++] = X * pt.z[0] + Y * pt.z[1] + Z * pt.z[2];
    O[on++] = 1 + Math.round(clamp(o) * 63) + Math.round(w * 15) * 64 + pt.sd * 1024;
  };
  const emit = (p, q, r, mt, dep) => {
    const a = len(p, q),
      b = len(q, r),
      c = len(r, p),
      e = Math.max(a, b, c);
    if (dep < 9 && more < room && e > minE * 1.6) {
      // 가장 긴 변의 가운데가 양 끝에서 어림한 밝기와 다르면 나눔
      const [u0, w0, o0] = e === a ? [p, q, r] : e === b ? [q, r, p] : [r, p, q],
        m = mid(u0, w0);
      if (e > sz * 0.3 || abs(m.o - (u0.o + w0.o) / 2) > 0.035 || (ground && e > 0.14 && Math.min(p.y, q.y, r.y) < 0.14 && Math.max(p.y, q.y, r.y) > 0)) {
        more++;
        emit(u0, m, o0, mt, dep + 1);
        emit(m, w0, o0, mt, dep + 1);
        return;
      }
    }
    grow();
    for (const s of [p, q, r]) vert(s.x, s.y, s.z, s.r, s.gr, s.b, 13, mt, npack(s.n), s.o, pt.w);
  };
  for (let i = 0; i < A.length; i += 27) {
    if (i % 2700 === 0) yield;
    while (mi < marks.length && marks[mi][0] <= i / 9) pt = marks[mi++][1];
    const mt = A[i + 7],
      vi = i / 9;
    while (gi < groups.length && groups[gi][1] <= vi) gi++;
    const inG = gi < groups.length && groups[gi][0] <= vi;
    if (A[i + 6] !== 13 || !craftMat(mt)) {
      grow();
      for (let j = i; j < i + 27; j += 9) vert(A[j], A[j + 1], A[j + 2], A[j + 3], A[j + 4], A[j + 5], A[j + 6], A[j + 7], A[j + 8], 1, 0);
      continue;
    }
    const t = [];
    for (let j = i; j < i + 27; j += 9) {
      let n = j > i && A[j + 8] === A[i + 8] ? t[0].n : nUnpack(A[j + 8]);
      if (inG && turn[gi] && !(j > i && n === t[0].n)) n = [-n[0], -n[1], -n[2]];
      // 낱장으로 붙인 조각도 트인 쪽이 겉
      if (!inG && pt === PART0 && j === i) {
        const b = [-n[0], -n[1], -n[2]];
        if (openAt(G, A[j], A[j + 1], A[j + 2], b) > openAt(G, A[j], A[j + 1], A[j + 2], n) + 0.08) n = b;
      }
      t.push(mk(A[j], A[j + 1], A[j + 2], A[j + 3], A[j + 4], A[j + 5], n));
    }
    emit(t[0], t[1], t[2], mt, mt > 12.5 ? 9 : 0);
  }
  return O.subarray(0, on);
}

// 멀리서 볼 모양: 가까운 점끼리 한 점으로 모으고 찌그러진 삼각형을 버림
function* thin(O, cell) {
  const n = O.length / 13,
    H1 = new Map(),
    rep = new Uint32Array(n),
    o = new Float32Array(O.length);
  let on = 0;
  for (let i = 0; i < n; i++) {
    if (i % 3000 === 0) yield;
    const j = i * 13,
      k = (Math.round(O[j] / cell) + 512) * 1048576 + (Math.round(O[j + 1] / cell) + 512) * 1024 + Math.round(O[j + 2] / cell) + 512,
      q = H1.get(k);
    if (q === undefined) H1.set(k, i);
    rep[i] = q === undefined ? i : q;
  }
  for (let i = 0; i < n; i += 3) {
    if (i % 9000 === 0) yield;
    const a = rep[i],
      b = rep[i + 1],
      c = rep[i + 2];
    if (a === b || b === c || a === c) continue;
    for (let e = 0; e < 3; e++) {
      const j = (i + e) * 13,
        r = rep[i + e] * 13;
      for (let t = 0; t < 13; t++) o[on++] = t < 3 ? O[r + t] : O[j + t];
    }
  }
  return o.subarray(0, on);
}
// 처음에는 마감 없는 모양을 바로 보여 주고, 마감은 장면 사이의 틈에 나눠서 함
function* craftJob(m) {
  if (!m.raw.A) [m.raw.A, m.raw.marks, m.raw.groups] = m.raw.make();
  yield;
  const { A, marks, ground, groups } = m.raw,
    f = yield* craftBuffer(A, marks, ground, groups);
  if (f) {
    const q = mesh(f);
    m.lod = m.R && f.length > 13 * 4500 ? yield* thin(f, m.R / 72) : null;
    if (m.lod) {
      m.lod = mesh(m.lod);
      m.lod[1] = (m.lod[1] * 9) / 13;
      m.lod[2] = true;
    }
    g.deleteBuffer(m[0]);
    m[0] = q[0];
    m[1] = f.length / 13;
    m[2] = true;
  }
  m.raw = null;
}
function craftStep(ms) {
  const t = performance.now();
  while (CRAFT.q.length) {
    const j = CRAFT.q[0];
    let r;
    try {
      do r = j.next();
      while (!r.done && performance.now() - t < ms);
    } catch (e) {
      console.error(e);
      r = { done: true };
    }
    if (!r.done) return;
    CRAFT.q.shift();
    if (performance.now() - t >= ms) return;
  }
}
const craftWant = m => {
  if (m.raw && !m.raw.on) {
    m.raw.on = true;
    CRAFT.q.push(craftJob(m));
  }
};
window.craftAll = () => craftStep(1e9);

// ---------- 조형 도구 ----------
// 꺾인 선의 모서리를 반지름 r로 둥글림 (관을 구부린 자리)
function bend(pts, r, n = 5) {
  const o = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i],
      a = sub3(pts[i - 1], p),
      b = sub3(pts[i + 1], p),
      la = hypot(...a),
      lb = hypot(...b),
      q = Math.min(r, la * 0.48, lb * 0.48),
      s = v3add(p, a, q / la),
      e = v3add(p, b, q / lb);
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      o.push([0, 1, 2].map(j => (1 - t) * (1 - t) * s[j] + 2 * t * (1 - t) * p[j] + t * t * e[j]));
    }
  }
  o.push(pts[pts.length - 1]);
  return o;
}
// 선을 따라가는 둥근 관. 이음매 없이 이어지고 양 끝은 둥글게 막힘. rf(0~1) 굵기
function sweep(pts, rf, col, n = 8) {
  const m = pts.length,
    F = [],
    R1 = typeof rf === 'function' ? rf : () => rf;
  let u0 = null;
  for (let i = 0; i < m; i++) {
    const d = norm3(sub3(pts[Math.min(i + 1, m - 1)], pts[Math.max(i - 1, 0)]));
    if (!u0) u0 = norm3(cross3(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const k = u0[0] * d[0] + u0[1] * d[1] + u0[2] * d[2];
    u0 = norm3(v3add(u0, d, -k));
    F.push([pts[i], u0, cross3(d, u0), d]);
  }
  surface(
    (a, b) => {
      // 양 끝 한 줄씩은 뚜껑
      const f = b * (m + 1) - 1,
        i = clamp(Math.floor(f), 0, m - 2),
        t = clamp(f - i),
        [p, x, y, d] = F[i],
        [q, x2, y2] = F[i + 1],
        en = f < 0 ? -f : f > m - 1 ? f - m + 1 : 0,
        r = R1((i + t) / (m - 1)) * (en > 0 ? Math.sqrt(Math.max(0, 1 - en * en)) : 1),
        ex = en > 0 ? (f < 0 ? -1 : 1) * en * R1(f < 0 ? 0 : 1) * 0.5 : 0,
        c = cos(a) * r,
        s = sin(a) * r;
      return [0, 1, 2].map(j => lerp(p[j], q[j], t) + lerp(x[j], x2[j], t) * c + lerp(y[j], y2[j], t) * s + d[j] * ex);
    },
    n,
    m + 1,
    col,
  );
}
// 휘어진 판. f(u,v) u,v는 -1~1, 두께 th(음수면 뒤집음). 모서리 줄은 살짝 밝게 닳음
function slab(f, nu, nv, th, col, edge = col) {
  const F = (u, w) => world(XF(f(u, w))),
    e = 0.02,
    G = [],
    cc = rgb(col),
    ce = rgb(edge),
    o = F(0, 0),
    dx = norm3(sub3(F(e, 0), o)),
    dz = norm3(sub3(F(0, e), o));
  for (let j = 0; j <= nv; j++) {
    G[j] = [];
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu) * 2 - 1,
        w = (j / nv) * 2 - 1,
        p = F(u, w),
        n = norm3(cross3(sub3(F(u, w + e), F(u, w - e)), sub3(F(u + e, w), F(u - e, w)))).map(t => (th < 0 ? -t : t));
      G[j][i] = [p, n, v3add(p, n, -abs(th))];
    }
  }
  const sd = partMark(o, dx, cross3(dx, dz), dz),
    P1 = (q, side) => v(side ? q[2] : q[0], cc, K, MATR, A, npack(side ? q[1].map(t => -t) : q[1]));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++)
      for (const side of [0, 1])
        for (const q of [G[j][i], G[j][i + 1], G[j + 1][i], G[j + 1][i], G[j][i + 1], G[j + 1][i + 1]]) P1(q, side);
  partMark(o, dx, cross3(dx, dz), dz, 0.7, sd);
  const rim = [];
  for (let i = 0; i < nu; i++) rim.push([G[0][i], G[0][i + 1]]);
  for (let j = 0; j < nv; j++) rim.push([G[j][nu], G[j + 1][nu]]);
  for (let i = nu; i > 0; i--) rim.push([G[nv][i], G[nv][i - 1]]);
  for (let j = nv; j > 0; j--) rim.push([G[j][0], G[j - 1][0]]);
  for (const [a, b] of rim) {
    let n = norm3(cross3(sub3(b[0], a[0]), a[1]));
    const m = sub3(a[0], o);
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(t => -t);
    const np = npack(n);
    for (const q of [a[0], b[0], b[2], a[0], b[2], a[2]]) v(q, ce, K, MATR, A, np);
  }
  partMark();
}
// 모서리가 둥근 네모로 눌러 줌 (slab에 쓰는 좌표)
const squir = (u, w, c0 = 0.09) => [u * (1 - c0 * Math.pow(abs(w), 7)), w * (1 - c0 * Math.pow(abs(u), 7))];
// 둥글게 채운 방석. f(x,y,z)로 휘게 할 수 있음
function cushion(f, hx, hy, hz, col, e = 0.5) {
  const sp = v0 => (abs(v0) < 1e-9 ? 0 : Math.sign(v0) * Math.pow(abs(v0), e));
  surface((a, k) => { const t = PI * k - PI / 2, c = cos(t); return f(hx * sp(c) * sp(sin(a)), hy * sp(sin(t)), hz * sp(c) * sp(cos(a))); }, 36, 14, col);
}
// 나사못: 동그란 머리와 홈
function screw(p, n, r = 0.006, col = 0xb9bbbd) {
  const t = norm3(cross3(n, abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    b = cross3(n, t),
    m = MATR;
  MATR = 1;
  surface((a, k) => v3add(v3add(v3add(p, t, sin(a) * r * sin((k * PI) / 2)), b, cos(a) * r * sin((k * PI) / 2)), n, r * 0.45 * cos((k * PI) / 2)), 10, 3, col);
  MATR = 3;
  quad(v3add(p, n, r * 0.47), v3add([0, 0, 0], v3add(t, b), r * 0.5), v3add([0, 0, 0], v3add(t, b, -1), r * 0.1), 0x1c1c1c);
  MATR = m;
}
// 책: 표지 두 장, 책등, 안쪽으로 들어간 종이. c는 바닥 가운데, a 돌린 각도
function book(c, hw, h, hd, a, col, stand) {
  const cs = cos(a),
    sn = sin(a),
    X1 = [cs, 0, -sn],
    Z1 = [sn, 0, cs],
    U = [0, 1, 0],
    // 눕힌 책: 두께가 위로. 세운 책: 두께가 옆으로
    [tx, ty, tz] = stand ? [Z1, X1, U] : [X1, U, Z1],
    s = (q, k) => q.map(t => t * k),
    t = 0.0028,
    m = MATR,
    o = stand ? v3add(c, U, hd) : v3add(c, U, h);
  MATR = 3;
  for (const e of [-1, 1]) obox(v3add(o, ty, e * (h - t)), s(tx, hw), s(ty, t), s(tz, hd), col);
  obox(v3add(o, tx, -hw + t), s(tx, t), s(ty, h), s(tz, hd), mixHex(col, 0x000000, 0.12));
  obox(v3add(o, tx, -0.003), s(tx, hw - 0.007), s(ty, h - t * 1.9), s(tz, hd - 0.005), 0xeee6d2);
  MATR = m;
}
// 잎 한 장: 가운데 잎맥을 따라 접히고 끝이 늘어짐
function blade(p, d, len, w, droop, col, n = 4, fold = 0.35) {
  const sd = norm3(cross3(d, abs(d[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0])),
    c1 = rgb(col, 0.8),
    c2 = rgb(col, 1.14),
    cm = mix3(rgb(col), [0.78, 0.86, 0.56], 0.35),
    P1 = (t, s) => {
      const q = v3add(p, d, len * t),
        k = w * Math.pow(sin(PI * Math.pow(clamp(t, 0.001, 0.999), 0.78)), 0.85);
      q[1] -= droop * len * t * t;
      const up = norm3(cross3(sd, d));
      return v3add(v3add(q, sd, s * k), up, abs(s) * k * fold);
    },
    V1 = (t, s) => {
      const q = world(XF(P1(t, s))),
        e = 0.06,
        a = sub3(world(XF(P1(t + e, s || 0.01))), world(XF(P1(t - e, s || 0.01)))),
        b = sub3(world(XF(P1(clamp(t, 0.1, 0.9), s + (s > 0 ? 0 : 0.4)))), world(XF(P1(clamp(t, 0.1, 0.9), s - (s > 0 ? 0.4 : 0)))));
      v(q, s ? mix3(c1, c2, t) : cm, K, MATR, A, npack(norm3(cross3(a, b))));
    },
    m = MATR;
  MATR = 13;
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const a = i / n,
        b = (i + 1) / n;
      if (i) (V1(a, 0), V1(a, s), V1(b, 0));
      if (i < n - 1) (V1(b, 0), V1(a, s), V1(b, s));
      if (!i) (V1(a, 0), V1(b, s), V1(b, 0));
    }
  MATR = m;
}
// 비치는 유리. 다 그린 위에 따로 얹음
const paneMs = new Map();
function paneDraw(key, fn) {
  let m = paneMs.get(key);
  if (!m) {
    const sa = A,
      oK = K;
    A = [];
    K = 14;
    try {
      fn();
    } finally {
      K = oK;
    }
    paneMs.set(key, (m = mesh(A)));
    A = sa;
  }
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.depthMask(false);
  draw(m);
  g.depthMask(true);
  g.disable(g.BLEND);
}
