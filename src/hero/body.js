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
// 털실 목도리: 목에 두 번 감고 뒤에서 한 번 묶어 두 가닥을 늘어뜨림. 가닥은 등을 타고 내려오고, 달리거나 뛰면 뒤로 날림
//   y0 몸이 오르내린 만큼, S 앉은 정도
const ST = 0.0125, // 코 하나의 너비
  RW = 0.0105, // 단 하나의 높이
  TAIL = new Float32Array(4 * 25);
function scarf(t, y0, S) {
  // 색은 MATR에 담음: 16 + 24비트 색의 윗자리들 (한 색에 6비트)
  const cc = LK.sc;
  MATR = 16 + (cc >> 18) * 4096 + ((cc >> 10) & 63) * 64 + ((cc >> 2) & 63);
  const knit = (fn, n, m) => bodySurface(fn, n, m, 0, true);
  // 목에 감은 한 바퀴. 납작한 뜨개를 접어 감아서 위아래로 도톰하고, 접힌 자리마다 눌림
  const wrap = (R0, y, hh, th, dip, ph, slant) => {
    const col = Math.round((hh * 4.6) / ST),
      row = Math.round((R0 * T) / RW);
    knit(
      (a, v0) => {
        const q = v0 * T,
          c0 = cos(q),
          s0 = sin(q),
          fold = 0.5 + 0.5 * sin(a * 3 + ph + 0.6 * sin(a + ph)),
          // 접힌 결: 둘레를 따라 비스듬히 흐르는 얕은 골
          cre = 0.0055 * sin(q * 2 + a * 2 + ph) * (c0 > 0 ? 1 : 0.3),
          rr = R0 + th * (0.8 + 0.6 * fold) * c0 * (1 - 0.22 * s0) + cre + 0.006 * sin(a * 2 + ph) + 0.003 * sin(a * 5 + ph),
          yy = y0 + y - dip * (0.5 + 0.5 * cos(a)) + slant * sin(a + ph) + hh * (0.8 + 0.34 * fold) * s0 + 0.005 * sin(a * 4 - ph);
        return [sin(a) * rr, yy, cos(a) * rr * 0.95 - 0.018, v0 * col, (a / T) * row, 99];
      },
      44,
      14,
    );
  };
  wrap(0.141, 0.492, 0.044, 0.036, 0.02, 0.4, 0.004);
  wrap(0.13, 0.541, 0.043, 0.034, 0.008, 2.5, -0.005);
  const go = clamp(motion * (1 - S) + Jump.k * 0.55 * (1 - S)),
    sway = clamp(turnV * 0.35, -0.5, 0.5),
    x0 = 0.058;
  // 매듭: 가닥 위로 한 번 넘겨 조인 자리
  knit(
    (a, v0) => {
      // 옆으로 누운 도톰한 고리. 뜨개 결도 옆으로 흐름
      const q = PI * v0,
        r = Math.pow(sin(q), 0.75),
        h = 0.034 * r * (1 + 0.14 * sin(q * 2 + 0.6));
      return [x0 + 0.008 - cos(q) * 0.05, 0.504 + y0 + cos(a) * h - 0.006 * cos(q), -0.176 + sin(a) * 0.029 * r, (a / T) * 14, v0 * 10, 99];
    },
    20,
    12,
  );
  for (let i = 0; i < 2; i++) {
    // 가닥의 가운데 선: 매듭에서 시작해 조금씩 방향을 틀며 내려감
    const N = 18,
      len = i ? 0.235 : 0.3,
      w = 0.041,
      hang = 0.4 - 0.06 * i, // 등을 타고 내려오는 기울기
      dir = i ? 1 : -1;
    let x = x0 + (i ? 0.03 : -0.006),
      y = 0.492 + y0,
      z = -0.168 - 0.012 * (1 - i);
    const x00 = x;
    for (let k = 0; k <= N; k++) {
      const u = k / N,
        fly = (1.28 - 0.2 * i) * go * (1 - 0.3 * u) + 0.2 * go * sin(t * 9 - u * 5 + i * 1.9) * u,
        th = lerp(hang, 0, S * u) + fly + 0.03 * sin(t * 1.7 - u * 3 + i * 1.7) * u * (1 - go);
      TAIL[k * 4] = x00 + dir * 0.03 * u + dir * 0.02 * u * u * (1 - go) + sway * u * u * 0.3 + 0.022 * sin(t * 6.3 - u * 4 + i) * u * go;
      TAIL[k * 4 + 1] = y;
      TAIL[k * 4 + 2] = z;
      TAIL[k * 4 + 3] = th;
      const d = len / N;
      y -= cos(th) * d;
      z -= sin(th) * d;
      if (y < 0.03 + 0.008 * i) {
        // 앉으면 끝이 땅에 닿아 뒤로 눕음
        z -= (0.03 + 0.008 * i - y) * 0.9;
        y = 0.03 + 0.008 * i;
      }
    }
    const at = (u, s0, out) => {
      const f = clamp(u) * N,
        k = Math.min(N - 1, Math.floor(f)),
        e = f - k,
        o = k * 4,
        g0 = j => lerp(TAIL[o + j], TAIL[o + 4 + j], e),
        th = g0(3);
      const over = Math.max(0, u - 1) * len;
      return [g0(0) + s0, g0(1) - cos(th) * over + sin(th) * out, g0(2) - sin(th) * over - cos(th) * out];
    };
    const rows = Math.round(len / RW);
    knit(
      (a, v0) => {
        // 위는 매듭에 모이고 아래로 펴짐. 가운데가 살짝 도톰한 납작한 띠
        const sa = sin(a),
          ca = cos(a),
          ww = w * (0.7 + 0.3 * smooth(0, 0.35, v0)) * (v0 < 0.02 ? 0.8 : 1),
          bx = Math.sign(sa) * Math.pow(abs(sa), 0.7) * ww,
          bz = Math.sign(ca) * Math.pow(abs(ca), 0.6) * 0.0095 + 0.005 * sin(bx * 62 + i * 2 + v0 * 2) * (0.4 + v0),
          p = at(v0, bx, bz);
        p.push(bx / ST + 40.5, v0 * rows, (1 - v0) * rows);
        return p;
      },
      16,
      N,
    );
    // 양 끝을 막는 마지막 단과 술
    knit((a, v0) => { const sa = sin(a), p = at(1, Math.sign(sa) * Math.pow(abs(sa), 0.7) * w * (1 - v0), cos(a) * 0.0095 * (1 - v0) + 0.005 * sin(sa * w * 62 + i * 2 + 2) * 1.4); p.push(0.5, 0.5, 0.2); return p; }, 16, 1);
    for (let f = 0; f < 7; f++) {
      const fx = ((f + 0.5) / 7) * 2 - 1,
        fl = 0.036 + 0.007 * sin(f * 2.4 + i * 3),
        bend1 = 0.006 * sin(f * 4.1 + i) + 0.004 * sin(t * 3 + f);
      knit(
        (a, v0) => {
          const r = 0.0052 * (v0 < 0.01 ? 0.7 : 1 - 0.25 * v0) * (1 + 0.22 * sin(v0 * 9)) * (v0 > 0.99 ? 0.5 : 1),
            p = at(0.995 + (v0 * fl) / len, fx * w * 0.9 + bend1 * v0 + sin(a) * r, cos(a) * r + 0.005 * sin(fx * w * 56 + i * 2 + 2) * 1.4);
          p.push(a / PI, v0 * 7, -1);
          return p;
        },
        6,
        4,
      );
    }
  }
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
  if (!Look.sn) scarf(t, b + dn, S);
  MATR = 0;
  headW = world([Body.lx * 0.66, 0.86 + b + dn, Body.lz * 0.66]);
  headYaw = angle;
  origin = null;
  K = 7;
  Body.on = false;
  return Body.buf.subarray(0, Body.n);
}
