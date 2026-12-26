// 브라운관 TV 3종 모델 빌더 + 들판 자연 배치 스팟(tvSpot)
// Old CRT televisions showing colour bars, scattered thinly over the land.
function sbox(cx, cy, cz, a, b, c, e, col, n = 24, m = 12) {
  const sp = (v, e) => (abs(v) < 1e-9 ? 0 : Math.sign(v) * Math.pow(abs(v), e)); // 한 바퀴 돈 끝이 벌어지지 않게
  surface(
    (u, v) => {
      const th = PI * v - PI / 2,
        ct = cos(th);
      return [cx + a * sp(ct, e) * sp(sin(u), e), cy + b * sp(sin(th), e), cz + c * sp(ct, e) * sp(cos(u), e)];
    },
    n,
    m,
    col,
  );
}
function tvSpot(i, j) {
  const h = hashI(i * 7 + 3, j * 13 + 5);
  if (h > 0.045) return null;
  const x = i * 8 + 1 + hashI(i, j + 9) * 6,
    z = j * 8 + 1 + hashI(i + 4, j) * 6;
  if (edge(x, z) < 1.5 || lake(x, z) < 3.5 || hypot(x, z) < 3) return null;
  const y = H(x, z),
    s = hypot(H(x + 0.5, z) - H(x - 0.5, z), H(x, z + 0.5) - H(x, z - 0.5));
  if (s > 0.42) return null;
  const yaw = hashI(i + 2, j + 7) * T,
    r = hashI(i + 6, j + 2),
    list = [];
  if (r < 0.3) {
    const n = 2 + Math.floor(hashI(i + 9, j + 4) * 2.99);
    let yy = y,
      sc = 1.3;
    for (let k = 0; k < n; k++) {
      const s2 = sc,
        o = (hashI(i + k, j - k) - 0.5) * 0.12;
      list.push({
        x: x + o * cos(yaw),
        y: yy,
        z: z - o * sin(yaw),
        yaw: yaw + (hashI(i * 3 + k, j) - 0.5) * 0.35,
        tilt: 0,
        seed: hashI(i + 5 + k, j + 3),
        design: 0,
        scale: s2,
        noAnt: k < n - 1,
        noCable: k > 0,
        wood: hashI(i + k, j + 11) < 0.35,
      });
      yy += DS[0].h * s2 - 0.035;
    }
  } else {
    const d = r < 0.55 ? 1 : r < 0.78 ? 2 : 0;
    list.push({
      x,
      y,
      z,
      yaw,
      tilt: d === 0 ? (hashI(i + 8, j + 1) - 0.5) * 0.14 : 0,
      seed: hashI(i + 5, j + 3),
      design: d,
      scale: d === 2 ? 1.15 : 1.3,
      wood: hashI(i + 1, j + 11) < 0.35,
    });
  }
  return { x, y, z, yaw, list };
}
const SCX = -0.075,
  SCY = 0.405,
  SCZ = 0.112,
  SHW = 0.252,
  SHH = 0.226;
function rrP(t, W, Hh, e) {
  const c = cos(t),
    s = sin(t);
  return [W * Math.sign(c) * Math.pow(abs(c), e), Hh * Math.sign(s) * Math.pow(abs(s), e)];
}
function loft(secs, col, n, ox = 0, oy = 0) {
  const m = secs.length - 1;
  surface(
    (t, b) => {
      const f = b * m,
        i = Math.min(m - 1, Math.floor(f)),
        k = f - i,
        q = k * k * (3 - 2 * k),
        A2 = secs[i],
        B2 = secs[i + 1];
      const W = lerp(A2[1], B2[1], q),
        Hh = lerp(A2[2], B2[2], q),
        e = lerp(A2[3], B2[3], q),
        z = lerp(A2[0], B2[0], k),
        p = rrP(t, W, Hh, e);
      return [ox + p[0] + lerp(A2[4] || 0, B2[4] || 0, q), oy + p[1] + lerp(A2[5] || 0, B2[5] || 0, q), z];
    },
    n,
    m * 3,
    col,
  );
}
function ringFace(z, outer, inner, col, n) {
  surface(
    (t, u) => {
      const a = rrP(t, ...outer.slice(0, 3)),
        b = rrP(t, ...inner.slice(0, 3));
      return [lerp(a[0] + outer[3], b[0] + inner[3], u), lerp(a[1] + outer[4], b[1] + inner[4], u), z];
    },
    n,
    3,
    col,
  );
}
function quad(c0, ux, uy, col) {
  const a = [c0[0] - ux[0] - uy[0], c0[1] - ux[1] - uy[1], c0[2] - ux[2] - uy[2]],
    b = [c0[0] + ux[0] - uy[0], c0[1] + ux[1] - uy[1], c0[2] + ux[2] - uy[2]],
    c2 = [c0[0] + ux[0] + uy[0], c0[1] + ux[1] + uy[1], c0[2] + ux[2] + uy[2]],
    d = [c0[0] - ux[0] + uy[0], c0[1] - ux[1] + uy[1], c0[2] - ux[2] + uy[2]];
  facet(a, b, c2, col);
  facet(a, c2, d, col);
}
function buildTV(tv, detail) {
  const { x, y, z, yaw, tilt, seed, wood } = tv,
    cy = cos(yaw),
    sy = sin(yaw),
    ct = cos(tilt),
    st = sin(tilt);
  const TS = tv.scale || 1.3;
  XF = p => {
    let px = (p[0] * ct - p[1] * st) * TS,
      py = (p[0] * st + p[1] * ct) * TS,
      pz = p[2] * TS;
    return [x + px * cy + pz * sy, y - 0.03 + py, z - px * sy + pz * cy];
  };
  const oldK = K,
    oldM = MATR;
  K = 13;
  const D = detail,
    N = D ? 40 : 20;
  const shell = wood ? 0x6a4630 : 0xd3cbb8,
    shell2 = wood ? 0x56381f : 0xc4bba6,
    fasc = wood ? 0x2b211b : 0xbdb4a0,
    dark = 0x1e1e20,
    bez = 0x2a2a2d,
    chrome = 0xd8d8dc;
  const BY = 0.405,
    BW = 0.41,
    BH = 0.33;
  // body shell: main box + tapered tube housing behind it
  MATR = 4;
  loft(
    [
      [-0.13, BW - 0.006, BH - 0.006, 0.2],
      [-0.02, BW, BH, 0.2],
      [0.06, BW, BH, 0.2],
    ],
    shell,
    N,
    0,
    BY,
  );
  loft(
    [
      [-0.13, BW - 0.018, BH - 0.02, 0.22],
      [-0.3, 0.33, 0.27, 0.3],
      [-0.46, 0.25, 0.205, 0.4],
      [-0.56, 0.19, 0.16, 0.5],
    ],
    shell2,
    N,
    0,
    BY + 0.01,
  );
  surface(
    (t, u) => {
      const p = rrP(t, 0.19 * (1 - u), 0.16 * (1 - u), 0.5);
      return [p[0], BY + 0.01 + p[1], -0.56];
    },
    N,
    2,
    shell2,
  );
  // seam lip between body and back housing
  loft(
    [
      [-0.125, BW + 0.004, BH + 0.004, 0.2],
      [-0.14, BW + 0.004, BH + 0.004, 0.2],
    ],
    0xa89f8b,
    N,
    0,
    BY,
  );
  // front fascia with a rounded front edge, and the screen opening
  loft(
    [
      [0.06, BW + 0.002, BH + 0.002, 0.2],
      [0.085, BW + 0.004, BH + 0.004, 0.2],
      [0.1, BW - 0.008, BH - 0.008, 0.2],
    ],
    fasc,
    N,
    0,
    BY,
  );
  ringFace(0.1, [BW - 0.008, BH - 0.008, 0.2, 0, BY], [SHW + 0.045, SHH + 0.04, 0.17, SCX, SCY], fasc, N);
  // recessed bezel funnel down to the tube
  MATR = 4;
  loft(
    [
      [0.1, SHW + 0.045, SHH + 0.04, 0.17, SCX, SCY],
      [0.092, SHW + 0.03, SHH + 0.026, 0.17, SCX, SCY],
      [0.075, SHW + 0.006, SHH + 0.006, 0.15, SCX, SCY],
    ],
    bez,
    N,
  );
  // seam groove where fascia meets the body
  loft(
    [
      [0.0595, BW + 0.0015, BH + 0.0015, 0.2],
      [0.0585, BW - 0.003, BH - 0.003, 0.2],
    ],
    0x2a2724,
    N,
    0,
    BY,
  );
  // plinth and rubber feet
  sbox(0, 0.045, -0.03, 0.37, 0.032, 0.17, 0.28, shell2, D ? 24 : 12, D ? 8 : 4);
  sbox(0, 0.012, -0.03, 0.33, 0.012, 0.15, 0.3, dark, D ? 16 : 8, 4);
  if (D) {
    // right control panel: speaker perforations, knurled knobs, buttons, LED, badge
    const px = 0.3;
    for (let r = 0; r < 9; r++)
      for (let q = 0; q < 5; q++) {
        const hx = px - 0.045 + q * 0.0225 + (r % 2) * 0.011,
          hy = BY - 0.25 + r * 0.0225;
        quad([hx, hy, 0.1006], [0.0055, 0, 0], [0, 0.0055, 0], 0x141414);
      }
    for (const [ky, kr] of [
      [BY + 0.2, 0.032],
      [BY + 0.085, 0.028],
    ]) {
      tube([px, ky, 0.098], [px, ky, 0.112], kr + 0.006, kr + 0.006, 0x8a8478, 20);
      surface(
        (t, u) => {
          const r = kr * (1 + 0.05 * sin(t * 28)) * (1 - 0.08 * u);
          return [px + sin(t) * r, ky + cos(t) * r, 0.112 + u * 0.03];
        },
        40,
        3,
        0x2b2b2d,
      );
      surface(
        (t, u) => {
          const r = kr * 0.92 * u;
          return [px + sin(t) * r, ky + cos(t) * r, 0.142 + 0.002 * (1 - u)];
        },
        28,
        3,
        0x3a3a3d,
      );
      MATR = 1;
      quad([px, ky + kr * 0.5, 0.1445], [0.0025, 0, 0], [0, kr * 0.36, 0], chrome);
      MATR = 4;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * T;
        quad([px + sin(a) * (kr + 0.018), ky + cos(a) * (kr + 0.018), 0.1008], [0.0016, 0, 0], [0, 0.0016, 0], 0x3a362f);
      }
    }
    for (let k = 0; k < 4; k++)
      sbox(px - 0.042 + k * 0.028, BY - 0.0, 0.104, 0.011, 0.008, 0.006, 0.3, k === 0 ? 0x7a2a24 : 0x3a3a3d, 10, 5);
    MATR = 6;
    ball(px + 0.05, BY - 0.0, 0.105, 0.0055, 0.0055, 0.003, 0xff3a2a, 8);
    MATR = 4;
    MATR = 1;
    sbox(SCX, BY - 0.305, 0.102, 0.055, 0.011, 0.003, 0.3, chrome, 12, 4);
    MATR = 4;
    for (let k = 0; k < 3; k++) quad([SCX - 0.03 + k * 0.03, BY - 0.305, 0.1062], [0.009, 0, 0], [0, 0.0035, 0], 0x8f8f94);
    // back vents and cable
    for (let k = 0; k < 6; k++) {
      quad([0, BY + 0.17 - k * 0.024, -0.505], [0.12, 0, 0], [0, 0.0045, 0], 0x1a1a1a);
    }
    for (const sx2 of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const zz = -0.2 - k * 0.045,
          xx = sx2 * (BW - 0.012 - (-zz - 0.13) * 0.42);
        facet([xx, BY + 0.06, zz + 0.012], [xx, BY + 0.06, zz - 0.012], [xx, BY + 0.2, zz - 0.012], 0x1a1a1a);
        facet([xx, BY + 0.06, zz + 0.012], [xx, BY + 0.2, zz - 0.012], [xx, BY + 0.2, zz + 0.012], 0x1a1a1a);
      }
    if (!tv.noCable) {
      const cab = [
        [0, BY - 0.1, -0.56],
        [0, 0.06, -0.66],
        [0.08, 0.012, -0.8],
        [0.22, 0.012, -0.98],
        [0.28, 0.012, -1.2],
      ];
      for (let k = 0; k < cab.length - 1; k++) tube(cab[k], cab[k + 1], 0.0085, 0.0085, 0x1b1b1b, 8);
    }
    if (!tv.noAnt) {
      ball(0, BY + BH + 0.002, -0.17, 0.075, 0.035, 0.06, dark, 20);
      sbox(0, BY + BH + 0.012, -0.17, 0.085, 0.01, 0.07, 0.4, 0x2b2b2d, 16, 4);
      MATR = 1;
      for (const sx2 of [-1, 1]) {
        const a0 = [sx2 * 0.022, BY + BH + 0.03, -0.17],
          dir = norm3([sx2 * (0.62 + seed * 0.25), 1, -0.18]),
          L = [0.17, 0.15, 0.13],
          R0 = [0.0062, 0.0045, 0.0032];
        let p0 = a0;
        ball(...a0, 0.012, 0.012, 0.012, 0x9a9aa0, 10);
        for (let k = 0; k < 3; k++) {
          const p1 = [p0[0] + dir[0] * L[k], p0[1] + dir[1] * L[k], p0[2] + dir[2] * L[k]];
          tube(p0, p1, R0[k], R0[k], chrome, 8);
          if (k < 2)
            tube(
              p1,
              [p1[0] + dir[0] * 0.012, p1[1] + dir[1] * 0.012, p1[2] + dir[2] * 0.012],
              R0[k] * 1.35,
              R0[k] * 1.35,
              0xb8b8bc,
              8,
            );
          p0 = p1;
        }
        ball(...p0, 0.0085, 0.0085, 0.0085, chrome, 10);
      }
      surface(
        (t, u) => {
          const r = 0.07 + 0.0045 * cos(u * T);
          return [sin(t) * r, BY + BH + 0.1 + cos(t) * r + 0.0045 * sin(u * T) * 0, -0.13 + 0.0045 * sin(u * T)];
        },
        32,
        6,
        0xb0aea8,
      );
      MATR = 4;
    }
  }
  screenGrid(0, tv.seed, false, D);
  K = oldK;
  MATR = oldM;
  XF = p => p;
}

const DS = [
  { scx: -0.075, scy: 0.405, scz: 0.112, shw: 0.252, shh: 0.226, h: 0.735 },
  { scx: 0, scy: 0.46, scz: 0.24, shw: 0.158, shh: 0.158, h: 0.78 },
  { scx: 0, scy: 0.7, scz: 0.3, shw: 0.25, shh: 0.17, h: 0.94 },
];
function screenGrid(d, seed, round, D) {
  K = 16;
  const S = DS[d],
    gw = D ? 18 : 8,
    gh = D ? 14 : 6;
  const SP = (a, b) => {
    let u = a * 2 - 1,
      v = b * 2 - 1;
    if (round) {
      const uu = u * Math.sqrt(Math.max(0, 1 - (v * v) / 2)),
        vv = v * Math.sqrt(Math.max(0, 1 - (u * u) / 2));
      u = uu;
      v = vv;
    }
    const bulge = round ? 0.028 * (1 - u * u - v * v) : 0.036 * (1 - u * u * 0.6) * (1 - v * v * 0.6);
    return world(XF([S.scx + u * S.shw, S.scy + v * S.shh, S.scz - 0.036 + bulge]));
  };
  for (let jj = 0; jj < gh; jj++)
    for (let ii = 0; ii < gw; ii++)
      for (const [a, b] of [
        [ii, jj],
        [ii + 1, jj],
        [ii, jj + 1],
        [ii, jj + 1],
        [ii + 1, jj],
        [ii + 1, jj + 1],
      ]) {
        const u = a / gw,
          w = b / gh,
          p = SP(u, w),
          np = npack(
            norm3(
              cross3(
                sub3(SP(Math.min(u + 0.01, 1), w), SP(Math.max(u - 0.01, 0), w)),
                sub3(SP(u, Math.min(w + 0.01, 1)), SP(u, Math.max(w - 0.01, 0))),
              ),
            ),
          );
        v(p, [u, w, d * 10 + seed], 16, 0, A, np);
      }
}
function antenna(base, seed, single) {
  MATR = 1;
  const chrome = 0xd8d8dc;
  for (const sx2 of single ? [1] : [-1, 1]) {
    const a0 = [base[0] + sx2 * (single ? 0 : 0.022), base[1], base[2]],
      dir = norm3(single ? [0.35 + seed * 0.3, 1, -0.25] : [sx2 * (0.62 + seed * 0.25), 1, -0.18]),
      L = [0.17, 0.15, 0.13],
      R0 = [0.0062, 0.0045, 0.0032];
    let p0 = a0;
    ball(...a0, 0.012, 0.012, 0.012, 0x9a9aa0, 10);
    for (let k = 0; k < 3; k++) {
      const p1 = [p0[0] + dir[0] * L[k], p0[1] + dir[1] * L[k], p0[2] + dir[2] * L[k]];
      tube(p0, p1, R0[k], R0[k], chrome, 8);
      if (k < 2)
        tube(
          p1,
          [p1[0] + dir[0] * 0.012, p1[1] + dir[1] * 0.012, p1[2] + dir[2] * 0.012],
          R0[k] * 1.35,
          R0[k] * 1.35,
          0xb8b8bc,
          8,
        );
      p0 = p1;
    }
    ball(...p0, 0.0085, 0.0085, 0.0085, chrome, 10);
  }
  MATR = 4;
}
function tvXF(tv) {
  const { x, y, z, yaw, tilt } = tv,
    cy = cos(yaw),
    sy = sin(yaw),
    ct = cos(tilt || 0),
    st = sin(tilt || 0),
    TS = tv.scale || 1.3;
  XF = p => {
    let px = (p[0] * ct - p[1] * st) * TS,
      py = (p[0] * st + p[1] * ct) * TS,
      pz = p[2] * TS;
    return [x + px * cy + pz * sy, y - 0.03 + py, z - px * sy + pz * cy];
  };
}
function buildSphereTV(tv, D) {
  tvXF(tv);
  const oK = K,
    oM = MATR;
  K = 13;
  MATR = 4;
  const cols = [0xf2efe8, 0xf08a3c, 0x9fd8c8, 0xd94a3a],
    col = cols[Math.floor((((tv.seed % 1) * 7.3) % 1) * 4)],
    R = 0.3,
    cy = 0.46,
    th0 = 0.66,
    N = D ? 48 : 22;
  surface(
    (a, b) => {
      const th = th0 + (PI - th0 - 0.02) * b;
      return [sin(th) * cos(a) * R, cy + sin(th) * sin(a) * R, cos(th) * R];
    },
    N,
    D ? 22 : 10,
    col,
  );
  const r1 = R * sin(th0),
    z1 = R * cos(th0);
  surface(
    (a, u) => {
      const r = lerp(r1, 0.158, u);
      return [cos(a) * r, cy + sin(a) * r, lerp(z1, 0.2, u)];
    },
    N,
    3,
    0x1d1d20,
  );
  MATR = 1;
  surface(
    (a, u) => {
      const r = r1 + 0.007 * cos(u * T);
      return [cos(a) * r, cy + sin(a) * r, z1 + 0.007 * sin(u * T)];
    },
    N,
    6,
    0xd8d8dc,
  );
  MATR = 4;
  tube([0, 0, 0], [0, 0.035, 0], 0.17, 0.165, 0x2a2a2d, D ? 32 : 16);
  surface((a, u) => [sin(a) * 0.165 * u, 0.035, cos(a) * 0.165 * u], D ? 32 : 16, 2, 0x2a2a2d);
  MATR = 1;
  tube([0, 0.035, 0], [0, 0.19, 0], 0.032, 0.026, 0xcfcfd4, 16);
  MATR = 4;
  ball(0, 0.185, 0, 0.06, 0.028, 0.06, col, 16);
  if (D) {
    ball(R * 0.93, cy + 0.06, 0.05, 0.022, 0.022, 0.016, 0x2b2b2d, 12);
    ball(R * 0.95, cy - 0.02, 0.04, 0.016, 0.016, 0.012, 0x2b2b2d, 10);
    MATR = 6;
    ball(R * 0.9, cy - 0.1, 0.12, 0.006, 0.006, 0.004, 0xff3a2a, 8);
    MATR = 4;
    antenna([0, cy + R - 0.005, -0.06], tv.seed % 1, true);
  }
  screenGrid(1, tv.seed, true, D);
  K = oK;
  MATR = oM;
  XF = p => p;
}
function buildConsoleTV(tv, D) {
  tvXF(tv);
  const oK = K,
    oM = MATR;
  K = 13;
  MATR = 5;
  const wood = [0x6e4527, 0x8a5a32, 0x4e3220][Math.floor((((tv.seed % 1) * 5.1) % 1) * 3)],
    wood2 = 0x3a2414,
    cream = 0xe3d9bf,
    brass = 0xc9a253,
    N = D ? 36 : 16;
  for (const sx2 of [-1, 1])
    for (const sz of [-1, 1]) {
      tube([sx2 * 0.31, 0, sz * 0.17], [sx2 * 0.26, 0.345, sz * 0.14], 0.012, 0.019, wood2, 10);
      MATR = 1;
      ball(sx2 * 0.31, 0.012, sz * 0.17, 0.016, 0.014, 0.016, brass, 8);
      MATR = 5;
    }
  sbox(0, 0.62, 0, 0.38, 0.29, 0.25, 0.16, wood, N, D ? 14 : 6);
  sbox(0, 0.915, 0, 0.405, 0.02, 0.27, 0.22, wood2, N, 6);
  sbox(0, 0.335, 0, 0.37, 0.012, 0.24, 0.25, wood2, N, 4);
  MATR = 4;
  const S = DS[2];
  loft(
    [
      [0.298, 0.31, 0.215, 0.22, 0, 0.7],
      [0.308, 0.305, 0.21, 0.22, 0, 0.7],
    ],
    cream,
    N,
  );
  ringFace(0.308, [0.305, 0.21, 0.22, 0, 0.7], [S.shw + 0.025, S.shh + 0.022, 0.34, S.scx, S.scy], cream, N);
  loft(
    [
      [0.308, S.shw + 0.025, S.shh + 0.022, 0.34, S.scx, S.scy],
      [0.282, S.shw + 0.004, S.shh + 0.004, 0.32, S.scx, S.scy],
    ],
    0x24211d,
    N,
  );
  loft(
    [
      [0.3, 0.31, 0.075, 0.25, 0, 0.415],
      [0.306, 0.305, 0.072, 0.25, 0, 0.415],
    ],
    0x6b5a40,
    N,
  );
  ringFace(0.306, [0.305, 0.072, 0.25, 0, 0.415], [0.0001, 0.0001, 0.25, 0, 0.415], 0x8c7656, N);
  if (D) {
    for (let k = 0; k < 14; k++) quad([-0.26 + k * 0.04, 0.415, 0.3066], [0.004, 0, 0], [0, 0.06, 0], 0x5a4934);
    MATR = 1;
    for (let k = 0; k < 3; k++) {
      const kx = -0.12 + k * 0.12;
      tube([kx, 0.505, 0.298], [kx, 0.505, 0.322], 0.022, 0.02, brass, 18);
      surface(
        (t, u) => [kx + sin(t) * 0.018 * (1 - u * 0.3), 0.505 + cos(t) * 0.018 * (1 - u * 0.3), 0.322 + u * 0.008],
        18,
        2,
        0xe0c37a,
      );
    }
    sbox(0, 0.88, 0.302, 0.06, 0.01, 0.003, 0.3, brass, 10, 4);
    MATR = 4;
    if (!tv.noAnt) antenna([0, 0.935, -0.08], tv.seed % 1, false);
  }
  screenGrid(2, tv.seed, false, D);
  K = oK;
  MATR = oM;
  XF = p => p;
}
function buildAnyTV(tv, D) {
  if (tv.design === 1) buildSphereTV(tv, D);
  else if (tv.design === 2) buildConsoleTV(tv, D);
  else buildTV(tv, D);
}

function tvScreenPos(x, y, z, yaw, TS, d = 0) {
  const S = DS[d],
    p = [S.scx * TS, S.scy * TS, (S.scz + 0.02) * TS];
  return [x + p[0] * cos(yaw) + p[2] * sin(yaw), y + p[1], z - p[0] * sin(yaw) + p[2] * cos(yaw)];
}
