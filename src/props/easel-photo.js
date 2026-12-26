// 이젤에 건 사진을 붓질로 다시 그림
//   원본 사진은 기기 밖으로 안 나감. 저장·공유되는 건 다 그려진 그림(JPEG) 한 장
//   meta.img = 그림 이름, meta.ar = 가로/세로 비율 (캔버스 모양이 사진을 따라감)
const PIC_UNIT = 15,
  Pics = new Map(),
  PicTex = new Map(),
  EZ_SRC = new Map(),
  EZ_STYLES = [
    ['oil', '유화'],
    ['wash', '수채'],
  ];
const picId = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
function picPut(id, url) {
  Pics.set(id, url);
  try {
    localStorage.setItem('meadow-pic-' + id, url);
  } catch (_) {
    toast('이 기기에 자리가 없어서 그림은 이번만 보여요');
  }
  return netPic(id, url);
}
function picGet(id) {
  let u = Pics.get(id);
  if (!u) {
    try {
      u = localStorage.getItem('meadow-pic-' + id);
    } catch (_) {}
    if (u) Pics.set(id, u);
  }
  return u || netPicURL(id);
}
// 아무 데서도 안 쓰는 그림 치우기 (켤 때 한 번)
function picSweep() {
  if (WORLD.guest) return;
  const use = new Set(Props.list.flatMap(picsOf).concat(Home.cover || ''));
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith('meadow-pic-') && !use.has(k.slice(11))) localStorage.removeItem(k);
    }
  } catch (_) {}
}
function newTex() {
  const t = g.createTexture();
  g.activeTexture(g.TEXTURE0 + PIC_UNIT);
  g.bindTexture(g.TEXTURE_2D, t);
  for (const [a, b] of [
    [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR],
    [g.TEXTURE_MAG_FILTER, g.LINEAR],
    [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
    [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
  ])
    g.texParameteri(g.TEXTURE_2D, a, b);
  g.activeTexture(g.TEXTURE7);
  return t;
}
function texFill(t, src) {
  g.activeTexture(g.TEXTURE0 + PIC_UNIT);
  g.bindTexture(g.TEXTURE_2D, t);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, src);
  g.generateMipmap(g.TEXTURE_2D);
  g.activeTexture(g.TEXTURE7);
}
function picTex(id) {
  let q = PicTex.get(id);
  if (q) return q.ok ? q.t : null;
  q = { ok: false, t: null };
  PicTex.set(id, q);
  const u = picGet(id);
  if (!u) return null;
  const im = new Image();
  im.onload = () => {
    q.t = newTex();
    texFill(q.t, im);
    q.ok = true;
  };
  im.src = u;
  return null;
}
const EZ_AREA = 0.1824,
  ezSize = ar => {
    const w = Math.sqrt(EZ_AREA * (ar || 0.79));
    return [w, EZ_AREA / w];
  };
const ezQuads = new Map();
function ezQuad(ar) {
  const k = r3(ar || 0.79);
  let m = ezQuads.get(k);
  if (m) return m;
  const sa = A;
  A = [];
  withKit(() => {
    const { cc, rt, up, nr, cw, ch } = easelFrame(ar);
    MATR = 10;
    paintGrid(v3add(cc, nr, 0.0205), rt, up, nr, cw - 0.004, ch - 0.004, (a, b) => [a, 1 - b, 0], 1, 1);
  });
  m = mesh(A);
  A = sa;
  ezQuads.set(k, m);
  return m;
}
function easelFrame(ar) {
  const [cw, ch] = ezSize(ar),
    fz = y => 0.14 - 0.08 * y,
    ta = Math.atan(0.08),
    rt = [1, 0, 0],
    up = [0, cos(ta), -sin(ta)],
    nr = [0, sin(ta), cos(ta)];
  return { cw, ch, rt, up, nr, cc: v3add([0, 0.636, fz(0.636) + 0.055], up, ch) };
}
function easelDraw(p, flat) {
  g.uniform1f(u('rotY'), p.yaw);
  g.uniform1f(u('objS'), p.s);
  g.uniform3f(u('shift'), p.x, p.y + (p._sink || 0), p.z);
  draw(propLod(propMesh(p), p));
  if (flat || (!p.meta.img && !p._live)) return;
  const t = p._live ? p._live.t : picTex(p.meta.img);
  if (!t) return;
  g.activeTexture(g.TEXTURE0 + PIC_UNIT);
  g.bindTexture(g.TEXTURE_2D, t);
  g.activeTexture(g.TEXTURE7);
  draw(ezQuad(p.meta.ar));
}
// ---------- 붓질 ----------
const nap = () => new Promise(r => setTimeout(r, 0));
const seedR = a => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function softOf(src, W, H, f) {
  const k = document.createElement('canvas'),
    q = k.getContext('2d', { willReadFrequently: true });
  k.width = W;
  k.height = H;
  if (f <= 1.2) {
    q.drawImage(src, 0, 0, W, H);
    return q.getImageData(0, 0, W, H).data;
  }
  let w = W,
    h = H,
    cur = src;
  const s = document.createElement('canvas'),
    z = s.getContext('2d');
  while (f > 1.2) {
    const e = Math.min(2, f);
    f /= e;
    w = Math.max(2, Math.round(w / e));
    h = Math.max(2, Math.round(h / e));
    const n = document.createElement('canvas');
    n.width = w;
    n.height = h;
    const c0 = n.getContext('2d');
    c0.imageSmoothingQuality = 'high';
    c0.drawImage(cur, 0, 0, w, h);
    cur = n;
  }
  q.imageSmoothingQuality = 'high';
  q.drawImage(cur, 0, 0, W, H);
  return q.getImageData(0, 0, W, H).data;
}
// 유화: 굵은 붓으로 덩어리부터, 점점 가는 붓으로 어긋난 데만 덧칠. 붓은 밝기가 변하는 결을 따라 휘어짐
async function paintOil(src, out, step) {
  const W = out.width,
    H = out.height,
    o = out.getContext('2d', { willReadFrequently: true }),
    R = seedR(W * 7 + H);
  let tick = performance.now();
  const s0 = softOf(src, W, H, W / 3);
  o.fillStyle = `rgb(${(s0[0] * 0.8 + 30) | 0},${(s0[1] * 0.78 + 24) | 0},${(s0[2] * 0.72 + 18) | 0})`;
  o.fillRect(0, 0, W, H);
  o.lineCap = o.lineJoin = 'round';
  for (const [r, Tm] of [
    [34, 0],
    [17, 20],
    [8.5, 22],
    [4.2, 27],
    [2.1, 46],
  ]) {
    const ref = softOf(src, W, H, Math.max(1, r * 0.55)),
      cur = o.getImageData(0, 0, W, H).data,
      L = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) L[i] = ref[i * 4] * 0.3 + ref[i * 4 + 1] * 0.59 + ref[i * 4 + 2] * 0.11;
    const dif = (i, a, b) => abs(a[i] - b[i]) + abs(a[i + 1] - b[i + 1]) + abs(a[i + 2] - b[i + 2]),
      G = Math.max(2, Math.round(r * 1.05)),
      st = [],
      ss = Math.max(1, Math.floor(G / 4));
    for (let y = 0; y < H; y += G)
      for (let x = 0; x < W; x += G) {
        let e = 0,
          n = 0,
          mx = -1,
          bx = x,
          by = y;
        for (let j = y; j < Math.min(H, y + G); j += ss)
          for (let i = x; i < Math.min(W, x + G); i += ss) {
            const d = dif((j * W + i) * 4, ref, cur);
            e += d;
            n++;
            if (d > mx) {
              mx = d;
              bx = i;
              by = j;
            }
          }
        if (e / n > Tm || !Tm) st.push([bx + (R() - 0.5) * r * 0.6, by + (R() - 0.5) * r * 0.6]);
      }
    for (let i = st.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [st[i], st[j]] = [st[j], st[i]];
    }
    const at = (x, y) => clamp(Math.round(y), 1, H - 2) * W + clamp(Math.round(x), 1, W - 2),
      len = r > 10 ? 5 : r > 5 ? 9 : r > 3 ? 9 : 7;
    for (const [x0, y0] of st) {
      let x = x0,
        y = y0,
        px = 0,
        py = 0;
      const c0 = at(x, y) * 4,
        C = [ref[c0], ref[c0 + 1], ref[c0 + 2]],
        P = [[x, y]];
      for (let k = 0; k < len; k++) {
        const i = at(x, y);
        if (k > 2 && dif(i * 4, ref, cur) < abs(ref[i * 4] - C[0]) + abs(ref[i * 4 + 1] - C[1]) + abs(ref[i * 4 + 2] - C[2]))
          break;
        const gx = L[i + 1] - L[i - 1],
          gy = L[i + W] - L[i - W],
          m = hypot(gx, gy);
        let nx, ny;
        if (m < 1.4) {
          const a = noise(x * 0.006 + r, y * 0.006) * 7;
          nx = k ? px : cos(a);
          ny = k ? py : sin(a);
        } else {
          nx = -gy / m;
          ny = gx / m;
        }
        if (nx * px + ny * py < 0) {
          nx = -nx;
          ny = -ny;
        }
        nx = lerp(px, nx, k ? 0.6 : 1);
        ny = lerp(py, ny, k ? 0.6 : 1);
        const l = hypot(nx, ny) || 1;
        px = nx / l;
        py = ny / l;
        x += px * r * 1.05;
        y += py * r * 1.05;
        P.push([x, y]);
      }
      const j = (R() - 0.5) * (r > 5 ? 20 : 12),
        jc = () => (R() - 0.5) * 9,
        q = C.map(v => clamp((v - 128) * 1.06 + 128 + j + jc(), 0, 255) | 0),
        path = (dx1, dy1) => {
          o.beginPath();
          o.moveTo(P[0][0] + dx1, P[0][1] + dy1);
          for (let k = 1; k < P.length - 1; k++)
            o.quadraticCurveTo(
              P[k][0] + dx1,
              P[k][1] + dy1,
              (P[k][0] + P[k + 1][0]) / 2 + dx1,
              (P[k][1] + P[k + 1][1]) / 2 + dy1,
            );
          const e = P[P.length - 1];
          o.lineTo(e[0] + dx1, e[1] + dy1);
          o.stroke();
        };
      o.globalAlpha = r > 20 ? 0.95 : 0.9;
      o.lineWidth = r * 1.9;
      o.strokeStyle = `rgb(${q})`;
      path(0, 0);
      if (r > 3) {
        const n = Math.min(6, 2 + Math.round(r * 0.4)),
          e = P[P.length - 1],
          dx1 = e[0] - P[0][0],
          dy1 = e[1] - P[0][1],
          l = hypot(dx1, dy1) || 1;
        for (let b = 0; b < n; b++) {
          const f = ((b + 0.5) / n - 0.5) * 1.7 * r + (R() - 0.5) * r * 0.2,
            s = (R() - 0.5) * 34;
          o.globalAlpha = 0.34;
          o.lineWidth = Math.max(0.7, r * 0.2);
          o.strokeStyle = `rgb(${q.map(v => clamp(v + s, 0, 255) | 0)})`;
          path((-dy1 / l) * f, (dx1 / l) * f);
        }
      }
      if (performance.now() - tick > 14) {
        step(out);
        await nap();
        tick = performance.now();
      }
    }
  }
  o.globalAlpha = 1;
  relief(o, W, H, 0.42, 5);
}
// 물감 두께: 밝기 결을 높이로 보고 왼쪽 위에서 빛을 줌 + 캔버스 올
function relief(o, W, H, k, wv) {
  const im = o.getImageData(0, 0, W, H),
    d = im.data,
    L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) L[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x,
        e =
          clamp((L[i - W - 1] - L[i + W + 1]) * -k, -15, 15) +
          (((x >> 1) + (y >> 1)) % 2 ? wv : -wv) * 0.5 +
          (hashI(x, y) - 0.5) * 5;
      for (let c0 = 0; c0 < 3; c0++) d[i * 4 + c0] = clamp(d[i * 4 + c0] + e, 0, 255);
    }
  o.putImageData(im, 0, 0);
}
// 수채: 번진 덩어리(가장자리는 남김) + 물 자국 테두리 + 종이 결, 끝은 종이가 드러남
async function paintWash(src, out, step) {
  const W = out.width,
    H = out.height,
    o = out.getContext('2d', { willReadFrequently: true }),
    N = W * H;
  let S = softOf(src, W, H, 1.5);
  for (const r of [5, 3]) {
    const I = new Float64Array((W + 1) * (H + 1) * 4);
    for (let y = 0; y < H; y++) {
      const row = [0, 0, 0, 0];
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4,
          l = S[i] * 0.3 + S[i + 1] * 0.59 + S[i + 2] * 0.11;
        row[0] += S[i];
        row[1] += S[i + 1];
        row[2] += S[i + 2];
        row[3] += l * l;
        for (let c0 = 0; c0 < 4; c0++) I[((y + 1) * (W + 1) + x + 1) * 4 + c0] = I[(y * (W + 1) + x + 1) * 4 + c0] + row[c0];
      }
    }
    const D = new Uint8ClampedArray(N * 4),
      B = (x0, y0, x1, y1, c0) => {
        x0 = Math.max(0, x0);
        y0 = Math.max(0, y0);
        x1 = Math.min(W, x1);
        y1 = Math.min(H, y1);
        return (
          (I[(y1 * (W + 1) + x1) * 4 + c0] -
            I[(y0 * (W + 1) + x1) * 4 + c0] -
            I[(y1 * (W + 1) + x0) * 4 + c0] +
            I[(y0 * (W + 1) + x0) * 4 + c0]) /
          ((x1 - x0) * (y1 - y0))
        );
      };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let bv = 1e9,
          m = null;
        for (const [a, b] of [
          [-r, -r],
          [0, -r],
          [-r, 0],
          [0, 0],
        ]) {
          const q = [x + a, y + b, x + a + r + 1, y + b + r + 1],
            p = [B(...q, 0), B(...q, 1), B(...q, 2)],
            l = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11,
            v0 = B(...q, 3) - l * l;
          if (v0 < bv) {
            bv = v0;
            m = p;
          }
        }
        const i = (y * W + x) * 4;
        D[i] = m[0];
        D[i + 1] = m[1];
        D[i + 2] = m[2];
        D[i + 3] = 255;
      }
    S = D;
    const im = new ImageData(new Uint8ClampedArray(S), W, H);
    o.putImageData(im, 0, 0);
    step(out);
    await nap();
  }
  const soft = softOf(out, W, H, 7),
    im = o.createImageData(W, H),
    d = im.data;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4,
        ed = clamp((soft[i] - S[i] + (soft[i + 1] - S[i + 1]) + (soft[i + 2] - S[i + 2])) / 110, 0, 1),
        w1 = 0.8 + 0.34 * noise(x * 0.013, y * 0.013) + 0.1 * noise(x * 0.05 + 9, y * 0.05),
        pg = noise(x * 0.45, y * 0.45) * 0.6 + hashI(x, y) * 0.4,
        b = Math.min(x, W - x, y, H - y) + 26 * (noise(x * 0.03 + 5, y * 0.03) - 0.5) + 9 * (noise(x * 0.16, y * 0.16) - 0.5),
        m = smooth(7, 16, b);
      for (let c0 = 0; c0 < 3; c0++) {
        let v0 = S[i + c0] / 255;
        v0 = 1 - (1 - Math.pow(v0, 0.82)) * w1 * 1.02;
        v0 *= 1 - 0.34 * ed;
        v0 -= 0.075 * (pg - 0.4) * (1.15 - v0);
        const pp = [0.968, 0.955, 0.925][c0] - 0.03 * (pg - 0.4);
        d[i + c0] = 255 * lerp(pp, Math.min(pp, v0), m);
      }
      d[i + 3] = 255;
    }
  o.putImageData(im, 0, 0);
  step(out);
}
// ---------- 사진 걸기 ----------
const picIn = document.getElementById('picIn');
let picFor = null;
function easelPick(p) {
  picFor = p;
  picIn.value = '';
  picIn.click();
}
picIn.onchange = () => {
  const f = picIn.files && picIn.files[0],
    p = picFor;
  if (!f || !p) return;
  const im = new Image(),
    url = URL.createObjectURL(f);
  im.onload = () => {
    URL.revokeObjectURL(url);
    if (p.type === 'bulbs') hangPhoto(p, im);
    else if (p.type === 'mural') muralPaint(p, im);
    else easelPaint(p, im, EZ_SRC.get(p.uid)?.style || 'oil');
  };
  im.onerror = () => {
    URL.revokeObjectURL(url);
    toast('이 사진은 열 수가 없어요. 다른 사진으로 해 주세요');
  };
  im.src = url;
};
async function easelPaint(p, im, style) {
  if (p._live) return;
  const iw = im.naturalWidth || im.width,
    ih = im.naturalHeight || im.height,
    ar = clamp(iw / ih, 0.6, 1.65);
  let w = Math.sqrt(3.1e5 * ar);
  const W = Math.round(w),
    H = Math.round(w / ar),
    src = document.createElement('canvas');
  src.width = W;
  src.height = H;
  const k = Math.max(W / iw, H / ih),
    q = src.getContext('2d');
  q.imageSmoothingQuality = 'high';
  q.fillStyle = '#fff';
  q.fillRect(0, 0, W, H);
  q.drawImage(im, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k);
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const oq = out.getContext('2d', { willReadFrequently: true });
  oq.fillStyle = '#f3efe6';
  oq.fillRect(0, 0, W, H);
  EZ_SRC.set(p.uid, { im: src, style });
  Hist.commit();
  Props.update(p, { meta: { ar: r3(ar) } });
  const live = (p._live = { t: newTex(), at: 0 });
  texFill(live.t, out);
  if (Edit.sel === p) buildChips();
  const step = () => {
    const t = performance.now();
    if (t - live.at > 90) {
      live.at = t;
      texFill(live.t, out);
      lastInput = t;
    }
  };
  try {
    await (style === 'wash' ? paintWash : paintOil)(src, out, step);
    const id = picId(),
      url = out.toDataURL('image/jpeg', 0.8);
    texFill(live.t, out);
    PicTex.set(id, { ok: true, t: live.t });
    picPut(id, url);
    p._live = null;
    if (Props.list.includes(p)) {
      Props.update(p, { meta: { img: id, ar: r3(ar) } });
      Hist.commit();
    }
  } catch (e) {
    console.error(e);
    p._live = null;
    toast('그림으로 바꾸다가 막혔어요');
  }
  if (Edit.sel === p) buildChips();
}
