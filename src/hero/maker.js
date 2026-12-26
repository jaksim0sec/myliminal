// 손님에게 보이는 주인. 마지막에 있던 자리 근처에 앉아 있음 (움직이지 않음)
const Mk = {
  on: false,
  x: 0,
  y: 0,
  z: 0,
  a: 0,
  look: null,
  LK: null,
  head: [0, 1, 0],
  yaw: 0,
  n: 0,
  buf: null,
  tex: null,
  sun: 1,
  sunT: 0,
};
const SPOT_KEY = 'meadow-spot-v1';
let spotT = 0,
  spotLast = '';
const spotNow = () => ({ x: Math.round(X * 4) / 4, y: r3(HY), z: Math.round(Z * 4) / 4, a: Math.round(angle * 10) / 10 });
function spotSave() {
  if (WORLD.guest || !WORLD.booted || Jump.air) return;
  const s = JSON.stringify(spotNow());
  if (s === spotLast) return;
  spotLast = s;
  try {
    localStorage.setItem(SPOT_KEY, s);
  } catch (_) {}
  netDirty();
}
function spotFrame(dt) {
  if ((spotT -= dt) < 0) {
    spotT = 6;
    spotSave();
  }
}
function makerSet(s, look, face) {
  Mk.on = !!s;
  if (!s) {
    bakedOff = [99, 99];
    return;
  }
  Mk.x = +s.x || 0;
  Mk.z = +s.z || 0;
  Mk.a = +s.a || 0;
  Mk.y = structTop(Mk.x, Mk.z, +s.y || 0, landAt(Mk.x, Mk.z));
  Mk.look = cleanLook(look);
  Mk.LK = lookLK(Mk.look);
  costume.load(Mk.look.hat);
  Mk.face = false;
  if (face) {
    const put = im => {
      if (!Mk.tex) {
        Mk.tex = newTex();
      }
      g.activeTexture(g.TEXTURE0 + FACE_UNIT);
      g.bindTexture(g.TEXTURE_2D, Mk.tex);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      g.generateMipmap(g.TEXTURE_2D);
      g.bindTexture(g.TEXTURE_2D, Face.tex || null);
      g.activeTexture(g.TEXTURE7);
      Mk.face = true;
    };
    if (typeof face === 'string') {
      const im = new Image();
      im.onload = () => put(im);
      im.src = face;
    } else put(face);
  }
  bakedOff = [99, 99];
}
function makerMesh(t) {
  const s = [X, Z, HY, angle, sit, step, motion, Look, LK, headW, headYaw, turnV, bobT, Jump.air, Jump.k, Jump.land],
    sa = A;
  A = [];
  X = Mk.x;
  Z = Mk.z;
  HY = Mk.y = structTop(Mk.x, Mk.z, Mk.y, landAt(Mk.x, Mk.z));
  angle = Mk.a;
  sit = 1;
  step = 0;
  motion = 0;
  Look = Mk.look;
  LK = Mk.LK;
  turnV = 0;
  bobT = 9;
  Jump.air = false;
  Jump.k = 0;
  Jump.land = 9;
  try {
    spirit(t * 0.72 + 4.7);
  } finally {
    Mk.head = headW;
    Mk.yaw = headYaw + 0.1 * sin(t * 0.23) + 0.06 * sin(t * 0.41 + 2);
    const v0 = new Float32Array(A);
    A = sa;
    [X, Z, HY, angle, sit, step, motion, Look, LK, headW, headYaw, turnV, bobT, Jump.air, Jump.k, Jump.land] = s;
    Mk.buf = Mk.buf || g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, Mk.buf);
    g.bufferData(g.ARRAY_BUFFER, v0, g.STREAM_DRAW);
    Mk.n = v0.length / 9;
  }
}
function makerFrame(t) {
  if (!Mk.on) return;
  const d = hypot(Mk.x - cx, Mk.z - cz);
  Mk.see = d < 60;
  if (!Mk.see && Mk.n) return;
  if (d < 18 || !Mk.n || (Mk.f = (Mk.f || 0) + 1) % 8 === 0) makerMesh(t);
}
let mkBall = null;
function makerBake() {
  if (!Mk.on || !Mk.n) return;
  draw([Mk.buf, Mk.n]);
  if (!mkBall) {
    const sa = A;
    A = [];
    withKit(() => ball(0, 0, 0, 0.29, 0.29, 0.29, 0xffffff, 14));
    mkBall = mesh(A);
    A = sa;
  }
  g.uniform3f(u('shift'), ...Mk.head);
  draw(mkBall);
  g.uniform3f(u('shift'), 0, 0, 0);
}
function bgCopy(w, h) {
  if (Space.ground !== 'cloud') {
    g.useProgram(P);
    draw(horizon);
  }
  g.bindFramebuffer(g.READ_FRAMEBUFFER, msFB);
  g.bindFramebuffer(g.DRAW_FRAMEBUFFER, bgFB);
  g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER, msFB);
}
function makerDraw(dt, w, h, pal, S, Lc, CS, scr, lampC) {
  if (!Mk.on || !Mk.see || !Mk.n) return;
  const M = Mk;
  g.useProgram(P);
  g.uniform4f(u('hero'), M.x, M.y, M.z, 0);
  g.uniform4f(u('headC'), ...M.head, 0.307);
  g.uniform1f(u('csOn'), 0);
  if (M.look.mat === '1') bgCopy(w, h);
  g.useProgram(P);
  draw([M.buf, M.n]);
  g.uniform4f(u('hero'), X, HY, Z, motion);
  g.uniform4f(u('headC'), ...headW, 0.307);
  g.uniform1f(u('csOn'), 1);
  const hat0 = costume.hat();
  if (costume.use(M.look.hat)) {
    if ((M.sunT -= dt) < 0) {
      M.sunT = 0.5;
      M.sunTo = sunSeen([M.x, M.y + 0.8, M.z], S.L);
    }
    M.sun = lerp(M.sun, M.sunTo ?? 1, 1 - Math.exp(-dt * 5));
    const pv = camPos(M.head),
      tint = [0, 1, 2].map(i =>
        clamp(lerp(pal.amb[i], pal.lit[i], (0.35 + 0.6 * S.day) * lerp(0.45, 1, M.sun)) * 1.05, 0.16, 1.1),
      );
    g.activeTexture(g.TEXTURE0 + FACE_UNIT);
    if (M.face) g.bindTexture(g.TEXTURE_2D, M.tex);
    g.activeTexture(g.TEXTURE7);
    costume.setEnv({
      ...lookEnv(M.look),
      faceOn: M.face ? 1 : 0,
      foc: FOC,
      envTint: tint,
      sunLc: Lc,
      ...CS,
      csOn: 0,
      scRes: scr,
      skyZc: pal.zen,
      skyHc: pal.hor,
      litCc: pal.lit.map(x => x * lerp(0.38, 1, M.sun)),
      lampPc: camPos(lampPos),
      lampC,
      heroHL: 0,
    });
    costume.display([pv[0], pv[1], pv[2], 1], M.yaw - yaw, look, +M.look.mat);
    g.activeTexture(g.TEXTURE0 + FACE_UNIT);
    g.bindTexture(g.TEXTURE_2D, Face.tex || null);
    g.activeTexture(g.TEXTURE7);
  }
  costume.use(hat0);
  costume.setEnv({ ...lookEnv(Look), faceOn: Face.used ? 1 : 0 });
  g.useProgram(P);
}
// 손님이 처음 서는 자리: 주인에게서 몇 걸음 떨어진 빈 땅, 주인 쪽을 바라봄
function guestSpawn() {
  let bx = -0.54,
    bz = 3,
    best = -1;
  if (Mk.on) {
    for (const r of [6.5, 5, 8])
      for (let i = 0; i < 16; i++) {
        const a = Mk.a + PI + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI) / 8,
          x = Mk.x + sin(a) * r,
          z = Mk.z + cos(a) * r,
          y = landAt(x, z);
        if (y < -0.3 || structHit(x, z, y) || (insideOf(x, z) && !insideOf(Mk.x, Mk.z))) continue;
        const ob = [];
        propObstacles(x, z, ob);
        if (ob.some(q => hypot(q[0] - x, q[1] - z) < q[2] + 0.5)) continue;
        const s = 30 - i - abs(r - 6.5) * 3;
        if (s > best) {
          best = s;
          bx = x;
          bz = z;
        }
      }
  }
  X = bx;
  Z = bz;
  vx = vz = 0;
  HY = floorAt(X, Z);
  if (Mk.on) {
    yaw = targetYaw = Math.atan2(X - Mk.x, Z - Mk.z) + 0.16;
    angle = lastAngle = Math.atan2(Mk.x - X, Mk.z - Z);
  } else {
    yaw = targetYaw = 0;
    angle = lastAngle = PI;
  }
  cx = X;
  cz = Z;
  tilt = targetTilt = 0.34;
  lastCam = performance.now();
}
