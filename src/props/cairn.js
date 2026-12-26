// 돌탑: 손님이 돌을 하나씩 얹고 감. 이름도 글도 없이 다녀간 만큼 쌓임
//   서버에는 개수만 저장하고 모양은 순서대로 정해짐 → 누가 봐도 같은 돌탑
const CAIRN_START = 5, // 처음부터 놓여 있는 돌
  CAIRN_MAX = 46, // 그리는 돌 수 (개수는 계속 셈)
  Cairn = { n: 0, drop: 0, mine: false, say: 0 }, // say: 방금 얹었으면 잠깐 몇 번째인지 보여 줌
  CAIRN_KEY = 'meadow-stone-v1';
const CAIRN_CAPS = [7, 5, 4, 5, 3, 4, 4, 3, 4, 3, 4, 3];
const CAIRN_COLS = [0x8d8c88, 0x77787a, 0xa19c92, 0x6b6c6f, 0x96938c, 0xb4afa5, 0x7f7a72];
const cairnStones = (() => {
  const out = [];
  CAIRN_CAPS.forEach((cap, k) => {
    const a = k * 2.4 + 0.7,
      d = k ? 0.37 + k * 0.022 : 0,
      px = sin(a) * d,
      pz = cos(a) * d;
    let y = -0.02;
    for (let j = 0; j < cap && out.length < CAIRN_MAX; j++) {
      const q = m => hashI(out.length * 31 + m, 7177),
        r = (k ? 0.155 : 0.225) * (1 - j * (k ? 0.13 : 0.105)) * (0.94 + 0.12 * q(1)),
        h = r * (0.36 + 0.14 * q(2));
      out.push({
        x: px + (j ? (q(3) - 0.5) * r * 0.22 : 0),
        y: y + h,
        z: pz + (j ? (q(4) - 0.5) * r * 0.22 : 0),
        r,
        h,
        w: 0.8 + 0.18 * q(5),
        a: q(6) * T,
        sd: q(7) * 40,
        col: q(8) > 0.93 ? 0xe4e1d8 : CAIRN_COLS[Math.floor(q(9) * CAIRN_COLS.length)],
      });
      y += h * 1.86;
    }
  });
  return out;
})();
// 강가 조약돌: 납작한 공을 살짝 일그러뜨림
function cairnStone(s, y = s.y) {
  const cs = cos(s.a),
    sn = sin(s.a);
  MATR = 8; // 물에 닳은 돌
  surface(
    (a, b) => {
      const t = PI * b,
        k = 1 + 0.07 * sin(a * 2 + s.sd) * sin(t) + 0.05 * sin(a * 3 + s.sd * 1.7) * sin(t) ** 2,
        x = sin(a) * sin(t) * s.r * k,
        z = cos(a) * sin(t) * s.r * s.w * k;
      return [s.x + x * cs + z * sn, y + cos(t) * s.h, s.z - x * sn + z * cs];
    },
    26,
    14,
    mixHex(s.col, 0xffffff, 0.16),
  );
}
const cairnShown = () => Math.min(CAIRN_MAX, CAIRN_START + Cairn.n) - (Cairn.drop ? 1 : 0);
registerProp({
  id: 'cairn',
  name: '돌탑',
  cat: 'func',
  radius: 0.42,
  height: 1,
  scale: [0.7, 2.2],
  variant: () => String(cairnShown()),
  build: () => withKit(() => cairnStones.slice(0, cairnShown()).forEach(s => cairnStone(s))),
  paint: (p, flat) => {
    g.uniform1f(u('rotY'), p.yaw);
    g.uniform1f(u('objS'), p.s);
    g.uniform3f(u('shift'), p.x, p.y + (p._sink || 0), p.z);
    draw(propLod(propMesh(p), p));
    if (!Cairn.drop) return;
    const t = (performance.now() - Cairn.drop) / 620,
      y = t < 1 ? 0.75 * (1 - t * t) : 0;
    if (!Cairn.top) {
      const sa = A;
      A = [];
      withKit(() => cairnStone(cairnStones[cairnShown()]));
      Cairn.top = mesh(A);
      A = sa;
    }
    g.uniform3f(u('shift'), p.x, p.y + y * p.s, p.z);
    draw(Cairn.top);
    if (t >= 1 && !flat) cairnLand();
  },
});
function cairnTouch() {
  for (const p of Props.list) if (p.type === 'cairn') propTouchShadow(p);
}
function cairnLand() {
  Cairn.drop = 0;
  if (Cairn.top) g.deleteBuffer(Cairn.top[0]);
  Cairn.top = null;
  cairnTouch();
  try {
    navigator.vibrate && navigator.vibrate(18);
  } catch (_) {}
}
const stoneDay = () => (Net.name || 'here') + '|' + Math.floor((Date.now() + 32400000) / 86400000);
const stoneDevice = () => {
  const old = jget('meadow-stone-device', '');
  if (/^[a-f0-9]{24}$/.test(old)) return old;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
  jset('meadow-stone-device', id);
  return id;
};
function syncStones(n) {
  if (WORLD.preview || !Number.isSafeInteger(n) || n < 0) return;
  if (Cairn.day !== stoneDay()) {
    Cairn.mine = false;
    Cairn.day = stoneDay();
  }
  if (Cairn.drop || n <= Cairn.n) return;
  Net.stones = Cairn.n = n;
  cairnTouch();
  Near.key = '';
}
// 켤 때 서버가 준 개수를 넣음
function cairnBoot(n) {
  if (Cairn.top) g.deleteBuffer(Cairn.top[0]);
  Cairn.drop = 0;
  Cairn.top = null;
  Cairn.day = stoneDay();
  Cairn.n = Math.max(0, n | 0);
  Cairn.mine = jget(CAIRN_KEY, {})[Net.name || 'here'] === stoneDay();
}
async function cairnPut() {
  if (Cairn.mine || Cairn.drop) return;
  Cairn.mine = true;
  let n = Cairn.n + 1;
  if (Net.on && !WORLD.preview) {
    const r = await api('POST', wpath() + '/stone', { device: stoneDevice() }).catch(() => ({ code: 0 }));
    if (r.ok) n = r.j.stones;
    else if (r.code !== 429 || r.j?.error !== 'already') {
      Cairn.mine = false;
      toast('돌을 얹지 못했어요. 잠시 뒤에 다시 해 주세요');
      return;
    } else n = 0;
  }
  if (!WORLD.preview) jset(CAIRN_KEY, { ...jget(CAIRN_KEY, {}), [Net.name || 'here']: stoneDay() });
  if (!n) {
    toast('오늘은 이미 하나 얹었어요');
    return;
  }
  Cairn.n = n;
  if (!WORLD.preview) {
    Net.stones = n;
    if (!Net.on) jset('meadow-stones-n', n);
  }
  toast(n + '번째 돌을 얹었어요 🪨');
  const start = (Cairn.drop = performance.now());
  setTimeout(() => {
    if (Cairn.drop === start) cairnLand();
  }, 900);
  Cairn.say = performance.now() + 5000;
  Near.key = '';
}
// 주인이 돌아왔을 때: 그동안 달라진 것을 한 줄로
const SINCE_KEY = 'meadow-since-v1';
function sinceTell() {
  if (!mineOnline() || !Net.fresh) return;
  let a = jget(SINCE_KEY, null);
  if (!a || a.w !== Home.name) a = { v: 0, s: 0 }; // 만들고 처음 돌아온 때
  const b = { w: Home.name, v: Net.visits || 0, s: Cairn.n };
  jset(SINCE_KEY, b);
  const v = b.v - a.v,
    s = b.s - a.s;
  if (v < 1 && s < 1) return;
  const say = [v > 0 ? `그동안 ${v}명이 다녀갔어요` : '', s > 0 ? `돌이 ${s}개 늘었어요` : ''].filter(Boolean).join('. ');
  setTimeout(() => toast(say), 1300); // 여는 화면이 다 걷힌 뒤
}
