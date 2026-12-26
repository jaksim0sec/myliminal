// 길 브러시 (바닥을 문지르면 풀이 눌리고 흙길이 남)
//   저장: {id:'path', x, y, s 반폭, m:{pts:[[x,z],...] 중심 기준, e:1 지우개}} — 그은 순서대로 쌓음
//   그림: 꾸미는 구역을 덮는 11cm 격자 마스크 한 장. 땅 색·풀 높이·벽 반사가 이 한 장을 같이 읽음 (타일 재생성 없음)
const TN = 512,
  TX = -28,
  TZ = -40,
  TSZ = 56,
  TCELL = TSZ / TN,
  trailBuf = new Uint8Array(TN * TN),
  trailUp2 = new Uint8Array(TN * TN * 2), // 올리는 것: 길 · 소품에 눌린 풀
  trailTex = g.createTexture();
g.activeTexture(g.TEXTURE13);
g.bindTexture(g.TEXTURE_2D, trailTex);
g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
g.texImage2D(g.TEXTURE_2D, 0, g.RG8, TN, TN, 0, g.RG, g.UNSIGNED_BYTE, trailUp2);
g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
for (const [a, b] of [
  [g.TEXTURE_MIN_FILTER, g.LINEAR],
  [g.TEXTURE_MAG_FILTER, g.LINEAR],
  [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
  [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
])
  g.texParameteri(g.TEXTURE_2D, a, b);
g.activeTexture(g.TEXTURE7);
g.useProgram(P);
g.uniform1i(u('trail'), 13);
const Trail = { on: false, erase: false, w: 0.55, list: [], stroke: null, dirty: false };
// 선을 따라 칠함. 가장자리는 일정하지 않게 번짐(사람이 밟아 생긴 느낌)
function trailPaint(pts, w, erase) {
  const pad = w + 0.6;
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const [x, z] of pts) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const a0 = Math.max(1, Math.floor((x0 - pad - TX) / TCELL)),
    a1 = Math.min(TN - 2, Math.ceil((x1 + pad - TX) / TCELL)),
    b0 = Math.max(1, Math.floor((z0 - pad - TZ) / TCELL)),
    b1 = Math.min(TN - 2, Math.ceil((z1 + pad - TZ) / TCELL));
  for (let b = b0; b <= b1; b++)
    for (let a = a0; a <= a1; a++) {
      const x = TX + (a + 0.5) * TCELL,
        z = TZ + (b + 0.5) * TCELL;
      let d = 1e9;
      if (pts.length === 1) d = hypot(x - pts[0][0], z - pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1],
          q = pts[i],
          ux = q[0] - p[0],
          uz = q[1] - p[1],
          t = clamp(((x - p[0]) * ux + (z - p[1]) * uz) / (ux * ux + uz * uz || 1)),
          e = hypot(x - p[0] - ux * t, z - p[1] - uz * t);
        if (e < d) d = e;
      }
      if (d > pad) continue;
      const wob = (noise(x * 0.9 + 31, z * 0.9 + 7) - 0.5) * 0.5 * Math.min(1, w * 1.4) + (noise(x * 3.1, z * 3.1) - 0.5) * 0.22,
        k = b * TN + a;
      if (erase) trailBuf[k] = Math.min(trailBuf[k], 255 * smooth(w - 0.05, w + 0.3, d));
      else trailBuf[k] = Math.max(trailBuf[k], 255 * smooth(w + 0.26, w - 0.16, d + wob));
    }
  Trail.dirty = true;
}
const trailWorld = t => t.pts.map(([a, b]) => [t.x + a, t.y + b]);
function trailRedraw() {
  trailBuf.fill(0);
  for (const t of Trail.list) trailPaint(trailWorld(t), t.w, t.e);
}
// 물길처럼 바닥을 덮는 소품(def.clear) 밑의 풀을 눕힘. 저장된 길은 건드리지 않고 올릴 때만 덧칠함
const trailTmp = new Uint8Array(TN * TN);
function trailUnder() {
  const l = Props.list.filter(p => PropTypes.get(p.type).clear);
  if (!l.length) return trailBuf;
  trailTmp.set(trailBuf);
  for (const p of l) {
    const [hw, hd] = PropTypes.get(p.type).clear.map(x => x * p.s),
      r = hypot(hw, hd),
      cs = cos(p.yaw),
      sn = sin(p.yaw),
      lim = (q, o) => clamp(Math.round((q - o) / TCELL), 1, TN - 2);
    for (let b = lim(p.z - r, TZ); b <= lim(p.z + r, TZ); b++)
      for (let a = lim(p.x - r, TX); a <= lim(p.x + r, TX); a++) {
        const dx = TX + (a + 0.5) * TCELL - p.x,
          dz = TZ + (b + 0.5) * TCELL - p.z;
        if (abs(cs * dx - sn * dz) < hw && abs(sn * dx + cs * dz) < hd) trailTmp[b * TN + a] = 255;
      }
  }
  return trailTmp;
}
// 소품 둘레의 풀이 눌림: 작은 물건이 풀에 묻히지 않고, 바닥에 놓인 무게가 보임
function trailPress(src) {
  const o = trailUp2;
  for (let i = 0, j = 0; i < src.length; i++, j += 2) {
    o[j] = src[i];
    o[j + 1] = 0;
  }
  const dab = (x, z, r) => {
    const R0 = r + 0.42,
      lim = (q, b) => clamp(Math.round((q - b) / TCELL), 1, TN - 2);
    for (let b = lim(z - R0, TZ); b <= lim(z + R0, TZ); b++)
      for (let a = lim(x - R0, TX); a <= lim(x + R0, TX); a++) {
        const wx = TX + (a + 0.5) * TCELL,
          wz = TZ + (b + 0.5) * TCELL,
          d = hypot(wx - x, wz - z) + (noise(wx * 2.6, wz * 2.6) - 0.5) * 0.22,
          k = (b * TN + a) * 2 + 1;
        o[k] = Math.max(o[k], 255 * smooth(r + 0.36, r + 0.05, d));
      }
  };
  for (const p of Props.list) {
    const def = PropTypes.get(p.type);
    if (p.h > 0.05 || p._sink || RUINS[p.type] || isStruct(p) || p.type === 'wall' || def.press === 0) continue;
    if (!def.solid) {
      if (!def.span && def.radius < 1.2) dab(p.x, p.z, def.radius * p.s);
      continue;
    }
    const cs = cos(p.yaw),
      sn = sin(p.yaw);
    for (const [a, b, r] of typeof def.solid === 'function' ? def.solid(p.meta) : def.solid) dab(p.x + (cs * a + sn * b) * p.s, p.z + (cs * b - sn * a) * p.s, r * p.s);
  }
  return o;
}
let trailAt0 = 0;
function trailFrame() {
  if (!Trail.dirty) return;
  // 끄는 동안에는 매 장면이 아니라 잠깐씩 모아서
  if (performance.now() - trailAt0 < 90 && !Trail.stroke) return;
  trailAt0 = performance.now();
  Trail.dirty = false;
  g.activeTexture(g.TEXTURE13);
  g.bindTexture(g.TEXTURE_2D, trailTex);
  g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
  g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, TN, TN, g.RG, g.UNSIGNED_BYTE, trailPress(trailUnder()));
  g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
  g.activeTexture(g.TEXTURE7);
}
const trailDump = () =>
  Trail.list.map(t => ({ id: 'path', x: t.x, y: t.y, s: t.w, m: t.e ? { pts: t.pts, e: 1 } : { pts: t.pts } }));
function trailLoad(d) {
  if (d.m && Array.isArray(d.m.pts) && d.m.pts.length)
    Trail.list.push({ x: d.x, y: d.y, w: clamp(d.s || 0.55, 0.2, 2), e: d.m.e ? 1 : 0, pts: d.m.pts });
}
// 서랍 칸 그림: 풀밭 조각 위의 오솔길
function trailThumb(p) {
  if (p._mesh) return p._mesh;
  const L = [],
    N = 26,
    U = npack([0, 1, 0]),
    c0 = rgb(0x7fb548),
    c1 = rgb(0xd9b67c),
    P0 = (a, b) => {
      const x = (a / N - 0.5) * 1.9,
        z = (b / N - 0.5) * 1.9;
      return [x, 0.05 * sin(x * 2.1) * cos(z * 1.7) + 0.09, z];
    };
  const cc = q => mix3(c1, c0, smooth(0.2, 0.33, abs(q[0] - 0.34 * sin(q[2] * 2.6)) + (noise(q[0] * 9, q[2] * 9) - 0.5) * 0.12));
  for (let b = 0; b < N; b++)
    for (let a = 0; a < N; a++)
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        const q = P0(a + i, b + j);
        v(q, cc(q), 13, 3, L, U);
      }
  for (let a = 0; a < N; a++)
    for (const [f, n] of [
      [t => P0(t, N), [0, 0, 1]],
      [t => P0(t, 0), [0, 0, -1]],
      [t => P0(0, t), [-1, 0, 0]],
      [t => P0(N, t), [1, 0, 0]],
    ]) {
      const p1 = f(a),
        p2 = f(a + 1),
        d = q => [q[0], -0.12, q[2]];
      for (const q of [p1, p2, d(p2), p1, d(p2), d(p1)]) v(q, rgb(0x8a6a45), 13, 3, L, npack(n));
    }
  return (p._mesh = finishMesh(L, 0.1, true));
}
registerProp({
  id: 'path',
  name: '길',
  cat: 'deco',
  radius: 1.15,
  height: 0.9,
  meta: {},
  build: () => {},
  own: trailThumb,
  tool: () => setTrail(true),
});

// ---------- 브러시 ----------
function setTrail(o) {
  if (o === Trail.on) return;
  Trail.on = o;
  if (!o && Trail.stroke) trailCancel();
  if (o) {
    editSelect(null);
    Trail.erase = false;
    trailBarUI();
    wallHint.textContent = '바닥을 문지르면 길이 나요';
  }
  document.body.classList.toggle('trailing', o);
  deckUI();
}
const trailBar = document.getElementById('trailBar');
function trailBarUI() {
  for (const b of trailBar.children) {
    if (b.dataset.w) b.classList.toggle('on', !Trail.erase && +b.dataset.w === Trail.w);
    if (b.dataset.e) b.classList.toggle('on', Trail.erase);
  }
}
for (const b of trailBar.children)
  b.onclick = () => {
    if (b.dataset.w) {
      Trail.w = +b.dataset.w;
      Trail.erase = false;
    } else if (b.dataset.e) Trail.erase = !Trail.erase;
    trailBarUI();
  };
function trailDown(e) {
  if (e.pointerType === 'touch') {
    const o = [...contacts.values()].filter(v => v.touch);
    if (o.length) {
      if (Trail.stroke) {
        Trail.stroke.a.trail = false;
        trailCancel();
      }
      return false;
    }
  }
  const hit = rayGround(e.clientX, e.clientY),
    a = { trail: true, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, btn: 0 };
  contacts.set(e.pointerId, a);
  try {
    c.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (hit) {
    Hist.commit();
    Trail.stroke = { a, raw: [clampZone(hit.x, hit.z)], moved: false };
  }
  return true;
}
function trailMove(a, e) {
  a.x = e.clientX;
  a.y = e.clientY;
  const s = Trail.stroke;
  if (!s || s.a !== a) return;
  const hit = rayGround(e.clientX, e.clientY);
  if (!hit) return;
  const q = clampZone(hit.x, hit.z),
    l = s.raw[s.raw.length - 1];
  if (hypot(q[0] - l[0], q[1] - l[1]) < 0.12) return;
  s.raw.push(q);
  trailPaint([l, q], Trail.w, Trail.erase);
}
function trailCancel() {
  Trail.stroke = null;
  trailRedraw();
}
function trailUp(a, e) {
  const s = Trail.stroke;
  if (!s || s.a !== a) return;
  if (e.type !== 'pointerup') {
    trailCancel();
    return;
  }
  Trail.stroke = null;
  const w = wallRDP(s.raw, 0.05),
    x = r3(w.reduce((t, p) => t + p[0], 0) / w.length),
    y = r3(w.reduce((t, p) => t + p[1], 0) / w.length);
  Trail.list.push({ x, y, w: Trail.w, e: Trail.erase ? 1 : 0, pts: w.map(p => [r3(p[0] - x), r3(p[1] - y)]) });
  trailPaint(w, Trail.w, Trail.erase);
  document.body.classList.add('trailed');
  Props._emit('trail', {});
  Hist.commit();
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') setTrail(false);
});
