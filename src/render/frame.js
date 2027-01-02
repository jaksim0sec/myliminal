// 프레임 렌더 순서
const pad = n => String(Math.floor(n)).padStart(2, '0');
let lastClock = '';
const glassEls = document.querySelectorAll('[data-glass]');
// 소품 마감 켜고 끄기: 틈 그늘, 소재 무늬, 나눠 비추는 빛 / 바닥에서 튀어 오르는 빛깔
const CRF = [1, 1, 1, 0],
  GND_C = { meadow: [0.42, 0.45, 0.3], water: [0.38, 0.47, 0.52], cloud: [0.9, 0.9, 0.94] };
function frame(ms) {
  let t = ms * 0.001,
    raw = t - t0,
    dt = clamp(raw, 0, 0.066);
  t0 = t;
  update(dt);
  if (SHOT && SHOT.fix) SHOT.fix();
  mornFrame(dt);
  planFrame(dt);
  fxFrame(dt);
  spotFrame(dt);
  netFrame(dt);
  nearFrame();
  wishFrame(ms);
  worldUiFrame(ms);
  coachFrame(dt);
  ltbFrame();
  hereFrame(dt);
  navFrame();
  visitFrame();
  bobT += dt;
  faceFrame(dt);
  ruinFrame();
  propsFrame(dt);
  craftStep(typeof coverOn === 'function' && coverOn() ? 40 : SHOT ? 1e9 : 4);
  assistFrame(dt);
  structFrame();
  doorFrame(dt);
  trainFrame();
  stepsFrame();
  spaceUpdate(dt);
  Bake.step(9);
  wallFrame();
  trailFrame();
  editFrame();
  songFrame();
  Hist.frame(dt);
  heroHL = lerp(heroHL, heroHover && !panelOpen ? 1 : 0, 1 - Math.exp(-dt * 9));
  stream(false);
  const vh = viewHour(),
    pal = palette(vh),
    S = mornSky(sky(vh)),
    SB = Morn.k ? sky(hour).L : S.L;
  const deepK = (Space.ground === 'meadow' ? 0.16 : 0.42) * S.day;
  pal.hor = mix3(pal.hor, pal.zen, deepK);
  if (Space.ground !== 'meadow') {
    pal.fog = mix3(pal.fog, pal.hor, 0.85);
    pal.bloom *= Space.ground === 'cloud' ? 0.22 : 0.5;
  }
  fxPalette(pal);
  pal.bloom *= 1 - 0.8 * B3.k;
  shadowFollow();
  let off = [-S.L[0] / Math.max(S.L[1], 0.28), -S.L[2] / Math.max(S.L[1], 0.28)];
  let ol = hypot(...off);
  if (ol > 3.2) off = off.map(x => (x * 3.2) / ol);
  if (hypot(off[0] - bakedOff[0], off[1] - bakedOff[1]) > 0.04) bakeSun(off);
  const night = 1 - S.day,
    clock = pad(hour) + ':' + pad((hour % 1) * 60);
  if (clock !== lastClock) {
    lastClock = clock;
    document.getElementById('clock').textContent = clock;
  }

  let od = Math.min(devicePixelRatio || 1, Perf.q.dpr),
    cw = Math.round(c.clientWidth * od),
    ch = Math.round(c.clientHeight * od);
  if (SHOT) {
    cw = SHOT.w;
    ch = SHOT.h;
  }
  if (c.width != cw || c.height != ch) {
    c.width = cw;
    c.height = ch;
  }
  let base = SHOT ? 1 : Math.min(1, Math.sqrt(Perf.q.px / (cw * ch)));
  const W0 = Math.max(16, Math.round(cw * base)),
    H0 = Math.max(16, Math.round(ch * base));
  targets(W0, H0, SHOT ? 4 : Perf.q.aa);
  const hideMe = Cam.on && Cam.hide;
  const w = W0,
    h = H0;
  const lampC = [0, 0, 0];
  const amb = pal.amb,
    matId = +Look.mat;
  makerFrame(t);
  const bodyVerts = spirit(heroTime(t)),
    bodyN = hideMe ? 0 : bodyVerts.length / 9;
  g.bindBuffer(g.ARRAY_BUFFER, dyn);
  g.bufferData(g.ARRAY_BUFFER, bodyVerts, g.STREAM_DRAW);
  const pv = camPos(headW),
    pivot4 = [pv[0], pv[1], pv[2], 1];
  costume.pose(pivot4, headYaw - yaw, look, matId);
  g.useProgram(P);
  g.uniform4f(u('cam'), cx, cameraY, cz, range);
  g.uniform4f(u('hero'), X, HY, Z, motion);
  g.uniform1f(u('aspect'), w / h);
  g.uniform1f(u('time'), t);
  g.uniform1f(u('HEIGHT'), h);
  g.uniform4f(u('view'), cos(yaw), sin(yaw), sin(look), cos(look));
  g.uniform3f(u('shift'), 0, 0, 0);
  // character shadow map, oriented along the current light in camera space
  const Lc = norm3(camDir(S.L)),
    csz = Lc.map(x => -x),
    csx = norm3(cross3(abs(csz[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], csz)),
    csy = cross3(csz, csx);
  const CS = { csX: csx, csY: csy, csZ: csz, csC: camPos([X, HY + 0.62, Z]), csS: [1 / 0.95, 1 / 0.95, 1 / 2.5] };
  for (const key in CS) g.uniform3fv(u(key), CS[key]);
  g.uniform1f(u('csOn'), 1);
  g.bindFramebuffer(g.FRAMEBUFFER, csFB);
  g.viewport(0, 0, 1024, 1024);
  g.enable(g.DEPTH_TEST);
  g.depthFunc(g.LESS);
  g.clear(g.DEPTH_BUFFER_BIT);
  g.uniform1i(u('cshadow'), 11);
  g.uniform1i(u('cbake'), 1);
  draw([dyn, bodyN]);
  g.uniform1i(u('cbake'), 0);
  g.uniform1i(u('cshadow'), 10);
  if (!hideMe) costume.drawShadow(CS);
  g.useProgram(P);

  cloudFrame(S);
  g.useProgram(P);
  g.bindFramebuffer(g.FRAMEBUFFER, msFB);
  g.viewport(0, 0, w, h);
  g.enable(g.DEPTH_TEST);
  g.depthFunc(g.LEQUAL);
  g.clearColor(...pal.fog, 1);
  g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
  const eyeW = [cx + range * sin(yaw) * cos(look), cameraY + range * sin(look), cz + range * cos(yaw) * cos(look)];
  if (SHOT && SHOT.cut) {
    const q = SHOT.cut.who,
      pw = q && camPos(q.head);
    headCut(w, h, {
      who: q,
      Lc,
      CS,
      pal,
      pivot: q ? [pw[0], pw[1], pw[2], 1] : pivot4,
      turn: (q ? q.yaw : headYaw) - yaw,
      mat: q ? +q.look.mat : matId,
    });
    return;
  }
  g.uniform3fv(u('eye'), eyeW);
  g.uniform3fv(u('sunL'), S.L);
  g.uniform3fv(u('sunD'), S.sunD);
  g.uniform3fv(u('moonD'), S.moonD);
  g.uniform3fv(u('litC'), pal.lit);
  g.uniform3fv(u('ambU'), amb);
  g.uniform3fv(u('fogC'), pal.fog);
  g.uniform3fv(u('skyZ'), pal.zen);
  g.uniform3fv(u('skyH'), pal.hor);
  g.uniform3fv(u('sunC'), pal.sun);
  g.uniform3fv(u('mtnC'), pal.mtn);
  g.uniform1f(u('night'), night);
  g.uniform1f(u('cloudAmt'), pal.cloud);
  g.uniform1f(u('mist'), pal.mist * (0.4 + 0.6 * dream));
  g.uniform1f(u('stars'), pal.stars);
  g.uniform2f(u('shOff'), off[0], off[1]);
  g.uniform4f(u('headC'), headW[0], headW[1], headW[2], 0.307);
  g.uniform1f(u('heroHL'), heroHL);
  g.uniform1f(u('snowK'), Fx.snow);
  CRF[1] = Perf.lv < 3 ? 1 : 0; // 가장 가벼운 두 단계에서는 소재 무늬를 뺌
  g.uniform4f(u('crf'), ...CRF);
  g.uniform3fv(u('gndC'), GND_C[Space.ground] || GND_C.meadow);
  g.uniform4f(u('hero2'), Mk.x, Mk.y, Mk.z, Mk.on ? 1 : 0);
  g.uniform3fv(u('lampP'), lampPos);
  g.uniform3fv(u('lampC'), lampC);
  uploadPropLights(t);
  viewMatrix(w / h);
  SP_PAL = {
    t,
    h,
    asp: w / h,
    night,
    pal,
    mist: pal.mist * (0.4 + 0.6 * dream) * (Space.ground === 'meadow' ? 1 : 0.4),
    L: S.L,
    BL: SB,
    sunD: S.sunD,
    moonD: S.moonD,
    fog: pal.fog,
    eye: eyeW,
    CS,
    off,
  };
  for (const p of structs()) structLight(p, structGeo(p), SB);
  structGather();
  g.useProgram(P);
  g.uniform1f(u('foc'), FOC);
  g.uniform1f(u('mir'), 0);
  g.uniform1f(u('ridge'), Space.ground === 'meadow' ? 1 : 0);
  g.uniform1f(u('bigC'), bigK);
  g.uniform1f(u('moonOn'), moonK);
  g.uniform2f(u('shC'), -shadowC[0], -shadowC[1]);
  g.uniform1f(u('shY'), shadowY);
  g.uniform4f(u('sink'), ...(Space.ground === 'cloud' ? cloudTint() : [0, 0, 0]), Space.ground === 'cloud' ? 1 : 0);
  g.uniform1i(u('sN'), SU4.n);
  g.uniform4fv(u('sB'), SU4.B);
  g.uniform4fv(u('sC'), SU4.C);
  g.uniform3fv(
    u('sA'),
    SU4.A.map(x => Math.min(1.2, x * lerp(1, Space.inE * 0.8, Space.inK))),
  );
  g.uniform4f(u('sT'), ...[0, 1, 2, 3].map(i => SU4.top[i] ?? -99));
  if (Space.ground === 'water') {
    reflectPass(w, h, bodyN);
    g.useProgram(P);
    g.bindFramebuffer(g.FRAMEBUFFER, msFB);
    g.viewport(0, 0, w, h);
  }
  if (Space.ground === 'meadow')
    for (let tile of tiles.values()) {
      if (!tile.land) continue;

      let x = tile.i * 8 + 4 - cx,
        z = tile.j * 8 + 4 - cz;
      let along = -x * sin(yaw) - z * cos(yaw),
        across = x * cos(yaw) - z * sin(yaw);
      let depth = range + along * cos(look);
      if (depth < -8 || abs(across) > 8 + (Math.max(0, depth) * w) / h / FOC) continue;
      if (look > 0.45 && abs(along * sin(look)) > 10 + depth / FOC) continue;
      draw(tile.land);
      if (tile.plants) {
        let d = hypot(tile.i * 8 + 4 - X, tile.j * 8 + 4 - Z),
          keep = lerp(1, 0.4, smooth(11, 20, d)) * Math.min(1, Perf.q.grass / tile.q);
        g.uniform1f(u('grow'), smooth(0, 1, (performance.now() - tile.born) / 900));
        draw(tile.plants, 4, Math.floor((tile.plants[1] * keep) / 3) * 3);
      }
    }
  g.uniform1f(u('grow'), 1);
  if (Space.ground === 'meadow') draw(field);
  drawProps(false);
  drawStructs(false);
  drawGround(w, h);
  if (Space.ground === 'cloud') {
    g.useProgram(P);
    draw(horizon);
    drawCloudFloor(w, h);
  }
  makerDraw(dt, w, h, pal, S, Lc, CS, [W0, H0], lampC);
  if (matId === 1 && !hideMe) {
    bgCopy(w, h);
    g.useProgram(P);
  }
  draw([dyn, bodyN]);
  heroSun = lerp(heroSun, Morn.k > 0.3 ? 1 : sunSeen([X, HY + 0.8, Z], S.L), 1 - Math.exp(-dt * 9));
  const hin = (Space.inP && Space.inP._in) || [1, 1, 1],
    hk = Space.inK * 0.8 * (1 - Morn.k),
    tint = [0, 1, 2].map(i =>
      clamp(
        lerp(amb[i], pal.lit[i], (0.35 + 0.6 * S.day) * lerp(0.45, 1, heroSun)) *
          1.05 *
          lerp(1, Math.min(1, Math.pow(hin[i] * Space.inE * 0.8, 0.4545) * 1.1), hk),
        lerp(0.16, 0.42, Space.inK * S.day),
        1.1,
      ),
    ),
    hl = pal.lit.map(x => x * lerp(0.38, 1, heroSun));
  costume.setEnv({
    foc: FOC,
    envTint: tint,
    sunLc: Lc,
    ...CS,
    csOn: 1,
    scRes: [W0, H0],
    skyZc: pal.zen,
    skyHc: pal.hor,
    litCc: hl,
    lampPc: camPos(lampPos),
    lampC,
    heroHL,
  });
  if (!hideMe) costume.display(pivot4, headYaw - yaw, look, matId);
  g.useProgram(P);
  if (Space.ground === 'meadow' && lake(cx, cz) < 85) {
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.uniform3f(u('shift'), Math.round(cx), 0, Math.round(cz));
    draw(water);
    g.uniform3f(u('shift'), 0, 0, 0);
    g.disable(g.BLEND);
  }
  g.enable(g.BLEND);
  g.depthMask(false);
  g.blendFunc(g.ONE, g.ONE);
  draw(motes, 0);
  g.depthMask(true);
  g.disable(g.BLEND);
  if (Space.ground !== 'cloud' && (matId !== 1 || hideMe)) draw(horizon);
  if (Fx.snow > 0.05) stepsDraw(w / h);
  if (!SHOT || !SHOT.cut) glowDraw(w / h, h, night, t);
  gridDraw();
  fxDraw(w, h);

  g.bindFramebuffer(g.READ_FRAMEBUFFER, msFB);
  g.bindFramebuffer(g.DRAW_FRAMEBUFFER, resFB);
  g.blitFramebuffer(0, 0, W0, H0, 0, 0, W0, H0, g.COLOR_BUFFER_BIT, g.NEAREST);
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  g.activeTexture(g.TEXTURE7);
  g.bindTexture(g.TEXTURE_2D, sceneTex);
  g.generateMipmap(g.TEXTURE_2D);
  g.viewport(0, 0, cw, ch);
  g.disable(g.DEPTH_TEST);
  g.useProgram(Q);
  g.uniform2f(qu.outRes, cw, ch);
  g.uniform2f(qu.uvS, w / W0, h / H0);
  g.uniform1f(qu.time, t);
  g.uniform1f(qu.dream, dream);
  g.uniform1f(qu.bloomAmt, pal.bloom);
  g.uniform1f(qu.sat, lerp(1, pal.sat, 0.5 + 0.5 * dream));
  g.uniform1f(qu.expo, lerp(1, pal.expo, dream));
  g.uniform3fv(
    qu.lift,
    pal.lift.map(x => x * (0.4 + dream)),
  );
  g.uniform3fv(qu.haze, pal.fog);
  const cr = c.getBoundingClientRect(),
    k = cw / cr.width;
  const GA = new Float32Array(48),
    GR = new Float32Array(12),
    GX = new Float32Array(24);
  {
    let si = 0;
    for (const el of glassEls) {
      if (si > 11 || SHOT) break;
      // 안 보이는 것은 크기만 보고 바로 넘김 (매 장면 모양을 다 물어보면 느림)
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.top > innerHeight || r.bottom < 0) continue;
      if (
        ((panelOpen || Cam.on || Sheets.id) && el.closest('#topbar')) ||
        (Fly.hold && el.id === 'pen') || // 편지를 접는 동안 멈춰 둘 장면에 걷히는 중인 창이 찍히지 않게
        ((el.id === 'bubBox' || el.id === 'ltbBox') && +getComputedStyle(el.parentNode).opacity < 0.3)
      )
        continue;
      const cs0 = getComputedStyle(el);
      if (+cs0.opacity < 0.05 || cs0.visibility === 'hidden') continue;
      GA.set([(r.left - cr.left) * k, (cr.bottom - r.bottom) * k, r.width * k, r.height * k], si * 4);
      GR[si] = Math.min(parseFloat(el.dataset.glass) || r.height / 2, r.height / 2, r.width / 2) * k;
      if (el.dataset.gx) GX.set(el.dataset.gx.split(',').map(Number), si * 2);
      si++;
    }
  }
  g.uniform4fv(qu.glassA, GA);
  g.uniform1fv(qu.glassRA, GR);
  g.uniform2fv(qu.glassX, GX);
  g.uniform4f(qu.gP, GLASS.lens, GLASS.blur, GLASS.tint, GLASS.rim);
  g.uniform1f(qu.gShadow, GLASS.shadow);
  g.drawArrays(g.TRIANGLES, 0, 3);
  if (!SHOT) cellStep();
  g.useProgram(P);
  g.enable(g.DEPTH_TEST);
}
