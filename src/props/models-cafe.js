// 불빛 · 카페 소품. 하나만 들판에 놓아도 그림이 되도록, 가게를 통째로가 아니라 그 안의 조각들로 나눔
//   불빛: 전구 줄(사진을 집게로 걸 수 있음) · 매달린 전구 · 랜턴 · 스탠드
//   카페: 긴 테이블 · 집 모양 창 · 온실 · 물길 · 꽃나무 · 화분
//   재질(K=13) MATR 11 켜진 전구(가운데가 하얗게 탐) · 12 잔잔한 검은 물(하늘과 불빛이 비침) · 13 꽃잎·잎(빛이 비쳐 드는 얇은 것)
//   def.small 다른 것 위에 올라감 · def.top 올려 둘 수 있는 윗면 · def.hollow 안에 물건을 둘 수 있음 · def.solid 부딪히는 자리
const GLOW = [0xffa84a, 0xffd9a0, 0xff8a86],
  glowOf = m => GLOW[m.t] || GLOW[0],
  glowL = m => c01(glowOf(m)).map(x => Math.pow(x, 1.5)),
  WOODS = [0x6b4226, 0xb98a58, 0x2b211b],
  COPPER = 0xb06a45,
  INK = 0x1b1c1f;
const polyTube = (pts, r0, r1, col, n = 5) => sweep(pts, t => lerp(r0, r1, t), col, n);
// 돌려 깎은 모양: [반지름, 높이] 줄
const lathe = (x, y, z, prof, col, n = 16) =>
  surface(
    (a, b) => {
      const f = b * (prof.length - 1),
        i = Math.min(prof.length - 2, Math.floor(f)),
        r = lerp(prof[i][0], prof[i + 1][0], f - i);
      return [x + sin(a) * r, y + lerp(prof[i][1], prof[i + 1][1], f - i), z + cos(a) * r];
    },
    n,
    prof.length - 1,
    col,
  );

// ---------- 전구 줄 ----------
const BW = 1.5,
  STR = [2.02, 1.62, 1.22, 0.86],
  strY = (k, u) => STR[k] - (0.17 + 0.03 * (k % 2)) * (1 - (u * 2 - 1) ** 2);
// 사진 자리 [줄, 가로 0~1, 기울기]. 앞의 여섯 자리에 내 사진이 걸림
const PRINTS = [
  [0, 0.5, 0.05],
  [1, 0.3, -0.07],
  [1, 0.7, 0.08],
  [2, 0.46, -0.04],
  [0, 0.2, 0.1],
  [0, 0.8, -0.09],
  [2, 0.16, 0.06],
  [2, 0.8, -0.05],
  [3, 0.34, 0.09],
  [3, 0.64, -0.08],
];
const PW = 0.115,
  PH = 0.135;
function printAt(i) {
  const [k, q, r] = PRINTS[i],
    x = lerp(-BW, BW, q),
    y = strY(k, q) - 0.03;
  return {
    c: [x + sin(r) * (PH + 0.02), y - cos(r) * (PH + 0.02), 0.062],
    rt: [cos(r), sin(r), 0],
    up: [-sin(r), cos(r), 0],
    top: [x, y, 0.062],
  };
}
function buildBulbs(m) {
  withKit(() => {
    const wood = WOODS[1],
      gl = glowOf(m);
    for (const s of [-1, 1]) {
      MATR = 5;
      tube([s * (BW + 0.03), -0.2, 0], [s * (BW + 0.03), 2.2, 0], 0.028, 0.022, wood, 10);
      ball(s * (BW + 0.03), 2.21, 0, 0.034, 0.034, 0.034, wood, 10);
    }
    STR.forEach((_, k) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) pts.push([lerp(-BW, BW, i / 14), strY(k, i / 14), 0]);
      MATR = 3;
      polyTube(pts, 0.005, 0.005, 0x4a4038, 4);
      const n = k === 0 ? 7 : 13;
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n,
          x = lerp(-BW, BW, q),
          y = strY(k, q),
          r = k === 0 ? 0.05 : 0.021;
        MATR = 1;
        tube([x, y, 0], [x, y - (k ? 0.018 : 0.05), 0], k ? 0.008 : 0.016, k ? 0.008 : 0.018, COPPER, 6);
        MATR = 11;
        if (k) ball(x, y - 0.034, 0, r, r * 1.15, r, gl, 8);
        else
          lathe(
            x,
            y - 0.17,
            0,
            [
              [0.002, 0],
              [0.03, 0.008],
              [0.048, 0.035],
              [0.05, 0.062],
              [0.034, 0.1],
              [0.017, 0.125],
            ],
            gl,
            10,
          );
      }
    });
    // 비어 있는 자리에는 풍경 사진이 걸려 있음
    PRINTS.forEach((_, i) => {
      const { c: c0, rt, up, top } = printAt(i),
        z = [0, 0, 1],
        h = hashI(i, 5),
        sk = [
          [0.62, 0.78, 0.9],
          [0.95, 0.72, 0.55],
          [0.3, 0.36, 0.55],
          [0.86, 0.84, 0.78],
        ][i % 4],
        gd = [
          [0.35, 0.48, 0.28],
          [0.42, 0.3, 0.3],
          [0.16, 0.2, 0.3],
          [0.55, 0.62, 0.66],
        ][i % 4];
      MATR = 3;
      obox(
        c0,
        rt.map(x => x * PW),
        up.map(x => x * PH),
        [0, 0, 0.003],
        0xfaf7f0,
      );
      paintGrid(
        v3add(v3add(c0, z, 0.0036), up, 0.014),
        rt,
        up,
        z,
        PW - 0.014,
        PH - 0.03,
        (a, b) => mix3(gd, sk.map(x => x * (0.8 + b * 0.25)), smooth(0.36 + h * 0.2, 0.42 + h * 0.2, b + 0.06 * sin(a * 5 + i))),
        6,
        10,
      );
      MATR = 5;
      obox(v3add(top, z, 0.006), [0.008, 0, 0], [0, 0.028, 0], [0, 0, 0.007], WOODS[1]);
    });
  });
}
const printQuads = [];
function printQuad(i) {
  if (printQuads[i]) return printQuads[i];
  const sa = A;
  A = [];
  withKit(() => {
    const { c: c0, rt, up } = printAt(i);
    MATR = 10;
    paintGrid(v3add(v3add(c0, [0, 0, 1], 0.006), up, 0.014), rt, up, [0, 0, 1], PW - 0.012, PH - 0.028, (a, b) => [a, 1 - b, 0], 1, 1);
  });
  const m = mesh(A);
  A = sa;
  return (printQuads[i] = m);
}
const imsOf = p => (Array.isArray(p.meta.ims) ? p.meta.ims.filter(x => typeof x === 'string').slice(0, 6) : []);
// 이 소품이 쓰는 그림 이름 전부 (올리기·치우기에 같이 쓰임)
const picsOf = p => [p.meta.img, ...imsOf(p)].filter(Boolean);
function plainDraw(p) {
  g.uniform1f(u('rotY'), p.yaw);
  g.uniform1f(u('objS'), p.s);
  g.uniform3f(u('shift'), p.x, p.y + (p._sink || 0), p.z);
  draw(propLod(propMesh(p), p));
}
function bulbsDraw(p, flat) {
  plainDraw(p);
  if (flat) return;
  imsOf(p).forEach((id, i) => {
    const t = picTex(id);
    if (!t) return;
    g.activeTexture(g.TEXTURE0 + PIC_UNIT);
    g.bindTexture(g.TEXTURE_2D, t);
    g.activeTexture(g.TEXTURE7);
    draw(printQuad(i));
  });
}
// 고른 사진을 작은 그림으로 바꿔 다음 빈 집게에 걺
async function hangPhoto(p, im) {
  if (p._live) return;
  const W = 330,
    H1 = 350,
    mk = () => {
      const k = document.createElement('canvas');
      k.width = W;
      k.height = H1;
      return k;
    },
    src = mk(),
    out = mk(),
    iw = im.naturalWidth || im.width,
    ih = im.naturalHeight || im.height,
    k = Math.max(W / iw, H1 / ih),
    q = src.getContext('2d'),
    o = out.getContext('2d', { willReadFrequently: true });
  q.imageSmoothingQuality = 'high';
  q.fillStyle = o.fillStyle = '#f3efe6';
  q.fillRect(0, 0, W, H1);
  o.fillRect(0, 0, W, H1);
  q.drawImage(im, (W - iw * k) / 2, (H1 - ih * k) / 2, iw * k, ih * k);
  p._live = true;
  toast('사진을 그림으로 바꿔서 거는 중이에요');
  try {
    await paintOil(src, out, () => {});
    const id = picId();
    picPut(id, out.toDataURL('image/jpeg', 0.8));
    if (Props.list.includes(p)) {
      Hist.commit();
      Props.update(p, { meta: { ims: [...imsOf(p), id] } });
      Hist.commit();
    }
  } catch (e) {
    console.error(e);
    toast('사진을 걸지 못했어요');
  }
  p._live = null;
  if (Edit.sel === p) buildChips();
}

// ---------- 매달린 전구. 줄은 하늘로 올라가며 사라짐 ----------
function buildPendant(m) {
  withKit(() => {
    const gl = glowOf(m),
      cord = (x, y, z) => {
        MATR = 3;
        polyTube(
          [
            [x, y, z],
            [x, y + 1.6, z],
            [x, y + 3.4, z],
            [x, y + 6, z],
          ],
          0.0085,
          0.0004,
          INK,
          5,
        );
      };
    if (m.k === 1) {
      // 고리 안의 둥근 등
      const y = 1.86;
      cord(0, y + 0.33, 0);
      MATR = 1;
      surface(
        (a, b) => {
          const R0 = 0.33 + 0.011 * cos(b * T);
          return [sin(a) * R0, y + cos(a) * R0, 0.011 * sin(b * T)];
        },
        44,
        6,
        0xc9a263,
      );
      tube([0, y - 0.33, 0], [0, y - 0.2, 0], 0.02, 0.03, 0xc9a263, 10);
      MATR = 11;
      ball(0, y - 0.09, 0, 0.145, 0.145, 0.145, m.t ? gl : 0xffe0b0, 22);
      return;
    }
    [
      [-0.36, 1.98, 0.05, 0],
      [0.04, 2.3, -0.16, 1],
      [0.37, 1.72, 0.1, 0],
    ].forEach(([x, y, z, tall]) => {
      cord(x, y + 0.22, z);
      MATR = 1;
      tube([x, y + 0.1, z], [x, y + 0.2, z], 0.034, 0.03, COPPER, 14);
      tube([x, y + 0.2, z], [x, y + 0.235, z], 0.03, 0.01, COPPER, 14);
      MATR = 4;
      lathe(
        x,
        y + 0.1,
        z,
        [
          [0.02, 0.018],
          [0.12, 0.014],
          [0.178, 0.002],
          [0.178, -0.004],
          [0.12, 0.006],
          [0.02, 0.01],
        ],
        INK,
        26,
      );
      MATR = 11;
      lathe(
        x,
        y - (tall ? 0.21 : 0.15),
        z,
        tall
          ? [
              [0.002, 0],
              [0.036, 0.012],
              [0.066, 0.06],
              [0.07, 0.11],
              [0.055, 0.18],
              [0.034, 0.25],
              [0.03, 0.31],
            ]
          : [
              [0.002, 0],
              [0.055, 0.014],
              [0.096, 0.05],
              [0.112, 0.105],
              [0.094, 0.165],
              [0.05, 0.215],
              [0.03, 0.25],
            ],
        gl,
        18,
      );
    });
  });
}
const LANT = [0x2f5a48, 0xc24b32, 0xe6dfcf, 0x2b2d30];
function buildLantern(m) {
  withKit(() => {
    const col = LANT[m.c] || LANT[0],
      st = 0xc6c3ba,
      br = 0xd0a85c;
    // 기름통: 눌러 찍은 골, 주유구, 심지 손잡이
    MATR = 4;
    lathe(0, 0, 0, [[0.002, 0.001], [0.098, 0.001], [0.108, 0.006], [0.11, 0.018], [0.107, 0.024], [0.107, 0.03], [0.11, 0.036], [0.106, 0.052], [0.094, 0.064], [0.06, 0.074], [0.046, 0.078], [0.002, 0.079]], col, 40);
    MATR = 1;
    lathe(0.07, 0.066, 0.034, [[0.017, 0], [0.017, 0.012], [0.0135, 0.015], [0.002, 0.0155]], br, 14);
    lathe(0, 0.074, 0, [[0.05, 0], [0.056, 0.004], [0.056, 0.014], [0.064, 0.018], [0.064, 0.023], [0.03, 0.026], [0.02, 0.036], [0.013, 0.038]], br, 28);
    sweep([[0, 0.09, 0.05], [0, 0.09, 0.105]], 0.0032, st, 7);
    lathe2([0, 0.09, 0.102], [0, 0, 1], [[0.016, 0], [0.0165, 0.004], [0.014, 0.007], [0.002, 0.0075]], st, 14);
    // 불꽃
    MATR = 11;
    lathe(0, 0.108, 0, [[0.002, 0], [0.014, 0.01], [0.0165, 0.022], [0.011, 0.045], [0.004, 0.066], [0.0005, 0.076]], 0xffcf7a, 14);
    // 옆 기둥 관과 유리를 잡는 철사
    MATR = 4;
    for (const s of [-1, 1]) sweep(bend([[s * 0.094, 0.05, 0], [s * 0.112, 0.085, 0], [s * 0.112, 0.27, 0], [s * 0.05, 0.312, 0]], 0.03), 0.0078, col, 12);
    MATR = 1;
    for (const y of [0.132, 0.19]) sweep(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * T, r = y < 0.15 ? 0.079 : 0.081; return [sin(a) * r, y + 0.006 * cos(a * 2), cos(a) * r]; }), 0.0022, st, 5);
    for (const a of [0.5, 2.64, 3.64, 5.78]) sweep([0, 1, 2, 3, 4, 5].map(i => [sin(a) * [0.062, 0.076, 0.082, 0.081, 0.07, 0.058][i], 0.096 + i * 0.0285, cos(a) * [0.062, 0.076, 0.082, 0.081, 0.07, 0.058][i]]), 0.0022, st, 5);
    // 갓과 굴뚝: 바람구멍이 돌아가며 뚫림
    MATR = 4;
    lathe(0, 0.236, 0, [[0.05, 0], [0.078, 0.002], [0.098, 0.008], [0.1, 0.013], [0.078, 0.028], [0.05, 0.04], [0.044, 0.046], [0.044, 0.07], [0.05, 0.073], [0.051, 0.079], [0.036, 0.092], [0.012, 0.098], [0.002, 0.099]], col, 36);
    MATR = 3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * T; quad([sin(a) * 0.0446, 0.294, cos(a) * 0.0446], [cos(a) * 0.0055, 0, -sin(a) * 0.0055], [0, 0.0075, 0], 0x120f0c); }
    // 들고 다니는 손잡이
    MATR = 1;
    const h = [];
    for (let i = 0; i <= 18; i++) h.push([cos((i / 18) * PI) * 0.116, 0.225 + sin((i / 18) * PI) * 0.2, 0.012]);
    sweep(h, 0.0036, st, 8);
    for (const s of [-1, 1]) sweep(Array.from({ length: 11 }, (_, i) => [s * 0.116 + 0.008 * sin((i / 10) * T), 0.222 + 0.008 * cos((i / 10) * T), 0.012]), 0.0024, st, 5);
    MATR = 5;
    sweep([[-0.03, 0.4215, 0.012], [0, 0.426, 0.012], [0.03, 0.4215, 0.012]], 0.0088, WOODS[1], 12);
  });
}
// 랜턴 유리: 배가 부른 둥근 갓
const lanternGlass = () =>
  lathe(0, 0.096, 0, [[0.05, 0], [0.066, 0.018], [0.0745, 0.05], [0.0735, 0.085], [0.06, 0.12], [0.046, 0.146]], 0xffffff, 28);
function buildLamp(m) {
  withKit(() => {
    const br = 0xcba765;
    // 돌려 깎은 나무 기둥: 구슬과 홈
    MATR = 5;
    lathe(0, 0, 0, [[0.002, 0.004], [0.086, 0.004], [0.091, 0.009], [0.091, 0.017], [0.084, 0.023], [0.066, 0.028], [0.06, 0.034], [0.036, 0.042], [0.029, 0.05], [0.033, 0.056], [0.033, 0.062], [0.027, 0.068], [0.034, 0.088], [0.046, 0.118], [0.049, 0.142], [0.043, 0.168], [0.029, 0.19], [0.022, 0.2], [0.028, 0.206], [0.028, 0.212], [0.019, 0.218], [0.002, 0.219]], WOODS[m.w] || WOODS[1], 40);
    MATR = 3;
    lathe(0, 0, 0, [[0.08, 0], [0.082, 0.005], [0.002, 0.005]], 0x3a3d38, 28);
    MATR = 1;
    lathe(0, 0.218, 0, [[0.016, 0], [0.016, 0.004], [0.0095, 0.008], [0.0095, 0.03], [0.018, 0.034], [0.0185, 0.062], [0.014, 0.068]], br, 18);
    // 갓을 거는 살과 꼭지
    for (const s of [-1, 1]) sweep(bend([[s * 0.016, 0.25, 0], [s * 0.058, 0.285, 0], [s * 0.05, 0.4, 0], [0, 0.412, 0]], 0.03), 0.0026, br, 6);
    lathe(0, 0.409, 0, [[0.01, 0], [0.01, 0.004], [0.005, 0.009], [0.0085, 0.017], [0.0065, 0.025], [0.001, 0.029]], br, 14);
    // 당기는 줄
    for (let i = 0; i < 13; i++) ball(0.034, 0.262 - i * 0.0075, 0.03, 0.0026, 0.0026, 0.0026, br, 6);
    lathe(0.034, 0.152, 0.03, [[0.001, 0], [0.0062, 0.004], [0.0052, 0.012], [0.002, 0.018]], br, 10);
    // 주름 잡은 천 갓: 전구 높이가 가장 밝고 위아래로 갈수록 짙음
    MATR = 14;
    const N = 44,
      y0 = 0.212,
      y1 = 0.404;
    surface((a, b) => { const r = lerp(0.172, 0.082, Math.pow(b, 0.94)) + 0.0032 * sin(a * N); return [sin(a) * r, lerp(y0, y1, b), cos(a) * r]; }, N * 6, 7, b => mix3(rgb(0xe79a4e), rgb(0xffe6b8), Math.exp(-Math.pow((b - 0.4) * 2.5, 2))));
    MATR = 13;
    for (const [y, r] of [[y0, 0.1735], [y1, 0.0835]]) sweep(Array.from({ length: 49 }, (_, i) => [sin((i / 48) * T) * r, y, cos((i / 48) * T) * r]), 0.0045, 0xe9dcc4, 7);
  });
}

// ---------- 카페 ----------
const TBL = { y: 0.75, hw: 1.3, hd: 0.36 };
function buildTable(m) {
  withKit(() => {
    const w = WOODS[m.w] || WOODS[0],
      lg = m.w === 2 ? INK : mixHex(w, 0x000000, 0.12),
      brass = 0xc9a56a;
    // 널빤지 다섯 장 + 양 끝을 잡아 주는 가로 널
    MATR = 5;
    const n = 5,
      pw = (TBL.hd * 2) / n;
    for (let i = 0; i < n; i++) obox([0, TBL.y - 0.022, -TBL.hd + pw * (i + 0.5)], [TBL.hw - 0.092, 0, 0], [0, 0.022, 0], [0, 0, pw / 2 - 0.0012], w);
    for (const s of [-1, 1]) {
      obox([s * (TBL.hw - 0.046), TBL.y - 0.022, 0], [0.0445, 0, 0], [0, 0.0225, 0], [0, 0, TBL.hd], w);
      for (const z of [-0.24, 0, 0.24]) {
        MATR = 3;
        lathe(s * (TBL.hw - 0.046), TBL.y - 0.0012, z, [[0.009, 0.0002], [0.008, 0.0018], [0.0005, 0.0019]], 0x3a2518, 12);
        MATR = 5;
      }
      obox([0, TBL.y - 0.075, s * (TBL.hd - 0.09)], [1.0, 0, 0], [0, 0.03, 0], [0, 0, 0.011], lg);
      obox([s * 1.0, TBL.y - 0.075, 0], [0.011, 0, 0], [0, 0.03, 0], [0, 0, TBL.hd - 0.09], lg);
      // 아래로 가늘어지며 벌어지는 다리와 놋쇠 발
      for (const t of [-1, 1]) {
        const a = [s * 0.97, TBL.y - 0.05, t * 0.2],
          b = [s * 1.13, 0.0, t * 0.32];
        sweep([a, v3add(a, sub3(b, a), 0.88)], q => 0.027 - 0.0085 * q, lg, 16);
        MATR = 1;
        sweep([v3add(a, sub3(b, a), 0.86), b], q => 0.0196 - 0.003 * q, brass, 16);
        MATR = 5;
      }
      sweep([[s * 1.055, 0.35, -0.255], [s * 1.055, 0.35, 0.255]], 0.0135, lg, 12);
    }
    sweep([[-1.055, 0.35, 0], [1.055, 0.35, 0]], 0.0135, lg, 12);
    if (m.st)
      [-0.82, 0, 0.82].forEach((x, i) => {
        const z = 0.68 + 0.02 * (i % 2),
          sc = 0x8f8a83,
          at = (q, y, r) => [x + q, y, z + r];
        MATR = 5;
        for (const a of [-1, 1])
          for (const b of [-1, 1]) sweep([at(a * 0.1, 0.425, b * 0.09), at(a * 0.165, 0.0, b * 0.155)], q => 0.0175 - 0.006 * q, WOODS[1], 12);
        MATR = 1;
sweep(Array.from({ length: 37 }, (_, k) => { const t = (k / 36) * T; return at(sin(t) * 0.158, 0.17, cos(t) * 0.147); }), 0.0055, brass, 7);
        // 천을 씌운 앉는 자리: 가운데가 꺼지고 둘레에 박음선
        MATR = 3;
        cushion((a, b, c) => at(a, 0.455 + b - 0.01 * Math.exp(-(a * a + c * c) * 60) * (b > 0 ? 1 : 0), c), 0.18, 0.031, 0.167, sc);
        sweep(Array.from({ length: 49 }, (_, k) => { const t = (k / 48) * T, e = v0 => (abs(v0) < 1e-9 ? 0 : Math.sign(v0) * Math.pow(abs(v0), 0.5)); return at(e(sin(t)) * 0.1805, 0.455, e(cos(t)) * 0.1675); }), 0.004, mixHex(sc, 0xffffff, 0.22), 6);
        // 등받이: 몸을 감싸듯 휨
        cushion((a, b, c) => at(a, 0.655 + b + 0.35 * (0.03 - a * a), 0.168 + c - 1.1 * a * a + 0.16 * b), 0.174, 0.088, 0.02, sc);
        MATR = 5;
        for (const s of [-1, 1]) sweep([at(s * 0.09, 0.43, 0.12), at(s * 0.098, 0.52, 0.168), at(s * 0.1, 0.65, 0.176)], 0.0095, WOODS[1], 10);
      });
  });
}
function mixHex(a, b, t) {
  const A0 = c01(a),
    B0 = c01(b);
  return A0.reduce((s, x, i) => (s << 8) | Math.round(255 * lerp(x, B0[i], t)), 0);
}
const HW = { w: 2.25, h: 3.15, d: 0.13, ox: 1.38, oy: 1.72, ay: 2.72 };
function buildHouseWin(m) {
  withKit(() => {
    const { w, h, d, ox, oy, ay } = HW,
      pl = [0xf1ebe0, 0xd8c3a5, 0x9aa39a][m.c] || 0xf1ebe0,
      wd = WOODS[0];
    MATR = 3;
    for (const s of [1, -1]) {
      const F = (...q) => {
        const p = q.map(([x, y]) => [x, y, s * d]);
        for (let i = 2; i < p.length; i++) s > 0 ? facet(p[0], p[i - 1], p[i], pl) : facet(p[0], p[i], p[i - 1], pl);
      };
      for (let y = -1; y < h; y += (h + 1) / 6) {
        const y1 = y + (h + 1) / 6;
        F([-w, y], [-ox, y], [-ox, y1], [-w, y1]);
        F([ox, y], [w, y], [w, y1], [ox, y1]);
      }
      F([-ox, oy], [0, ay], [0, h], [-ox, h]);
      F([0, ay], [ox, oy], [ox, h], [0, h]);
    }
    for (const s of [-1, 1]) quad([s * w, h / 2 - 0.5, 0], [0, 0, -s * d], [0, h / 2 + 0.5, 0], pl);
    quad([0, h, 0], [w, 0, 0], [0, 0, -d], pl);
    // 창틀: 바닥에서 지붕선을 따라 한 바퀴
    MATR = 5;
    const bar = (a, b, t, dp) => {
      const v0 = [b[0] - a[0], b[1] - a[1]],
        l = hypot(...v0),
        ux = [v0[0] / l, v0[1] / l];
      obox(
        [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0],
        [ux[0] * (l / 2 + t * 0.6), ux[1] * (l / 2 + t * 0.6), 0],
        [-ux[1] * t, ux[0] * t, 0],
        [0, 0, dp],
        wd,
      );
    };
    bar([-ox, -0.6], [-ox, oy], 0.055, d + 0.05);
    bar([ox, -0.6], [ox, oy], 0.055, d + 0.05);
    bar([-ox, oy], [0, ay], 0.055, d + 0.05);
    bar([0, ay], [ox, oy], 0.055, d + 0.05);
    MATR = 4;
    const wh = 0xe9e4d8,
      thin = (x0, y0, x1, y1) => {
        const l = hypot(x1 - x0, y1 - y0) / 2;
        obox([(x0 + x1) / 2, (y0 + y1) / 2, 0], x0 === x1 ? [0.02, 0, 0] : [l, 0, 0], x0 === x1 ? [0, l, 0] : [0, 0.02, 0], [0, 0, 0.03], wh);
      };
    thin(-ox, oy, ox, oy);
    for (const s of [-1, 1]) {
      thin(s * 0.56, 0, s * 0.56, oy);
      thin(s * 0.56, 0.46, s * ox, 0.46);
      thin(s * 0.62, oy, s * 0.62, ay - 0.47);
    }
    // 처마 밑에 숨은 불빛
    obox([0, h - 0.1, d + 0.05], [w, 0, 0], [0, 0.035, 0], [0, 0, 0.05], pl);
    MATR = 11;
    quad([0, h - 0.137, d + 0.045], [w - 0.04, 0, 0], [0, 0, 0.035], 0xffc27a);
  });
}
const GH = { w: 1.95, l: 2.7, y0: 0.55, y1: 2.25, y2: 3.1, door: 0.62 };
const ghGlass = [];
function buildGreen(m) {
  withKit(() => {
    const { w, l, y0, y1, y2, door } = GH,
      fr = [0x1d2022, 0xe8e4da, 0x35503f][m.c] || 0x1d2022,
      st = 0xa39a8e,
      bay = [-1, -0.5, 0, 0.5, 1].map(q => q * l);
    MATR = 8;
    const low = (cx, cz, hx, hz) => obox([cx, y0 / 2 - 0.4, cz], [hx, 0, 0], [0, y0 / 2 + 0.4, 0], [0, 0, hz], st);
    low(-w, 0, 0.1, l + 0.1);
    low(w, 0, 0.1, l + 0.1);
    low(0, -l, w, 0.1);
    for (const s of [-1, 1]) low((s * (w + door)) / 2, l, (w - door) / 2, 0.1);
    MATR = 5;
    const cap = (cx, cz, hx, hz) => obox([cx, y0 + 0.02, cz], [hx, 0, 0], [0, 0.02, 0], [0, 0, hz], WOODS[0]);
    cap(-w, 0, 0.15, l + 0.15);
    cap(w, 0, 0.15, l + 0.15);
    cap(0, -l, w, 0.15);
    for (const s of [-1, 1]) cap((s * (w + door)) / 2, l, (w - door) / 2, 0.13);
    MATR = 4;
    const r = 0.026,
      bar = (a, b, t = r) => {
        const dv = norm3(sub3(b, a)),
          sd = norm3(cross3(dv, abs(dv[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
          up = cross3(dv, sd),
          h = hypot(...sub3(b, a)) / 2;
        obox(
          a.map((x, i) => (x + b[i]) / 2),
          dv.map(x => x * h),
          sd.map(x => x * t),
          up.map(x => x * t),
          fr,
        );
      };
    for (const z of bay) {
      for (const s of [-1, 1]) {
        bar([s * w, y0, z], [s * w, y1, z]);
        bar([s * w, y1, z], [0, y2, z]);
      }
      if (abs(z) < l) bar([-w, y1, z], [w, y1, z], 0.016);
    }
    for (const s of [-1, 1]) {
      bar([s * w, y1, -l], [s * w, y1, l]);
      bar([s * w, (y0 + y1) / 2 + 0.2, -l], [s * w, (y0 + y1) / 2 + 0.2, l], 0.014);
      bar([(s * w) / 2, (y1 + y2) / 2, -l], [(s * w) / 2, (y1 + y2) / 2, l], 0.014);
      bar([-w, y1, s * l], [w, y1, s * l]);
      bar([s * door, 0, l], [s * door, y1, l]);
      bar([s * door, y0, -l], [s * door, y1 + 0.55, -l], 0.016);
    }
    bar([0, y2, -l], [0, y2, l]);
    // 안쪽 선반과 화분
    MATR = 5;
    const zs = -l + 0.28;
    for (const y of [0.62, 1.02, 1.42, 1.82]) obox([0, y, zs], [1.2, 0, 0], [0, 0.014, 0], [0, 0, 0.13], WOODS[0]);
    for (const x of [-1.2, -0.4, 0.4, 1.2]) obox([x, 1.22, zs], [0.014, 0, 0], [0, 0.61, 0], [0, 0, 0.13], WOODS[0]);
    for (let i = 0; i < 17; i++) {
      const k = i % 3,
        x = -1 + ((i * 0.37) % 2),
        y = 0.634 + k * 0.4,
        q = 0.05 + hashI(i, 3) * 0.035;
      if (abs(abs(x) - 0.4) < 0.08) continue;
      MATR = 3;
      lathe(x, y, zs + (hashI(i, 9) - 0.5) * 0.08, [[0.002, 0.001], [q * 0.7, 0.002], [q, q * 1.7], [q * 1.12, q * 1.72], [q * 1.12, q * 2], [q * 0.8, q * 1.95]], [0xb8633c, 0xa9552f, 0x8f8a80][i % 3], 12);
      if (hashI(i, 21) > 0.45) leaves(x, y + q * 1.9, zs, 9, q * 2.4, i);
    }
    // 처마를 타고 내려온 덩굴
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1,
        z = lerp(-l, l * 0.3, hashI(i, 40));
      leaves(s * (w - 0.05), y1 - hashI(i, 41) * 0.7, z, 5, 0.2, i + 60);
    }
  });
}
function leaves(x, y, z, n, R0, sd) {
  for (let i = 0; i < n; i++) {
    const a = hashI(sd * 31 + i, 7) * T,
      e = 0.25 + hashI(sd * 17 + i, 11) * 1.1,
      d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)],
      r = R0 * (0.35 + 0.5 * hashI(i, sd + 2)),
      s = 0.034 + 0.024 * hashI(i, sd + 5);
    blade([x + d[0] * r, y + d[1] * r, z + d[2] * r], d, s * 3.1, s * 0.95, 0.35, [0x4f7a3f, 0x6a9450, 0x3d6338][Math.floor(hashI(i, sd + 9) * 3)], 3);
  }
}
// 유리는 비치게 따로 그림
function greenPanes() {
  if (ghGlass[0]) return ghGlass[0];
  const { w, l, y0, y1, y2, door } = GH,
    sa = A,
    oK = K;
  A = [];
  K = 14;
  try {
    for (const s of [-1, 1]) {
      quad([s * w, (y0 + y1) / 2, 0], [0, 0, l], [0, (y1 - y0) / 2, 0], 0xffffff);
      quad([(s * w) / 2, (y1 + y2) / 2, 0], [0, 0, l], [(-s * w) / 2, (y2 - y1) / 2, 0], 0xffffff);
      facet([-w, y1, s * l], [w, y1, s * l], [0, y2, s * l], 0xffffff);
      quad([(s * (w + door)) / 2, (y0 + y1) / 2, l], [(w - door) / 2, 0, 0], [0, (y1 - y0) / 2, 0], 0xffffff);
    }
    quad([0, (y0 + y1) / 2, -l], [w, 0, 0], [0, (y1 - y0) / 2, 0], 0xffffff);
  } finally {
    K = oK;
  }
  ghGlass[0] = mesh(A);
  A = sa;
  return ghGlass[0];
}
function greenDraw(p, flat) {
  plainDraw(p);
  if (flat) return;
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.depthMask(false);
  draw(greenPanes());
  g.depthMask(true);
  g.disable(g.BLEND);
}
const PL = { w: 2.7, d: 0.72, h: 0.32 };
function buildPool() {
  withKit(() => {
    const { w, d, h } = PL,
      t = 0.1,
      gr = 0x17181b;
    MATR = 4;
    for (const s of [-1, 1]) {
      obox([0, h / 2 - 0.4, s * (d - t)], [w, 0, 0], [0, h / 2 + 0.4, 0], [0, 0, t], gr);
      obox([s * (w - t), h / 2 - 0.4, 0], [t, 0, 0], [0, h / 2 + 0.4, 0], [0, 0, d], gr);
    }
    MATR = 12;
    paintGrid([0, h - 0.035, 0], [1, 0, 0], [0, 0, -1], [0, 1, 0], w - t, d - t, (a, b) => [((a * 2 - 1) * (w - t) + 8) / 16, ((b * 2 - 1) * (d - t) + 8) / 16, 0], 2, 1);
    MATR = 4;
    for (const x of [-1.8, 0, 1.8])
      lathe(
        x,
        h - 0.04,
        0,
        [
          [0.075, 0],
          [0.05, 0.02],
          [0.034, 0.055],
          [0.026, 0.085],
          [0.002, 0.1],
        ],
        0xeef4f6,
        14,
      );
    MATR = 3;
    for (let i = 0; i < 22; i++) {
      const a = hashI(i, 3) * T,
        s = 0.018 + 0.012 * hashI(i, 4);
      quad(
        [(hashI(i, 1) * 2 - 1) * (w - 0.25), h - 0.031, (hashI(i, 2) * 2 - 1) * (d - 0.22)],
        [cos(a) * s, 0, sin(a) * s],
        [sin(a) * s * 0.7, 0, -cos(a) * s * 0.7],
        0xf8e9e6,
      );
    }
  });
}
const BLOOM = [
  [0xfdf6f2, 0xf6e4e2, 0xffffff],
  [0xf6b9c6, 0xfad3da, 0xeb9fb2],
  [0x6f9a4c, 0x88b05a, 0x557d3c],
  [0xd98a3a, 0xe8ad52, 0xb9602c],
];
function buildBlossom(m) {
  withKit(() => {
    const cs = BLOOM[m.c] || BLOOM[0],
      bark = 0x4c3b33;
    let id = 0;
    const grow = (p, d, len, r, k) => {
      const me = ++id,
        mid = v3add(p, d, len * 0.5).map((x, i) => x + (i === 1 ? 0 : (hashI(me, i + 1) - 0.5) * len * 0.22)),
        q = v3add(p, d, len);
      MATR = 9;
      // 가지는 이음매 없이 휘고, 밑동은 뿌리 쪽으로 벌어지며 옹이가 짐
      sweep(
        k > 3 ? [p, v3add(p, sub3(mid, p), 0.33), v3add(p, sub3(mid, p), 0.66), mid, v3add(mid, sub3(q, mid), 0.5), v3add(q, d, r * 0.4)] : [p, mid, v3add(q, d, r * 0.3)],
        t => r * lerp(1.02, 0.66, t) * (k === 5 ? 1 + 0.75 * Math.pow(Math.max(0, 1 - t * 2.6), 2) + 0.05 * sin(t * 23) : 1),
        bark,
        k > 3 ? 14 : k > 1 ? 7 : 5,
      );
      if (k < 3) {
        MATR = 13;
        const n = k ? 3 : 8;
        for (let i = 0; i < n; i++) {
          const a = hashI(me * 13 + i, 5) * T,
            z = hashI(me * 7 + i, 8) * 2 - 1,
            h = Math.sqrt(1 - z * z),
            R0 = (k ? 0.17 : 0.3) * Math.cbrt(hashI(me + i * 5, 14)),
            o = [q[0] + sin(a) * h * R0, q[1] + z * R0 * 0.8, q[2] + cos(a) * h * R0],
            up = norm3([sin(a) * h + 0.3 * d[0], z * 0.6 + 0.55, cos(a) * h + 0.3 * d[2]]),
            s1 = norm3(cross3(up, [0.3, 0.2, 1])),
            s2 = cross3(up, s1),
            s = 0.054 + 0.03 * hashI(me + i, 33);
          // 꽃 한 송이: 끝이 살짝 들린 꽃잎 다섯 장
          for (let j = 0; j < 5; j++) {
            const t = (j / 5) * T + a,
              e1 = v3add(s1.map(x => x * cos(t)), s2, sin(t)),
              e2 = v3add(s1.map(x => -x * sin(t)), s2, cos(t)),
              c1 = v3add(v3add(o, e1, s * 0.78), up, s * 0.2),
              col = cs[(me + i + (j & 1)) % 3],
              l = v3add(c1, e2, s * 0.44),
              r0 = v3add(c1, e2, -s * 0.44),
              tip = v3add(v3add(o, e1, s * 1.22), up, s * 0.42);
            facet(o, l, r0, mixHex(col, 0xe58aa0, m.c < 2 ? 0.22 : 0));
            facet(l, tip, r0, col);
          }
        }
      }
      if (!k) return;
      const n = k === 5 ? 4 : k > 2 ? 3 : 2,
        a0 = hashI(me, 77) * T;
      for (let i = 0; i < n; i++) {
        const a = a0 + ((i + (hashI(me, i + 30) - 0.5) * 0.5) * T) / n,
          sp = 0.5 + 0.35 * hashI(me, i + 50);
        grow(q, norm3([d[0] + sin(a) * sp, d[1] * 0.82 + 0.2, d[2] + cos(a) * sp]), len * (0.66 + 0.16 * hashI(me, i + 60)), r * 0.62, k - 1);
      }
    };
    grow([0, -0.15, 0], norm3([0.06, 1, 0.03]), 1.15, 0.1, 5);
  });
}
function buildPot(m) {
  withKit(() => {
    const cl = [0xb8633c, 0xe9e4da, 0x4a4d50][m.c] || 0xb8633c;
    // 받침 접시, 띠를 두른 화분, 흙
    MATR = 3;
    lathe(0, 0, 0, [[0.002, 0.002], [0.105, 0.002], [0.128, 0.018], [0.133, 0.019], [0.131, 0.024], [0.105, 0.01], [0.002, 0.009]], cl, 34);
    lathe(0, 0.008, 0, [[0.002, 0], [0.082, 0], [0.087, 0.005], [0.113, 0.148], [0.114, 0.152], [0.128, 0.155], [0.131, 0.16], [0.134, 0.192], [0.131, 0.198], [0.121, 0.198], [0.116, 0.19], [0.108, 0.166], [0.002, 0.164]], cl, 40);
    surface((a, b) => { const r = b * 0.11; return [sin(a) * r, 0.176 + 0.014 * (1 - b * b) + (noise(sin(a) * r * 60 + 5, cos(a) * r * 60 + 5) - 0.5) * 0.017 * (1 - b), cos(a) * r]; }, 26, 8, 0x3c2b20);
    for (let i = 0; i < 9; i++) {
      const a = hashI(i, 31) * T,
        r = 0.03 + 0.065 * hashI(i, 32),
        s = 0.004 + 0.005 * hashI(i, 33);
      ball(sin(a) * r, 0.188, cos(a) * r, s, s * 0.7, s, [0xd8d2c4, 0x8d8578, 0x5a4a3c][i % 3], 8);
    }
    // 줄기마다 마디에서 잎자루가 나와 큰 잎이 달림. 아래 잎일수록 크고 처짐
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * T + hashI(m.sd, i) * 0.9,
        lean = 0.05 + 0.1 * hashI(m.sd * 3, i + 1),
        h = 0.2 + 0.3 * hashI(m.sd * 5, i + 2),
        at = t => [sin(a0) * lean * t * t + sin(a0) * 0.025, 0.175 + h * t, cos(a0) * lean * t * t + cos(a0) * 0.025];
      MATR = 4;
      sweep([0, 0.25, 0.5, 0.75, 1].map(at), t => 0.0066 - 0.0036 * t, 0x55703f, 8);
      const n = 4 + Math.round(h * 8);
      for (let j = 0; j < n; j++) {
        const t = 0.32 + (0.68 * (j + 0.7)) / n,
          a = a0 + j * 2.4 + hashI(i, j) * 0.5,
          e = lerp(0.05, 1.05, Math.pow(t, 2.2)),
          p = at(t),
          d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)],
          pl = lerp(0.05, 0.018, t),
          q = v3add(v3add(p, d, pl), [0, 1, 0], 0.008),
          l = lerp(0.15, 0.085, t) * (0.85 + 0.3 * hashI(i + 4, j));
        MATR = 4;
        sweep([p, q], 0.0022, 0x6a8a4a, 5);
        blade(q, norm3(v3add(d, [0, -1, 0], 0.18)), l, l * 0.3, 0.32, [0x3f6d3a, 0x548546, 0x6a9a50][(i + j) % 3], 6, 0.28);
      }
    }
  });
}
const lineSolid = (x0, x1, z, r) => {
  const o = [],
    n = Math.max(1, Math.ceil(abs(x1 - x0) / (r * 1.1)));
  for (let i = 0; i <= n; i++) o.push([lerp(x0, x1, i / n), z, r]);
  return o;
};
const flipSolid = l => l.map(([a, b, r]) => [b, a, r]);
for (const d of [
  {
    id: 'bulbs',
    name: '전구 줄',
    cat: 'show',
    radius: 0.6,
    span: 1.6,
    height: 2.24,
    scale: [0.7, 1.8],
    wide: true,
    meta: { t: 0, ims: null },
    variant: m => String(m.t),
    build: buildBulbs,
    paint: bulbsDraw,
    solid: [
      [-BW, 0, 0.05],
      [BW, 0, 0.05],
    ],
    light: m => ({ at: [0, 1.2, 0.75], dir: false, warm: true, color: glowL(m), power: 3.2, flicker: false }),
    glow: () => STR.flatMap((_, k) => {
      const n = k ? 13 : 7;
      return Array.from({ length: n }, (_, i) => {
        const q = (i + 0.5) / n;
        return [lerp(-BW, BW, q), strY(k, q) - (k ? 0.034 : 0.1), 0, k ? 0.17 : 0.3, k ? 0.62 : 0.55];
      });
    }),
  },
  {
    id: 'pendant',
    name: '매달린 전구',
    cat: 'deco',
    frame: [1.5, 2.75],
    radius: 0.55,
    height: 2.7,
    scale: [0.6, 2],
    meta: { t: 0, k: 0 },
    build: buildPendant,
    solid: [],
    light: m => ({ at: [0, 1.75, 0], dir: false, warm: true, color: glowL(m), power: 2.1, flicker: false }),
    glow: m =>
      m.k === 1
        ? [[0, 1.77, 0, 0.62, 0.6]]
        : [
            [-0.36, 1.94, 0.05, 0.5, 0.6],
            [0.04, 2.2, -0.16, 0.5, 0.6],
            [0.37, 1.68, 0.1, 0.5, 0.6],
          ],
  },
  {
    id: 'lantern',
    name: '랜턴',
    cat: 'deco',
    radius: 0.14,
    height: 0.42,
    scale: [0.8, 2.6],
    small: true,
    meta: { c: 0 },
    build: buildLantern,
    paint: (p, flat) => {
      plainDraw(p);
      if (!flat) paneDraw('lantern', lanternGlass);
    },
    light: { at: [0, 0.2, 0], dir: false, warm: true, color: [1, 0.55, 0.22], power: 2.4, flicker: true },
    glow: () => [[0, 0.15, 0, 0.5, 0.95], [0, 0.15, 0, 0.17, 0.9]],
  },
  {
    id: 'lamp',
    name: '스탠드',
    cat: 'deco',
    radius: 0.17,
    height: 0.42,
    scale: [0.8, 2.6],
    small: true,
    meta: { w: 1 },
    build: buildLamp,
    light: { at: [0, 0.24, 0], dir: false, warm: true, color: [1, 0.66, 0.36], power: 2, flicker: false },
    glow: () => [[0, 0.3, 0, 0.42, 0.4]],
  },
  {
    id: 'table',
    name: '긴 테이블',
    cat: 'deco',
    radius: 0.95,
    span: 1.35,
    height: 0.8,
    scale: [0.8, 1.6],
    wide: true,
    top: TBL,
    meta: { w: 0, st: true },
    build: buildTable,
    solid: m => [...lineSolid(-1.1, 1.1, 0, 0.3), ...(m.st ? [-0.82, 0, 0.82].map(x => [x, 0.7, 0.14]) : [])],
  },
  {
    id: 'housewin',
    name: '집 모양 창',
    cat: 'deco',
    radius: 2.3,
    height: 3.15,
    scale: [0.8, 2.4],
    wide: true,
    hollow: true,
    meta: { c: 0 },
    build: buildHouseWin,
    paint: (p, flat) => {
      plainDraw(p);
      if (!flat)
        paneDraw('housewin', () => {
          const { ox, oy, ay } = HW;
          quad([0, oy / 2, 0], [ox - 0.05, 0, 0], [0, oy / 2, 0], 0xffffff);
          facet([-ox, oy, 0], [ox, oy, 0], [0, ay, 0], 0xffffff);
        });
    },
    solid: [...lineSolid(-HW.w, -0.6, 0, 0.2), ...lineSolid(0.6, HW.w, 0, 0.2)],
    light: { at: [0, 2.3, 1.9], dir: false, warm: true, color: [1, 0.68, 0.36], power: 1.3, flicker: false },
  },
  {
    id: 'greenhouse',
    name: '온실',
    cat: 'deco',
    radius: 3.4,
    height: 3.1,
    scale: [0.8, 2],
    wide: true,
    hollow: true,
    meta: { c: 0 },
    build: buildGreen,
    paint: greenDraw,
    solid: [
      ...lineSolid(-GH.w, GH.w, -GH.l + 0.2, 0.26),
      ...lineSolid(-GH.w, -GH.door - 0.1, GH.l, 0.16),
      ...lineSolid(GH.door + 0.1, GH.w, GH.l, 0.16),
      ...flipSolid(lineSolid(-GH.l, GH.l, -GH.w, 0.16)),
      ...flipSolid(lineSolid(-GH.l, GH.l, GH.w, 0.16)),
    ],
  },
  {
    id: 'pool',
    name: '물길',
    cat: 'deco',
    radius: 1.3,
    span: 2.6,
    height: 0.36,
    scale: [0.6, 1.8],
    wide: true,
    build: buildPool,
    clear: [PL.w - 0.04, PL.d - 0.02],
    solid: lineSolid(-PL.w + 0.6, PL.w - 0.6, 0, 0.66),
  },
  {
    id: 'blossom',
    name: '꽃나무',
    cat: 'deco',
    radius: 0.4,
    height: 3.6,
    scale: [0.5, 2],
    wide: true,
    meta: { c: 0 },
    build: buildBlossom,
    solid: [[0, 0, 0.14]],
  },
  {
    id: 'pot',
    name: '화분',
    cat: 'deco',
    radius: 0.15,
    height: 0.6,
    scale: [0.7, 3],
    small: true,
    meta: { c: 0, sd: 1 },
    build: buildPot,
  },
])
  registerProp(d);
PropTypes.get('radio').small = true;

// ---------- 고친 물건 판 ----------
{
  const sw = (key, cols) => ({ key, type: 'swatch', opts: cols.map((c, v) => ({ v, c })) }),
    turnOver = { type: 'act', icon: 'dice', label: '다른 모양', fn: p => Props.update(p, { meta: { k: p.meta.k ? 0 : 1 } }) },
    up = { type: 'act', icon: 'up', label: '올리기', join: true, fn: p => Props.update(p, { h: Math.min(8, p.h + 0.35) }) },
    down = { type: 'act', icon: 'down', label: '내리기', fn: p => Props.update(p, { h: Math.max(0, p.h - 0.35) }) },
    scatter = { type: 'act', icon: 'scatter', label: '흩뿌리기', fn: p => scatterProp(p) };
  Object.assign(PROP_UI, {
    bulbs: [
      {
        type: 'act',
        icon: 'pic',
        label: '사진 걸기',
        show: p => !p._live,
        fn: p => (imsOf(p).length < 6 ? easelPick(p) : toast('사진은 여섯 장까지 걸 수 있어요')),
      },
      {
        type: 'act',
        icon: 'mend',
        label: '한 장 떼기',
        show: p => !p._live && imsOf(p).length > 0,
        fn: p => {
          const l = imsOf(p).slice(0, -1);
          Props.update(p, { meta: { ims: l.length ? l : null } });
          buildChips();
        },
      },
      sw('t', GLOW),
    ],
    pendant: [turnOver, up, down, sw('t', GLOW)],
    lantern: [sw('c', LANT), scatter],
    lamp: [sw('w', WOODS)],
    table: [{ key: 'st', type: 'toggle', icon: 'person', label: '의자' }, sw('w', WOODS)],
    housewin: [sw('c', [0xf1ebe0, 0xd8c3a5, 0x9aa39a])],
    greenhouse: [sw('c', [0x1d2022, 0xe8e4da, 0x35503f])],
    pool: [],
    blossom: [sw('c', BLOOM.map(q => q[0])), scatter],
    pot: [reroll, sw('c', [0xb8633c, 0xe9e4da, 0x4a4d50]), scatter],
  });
}

// ---------- 테이블 위에 올리기 ----------
// 작은 물건 p가 (x,z)에 있을 때 그 아래의 윗면. 없으면 null
function topUnder(p, x, z) {
  if (!PropTypes.get(p.type).small) return null;
  for (const o of Props.list) {
    const t = PropTypes.get(o.type).top;
    if (!t || o === p) continue;
    const [lx, lz] = propToLocal(o, x, z);
    if (abs(lx) < t.hw && abs(lz) < t.hd) return { o, y: o.y + t.y * o.s };
  }
  return null;
}
function propToLocal(o, x, z) {
  const dx = x - o.x,
    dz = z - o.z,
    cs = cos(o.yaw),
    sn = sin(o.yaw);
  return [(cs * dx - sn * dz) / o.s, (sn * dx + cs * dz) / o.s];
}
// 끌어서 옮기기. 작은 것은 테이블 위로 올라가고, 나머지는 서로 겹치지 않게 비켜남
function moveProp(p, x, z) {
  if(isStruct(p)){
    const root=assemblyRoot(p);
    if(root!==p)return assemblyMoveRoot(p,x,z);
    Props.update(p,planSnap(p,x,z));assemblyCommit(p);return p;
  }
  const t = topUnder(p, x, z);
  if (t) return Props.update(p, { x, z, h: t.y - H(x, z) });
  if (PropTypes.get(p.type).small && p.h) p.h = 0;
  [x, z] = resolveOverlap(p, x, z);
  return Props.update(p, { x, z });
}
// 테이블을 옮기거나 돌리면 위에 있던 것도 같이. Props.update 가 앞뒤로 부름
function ridersOf(o) {
  return Props.list
    .filter(q => q !== o && q.h > 0.05 && PropTypes.get(q.type).small)
    .map(q => [q, topUnder(q, q.x, q.z)])
    .filter(([, t]) => t && t.o === o)
    .map(([q]) => ({ q, l: propToLocal(o, q.x, q.z), a: q.yaw - o.yaw }));
}
function ride(o, list) {
  const t = PropTypes.get(o.type).top,
    cs = cos(o.yaw),
    sn = sin(o.yaw);
  for (const { q, l, a } of list) {
    const x = o.x + (cs * l[0] + sn * l[1]) * o.s,
      z = o.z + (-sn * l[0] + cs * l[1]) * o.s;
    Props.update(q, { x, z, yaw: o.yaw + a, h: o.y + t.y * o.s - H(x, z) });
  }
}
Props.on((k, p) => {
  if (k !== 'trail') Trail.dirty = true;
});
