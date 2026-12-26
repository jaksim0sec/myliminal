// 내 정령의 겉모습 상태. 기기별로 저장(방문할 때도 이 모습으로 감)
//   {mat 머리 재질, hat 모자, hd 머리색, hc 모자색, dr 옷색, sc 목도리색, sh 신발색, sn 목도리 벗음}  색 null = 원래 색
// 꾸민 적 없이 무작위로 받은 정령이라는 표시 (남의 공간에 먼저 들른 사람)
const RAND_KEY = 'meadow-spirit-rand';
const LOOK0 = { mat: '1', hat: 'baker-boy-cap', hd: null, hc: null, dr: null, sc: null, sh: null, sn: false };
const MATS = '이끼 유리구슬 털실 플리스 가죽 인형 솜 점토 고무'.split(' '),
  HATS = [
    ['none', '없음'],
    ['baker-boy-cap', '빵모자'],
    ['beanie', '비니'],
    ['fashion-cap', '캡'],
    ['headphones', '헤드셋'],
  ];
const MAT_AVG = [0.26, 0.8, 0.72, 0.86, 0.54, 0.74, 0.9, 0.5, 0.46]; // 재질 원래 밝기 (물들일 때 기준)
let Look = { ...LOOK0 },
  LK = {},
  bobT = 9;
const c01 = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255].map(x => x / 255);
// 원래 색들 사이의 명암 관계는 그대로 두고 색만 바꿈
function lookLK(L) {
  const rel = (k, base, to) => {
    if (to === null) return k;
    const a = c01(k),
      b = c01(base),
      t = c01(to);
    return a.reduce((s, x, i) => (s << 8) | clamp(Math.round(255 * Math.min(1, (t[i] * x) / Math.max(b[i], 0.02))), 0, 255), 0);
  };
  const D = 0xffefc5,
    S = 0xd92318;
  return {
    d0: rel(D, D, L.dr),
    d1: rel(0xffedbf, D, L.dr),
    d2: rel(0xf8e2b0, D, L.dr),
    d3: rel(0xc9b48a, D, L.dr),
    d4: rel(0xf3e0b4, D, L.dr),
    s0: rel(S, S, L.sc),
    s1: L.sc === null ? 0xe12a1c : L.sc,
    s2: L.sc === null ? 0xd2221a : rel(0xd0d0d0, 0xdcdcdc, L.sc),
    s3: L.sc === null ? 0xc01d13 : rel(0xc0c0c0, 0xdcdcdc, L.sc),
    s4: L.sc === null ? 0xe0281b : L.sc,
    sh: L.sh === null ? 0x994523 : L.sh,
  };
}
function lookEnv(L) {
  const dye = c => (c === null ? [1, 1, 1, 0] : [...c01(c), 1]);
  return { matDye: dye(L.hd), hatDye: dye(L.hc), matAvg: MAT_AVG[+L.mat] || 0.7 };
}
function lookColors() {
  LK = lookLK(Look);
  if (typeof costume !== 'undefined' && costume) costume.setEnv(lookEnv(Look));
}
function cleanLook(s) {
  const o = { ...LOOK0 };
  if (s && typeof s === 'object')
    for (const k in LOOK0)
      if (k in s)
        o[k] =
          k === 'sn'
            ? !!s[k]
            : k === 'mat' || k === 'hat'
              ? String(s[k])
              : s[k] === null || !Number.isFinite(s[k])
                ? null
                : clamp(s[k] | 0, 0, 0xffffff);
  if (!MATS[+o.mat]) o.mat = '1';
  if (!HATS.some(h => h[0] === o.hat)) o.hat = LOOK0.hat;
  return o;
}
// 모자는 읽는 데 시간이 걸려서, 빨리 여러 번 골라도 마지막에 고른 것으로 맞춤
let hatBusy = false;
async function hatSync() {
  if (hatBusy || !costume) return;
  hatBusy = true;
  try {
    while (costume.hat() !== Look.hat) {
      const k = Look.hat;
      await costume.selectAccessory(k);
      if (costume.hat() !== k) break;
    }
  } finally {
    hatBusy = false;
    document.body.classList.remove('hatting');
  }
}
function setLook(patch, quiet) {
  Object.assign(Look, patch);
  if (!MATS[+Look.mat]) Look.mat = '1';
  if (!HATS.some(h => h[0] === Look.hat)) Look.hat = LOOK0.hat;
  mat.value = Look.mat;
  lookColors();
  if (costume && costume.hat() !== Look.hat) {
    document.body.classList.add('hatting');
    hatSync();
  }
  if (!quiet) {
    bobT = 0;
    try {
      if (!First.on) localStorage.removeItem(RAND_KEY);
      localStorage.setItem(spiritKey(), JSON.stringify(Look));
    } catch (_) {}
    netDirty();
  }
  if (typeof meUI === 'function') meUI();
}
function lookBoot() {
  try {
    const s = JSON.parse(localStorage.getItem('meadow-spirit-v1') || 'null');
    if (!s) Object.assign(Look, randomLook());
    else
      for (const k in LOOK0)
        if (k in s)
          Look[k] =
            k === 'sn'
              ? !!s[k]
              : k === 'mat' || k === 'hat'
                ? String(s[k])
                : s[k] === null || !Number.isFinite(s[k])
                  ? null
                  : clamp(s[k] | 0, 0, 0xffffff);
  } catch (_) {}
  setLook({}, true);
}
// 색 만들기: h 색상 0~1, t 톤 0(어둡게)~1(파스텔)
function toneColor(h, t) {
  const s = t < 0.55 ? 0.7 : lerp(0.7, 0.1, (t - 0.55) / 0.45),
    l = t < 0.55 ? lerp(0.1, 0.55, t / 0.55) : lerp(0.55, 0.93, (t - 0.55) / 0.45),
    f = n => {
      const k = (n + h * 12) % 12;
      return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
  return [f(0), f(8), f(4)].reduce((a, x) => (a << 8) | clamp(Math.round(x * 255), 0, 255), 0);
}
function colorTone(c) {
  const [r, g0, b] = c01(c),
    mx = Math.max(r, g0, b),
    mn = Math.min(r, g0, b),
    l = (mx + mn) / 2,
    d = mx - mn;
  let h = 0;
  if (d > 0.004) h = (mx === r ? ((g0 - b) / d + 6) % 6 : mx === g0 ? (b - r) / d + 2 : (r - g0) / d + 4) / 6;
  return [h, l < 0.55 ? clamp((l - 0.1) / 0.45) * 0.55 : 0.55 + clamp((l - 0.55) / 0.38) * 0.45];
}
// 무작위: 고른 색상환 하나를 중심으로 어울리는 색끼리. 절반쯤은 팔레트 색
function randomLook() {
  const R = Math.random,
    pick = a => a[Math.floor(R() * a.length)],
    h = R(),
    near = () => (h + (R() < 0.5 ? 0.5 : 0.08) + (R() - 0.5) * 0.08 + 1) % 1,
    mix = (h, t) => (R() < 0.5 ? pick(ME_PAL) : toneColor(h, t));
  const m = Math.floor(R() * 9);
  return {
    mat: String(m),
    hat: pick(HATS)[0],
    hd: m < 2 || R() < 0.6 ? null : mix(R(), 0.6 + R() * 0.3),
    hc: R() < 0.35 ? null : mix(near(), 0.2 + R() * 0.6),
    dr: R() < 0.4 ? null : mix(h, 0.72 + R() * 0.25),
    sc: R() < 0.35 ? null : mix(near(), 0.4 + R() * 0.35),
    sh: R() < 0.5 ? null : toneColor(h, 0.15 + R() * 0.4),
    sn: R() < 0.2,
  };
}
