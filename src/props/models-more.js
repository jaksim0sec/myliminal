// 학교 · 캠핑 · 겨울 · 자물쇠 · 바다 열차
const roundRoof = (hw, y, h, hl, col, n = 16) =>
  surface(
    (a, b) => {
      const t = (a / T) * PI;
      return [-cos(t) * hw, y + Math.pow(Math.max(0, sin(t)), 0.7) * h, lerp(-hl, hl, b)];
    },
    n,
    1,
    col,
  );

// ---------- 교실 ----------
function buildDesk(m) {
  withKit(() => {
    const st = 0xb3b9bb,
      w = 0xc79a66,
      ply = 0xe0bd8c,
      foot = (x, z) => {
        MATR = 3;
        tube([x, 0, z], [x, 0.03, z], 0.0155, 0.0145, 0x2a2b2d, 10);
        MATR = 1;
      };
    // 상판: 모서리를 둥글린 합판 + 앞쪽 연필 홈
    MATR = 5;
    slab((a, b) => { const [q, r] = squir(a, b, 0.07); return [q * 0.315, 0.614, -r * 0.215]; }, 10, 8, -0.02, w, ply);
    MATR = 3;
    obox([0, 0.6143, -0.183], [0.2, 0, 0], [0, 0.0008, 0], [0, 0, 0.0075], 0x7a5a38);
    // 구부린 쇠파이프 다리
    MATR = 1;
    for (const s of [-1, 1]) {
      sweep(bend([[s * 0.288, 0.02, 0.19], [s * 0.272, 0.58, 0.155], [s * 0.272, 0.58, -0.155], [s * 0.288, 0.02, -0.19]], 0.05), 0.0115, st, 10);
      tube([s * 0.285, 0.13, -0.183], [s * 0.285, 0.13, 0.183], 0.008, 0.008, st, 8);
      foot(s * 0.288, 0.19);
      foot(s * 0.288, -0.19);
    }
    tube([-0.285, 0.13, -0.12], [0.285, 0.13, -0.12], 0.008, 0.008, st, 8);
    // 서랍: 앞이 트인 철판 상자
    MATR = 4;
    const tr = 0x8fa3a3;
    obox([0, 0.488, -0.005], [0.255, 0, 0], [0, 0.003, 0], [0, 0, 0.165], tr);
    for (const s of [-1, 1]) obox([s * 0.255, 0.537, -0.005], [0.003, 0, 0], [0, 0.052, 0], [0, 0, 0.165], tr);
    obox([0, 0.537, -0.17], [0.258, 0, 0], [0, 0.052, 0], [0, 0, 0.003], tr);
    obox([0, 0.49, 0.162], [0.258, 0, 0], [0, 0.006, 0], [0, 0, 0.004], tr);
    for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) screw([s * 0.2585, 0.56, z], [s, 0, 0], 0.0055);
    book([-0.1, 0.492, 0.02], 0.085, 0.011, 0.12, 0.06, 0x5f7f9a);
    book([0.1, 0.492, 0.03], 0.075, 0.007, 0.11, -0.1, 0xd9cfb8);
    // 옆구리 가방 고리
    MATR = 1;
    sweep(bend([[0.262, 0.53, 0.07], [0.3, 0.53, 0.07], [0.3, 0.492, 0.07], [0.318, 0.492, 0.07], [0.318, 0.512, 0.07]], 0.012, 3), 0.003, st, 6);
    // 의자
    const z0 = 0.4;
    MATR = 1;
    for (const s of [-1, 1]) {
      sweep(bend([[s * 0.186, 0.02, z0 - 0.17], [s * 0.172, 0.352, z0 - 0.145], [s * 0.172, 0.352, z0 + 0.13], [s * 0.165, 0.735, z0 + 0.19]], 0.045), 0.0115, st, 10);
      sweep([[s * 0.176, 0.35, z0 + 0.05], [s * 0.19, 0.02, z0 + 0.19]], 0.0115, st, 10);
      foot(s * 0.186, z0 - 0.17);
      foot(s * 0.19, z0 + 0.19);
      tube([s * 0.183, 0.16, z0 - 0.155], [s * 0.184, 0.16, z0 + 0.13], 0.0075, 0.0075, st, 8);
    }
    tube([-0.176, 0.2, z0 + 0.114], [0.176, 0.2, z0 + 0.114], 0.0075, 0.0075, st, 8);
    MATR = 5;
    // 엉덩이 모양으로 살짝 꺼지고 앞이 말린 앉는 판
    slab((a, b) => { const [q, r] = squir(a, b, 0.1); return [q * 0.192, 0.384 - 0.012 * (1 - a * a) * (1 - b * b) - 0.022 * Math.pow(Math.max(0, r - 0.55) / 0.45, 2), z0 - r * 0.185]; }, 14, 14, -0.012, w, ply);
    slab((a, b) => { const [q, r] = squir(a, b, 0.16); return [q * 0.196, 0.672 + r * 0.083, z0 + 0.158 + r * 0.013 + 0.026 * (1 - a * a)]; }, 14, 8, 0.011, w, ply);
    for (const s of [-1, 1]) for (const y of [0.645, 0.7]) screw([s * 0.166, y, z0 + 0.166], [0, 0, -1], 0.0065);
    if (m.bk) {
      book([-0.17, 0.6145, -0.02], 0.082, 0.013, 0.108, 0.07, 0x3f6d8f);
      book([-0.165, 0.6405, -0.022], 0.077, 0.011, 0.1, -0.12, 0xd8a23c);
      book([-0.172, 0.6625, -0.018], 0.07, 0.009, 0.094, 0.2, 0xb5483c);
      // 펼쳐 둔 공책과 연필, 지우개
      MATR = 3;
      for (const s of [-1, 1])
        slab((a, b) => [0.12 + 0.02 * b + s * (0.036 + a * 0.036), 0.6185 + 0.005 * (1 - Math.pow(a * s + 0.35, 2)), 0.05 - b * 0.098 + s * a * 0.008], 6, 2, -0.003, 0xf6f3ea);
      for (let i = 0; i < 9; i++) obox([0.157, 0.6236 - (i === 0 ? 0 : 0), 0.125 - i * 0.017], [0.026, 0, 0.004], [0, 0.0003, 0], [0, 0, 0.0005], 0x9fb4c8);
      MATR = 4;
      tube([0.02, 0.6215, 0.1], [0.06, 0.6215, -0.05], 0.0042, 0.0042, 0xe3b23c, 6);
      MATR = 3;
      tube([0.06, 0.6215, -0.05], [0.0635, 0.6215, -0.064], 0.0042, 0.0006, 0xe8cfa4, 6);
      tube([0.02, 0.6215, 0.1], [0.0178, 0.6215, 0.109], 0.0042, 0.0042, 0xd9787a, 8);
      obox([0.245, 0.621, 0.12], [0.017, 0, 0.004], [0, 0.0065, 0], [-0.002, 0, 0.01], 0xf3f3f0);
      obox([0.252, 0.621, 0.122], [0.009, 0, 0.002], [0, 0.0072, 0], [-0.002, 0, 0.0106], 0x4f78a8);
    }
  });
}
const BD = { w: 1.25, h: 0.55, y: 1.28 };
function buildBoard(m) {
  withKit(() => {
    const { w, h, y } = BD,
      fr = 0xb98a58,
      st = 0xb3b9bb;
    // 안쪽으로 꺾인 두 겹 나무틀
    MATR = 5;
    for (const [q, z, t] of [
      [0.045, 0, 0.032],
      [0.012, 0.012, 0.024],
    ]) {
      for (const s of [-1, 1]) {
        obox([0, y + s * (h + q * 0.62), z], [w + q * 1.25, 0, 0], [0, q * 0.62, 0], [0, 0, t], fr);
        obox([s * (w + q * 0.62), y, z], [q * 0.62, 0, 0], [0, h, 0], [0, 0, t], fr);
      }
    }
    obox([0, y, -0.02], [w, 0, 0], [0, h, 0], [0, 0, 0.008], 0x9a7447);
    MATR = 3;
    obox([0, y, 0], [w, 0, 0], [0, h, 0], [0, 0, 0.014], boardCol(m));
    // 네 귀퉁이 쇠붙이
    MATR = 1;
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const cx = s * (w + 0.028),
          cy = y + t * (h + 0.028);
        obox([cx - s * 0.035, cy, 0.034], [0.06, 0, 0], [0, 0.017, 0], [0, 0, 0.003], 0xc3a874);
        obox([cx, cy - t * 0.035, 0.034], [0.017, 0, 0], [0, 0.06, 0], [0, 0, 0.003], 0xc3a874);
        screw([cx - s * 0.075, cy, 0.037], [0, 0, 1], 0.006, 0x9a8454);
        screw([cx, cy - t * 0.075, 0.037], [0, 0, 1], 0.006, 0x9a8454);
      }
    // 분필 받침: 앞턱이 있는 홈
    const ty = y - h - 0.075;
    MATR = 5;
    obox([0, ty, 0.075], [w * 0.92, 0, 0], [0, 0.009, 0], [0, 0, 0.055], fr);
    obox([0, ty + 0.014, 0.126], [w * 0.92, 0, 0], [0, 0.014, 0], [0, 0, 0.006], fr);
    for (const x of [-0.8, 0, 0.8]) obox([x, ty - 0.03, 0.055], [0.012, 0, 0], [0, 0.026, 0], [0, 0, 0.034], fr);
    MATR = 3;
    [
      [-0.52, 0xf7f5ee, 0.05, 0.3],
      [-0.41, 0xf2c94c, 0.034, -0.2],
      [-0.33, 0xe58aa0, 0.04, 0.12],
      [-0.25, 0xf7f5ee, 0.018, 0.9],
      [-0.2, 0x8fc0d8, 0.028, -0.4],
    ].forEach(([x, c0, l, a]) => tube([x - cos(a) * l, ty + 0.0165, 0.085 - sin(a) * l * 0.4], [x + cos(a) * l, ty + 0.0165, 0.085 + sin(a) * l * 0.4], 0.0075, 0.0068, c0, 9));
    for (let i = 0; i < 16; i++) {
      const x = -0.6 + hashI(i, 81) * 1.3;
      quad([x, ty + 0.0096, 0.07 + hashI(i, 82) * 0.04], [0.02 + 0.03 * hashI(i, 83), 0, 0], [0, 0, 0.006], 0xe9e4d6);
    }
    // 지우개: 나무 등, 솜털 배
    MATR = 5;
    obox([0.56, ty + 0.045, 0.075], [0.075, 0, 0.004], [0, 0.011, 0], [-0.002, 0, 0.027], 0x8b5a34);
    MATR = 3;
    for (let i = 0; i < 5; i++) obox([0.5 + i * 0.03, ty + 0.0215, 0.0725 + i * 0.0016], [0.0138, 0, 0.0007], [0, 0.0125, 0], [-0.002, 0, 0.026], i % 2 ? 0x4b5560 : 0x5a6570);
    // 다리: 옆에서 붙잡는 파이프, 바퀴 달린 발
    MATR = 1;
    for (const s of [-1, 1]) {
      const x = s * (w + 0.105);
      sweep([[x, 0.09, 0], [x, y + 0.08, 0]], 0.017, st, 12);
      sweep(bend([[x, 0.075, -0.3], [x, 0.1, -0.24], [x, 0.1, 0.24], [x, 0.075, 0.3]], 0.05), 0.017, st, 12);
      tube([s * (w + 0.03), y, 0], [x + s * 0.035, y, 0], 0.012, 0.012, st, 10);
      MATR = 4;
      lathe2([x + s * 0.03, y, 0], [s, 0, 0], [[0.002, 0.03], [0.024, 0.028], [0.03, 0.014], [0.026, 0], [0.002, 0]], 0x2c2f33, 16);
      for (const z of [-0.3, 0.3]) {
        MATR = 1;
        obox([x, 0.062, z], [0.017, 0, 0], [0, 0.014, 0], [0, 0, 0.014], st);
        MATR = 3;
        tube([x - 0.012, 0.028, z + 0.006], [x + 0.012, 0.028, z + 0.006], 0.028, 0.028, 0x26282b, 16);
      }
      MATR = 1;
    }
    sweep([[-w - 0.105, 0.34, 0], [w + 0.105, 0.34, 0]], 0.013, st, 10);
  });
}
// 축 d를 따라 돌려 깎은 모양: [반지름, 축 위 거리] 줄
function lathe2(p, d, prof, col, n = 16) {
  const t = norm3(cross3(d, abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
    m = prof.length - 1;
  // 보이는 쪽(바깥이나 d 쪽)이 겉이 되게 도는 방향을 고름
  let way = 0;
  for (let i = 0; i < m; i++) way += prof[i + 1][1] - prof[i][1] - (prof[i + 1][0] - prof[i][0]);
  const b = cross3(d, t).map(q => (way > 0 ? -q : q));

  surface(
    (a, k) => {
      const f = k * m,
        i = Math.min(m - 1, Math.floor(f)),
        r = lerp(prof[i][0], prof[i + 1][0], f - i);
      return v3add(v3add(v3add(p, d, lerp(prof[i][1], prof[i + 1][1], f - i)), t, sin(a) * r), b, cos(a) * r);
    },
    n,
    m,
    col,
  );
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
    // 지우개로 크게 문지른 자국과 덜 지워진 글씨
    for (let i = 0; i < 7; i++) {
      z.globalAlpha = 0.03 + R0() * 0.03;
      z.strokeStyle = '#fff';
      z.lineWidth = 46 + R0() * 26;
      z.lineCap = 'round';
      z.beginPath();
      const x = R0() * W,
        y = 60 + R0() * (H1 - 120);
      z.moveTo(x - 220, y + 30 * R0());
      z.bezierCurveTo(x - 80, y - 70, x + 60, y + 80, x + 240, y - 20);
      z.stroke();
    }
    z.globalAlpha = 0.05;
    z.fillStyle = '#fff';
    z.font = '64px LetterHand, Pretendard, sans-serif';
    ['3월 2일', '떠든 사람', 'y = ax + b', '내일 준비물', '주번'].forEach((q, i) => z.fillText(q, 60 + ((i * 397) % 760), 90 + ((i * 173) % 300)));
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
  if (flat) return;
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
      sh = mixHex(col, 0x000000, 0.14),
      st = 0xc9ccd0,
      D = 0.2,
      y0 = 0.07;
    // 속이 빈 몸통: 칸막이와 뒤판
    MATR = 4;
    for (let i = 0; i <= 4; i++) obox([-0.612 + i * 0.306, y0 + 0.77, 0], [0.007, 0, 0], [0, 0.77, 0], [0, 0, D], sh);
    for (let j = 0; j <= 2; j++) obox([0, y0 + 0.007 + j * 0.763, 0], [0.619, 0, 0], [0, 0.007, 0], [0, 0, D], sh);
    obox([0, y0 + 0.77, -D], [0.619, 0, 0], [0, 0.77, 0], [0, 0, 0.004], sh);
    obox([0, y0 + 1.553, 0], [0.632, 0, 0], [0, 0.013, 0], [0, 0, D + 0.016], col);
    MATR = 3;
    obox([0, 0.035, -0.01], [0.6, 0, 0], [0, 0.036, 0], [0, 0, D - 0.02], 0x33383b);
    // 문 한 짝. o 경첩 자리(왼쪽 아래 가운데), a 열린 각도
    const door = (o, a, i, j) => {
      const X1 = [cos(a), 0, sin(a)],
        Z1 = [-sin(a), 0, cos(a)],
        U = [0, 1, 0],
        at = (x, y, z) => v3add(v3add(v3add(o, X1, x), U, y), Z1, z),
        k = (q, s) => q.map(t => t * s),
        bx = (x, y, z, hx, hy, hz, c0) => obox(at(x, y, z), k(X1, hx), k(U, hy), k(Z1, hz), c0);
      MATR = 4;
      bx(0.146, 0, 0, 0.143, 0.373, 0.008, col);
      // 눌러 찍은 테두리
      for (const s of [-1, 1]) {
        bx(0.146, s * 0.345, 0.009, 0.122, 0.0045, 0.0035, col);
        bx(0.146 + s * 0.1175, 0, 0.009, 0.0045, 0.345, 0.0035, col);
      }
      // 비스듬한 통풍 날개. 날개마다 밑에 그늘이 짐
      for (const [cy, n] of [
        [0.27, 5],
        [-0.29, 3],
      ])
        for (let q = 0; q < n; q++) {
          const y = cy - q * 0.026 + (n - 1) * 0.013;
          MATR = 3;
          quad(at(0.146, y - 0.006, 0.0086), k(X1, 0.07), k(U, 0.0085), 0x1d2425);
          MATR = 4;
          obox(at(0.146, y + 0.0035, 0.0135), k(X1, 0.074), v3add(k(U, 0.0085), Z1, 0.006), v3add(k(Z1, 0.0022), U, -0.0016), col);
        }
      // 이름표
      MATR = 1;
      bx(0.146, 0.165, 0.0095, 0.043, 0.017, 0.0028, st);
      MATR = 3;
      bx(0.146, 0.165, 0.0115, 0.037, 0.0115, 0.0018, 0xf4eddb);
      quad(at(0.137, 0.168, 0.0137), k(X1, 0.02), k(U, 0.0014), 0x4a4f58);
      quad(at(0.13, 0.161, 0.0137), k(X1, 0.012), k(U, 0.0011), 0x8a8f98);
      // 손잡이: 움푹한 받침, 당김쇠, 열쇠 구멍
      MATR = 1;
      bx(0.248, -0.005, 0.0095, 0.017, 0.052, 0.003, st);
      bx(0.248, 0.012, 0.018, 0.0075, 0.026, 0.0065, 0xdfe2e4);
      lathe2(at(0.248, -0.036, 0.0125), Z1, [[0.002, 0.004], [0.0075, 0.0035], [0.0085, 0]], 0xdfe2e4, 12);
      MATR = 3;
      quad(at(0.248, -0.036, 0.0168), k(X1, 0.0012), k(U, 0.004), 0x15181a);
      MATR = 1;
      for (const s of [-0.26, 0.26]) tube(at(0, s - 0.022, 0.002), at(0, s + 0.022, 0.002), 0.0055, 0.0055, sh, 8);
      // 누군가 붙여 둔 스티커
      const h = hashI(i * 3 + j, 91);
      if (h > 0.55) {
        MATR = 3;
        const c0 = [0xe8694f, 0xf2c14e, 0x5aa9c8, 0xf3f0e6][Math.floor(h * 97) % 4],
          sx = 0.08 + 0.09 * hashI(i, 92 + j),
          sy = -0.06 - 0.12 * hashI(j, 93 + i);
        lathe2(at(sx, sy, 0.0082), Z1, [[0.001, 0.0008], [0.021, 0.0008], [0.022, 0]], c0, 18);
        lathe2(at(sx, sy, 0.0088), Z1, [[0.001, 0.0008], [0.012, 0.0006]], mixHex(c0, 0xffffff, 0.55), 14);
      }
    };
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) door([-0.605 + i * 0.306, y0 + 0.392 + j * 0.763, D + 0.009], i === 2 && j === 1 ? 1.05 : 0, i, j);
    // 열린 칸 안: 선반, 책, 걸어 둔 체육복, 신발주머니
    const cx = 0.153,
      cy = y0 + 0.777;
    MATR = 4;
    obox([cx, cy + 0.5, -0.01], [0.144, 0, 0], [0, 0.005, 0], [0, 0, D - 0.02], sh);
    [0xc9543f, 0xe9d9a8, 0x4d7a91, 0x7c9a6a].forEach((c0, q) => book([cx - 0.1 + q * 0.034, cy + 0.506, 0.03 + 0.012 * (q % 2)], 0.075, 0.014, 0.1 - 0.012 * (q % 3), 0, c0, true));
    MATR = 1;
    tube([cx, cy + 0.49, 0.0], [cx, cy + 0.45, 0.0], 0.003, 0.003, st, 6);
    MATR = 13;
    surface((a, b) => { const f = 0.03 + 0.075 * Math.pow(b, 0.55); return [cx + sin(a) * f * (1 + 0.13 * sin(a * 7 + b * 3)), cy + 0.45 - b * 0.36, cos(a) * f * 0.62 * (1 + 0.16 * sin(a * 6))]; }, 34, 8, 0x4a6fa0);
  });
}
const CW = { W: 2.1, x: 1.84, y0: 0.86, y1: 2.3 };
function buildClassWin(m) {
  withKit(() => {
    const { W, x: ox, y0, y1 } = CW,
      pl = 0xf0ece1,
      fr = 0xd2d6d6,
      al = 0xc4c9ca;
    // 벽: 아래는 옛날 교실처럼 두 색으로 칠함
    MATR = 3;
    obox([0, 0.2, 0], [W, 0, 0], [0, 0.6, 0], [0, 0, 0.1], pl);
    obox([0, 2.52, 0], [W, 0, 0], [0, 0.17, 0], [0, 0, 0.1], pl);
    for (const s of [-1, 1]) obox([s * (W - 0.1), 1.58, 0], [0.1, 0, 0], [0, 0.78, 0], [0, 0, 0.1], pl);
    MATR = 4;
    obox([0, 0.3, 0.1], [W - 0.004, 0, 0], [0, 0.34, 0], [0, 0, 0.009], 0x9db7a8);
    obox([0, 0.652, 0.106], [W - 0.002, 0, 0], [0, 0.012, 0], [0, 0, 0.009], 0x5f7a6c);
    MATR = 5;
    obox([0, 0.06, 0.112], [W, 0, 0], [0, 0.06, 0], [0, 0, 0.012], 0x8a6242);
    // 창턱과 창틀
    MATR = 8;
    obox([0, 0.822, 0.055], [W + 0.03, 0, 0], [0, 0.022, 0], [0, 0, 0.17], 0xd9d4c8);
    MATR = 4;
    for (const y of [y0, y1]) {
      obox([0, y, 0], [ox + 0.03, 0, 0], [0, 0.022, 0], [0, 0, 0.055], fr);
      for (const z of [-0.028, 0.0, 0.028]) obox([0, y + (y === y0 ? 0.026 : -0.026), z], [ox, 0, 0], [0, 0.006, 0], [0, 0, 0.003], al);
    }
    for (const s of [-1, 1]) obox([s * (ox + 0.012), (y0 + y1) / 2, 0], [0.02, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, 0.055], fr);
    // 미닫이 네 짝: 두 줄 레일에 엇갈려 걸림. 한 짝은 조금 열려 있음
    const sw = ox / 2;
    for (let i = 0; i < 4; i++) {
      const z = i === 0 || i === 3 ? -0.014 : 0.016,
        cx = -ox + sw * (i + 0.5) + (i === 2 ? 0.17 : 0),
        yy = (y0 + y1) / 2,
        hh = (y1 - y0) / 2 - 0.03,
        hw = sw / 2 + 0.012;
      MATR = 4;
      for (const s of [-1, 1]) {
        obox([cx + s * (hw - 0.02), yy, z], [0.02, 0, 0], [0, hh, 0], [0, 0, 0.012], fr);
        obox([cx, yy + s * (hh - 0.02), z], [hw - 0.04, 0, 0], [0, 0.02, 0], [0, 0, 0.012], fr);
      }
      obox([cx, y0 + 0.46, z], [hw - 0.04, 0, 0], [0, 0.011, 0], [0, 0, 0.009], fr);
      MATR = 1;
      const hx = cx + (i % 2 ? -1 : 1) * (hw - 0.02);
      obox([hx, yy - 0.1, z + 0.0135], [0.007, 0, 0], [0, 0.034, 0], [0, 0, 0.002], 0x8f9698);
      if (i === 1) {
        obox([hx, yy + 0.02, z + 0.017], [0.011, 0, 0], [0, 0.02, 0], [0, 0, 0.005], 0xb9bec0);
        sweep([[hx, yy + 0.02, z + 0.022], [hx + 0.008, yy + 0.028, z + 0.032], [hx + 0.03, yy + 0.05, z + 0.03]], 0.004, 0xd8dcde, 7);
      }
    }
    // 커튼 봉과 고리, 바람에 부푼 커튼
    MATR = 1;
    sweep([[-ox - 0.12, 2.4, 0.15], [ox + 0.12, 2.4, 0.15]], 0.011, 0xb9a27a, 10);
    for (const s of [-1, 1]) {
      ball(s * (ox + 0.135), 2.4, 0.15, 0.024, 0.024, 0.024, 0xb9a27a, 12);
      sweep([[s * (ox - 0.02), 2.44, 0.1], [s * (ox - 0.02), 2.4, 0.15]], 0.006, 0xb9a27a, 7);
    }
    const cl = [0xf4efe2, 0xf2dc9a, 0xbcd3dc][m.c] || 0xf4efe2;
    for (const s of [-1, 1]) {
      const n = 11,
        fold = f => 0.034 * sin(f * n * PI * 2);
      MATR = 1;
      for (let i = 0; i < n; i++) {
        const x = s * (1.86 - ((i + 0.25) / n) * 0.62);
        torusX(x, 2.392, 0.15, 0.017, 0.0022, 0x9d8a63);
      }
      MATR = 13;
      slab(
        (a, b) => {
          const f = (a + 1) / 2,
            t = (1 - b) / 2,
            blow = (s < 0 ? 0.42 : 0.16) * t * t * (0.35 + 0.65 * f),
            wd = 0.62 + 0.13 * sin(t * PI) + (s < 0 ? 0.16 : 0.03) * t * t;
          return [s * (1.87 - f * wd), 2.372 - t * (1.66 - blow * 0.35), 0.15 + fold(f) * (0.75 + 0.7 * t) + blow + 0.02 * sin(f * 5 + t * 6) * t];
        },
        66,
        10,
        0.004,
        cl,
      );
    }
    // 창턱에 놓인 것: 화분과 칠판지우개 털이 대신 작은 어항
    MATR = 3;
    lathe(1.32, 0.844, 0.1, [[0.002, 0], [0.042, 0], [0.056, 0.075], [0.062, 0.076], [0.062, 0.094], [0.052, 0.092], [0.05, 0.08], [0.002, 0.079]], 0xb8633c, 18);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        e = 0.55 + 0.5 * hashI(i, 61);
      blade([1.32 + sin(a) * 0.012, 0.92, 0.1 + cos(a) * 0.012], norm3([sin(a) * cos(e), sin(e), cos(a) * cos(e)]), 0.12 + 0.05 * hashI(i, 62), 0.017, 0.5, [0x4f7a3f, 0x6a9450][i % 2], 4);
    }
  });
}
function torusX(x, y, z, R0, r, col) {
  surface((a, k) => [x + r * sin(k * T), y + sin(a) * (R0 + r * cos(k * T)), z + cos(a) * (R0 + r * cos(k * T))], 12, 5, col);
}
// 교실 창의 유리 네 장
const classPanes = () => {
  const { x: ox, y0, y1 } = CW,
    sw = ox / 2;
  for (let i = 0; i < 4; i++) quad([-ox + sw * (i + 0.5) + (i === 2 ? 0.17 : 0), (y0 + y1) / 2, i === 0 || i === 3 ? -0.014 : 0.016], [sw / 2 - 0.02, 0, 0], [0, (y1 - y0) / 2 - 0.05, 0], 0xffffff);
};

// ---------- 겨울: 눈사람. 만든 때부터 사흘에 걸쳐 녹음 ----------
//   눈이 내리게 켜 둔 동안에는 녹지 않음. meta.hold = 멈춘 때까지 녹은 시간(ms), 녹는 중이면 -1
//   한 공간에 하나. 다 녹으면 남은 목도리와 당근을 치우고 새로 만들 수 있음
const MELT_MS = 3 * 864e5,
  meltOf = m => clamp(Math.floor(((m.hold >= 0 ? m.hold : Date.now() - (m.at || Date.now())) / MELT_MS) * 8), 0, 8);
// 눈을 켜고 끌 때 녹는 시계를 멈추고 다시 돌림. 사람이 한 일이 아니므로 되돌리기에 남기지 않음
function snowmanKeep() {
  if (WORLD.guest || WORLD.preview || !WORLD.booted) return;
  const e = fxLive(),
    cold = !!e && e.id === 'snow',
    l = Props.list.filter(p => p.type === 'snowman' && p.meta.hold >= 0 !== cold);
  if (!l.length || Props.list.some(p => p._drag)) return;
  Hist.commit();
  const now = Date.now();
  for (const p of l) {
    if (cold) p.meta.hold = Math.max(0, now - (p.meta.at || now));
    else [p.meta.at, p.meta.hold] = [now - p.meta.hold, -1];
  }
  Hist.last = Hist.snap();
  Props._saveT = Math.max(Props._saveT, 0.6);
}
// ---------- 눈사람 ----------
//   손으로 굴리고 두드려 만든 눈덩이 두 개. 얼굴은 주운 것(조약돌, 당근, 나뭇가지)만 씀. 꾸민 표정이나 매끈한 공은 쓰지 않음
const SNOW = 0xf3f6fa,
  SNOW_C = [
    [0xa63a32, 0xe9dcc6],
    [0x3b5878, 0xe4ddcf],
    [0x44624c, 0xe6d9bd],
    [0xb98a35, 0xefe4cc],
  ];
// 두드린 자리: 방향마다 납작한 면 하나. 가까운 면끼리 부드럽게 이어짐
const snowPat = (sd, n) =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.39996 + sd + 0.5 * hashI(i, sd),
      q = Math.sqrt(1 - y * y);
    return [cos(a) * q, y, sin(a) * q, 0.93 + 0.085 * hashI(i + 40, sd + 7)];
  });
const SNOW_B = snowPat(3, 30),
  SNOW_H = snowPat(8, 24);
// 눈덩이 B = {o 가운데, r 반지름 셋, f 두드린 면, sd, g 우둘투둘한 정도}의 겉 한 점. d는 가운데에서 본 방향
function snowPt(B, d, up = 0) {
  let s = 0;
  for (const f of B.f) {
    const c0 = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    if (c0 > 0.45) s += Math.pow(c0 / f[3], 26);
  }
  const sd = B.sd,
    k =
      Math.pow(s + 0.12, -1 / 26) *
      (1 +
        B.g *
          ((noise(d[0] * 1.3 + sd, d[1] * 1.3 + d[2] * 1.1 + 9) - 0.5) * 0.13 +
            (noise(d[0] * 5 + d[1] * 3.4 + sd, d[2] * 5 - d[1] * 2 + 3) - 0.5) * 0.05 +
            (noise(d[0] * 13 + d[1] * 9 + sd, d[2] * 13 + d[1] * 6) - 0.5) * 0.022));
  return [B.o[0] + (B.r[0] * k + up) * d[0], B.o[1] + (B.r[1] * k + up) * Math.max(d[1], -0.86), B.o[2] + (B.r[2] * k + up) * d[2]];
}
function snowball(B, n = 60) {
  MATR = 3.3;
  surface((a, b) => { const t = PI * b; return snowPt(B, [sin(a) * sin(t), -cos(t), cos(a) * sin(t)]); }, n, Math.round(n * 0.62), SNOW);
}
// 바닥에 깔린 눈: 굴리면서 긁어모은 자리라 가장자리가 들쭉날쭉함
function snowRug(R, h, sd, col, mt) {
  MATR = mt;
  surface(
    (a, b) => {
      const e = R * (0.8 + 0.34 * noise(sin(a) * 1.5 + sd, cos(a) * 1.5 + 4) + 0.07 * noise(sin(a) * 5 + sd, cos(a) * 5)),
        q = 1 - b; // 바깥에서 안으로
      return [sin(a) * e * q, 0.002 + h * Math.pow(1 - q * q, 0.7) * (0.75 + 0.5 * noise(sin(a) * q * 6 + sd, cos(a) * q * 6)), cos(a) * e * q * 0.94];
    },
    56,
    9,
    col,
  );
}
// 조약돌: 납작하고 삐뚤빼뚤함
function pebble(p, n, r, sd, col) {
  const t = norm3(cross3([0, 1, 0], n)),
    b = cross3(n, t);
  MATR = 3;
  surface(
    (a, w) => {
      const q = PI * w,
        k = r * (0.84 + 0.36 * noise(sin(a) * sin(q) * 1.6 + sd * 3.1, cos(q) * 1.6 + cos(a) * sin(q) + sd));
      return v3add(v3add(v3add(p, t, sin(a) * sin(q) * k), b, -cos(q) * k * 1.06), n, cos(a) * sin(q) * k * 0.62);
    },
    14,
    9,
    col,
  );
}
// 당근: 머리는 뭉툭하고 끝으로 갈수록 가늘게 휘며, 가로로 얕은 골이 있음
function carrot(p, d, len, r) {
  const sd = norm3(cross3(d, [0, 1, 0]));
  MATR = 3;
  sweep(
    Array.from({ length: 22 }, (_, i) => { const t = i / 21; return v3add(v3add(v3add(p, d, t * len), sd, 0.011 * sin(t * 2.6)), [0, 1, 0], -0.012 * t * t); }),
    t => r * (1 - 0.86 * Math.pow(t, 1.25)) * (1 - 0.055 * smooth(0.4, 0.95, noise(t * 17, 5))),
    0xd9752b,
    14,
  );
}
// 주운 나뭇가지: 마디에서 꺾이고 끝이 갈라짐. d 뻗는 방향, u 위쪽
function twig(p, d, u, len, r, sd) {
  MATR = 9;
  const at = (t, h) => v3add(v3add(p, d, t * len), u, h * len),
    k = i => hashI(i, sd) - 0.5,
    P0 = [at(0, 0), at(0.3, 0.05 + 0.08 * k(1)), at(0.58, 0.02 + 0.1 * k(2)), at(0.8, 0.09 + 0.08 * k(3)), at(1, 0.07 + 0.1 * k(4))],
    co = 0x5a4334;
  sweep(bend(P0, 0.03, 3), t => r * (1 - 0.62 * t) * (1 + 0.14 * sin(t * 23 + sd)), co, 7);
  sweep([P0[2], at(0.74, 0.17 + 0.05 * k(5)), at(0.9, 0.27 + 0.1 * k(6))], t => r * 0.6 * (1 - 0.6 * t), co, 6);
  sweep([P0[3], at(0.92, 0.0), at(1.03, -0.07 + 0.06 * k(7))], t => r * 0.45 * (1 - 0.55 * t), co, 6);
  sweep([P0[1], at(0.37, -0.03)], r * 0.55, co, 6); // 부러진 옹이
}
function buildSnowman(m) {
  const k = 1 - meltOf(m) / 8;
  withKit(() => {
    const [c1, c2] = SNOW_C[m.c] || SNOW_C[0],
      up = k > 0.3,
      sq = 0.55 + 0.45 * k,
      w = 1.1 - 0.1 * k,
      B = { r: [0.272 * w, 0.236 * sq * (0.3 + 0.7 * k), 0.26 * w], f: SNOW_B, sd: 2, g: 1 + (1 - k) },
      q = 0.4 + 0.6 * k,
      H = { r: [0.196 * q, 0.18 * q, 0.19 * q], f: SNOW_H, sd: 11, g: 1 + (1 - k) };
    B.o = [0, B.r[1] * 0.84, 0];
    H.o = [0.014 + (1 - k) * 0.06, B.o[1] + B.r[1] * 0.82 + H.r[1] * 0.78, 0.012];
    if (k < 1) snowRug(0.5 * (1.1 - 0.35 * k), 0.006, 9, 0xb9ccd6, 4);
    if (k > 0.05) snowRug(0.4 * (0.6 + 0.4 * k), 0.03 * k, 5, SNOW, 3.3);
    if (k > 0.02) snowball(B);
    const scarf = (o, r, tilt, tail) => {
      // 납작한 털목도리를 느슨하게 두른 것. 줄무늬는 끝자락에만
      MATR = 13;
      surface(
        (a, b) => {
          const t = b * T,
            f = 0.006 * sin(a * 3 + 1) + 0.004 * sin(a * 7),
            rib = 0.0016 * sin(t * 9),
            c0 = r + f + (0.017 + rib) * cos(t) + 0.011 * sin(t) * (sin(t) > 0 ? -1 : 0.6);
          return [o[0] + sin(a) * c0, o[1] + (0.036 + rib) * sin(t) + tilt * sin(a + 0.6) + 0.006 * sin(a * 2), o[2] + cos(a) * c0 * 0.97];
        },
        72,
        18,
        c1,
      );
      if (tail) tail();
    };
    if (!up) {
      // 다 녹은 자리: 목도리, 당근, 조약돌, 나뭇가지만 남음
      MATR = 13;
      // 흘러내린 목도리: 구불구불하게 늘어지고 끝에 줄무늬와 술
      const lay = t => [-0.05 + 0.2 * t + 0.03 * sin(t * 6), 0.02 + 0.062 * sin(t * 3.4 + 0.5) + 0.05 * t],
        on = (w, t, y = 0.019) => {
          const a = lay(t - 0.02), b = lay(t + 0.02), l = hypot(b[0] - a[0], b[1] - a[1]), c0 = lay(t), e = w * (0.028 + 0.004 * sin(t * 7));
          return [c0[0] - ((b[1] - a[1]) / l) * e, y + 0.004 * sin(t * 9 + w * 1.5), c0[1] + ((b[0] - a[0]) / l) * e];
        };
      MATR = 13;
      for (const [a, b, col] of [[-1, -0.9, c2], [-0.9, -0.8, c1], [-0.8, -0.7, c2], [-0.7, 0.7, c1], [0.7, 0.8, c2], [0.8, 0.9, c1], [0.9, 1, c2]])
        slab((w, u) => on(w, lerp(a, b, (u + 1) / 2)), 4, b - a > 0.5 ? 40 : 4, 0.009, col);
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) sweep([on(i / 3.3 - 0.9, s, 0.013), on(i / 3.3 - 0.9 + 0.1 * (hashI(i, 6) - 0.5), s * 1.12, 0.012)], 0.003, c1, 5);
      carrot([0.12, 0.022, 0.17], norm3([0.8, 0, 0.5]), 0.125, 0.0205);
      pebble([0.03, 0.016, 0.24], [0, 1, 0.1], 0.0175, 1, 0x2b2a2e);
      pebble([-0.09, 0.016, 0.22], [0.1, 1, 0], 0.019, 5, 0x35322f);
      twig([0.17, 0.014, -0.06], norm3([0.7, 0, -0.5]), [0.4, 0.1, 0.6], 0.27, 0.0085, 3);
      twig([-0.2, 0.014, 0.05], norm3([-0.8, 0, 0.35]), [0.3, 0.1, 0.6], 0.25, 0.008, 8);
      return;
    }
    const dir = (x, y) => norm3([sin(x) * cos(y), sin(y), cos(x) * cos(y)]);
    // 양팔은 굵기도 높이도 다름
    twig(snowPt(B, dir(1.42, 0.42), -0.05), norm3([0.86, 0.42 * k - 0.2 * (1 - k), 0.16]), [-0.35, 0.9, 0.1], 0.33, 0.0098, 3);
    twig(snowPt(B, dir(-1.38, 0.3), -0.05), norm3([-0.92, 0.12 * k - 0.35 * (1 - k), 0.22]), [0.12, 0.96, 0.1], 0.31, 0.0088, 8);
    snowball(H, 54);
    // 얼굴은 눈과 코뿐. 입은 두지 않음
    const sag = (1 - k) * 0.12;
    pebble(snowPt(H, dir(-0.37, 0.18 - sag), 0.001), dir(-0.37, 0.18), 0.0182, 1, 0x2b2a2e);
    pebble(snowPt(H, dir(0.4, 0.21 - sag * 1.6), 0.001), dir(0.4, 0.21), 0.0168, 5, 0x35322f);
    carrot(snowPt(H, dir(0.02, 0 - sag), -0.02), norm3([0.13, -0.02 - sag, 1]), 0.142, 0.0215);
    // 목도리: 두 덩이가 맞닿은 목에 한 바퀴, 한쪽 끝만 앞으로 늘어짐
    const ny = B.o[1] + B.r[1] * 0.93,
      nr = H.r[0] * 0.82;
    scarf([H.o[0] * 0.6, ny, 0.006], nr, 0.012, () => {
      // 몸 앞쪽 겉면의 z
      const front = (x, y) => {
        let c0 = 1, z = 0;
        for (let i = 0; i < 4; i++) {
          const a = (x - B.o[0]) / (B.r[0] * c0),
            b = (y - B.o[1]) / (B.r[1] * c0),
            d = Math.sqrt(Math.max(0.02, 1 - a * a - b * b));
          z = snowPt(B, norm3([a, b, d]))[2];
          c0 = clamp(z / (B.r[2] * d), 0.8, 1.25);
        }
        return z;
      };
      const n = 7,
        L = 0.2 * (0.55 + 0.45 * k),
        at = (u, t, z = 0) => {
          const y = ny - 0.004 - t * L,
            x = nr * 0.42 + u * (0.033 + 0.006 * t) + 0.03 * t,
            e = nr * 0.86 + 0.024 - t * 0.02;
          return [x, y, Math.max(front(x, y), front(x, y - 0.02), e) + 0.017 + 0.0035 * sin(u * 5 + t * 6) + z];
        };
      for (let j = 0; j < n; j++) slab((a, b) => at(a, (j + (1 - b) / 2) / n), 16, 3, 0.009, j === 4 || j === 6 ? c2 : c1);
      for (let i = 0; i < 8; i++) { const u = (i / 7) * 1.9 - 0.95; sweep([at(u, 1, -0.004), at(u + 0.05 * (hashI(i, 2) - 0.5), 1.13 + 0.03 * hashI(i, 4), -0.004)], 0.0032, c1, 5); }
    });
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
      cr = 0xd9d6ce,
      // 창: 고무 테, 크롬 테, 불 켜진 안쪽, 접힌 커튼, 가운데 창살
      win = (c0, ux, uy, n, split) => {
        const at = (x, y, z) => v3add(v3add(v3add(c0, ux, x), uy, y), n, z),
          k = (q, s) => q.map(t => t * s),
          lx = hypot(...ux),
          ly = hypot(...uy),
          U = k(ux, 1 / lx),
          V = k(uy, 1 / ly);
        MATR = 3;
        quad(at(0, 0, 0.004), k(ux, 1.12), k(uy, 1.2), 0x2b2d2f);
        MATR = 6;
        quad(at(0, 0.5, 0.0055), ux, k(uy, 0.5), 0xffc27a);
        quad(at(0, -0.5, 0.0055), ux, k(uy, 0.5), 0xdc9650);
        // 안에 놓인 것의 그림자
        MATR = 3;
        quad(at(0.15, -0.62, 0.007), k(ux, 0.12), k(uy, 0.36), 0x4a3020);
        lathe2(at(-0.2, -0.45, 0.0065), n, [[0.001, 0.001], [0.042, 0.001]], 0x553826, 14);
        MATR = 14; // 안에서 비치는 커튼
        for (const s of [-1, 1]) slab((q, r) => at(s * (0.76 + 0.24 * q * (1 - 0.22 * (1 - r) * 0.5)), r * 0.97, 0.014 + 0.0055 * sin(q * 13)), 26, 3, 0.002, 0xe9bd84);
        MATR = 1;
        for (const s of [-1, 1]) {
          obox(at(0, s * 1.07, 0.014), k(U, lx * 1.07 + 0.014), k(V, 0.011), k(n, 0.014), cr);
          obox(at(s * 1.035, 0, 0.014), k(U, 0.011), k(V, ly * 1.07), k(n, 0.014), cr);
        }
        if (split) obox(at(0, 0, 0.017), k(U, 0.006), k(V, ly), k(n, 0.008), cr);
        obox(at(0, -1.2, 0.02), k(U, lx * 1.12), k(V, 0.006), k(n, 0.02), cr);
      };
    MATR = 4;
    sbox(0, 0.62, 0, L, 0.36, W, 0.22, b, 64, 20);
    sbox(-0.05, 1.18, 0, L * 0.95, 0.56, W * 0.97, 0.26, a, 64, 26);
    MATR = 3;
    obox([0, 0.27, 0], [L * 0.9, 0, 0], [0, 0.05, 0], [0, 0, W * 0.8], 0x232527);
    // 허리를 두르는 크롬 띠: 차체를 따라 휨
    MATR = 1;
    const belt = (y, e, r, k0) => surface((t, u0) => { const sp = v0 => Math.sign(v0) * Math.pow(abs(v0) < 1e-9 ? 0 : abs(v0), e); return [L * k0 * sp(sin(t)) + r * sin(t) * cos(u0 * T), y + r * 1.5 * sin(u0 * T), W * k0 * sp(cos(t)) + r * cos(t) * cos(u0 * T)]; }, 96, 7, cr);
    belt(0.895, 0.22, 0.013, 1.0);
    belt(0.36, 0.22, 0.02, 0.985);
    win([-0.62, 1.24, W * 0.955], [0.38, 0, 0], [0, 0.19, 0], [0, 0, 1], true);
    win([0.98, 1.24, W * 0.95], [0.3, 0, 0], [0, 0.19, 0], [0, 0, 1]);
    for (const x of [-0.75, 0.35]) win([x, 1.24, -W * 0.955], [-0.4, 0, 0], [0, 0.19, 0], [0, 0, -1], true);
    // 앞뒤 유리
    win([L * 0.898, 1.26, 0], [0, 0, -0.5], [-0.035, 0.2, 0], norm3([1, 0.17, 0]), true);
    win([-L * 0.948, 1.24, 0], [0, 0, 0.42], [0, 0.16, 0], [-1, 0, 0]);
    // 문: 위는 유리, 아래는 눌러 찍은 판, 발판
    const dz = W * 0.965,
      dc = mixHex(a, b, 0.16);
    MATR = 3;
    quad([0.27, 0.98, dz + 0.004], [0.262, 0, 0], [0, 0.612, 0], 0x33302c);
    MATR = 4;
    obox([0.27, 0.98, dz + 0.008], [0.25, 0, 0], [0, 0.6, 0], [0, 0, 0.014], dc);
    for (const s of [-1, 1]) {
      obox([0.27, 0.72 + s * 0.2, dz + 0.024], [0.18, 0, 0], [0, 0.007, 0], [0, 0, 0.005], dc);
      obox([0.27 + s * 0.173, 0.72, dz + 0.024], [0.007, 0, 0], [0, 0.2, 0], [0, 0, 0.005], dc);
    }
    win([0.27, 1.29, dz + 0.018], [0.15, 0, 0], [0, 0.17, 0], [0, 0, 1]);
    MATR = 1;
    obox([0.455, 0.98, dz + 0.026], [0.014, 0, 0], [0, 0.04, 0], [0, 0, 0.005], cr);
    sweep([[0.455, 0.99, dz + 0.03], [0.455, 0.99, dz + 0.05], [0.4, 0.985, dz + 0.052]], 0.007, cr, 9);
    for (const y of [0.55, 0.98, 1.42]) tube([0.014, y - 0.03, dz + 0.02], [0.014, y + 0.03, dz + 0.02], 0.009, 0.009, cr, 9);
    MATR = 4;
    obox([0.27, 0.235, W + 0.09], [0.24, 0, 0], [0, 0.012, 0], [0, 0, 0.1], 0x3a3d40);
    MATR = 3;
    for (let i = 0; i < 6; i++) obox([0.27, 0.249, W + 0.025 + i * 0.028], [0.21, 0, 0], [0, 0.003, 0], [0, 0, 0.006], 0x1f2123);
    MATR = 1;
    for (const s of [-1, 1]) sweep([[0.27 + s * 0.2, 0.32, W * 0.9], [0.27 + s * 0.2, 0.235, W + 0.12]], 0.009, 0x8d9194, 7);
    // 바퀴: 홈이 난 타이어, 흰 띠, 볼록한 휠캡, 둥근 흙받이
    for (const x of [-1.02, 1.08])
      for (const s of [-1, 1]) {
        const zz = s * (W - 0.02),
          d = [0, 0, s];
        MATR = 3;
        surface((t, u0) => [x + cos(t) * 0.335 * u0, 0.31 + Math.max(-0.12, sin(t)) * 0.335 * u0, s * (W + 0.004)], 32, 1, 0x141516);
        lathe2([x, 0.27, zz], d, [[0.15, -0.16], [0.245, -0.165], [0.27, -0.14], [0.272, -0.02], [0.256, 0.028], [0.215, 0.044], [0.17, 0.04], [0.145, 0.02]], 0x232426, 40);
        CRAFT.bevel = false;
        for (let i = 0; i < 30; i++) {
          const t = (i / 30) * T;
          obox([x + cos(t) * 0.271, 0.27 + sin(t) * 0.271, zz - s * 0.08], [0, 0, 0.058], [-sin(t) * 0.017, cos(t) * 0.017, 0], [cos(t) * 0.006, sin(t) * 0.006, 0], 0x1b1c1e);
        }
        CRAFT.bevel = true;
        lathe2([x, 0.27, zz], d, [[0.222, 0.0435], [0.219, 0.0465], [0.186, 0.047], [0.183, 0.0425]], 0xece7da, 40);
        MATR = 4;
        lathe2([x, 0.27, zz], d, [[0.15, 0.016], [0.146, 0.03], [0.12, 0.02], [0.112, 0.006], [0.02, 0.004]], a, 34);
        MATR = 1;
        lathe2([x, 0.27, zz], d, [[0.092, 0.008], [0.088, 0.026], [0.06, 0.044], [0.022, 0.05], [0.002, 0.051]], cr, 28);
        for (let i = 0; i < 5; i++) ball(x + cos((i / 5) * T) * 0.118, 0.27 + sin((i / 5) * T) * 0.118, zz + s * 0.01, 0.007, 0.007, 0.007, cr, 8);
        MATR = 4;
        sweep(Array.from({ length: 19 }, (_, i) => { const t = -0.12 + (i / 18) * (PI + 0.24); return [x + cos(t) * 0.345, 0.31 + sin(t) * 0.345, s * (W + 0.006)]; }), 0.021, mixHex(b, 0x000000, 0.12), 9);
      }
    // 앞: 둥근 눈, 범퍼, 그릴, 번호판 / 뒤: 꼬리등, 사다리
    for (const s of [-1, 1]) {
      MATR = 1;
      lathe2([L * 0.955, 0.66, s * 0.55], [1, 0, 0], [[0.108, -0.03], [0.108, 0.036], [0.098, 0.05], [0.086, 0.046], [0.082, 0.03]], cr, 28);
      MATR = 11;
      lathe2([L * 0.955, 0.66, s * 0.55], [1, 0, 0], [[0.083, 0.032], [0.06, 0.05], [0.03, 0.058], [0.002, 0.06]], 0xffd9a0, 22);
      MATR = 4;
      lathe2([L * 0.985, 0.8, s * 0.6], [1, 0, 0], [[0.034, -0.02], [0.034, 0.012], [0.022, 0.024], [0.002, 0.028]], 0xe0892f, 16);
      lathe2([-L * 0.98, 0.7, s * 0.6], [-1, 0, 0], [[0.05, -0.02], [0.05, 0.012], [0.03, 0.026], [0.002, 0.03]], 0xb5322a, 18);
      MATR = 1;
      lathe2([-L * 0.98, 0.7, s * 0.6], [-1, 0, 0], [[0.06, -0.02], [0.06, 0.008], [0.05, 0.012]], cr, 18);
    }
    MATR = 3;
    obox([L * 0.985, 0.655, 0], [0.012, 0, 0], [0, 0.06, 0], [0, 0, 0.32], 0x1e2022);
    MATR = 1;
    for (let i = 0; i < 4; i++) obox([L * 0.985 + 0.012, 0.61 + i * 0.03, 0], [0.008, 0, 0], [0, 0.006, 0], [0, 0, 0.33], cr);
    for (const s of [-1, 1]) {
      const x = s * (L + 0.06);
      sweep(bend([[x - s * 0.3, 0.4, -W * 0.98], [x, 0.4, -W * 0.86], [x, 0.4, W * 0.86], [x - s * 0.3, 0.4, W * 0.98]], 0.18, 7), 0.042, cr, 12);
      for (const t of [-1, 1]) sweep([[x - s * 0.02, 0.36, t * 0.42], [x + s * 0.025, 0.48, t * 0.42]], 0.02, cr, 9);
    }
    MATR = 4;
    obox([L + 0.105, 0.41, 0], [0.004, 0, 0], [0, 0.05, 0], [0, 0, 0.16], 0xf2efe4);
    MATR = 3;
    for (let i = 0; i < 5; i++) obox([L + 0.11, 0.408, -0.1 + i * 0.05], [0.001, 0, 0], [0, 0.026, 0], [0, 0, 0.012], 0x33403a);
    MATR = 1;
    for (const z of [0.5, 0.72]) sweep(bend([[-L * 0.96, 0.5, z], [-L * 1.03, 0.55, z], [-L * 1.03, 1.72, z], [-L * 0.8, 1.86, z]], 0.12), 0.011, cr, 8);
    for (let i = 0; i < 6; i++) tube([-L * 1.03, 0.62 + i * 0.2, 0.5], [-L * 1.03, 0.62 + i * 0.2, 0.72], 0.009, 0.009, cr, 8);
    // 지붕: 짐칸과 짐, 환기창
    for (const z of [-0.5, 0.5]) {
      sweep(bend([[-1.25, 1.72, z], [-1.25, 1.86, z], [0.5, 1.86, z], [0.5, 1.72, z]], 0.05), 0.012, 0x8d9194, 8);
      for (const x of [-0.7, -0.1]) tube([x, 1.72, z], [x, 1.86, z], 0.009, 0.009, 0x8d9194, 7);
    }
    MATR = 5;
    for (let i = 0; i < 7; i++) obox([-1.17 + i * 0.26, 1.765, 0], [0.045, 0, 0], [0, 0.009, 0], [0, 0, 0.5], WOODS[1]);
    MATR = 3;
    obox([-0.8, 1.89, -0.08], [0.24, 0, 0.02], [0, 0.11, 0], [-0.012, 0, 0.3], 0x9c5f3a);
    MATR = 4;
    for (const z of [-0.24, 0.1]) obox([-0.8, 1.89, z], [0.246, 0, 0.02], [0, 0.115, 0], [0, 0, 0.018], 0x5a3520);
    MATR = 1;
    for (const z of [-0.24, 0.1]) obox([-0.552, 1.9, z + 0.02], [0.005, 0, 0], [0, 0.02, 0], [0, 0, 0.022], 0xd8b466);
    MATR = 13;
    for (const [x, c0, r] of [
      [-0.32, 0x7f9a86, 0.085],
      [-0.12, 0xd98f56, 0.075],
    ]) {
      surface((t, u0) => { const e = u0 * 8, rr = u0 < 0.12 || u0 > 0.88 ? r * Math.sqrt(Math.min(u0, 1 - u0) / 0.12) : r; return [x + cos(t) * rr * (1 + 0.03 * sin(t * 9 + e)), 1.775 + r + sin(t) * rr, lerp(-0.36, 0.3, u0)]; }, 26, 16, c0);
      MATR = 3;
      for (const z of [-0.2, 0.14]) lathe2([x, 1.775 + r, z], [0, 0, 1], [[r * 1.03, -0.012], [r * 1.07, -0.012], [r * 1.07, 0.012], [r * 1.03, 0.012]], 0x4a3a2c, 22);
      MATR = 13;
    }
    MATR = 4;
    obox([0.85, 1.75, 0], [0.18, 0, 0], [0, 0.05, 0], [0, 0, 0.2], a);
    obox([0.84, 1.825, 0], [0.19, 0.022, 0], [-0.002, 0.012, 0], [0, 0, 0.212], mixHex(a, 0x000000, 0.1));
    // 차양: 살짝 처진 줄무늬 천, 물결 끝단, 기둥과 당김줄
    MATR = 1;
    tube([-1.3, 1.69, W * 0.98], [1.14, 1.69, W * 0.98], 0.03, 0.03, cr, 12);
    MATR = 13;
    const yA = (x, t) => 1.68 - 0.27 * t - 0.035 * sin(t * PI) - 0.012 * (1 - Math.pow(sin((x + 1.3) * 1.29 * 2), 2)) * t;
    for (let i = 0; i < 10; i++) {
      const x0 = -1.3 + i * 0.244,
        c0 = i % 2 ? 0xfaf5e8 : b;
      slab((q, r) => { const x = x0 + ((q + 1) / 2) * 0.244, t = (1 + r) / 2; return [x, yA(x, t), W * 0.98 + t * 1.18]; }, 4, 8, -0.006, c0);
      slab((q, r) => { const x = x0 + ((q + 1) / 2) * 0.244, t = (1 - r) / 2; return [x, yA(x, 1) - t * 0.1 * Math.pow(Math.max(0, 1 - Math.pow(abs(q), 2.6)), 0.5) - t * 0.012, W * 0.98 + 1.18 + 0.008 * sin(t * 3 + i)]; }, 10, 2, 0.004, c0);
    }
    for (const x of [-1.27, 1.11]) {
      MATR = 5;
      sweep([[x, 1.43, W + 1.15], [x, 0, W + 1.17]], 0.017, WOODS[1], 10);
      ball(x, 1.45, W + 1.15, 0.026, 0.026, 0.026, WOODS[1], 12);
      MATR = 3;
      sweep([[x, 1.42, W + 1.15], [x + Math.sign(x) * 0.3, 0, W + 1.62]], 0.0035, 0xe8e0cc, 5);
      MATR = 9;
      tube([x + Math.sign(x) * 0.3, -0.02, W + 1.62], [x + Math.sign(x) * 0.31, 0.09, W + 1.66], 0.012, 0.015, WOODS[1], 7);
    }
    const lp = i => lerp(-1.25, 1.09, i / 32),
      ly = i => 1.4 - 0.055 * Math.pow(sin(((i % 8) / 8) * PI), 1);
    MATR = 3;
    sweep(Array.from({ length: 33 }, (_, i) => [lp(i), ly(i), W + 1.165]), 0.0035, 0x3a332c, 5);
    for (let i = 1; i < 32; i += 3) {
      MATR = 4;
      tube([lp(i), ly(i), W + 1.165], [lp(i), ly(i) - 0.022, W + 1.165], 0.009, 0.01, 0x2b2b2c, 8);
      MATR = 11;
      ball(lp(i), ly(i) - 0.043, W + 1.165, 0.02, 0.024, 0.02, GLOW[0], 10);
    }
  });
}

// ---------- 편지 자물쇠 ----------
const HEARTS = [0xd8433b, 0xf0b440, 0x4f8fc0, 0x6da56a, 0xe58aa0, 0xc9a263, 0x8b78c4];
function buildLocks(m = {}) {
  withKit(() => {
    const W = 1.05,
      gr = 0x3f4a47;
    MATR = 4;
    for (const s of [-1, 1]) {
      tube([s * W, -0.2, 0], [s * W, 1.29, 0], 0.034, 0.034, gr, 18);
      lathe(s * W, 1.27, 0, [[0.034, 0], [0.046, 0.004], [0.046, 0.018], [0.03, 0.026], [0.024, 0.036], [0.044, 0.056], [0.048, 0.078], [0.036, 0.104], [0.002, 0.114]], gr, 22);
      lathe(s * W, 0, 0, [[0.085, 0], [0.085, 0.016], [0.05, 0.03], [0.042, 0.06], [0.034, 0.064]], gr, 22);
      for (const y of [0.24, 1.18]) lathe2([s * (W - 0.03), y, 0], [-s, 0, 0], [[0.036, -0.01], [0.036, 0.02], [0.026, 0.028]], gr, 16);
      for (const y of [0.45, 0.72, 0.98]) sweep(Array.from({ length: 13 }, (_, i) => [s * W + sin((i / 12) * T) * 0.037, y, cos((i / 12) * T) * 0.037]), 0.0045, 0x9aa09d, 5);
    }
    for (const y of [0.24, 1.18]) tube([-W, y, 0], [W, y, 0], 0.021, 0.021, gr, 14);
    MATR = 1;
    // 엮인 철망: 만날 때마다 앞뒤로 넘나듦
    for (let i = -6; i < 14; i++)
      for (const d of [1, -1]) {
        let x0 = -W + i * 0.157,
          x1 = x0 + 0.94,
          ya = 0.24,
          yb = 1.18;
        if (x1 < -W || x0 > W) continue;
        if (x0 < -W) ((ya += -W - x0), (x0 = -W));
        if (x1 > W) ((yb -= x1 - W), (x1 = W));
        const f = y => (d > 0 ? y : 1.42 - y),
          N = Math.max(2, Math.round((x1 - x0) / 0.0785));
        sweep(Array.from({ length: N + 1 }, (_, k) => [lerp(x0, x1, k / N), f(lerp(ya, yb, k / N)), 0.0062 * d * ((k + i) & 1 ? 1 : -1)]), 0.0042, 0xaab0ad, 4);
      }
    for (let i = 0; i < (m.empty ? 0 : 19); i++) {
      const x = lerp(-0.9, 0.9, hashI(i, 71)),
        y = 0.42 + hashI(i, 72) * 0.62,
        r = (hashI(i, 73) - 0.5) * 0.5,
        s = 0.045 + 0.022 * hashI(i, 74),
        z = 0.03 + 0.012 * (i % 3),
        cs = cos(r),
        sn = sin(r),
        P0 = (a, b, dz = 0) => [x + (a * cs - b * sn) * s, y + (a * sn + b * cs) * s, z + dz],
        heart = i % 3 !== 1,
        col = heart ? HEARTS[i % 7] : [0xc9a263, 0xb8bcc0, 0xa8784a][i % 3 ? 0 : 1 + (i % 2)],
        rim = t =>
          heart
            ? [sin(t) ** 3 * 1.05, 0.85 * cos(t) - 0.33 * cos(2 * t) - 0.13 * cos(3 * t) - 0.05 * cos(4 * t)]
            : [Math.sign(sin(t)) * Math.pow(abs(sin(t)), 0.35) * 0.85, Math.sign(cos(t)) * Math.pow(abs(cos(t)), 0.35) * 0.72];
      // 도톰하게 부푼 몸통: 뒤 → 옆 → 둥근 어깨 → 앞
      MATR = heart ? 4 : 1;
      const sec = [[0.001, -0.022], [0.9, -0.022], [1, -0.017], [1, -0.004], [0.965, 0.002], [0.88, 0.0055], [0.55, 0.0085], [0.001, 0.0095]];
      surface(
        (t, b) => {
          const f = b * (sec.length - 1),
            k = Math.min(sec.length - 2, Math.floor(f)),
            w = lerp(sec[k][0], sec[k + 1][0], f - k),
            q = rim(-t);
          return P0(q[0] * w, q[1] * w, lerp(sec[k][1], sec[k + 1][1], f - k));
        },
        30,
        sec.length - 1,
        col,
      );
      // 열쇠 구멍
      MATR = 1;
      lathe2(P0(0, -0.12, 0.0088), [0, 0, 1], [[s * 0.24, -0.001], [s * 0.22, 0.0015], [s * 0.15, 0.001]], 0xe3d3a4, 14);
      MATR = 3;
      lathe2(P0(0, -0.08, 0.0088), [0, 0, 1], [[s * 0.11, 0.0008], [0.0004, 0.001]], 0x17191a, 10);
      quad(P0(0, -0.22, 0.0098), [cs * s * 0.045, sn * s * 0.045, 0], [-sn * s * 0.12, cs * s * 0.12, 0], 0x17191a);
      MATR = 1;
      const h = [];
      for (let k = 0; k <= 12; k++) {
        const t = (k / 12) * PI;
        h.push(P0(cos(t) * 0.45, 0.42 + Math.pow(sin(t), 0.8) * 0.95, -0.011));
      }
      sweep(h, s * 0.12, 0xd9dcdf, 8);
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
      y0 = 0.34,
      cr = 0xcfd0cb,
      dk = 0x26282a,
      yw = y0 + 1.09,
      n = 7,
      zc = i => lerp(-hl, hl, (i + 0.5) / n),
      isDoor = i => i === 1 || i === 5;
    MATR = 4;
    obox([0, y0 + 0.36, 0], [hw, 0, 0], [0, 0.36, 0], [0, 0, hl], b);
    obox([0, y0 + 1.52, 0], [hw, 0, 0], [0, 0.11, 0], [0, 0, hl], a);
    for (const y of [0.13, 0.62]) for (const s of [-1, 1]) obox([s * hw, y0 + y, 0], [0.006, 0, 0], [0, 0.008, 0], [0, 0, hl * 0.995], b);
    obox([0, y0 + 0.745, 0], [hw + 0.01, 0, 0], [0, 0.02, 0], [0, 0, hl + 0.008], a);
    // 지붕: 이음매마다 띠, 빗물받이, 환기통
    const rf = mixHex(a, 0x6b6f70, 0.55);
    roundRoof(hw + 0.03, y0 + 1.62, 0.2, hl + 0.03, rf, 26);
    for (let i = 0; i <= 5; i++) {
      const z = lerp(-hl, hl, i / 5);
      sweep(Array.from({ length: 23 }, (_, k) => { const t = (k / 22) * PI; return [-cos(t) * (hw + 0.032), y0 + 1.622 + Math.pow(Math.max(0, sin(t)), 0.7) * 0.2, z]; }), 0.009, mixHex(rf, 0x000000, 0.12), 6);
    }
    for (const s of [-1, 1]) {
      sweep([[s * (hw + 0.035), y0 + 1.61, -hl - 0.02], [s * (hw + 0.035), y0 + 1.61, hl + 0.02]], 0.013, cr, 8);
      surface((t, u0) => [-cos(t / 2) * hw * u0, y0 + 1.62 + Math.pow(abs(sin(t / 2)), 0.7) * 0.2 * u0, s * hl], 24, 2, a);
    }
    for (let i = 0; i < 4; i++) {
      const z = lerp(-hl * 0.72, hl * 0.72, i / 3);
      lathe(0, y0 + 1.8, z, [[0.1, 0], [0.1, 0.045], [0.135, 0.052], [0.13, 0.075], [0.07, 0.1], [0.002, 0.106]], mixHex(rf, 0xffffff, 0.12), 20);
    }
    // 옆면: 기둥, 창틀, 창 안의 불빛·의자·짐칸·손님
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) obox([s * (hw - 0.02), yw, lerp(-hl, hl, i / n)], [0.022, 0, 0], [0, 0.345, 0], [0, 0, 0.055], a);
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const z = zc(i),
          hz = hl / n - 0.05,
          Q = (y, dz, hy, h0, c1, x = 0.034) => quad([s * (hw - x), y, z + dz], [0, 0, -s * h0], [0, hy, 0], c1);
        MATR = 6;
        Q(yw + 0.2, 0, 0.14, hz + 0.03, 0xe6b46c);
        Q(yw + 0.0, 0, 0.12, hz + 0.03, 0xcb9450);
        Q(yw - 0.23, 0, 0.12, hz + 0.03, 0x9a6634);
        MATR = 3;
        if (!isDoor(i)) {
          Q(yw + 0.17, 0, 0.006, hz, 0x6b4526, 0.032);
          if (hashI(i, 23 + s) > 0.45) Q(yw + 0.21, (hashI(i, 24) - 0.5) * 0.2, 0.036, 0.08, 0x5a3420, 0.032);
          for (const t of [-1, 1]) Q(yw - 0.21, t * hz * 0.52, 0.13, hz * 0.4, 0x6e2f26, 0.0315);
          if (hashI(i * 3 + (s > 0 ? 1 : 0), 17) > 0.5) {
            const zz = z + (hashI(i, 19) > 0.5 ? 1 : -1) * hz * 0.5,
              hc = [0x2f241e, 0x4a3524, 0x1f2226][i % 3];
            surface((t, u0) => [s * (hw - 0.0305), yw - 0.02 + cos(t) * 0.075 * u0, zz + sin(t) * 0.066 * u0], 18, 1, hc);
            surface((t, u0) => [s * (hw - 0.0308), yw - 0.21 + Math.max(-0.4, cos(t)) * 0.125 * u0, zz + sin(t) * 0.125 * u0], 18, 1, [0x34424e, 0x5b3a34, 0x3c4a38][(i + 1) % 3]);
          }
        }
        // 위로 여는 창: 두 짝이 겹치고 손잡이 둘
        MATR = 1;
        const wy = isDoor(i) ? 0.24 : 0.33,
          cy = isDoor(i) ? yw + 0.08 : yw;
        for (const t of [-1, 1]) {
          obox([s * (hw - 0.014), cy, z + t * hz], [0.012, 0, 0], [0, wy, 0], [0, 0, 0.012], cr);
          obox([s * (hw - 0.014), cy + t * wy, z], [0.012, 0, 0], [0, 0.012, 0], [0, 0, hz], cr);
        }
        if (!isDoor(i)) {
          obox([s * (hw - 0.01), yw + 0.06, z], [0.012, 0, 0], [0, 0.01, 0], [0, 0, hz], cr);
          for (const t of [-1, 1]) obox([s * (hw + 0.004), yw + 0.04, z + t * hz * 0.6], [0.005, 0, 0], [0, 0.008, 0], [0, 0, 0.018], cr);
          MATR = 4;
          obox([s * (hw + 0.012), yw - 0.345, z], [0.016, 0, 0], [0, 0.008, 0], [0, 0, hz + 0.03], a);
        } else {
          // 문: 몸통보다 조금 들어간 판, 가운데 틈, 손잡이와 발판
          MATR = 3;
          quad([s * (hw + 0.0015), y0 + 0.53, z], [0, 0, -s * (hz + 0.03)], [0, 0.53, 0], 0x1d2022);
          MATR = 4;
          for (const t of [-1, 1]) {
            obox([s * (hw - 0.002), y0 + 0.46, z + t * hz * 0.51], [0.008, 0, 0], [0, 0.445, 0], [0, 0, hz * 0.48], b);
            obox([s * (hw + 0.006), y0 + 0.4, z + t * hz * 0.51], [0.004, 0, 0], [0, 0.22, 0], [0, 0, hz * 0.32], b);
          }
          MATR = 1;
          for (const t of [-1, 1]) sweep([[s * hw, y0 + 0.95, z + t * (hz + 0.055)], [s * (hw + 0.035), y0 + 0.92, z + t * (hz + 0.055)], [s * (hw + 0.035), y0 + 0.42, z + t * (hz + 0.055)], [s * hw, y0 + 0.39, z + t * (hz + 0.055)]], 0.009, 0xd8b466, 8);
          MATR = 3;
          obox([s * (hw + 0.05), y0 - 0.05, z], [0.07, 0, 0], [0, 0.012, 0], [0, 0, hz], dk);
          for (const t of [-1, 1]) obox([s * (hw + 0.04), y0 + 0.0, z + t * hz * 0.9], [0.05, 0, 0], [0, 0.05, 0], [0, 0, 0.008], dk);
        }
      }
    // 번호판과 행선판 (글자 없이 줄만)
    for (const s of [-1, 1]) {
      MATR = 4;
      obox([s * (hw + 0.006), y0 + 0.4, 0], [0.005, 0, 0], [0, 0.05, 0], [0, 0, 0.15], 0xf1ead8);
      MATR = 3;
      for (const [y, l] of [[0.415, 0.1], [0.388, 0.07]]) quad([s * (hw + 0.0118), y0 + y, 0], [0, 0, -s * l], [0, 0.006, 0], 0x3d4248);
    }
    // 앞뒤 얼굴
    for (const s of [-1, 1]) {
      MATR = 4;
      for (const x of [-0.71, 0, 0.71]) obox([x, yw, s * hl], [0.05, 0, 0], [0, 0.345, 0], [0, 0, 0.022], a);
      for (const t of [-1, 1]) {
        MATR = 6;
        quad([t * 0.36, yw + 0.12, s * (hl - 0.01)], [s * 0.31, 0, 0], [0, 0.22, 0], 0xe0ab64);
        quad([t * 0.36, yw - 0.22, s * (hl - 0.01)], [s * 0.31, 0, 0], [0, 0.12, 0], 0x9a6634);
        MATR = 1;
        for (const k of [-1, 1]) {
          obox([t * 0.36, yw + k * 0.32, s * (hl + 0.012)], [0.31, 0, 0], [0, 0.014, 0], [0, 0, 0.012], cr);
          obox([t * 0.36 + k * 0.3, yw, s * (hl + 0.012)], [0.014, 0, 0], [0, 0.32, 0], [0, 0, 0.012], cr);
        }
        sweep([[t * 0.36, yw - 0.3, s * (hl + 0.026)], [t * 0.36 + 0.13, yw + 0.02, s * (hl + 0.03)]], 0.006, dk, 6);
        lathe2([t * 0.5, y0 + 0.44, s * hl], [0, 0, s], [[0.1, -0.01], [0.1, 0.05], [0.088, 0.062], [0.078, 0.055], [0.074, 0.03]], cr, 24);
        MATR = 11;
        lathe2([t * 0.5, y0 + 0.44, s * hl], [0, 0, s], [[0.076, 0.032], [0.05, 0.05], [0.002, 0.06]], 0xffe0b0, 20);
        MATR = 1;
        for (let i = 0; i < 4; i++) tube([t * 0.68 - 0.04, y0 + 0.15 + i * 0.13, s * (hl + 0.03)], [t * 0.68 + 0.04, y0 + 0.15 + i * 0.13, s * (hl + 0.03)], 0.007, 0.007, cr, 7);
        // 완충기
        lathe2([t * 0.44, y0 + 0.06, s * hl], [0, 0, s], [[0.04, 0], [0.04, 0.07], [0.022, 0.075], [0.022, 0.12], [0.075, 0.125], [0.072, 0.145], [0.002, 0.155]], 0x4a4d50, 18);
      }
      MATR = 3;
      obox([0, y0 + 0.04, s * (hl + 0.08)], [0.05, 0, 0], [0, 0.045, 0], [0, 0, 0.09], dk);
      // 칸 사이 주름막
      for (let k = 0; k < 4; k++) obox([0, y0 + 0.86, s * (hl + 0.03 + k * 0.024)], [0.3 - (k % 2) * 0.02, 0, 0], [0, 0.72 - (k % 2) * 0.02, 0], [0, 0, 0.012], 0x35383a);
    }
    // 바닥 밑: 틀, 상자, 대차
    MATR = 3;
    obox([0, y0 - 0.05, 0], [hw * 0.8, 0, 0], [0, 0.05, 0], [0, 0, hl * 0.95], dk);
    for (const [z, l, h1] of [[-0.55, 0.3, 0.09], [0.12, 0.2, 0.075], [0.6, 0.18, 0.1]]) for (const s of [-1, 1]) obox([s * 0.48, y0 - 0.09 - h1 * 0.3, z], [0.12, 0, 0], [0, h1, 0], [0, 0, l], 0x34383b);
    for (const zb of [-1.45, 1.45]) {
      for (const s of [-1, 1]) {
        MATR = 4;
        obox([s * 0.56, 0.2, zb], [0.025, 0, 0], [0, 0.045, 0], [0, 0, 0.42], 0x3a3e41);
        for (const z of [-0.25, 0.25]) {
          MATR = 1;
          lathe2([s * 0.4, 0.18, zb + z], [s, 0, 0], [[0.02, -0.05], [0.185, -0.045], [0.19, 0], [0.165, 0.012], [0.165, 0.06], [0.13, 0.065], [0.12, 0.045], [0.05, 0.05], [0.04, 0.07], [0.002, 0.075]], 0x8b8e90, 26);
          MATR = 4;
          obox([s * 0.59, 0.19, zb + z], [0.022, 0, 0], [0, 0.05, 0], [0, 0, 0.06], 0x4c5154);
        }
        MATR = 1;
        for (const z of [-0.06, 0.06]) sweep(Array.from({ length: 29 }, (_, i) => [s * 0.58 + 0.026 * cos(i * 1.1), 0.12 + i * 0.0055, zb + z + 0.026 * sin(i * 1.1)]), 0.007, 0x6d7174, 5);
      }
    }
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
  const rail = trainOwn(p);
  craftWant(rail);
  draw(rail);
  if (flat || p._ts == null) return;
  const m = trainCar(p.meta.c);
  for (let i = 0; i < TR.n; i++) {
    const s = p._ts + (i - (TR.n - 1) / 2) * TR.car;
    if (abs(s) > TR.half) continue;
    g.uniform3f(u('shift'), p.x + sin(p.yaw) * s, p.y + p._ry(s) + 0.02 + 0.006 * sin(s * 4 + i), p.z + cos(p.yaw) * s);
    draw(propLod(m, { x: p.x + sin(p.yaw) * s, z: p.z + cos(p.yaw) * s, s: 1 }));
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
    paint: (p, flat) => {
      plainDraw(p);
      if (!flat) paneDraw('classwin', classPanes);
    },
    solid: lineSolid(-2, 2, 0, 0.2),
  },
  {
    id: 'snowman',
    name: '눈사람',
    cat: 'deco',
    radius: 0.32,
    height: 0.9,
    scale: [0.6, 2.4],
    one: '눈사람은 하나만 만들 수 있어요. 다 녹으면 또 만들어요',
    gone: p => meltOf(p.meta) > 7,
    meta: { c: 0, at: 0, hold: -1 },
    variant: m => [m.c, meltOf(m)].join('|'),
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
      { type: 'act', icon: 'snow', label: '다시 뭉치기', show: p => meltOf(p.meta) > 0, fn: p => (Props.update(p, { meta: { at: Date.now(), hold: p.meta.hold >= 0 ? 0 : -1 } }), buildChips()) },
      sw('c', SNOW_C.map(q => q[0])),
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
