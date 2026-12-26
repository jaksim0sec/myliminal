// 하루 주기 팔레트, 해·달 방향
// Day cycle palette: hour, zenith, horizon, sun glow, shade tint, lit tint, fog, cloud shade, valley mist, stars, lift, sat, bloom, exposure, mountain
const hx = v => rgb(v);
const PAL = [
  [
    0,
    0x070d24,
    0x1d2a4f,
    0x7f95c8,
    [0.16, 0.21, 0.36],
    [0.34, 0.42, 0.66],
    0x1b2648,
    0.15,
    0.28,
    1,
    [0.01, 0.015, 0.045],
    0.84,
    0.6,
    1,
    0x141d3c,
  ],
  [
    4.6,
    0x0d1534,
    0x3a3c6a,
    0x9a8ab8,
    [0.2, 0.22, 0.38],
    [0.4, 0.42, 0.62],
    0x2e3158,
    0.2,
    0.5,
    0.75,
    [0.02, 0.015, 0.045],
    0.9,
    0.55,
    1,
    0x262a50,
  ],
  [
    6.2,
    0x5b84c4,
    0xffc6ae,
    0xffb27a,
    [0.42, 0.44, 0.62],
    [1.02, 0.8, 0.66],
    0xf0cdbf,
    0.5,
    0.72,
    0,
    [0.05, 0.03, 0.045],
    1,
    0.65,
    1.03,
    0x8b7fa6,
  ],
  [
    8.5,
    0x4f9be8,
    0xe2f2f2,
    0xfff0d2,
    [0.4, 0.57, 0.68],
    [1.08, 1.03, 0.93],
    0xd6ebe8,
    0.9,
    0.36,
    0,
    [0.03, 0.05, 0.05],
    1.06,
    0.45,
    1.04,
    0x6e95a8,
  ],
  [
    12.5,
    0x2f86e8,
    0xe9f7ff,
    0xfffaf0,
    [0.395, 0.59, 0.69],
    [1.1, 1.045, 0.93],
    0xcde6e8,
    1,
    0.12,
    0,
    [0.03, 0.05, 0.06],
    1.08,
    0.46,
    1.06,
    0x6a92ab,
  ],
  [
    16,
    0x3a87dc,
    0xf6f0dc,
    0xffe6b8,
    [0.41, 0.56, 0.66],
    [1.12, 1, 0.85],
    0xdfe6dc,
    0.95,
    0.1,
    0,
    [0.04, 0.045, 0.04],
    1.06,
    0.46,
    1.04,
    0x7a92a0,
  ],
  [
    18.2,
    0x4c5ea8,
    0xff9a78,
    0xff8048,
    [0.4, 0.33, 0.52],
    [1.18, 0.74, 0.52],
    0xe6a690,
    0.7,
    0.3,
    0,
    [0.06, 0.03, 0.05],
    1.08,
    0.7,
    1.02,
    0x7a5f88,
  ],
  [
    19.6,
    0x1e2558,
    0x9a5a7c,
    0xc05a74,
    [0.25, 0.22, 0.42],
    [0.55, 0.42, 0.6],
    0x5c4568,
    0.3,
    0.35,
    0.4,
    [0.04, 0.02, 0.05],
    0.95,
    0.62,
    1,
    0x3a3058,
  ],
  [
    21,
    0x0a1130,
    0x24305a,
    0x8399cc,
    [0.17, 0.22, 0.38],
    [0.36, 0.44, 0.68],
    0x1f2a4e,
    0.15,
    0.26,
    1,
    [0.01, 0.015, 0.045],
    0.85,
    0.6,
    1,
    0x161f40,
  ],
];
PAL.push([24, ...PAL[0].slice(1)]);
function lerpAny(a, b, t) {
  return typeof a === 'number' ? lerp(a, b, t) : a.map((v, i) => lerp(v, b[i], t));
}
function palette(hour) {
  hour = ((hour % 24) + 24) % 24 || 0; // 정확히 24시면 표 끝을 넘어가 터졌음
  let i = 0;
  while (PAL[i + 1][0] <= hour) i++;
  const a = PAL[i],
    b = PAL[i + 1],
    t = smooth(0, 1, (hour - a[0]) / (b[0] - a[0]));
  const f = j => {
    let x = a[j],
      y = b[j];
    if (typeof x === 'number' && j !== 0 && [1, 2, 3, 6, 14].includes(j)) {
      x = hx(x);
      y = hx(y);
    }
    return lerpAny(x, y, t);
  };
  return {
    zen: f(1),
    hor: f(2),
    sun: f(3),
    amb: f(4),
    lit: f(5),
    fog: f(6),
    cloud: f(7),
    mist: f(8),
    stars: f(9),
    lift: f(10),
    sat: f(11),
    bloom: f(12),
    expo: f(13),
    mtn: f(14),
  };
}
const now = new Date();
let hour = now.getHours() + now.getMinutes() / 60,
  todTarget = null,
  dream = 0.65,
  dreamT = 0.65,
  flowRate = 1 / 3600,
  sliding = false;
timeRange.value = hour;
timeRange.oninput = () => {
  sliding = true;
  todTarget = +timeRange.value;
};
timeRange.onchange = () => {
  sliding = false;
  timeRange.blur();
};
addEventListener('pointerup', () => {
  sliding = false;
});
flow.onchange = () => {
  flowRate = flow.value === 'real' ? 1 / 3600 : +flow.value;
  if (flow.value === 'real' && typeof WORLD !== 'undefined' && WORLD.booted) {
    WORLD.timeSet = false;
    todTarget = worldHour();
  }
};
document.getElementById('dream').onchange = e => {
  dreamT = +e.target.value;
};
function sky(hour) {
  const th = ((hour - 6) / 12) * PI;
  const sunD = norm3([cos(th) * 0.95, sin(th) * 1.1, -0.62]),
    moonD = norm3([-cos(th) * 0.5, -sin(th) * 0.4, -0.85]);
  const day = smooth(-0.1, 0.07, sunD[1]);
  const L = norm3(mix3(moonD, sunD, day));
  return { sunD, moonD, L, day };
}
