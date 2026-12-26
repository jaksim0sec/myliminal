// 학교 · 캠핑 · 겨울 · 자물쇠 · 바다 열차
const roundRoof = (hw, y, h, hl, col, n = 16) =>
  surface(
    (a, b) => {
      const t = (a / T) * PI;
      return [-cos(t) * hw, y + Math.pow(sin(t), 0.7) * h, lerp(-hl, hl, b)];
    },
    n,
    1,
    col,
  );

// ---------- 교실 ----------
function buildDesk(m) {
  withKit(() => {
    const st = 0x8f979c,
      w = WOODS[1];
    MATR = 5;
    obox([0, 0.6, 0], [0.31, 0, 0], [0, 0.014, 0], [0, 0, 0.21], w);
    MATR = 4;
    obox([0, 0.52, -0.02], [0.27, 0, 0], [0, 0.045, 0], [0, 0, 0.17], 0x9aa7a8);
    MATR = 1;
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) tube([s * 0.27, 0.58, t * 0.16], [s * 0.28, 0, t * 0.19], 0.011, 0.011, st, 8);
      tube([s * 0.277, 0.12, -0.18], [s * 0.277, 0.12, 0.18], 0.009, 0.009, st, 6);
      for (const t of [-1, 1]) tube([s * 0.17, t > 0 ? 0.76 : 0.36, 0.38 + t * 0.15], [s * 0.18, 0, 0.38 + t * 0.17], 0.011, 0.011, st, 8);
    }
    MATR = 5;
    obox([0, 0.365, 0.38], [0.19, 0, 0], [0, 0.011, 0], [0, 0, 0.18], w);
    obox([0, 0.68, 0.535], [0.19, 0, 0], [0, 0.075, 0], [0, 0, 0.01], w);
    if (m.bk) {
      MATR = 3;
      [0x3f6d8f, 0xd8a23c, 0xb5483c].forEach((c0, i) => obox([-0.16 + i * 0.012, 0.628 + i * 0.027, 0.02], [0.075, 0, 0.012 * i], [0, 0.0125, 0], [-0.012 * i, 0, 0.1], c0));
      obox([0.12, 0.617, 0.03], [0.07, 0, 0.02], [0, 0.002, 0], [-0.026, 0, 0.092], 0xf6f3ea);
    }
  });
}
const BD = { w: 1.25, h: 0.55, y: 1.28 };
function buildBoard(m) {
  withKit(() => {
    const { w, h, y } = BD;
    MATR = 5;
    for (const [a, b, ux, uy] of [
      [0, y + h + 0.03, w + 0.06, 0.03],
      [0, y - h - 0.03, w + 0.06, 0.03],
      [-w - 0.03, y, 0.03, h],
      [w + 0.03, y, 0.03, h],
    ])
      obox([a, b, 0], [ux, 0, 0], [0, uy, 0], [0, 0, 0.03], WOODS[1]);
    obox([0, y - h - 0.065, 0.06], [w * 0.95, 0, 0], [0, 0.012, 0], [0, 0, 0.05], WOODS[1]);
    MATR = 3;
    obox([0, y, 0], [w, 0, 0], [0, h, 0], [0, 0, 0.014], boardCol(m));
    for (const [x, c0] of [
      [-0.5, 0xffffff],
      [-0.4, 0xf2c94c],
      [-0.31, 0xe58aa0],
    ])
      tube([x, y - h - 0.046, 0.07], [x + 0.06, y - h - 0.046, 0.075], 0.007, 0.007, c0, 7);
    obox([0.55, y - h - 0.035, 0.065], [0.07, 0, 0], [0, 0.018, 0], [0, 0, 0.025], 0x3d4a55);
    MATR = 1;
    for (const s of [-1, 1]) {
      tube([s * (w - 0.12), y - h, 0], [s * (w - 0.12), 0, 0], 0.018, 0.018, 0x8f979c, 9);
      tube([s * (w - 0.12), 0.03, -0.26], [s * (w - 0.12), 0.03, 0.26], 0.018, 0.018, 0x8f979c, 9);
    }
  });
}
const boardCol = m => [0x2c5545, 0x2b2e33][m.c] || 0x2c5545;
let boardQuadM = null;
const boardTex = new Map();
const boardText = p => (typeof p.meta.tx === 'string' ? [...p.meta.tx].slice(0, 60).join('') : '');
// 칠판 글씨: 글만 저장하고 분필 자국은 각자 기기에서 그림
function chalkTex(text, c0) {
  const key = c0 + '|' + text;
  let q = boardTex.get(key);
  if (q) return q.t;
  boardTex.set(key, (q = { t: null }));
  const W = 1000,
    H1 = 440,
    k = document.createElement('canvas'),
    z = k.getContext('2d');
  k.width = W;
  k.height = H1;
  const paint = () => {
    z.fillStyle = hex(c0);
    z.fillRect(0, 0, W, H1);
    const R0 = SRNG(text.length * 31 + 5);
    z.globalAlpha = 0.035;
    z.fillStyle = '#fff';
    for (let i = 0; i < 26; i++) {
      z.save();
      z.translate(R0() * W, R0() * H1);
      z.rotate((R0() - 0.5) * 0.7);
      z.fillRect(-160, -22, 320, 44);
      z.restore();
    }
    z.globalAlpha = 1;
    let s = 120,
      rows;
    for (; s > 40; s -= 6) {
      z.font = `${s}px LetterHand, Pretendard, sans-serif`;
      rows = [];
      let cur = '';
      for (const ch of text) {
        if (z.measureText(cur + ch).width > W - 120) {
          rows.push(cur);
          cur = '';
        }
        cur += ch;
      }
      rows.push(cur);
      if (rows.length * s * 1.12 < H1 - 60) break;
    }
    z.textAlign = 'center';
    z.textBaseline = 'middle';
    z.fillStyle = '#f4f2ea';
    rows.forEach((r, i) => z.fillText(r.trim(), W / 2, H1 / 2 + (i - (rows.length - 1) / 2) * s * 1.12));
    // 분필 가루가 빠진 자국
    z.fillStyle = hex(c0);
    for (let i = 0; i < 5200; i++) z.fillRect(R0() * W, R0() * H1, 1 + R0() * 2.4, 1 + R0() * 1.6);
    if (!q.t) q.t = newTex();
    texFill(q.t, k);
  };
  paint();
  document.fonts.load('80px LetterHand', text).then(paint, () => {});
  return q.t;
}
function boardDraw(p, flat) {
  plainDraw(p);
  const text = boardText(p);
  if (flat || !text) return;
  const t = chalkTex(text, boardCol(p.meta));
  if (!boardQuadM) {
    const sa = A;
    A = [];
    withKit(() => {
      MATR = 10;
      paintGrid([0, BD.y, 0.0165], [1, 0, 0], [0, 1, 0], [0, 0, 1], BD.w, BD.h, (a, b) => [a, 1 - b, 0], 1, 1);
    });
    boardQuadM = mesh(A);
    A = sa;
  }
  g.activeTexture(g.TEXTURE0 + PIC_UNIT);
  g.bindTexture(g.TEXTURE_2D, t);
  g.activeTexture(g.TEXTURE7);
  draw(boardQuadM);
}
const LOCK_C = [0x8fb3b0, 0xe7dfd0, 0x44607a, 0xd58a7a];
function buildLocker(m) {
  withKit(() => {
    const col = LOCK_C[m.c] || LOCK_C[0],
      dk = mixHex(col, 0x000000, 0.35);
    MATR = 4;
    obox([0, 0.8, 0], [0.62, 0, 0], [0, 0.8, 0], [0, 0, 0.21], mixHex(col, 0x000000, 0.12));
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const x = -0.459 + i * 0.306,
          y = 0.42 + j * 0.78,
          open = i === 2 && j === 1;
        MATR = open ? 3 : 4;
        obox([x, y, 0.212], [0.141, 0, 0], [0, 0.375, 0], [0, 0, open ? 0.001 : 0.009], open ? 0x2a3030 : col);
        if (open) {
          MATR = 4;
          obox([x - 0.141 + 0.05, y, 0.212 + 0.13], [0.05, 0, 0.13], [0, 0.375, 0], [0.008, 0, -0.003], col);
          MATR = 3;
          [0xc9543f, 0xe9d9a8, 0x4d7a91].forEach((c0, k) => obox([x - 0.07 + k * 0.045, y - 0.26, 0.15], [0.017, 0, 0], [0, 0.1, 0], [0, 0, 0.06], c0));
          continue;
        }
        MATR = 3;
        for (let k = 0; k < 4; k++) quad([x, y + 0.28 - k * 0.032, 0.2222], [0.075, 0, 0], [0, 0.006, 0], dk);
        MATR = 1;
        obox([x + 0.1, y - 0.03, 0.228], [0.01, 0, 0], [0, 0.042, 0], [0, 0, 0.009], 0xc9ccd0);
      }
  });
}
function buildClassWin(m) {
  withKit(() => {
    const W = 2.1,
      pl = 0xf0ece1,
      fr = 0xb7bcbd;
    MATR = 3;
    obox([0, 0.4 - 0.4, 0], [W, 0, 0], [0, 0.8, 0], [0, 0, 0.1], pl);
    obox([0, 2.52, 0], [W, 0, 0], [0, 0.17, 0], [0, 0, 0.1], pl);
    for (const s of [-1, 1]) obox([s * (W - 0.1), 1.58, 0], [0.1, 0, 0], [0, 0.78, 0], [0, 0, 0.1], pl);
    MATR = 4;
    obox([0, 0.82, 0.05], [W, 0, 0], [0, 0.02, 0], [0, 0, 0.16], 0xe2ddd0);
    MATR = 1;
    for (let i = 0; i < 5; i++) obox([lerp(-1.9, 1.9, i / 4), 1.59, 0], [0.022, 0, 0], [0, 0.76, 0], [0, 0, 0.035], fr);
    for (const y of [0.86, 1.95, 2.33]) obox([0, y, 0], [1.9, 0, 0], [0, 0.02, 0], [0, 0, 0.035], fr);
    // 바람에 부푼 커튼
    MATR = 13;
    const cl = [0xf4efe2, 0xf2dc9a, 0xbcd3dc][m.c] || 0xf4efe2;
    for (const s of [-1, 1])
      surface(
        (a, b) => {
          const q = a / T,
            f = Math.min(q, 1 - q) * 2,
            y = lerp(2.36, 0.7, b),
            x = s * (1.86 - f * (0.72 - 0.16 * sin(b * PI)));
          return [x, y, 0.13 + 0.045 * sin(f * 30) * (0.5 + b) + (s < 0 ? 0.34 : 0.12) * b * b * f + (q > 0.5 ? 0.004 : 0)];
        },
        56,
        10,
        cl,
      );
  });
}

// ---------- 겨울: 눈사람. 만든 때부터 사흘에 걸쳐 녹음 ----------
const MELT_MS = 3 * 864e5,
  meltOf = m => clamp(Math.floor(((Date.now() - (m.at || Date.now())) / MELT_MS) * 8), 0, 8);
function buildSnowman(m) {
  const k = 1 - meltOf(m) / 8;
  withKit(() => {
    const w = 0xf3f7fb,
      sq = 0.55 + 0.45 * k;
    MATR = 3;
    // 녹은 자리
    if (k < 1) {
      MATR = 4;
      lathe(
        0,
        0,
        0,
        [
          [0.42 * (1.15 - k * 0.5), 0.002],
          [0.3 * (1.15 - k * 0.5), 0.02],
          [0.002, 0.026],
        ],
        0xcfe2ee,
        26,
      );
      MATR = 3;
    }
    const r1 = 0.27 * (0.35 + 0.65 * k),
      r2 = 0.19 * k,
      y1 = r1 * 0.86 * sq,
      y2 = y1 + (r1 * 0.72 + r2 * 0.8) * sq;
    if (k > 0.02) sbox(0, y1, 0, r1 * (1.25 - 0.25 * k), r1 * sq, r1 * (1.25 - 0.25 * k), 0.95, w, 26, 16);
    if (k > 0.3) {
      const tl = (1 - k) * 0.07;
      sbox(tl, y2, 0, r2, r2 * 0.95, r2, 0.95, w, 24, 14);
      MATR = 4;
      for (const s of [-1, 1]) ball(tl + s * r2 * 0.36, y2 + r2 * 0.22, r2 * 0.88, 0.017, 0.017, 0.013, 0x1d1b1c, 8);
      tube([tl, y2 - r2 * 0.05, r2 * 0.92], [tl + 0.01, y2 - r2 * 0.1, r2 * 0.92 + 0.12], 0.02, 0.002, 0xe07a2c, 9);
      for (let i = 0; i < 2; i++) ball(0, y1 + r1 * (0.25 + i * 0.4) * sq, r1 * (0.97 - i * 0.12), 0.016, 0.016, 0.012, 0x2a2627, 8);
      MATR = 3;
      surface(
        (a, u0) => {
          const c0 = r2 * 0.82 + 0.032 * cos(u0 * T);
          return [tl + sin(a) * c0, y2 - r2 * 0.78 + 0.032 * sin(u0 * T), cos(a) * c0];
        },
        26,
        8,
        [0xd23b2e, 0x3d6fa8, 0x3f7d58, 0xe0b04a][m.c] || 0xd23b2e,
      );
      obox([tl + r2 * 0.5, y2 - r2 * 0.78 - 0.08, r2 * 0.78], [0.032, 0, 0], [0.012, 0.085, 0], [0, 0, 0.011], [0xd23b2e, 0x3d6fa8, 0x3f7d58, 0xe0b04a][m.c] || 0xd23b2e);
    }
    // 나뭇가지 팔은 녹으면 바닥으로 떨어짐
    MATR = 9;
    for (const s of [-1, 1]) {
      const a = k > 0.3 ? [s * r1 * 0.85, y1 + r1 * 0.35 * sq, 0] : [s * 0.12, 0.03, 0.16],
        b = k > 0.3 ? [s * (r1 + 0.24), y1 + r1 * 0.35 + 0.17 * k - 0.05, 0.03] : [s * 0.42, 0.035, 0.24];
      tube(a, b, 0.011, 0.007, 0x4b372b, 6);
      const e = v3add(a, sub3(b, a), 0.68);
      tube(e, v3add(e, [s * 0.05, k > 0.3 ? 0.08 : 0.01, 0.03]), 0.006, 0.004, 0x4b372b, 5);
    }
    if (k <= 0.3) {
      MATR = 4;
      tube([0.05, 0.04, 0.2], [0.12, 0.035, 0.29], 0.02, 0.003, 0xe07a2c, 9);
    }
  });
}

// ---------- 캠핑카 ----------
const CAMP = [
  [0xf3ead8, 0x5b8f8b],
  [0xf6f1e6, 0xd9774a],
  [0xeae4d6, 0x3f4c5c],
];
function buildCamper(m) {
  withKit(() => {
    const [a, b] = CAMP[m.c] || CAMP[0],
      L = 1.75,
      W = 0.82,
      win = (c0, ux, uy, n) => {
        MATR = 1;
        obox(c0, ux.map(x => x * 1.07), uy.map(x => x * 1.1), n.map(x => x * 0.012), 0xc9c6bd);
        MATR = 6;
        quad(v3add(c0, n, 0.0135), ux, uy, 0xc98f4e);
        MATR = 13;
        for (const s of [-1, 1]) quad(v3add(v3add(c0, n, 0.0145), ux, s * 0.76), ux.map(x => x * 0.24), uy, 0xf5ead2);
      };
    MATR = 4;
    sbox(0, 0.62, 0, L, 0.36, W, 0.22, b, 44, 14);
    sbox(-0.05, 1.18, 0, L * 0.95, 0.56, W * 0.97, 0.26, a, 44, 18);
    MATR = 1;
    for (const s of [-1, 1]) obox([0, 0.88, s * (W + 0.002)], [L * 0.96, 0, 0], [0, 0.012, 0], [0, 0, 0.012], 0xd5d2ca);
    win([-0.62, 1.24, W * 0.955], [0.38, 0, 0], [0, 0.2, 0], [0, 0, 1]);
    win([0.98, 1.24, W * 0.95], [0.3, 0, 0], [0, 0.2, 0], [0, 0, 1]);
    for (const x of [-0.75, 0.35]) win([x, 1.24, -W * 0.955], [-0.4, 0, 0], [0, 0.2, 0], [0, 0, -1]);
    // 문
    MATR = 4;
    obox([0.27, 0.98, W * 0.965], [0.25, 0, 0], [0, 0.6, 0], [0, 0, 0.014], mixHex(a, b, 0.22));
    MATR = 6;
    quad([0.27, 1.28, W * 0.965 + 0.016], [0.15, 0, 0], [0, 0.17, 0], 0xc98f4e);
    MATR = 1;
    ball(0.45, 0.95, W * 0.965 + 0.03, 0.018, 0.018, 0.018, 0xd5d2ca, 8);
    // 바퀴
    for (const x of [-1.02, 1.08])
      for (const s of [-1, 1]) {
        MATR = 3;
        tube([x, 0.27, s * (W - 0.16)], [x, 0.27, s * (W + 0.03)], 0.27, 0.27, 0x232426, 22);
        discZ(x, 0.27, s * (W + 0.031), 0.27, 0x232426, 22, 2);
        MATR = 1;
        discZ(x, 0.27, s * (W + 0.036), 0.13, 0xd8d6cf, 18, 2, s * 0.012);
      }
    MATR = 11;
    for (const s of [-1, 1]) ball(L * 0.985, 0.66, s * 0.55, 0.03, 0.075, 0.075, 0xffd9a0, 12);
    // 차양
    MATR = 13;
    for (let i = 0; i < 8; i++)
      quad([-1.2 + (i + 0.5) * 0.28, 1.66 - 0.13, W + 0.55], [0.14, 0, 0], [0, 0.13, -0.6], i % 2 ? 0xfaf5e8 : b);
    MATR = 5;
    for (const x of [-1.18, 1.02]) tube([x, 1.4, W + 1.14], [x, 0, W + 1.16], 0.014, 0.014, WOODS[1], 7);
    MATR = 11;
    for (let i = 0; i < 9; i++) ball(lerp(-1.15, 1, i / 8), 1.37 - 0.05 * sin((i / 8) * PI * 4) ** 2, W + 1.15, 0.022, 0.026, 0.022, GLOW[0], 8);
  });
}

// ---------- 편지 자물쇠 ----------
const HEARTS = [0xd8433b, 0xf0b440, 0x4f8fc0, 0x6da56a, 0xe58aa0, 0xc9a263, 0x8b78c4];
function buildLocks() {
  withKit(() => {
    const W = 1.05;
    MATR = 4;
    for (const s of [-1, 1]) {
      tube([s * W, -0.2, 0], [s * W, 1.3, 0], 0.032, 0.032, 0x39413f, 12);
      ball(s * W, 1.32, 0, 0.045, 0.045, 0.045, 0x39413f, 12);
    }
    for (const y of [0.24, 1.18]) tube([-W, y, 0], [W, y, 0], 0.02, 0.02, 0x39413f, 9);
    MATR = 1;
    for (let i = -6; i < 14; i++)
      for (const d of [1, -1]) {
        let x0 = -W + i * 0.157,
          x1 = x0 + 0.94,
          y0 = 0.24,
          y1 = 1.18;
        if (x1 < -W || x0 > W) continue;
        if (x0 < -W) ((y0 += -W - x0), (x0 = -W));
        if (x1 > W) ((y1 -= x1 - W), (x1 = W));
        const f = y => (d > 0 ? y : 1.42 - y);
        tube([x0, f(y0), d * 0.004], [x1, f(y1), d * 0.004], 0.0045, 0.0045, 0x9aa09d, 4);
      }
    for (let i = 0; i < 17; i++) {
      const x = lerp(-0.9, 0.9, hashI(i, 71)),
        y = 0.42 + hashI(i, 72) * 0.62,
        r = (hashI(i, 73) - 0.5) * 0.5,
        s = 0.045 + 0.022 * hashI(i, 74),
        z = 0.028 + 0.012 * (i % 3),
        cs = cos(r),
        sn = sin(r),
        P0 = (a, b) => [x + (a * cs - b * sn) * s, y + (a * sn + b * cs) * s, z],
        col = HEARTS[i % 7],
        heart = i % 3 !== 1;
      MATR = 4;
      const rim = [];
      for (let k = 0; k < 22; k++) {
        const t = (k / 22) * T;
        rim.push(
          heart
            ? [sin(t) ** 3 * 1.05, 0.85 * cos(t) - 0.33 * cos(2 * t) - 0.13 * cos(3 * t) - 0.05 * cos(4 * t)]
            : [Math.sign(sin(t)) * Math.pow(abs(sin(t)), 0.35) * 0.85, Math.sign(cos(t)) * Math.pow(abs(cos(t)), 0.35) * 0.72],
        );
      }
      rim.forEach((q, k) => {
        const e = rim[(k + 1) % 22],
          a = P0(...q),
          b = P0(...e);
        facet(P0(0, 0), b, a, col);
        const ab = [a[0], a[1], z - 0.022],
          bb = [b[0], b[1], z - 0.022];
        facet(a, b, bb, col);
        facet(a, bb, ab, col);
      });
      MATR = 1;
      const h = [];
      for (let k = 0; k <= 8; k++) h.push(P0(cos((k / 8) * PI) * 0.45, 0.6 + sin((k / 8) * PI) * 0.75));
      polyTube(
        h.map(q => [q[0], q[1], z - 0.011]),
        s * 0.13,
        s * 0.13,
        0xc9ccd0,
        6,
      );
    }
  });
}

// ---------- 바다 열차. 선로 한 줄을 놓으면 양쪽 안개 속으로 이어지고, 정해진 시각마다 지나감 ----------
//   지나가는 때는 시계로만 정함: 저장도 통신도 없지만 같은 공간을 보는 사람에게는 같은 순간에 지나감
const TR = { half: 96, v: 8.5, car: 5.3, n: 3 },
  RAIL_C = [
    [0xf1e7d0, 0x4f8a86],
    [0xf3ecdd, 0xc4503a],
    [0xe9e9e4, 0x33465e],
  ];
// 선로 높이: 물·구름에서는 수면 바로 위, 초원에서는 땅을 부드럽게 따라감
function railY(p, s) {
  const x = p.x + sin(p.yaw) * s,
    z = p.z + cos(p.yaw) * s;
  if (Space.ground === 'water') return Space.W + 0.035;
  let q = 0;
  for (const d of [-3, -1.5, 0, 1.5, 3]) q += Math.max(-0.4, H(x + sin(p.yaw) * d, z + cos(p.yaw) * d));
  return q / 5 + 0.07;
}
const railMs = new Map();
function trainOwn(p) {
  if (p.thumb || !p.uid) return trainCar(p.meta.c, true);
  const key = [r3(p.x), r3(p.z), r3(p.yaw), Space.ground].join();
  let m = railMs.get(p.uid);
  if (m && m.key === key) return m;
  if (m) g.deleteBuffer(m[0]);
  const sa = A;
  A = [];
  withKit(() => {
    const base = p.y,
      st = 4,
      y = [];
    for (let s = -TR.half; s <= TR.half; s += st) y.push(railY(p, s) - base);
    const at = s => {
      const f = clamp((s + TR.half) / st, 0, y.length - 1.001),
        i = Math.floor(f);
      return lerp(y[i], y[i + 1], f - i);
    };
    p._ry = at;
    MATR = 1;
    for (let i = 1; i < y.length; i++) {
      const s0 = -TR.half + (i - 1) * st,
        d = [0, (y[i] - y[i - 1]) / 2, st / 2];
      for (const x of [-0.42, 0.42]) obox([x, (y[i] + y[i - 1]) / 2 + 0.045, s0 + st / 2], d, [0.02, 0, 0], [0, 0.026, 0], 0x8a7f78);
    }
    MATR = 9;
    for (let s = -54; s <= 54; s += 0.72) obox([0, at(s) - 0.005, s], [0.66, 0, 0], [0, 0.03, 0], [0, 0, 0.1], 0x5a4636);
  });
  m = finishMesh(A, 0);
  A = sa;
  m.key = key;
  railMs.set(p.uid, m);
  return m;
}
const carMs = [];
function trainCar(c0, thumb) {
  if (carMs[c0]) return carMs[c0];
  const sa = A;
  A = [];
  withKit(() => {
    const [a, b] = RAIL_C[c0] || RAIL_C[0],
      hl = TR.car / 2 - 0.12,
      hw = 0.76,
      y0 = 0.34;
    MATR = 4;
    obox([0, y0 + 0.36, 0], [hw, 0, 0], [0, 0.36, 0], [0, 0, hl], b);
    obox([0, y0 + 0.745, 0], [hw + 0.006, 0, 0], [0, 0.018, 0], [0, 0, hl + 0.006], a);
    obox([0, y0 + 1.52, 0], [hw, 0, 0], [0, 0.11, 0], [0, 0, hl], a);
    roundRoof(hw + 0.03, y0 + 1.62, 0.2, hl + 0.03, mixHex(a, 0x6b6f70, 0.5));
    for (const s of [-1, 1]) surface((t, u0) => [-cos(t / 2) * hw * u0, y0 + 1.62 + Math.pow(sin(t / 2), 0.7) * 0.2 * u0, s * hl], 16, 2, a);
    // 창과 기둥
    const n = 7;
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) obox([s * (hw - 0.02), y0 + 1.09, lerp(-hl, hl, i / n)], [0.022, 0, 0], [0, 0.34, 0], [0, 0, 0.055], a);
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const z = lerp(-hl, hl, (i + 0.5) / n);
        MATR = 6;
        quad([s * (hw - 0.035), y0 + 1.09, z], [0, 0, -s * (hl / n)], [0, 0.34, 0], 0xb98a50);
        // 앉아 있는 손님의 뒷모습
        if (hashI(i * 3 + (s > 0 ? 1 : 0), 17) > 0.52) {
          MATR = 3;
          const zz = z + (hashI(i, 19) - 0.5) * 0.2;
          surface((t, u0) => [s * (hw - 0.03), y0 + 1.05 + cos(t) * 0.13 * u0, zz + sin(t) * 0.13 * u0], 16, 1, 0x3a2a20);
          quad([s * (hw - 0.03), y0 + 0.83, zz], [0, 0, -s * 0.11], [0, 0.09, 0], 0x3a2a20);
        }
        MATR = 4;
      }
    for (const s of [-1, 1]) {
      MATR = 4;
      obox([0, y0 + 1.09, s * hl], [0.05, 0, 0], [0, 0.34, 0], [0, 0, 0.02], a);
      for (const t of [-1, 1]) {
        MATR = 4;
        obox([t * 0.71, y0 + 1.09, s * hl], [0.05, 0, 0], [0, 0.34, 0], [0, 0, 0.02], a);
        MATR = 6;
        quad([t * 0.36, y0 + 1.09, s * (hl - 0.01)], [s * 0.31, 0, 0], [0, 0.34, 0], 0xb98a50);
        MATR = 11;
        ball(t * 0.5, y0 + 0.44, s * (hl + 0.01), 0.075, 0.075, 0.03, 0xffe0b0, 14);
      }
    }
    MATR = 3;
    obox([0, y0 - 0.06, 0], [hw * 0.8, 0, 0], [0, 0.06, 0], [0, 0, hl * 0.95], 0x26282a);
    for (const z of [-1.7, -1.2, 1.2, 1.7]) for (const s of [-1, 1]) tube([s * 0.36, 0.2, z], [s * 0.47, 0.2, z], 0.17, 0.17, 0x303234, 16);
    for (const s of [-1, 1]) obox([0, y0 + 0.05, s * (hl + 0.08)], [0.08, 0, 0], [0, 0.05, 0], [0, 0, 0.1], 0x26282a);
  });
  carMs[c0] = finishMesh(A, 1);
  A = sa;
  return carMs[c0];
}
// 지금 열차 가운데의 자리 (선로를 따라 잰 거리). 안 지나가는 중이면 null
function trainAt(p) {
  const len = (TR.half * 2) / TR.v,
    per = p.meta.of ? 60 : 180;
  let t = (Date.now() / 1000) % per;
  if (p._go) {
    t = (performance.now() - p._go) / 1000;
    if (t > len) p._go = 0;
  }
  return t >= 0 && t < len ? -TR.half + t * TR.v : null;
}
function trainFrame() {
  for (const p of Props.list) {
    if (p.type !== 'train') continue;
    p._R = TR.half;
    const s = trainAt(p);
    p._ts = s;
    // 창에서 새는 불빛이 풀과 물을 훑고 지나감
    p._lp = s === null || !p._ry ? null : [p.x + sin(p.yaw) * s, p.y + p._ry(s) + 2.4, p.z + cos(p.yaw) * s];
  }
}
function trainDraw(p, flat) {
  g.uniform1f(u('rotY'), p.yaw);
  g.uniform1f(u('objS'), 1);
  g.uniform3f(u('shift'), p.x, p.y, p.z);
  draw(trainOwn(p));
  if (flat || p._ts == null) return;
  const m = trainCar(p.meta.c);
  for (let i = 0; i < TR.n; i++) {
    const s = p._ts + (i - (TR.n - 1) / 2) * TR.car;
    if (abs(s) > TR.half) continue;
    g.uniform3f(u('shift'), p.x + sin(p.yaw) * s, p.y + p._ry(s) + 0.02 + 0.006 * sin(s * 4 + i), p.z + cos(p.yaw) * s);
    draw(m);
  }
}

for (const d of [
  { id: 'desk', name: '책상과 의자', cat: 'deco', radius: 0.42, height: 0.78, scale: [0.8, 1.6], top: { y: 0.614, hw: 0.3, hd: 0.2 }, meta: { bk: true }, build: buildDesk },
  {
    id: 'board',
    name: '칠판',
    cat: 'show',
    radius: 0.7,
    span: 1.3,
    height: 1.9,
    scale: [0.7, 1.8],
    wide: true,
    meta: { c: 0, tx: '' },
    variant: m => String(m.c),
    build: buildBoard,
    paint: boardDraw,
    solid: lineSolid(-1.1, 1.1, 0, 0.14),
  },
  { id: 'locker', name: '사물함', cat: 'deco', radius: 0.62, height: 1.6, scale: [0.7, 1.6], meta: { c: 0 }, build: buildLocker, solid: lineSolid(-0.5, 0.5, 0, 0.24) },
  {
    id: 'classwin',
    name: '교실 창가',
    cat: 'deco',
    radius: 2.1,
    height: 2.7,
    scale: [0.8, 2],
    wide: true,
    hollow: true,
    meta: { c: 0 },
    build: buildClassWin,
    solid: lineSolid(-2, 2, 0, 0.2),
  },
  {
    id: 'snowman',
    name: '눈사람',
    cat: 'deco',
    radius: 0.32,
    height: 0.82,
    scale: [0.6, 2.4],
    meta: { c: 0, at: 0 },
    variant: m => m.c + '|' + meltOf(m),
    build: buildSnowman,
    init: p => p.meta.at || (p.meta.at = Date.now()),
  },
  {
    id: 'camper',
    name: '캠핑카',
    cat: 'deco',
    radius: 1.7,
    height: 1.8,
    scale: [0.8, 1.8],
    wide: true,
    meta: { c: 0 },
    build: buildCamper,
    solid: lineSolid(-1.2, 1.2, 0, 0.78),
    light: { at: [-0.1, 1.5, 2.6], dir: false, warm: true, color: [1, 0.66, 0.36], power: 1.5, flicker: false },
    glow: () => Array.from({ length: 9 }, (_, i) => [lerp(-1.15, 1, i / 8), 1.36, 1.97, 0.16, 0.55]),
  },
  { id: 'locks', name: '편지 자물쇠', cat: 'func', radius: 0.6, span: 1.05, height: 1.35, scale: [0.7, 1.8], wide: true, build: buildLocks, solid: lineSolid(-1, 1, 0, 0.1) },
  {
    id: 'train',
    name: '바다 열차',
    cat: 'deco',
    radius: 2.4,
    height: 2.2,
    scale: [1, 1],
    wide: true,
    hollow: true,
    one: '선로는 한 줄만 놓을 수 있어요',
    clear: [0.62, 60],
    meta: { c: 0, of: true },
    build: () => {},
    own: trainOwn,
    paint: trainDraw,
    init: p => {
      if (WORLD.booted) p._go = performance.now() + 700;
    },
    light: { at: [0, 1.4, 0], dir: false, warm: true, color: [1, 0.7, 0.4], power: 9, flicker: false },
  },
])
  registerProp(d);
{
  const sw = (key, cols) => ({ key, type: 'swatch', opts: cols.map((c, v) => ({ v, c })) }),
    scatter = { type: 'act', icon: 'scatter', label: '흩뿌리기', fn: p => scatterProp(p) };
  Object.assign(PROP_UI, {
    desk: [{ key: 'bk', type: 'toggle', icon: 'text', label: '책' }, scatter],
    board: [{ type: 'act', icon: 'text', label: '글쓰기', fn: p => writeOpen(p) }, sw('c', [0x2c5545, 0x2b2e33])],
    locker: [sw('c', LOCK_C)],
    classwin: [sw('c', [0xf4efe2, 0xf2dc9a, 0xbcd3dc])],
    snowman: [
      { type: 'act', icon: 'snow', label: '다시 뭉치기', show: p => meltOf(p.meta) > 0, fn: p => (Props.update(p, { meta: { at: Date.now() } }), buildChips()) },
      sw('c', [0xd23b2e, 0x3d6fa8, 0x3f7d58, 0xe0b04a]),
    ],
    camper: [sw('c', CAMP.map(q => q[1]))],
    locks: [{ type: 'act', icon: 'letter', label: '편지함 열기', fn: () => setTimeout(boxOpen) }],
    train: [
      { type: 'act', icon: 'play', label: '지금 보내기', fn: p => (p._go = performance.now()) },
      { key: 'of', type: 'toggle', icon: 'turn', label: '1분마다' },
      sw('c', RAIL_C.map(q => q[1])),
    ],
  });
}
// ---------- 칠판 글쓰기 ----------
const wr = document.getElementById('wr'),
  wrI = document.getElementById('wrI');
let wrP = null;
function writeOpen(p) {
  wrP = p;
  wrI.value = boardText(p);
  setTimeout(() => {
    openSheet('wr');
    wrI.focus({ preventScroll: true });
  });
}
document.getElementById('wrGo').onclick = () => {
  const p = wrP;
  closeSheet();
  if (!p || !Props.list.includes(p)) return;
  Hist.commit();
  Props.update(p, { meta: { tx: [...wrI.value.replace(/\s+/g, ' ').trim()].slice(0, 60).join('') } });
  Hist.commit();
};
wrI._key = e => {
  if (e.key === 'Enter' && !e.isComposing) document.getElementById('wrGo').click();
};
