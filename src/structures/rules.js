// 구조물 규칙: 숫자 몇 개 → 상자 목록 (복도·방·계단)
//   결과: {boxes, per 한 마디 길이(0=되풀이 없음), rise 마디마다 올라가는 높이, hw 안쪽 반폭, z0·z1 안쪽 앞뒤, h, roof}
//   재질 번호: 0 회벽, 1 타일, 2 흰 도장, 3 포석
const SRNG = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const SB = (x0, x1, y0, y1, z0, z1, m = 0) => ({ a: [x0, y0, z0], b: [x1, y1, z1], m });
function sWallZ(x0, x1, y0, y1, z0, z1, holes, m) {
  const o = [];
  let z = z0;
  for (const [a, b, c, d] of holes.slice().sort((p, q) => p[0] - q[0])) {
    if (a > z) o.push(SB(x0, x1, y0, y1, z, a, m));
    if (c > y0) o.push(SB(x0, x1, y0, c, a, b, m));
    if (d < y1) o.push(SB(x0, x1, d, y1, a, b, m));
    z = b;
  }
  if (z < z1) o.push(SB(x0, x1, y0, y1, z, z1, m));
  return o;
}
function sWallX(z0, z1, y0, y1, x0, x1, holes, m) {
  return sWallZ(z0, z1, y0, y1, x0, x1, holes, m).map(b => ({
    a: [b.a[2], b.a[1], b.a[0]],
    b: [b.b[2], b.b[1], b.b[0]],
    m: b.m,
  }));
}
const DEEP = -3; // 벽 뿌리 깊이: 울퉁불퉁한 땅, 물, 구름 어디에 놓아도 밑이 뜨지 않음
const STRUCT = {
  // 복도. 타일이면 난간+기둥, 아니면 길쭉한 틈
  hall(q) {
    const R = SRNG(q.sd * 977 + 3),
      s = q.sd,
      v = (a, lo, hi) => (s ? lo + R() * (hi - lo) : a),
      W = q.w,
      H0 = q.h,
      m = q.m,
      b = [],
      hl = [];
    if (m === 1) {
      const bay = v(3.3, 2.4, 4.2),
        par = v(0.72, 0.5, 1.05),
        pw = v(0.4, 0.25, 0.7),
        n = 2,
        P = bay * n;
      for (let i = 0; i < n; i++) {
        const z = -P + i * bay;
        b.push(SB(W, W + pw, par, H0, z + bay * 0.2, z + bay * 0.2 + pw, m));
        if (!s || R() < 0.8) {
          const w = s ? 1.25 + R() * 0.9 : 1.5 + (i % 2) * 0.2,
            o = z + bay * (s ? 0.1 + R() * 0.25 : 0.42);
          hl.push([o, Math.min(o + w, z + bay * 0.98), DEEP, s ? Math.min(H0 - 0.2, 1.95 + R() * (H0 - 2.1)) : 2.02]);
        }
      }
      b.push(
        SB(W, W + pw, DEEP, par, -P, 0, m),
        SB(-W - 0.45, W + pw + 0.25, H0, H0 + 0.35, -P, 0, m),
        ...sWallZ(-W - 0.45, -W, DEEP, H0, -P, 0, hl, m),
      );
      return { per: P, rise: 0, boxes: b, hw: W, h: H0, roof: 1, deep: 1, open: 1 };
    }
    const n = 3,
      P = v(10.2, 8, 13),
      seg = P / n,
      hr = [];
    for (let i = 0; i < n; i++) {
      const o = -P + i * seg,
        w = s ? 0.8 + R() * 1.4 : [1.15, 1.6, 1.25][i],
        z = o + seg * (s ? R() * 0.4 + 0.1 : [0.3, 0.25, 0.45][i]);
      if (!s || R() < 0.85) hr.push([z, Math.min(z + w, o + seg * 0.95), DEEP, H0 - (s ? R() * 0.5 : 0)]);
      const d = s ? R() * 0.6 : [0.0, 0.5, 0.3][i];
      if (d > 0.1) b.push(SB(-W - 0.01, -W + d, DEEP, H0, o + seg * 0.1, o + seg * (s ? 0.3 + R() * 0.3 : 0.42), m));
    }
    b.push(
      ...sWallZ(W, W + 0.45, DEEP, H0, -P, 0, hr, m),
      SB(-W - 0.4, -W, DEEP, H0, -P, 0, m),
      SB(-W - 0.4, W + 0.45, H0, H0 + 0.35, -P, 0, m),
    );
    return { per: P, rise: 0, boxes: b, hw: W, h: H0, roof: 1, deep: 0.55, open: 0.6 };
  },
  // 방. 정면에 큰 창, 옆에 드나드는 틈
  room(q) {
    const R = SRNG(q.sd * 613 + 7),
      s = q.sd,
      v = (a, lo, hi) => (s ? lo + R() * (hi - lo) : a),
      W = q.w,
      L = q.l,
      H0 = q.h,
      m = q.m,
      z0 = -L / 2,
      z1 = L / 2;
    const ww = Math.min(W - 0.35, v(W * 0.58, W * 0.32, W * 0.8)),
      wh = v(H0 - 0.75, H0 * 0.6, H0 - 0.35),
      wx = v(-0.1, -0.25, 0.25) * W,
      sl = Math.min(L * 0.3, v(1.7, 1, 2.6)),
      so = v(z0 + L * 0.22, z0 + L * 0.12, z1 - L * 0.3 - sl),
      t = 0.38;
    const dw = Math.min(1.3, W - 0.3),
      dx = clamp(v(W * 0.28, -W * 0.4, W * 0.4), -W + dw + 0.12, W - dw - 0.12),
      b = [
        ...sWallX(z0 - t, z0, DEEP, H0, -W - t, W + t, [[wx - ww, wx + ww, 0.04, wh]], m),
        SB(-W - t, -W, DEEP, H0, z0, z1, m),
        ...sWallZ(W, W + t, DEEP, H0, z0, z1, [[so, so + sl, DEEP, H0 - v(0.62, 0.3, 1)]], m),
        ...sWallX(z1, z1 + t, DEEP, H0, -W - t, W + t, [[dx - dw, dx + dw, DEEP, Math.min(H0 - 0.3, 2.6)]], m),
        SB(-W - t, W + t, H0, H0 + 0.38, z0 - t, z1 + t, m),
      ];
    return {
      per: 0,
      rise: 0,
      boxes: b,
      hw: W,
      z0,
      z1,
      h: H0,
      roof: 1,
      deep: 0.5,
      open: 0.45,
      doors: [
        [dx, z1 + t, 0, 1, dw],
        [W + t, so + sl / 2, 1, 0, sl / 2],
      ],
    };
  },
  // 계단 거리. 한 마디 = 계단 한 층 + 쉼터, 양옆에 물러나는 덩어리들
  stair(q) {
    const R = SRNG(q.sd * 331 + 11),
      s = q.sd,
      v = (a, lo, hi) => (s ? lo + R() * (hi - lo) : a),
      b = [],
      W = q.w,
      m = q.m === undefined ? 2 : q.m,
      n = Math.round(v(12, 8, 16)),
      r = 0.17,
      t = 0.36,
      Hh = n * r,
      D = n * t,
      land = v(3.4, 2.6, 5),
      P = D + land;
    for (let i = 0; i < n; i++) b.push(SB(-W - 0.02, W + 0.02, DEEP, (i + 1) * r, -(i + 1) * t, -i * t, m));
    b.push(SB(-W - 0.6, W + 0.6, DEEP, Hh, -P, -D, m === 2 ? 3 : m));
    const side = (sg, def, lo, hi) => {
      let z = 0,
        i = 0;
      while (z > -P + 0.01) {
        let d = s ? 1.4 + R() * 2.4 : def[i][0],
          o = s ? R() * 0.5 : def[i][2],
          h = Math.min(1, -z / D) * Hh + (s ? lo + R() * R() * (hi - lo) : def[i][1]);
        if (z - d < -P + 1.1 || (!s && i === def.length - 1)) d = z + P;
        const x0 = W + o,
          x1 = W + 2.3 + (s ? R() * 1.2 : def[i][3] || 0);
        b.push(sg < 0 ? SB(-x1, -x0, DEEP, h, z - d, z, m) : SB(x0, x1, DEEP, h, z - d, z, m));
        z -= d;
        i++;
      }
    };
    side(
      -1,
      [
        [1.9, 2.9, 0.3, 0.6],
        [2.1, 6.2, 0.55, 1],
        [2, 3.6, 0.12],
        [3, 3.1, 0],
      ],
      0.9,
      7,
    );
    side(
      1,
      [
        [2.6, 0.62, 0.05],
        [2.2, 1.5, 0.3, 0.4],
        [3, 1.1, 0],
      ],
      0.55,
      3.6,
    );
    if (!s) b.push(SB(-W - 0.42, -W + 0.1, 3.1, 3.36, -5.4, -4.1, m));
    return { per: P, rise: Hh, boxes: b, hw: W, h: Hh + 3, roof: 0, deep: 0, open: 1 };
  },
};
