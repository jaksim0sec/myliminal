// 얼굴에 그림 그리기. 평평한 캔버스 한 장을 머리 앞면에 둥글게 펴서 입힘
//   도구를 늘리려면 FACE_TOOLS에 한 줄 추가. 저장: 'meadow-face-v1' (이미지 한 장)
const FN = 768,
  FACE_SPAN = 1.35,
  FACE_UNIT = 14;
const faceCv = document.createElement('canvas');
faceCv.width = faceCv.height = FN;
const fx = faceCv.getContext('2d', { willReadFrequently: true }),
  dabCv = document.createElement('canvas');
dabCv.width = dabCv.height = 256;
const dx2 = dabCv.getContext('2d', { willReadFrequently: true });
const FACE_TOOLS = [
  ['marker', '마커'],
  ['crayon', '크레파스'],
  ['pencil', '색연필'],
  ['water', '수채'],
  ['powder', '파우더'],
  ['smudge', '번지기'],
  ['eraser', '지우개'],
];
const Face = {
  tool: 'crayon',
  col: 0x33383f,
  size: 0.42,
  mirror: false,
  used: false,
  dirty: false,
  undo: [],
  st: null,
  saveT: 0,
};
const grain = (n, f, lo, hi) => {
  const k = document.createElement('canvas');
  k.width = k.height = n;
  const q = k.getContext('2d'),
    im = q.createImageData(n, n),
    W = (x, y, p) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        a = x - i,
        b = y - j,
        s = a * a * (3 - 2 * a),
        t = b * b * (3 - 2 * b),
        h = (u1, v1) => hashI((((u1 % p) + p) % p) + p * 7, (((v1 % p) + p) % p) + 3);
      return lerp(lerp(h(i, j), h(i + 1, j), s), lerp(h(i, j + 1), h(i + 1, j + 1), s), t);
    };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = W((x / n) * f, (y / n) * f, f) * 0.55 + W((x / n) * f * 2, (y / n) * f * 2, f * 2) * 0.45;
      im.data[(y * n + x) * 4 + 3] = 255 * smooth(lo, hi, v);
    }
  q.putImageData(im, 0, 0);
  return dx2.createPattern(k, 'repeat');
};
let gCrayon = null,
  gPencil = null;
const css = (c, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
function faceTex() {
  if (!Face.tex) {
    Face.tex = g.createTexture();
    g.activeTexture(g.TEXTURE0 + FACE_UNIT);
    g.bindTexture(g.TEXTURE_2D, Face.tex);
    for (const [a, b] of [
      [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR],
      [g.TEXTURE_MAG_FILTER, g.LINEAR],
      [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
      [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
    ])
      g.texParameteri(g.TEXTURE_2D, a, b);
    Face.dirty = true;
  }
  if (!Face.dirty) return;
  Face.dirty = false;
  g.activeTexture(g.TEXTURE0 + FACE_UNIT);
  g.bindTexture(g.TEXTURE_2D, Face.tex);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, faceCv);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  g.generateMipmap(g.TEXTURE_2D);
  g.activeTexture(g.TEXTURE7);
}
function faceFrame(dt) {
  if (costume) costume.setEnv({ faceOn: Face.used ? 1 : 0 });
  if (Face.used) faceTex();
  if (Face.saveT > 0 && (Face.saveT -= dt) <= 0) faceSave();
}
function faceSave() {
  Face.saveT = 0;
  if (WORLD.preview) return;
  jset(FACE_NEW, 1);
  netDirty();
  try {
    if (Face.used) localStorage.setItem('meadow-face-v1', faceCv.toDataURL('image/webp', 0.86));
    else localStorage.removeItem('meadow-face-v1');
  } catch (_) {}
}
function faceBoot() {
  let s = null;
  try {
    s = localStorage.getItem('meadow-face-v1');
  } catch (_) {}
  if (!s || !s.startsWith('data:image/')) return;
  const im = new Image();
  im.onload = () => {
    fx.drawImage(im, 0, 0, FN, FN);
    Face.used = Face.dirty = true;
  };
  im.src = s;
}
const faceSnap = () => {
  const k = document.createElement('canvas');
  k.width = k.height = FN;
  k.getContext('2d').drawImage(faceCv, 0, 0);
  k.used = Face.used;
  return k;
};
function facePut(k) {
  fx.globalCompositeOperation = 'copy';
  fx.drawImage(k, 0, 0);
  fx.globalCompositeOperation = 'source-over';
  Face.used = k.used;
  Face.dirty = true;
  Face.saveT = 0.6;
}
function facePush() {
  Face.undo.push(faceSnap());
  if (Face.undo.length > 14) Face.undo.shift();
}
function faceUndo() {
  const k = Face.undo.pop();
  if (k) facePut(k);
  meUI();
}
function faceClear() {
  if (!Face.used) return;
  facePush();
  fx.clearRect(0, 0, FN, FN);
  Face.used = false;
  Face.saveT = 0.1;
  const k = Face.undo[Face.undo.length - 1];
  meUI();
  return k;
}
// 화면 좌표 → 얼굴 캔버스 좌표
function faceAt(px, py) {
  const r = c.getBoundingClientRect(),
    q =
      costume &&
      costume.pick(((((px - r.left) / r.width) * 2 - 1) * r.width) / r.height / FOC, (1 - ((py - r.top) / r.height) * 2) / FOC);
  if (!q) return null;
  const d = Math.acos(clamp(q[2], -1, 1)),
    l = hypot(q[0], q[1]) || 1,
    k = (d / FACE_SPAN) * 0.5;
  if (d > FACE_SPAN * 0.96) return null;
  return [FN * (0.5 + (q[0] / l) * k), FN * (0.5 - (q[1] / l) * k)];
}
const faceR = pr => lerp(4, 58, Math.pow(Face.size, 1.4)) * (pr ? 0.45 + pr : 1);
// 붓 자국 하나
function faceDab(x, y, r, px, py) {
  const t = Face.tool,
    s = Math.ceil(r * 2.6) + 4,
    h = s / 2,
    X0 = Math.round(x - h),
    Y0 = Math.round(y - h),
    q = dx2;
  if (t === 'smudge') {
    // 바로 앞 자리의 색을 집어 와 살짝 문댐
    q.globalCompositeOperation = 'copy';
    q.drawImage(faceCv, Math.round(px - h), Math.round(py - h), s, s, 0, 0, s, s);
    q.globalCompositeOperation = 'destination-in';
    const m = q.createRadialGradient(h, h, 0, h, h, r * 1.15);
    m.addColorStop(0, '#000c');
    m.addColorStop(0.55, '#0009');
    m.addColorStop(1, '#0000');
    q.fillStyle = m;
    q.fillRect(0, 0, 256, 256);
    // 원래 자리를 조금 덜어내고 얹어야 색이 쌓이지 않고 끌려감
    fx.globalCompositeOperation = 'destination-out';
    const m2 = fx.createRadialGradient(x, y, 0, x, y, r * 1.15);
    m2.addColorStop(0, '#0007');
    m2.addColorStop(0.55, '#0004');
    m2.addColorStop(1, '#0000');
    fx.fillStyle = m2;
    fx.fillRect(X0, Y0, s, s);
    fx.globalCompositeOperation = 'source-over';
    fx.globalAlpha = 0.62;
    fx.drawImage(dabCv, 0, 0, s, s, X0, Y0, s, s);
    fx.globalAlpha = 1;
    return;
  }
  q.globalCompositeOperation = 'copy';
  let a = 1;
  const G = (stops, R) => {
    const m = q.createRadialGradient(h, h, 0, h, h, R);
    for (const [p, v] of stops) m.addColorStop(p, css(Face.col, v));
    q.fillStyle = m;
    q.fillRect(0, 0, 256, 256);
  };
  if (t === 'crayon') {
    G(
      [
        [0, 0.95],
        [0.7, 0.85],
        [1, 0],
      ],
      r,
    );
    a = 0.62;
  }
  if (t === 'pencil') {
    G(
      [
        [0, 1],
        [0.5, 0.8],
        [1, 0],
      ],
      r * 0.5,
    );
    a = 0.55;
  }
  if (t === 'water') {
    G(
      [
        [0, 0.55],
        [0.62, 0.6],
        [0.84, 1],
        [0.96, 0.35],
        [1, 0],
      ],
      r * 1.2,
    );
    a = 0.095;
  }
  if (t === 'powder') {
    G(
      [
        [0, 1],
        [0.4, 0.6],
        [1, 0],
      ],
      r * 1.28,
    );
    a = 0.085;
  }
  const gr =
    t === 'crayon' ? (gCrayon ??= grain(256, 72, 0.4, 0.6)) : t === 'pencil' ? (gPencil ??= grain(256, 120, 0.36, 0.62)) : null;
  if (gr) {
    q.globalCompositeOperation = 'destination-in';
    q.save();
    q.translate(-(((X0 % 256) + 256) % 256), -(((Y0 % 256) + 256) % 256));
    q.fillStyle = gr;
    q.fillRect(0, 0, 512, 512);
    q.restore();
  }
  fx.globalAlpha = a;
  fx.drawImage(dabCv, 0, 0, s, s, X0, Y0, s, s);
  fx.globalAlpha = 1;
}
function faceLine(a, b, r) {
  const t = Face.tool,
    d = hypot(b[0] - a[0], b[1] - a[1]);
  if (t === 'marker' || t === 'eraser') {
    fx.globalCompositeOperation = t === 'eraser' ? 'destination-out' : 'source-over';
    fx.lineCap = 'round';
    fx.strokeStyle = css(Face.col);
    for (const [w, al] of t === 'eraser'
      ? [
          [2.2, 0.35],
          [1.7, 1],
        ]
      : [[1.7, 1]]) {
      fx.globalAlpha = al;
      fx.lineWidth = r * w;
      fx.beginPath();
      fx.moveTo(...a);
      fx.lineTo(b[0] + 0.01, b[1]);
      fx.stroke();
    }
    fx.globalAlpha = 1;
    fx.globalCompositeOperation = 'source-over';
    return b;
  }
  const st = Math.max(1, r * ({ pencil: 0.14, smudge: 0.16, water: 0.2 }[t] || 0.24)),
    n = Math.floor(d / st);
  if (!n) return a;
  let p = a;
  for (let i = 1; i <= n; i++) {
    const q = [lerp(a[0], b[0], (i * st) / d), lerp(a[1], b[1], (i * st) / d)];
    faceDab(q[0], q[1], r, p[0], p[1]);
    p = q;
  }
  return p;
}
const flip = p => [FN - p[0], p[1]];
function faceStroke(p, pr) {
  const s = Face.st;
  if (!s) return;
  if (!p) {
    s.p = s.m = null;
    return;
  }
  const r = faceR(pr);
  if (!s.p) {
    s.p = s.m = p;
    if (Face.tool !== 'smudge')
      for (const q of Face.mirror ? [p, flip(p)] : [p]) {
        if (Face.tool === 'marker' || Face.tool === 'eraser') faceLine(q, q, r);
        else
          for (let i = 0; i < (Face.tool === 'crayon' || Face.tool === 'pencil' ? 2 : 1); i++) faceDab(q[0], q[1], r, q[0], q[1]);
      }
  } else {
    s.m = [lerp(s.m[0], p[0], 0.7), lerp(s.m[1], p[1], 0.7)];
    const a = s.p;
    s.p = faceLine(a, s.m, r);
    if (Face.mirror) faceLine(flip(a), flip(s.m), r);
  }
  if (Face.tool !== 'eraser' && Face.tool !== 'smudge') Face.used = true;
  Face.dirty = true;
}
// ---------- 입력: 얼굴 탭이 열려 있고 머리 위에서 시작한 손가락만 그림. 두 번째 손가락이 오면 그림을 물리고 화면 조작 ----------
const faceOn = () => panelOpen && Me.tab === 'face';
function faceDown(e) {
  if (!faceOn()) return false;
  const inks = [...contacts.values()].filter(v => v.ink);
  if (inks.length) {
    if (Face.st) {
      facePut(Face.undo.pop());
      Face.st = null;
    }
    for (const v of inks) v.ink = false;
    return false;
  }
  if (e.button || contacts.size) return false;
  const p = faceAt(e.clientX, e.clientY);
  if (!p) return false;
  facePush();
  Face.st = { p: null, m: null };
  contacts.set(e.pointerId, {
    ink: true,
    x: e.clientX,
    y: e.clientY,
    sx: e.clientX,
    sy: e.clientY,
    touch: e.pointerType === 'touch',
  });
  try {
    c.setPointerCapture(e.pointerId);
  } catch (_) {}
  faceStroke(p, e.pointerType === 'pen' ? e.pressure : 0);
  return true;
}
function faceMove(a, e) {
  for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])
    faceStroke(faceAt(q.clientX, q.clientY), e.pointerType === 'pen' ? e.pressure : 0);
  a.x = e.clientX;
  a.y = e.clientY;
}
function faceUp() {
  Face.st = null;
  Face.saveT = 0.7;
  Face.hold = true;
  meUI();
  Face.hold = false;
} // 손을 떼도 카메라는 그대로

const ME_PIC = {
  m0: asset('spirit/head-0.webp'),
  m1: asset('spirit/head-1.webp'),
  m2: asset('spirit/head-2.webp'),
  m3: asset('spirit/head-3.webp'),
  m4: asset('spirit/head-4.webp'),
  m5: asset('spirit/head-5.webp'),
  m6: asset('spirit/head-6.webp'),
  m7: asset('spirit/head-7.webp'),
  m8: asset('spirit/head-8.webp'),
  none: asset('spirit/hat-none.webp'),
  'baker-boy-cap': asset('spirit/hat-baker-boy-cap.webp'),
  beanie: asset('spirit/hat-beanie.webp'),
  'fashion-cap': asset('spirit/hat-fashion-cap.webp'),
  headphones: asset('spirit/hat-headphones.webp'),
};
