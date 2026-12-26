// 얼굴만 따낸 그림. 검은 바탕·흰 바탕에 머리만 한 번씩 그려서 비치는 정도까지 계산하므로
//   뒷배경은 한 점도 안 들어감 (수정구슬은 정말 투명한 유리로 나옴). 손님에게는 주인 얼굴
const AVA_KEY = 'meadow-face-cut-v4';
let avaURL = null;
function avaUI() {
  if (avaURL === null) {
    avaURL = '';
    if (!WORLD.guest)
      try {
        avaURL = localStorage.getItem(AVA_KEY) || '';
      } catch (_) {}
  }
  for (const el of document.querySelectorAll(WORLD.guest ? '.ava:not(#gstA,#hAva)' : '.ava:not(#gstA)')) {
    el.classList.toggle('pic', !!avaURL);
    el.style.backgroundImage = avaURL ? `url(${avaURL})` : '';
  }
  if (!WORLD.guest && avaURL) visitMe(avaURL);
}
function renderShotAt(w, h, fix, cut) {
  SHOT = { w, h, fix, cut };
  const k = document.createElement('canvas');
  try {
    for (let i = 0; i < (cut ? 1 : 2); i++) frame(t0 * 1000 + 1);
    if (!cut) {
      k.width = c.width;
      k.height = c.height;
      k.getContext('2d').drawImage(c, 0, 0);
    }
  } finally {
    SHOT = null;
  }
  return k;
}
// frame() 안에서 불림: 장면은 하나도 안 그리고 머리만
function headCut(w, h, E) {
  const N = w * h * 4,
    px = [new Uint8Array(N), new Uint8Array(N)],
    who = E.who;
  let ok = true;
  const hat0 = costume.hat();
  if (who && !costume.use(who.look.hat)) ok = false;
  if (ok)
    for (let i = 0; i < 2; i++) {
      g.bindFramebuffer(g.FRAMEBUFFER, msFB);
      g.viewport(0, 0, w, h);
      g.enable(g.DEPTH_TEST);
      g.clearColor(i, i, i, 1);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.bindFramebuffer(g.READ_FRAMEBUFFER, msFB);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, bgFB);
      g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
      g.bindFramebuffer(g.FRAMEBUFFER, msFB);
      if (who) {
        g.activeTexture(g.TEXTURE0 + FACE_UNIT);
        if (who.face) g.bindTexture(g.TEXTURE_2D, who.tex);
        g.activeTexture(g.TEXTURE7);
      }
      costume.setEnv({
        ...(who ? lookEnv(who.look) : {}),
        faceOn: who ? (who.face ? 1 : 0) : Face.used ? 1 : 0,
        foc: FOC,
        envTint: [0.86, 0.87, 0.88],
        sunLc: E.Lc,
        ...E.CS,
        csOn: 0,
        scRes: [w, h],
        skyZc: E.pal.zen,
        skyHc: E.pal.hor,
        litCc: E.pal.lit.map(x => x * 0.82),
        lampPc: [0, 0, -50],
        lampC: [0, 0, 0],
        heroHL: 0,
      });
      costume.display(E.pivot, E.turn, look, E.mat);
      g.bindFramebuffer(g.READ_FRAMEBUFFER, msFB);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, resFB);
      g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
      g.bindFramebuffer(g.FRAMEBUFFER, resFB);
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px[i]);
    }
  if (who) {
    g.activeTexture(g.TEXTURE0 + FACE_UNIT);
    g.bindTexture(g.TEXTURE_2D, Face.tex || null);
    g.activeTexture(g.TEXTURE7);
    costume.use(hat0);
    costume.setEnv({ ...lookEnv(Look), faceOn: Face.used ? 1 : 0 });
  }
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  g.useProgram(P);
  SHOT.keep && SHOT.keep(ok ? cutOut(px[0], px[1], w, h, E.mat === 1) : null);
}
// glass: 유리 머리는 너무 비쳐서 작은 그림에서 안 보이므로 안쪽을 옅은 얼음빛으로 채움. 밝기는 공간 안에서 보이는 그대로
function cutOut(B0, W1, w, h, glass) {
  const im = new ImageData(w, h),
    o = im.data;
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = ((h - 1 - y) * w + x) * 4,
        j = (y * w + x) * 4,
        a = clamp(1 - (W1[i] - B0[i] + (W1[i + 1] - B0[i + 1]) + (W1[i + 2] - B0[i + 2])) / 765);
      if (a < 0.02) continue;
      const fy = y / h,
        A = glass ? Math.max(a, 0.62 * smooth(0.03, 0.11, a)) : a;
      for (let k = 0; k < 3; k++) {
        const ic = [lerp(170, 104, fy), lerp(202, 138, fy), lerp(220, 160, fy)][k];
        o[j + k] = Math.min(255, (B0[i + k] + (A - a) * ic) / A);
      }
      o[j + 3] = A * 255;
      if (a > 0.12) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
  if (x1 <= x0) return null;
  const k = document.createElement('canvas');
  k.width = w;
  k.height = h;
  k.getContext('2d').putImageData(im, 0, 0);
  const s = Math.max(x1 - x0, y1 - y0) + 6,
    n = 168,
    f = document.createElement('canvas');
  f.width = f.height = n;
  const q = f.getContext('2d');
  q.imageSmoothingQuality = 'high';
  q.drawImage(k, (x0 + x1) / 2 - s / 2, (y0 + y1) / 2 - s / 2, s, s, 0, 0, n, n);
  return f;
}
// who: null이면 내 정령, 아니면 {look, head, yaw, face, tex}. 잠깐 카메라를 얼굴 앞에 두었다가 되돌림
function faceCut(who) {
  const s = [yaw, targetYaw, tilt, targetTilt, cx, cy, cz, range, rangeF, camK, zoom, Morn.r, Morn.az, sit];
  let out = null;
  try {
    const hd = who ? who.head : headW,
      a = who ? who.yaw : angle;
    yaw = targetYaw = a + 0.32;
    tilt = targetTilt = 0.06;
    Morn.r = 1;
    Morn.az = a + 0.75;
    Morn.shot = true;
    zoom = 1;
    const aim = () => {
      cx = hd[0];
      cz = hd[2];
      cy = cameraY = hd[1] + 0.07;
      range = rangeF = 2.05;
      look = 0.06;
      yaw = a + 0.32;
      SHOT.keep = q => {
        out = q;
      };
    };
    renderShotAt(360, 360, aim, { who });
  } catch (e) {
    console.warn(e);
  } finally {
    SHOT = null;
    Morn.shot = false;
    [yaw, targetYaw, tilt, targetTilt, cx, cy, cz, range, rangeF, camK, zoom, Morn.r, Morn.az, sit] = s;
    frame(t0 * 1000 + 1);
  }
  return out && out.toDataURL('image/webp', 0.9);
}
function avaShot() {
  if (UI.editMode || panelOpen || Cam.on || still()) return false;
  const who = WORLD.guest ? (Mk.on && Mk.n ? Mk : null) : null;
  if (WORLD.guest && !who) {
    // 주인이 없는 공간이어도 내 얼굴은 보여 줌
    const m = faceCut(null);
    if (m) visitMe(m);
    return !!m;
  }
  const u = faceCut(who);
  if (!u) return false;
  avaURL = u;
  if (!who)
    try {
      localStorage.setItem(AVA_KEY, u);
    } catch (_) {}
  avaUI();
  if (who) {
    const m = faceCut(null); // 손님 자신의 얼굴
    if (m) visitMe(m);
  }
  return true;
}
// 모습 정보만으로 얼굴 그림을 만듦 (편지 우표). 같은 모습은 한 번만
const faceMemo = new Map();
let faceLine0 = Promise.resolve();
function faceOf(l) {
  const L = cleanLook(l),
    k = [L.mat, L.hat, L.hd, L.hc].join();
  if (!faceMemo.has(k)) {
    const job = faceLine0.then(async () => {
      await Promise.race([costume.load(L.hat), new Promise(r => setTimeout(r, 6000))]);
      return faceCut({ look: L, head: [X, HY + 1.1, Z], yaw: angle, face: false, tex: null });
    });
    faceLine0 = job.catch(() => {});
    faceMemo.set(
      k,
      job.catch(() => null),
    );
    job.then(u => u || faceMemo.delete(k));
  }
  return faceMemo.get(k);
}
// 카메라를 보게: 정령을 누르면 렌즈 쪽으로 돌아섬
function camPose() {
  const to = yaw;
  let n = 0;
  const f = () => {
    angle += wrapA(to - angle) * 0.25;
    lastAngle = angle;
    if (++n < 24 && Cam.on) setTimeout(f, 16);
  };
  f();
  manualSit = false;
  sitTarget = 0;
  idleT = 0;
}
