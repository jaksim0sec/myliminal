// 우편통 · 이젤 · 카세트 라디오 모델 빌더
//   원칙: 딱 보면 뭔지 아는 전형적인 모양. 설명이 필요한 변형·잡동사니 디테일 금지.
//   규칙: 원점(바닥 중심), +z가 정면, 1 = 1m, 배율 1로 A 버퍼에 쌓음.
//   재질(K=13) MATR: 1 크롬 · 3 무광 · 4 도장/플라스틱 · 5 나무 · 6 발광
function withKit(fn) {
  const oK = K,
    oM = MATR,
    oX = XF;
  K = 13;
  MATR = 4;
  XF = p => p;
  try {
    fn();
  } finally {
    K = oK;
    MATR = oM;
    XF = oX;
  }
}
const v3add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// 방향 있는 상자: 중심 c, 반축 벡터 ux·uy·uz
function obox(c, ux, uy, uz, col) {
  if (K === 13 && bevelBox(c, ux, uy, uz, col)) return;
  for (const [n, a, b] of [
    [ux, uy, uz],
    [uy, ux, uz],
    [uz, ux, uy],
  ])
    for (const sg of [1, -1]) quad(v3add(c, n, sg), a, b, col);
}
function ringZ(x, y, z, R0, r, col, n = 32, m = 6) {
  surface(
    (a, u) => {
      const c = R0 + r * cos(u * T);
      return [x + sin(a) * c, y + cos(a) * c, z + r * sin(u * T)];
    },
    n,
    m,
    col,
  );
}
function discZ(x, y, z, R, col, n = 32, m = 6, bulge = 0) {
  surface((a, u) => [x + sin(a) * R * u, y + cos(a) * R * u, z + bulge * (1 - u * u)], n, m, col);
}
function paintGrid(c, rt, up, nr, hw, hh, colorAt, gw = 24, gh = 30) {
  const np = npack(nr);
  const P = (u, w) => world(XF(v3add(v3add(c, rt, (u * 2 - 1) * hw), up, (w * 2 - 1) * hh)));
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++)
      for (const [a, b] of [
        [i, j],
        [i + 1, j],
        [i, j + 1],
        [i, j + 1],
        [i + 1, j],
        [i + 1, j + 1],
      ]) {
        const u = a / gw,
          w = b / gh;
        v(P(u, w), colorAt(u, w), 13, MATR, A, np);
      }
}

// ---------- 우편통: 빨간 금속 우체통 (가로로 넓은 비율, 1.25배) ----------
const MAILBOX_S = 1.25;
// meta.letter: 투입구에 편지가 꽂혀 있음 (새 쪽지 신호로 쓸 자리)
function buildMailbox(m) {
  withKit(() => {
    XF = p => [p[0] * MAILBOX_S, p[1] * MAILBOX_S, p[2] * MAILBOX_S];
    const red = 0xc4261d,
      red2 = 0xa81f18,
      dark = 0x1c1416,
      base = 0x3a3a3c,
      chrome = 0xcfcfd4;
    const hw = 0.3,
      hd = 0.2,
      y0 = 0.12,
      y1 = 1.06;
    MATR = 4;
    obox([0, 0.06, 0], [hw + 0.035, 0, 0], [0, 0.06, 0], [0, 0, hd + 0.035], base); // 받침
    sbox(0, (y0 + y1) / 2, 0, hw, (y1 - y0) / 2, hd, 0.12, red, 32, 16); // 몸통
    surface(
      (a, b) => {
        const t = PI * b;
        return [-hw + 2 * hw * (a / T), y1 - 0.02 + sin(t) * 0.17, cos(t) * hd];
      },
      24,
      12,
      red,
    ); // 둥근 지붕(앞뒤로 둥글게)
    for (const sx of [-1, 1])
      surface(
        (a, u) => {
          const t = a / 2;
          return [sx * hw * 0.999, y1 - 0.02 + sin(t) * 0.17 * u, cos(t) * hd * u];
        },
        24,
        3,
        red,
      ); // 지붕 옆면
    obox([0, y1 - 0.02, 0], [hw + 0.012, 0, 0], [0, 0.012, 0], [0, 0, hd + 0.012], red2); // 지붕 띠
    // 투입구
    obox([0, 0.9, hd + 0.012], [0.21, 0, 0], [0, 0.012, 0], [0, 0, 0.016], red2); // 차양
    MATR = 3;
    quad([0, 0.865, hd + 0.004], [0.19, 0, 0], [0, 0.02, 0], dark);
    if (m.letter) {
      MATR = 3;
      obox([0.03, 0.87, hd + 0.03], [0.1, 0, 0], [0, 0.004, 0], [0, 0, 0.035], 0xf3efe6);
    }
    // 아래 수거문 테두리와 손잡이
    MATR = 4;
    for (const [cx, cy, ux, uy] of [
      [0, 0.62, 0.22, 0.008],
      [0, 0.24, 0.22, 0.008],
      [-0.22, 0.43, 0.008, 0.19],
      [0.22, 0.43, 0.008, 0.19],
    ])
      obox([cx, cy, hd + 0.004], [ux, 0, 0], [0, uy, 0], [0, 0, 0.006], red2);
    MATR = 1;
    lathe2([0.165, 0.43, hd + 0.006], [0, 0, 1], [[0.03, -0.004], [0.03, 0.004], [0.026, 0.008], [0.018, 0.006], [0.017, 0.012], [0.002, 0.013]], chrome, 22);
    MATR = 3;
    quad([0.165, 0.428, hd + 0.0198], [0.0024, 0, 0], [0, 0.0085, 0], dark);
    // 경첩과 못, 안내판, 투입구 턱
    MATR = 4;
    for (const y of [0.32, 0.54]) tube([-0.232, y - 0.03, hd + 0.01], [-0.232, y + 0.03, hd + 0.01], 0.0085, 0.0085, red2, 12);
    for (const s of [-1, 1]) for (const y of [0.16, 0.7, 1.0]) ball(s * 0.272, y, hd - 0.004, 0.0085, 0.0085, 0.007, red2, 10);
    obox([0, 0.84, hd + 0.006], [0.2, 0, 0], [0, 0.0055, 0], [0, 0, 0.01], red2);
    for (const s of [-1, 1]) obox([s * 0.197, 0.866, hd + 0.005], [0.0055, 0, 0], [0, 0.026, 0], [0, 0, 0.009], red2);
    obox([0, 0.735, hd + 0.002], [0.115, 0, 0], [0, 0.05, 0], [0, 0, 0.005], 0xf4eedf);
    MATR = 3;
    quad([0, 0.762, hd + 0.0076], [0.07, 0, 0], [0, 0.0052, 0], 0xb0342b);
    for (let i = 0; i < 3; i++) quad([-0.012 - 0.01 * i, 0.74 - i * 0.015, hd + 0.0076], [0.08 - i * 0.012, 0, 0], [0, 0.0026, 0], 0x5b5f66);
    // 받침 볼트
    for (const s of [-1, 1]) for (const t of [-1, 1]) lathe(s * (hw + 0.012), 0.118, t * (hd + 0.012), [[0.014, 0], [0.013, 0.007], [0.002, 0.009]], 0x8a8d90, 6);
  });
}

// ---------- 이젤: 단순한 나무 이젤 + 큰 흰 캔버스 ----------
const EASEL_WOODS = [0xb38a5e, 0x8a6242, 0xcfae84];
function buildEasel(m) {
  withKit(() => {
    const wood = EASEL_WOODS[m.wood % EASEL_WOODS.length],
      wood2 = 0x6e4c32;
    const fz = y => 0.14 - 0.08 * y,
      ta = Math.atan(0.08);
    MATR = 5;
    for (const sx of [-1, 1]) tube([sx * 0.33, -0.03, fz(-0.03)], [sx * 0.05, 1.86, fz(1.86)], 0.02, 0.015, wood, 10); // 앞다리
    tube([0, -0.03, -0.6], [0, 1.7, -0.02], 0.018, 0.014, wood, 10); // 뒷다리
    obox([0, 1.72, fz(1.72) - 0.02], [0.075, 0, 0], [0, 0.03, 0], [0, 0, 0.018], wood2); // 세 다리를 묶는 머리
    for (const s of [-1, 1]) screw([s * 0.052, 1.72, fz(1.72) - 0.002], [0, 0, 1], 0.009, 0xc3a874);
    MATR = 1;
    lathe2([0, 0.62, fz(0.62) + 0.085], [0, 0, 1], [[0.007, -0.02], [0.007, 0.012], [0.018, 0.013], [0.019, 0.022], [0.002, 0.025]], 0xc3a874, 14); // 선반 조임쇠
    sweep(Array.from({ length: 13 }, (_, i) => [0, 0.42 - 0.05 * sin((i / 12) * PI), lerp(fz(0.45), -0.45, i / 12)]), 0.0035, 0xc3a874, 5); // 벌어짐을 막는 사슬
    MATR = 5;
    tube([-0.26, 0.45, fz(0.45)], [0.26, 0.45, fz(0.45)], 0.012, 0.012, wood, 8); // 가로대
    obox([0, 0.62, fz(0.62) + 0.04], [0.4, 0, 0], [0, 0.014, 0], [0, 0, 0.045], wood); // 받침 선반
    // 큰 흰 캔버스 (뒤로 살짝 기댐) — 나중에 내 이미지가 여기 걸림
    const rt = [1, 0, 0],
      up = [0, cos(ta), -sin(ta)],
      nr = [0, sin(ta), cos(ta)],
      [cw, ch] = ezSize(m.ar);
    const cc = v3add([0, 0.636, fz(0.636) + 0.055], up, ch);
    MATR = 3;
    obox(
      cc,
      [cw, 0, 0],
      up.map(x => x * ch),
      nr.map(x => x * 0.018),
      0xe9e4d8,
    );
    paintGrid(v3add(cc, nr, 0.0185), rt, up, nr, cw - 0.003, ch - 0.003, (u, w) => {
      const t = 0.985 + 0.03 * hashI(Math.floor(u * 120), Math.floor(w * 150));
      return rgb(0xf6f4ee).map(x => Math.min(1, x * t));
    });
    MATR = 5;
    obox(
      v3add(v3add(cc, up, ch + 0.025), nr, -0.01),
      [0.06, 0, 0],
      up.map(x => x * 0.03),
      nr.map(x => x * 0.035),
      wood2,
    ); // 위 고정대
  });
}

// ---------- 카세트 라디오: 옛날 휴대용 카세트 라디오 ----------
// 왼쪽 큰 원형 스피커, 오른쪽 위 주파수창, 아래 카세트 문, 위 손잡이와 안테나. 땅에 바로 놓음
const RADIO_TONES = [0xc8c6bf, 0xe2d5b5, 0x8b7a64];
function buildRadio(m) {
  withKit(() => {
    const col = RADIO_TONES[m.tone % RADIO_TONES.length],
      trim = 0x2a2a2c,
      chrome = 0xd6d6da;
    const W = 0.34,
      Hh = 0.19,
      D = 0.09,
      cy0 = Hh + 0.02,
      fz = D + 0.001;
    MATR = 4;
    sbox(0, cy0, 0, W, Hh, D, 0.14, col, 32, 16); // 본체
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) obox([sx * (W - 0.05), 0.012, sz * (D - 0.03)], [0.03, 0, 0], [0, 0.012, 0], [0, 0, 0.02], trim); // 발
    // 큰 원형 스피커
    const sx0 = -0.15,
      sy0 = cy0 - 0.005;
    MATR = 1;
    ringZ(sx0, sy0, fz + 0.004, 0.142, 0.01, chrome);
    MATR = 3;
    discZ(sx0, sy0, fz + 0.001, 0.135, t => rgb(Math.floor(t * 16) % 2 ? 0x37373a : 0x232326), 32, 16, -0.008);
    MATR = 1;
    discZ(sx0, sy0, fz + 0.003, 0.03, 0xb9b9be, 20, 3, 0.01);
    // 주파수창
    MATR = 4;
    quad([0.165, cy0 + 0.1, fz + 0.004], [0.14, 0, 0], [0, 0.038, 0], 0x1a1a1c);
    MATR = 6;
    quad([0.165, cy0 + 0.1, fz + 0.006], [0.13, 0, 0], [0, 0.028, 0], 0xc9a463);
    MATR = 3;
    for (let k = 0; k < 11; k++)
      quad([0.045 + k * 0.024, cy0 + 0.104, fz + 0.007], [0.0012, 0, 0], [0, k % 2 ? 0.008 : 0.014, 0], 0x3b2a1a);
    MATR = 4;
    quad([0.2, cy0 + 0.1, fz + 0.008], [0.0022, 0, 0], [0, 0.027, 0], 0xc0302a);
    // 카세트 문
    MATR = 4;
    quad([0.15, cy0 - 0.06, fz + 0.004], [0.12, 0, 0], [0, 0.075, 0], 0x2e2c30);
    MATR = 3;
    quad([0.15, cy0 - 0.055, fz + 0.006], [0.085, 0, 0], [0, 0.04, 0], 0xece3cc);
    MATR = 4;
    quad([0.15, cy0 - 0.055, fz + 0.007], [0.055, 0, 0], [0, 0.016, 0], 0x3a3337);
    MATR = 3;
    for (const sx of [-1, 1]) discZ(0.15 + sx * 0.032, cy0 - 0.055, fz + 0.008, 0.011, 0xf6f3ec, 14, 2);
    // 노브 두 개
    MATR = 1;
    for (const k of [0, 1]) {
      const x = 0.305,
        y = cy0 + 0.1 - k * 0.115;
      tube([x, y, fz], [x, y, fz + 0.025], 0.022, 0.02, chrome, 18);
      discZ(x, y, fz + 0.025, 0.02, 0xe6e6ea, 18, 2);
    }
    // 윗면 버튼
    for (let k = 0; k < 5; k++) {
      MATR = k % 2 ? 1 : 4;
      obox([0.06 + k * 0.045, cy0 + Hh + 0.008, -0.01], [0.018, 0, 0], [0, 0.01, 0], [0, 0, 0.03], k % 2 ? chrome : trim);
    }
    // 손잡이와 안테나
    MATR = 1;
    for (const sx of [-1, 1]) tube([sx * 0.24, cy0 + Hh - 0.01, 0], [sx * 0.24, cy0 + Hh + 0.1, 0], 0.012, 0.012, chrome, 10);
    tube([-0.24, cy0 + Hh + 0.1, 0], [0.24, cy0 + Hh + 0.1, 0], 0.014, 0.014, chrome, 12);
    for (const sx of [-1, 1]) ball(sx * 0.24, cy0 + Hh + 0.1, 0, 0.016, 0.016, 0.016, chrome, 10);
    antenna([0.3, cy0 + Hh - 0.005, -0.05], 0.1, true);
  });
}

registerProp({
  id: 'mailbox',
  name: '우편통',
  cat: 'func',
  radius: 0.42,
  height: 1.54,
  scale: [0.7, 1.4],
  meta: { letter: false },
  variant: m => String(m.letter),
  build: buildMailbox,
});
registerProp({
  id: 'easel',
  name: '이젤',
  cat: 'show',
  radius: 0.45,
  height: 1.9,
  scale: [0.7, 1.5],
  meta: { wood: 0, img: '', ar: 0.79 },
  variant: m => m.wood + '|' + m.ar,
  build: buildEasel,
  paint: easelDraw,
});
registerProp({
  id: 'radio',
  antennaH: true,
  name: '카세트 라디오',
  cat: 'func',
  radius: 0.38,
  height: 0.52,
  scale: [0.6, 2],
  meta: { tone: 0, song: null, memo: '' },
  variant: m => String(m.tone),
  build: buildRadio,
  light: { at: [0.165, 0.31, 0.12], dir: false, color: [1, 0.7, 0.4], power: 0.2, flicker: false },
});
