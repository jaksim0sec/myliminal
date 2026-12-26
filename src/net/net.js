// 저장소 연결. 서버가 있으면 서버로, 없으면(파일로 열었을 때) 이 기기 안에서 똑같이 흉내
//   서버가 심는 표시: <meta name="w" content="공간 이름">. 없으면 혼자 쓰는 상태
//   서버 규격은 worker/api.js 참고
const HOME_KEY = 'meadow-home-v1',
  SEEN_KEY = 'meadow-seen-v1';
const jget = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null') ?? d;
    } catch (_) {
      return d;
    }
  },
  jset = (k, v0) => {
    try {
      localStorage.setItem(k, JSON.stringify(v0));
      return true;
    } catch (_) {
      return false;
    }
  };
const Home = Object.assign({ name: '', key: '', title: '', desc: '', index: false, cover: '', bell: false }, jget(HOME_KEY, {})),
  homeSave = () => {
    if (!WORLD.guest || WORLD.preview) jset(HOME_KEY, Home);
  };
if (/[^0-9a-z_-]/.test(Home.name)) Home.name = ''; // 예전 한글 주소는 새로 정하게 함
const NM = document.querySelector('meta[name="w"]'),
  Net = { on: !!NM, name: NM ? NM.content : '', world: null, dirty: 0, busy: false };
async function api(m, path, body, auth) {
  const h = {};
  if (body !== undefined) h['content-type'] = 'application/json';
  if (auth) h.authorization = 'Bearer ' + (typeof auth === 'string' ? auth : Home.key);
  const r = await fetch('/api/' + path, { method: m, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  let j = null;
  try {
    j = await r.json();
  } catch (_) {}
  return { ok: r.ok, code: r.status, j: j || {} };
}
const wpath = () => 'w/' + encodeURIComponent(Net.name || Home.name);
const worldBody = () => ({
  props: Props.dump(),
  env: envDump(),
  tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
  spot: jget(SPOT_KEY, null) || spotNow(),
  look: { ...Look },
  face: Face.used ? faceCv.toDataURL('image/webp', 0.8) : '',
  title: Home.title,
  desc: Home.desc,
  index: !!Home.index,
  cover: Home.cover || '',
  at: Date.now(),
});
const mineOnline = () => Net.on && !WORLD.gone && Home.name && Home.key && !WORLD.guest;
function netDirty() {
  if (mineOnline()) Net.dirty = Net.dirty || 3.5;
}
async function netPush() {
  if (Net.busy) { Net.dirty = 1; return; }
  Net.dirty = 0;
  if (!mineOnline()) return;
  Net.busy = true;
  try {
    const b = worldBody(),
      f = b.face;
    if (f === Net.faceSent) delete b.face;
    const r = await api('PUT', wpath(), b, true);
    if (r.ok) {
      Net.faceSent = f;
      try {
        localStorage.removeItem(LOOK_NEW);
      } catch (_) {}
    }
    if (r.code === 401) toast('열쇠가 맞지 않아서 저장하지 못했어요');
    else if (!r.ok) Net.dirty = 15;
  } catch (_) {
    Net.dirty = 15;
  }
  Net.busy = false;
}
function netFrame(dt) {
  if (Net.dirty > 0 && (Net.dirty -= dt) <= 0) netPush();
  if ((Mail.t -= dt) < 0) {
    Mail.t = 40;
    if (mineOnline() && !document.hidden) mailPull();
  }
}
addEventListener('pagehide', () => {
  if (mineOnline() && Net.dirty > 0) {
    Net.dirty = 0;
    try {
      fetch('/api/' + wpath(), {
        method: 'PUT',
        keepalive: true,
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + Home.key },
        body: JSON.stringify({ ...worldBody(), face: undefined }),
      });
    } catch (_) {}
  }
});
async function netPic(id, url) {
  if (mineOnline())
    try {
      const r = await api('PUT', wpath() + '/p/' + id, { url }, true);
      if (!r.ok) toast('그림을 올리지 못했어요');
    } catch (_) {}
}
const netPicURL = id => (Net.on && (Net.name || Home.name) ? '/api/' + wpath() + '/p/' + id : null);
// 켤 때: 어느 공간인지, 주인인지 손님인지 정함
async function netBoot() {
  if (!Net.on) return;
  if (!Net.name) {
    if (Home.name && Home.key) {
      location.replace('/' + encodeURIComponent(Home.name));
      await new Promise(() => {});
    }
    return;
  }
  const mine = Home.name === Net.name && !!Home.key;
  try {
    const r = await api('GET', wpath() + (mine ? '' : '?v=1'));
    if (r.ok) Net.world = r.j;
    else if (r.code === 404) {
      Net.missing = true;
    }
  } catch (_) {}
  if (!mine) WORLD.guest = true;
  if (Net.world) {
    const w = Net.world;
    WORLD.tz = mine ? '' : w.tz;
    Net.visits = w.visits || 0;
    Net.stones = w.stones || 0;
    Net.veil = !!w.veil;
    Net.at = w.at || 0;
    Net.fresh = true;
    if (mine) {
      for (const k of ['title', 'desc', 'index', 'cover']) if (w[k] !== undefined) Home[k] = w[k];
      homeSave();
      const loc = jget(WORLD.saveKey, null);
      if (loc && loc.at > w.at) {
        Net.world = null;
        Net.dirty = 1;
      }
    }
  }
}
// 주인의 지금 시각 (손님은 주인이 사는 곳의 시간으로 봄)
function worldHour() {
  const d = new Date();
  if (WORLD.tz)
    try {
      const p = new Intl.DateTimeFormat('en-GB', {
          timeZone: WORLD.tz,
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).formatToParts(d),
        v0 = k => +p.find(q => q.type === k).value;
      return v0('hour') + v0('minute') / 60;
    } catch (_) {}
  return d.getHours() + d.getMinutes() / 60;
}

// ---------- 열쇠 ----------
// 헷갈리는 글자(0·O, 1·I·L, U)를 뺀 30자에서 12자 = 약 59비트. 서버에는 해시만 저장됨
const KEY_ABC = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
function makeKey() {
  const o = [];
  while (o.length < 12)
    for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 240 && o.length < 12) o.push(KEY_ABC[b % 30]);
  return o.join('').replace(/(.{4})(?=.)/g, '$1-');
}
const cleanKey = s =>
  s
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/(.{4})(?=.)/g, '$1-');
const cleanName = s =>
  s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^0-9a-z_-]/g, '')
    .slice(0, 20);
const NAME_NO = new Set([
  'app',
  'api',
  'og',
  'admin',
  'robots',
  'sitemap',
  'static',
  'assets',
  'index',
  'sw',
  'manifest',
  'about',
  'help',
  'login',
]);
function keyImage() {
  const k = document.createElement('canvas');
  k.width = 1080;
  k.height = 1080;
  const q = k.getContext('2d'),
    F = 'Pretendard,system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif',
    G = q.createLinearGradient(0, 0, 0, 1080);
  G.addColorStop(0, '#a9cfe6');
  G.addColorStop(1, '#e9f1ee');
  q.fillStyle = G;
  q.fillRect(0, 0, 1080, 1080);
  q.textAlign = 'center';
  q.fillStyle = '#1c2a33';
  q.font = `700 46px ${F}`;
  q.fillText('내 공간 열쇠', 540, 300);
  q.font = `800 104px ui-monospace,Menlo,Consolas,monospace`;
  q.fillText(Home.key, 540, 540, 980);
  q.font = `600 40px ${F}`;
  q.fillStyle = '#42525c';
  q.fillText(homeURL(true), 540, 660, 980);
  q.font = `500 32px ${F}`;
  q.fillText('이 열쇠를 가진 사람은 공간을 고칠 수 있어요', 540, 800);
  return k;
}
const homeURL = short => {
  const o = Net.on ? location.origin : 'https://내주소';
  return (short ? o.replace(/^https?:\/\//, '') : o) + '/' + (Net.name || Home.name);
};
async function copyText(t, msg) {
  try {
    await navigator.clipboard.writeText(t);
  } catch (_) {
    const a = document.createElement('textarea');
    a.value = t;
    a.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(a);
    a.select();
    try {
      document.execCommand('copy');
    } catch (_) {}
    a.remove();
  }
  if (msg) toast(msg);
}
function saveBlob(b, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
