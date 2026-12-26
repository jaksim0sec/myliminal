// 정령 몸체 지오메트리
let headW = [0, 1, 0],
  headYaw = 0;
// roll: 소매를 팔 방향으로 눕히는 각도 (점프할 때 팔이 옆으로 들리면 통도 같이 돌아야 납작해지지 않음)
function sleeve(x, y, z, u, t, s, w, r, side, roll = 0) {
  const rc = cos(roll),
    rs = sin(roll);
  const rad = (a, b) =>
      w + (r - w) * Math.pow(b, 1.35) + (0.0042 * sin(a * 6 + b * 5 + side) + 0.0025 * sin(a * 11 - side * 2)) * b,
    wav = a => 0.007 * sin(a * 5 + side * 1.3) + 0.003 * sin(a * 9);
  const turn = (o, h, v, d) => [o[0] + h * rc - v * rs, o[1] + h * rs + v * rc, o[2] + d];
  const P = (a, b, k = 1, dy = 0) => {
    const rr = rad(a, b) * k;
    return turn([x + (u - x) * b, y + (t - y) * b, z + (s - z) * b], sin(a) * rr, wav(a) * Math.pow(b, 5) + dy, cos(a) * rr);
  };
  surface((a, b) => P(a, b), 32, 6, LK.d1);
  surface(
    (a, v) => {
      const p = P(a, 1),
        rr = 0.011 + 0.002 * sin(a * 7);
      return turn(p, sin(a) * rr * (cos(v * T) * 0.6 + 0.4), rr * sin(v * T) * 0.9, cos(a) * rr * (cos(v * T) * 0.6 + 0.4));
    },
    32,
    8,
    LK.d2,
  );
  surface((a, b) => P(a, 1 - b * 0.16, 0.9, 0.0), 28, 3, LK.d3);
}
function shoe(x, y, z, w, h, d, S) {
  const fl = -h * 0.42,
    smax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;
  surface(
    (a, b) => {
      const yy = smax(-h * cos(PI * b), fl, 0.022),
        r = sin(PI * b);
      return [x + w * sin(a) * r, y - fl + 0.002 + yy, z + d * cos(a) * r];
    },
    28,
    14,
    LK.sh,
  );
}
let turnV = 0,
  lastAngle = 0;
// 만든 몸의 정점을 돌려줌. 다음에 부르면 같은 자리에 덮어쓰므로 바로 올려서 써야 함
function spirit(t) {
  K = 6;
  Body.on = true;
  Body.n = 0;
  const S = sit,
    walk = sin(step) * motion * (1 - S),
    b =
      0.015 * sin(t * 2.5) + walk * walk * 0.043 + (bobT < 1.2 ? 0.055 * sin(bobT * 11) * Math.exp(-bobT * 3.6) : 0) + jumpBob(),
    dn = -0.165 * S;
  // 걷는 쪽으로 숙이고, 딛는 발 쪽으로 무게가 옮겨 가고, 돌 때는 안쪽으로 기욺
  const go = motion * (1 - S);
  Body.lz = go * (0.13 + 0.07 * runK) - 0.1 * Jump.k * (1 - S);
  Body.lx = go * 0.055 * cos(step) - clamp(turnV * 0.022, -0.13, 0.13) * (0.35 + go);
  origin = [X, HY, Z];
  for (let i of [-1, 1]) {
    const fz = lerp(i * walk * 0.187, 0.2, S),
      fx = lerp(i * 0.113, i * 0.125, S);
    let foot = world([fx, 0, fz]);
    let y =
      (Jump.k > 0.02
        ? lerp(Jump.air ? 0 : floorAt(foot[0], foot[2]) - origin[1], 0.055 + i * 0.03, Jump.k)
        : floorAt(foot[0], foot[2]) - origin[1]) +
      Math.max(0, i * cos(step) * motion) * 0.127 * (1 - S);
    rod(
      i * 0.097,
      0.33 + b + dn,
      -0.055,
      fx,
      lerp(0.092, 0.07, S) + y,
      lerp(-0.03 + i * walk * 0.187, fz, S),
      0.056,
      0.047,
      0xffdda8,
    );
    shoe(fx, y, fz, 0.084, lerp(0.075, 0.105, S), lerp(0.123, 0.085, S), S);
    // 점프: 팔을 머리 쪽이 아니라 몸 바깥으로 벌림 (위로만 들면 손이 머리와 목도리를 뚫음)
    const J = Jump.k * (1 - S),
      hx = lerp(lerp(i * 0.254, i * 0.27, S), i * 0.345, J),
      hy = lerp(lerp(0.328 + b, 0.14, S) + dn * (1 - S), 0.43 + b, J),
      hz = lerp(lerp(-0.026 - i * walk * 0.155, -0.17, S), -0.04, J);
    sleeve(i * 0.11, 0.535 + b + dn, -0.05, hx, hy, hz, 0.056, 0.09, i, i * J * 1.05);
    ball(lerp(lerp(i * 0.26, i * 0.275, S), i * 0.358, J), hy - 0.008 * S - 0.006 * J, hz, 0.064, 0.077 - 0.01 * J, 0.068, 0xffdaa8, 20);
  }
  surface(
    (a, u) => [sin(a) * (0.238 - 0.133 * u), 0.215 + b + dn + u * 0.36, cos(a) * (0.205 - 0.105 * u) - 0.06 + 0.05 * u],
    36,
    10,
    LK.d0,
  );
  surface((a, u) => [sin(a) * 0.238 * u, 0.215 + b + dn, cos(a) * 0.205 * u - 0.06], 36, 3, LK.d4);
  if (!Look.sn) {
    MATR = 1;
    const wrap = (R0, y0, tilt, ph, wd, th, col) =>
      surface(
        (a, v) => {
          const bunch = 0.5 + 0.5 * sin(a * 3 + ph),
            fold = 0.006 * sin(a * 7 + ph * 2) + 0.004 * sin(a * 12 - ph),
            cv = cos(v * T),
            sv = sin(v * T);
          const rr = R0 + fold + th * (1 + 0.9 * bunch) * cv * (1 + 0.25 * sin(v * T * 2 + a * 4)),
            yy = y0 + tilt * cos(a - 0.4) + wd * (0.8 + 0.35 * bunch) * sv + 0.004 * sin(a * 5 + ph);
          return [sin(a) * rr, yy, cos(a) * rr * 0.93 - 0.02];
        },
        48,
        12,
        col,
      );
    wrap(0.148, 0.5 + b + dn, 0.012, 0, 0.03, 0.024, LK.s0);
    wrap(0.14, 0.538 + b + dn, -0.01, 2.1, 0.024, 0.02, LK.s1);
    surface(
      (a, v) => {
        const r = 0.04 * (1 + 0.25 * sin(a * 4 + v * 6)),
          p = sin(PI * v);
        return [0.13 + sin(a) * r * p * 1.05, 0.5 + b + dn - 0.012 + (v - 0.5) * 0.07, -0.07 + cos(a) * r * p * 0.8];
      },
      24,
      12,
      LK.s2,
    );
    MATR = 2;
    const mo = motion,
      sway = clamp(turnV * 0.35, -0.5, 0.5);
    for (let i = 0; i < 2; i++) {
      const len = lerp(0.34, 0.5, mo) - i * 0.06,
        side = 0.13 + i * 0.02;
      surface(
        (a, u) => {
          const end = u > 0.82 ? Math.sqrt(Math.max(0, 1 - ((u - 0.82) / 0.18) ** 2)) : 1,
            wd = (0.052 + 0.012 * u) * (0.25 + 0.75 * end),
            th = 0.007 + 0.004 * (1 - u);
          const back = u * len * (0.35 + 0.65 * mo),
            drop = u * u * (0.32 - 0.12 * mo) + u * 0.06,
            wave = 0.018 * sin(t * 2.1 - u * 3.2 + i * 1.7) * u * (0.4 + 0.6 * mo);
          const sx = side + u * (0.05 + i * 0.03) + sway * u * u * 0.35 + wave * 0.6;
          return [
            sx + sin(a) * wd,
            0.505 + b + dn - drop + cos(a) * th + wave * 0.3,
            -0.05 - back - 0.02 * i + cos(a) * th * 0.3,
          ];
        },
        10,
        20,
        i ? LK.s3 : LK.s4,
      );
    }
  }
  MATR = 0;
  headW = world([Body.lx * 0.66, 0.86 + b + dn, Body.lz * 0.66]);
  headYaw = angle;
  origin = null;
  K = 7;
  Body.on = false;
  return Body.buf.subarray(0, Body.n);
}
