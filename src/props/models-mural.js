// 그림 벽. 사진이나 그림을 흰 벽에 직접 그린 것처럼 물들임
//   저장하는 것은 흰 바탕의 그림 한 장(JPEG). 벽 색과 회벽 결은 각자 기기에서 곱함
//   곱하기라서 바탕이 흰 그림은 바탕 없이 그림만 벽에 남음
const MU = { w: 1.5, h: 1.2, W: 940, H: 752 },
  MU_C = [0xf2eee4, 0xd9cdbb, 0xb9c4c0, 0xc98f78],
  muralTexs = new Map();
let muralQuadM = null;
function buildMural(m) {
  withKit(() => {
    const c0 = MU_C[m.c] || MU_C[0];
    MATR = 3;
    obox([0, MU.h, -0.071], [MU.w, 0, 0], [0, MU.h, 0], [0, 0, 0.07], c0);
    obox([0, -0.3, -0.071], [MU.w, 0, 0], [0, 0.32, 0], [0, 0, 0.07], mixHex(c0, 0x4a463c, 0.25));
    obox([0, MU.h * 2 + 0.03, -0.071], [MU.w + 0.035, 0, 0], [0, 0.032, 0], [0, 0, 0.105], mixHex(c0, 0xffffff, 0.25));
  });
}
// 회벽 바탕 × 그림. 그림이 아직 안 왔으면 바탕만
function muralTex(p) {
  const id = p.meta.img || '',
    key = (p.meta.c || 0) + '|' + id;
  let q = muralTexs.get(key);
  if (q) return q.t;
  muralTexs.set(key, (q = { t: newTex() }));
  const k = document.createElement('canvas'),
    z = k.getContext('2d');
  k.width = MU.W;
  k.height = MU.H;
  const paint = im => {
    z.globalCompositeOperation = 'source-over';
    z.globalAlpha = 1;
    z.fillStyle = hex(MU_C[p.meta.c] || MU_C[0]);
    z.fillRect(0, 0, MU.W, MU.H);
    if (im) {
      z.globalCompositeOperation = 'multiply';
      z.drawImage(im, 0, 0, MU.W, MU.H);
      z.globalCompositeOperation = 'source-over';
    }
    // 흙손 자국: 그림 위로도 이어져서 벽에 스민 것처럼 보임
    const R0 = SRNG(77);
    for (let i = 0; i < 240; i++) {
      z.globalAlpha = 0.008 + R0() * 0.014;
      z.fillStyle = R0() < 0.5 ? '#fff' : '#5a5245';
      z.save();
      z.translate(R0() * MU.W, R0() * MU.H);
      z.rotate((R0() - 0.5) * 1.1);
      z.beginPath();
      z.ellipse(0, 0, 30 + R0() * 90, 5 + R0() * 16, 0, 0, 6.3);
      z.fill();
      z.restore();
    }
    z.globalAlpha = 1;
    texFill(q.t, k);
  };
  paint(null);
  if (id) {
    const im = new Image();
    im.onload = () => paint(im);
    im.src = picGet(id) || '';
  }
  return q.t;
}
function muralDraw(p, flat) {
  plainDraw(p);
  if (flat) return;
  if (!muralQuadM) {
    const sa = A;
    A = [];
    withKit(() => {
      MATR = 10;
      paintGrid([0, MU.h, 0.0015], [1, 0, 0], [0, 1, 0], [0, 0, 1], MU.w, MU.h, (a, b) => [a, 1 - b, 0], 1, 1);
    });
    muralQuadM = mesh(A);
    A = sa;
  }
  g.activeTexture(g.TEXTURE0 + PIC_UNIT);
  g.bindTexture(g.TEXTURE_2D, p._live ? p._live.t : muralTex(p));
  g.activeTexture(g.TEXTURE7);
  draw(muralQuadM);
}
async function muralPaint(p, im) {
  if (p._live) return;
  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
    iw = im.naturalWidth || im.width,
    ih = im.naturalHeight || im.height,
    k = Math.min((MU.W * 0.86) / iw, (MU.H * 0.9) / ih),
    w = Math.round(iw * k),
    h = Math.round(ih * k),
    src = mk(w, h),
    art = mk(w, h),
    out = mk(MU.W, MU.H),
    s = src.getContext('2d'),
    a = art.getContext('2d', { willReadFrequently: true }),
    o = out.getContext('2d');
  for (const [q, c0] of [
    [s, src],
    [a, art],
    [o, out],
  ]) {
    q.imageSmoothingQuality = 'high';
    q.fillStyle = '#fff';
    q.fillRect(0, 0, c0.width, c0.height);
  }
  s.drawImage(im, 0, 0, w, h);
  p._live = { t: newTex() };
  texFill(p._live.t, out);
  if (Edit.sel === p) buildChips();
  // 가장자리는 붓이 마르며 끊기듯 벽으로 스밈
  const wall = () => {
    const d = a.getImageData(0, 0, w, h),
      q = d.data,
      e0 = Math.min(w, h) * 0.075;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const e = Math.min(x, y, w - 1 - x, h - 1 - y) / e0;
        let v = 0.95;
        if (e < 1.6) v *= smooth(0.12, 0.5, e * 0.62 + (noise(x * 0.035, y * 0.035) - 0.5) * 0.5 + (noise(x * 0.21, y * 0.05) - 0.5) * 0.34);
        const i = (y * w + x) * 4;
        for (let j = 0; j < 3; j++) q[i + j] = 255 - (255 - q[i + j]) * v;
      }
    const t = mk(w, h);
    t.getContext('2d').putImageData(d, 0, 0);
    o.drawImage(t, Math.round((MU.W - w) / 2), Math.round((MU.H - h) * 0.55));
  };
  let at = 0;
  try {
    await paintOil(src, art, () => {
      if (performance.now() - at < 260) return;
      at = performance.now();
      wall();
      texFill(p._live.t, out);
    });
    wall();
    const id = picId();
    picPut(id, out.toDataURL('image/jpeg', 0.8));
    if (Props.list.includes(p)) {
      Hist.commit();
      Props.update(p, { meta: { img: id } });
      Hist.commit();
    }
  } catch (e) {
    console.error(e);
    toast('벽에 그리지 못했어요');
  }
  g.deleteTexture(p._live.t);
  p._live = null;
  if (Edit.sel === p) buildChips();
}
registerProp({
  id: 'mural',
  name: '그림 벽',
  cat: 'show',
  radius: 0.75,
  span: 1.55,
  height: MU.h * 2,
  scale: [0.6, 1.8],
  wide: true,
  build: buildMural,
  paint: muralDraw,
  solid: lineSolid(-MU.w, MU.w, 0, 0.12),
});
PROP_UI.mural = [
  { type: 'act', icon: 'pic', label: '사진 그리기', show: p => !p._live, fn: p => easelPick(p) },
  { type: 'act', icon: 'dice', label: '그리는 중...', show: p => !!p._live, fn() {} },
  {
    type: 'act',
    icon: 'mend',
    label: '비우기',
    show: p => !p._live && !!p.meta.img,
    fn: p => {
      Props.update(p, { meta: { img: '' } });
      buildChips();
    },
  },
  { key: 'c', type: 'swatch', opts: MU_C.map((c, v) => ({ v, c })) },
];
