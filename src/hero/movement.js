// 정령 이동, 충돌, 앉기
// Damped movement, distance-driven gait and a separate follow rig.
let vx = 0,
  vz = 0,
  cx = 0,
  cz = 0,
  cy = Hland(0, 0) + 0.56,
  range = 12.6,
  rangeF = 12.6,
  camK = 99,
  HY = Hland(0, 0);
const obstacles = [...rocks.map(([x, z]) => [x, z, 0.72])];
function deflect(x, z) {
  const near = [];
  propObstacles(x, z, near);
  for (const [a, b, r] of obstacles.concat(near)) {
    const d = hypot(x - a, z - b);
    if (d < r && d > 0.0001) {
      let theta = Math.atan2(z - b, x - a);
      if (abs((x - a) * vz - (z - b) * vx) < 0.035) theta += Math.min(0.09, hypot(x - X, z - Z) * 0.8);
      x = a + cos(theta) * r;
      z = b + sin(theta) * r;
    }
  }
  return [x, z];
}
let runK = 0,
  manualSit = false,
  cameraY = cy,
  idleT = 0,
  sit = 0,
  sitTarget = 0,
  waterDir = null,
  waterScan = 0;
function scanWater() {
  let sx = 0,
    sz = 0,
    hit = 0;
  for (let r of [1.1, 1.9, 2.7])
    for (let i = 0; i < 16; i++) {
      const a = (i * T) / 16,
        x = X + sin(a) * r,
        z = Z + cos(a) * r;
      if (floorAt(x, z) < -0.46) {
        sx += sin(a);
        sz += cos(a);
        hit++;
      }
    }
  waterDir = hit >= 2 ? Math.atan2(sx, sz) : null;
}
function update(dt) {
  let key = (a, b) => keys[a] || keys[b] || 0,
    x = dx + key('d', 'arrowright') - key('a', 'arrowleft'),
    z = dz + key('s', 'arrowdown') - key('w', 'arrowup');
  let m = hypot(x, z);
  if (keys.r) home();
  targetYaw += ((keys.q ? 1 : 0) - (keys.e ? 1 : 0)) * dt * 1.7;
  targetTilt = clamp(targetTilt + ((keys.f ? 1 : 0) - (keys.t ? 1 : 0)) * dt, -0.09, 1.44);
  if (keys.q || keys.e || keys.t || keys.f) lastCam = performance.now();
  const fwd = m > 0.04 ? clamp(-z / m, 0, 1) : 0;
  if (m > 0.04 && motion > 0.15 && !panelOpen && !UI.editMode && performance.now() - lastCam > 2500) {
    const k = 1 - Math.exp(-dt * 1.6 * motion * (0.25 + 0.75 * fwd));
    targetYaw += wrapA(angle + PI - targetYaw) * k;
    targetTilt = lerp(targetTilt, restTilt(REC_TILT), k);
    zoom = lerp(zoom, 1, k * 0.6);
    walkedAt = performance.now();
  } else if (walkedAt > lastCam && !panelOpen && !UI.editMode && !Cam.on) {
    const k = 1 - Math.exp(-dt * 1.1 * (1 - smooth(0.03, 0.3, motion)));
    targetTilt = lerp(targetTilt, restTilt(IDLE_TILT), k);
  }
  if (!UI.editMode && !panelOpen && !Cam.on && (Space.inP || Space.ground !== 'meadow') && performance.now() - lastCam > 2200)
    targetTilt = lerp(targetTilt, restTilt(IDLE_TILT), 1 - Math.exp(-dt * 1.3));
  let ease = 1 - Math.exp(-15 * dt);
  yaw = lerp(yaw, targetYaw, ease);
  tilt = lerp(tilt, targetTilt, ease);
  [x, z] = [x * cos(yaw) + z * sin(yaw), z * cos(yaw) - x * sin(yaw)];
  runK = lerp(runK, keys.shift && m > 0.04 ? 1 : 0, 1 - Math.exp(-dt * 6));
  let speed = (3.03 * (1 + 0.95 * runK)) / Math.max(m, 1),
    blend = 1 - Math.exp(-dt * (m > 0.04 ? 15 : 23));
  vx = lerp(vx, x * speed, blend);
  vz = lerp(vz, z * speed, blend);
  if (sit > 0.05 && m > 0.04) sitTarget = 0;
  let oldX = X,
    oldZ = Z;
  let [nx, nz] = deflect(X + vx * dt, Z + vz * dt);
  if (!structHit(X, Z, HY)) {
    const ok = (x, z) => !structHit(x, z, HY) && floorAt(x, z) > HY - (Jump.air ? 3.2 : 0.8);
    if (!ok(nx, nz)) [nx, nz] = slideWalk(nx, nz, ok);
  } // 벽에 막히고, 높은 턱에서는 안 떨어짐
  if (floorAt(nx, nz) < -0.3) {
    if (floorAt(nx, Z) >= -0.3) nz = Z;
    else if (floorAt(X, nz) >= -0.3) nx = X;
    else {
      nx = X;
      nz = Z;
    }
  }
  X = nx;
  Z = nz;
  let distance = hypot(X - oldX, Z - oldZ);
  if (distance > 0.0001) {
    let a = Math.atan2(X - oldX, Z - oldZ) - angle;
    angle += Math.atan2(sin(a), cos(a)) * (1 - Math.exp(-dt * 11));
    step += (distance * 5.33) / (1 + 0.75 * runK);
  }
  motion = lerp(motion, clamp(distance / Math.max(0.0001, dt * 2.9)), blend);
  turnV = lerp(turnV, wrapA(angle - lastAngle) / Math.max(dt, 0.001), 1 - Math.exp(-dt * 4));
  lastAngle = angle;
  idleT = m < 0.04 && motion < 0.06 ? idleT + dt : 0;
  if ((waterScan -= dt) < 0) {
    waterScan = 0.3;
    scanWater();
  }
  if (m > 0.04) manualSit = false;
  if (panelOpen) idleT = 0;
  sitTarget = (idleT > 0.7 && waterDir !== null) || (idleT > 7 && Space.ground !== 'water') || manualSit ? 1 : 0;
  sit = lerp(sit, sitTarget, 1 - Math.exp(-dt * (sitTarget ? 2.6 : 5)));
  if (sitTarget && waterDir !== null) angle += wrapA(waterDir - angle) * (1 - Math.exp(-dt * 3));
  let lag = 1 - Math.exp(-dt * 5.5);
  let low = 1 - smooth(0.02, 0.83, tilt),
    follow = 0.31 * (1 - low);
  const railCam=typeof WishUI!=='undefined'&&Sheets.id==='wishSheet'&&WishUI.p;
  const ef = railCam?[railCam.x,railCam.z]:UI.editMode&&Edit.focus,
    fl = ef ? 1 - Math.exp(-dt * 14) : lag;
  cx = lerp(cx, ef ? ef[0] : X + vx * 0.106 - sin(yaw) * follow, fl);
  cz = lerp(cz, ef ? ef[1] : Z + vz * 0.106 - cos(yaw) * follow, fl);
  cy = lerp(
    cy,
    railCam ? railCam.y-.49*railCam.s : floorAt(ef ? ef[0] : X, ef ? ef[1] : Z) +
      0.54 +
      Math.min(0.92, range * 0.164) * low * (panelOpen ? 0 : 1) +
      (panelOpen ? Me.up - (Me.shift * range) / FOC : 0),
    1 - Math.exp(-dt * 8),
  );
  const meF = rangeF;
  rangeF = lerp(
    rangeF,
    Math.max(lerp(2.35, 1.7, Space.inK), ((14.85 - low * 10.12 + 0.28 * motion) / zoom) * lerp(1, 0.92, Space.inK)),
    lag,
  );
  if (panelOpen) rangeF = lerp(meF, clamp(Me.range / zoom, 2, 9), lag);
  if(railCam)rangeF=lerp(meF,6.5*railCam.s,lag);
  range = rangeF;
  let climb = tilt;
  if (!panelOpen && !railCam)
    for (let i = 1; i <= 8; i++) {
      let r = (range * i) / 8;
      let floor = Math.max(-0.46, H(cx + sin(yaw) * r * cos(tilt), cz + cos(yaw) * r * cos(tilt)));
      climb = Math.max(climb, Math.asin(clamp((floor + 0.26 - cy) / r, -1, 0.98)));
    }
  look = climb;
  cameraY = cy;
  if (!UI.editMode && !railCam) {
    const m = structRay([cx, cy, cz], [sin(yaw) * cos(look), sin(look), cos(yaw) * cos(look)], rangeF + 0.1);
    camK = m < camK ? m : lerp(camK, m + 0.1, 1 - Math.exp(-dt * 3.5));
    range = Math.max(0.8, Math.min(rangeF, camK));
  } else camK = 99;
  // The sizing gesture owns the projection until release; camera easing must not feed back into the drag.
  if(typeof hd!=='undefined'&&hd?.cam){
    ({cx,cz,cy,cameraY,range,rangeF,yaw,look,tilt}=hd.cam);
  }
  if (todTarget === null) hour = (hour + dt * flowRate) % 24;
  else {
    let d = todTarget - hour;
    hour += d * (1 - Math.exp(-dt * (sliding ? 9 : 4)));
    if (abs(d) < 0.003 && !sliding) {
      hour = todTarget;
      todTarget = null;
    }
  }
  if (!sliding && document.activeElement !== timeRange) timeRange.value = hour;
  dream = lerp(dream, dreamT, 1 - Math.exp(-dt * 2.5));
}
