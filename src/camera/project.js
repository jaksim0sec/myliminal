// 월드 좌표 → 화면 좌표 (피킹·패널 위치에 공용)
function project(p) {
  const e = camPos(p),
    dep = -e[2];
  if (dep < 0.15) return null;
  const r = c.getBoundingClientRect(),
    asp = r.width / r.height;
  return {
    x: r.left + (((e[0] * FOC) / asp / dep) * 0.5 + 0.5) * r.width,
    y: r.top + (0.5 - ((e[1] * FOC) / dep) * 0.5) * r.height,
    s: (FOC / dep) * 0.5 * r.height,
    dep,
  };
}
// 화면 좌표 → 지면 위 점 (소품 드래그 배치용). ok=false면 물 속
// 화면 좌표 → 카메라에서 나가는 월드 광선
const rayView = () => ({ rect: c.getBoundingClientRect(), foc: FOC, yaw, look, cx, cz, range, cameraY });
function camRay(px, py, view = rayView()) {
  const { rect: r, foc, yaw, look, cx, cz, range, cameraY } = view,
    asp = r.width / r.height,
    nx = ((px - r.left) / r.width) * 2 - 1,
    ny = 1 - ((py - r.top) / r.height) * 2;
  const ex = (nx * asp) / foc,
    ey = ny / foc,
    ez = -1,
    cyw = cos(yaw),
    syw = sin(yaw),
    cl = cos(look),
    sl = sin(look);
  const vy = ey * cl + ez * sl,
    vv = -ey * sl + ez * cl,
    vx = ex * cyw + vv * syw,
    vz = -ex * syw + vv * cyw,
    Ln = hypot(vx, vy, vz),
    d = [vx / Ln, vy / Ln, vz / Ln];
  const o = [cx + range * sin(yaw) * cos(look), cameraY + range * sin(look), cz + range * cos(yaw) * cos(look)];
  return { o, d };
}
function rayGround(px, py) {
  const { o, d } = camRay(px, py);
  let ta = 0,
    tb = 0.3;
  for (let k = 0; k < 240 && tb < 140; k++) {
    const p = [o[0] + d[0] * tb, o[1] + d[1] * tb, o[2] + d[2] * tb];
    if (p[1] < Math.max(H(p[0], p[2]), -0.46)) {
      for (let b = 0; b < 12; b++) {
        const m = (ta + tb) / 2,
          q = [o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m];
        if (q[1] < Math.max(H(q[0], q[2]), -0.46)) tb = m;
        else ta = m;
      }
      const x = o[0] + d[0] * tb,
        z = o[2] + d[2] * tb;
      return { x, z, ok: H(x, z) > -0.32 };
    }
    ta = tb;
    tb += 0.15 + tb * 0.03;
  }
  return null;
}
