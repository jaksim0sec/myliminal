// 토리이 · 신전 기둥 · 돌 아치. 부술 수 있는 소품
//   모델은 처음부터 거친 단면을 맞댄 조각들로 되어 있음(멀쩡할 땐 틈이 안 보임)
//   조각을 때리면 받칠 데가 없어진 조각까지 같이 떨어지고, 떨어진 자리를 meta.f에 저장
//   meta: c 색, sd 부서지는 결, f [[조각, x, y(땅에서), z, qx, qy, qz], ...]  조각 번호 100부터는 부스러기
const RUIN_COLS = {
  torii: [0xcf3f26, 0x8f8b84, 0x2c2a2b, 0xe9e4da],
  column: [0xe9e5da, 0xd2b98f, 0x8d9094, 0x3c3d42],
  arch: [0xd9d2c3, 0xcfb083, 0x8d9094, 0x9c5a43],
};
// 단면: [점 a, 점 b, 법선 a, 법선 b] 토막들
const secRound = (r, n = 26) => {
  const o = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * T,
      b = ((i + 1) / n) * T;
    o.push([
      [cos(a) * r, sin(a) * r],
      [cos(b) * r, sin(b) * r],
      [cos(a), sin(a)],
      [cos(b), sin(b)],
    ]);
  }
  return o;
};
const secFlute = (r, fl = 20) => {
  const o = [],
    R0 = a => {
      const f = abs(sin((a * fl) / 2));
      return r * (1 - 0.115 * (1 - Math.pow(1 - f, 1.7)));
    },
    n = fl * 4,
    P = i => {
      const a = (i / n) * T;
      return [cos(a) * R0(a), sin(a) * R0(a)];
    };
  for (let i = 0; i < n; i++) {
    const a = P(i),
      b = P(i + 1),
      d = [b[1] - a[1], a[0] - b[0]],
      l = hypot(...d);
    o.push([a, b, [d[0] / l, d[1] / l], [d[0] / l, d[1] / l]]);
  }
  return o;
};
const secBox = (w, h, e = 0.02) => {
  const q = [
      [w, -h + e],
      [w, h - e],
      [w - e, h],
      [-w + e, h],
      [-w, h - e],
      [-w, -h + e],
      [-w + e, -h],
      [w - e, -h],
    ],
    o = [];
  for (let i = 0; i < 8; i++) {
    const a = q[i],
      b = q[(i + 1) % 8],
      m = Math.max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 0.22)),
      d = [b[1] - a[1], a[0] - b[0]],
      l = hypot(...d),
      n = [d[0] / l, d[1] / l];
    for (let k = 0; k < m; k++)
      o.push([
        [lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)],
        [lerp(a[0], b[0], (k + 1) / m), lerp(a[1], b[1], (k + 1) / m)],
        n,
        n,
      ]);
  }
  return o;
};
// 부러진 면: 부드러운 기울기 + 거친 요철
const jagOf = (sd, amp, fq) => (a, b) =>
  amp *
  ((noise(a * fq + sd * 3.1, b * fq + sd) - 0.5) * 1.5 +
    (noise(a * fq * 2.7 + sd, b * fq * 2.7 - sd) - 0.5) * 0.9 +
    (hashI(sd, 7) - 0.5) * a * 2.2 +
    (hashI(sd, 11) - 0.5) * b * 2.2);
// 조각 하나 = 여러 '훑기'의 합. path(t)→{o,u,w,d}: 중심·단면 두 축·진행 방향
function ruinSweep(out, path, sec, t0, t1, n, j0, j1, col, brk, mat, tone) {
  const S = [],
    len = (() => {
      const a = path(t0).o,
        b = path(t1).o;
      return hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 0.1;
    })();
  const at = (i, q) => {
    const s = i / n,
      t = lerp(t0, t1, s),
      P = path(t),
      lim = len * 0.42,
      off = clamp(
        (j0 ? j0(q[0], q[1]) * Math.max(0, 1 - s * 2.6) : 0) + (j1 ? j1(q[0], q[1]) * Math.max(0, 1 - (1 - s) * 2.6) : 0),
        -lim,
        lim,
      );
    return [0, 1, 2].map(k => P.o[k] + P.u[k] * q[0] + P.w[k] * q[1] + P.d[k] * off);
  };
  const nr = (i, m) => {
    const P = path(lerp(t0, t1, i / n));
    return [0, 1, 2].map(k => P.u[k] * m[0] + P.w[k] * m[1]);
  };
  const put = (p, nm, c0, m, cap) => {
    const g0 = 0.9 + 0.2 * noise(p[0] * 2.3 + p[1] * 1.7 + 9, p[2] * 2.3 - p[1] * 2.1 + 5),
      c1 = !tone ? c0 : cap ? mossy(p, c0) : tone(p, c0);
    out.push(p[0], p[1], p[2], nm[0], nm[1], nm[2], c1[0] * g0, c1[1] * g0, c1[2] * g0, m);
  };
  const SE = [];
  for (let i = 0; i <= n; i++) SE.push(sec(lerp(t0, t1, i / n)));
  for (let i = 0; i < n; i++)
    for (let k = 0; k < SE[i].length; k++) {
      const a = SE[i][k],
        b = SE[i + 1][k],
        A0 = at(i, a[0]),
        A1 = at(i, a[1]),
        B0 = at(i + 1, b[0]),
        B1 = at(i + 1, b[1]);
      put(A0, nr(i, a[2]), col, mat);
      put(A1, nr(i, a[3]), col, mat);
      put(B0, nr(i + 1, b[2]), col, mat);
      put(B0, nr(i + 1, b[2]), col, mat);
      put(A1, nr(i, a[3]), col, mat);
      put(B1, nr(i + 1, b[3]), col, mat);
    }
  for (const [i, j, sg] of [
    [0, j0, -1],
    [n, j1, 1],
  ]) {
    const P = path(lerp(t0, t1, i / n)),
      J = j || (() => 0),
      E = 0.03,
      RR = j ? [1, 0.72, 0.42, 0] : [1, 0];
    const nm = q => {
      const da = (J(q[0] + E, q[1]) - J(q[0] - E, q[1])) / (2 * E),
        db = (J(q[0], q[1] + E) - J(q[0], q[1] - E)) / (2 * E),
        v = norm3([-da, -db, 1]);
      return [0, 1, 2].map(k => (P.u[k] * v[0] + P.w[k] * v[1] + P.d[k] * v[2]) * sg);
    };
    for (const s of SE[i])
      for (let r = 0; r < RR.length - 1; r++) {
        const f = (q, x) => [q[0] * x, q[1] * x],
          a = f(s[0], RR[r]),
          b = f(s[1], RR[r]),
          c0 = f(s[0], RR[r + 1]),
          d = f(s[1], RR[r + 1]),
          cc = j ? brk : col,
          m = j ? 8 : mat;
        for (const q of RR[r + 1] ? [a, b, c0, c0, b, d] : [a, b, c0]) put(at(i, q), nm(q), cc, m, 1);
      }
  }
}
const upPath =
  (x, z, lean = 0) =>
  t => ({ o: [x + lean * t, t, z], u: [1, 0, 0], w: [0, 0, -1], d: [0, 1, 0] });
const alongX =
  (y, z = 0) =>
  t => ({ o: [t, y(t), z], u: [0, 0, 1], w: [0, -1, 0].map(v => -v), d: [1, 0, 0] });
// ---------- 세 가지 모델: {parts:[정점], stub:[안 부서지는 조각], rule(gone)} ----------
const mossy = (p, c) => {
  const k = smooth(0.55, 0.02, p[1]) * 0.42 * noise(p[0] * 5 + 3, p[2] * 5 + p[1] * 4);
  return mix3(c, [0.36, 0.4, 0.22], k);
};
const fluteTone = (p, c) => {
  const f = abs(sin(Math.atan2(-p[2], p[0]) * 10));
  return mossy(p, p[1] < 0.17 ? c : c.map(x => x * (1 - 0.34 * f * f)));
};
const RUINS = {
  column(c0, sd) {
    const col = rgb(c0),
      brk = mix3(col, [1, 0.97, 0.9], 0.22),
      H0 = 3.45,
      r = t => 0.42 - 0.1 * Math.pow(clamp(t / H0), 1.35) + 0.012 * sin(PI * clamp(t / H0)),
      ys = [0, 0.42, 1.05, 1.72, 2.38, 2.95, H0],
      parts = [];
    const J = ys.map((y, i) => (i && i < 6 ? jagOf(sd * 13 + i * 7, 0.2, 3.2) : null)),
      path = upPath(0, 0);
    for (let i = 0; i < 6; i++) {
      const o = [],
        y0 = ys[i] + (i ? (hashI(sd + i, 3) - 0.5) * 0.16 : 0),
        y1 = ys[i + 1] + (i < 5 ? (hashI(sd + i + 1, 3) - 0.5) * 0.16 : 0);
      ruinSweep(o, path, t => secFlute(r(t)), y0, y1, 7, J[i], J[i + 1], col, brk, 8, fluteTone);
      if (!i) {
        ruinSweep(o, path, () => secBox(0.62, 0.62, 0.025), -0.5, 0.06, 1, null, null, col, brk, 8, mossy);
        ruinSweep(o, path, () => secBox(0.54, 0.54, 0.02), 0.06, 0.16, 1, null, null, col, brk, 8, mossy);
      }
      if (i === 5) {
        ruinSweep(o, path, t => secRound(t < H0 + 0.05 ? 0.335 : 0.35, 32), H0, H0 + 0.07, 2, null, null, col, brk, 8);
        ruinSweep(
          o,
          path,
          t => {
            const s = clamp((t - H0 - 0.07) / 0.19);
            return secRound(0.335 + 0.165 * Math.pow(s, 0.62) - 0.02 * smooth(0.85, 1, s), 32);
          },
          H0 + 0.07,
          H0 + 0.26,
          7,
          null,
          null,
          col,
          brk,
          8,
        );
        ruinSweep(o, path, () => secBox(0.52, 0.52, 0.02), H0 + 0.26, H0 + 0.42, 1, null, null, col, brk, 8);
      }
      parts.push(o);
    }
    return {
      parts,
      stub: [0],
      next: i => 1,
      rule(G) {
        for (let i = 1; i < 6; i++) if (G[i - 1]) G[i] = true;
      },
    };
  },
  arch(c0, sd) {
    const col = rgb(c0),
      brk = mix3(col, [1, 0.96, 0.88], 0.2),
      R1 = 1.15,
      TH = 0.56,
      D = 0.36,
      SY = 2.1,
      parts = [],
      xm = R1 + TH / 2,
      ys = [0, 0.5, 1.28, SY],
      nv = 9;
    const tint = k => col.map(x => x * (0.93 + 0.14 * hashI(sd * 5 + k, 17)));
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const o = [],
          cc = tint(i + s * 9 + 20),
          path = upPath(s * xm, 0),
          j = k => (k && k < 3 ? jagOf(sd * 17 + k * 5 + s * 3 + 40, 0.07, 3) : null);
        ruinSweep(o, path, () => secBox(TH / 2, D, 0.028), i ? ys[i] : -0.5, ys[i + 1], 5, j(i), j(i + 1), cc, brk, 8, mossy);
        if (i === 2)
          ruinSweep(o, path, () => secBox(TH / 2 + 0.06, D + 0.06, 0.025), SY - 0.15, SY + 0.001, 1, null, null, cc, brk, 8);
        if (!i) ruinSweep(o, path, () => secBox(TH / 2 + 0.05, D + 0.05, 0.03), -0.5, 0.18, 1, null, null, cc, brk, 8, mossy);
        parts.push(o);
      }
    const arc = t => {
      const a = PI - t * PI,
        x = cos(a),
        y = sin(a);
      return { o: [x * xm, SY + y * xm, 0], u: [x, y, 0], w: [0, 0, 1], d: [sin(a), -cos(a), 0] };
    };
    for (let i = 0; i < nv; i++) {
      const o = [],
        key = i === 4,
        j = k => (k && k < nv ? jagOf(sd * 19 + k * 3 + 90, 0.035, 3.4) : null);
      ruinSweep(
        o,
        arc,
        () => (key ? secBox(TH / 2 + 0.05, D + 0.05, 0.028) : secBox(TH / 2, D, 0.028)),
        i / nv,
        (i + 1) / nv,
        5,
        j(i),
        j(i + 1),
        tint(i + 50),
        brk,
        8,
      );
      parts.push(o);
    }
    // 0-2 왼쪽 기둥, 3-5 오른쪽 기둥, 6-14 아치 돌
    return {
      parts,
      stub: [0, 3],
      next: i => i + 1,
      rule(G) {
        for (const a of [0, 3]) for (let i = a + 1; i < a + 3; i++) if (G[i - 1]) G[i] = true;
        let whole = !G[2] && !G[5];
        for (let i = 0; i < nv; i++) if (G[6 + i]) whole = false;
        if (whole) return;
        let l = !G[2],
          q = !G[5];
        for (let i = 0; i < nv; i++) {
          const L = 6 + i,
            Rr = 6 + nv - 1 - i;
          l = l && !G[L] && i < 3;
          q = q && !G[Rr] && i < 3;
          if (!l && i < nv / 2) G[L] = true;
          if (!q && i < nv / 2) G[Rr] = true;
        }
      },
    };
  },
  torii(c0, sd) {
    const plain = c0 !== RUIN_COLS.torii[0],
      col = rgb(c0),
      dark = plain ? col.map(x => x * 0.82) : rgb(0x2a2526),
      stone = rgb(0x9a958b),
      wood = plain ? mix3(col, [1, 0.97, 0.9], 0.2) : rgb(0xc99a6b),
      mat = plain ? 8 : 9,
      parts = [],
      Hh = 3.12,
      px = 1.32,
      mt = c => p => c;
    const yK = t => 3.29 + 0.03 * t * t + 0.006 * t * t * t * t,
      ys = [0, 0.5, 1.55, Hh];
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const o = [],
          path = upPath(s * px, 0, -s * 0.028),
          j = k => (k && k < 3 ? jagOf(sd * 23 + k * 5 + s * 3 + 20, 0.22, 6.5) : null);
        ruinSweep(
          o,
          path,
          t => secRound(0.158 - (0.012 * t) / Hh, 28),
          i ? ys[i] : -0.5,
          ys[i + 1],
          8,
          j(i),
          j(i + 1),
          i ? col : col,
          wood,
          mat,
        );
        if (!i) {
          ruinSweep(o, path, () => secRound(0.172, 28), 0.02, 0.34, 2, null, null, dark, wood, mat);
          ruinSweep(
            o,
            path,
            t => secRound(t < 0.0 ? 0.3 : lerp(0.3, 0.2, smooth(0, 0.1, t)), 28),
            -0.4,
            0.1,
            8,
            null,
            null,
            stone,
            stone,
            8,
            mossy,
          );
        }
        if (i === 2) ruinSweep(o, path, () => secRound(0.195, 28), Hh - 0.06, Hh + 0.0, 1, null, null, dark, wood, mat);
        parts.push(o);
      }
    const beam = (o, x0, x1, j0, j1, y, w, h, c1, m = mat, n = 8) =>
      ruinSweep(o, alongX(y), () => secBox(w, h, 0.014), x0, x1, n, j0, j1, c1, wood, m);
    {
      const cut = 0.42 + (hashI(sd, 5) - 0.5) * 0.3,
        j = jagOf(sd * 29 + 3, 0.26, 7),
        a = [],
        b = [];
      beam(a, -1.82, cut, null, j, () => 2.42, 0.062, 0.125, col);
      beam(b, cut, 1.82, j, null, () => 2.42, 0.062, 0.125, col);
      for (const s of [-1, 1]) {
        const o = s < 0 ? a : b;
        for (const q of [-0.2, 0.2])
          ruinSweep(
            o,
            alongX(() => 2.565),
            () => secBox(0.05, 0.03, 0.008),
            s * 1.29 + q - 0.05,
            s * 1.29 + q + 0.05,
            1,
            null,
            null,
            dark,
            wood,
            mat,
          );
      }
      parts.push(a, b);
    }
    {
      const o = [];
      ruinSweep(o, upPath(0, 0), () => secBox(0.1, 0.05, 0.01), 2.545, 3.14, 2, null, null, col, wood, mat);
      ruinSweep(o, upPath(0, 0.0), () => secBox(0.17, 0.075, 0.012), 2.66, 3.02, 1, null, null, dark, wood, mat);
      ruinSweep(
        o,
        upPath(0, 0.002),
        () => secBox(0.135, 0.08, 0.008),
        2.695,
        2.985,
        1,
        null,
        null,
        plain ? col : rgb(0xd9b25a),
        wood,
        mat,
      );
      parts.push(o);
    }
    {
      const c1 = -0.52 + (hashI(sd, 6) - 0.5) * 0.3,
        c2 = 0.6 + (hashI(sd, 8) - 0.5) * 0.3,
        ja = jagOf(sd * 31 + 1, 0.3, 6),
        jb = jagOf(sd * 31 + 9, 0.3, 6);
      for (const [x0, x1, j0, j1] of [
        [-2.36, c1, null, ja],
        [c1, c2, ja, jb],
        [c2, 2.36, jb, null],
      ]) {
        const o = [],
          sx = x => (x < -2 ? -2.2 : x > 2 ? 2.2 : x);
        beam(o, sx(x0), sx(x1), j0, j1, t => yK(t) - 0.075, 0.105, 0.095, col, mat, 10);
        beam(o, x0, x1, j0, j1, t => yK(t) + 0.085, 0.16, 0.07, plain ? col : dark, mat, 10);
        ruinSweep(
          o,
          alongX(t => yK(t) + 0.185),
          () => [
            [
              [0.2, -0.03],
              [0.02, 0.055],
              [0.42, 0.9],
              [0.42, 0.9],
            ],
            [
              [0.02, 0.055],
              [-0.02, 0.055],
              [0, 1],
              [0, 1],
            ],
            [
              [-0.02, 0.055],
              [-0.2, -0.03],
              [-0.42, 0.9],
              [-0.42, 0.9],
            ],
            [
              [-0.2, -0.03],
              [0.2, -0.03],
              [0, -1],
              [0, -1],
            ],
          ],
          x0 - (j0 ? 0 : 0.05),
          x1 + (j1 ? 0 : 0.05),
          10,
          j0,
          j1,
          dark,
          wood,
          mat,
        );
        parts.push(o);
      }
    }
    // 0-2 왼쪽 기둥, 3-5 오른쪽 기둥, 6·7 가로대, 8 현판, 9·10·11 지붕보
    return {
      parts,
      stub: [0, 3],
      next: i => i + 1,
      rule(G) {
        for (const a of [0, 3]) for (let i = a + 1; i < a + 3; i++) if (G[i - 1]) G[i] = true;
        if (G[2]) G[6] = G[9] = true;
        if (G[5]) G[7] = G[11] = true;
        if (G[6]) G[8] = true;
        if (G[9] || G[11]) G[10] = true;
      },
    };
  },
};
const ruinCache = new Map();
function ruinModel(type, c, sd) {
  const k = [type, c, sd].join();
  let m = ruinCache.get(k);
  if (m) return m;
  if (ruinCache.size > 24) ruinCache.delete(ruinCache.keys().next().value);
  m = RUINS[type](RUIN_COLS[type][c] ?? RUIN_COLS[type][0], sd);
  m.info = m.parts.map(ruinInfo);
  ruinCache.set(k, m);
  return m;
}
// 조각의 가운데·크기·부딪힘용 공들
function ruinInfo(v) {
  const a = [9, 9, 9],
    b = [-9, -9, -9];
  for (let i = 0; i < v.length; i += 10)
    for (let k = 0; k < 3; k++) {
      a[k] = Math.min(a[k], v[i + k]);
      b[k] = Math.max(b[k], v[i + k]);
    }
  const c0 = [0, 1, 2].map(k => (a[k] + b[k]) / 2),
    h = [0, 1, 2].map(k => (b[k] - a[k]) / 2),
    r = Math.max(0.04, Math.min(...h)),
    bl = [],
    n = h.map(x => Math.min(4, Math.max(1, Math.round(x / r))));
  for (let i = 0; i < n[0]; i++)
    for (let j = 0; j < n[1]; j++)
      for (let k = 0; k < n[2]; k++) bl.push([i, j, k].map((q, d) => (n[d] < 2 ? 0 : lerp(-h[d] + r, h[d] - r, q / (n[d] - 1)))));
  // 땅에 닿는 점: 실제 모델 표면에서 먼 쪽 끝점들
  const pts = [];
  for (let i = 0; i < 34; i++) {
    const y = 1 - (i + 0.5) / 17,
      s = Math.sqrt(Math.max(0, 1 - y * y)),
      t = i * 2.39996,
      d = [s * cos(t), y, s * sin(t)];
    let bd = -9,
      bq = null;
    for (let q = 0; q < v.length; q += 30) {
      const e = (v[q] - c0[0]) * d[0] + (v[q + 1] - c0[1]) * d[1] + (v[q + 2] - c0[2]) * d[2];
      if (e > bd) {
        bd = e;
        bq = [v[q] - c0[0], v[q + 1] - c0[1], v[q + 2] - c0[2]];
      }
    }
    if (!pts.some(p => hypot(p[0] - bq[0], p[1] - bq[1], p[2] - bq[2]) < 0.03)) pts.push(bq);
  }
  return { c: c0, h, r, bl, pts, R: hypot(...h) };
}
// 부스러기: 울퉁불퉁한 작은 돌/나뭇조각
function chipModel(p, id) {
  const k = [p.type, p.meta.c, 'x', (id % 100) % 12].join();
  let m = ruinCache.get(k);
  if (m) return m;
  const sd = id * 7 + 3,
    o = [],
    w = p.type === 'torii' && !p.meta.c,
    cc = w ? rgb(0xc08a5a) : rgb(RUIN_COLS[p.type][p.meta.c] ?? 0xcccccc),
    s = 0.045 + 0.075 * hashI(sd, 1),
    q = w ? [s * 2.3, s * 0.35, s * 0.4] : [s, s * (0.6 + 0.4 * hashI(sd, 2)), s * (0.7 + 0.5 * hashI(sd, 3))];
  const P = (i, j) => {
    const a = (i / 7) * T,
      b = (j / 5) * PI,
      f = 0.72 + 0.5 * hashI(sd + (i % 7) * 31 + (j % 5 ? j : 0) * 7, 5);
    return [sin(a) * sin(b) * q[0] * f, cos(b) * q[1] * f, cos(a) * sin(b) * q[2] * f];
  };
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 5; j++) {
      const a = P(i, j),
        b = P(i + 1, j),
        d = P(i, j + 1),
        e = P(i + 1, j + 1);
      for (const f of [
        [a, d, b],
        [b, d, e],
      ]) {
        const nn = cross3(sub3(f[1], f[0]), sub3(f[2], f[0]));
        if (hypot(...nn) < 1e-7) continue;
        const nm = norm3(nn);
        for (const x of f) o.push(x[0], x[1], x[2], nm[0], nm[1], nm[2], cc[0], cc[1], cc[2], 8);
      }
    }
  m = { v: o, info: ruinInfo(o) };
  ruinCache.set(k, m);
  return m;
}
const ruinPiece = (p, i) => {
  if (i >= 100) return chipModel(p, i);
  const M = ruinModel(p.type, p.meta.c, p.meta.sd);
  return { v: M.parts[i], info: M.info[i] };
};
const qRot = (q, v) => {
  const [x, y, z, w] = q,
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
const fQuat = f => [f[4], f[5], f[6], Math.sqrt(Math.max(0, 1 - f[4] * f[4] - f[5] * f[5] - f[6] * f[6]))];
// 소품 기준 좌표 → 그 자리 땅 높이
function ruinGround(p) {
  const cs = cos(p.yaw || 0),
    sn = sin(p.yaw || 0),
    s = p.s || 1;
  return p.thumb || p.h > 0.05 ? () => 0 : (x, z) => (H(p.x + (cs * x + sn * z) * s, p.z + (-sn * x + cs * z) * s) - p.y) / s;
}
function ruinEmit(L, pc, pos, q) {
  const c0 = pc.info.c,
    V = pc.v;
  for (let i = 0; i < V.length; i += 10) {
    let a = [V[i], V[i + 1], V[i + 2]],
      n = [V[i + 3], V[i + 4], V[i + 5]];
    if (q) {
      a = qRot(q, [a[0] - c0[0], a[1] - c0[1], a[2] - c0[2]]);
      a = [a[0] + pos[0], a[1] + pos[1], a[2] + pos[2]];
      n = qRot(q, n);
    }
    L.push(a[0], a[1], a[2], V[i + 6], V[i + 7], V[i + 8], 13, V[i + 9], npack(n));
  }
}
const RUIN_TOP = { torii: 3.66, column: 3.87, arch: 3.82 };
function ruinMesh(p) {
  const m = p.meta,
    f = m.f || [],
    an = p._an,
    base = [m.c, m.sd, f.length ? JSON.stringify(f) : '', an ? 'a' : ''].join('|'),
    key = base + (f.length && !p.thumb ? [p.x, p.z, p.yaw, p.s, p.h].map(v => (v || 0).toFixed(2)).join() : '');
  if (!f.length && !an) {
    const k = 'ruin|' + p.type + base;
    let q = propMeshes.get(k);
    if (!q) {
      const L = [];
      ruinModel(p.type, m.c, m.sd).parts.forEach((v, i) => ruinEmit(L, ruinPiece(p, i)));
      q = finishMesh(L, RUIN_TOP[p.type] / 2, true);
      if (p.thumb === undefined && propMeshes.size > 60)
        for (const [a, b] of propMeshes)
          if (a.startsWith('ruin|')) {
            g.deleteBuffer(b[0]);
            propMeshes.delete(a);
            break;
          }
      propMeshes.set(k, q);
    }
    ruinPosts(p);
    return q;
  }
  if (p._mesh && (p._mk === key || (p._drag && p._mb === base))) return p._mesh;
  if (p._mesh) g.deleteBuffer(p._mesh[0]);
  p._mk = key;
  p._mb = base;
  const L = [],
    gy = ruinGround(p),
    down = new Set(f.map(q => q[0]));
  ruinModel(p.type, m.c, m.sd).parts.forEach((v, i) => {
    if (!down.has(i)) ruinEmit(L, ruinPiece(p, i));
  });
  for (const q of f)
    if (!(an && an.ids.has(q[0]))) ruinEmit(L, ruinPiece(p, q[0]), [q[1], q[2] + gy(q[1], q[3]), q[3]], fQuat(q));
  ruinPosts(p);
  return (p._mesh = finishMesh(L, RUIN_TOP[p.type] / 2, true));
}
// 정령이 부딪히는 자리 (소품 기준 [x, z, 반지름])
function ruinPosts(p) {
  const f = p.meta.f || [],
    k = p.type + JSON.stringify(f);
  if (p._pk === k) return p._posts;
  p._pk = k;
  const o =
    p.type === 'column'
      ? [[0, 0, 0.5]]
      : p.type === 'torii'
        ? [
            [-1.32, 0, 0.2],
            [1.32, 0, 0.2],
          ]
        : [
            [-1.43, -0.12, 0.36],
            [-1.43, 0.12, 0.36],
            [1.43, -0.12, 0.36],
            [1.43, 0.12, 0.36],
          ];
  for (const q of f) {
    if (q[0] >= 100) continue;
    const I = ruinPiece(p, q[0]).info,
      Q = fQuat(q);
    if (I.r < 0.1) continue;
    for (const b of I.bl) {
      const a = qRot(Q, b);
      if (q[2] + a[1] < 1) o.push([q[1] + a[0], q[3] + a[2], I.r * 0.9]);
    }
  }
  return (p._posts = o);
}
function ruinObst(p, x, z, out) {
  const cs = cos(p.yaw),
    sn = sin(p.yaw);
  for (const [a, b, r] of ruinPosts(p)) {
    const q = p.x + (cs * a + sn * b) * p.s,
      w = p.z + (-sn * a + cs * b) * p.s;
    if (abs(q - x) < 2 && abs(w - z) < 2) out.push([q, w, r * p.s + 0.15]);
  }
}
// ---------- 무너지는 움직임: 조각마다 강체. 땅·서로·남은 조각과 부딪힘 ----------
function ruinSim(p, ids, hit, dir) {
  const gy0 = ruinGround(p),
    G = new Float32Array(33 * 33);
  for (let i = 0; i < 33; i++) for (let j = 0; j < 33; j++) G[j * 33 + i] = gy0((i - 16) * 0.5, (j - 16) * 0.5);
  const gy = (x, z) => {
    x = clamp(x * 2 + 16, 0, 31.99);
    z = clamp(z * 2 + 16, 0, 31.99);
    const i = x | 0,
      j = z | 0,
      a = x - i,
      b = z - j;
    return lerp(lerp(G[j * 33 + i], G[j * 33 + i + 1], a), lerp(G[j * 33 + 33 + i], G[j * 33 + 34 + i], a), b);
  };
  const M = ruinModel(p.type, p.meta.c, p.meta.sd),
    old = p.meta.f || [],
    gone = new Set([...old.map(q => q[0]), ...ids]),
    stat = [];
  M.info.forEach((I, i) => {
    if (!gone.has(i)) for (const b of I.bl) stat.push([I.c[0] + b[0], I.c[1] + b[1], I.c[2] + b[2], I.r * 0.92]);
  });
  for (const q of old)
    if (q[0] < 100) {
      const I = ruinPiece(p, q[0]).info,
        Q = fQuat(q);
      for (const b of I.bl) {
        const a = qRot(Q, b);
        stat.push([q[1] + a[0], q[2] + gy(q[1], q[3]) + a[1], q[3] + a[2], I.r * 0.92]);
      }
    }
  const hc = hit < 100 ? M.info[hit].c : [0, 1, 0],
    B = ids.map((id, n) => {
      const I = ruinPiece(p, id).info,
        chip = id >= 100,
        rr = k => hashI(p.meta.sd * 3 + id * 17 + k, 41) - 0.5,
        c0 = chip ? [hc[0] + rr(1) * 0.5, hc[1] + rr(2) * 0.5, hc[2] + rr(3) * 0.5] : I.c.slice(),
        up = Math.max(0, c0[1] - hc[1]);
      const sp = chip ? 1.1 + 1.5 * (rr(4) + 0.5) : id === hit ? 1.0 : 0.35 + up * 0.42,
        h = I.h,
        ms = chip ? 0.05 : 8 * h[0] * h[1] * h[2];
      return {
        id,
        I,
        x: c0,
        q: [0, 0, 0, 1],
        v: [dir[0] * sp + rr(5) * (chip ? 2.4 : 0.35), chip ? 0.8 + rr(6) * 2 : 0, dir[1] * sp + rr(7) * (chip ? 2.4 : 0.35)],
        w: [dir[1] * (0.5 + up * 0.25) + rr(8) * 0.7, rr(9) * 0.9, -dir[0] * (0.5 + up * 0.25) + rr(10) * 0.7],
        im: 1 / ms,
        ii: [0, 1, 2].map(k => 3 / (ms * (h[(k + 1) % 3] ** 2 + h[(k + 2) % 3] ** 2))),
        bl: null,
      };
    });
  const DT = 1 / 150,
    ST = Math.round(4.6 / DT),
    FR = [],
    cr = cross3;
  const invI = (b, v) => {
    const qc = [-b.q[0], -b.q[1], -b.q[2], b.q[3]],
      l = qRot(qc, v);
    return qRot(b.q, [l[0] * b.ii[0], l[1] * b.ii[1], l[2] * b.ii[2]]);
  };
  const push = (b, r, n, pen, o, ro, mu, e) => {
    const va = v3add(b.v, cr(b.w, r)),
      vb = o ? v3add(o.v, cr(o.w, ro)) : [0, 0, 0],
      rv = sub3(va, vb),
      vn = rv[0] * n[0] + rv[1] * n[1] + rv[2] * n[2];
    const k = (q, rr, d) => {
        const a = cr(invI(q, cr(rr, d)), rr);
        return q.im + a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
      },
      want = Math.min(1.2, Math.max(0, pen - 0.004) * 14) - vn - (vn < -0.8 ? e * vn : 0);
    if (want <= 0) return;
    const j = want / (k(b, r, n) + (o ? k(o, ro, n) : 0)),
      ap = (q, rr, J, s) => {
        const dw = invI(q, cr(rr, J));
        for (let i = 0; i < 3; i++) {
          q.v[i] += J[i] * q.im * s;
          q.w[i] += dw[i] * s;
        }
      };
    let J = [n[0] * j, n[1] * j, n[2] * j];
    ap(b, r, J, 1);
    if (o) ap(o, ro, J, -1);
    const t = [rv[0] - n[0] * vn, rv[1] - n[1] * vn, rv[2] - n[2] * vn],
      tl = hypot(...t);
    if (tl > 1e-4) {
      const d = t.map(x => -x / tl),
        jt = Math.min(mu * j, tl / (k(b, r, d) + (o ? k(o, ro, d) : 0)));
      J = d.map(x => x * jt);
      ap(b, r, J, 1);
      if (o) ap(o, ro, J, -1);
    }
  };
  for (let s = 0; s <= ST; s++) {
    if (s % 3 === 0) {
      const a = new Float32Array(B.length * 7);
      B.forEach((b, i) => a.set([...b.x, ...b.q], i * 7));
      FR.push(a);
    }
    const late = clamp((s * DT - 2) / 2.4);
    for (const b of B) {
      b.v[1] -= 9.8 * DT;
      const f = 1 - DT * (0.15 + late * 6),
        fw = 1 - DT * (0.6 + late * 9);
      for (let i = 0; i < 3; i++) {
        if (i !== 1) b.v[i] *= f;
        b.w[i] *= fw;
      }
      b.bl = b.I.bl.map(q => qRot(b.q, q));
    }
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (b.id < 100) {
        for (let j = i + 1; j < B.length; j++) {
          const o = B[j];
          if (o.id >= 100 || hypot(b.x[0] - o.x[0], b.x[1] - o.x[1], b.x[2] - o.x[2]) > b.I.R + o.I.R) continue;
          let bd = 0,
            hitQ = null;
          const R = (b.I.r + o.I.r) * 0.9;
          for (const u1 of b.bl)
            for (const w1 of o.bl) {
              const d = [b.x[0] + u1[0] - o.x[0] - w1[0], b.x[1] + u1[1] - o.x[1] - w1[1], b.x[2] + u1[2] - o.x[2] - w1[2]],
                l = hypot(...d);
              if (R - l > bd) {
                bd = R - l;
                hitQ = [u1, w1, d.map(x => x / (l || 1))];
              }
            }
          if (hitQ && s > 24)
            push(b, v3add(hitQ[0], hitQ[2], -b.I.r), hitQ[2], Math.min(bd, 0.05), o, v3add(hitQ[1], hitQ[2], o.I.r), 0.5, 0.05);
        }
        if (s > 24) {
          let bd = 0,
            h1 = null;
          for (const q of stat) {
            if (hypot(b.x[0] - q[0], b.x[1] - q[1], b.x[2] - q[2]) > b.I.R + q[3]) continue;
            for (const u1 of b.bl) {
              const d = [b.x[0] + u1[0] - q[0], b.x[1] + u1[1] - q[1], b.x[2] + u1[2] - q[2]],
                l = hypot(...d),
                e = b.I.r * 0.9 + q[3] - l;
              if (e > bd) {
                bd = e;
                h1 = [u1, d.map(x => x / (l || 1))];
              }
            }
          }
          if (h1) push(b, v3add(h1[0], h1[1], -b.I.r), h1[1], Math.min(bd, 0.05), null, null, 0.4, 0.05);
        }
      }
      for (let it = 0; it < 2; it++)
        for (const q of b.I.pts) {
          const r = qRot(b.q, q),
            x = b.x[0] + r[0],
            z = b.x[2] + r[2],
            pen = gy(x, z) - (b.x[1] + r[1]);
          if (pen > 0) {
            const e = 0.12,
              n = norm3([gy(x - e, z) - gy(x + e, z), 2 * e, gy(x, z - e) - gy(x, z + e)]);
            push(b, r, n, pen, null, null, 0.62, 0.16);
          }
        }
    }
    for (const b of B) {
      for (let i = 0; i < 3; i++) b.x[i] += b.v[i] * DT;
      const [x, y, z, w] = b.q,
        [a, c1, d] = b.w,
        h = DT / 2;
      let q = [
        x + h * (a * w + c1 * z - d * y),
        y + h * (c1 * w + d * x - a * z),
        z + h * (d * w + a * y - c1 * x),
        w - h * (a * x + c1 * y + d * z),
      ];
      const l = hypot(...q);
      b.q = q.map(k => k / l);
    }
  }
  return {
    frames: FR,
    rest: B.map(b => {
      const s = b.q[3] < 0 ? -1 : 1;
      return [b.id, ...[b.x[0], b.x[1] - gy(b.x[0], b.x[2]) - 0.015, b.x[2], b.q[0] * s, b.q[1] * s, b.q[2] * s].map(r3)];
    }),
  };
}
// 조각 i를 때림
function ruinHit(p, i, o) {
  const M = ruinModel(p.type, p.meta.c, p.meta.sd),
    old = p.meta.f || [],
    G = M.parts.map((_, k) => old.some(q => q[0] === k));
  if (M.stub.includes(i)) i = M.next(i);
  if (G[i]) return false;
  const was = G.slice();
  G[i] = true;
  for (let k = 0; k < 4; k++) M.rule(G);
  const ids = [];
  G.forEach((q, k) => {
    if (q && !was[k]) ids.push(k);
  });
  const chips = old.filter(q => q[0] >= 100).length;
  for (let k = 0; k < 7 && chips + k < 28; k++) ids.push(100 + chips + k);
  // 보는 쪽 반대로 밀려 넘어짐
  const cs = cos(p.yaw),
    sn = sin(p.yaw),
    wx = p.x - o[0] + (hashI(i, p.meta.sd) - 0.5) * 4,
    wz = p.z - o[2] + (hashI(i, p.meta.sd + 5) - 0.5) * 4,
    l = hypot(wx, wz) || 1,
    dir = [(cs * wx - sn * wz) / l, (sn * wx + cs * wz) / l];
  const S = ruinSim(p, ids, i, dir);
  Hist.commit();
  Props.update(p, { meta: { f: old.concat(S.rest) } });
  Hist.commit();
  p._an = { t0: performance.now(), frames: S.frames, B: ids, ids: new Set(ids), buf: null, n: -1 };
  return true;
}
function ruinDraw(p, flat) {
  g.uniform1f(u('rotY'), p.yaw);
  g.uniform1f(u('objS'), p.s);
  g.uniform3f(u('shift'), p.x, p.y, p.z);
  draw(ruinMesh(p));
  const a = p._an;
  if (!a) return;
  const n = Math.min(a.frames.length - 1, Math.floor((performance.now() - a.t0) * 0.05));
  if (n !== a.n) {
    a.n = n;
    const F = a.frames[n],
      L = [];
    a.B.forEach((id, i) => {
      const j = i * 7;
      ruinEmit(L, ruinPiece(p, id), [F[j], F[j + 1], F[j + 2]], [F[j + 3], F[j + 4], F[j + 5], F[j + 6]]);
    });
    if (!a.buf) a.buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, a.buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(L), g.DYNAMIC_DRAW);
    a.cnt = L.length / 9;
  }
  draw([a.buf, a.cnt]);
}
let ruinShT = 0;
function ruinFrame() {
  for (const p of Props.list) {
    const a = p._an;
    if (!a) continue;
    const t = performance.now();
    if (t - ruinShT > 110) {
      ruinShT = t;
      propTouchShadow(p);
    }
    if (t - a.t0 > a.frames.length * 20 + 60) {
      if (a.buf) g.deleteBuffer(a.buf);
      p._an = null;
      propTouchShadow(p);
    }
  }
}
// 화면에서 누른 조각
function ruinPick(p, px, py) {
  const { o, d } = camRay(px, py),
    cs = cos(p.yaw),
    sn = sin(p.yaw),
    k = 1 / p.s,
    rx = o[0] - p.x,
    rz = o[2] - p.z,
    O = [(cs * rx - sn * rz) * k, (o[1] - p.y) * k, (sn * rx + cs * rz) * k],
    D = [(cs * d[0] - sn * d[2]) * k, d[1] * k, (sn * d[0] + cs * d[2]) * k],
    M = ruinModel(p.type, p.meta.c, p.meta.sd),
    down = new Set((p.meta.f || []).map(q => q[0]));
  let bt = 1e9,
    bi = -1;
  M.parts.forEach((V, i) => {
    if (down.has(i)) return;
    for (let q = 0; q < V.length; q += 30) {
      const a = [V[q], V[q + 1], V[q + 2]],
        e = [V[q + 10] - a[0], V[q + 11] - a[1], V[q + 12] - a[2]],
        f = [V[q + 20] - a[0], V[q + 21] - a[1], V[q + 22] - a[2]],
        h = cross3(D, f),
        det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2];
      if (abs(det) < 1e-12) continue;
      const t1 = sub3(O, a),
        U = (t1[0] * h[0] + t1[1] * h[1] + t1[2] * h[2]) / det;
      if (U < 0 || U > 1) continue;
      const w = cross3(t1, e),
        W = (D[0] * w[0] + D[1] * w[1] + D[2] * w[2]) / det;
      if (W < 0 || U + W > 1) continue;
      const t = (f[0] * w[0] + f[1] * w[1] + f[2] * w[2]) / det;
      if (t > 0 && t < bt) {
        bt = t;
        bi = i;
      }
    }
  });
  return bi;
}
const Smash = { on: false };
function setSmash(o) {
  Smash.on = o;
  document.body.classList.toggle('smashing', o);
  if (Edit.sel) buildChips();
}
// 부수기 모드에서 캔버스를 눌렀을 때. 손끝이 살짝 빗나가도 둘레를 훑음
function smashDown(e) {
  const p = Edit.sel;
  if (!p || !RUINS[p.type]) return false;
  let i = ruinPick(p, e.clientX, e.clientY);
  for (const r of [12, 24])
    for (let a = 0; a < 8 && i < 0; a++) i = ruinPick(p, e.clientX + r * cos((a * PI) / 4), e.clientY + r * sin((a * PI) / 4));
  if (i < 0) return false;
  if (!p._an || performance.now() - p._an.t0 > 500) ruinHit(p, i, camRay(e.clientX, e.clientY).o);
  buildChips();
  return true;
}
for (const [id, name, radius] of [
  ['torii', '토리이', 0.6],
  ['column', '신전 기둥', 0.62],
  ['arch', '돌 아치', 0.6],
])
  registerProp({
    id,
    name,
    cat: 'deco',
    radius,
    height: RUIN_TOP[id],
    scale: [0.35, 2.6],
    meta: { c: 0, sd: 1, f: null },
    build: () => {},
    own: ruinMesh,
    paint: ruinDraw,
    wide: true,
    span: id === 'column' ? 0.62 : 1.75,
    derive: p => {
      p._R = 5 * p.s;
    },
  });
