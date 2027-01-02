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
// own: 이 기기가 서버 쿠키로 로그인돼 있음. 그때부터 열쇠는 이 기기에 적어 두지 않음 (key는 이번에 켠 동안만)
const Home = Object.assign({ name: '', key: '', own: 0, title: '', desc: '', index: false, discover: false, cover: '', bell: false }, jget(HOME_KEY, {})),
  homeWrite = () => jset(HOME_KEY, { ...Home, key: Home.own ? '' : Home.key }),
  homeMine = () => !!(Home.name && (Home.key || Home.own)),
  homeSave = () => {
    if (!WORLD.guest || WORLD.preview) homeWrite();
  };
if (/[^0-9a-z_-]/.test(Home.name)) Home.name = ''; // 예전 한글 주소는 새로 정하게 함
const NM = document.querySelector('meta[name="w"]'),
  Net = { on: !!NM, name: NM ? NM.content : '', world: null, dirty: 0, busy: false };
async function api(m, path, body, auth) {
  const h = {};
  if (body !== undefined) h['content-type'] = 'application/json';
  const k = typeof auth === 'string' ? auth : auth && !Home.own ? Home.key : '';
  if (k) h.authorization = 'Bearer ' + k;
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
  title: Home.title,
  desc: Home.desc,
  index: !!Home.index,
  discover: !!Home.discover,
  cover: Home.cover || '',
  at: Date.now(),
});
const mineOnline = () => Net.on && !WORLD.gone && homeMine() && !WORLD.guest;
// ---------- 언제 저장하나 ----------
//   꾸미면: 손을 멈추고 6초 뒤. 계속 꾸미는 중이면 늦어도 30초에 한 번
//   걸어서 자리만 바뀐 것: 창을 닫거나 숨길 때, 아니면 5분에 한 번 (손님에게 앉은 자리로 보이는 값)
//   지난번에 보낸 것과 똑같으면 보내지 않음. 얼굴 그림은 새로 그렸을 때만
const SAVE_WAIT = 6,
  SAVE_MAX = 30,
  SPOT_WAIT = 300,
  FACE_NEW = 'meadow-face-new';
function netDirty() {
  if (!mineOnline()) return;
  Net.dirty = SAVE_WAIT;
  Net.since = Net.since || performance.now();
  if (performance.now() - Net.since > (SAVE_MAX - SAVE_WAIT) * 1000) Net.dirty = 0.01;
}
function netSpot() {
  if (mineOnline()) Net.spot = Net.spot || SPOT_WAIT;
}
// 얼굴은 머리에 입힐 만큼만 작게. 사파리는 webp로 못 구워서 PNG가 나오므로 더 줄임
function faceSmall() {
  if (!Face.used) return '';
  const bake = n => {
    const k = document.createElement('canvas'),
      q = k.getContext('2d');
    k.width = k.height = n;
    q.imageSmoothingQuality = 'high';
    q.drawImage(faceCv, 0, 0, n, n);
    return k.toDataURL('image/webp', 0.78);
  };
  const u = bake(384);
  return u.startsWith('data:image/webp') ? u : bake(256);
}
const bodySame = b => {
  const { at, ...o } = b;
  return JSON.stringify(o);
};
async function netPush() {
  if (Net.busy) {
    Net.dirty = 1;
    return;
  }
  Net.dirty = Net.spot = Net.since = 0;
  if (!mineOnline()) return;
  const b = worldBody(),
    same = bodySame(b),
    face = !!jget(FACE_NEW, 0);
  if (!face && same === Net.last) return;
  if (face) b.face = faceSmall();
  Net.busy = true;
  try {
    if (face) jset(FACE_NEW, 0); // 보내는 동안 또 그리면 다시 1이 됨
    const r = await api('PUT', wpath(), b, true);
    if (r.ok) {
      Net.last = same;
      try {
        localStorage.removeItem(LOOK_NEW);
      } catch (_) {}
    } else if (face) jset(FACE_NEW, 1);
    if (r.code === 401) homeLost();
    else if (!r.ok) Net.dirty = 15;
  } catch (_) {
    if (face) jset(FACE_NEW, 1);
    Net.dirty = 15;
  }
  Net.busy = false;
}
let netAt = 0;
function netFrame() {
  // 느린 기기는 장면마다 센 시간이 실제보다 짧으므로 시계로 잼
  const now = performance.now(),
    dt = Math.min(5, (now - netAt) / 1000);
  netAt = now;
  if (Net.dirty > 0 && (Net.dirty -= dt) <= 0) netPush();
  if (Net.spot > 0 && (Net.spot -= dt) <= 0) netPush();
  if ((Mail.t -= dt) < 0) {
    Mail.t = 90;
    if (mineOnline() && !document.hidden) mailPull();
  }
}
// 창을 닫거나 다른 앱으로 갈 때 밀린 것을 마저 보냄
function netLeave() {
  if (!mineOnline()) return;
  spotSave(); // 방금까지 걸어온 자리도 담음
  if (Net.busy || !(Net.dirty > 0 || Net.spot > 0)) return;
  const b = worldBody(),
    same = bodySame(b);
  Net.dirty = Net.spot = Net.since = 0;
  if (same === Net.last) return;
  Net.last = same;
  try {
    fetch('/api/' + wpath(), {
      method: 'PUT',
      keepalive: true,
      headers: { 'content-type': 'application/json', ...(Home.own ? {} : { authorization: 'Bearer ' + Home.key }) },
      body: JSON.stringify(b),
    }).then(
      r => r.ok || (Net.last = ''),
      () => (Net.last = ''),
    );
  } catch (_) {
    Net.last = '';
  }
}
addEventListener('pagehide', netLeave);
document.addEventListener('visibilitychange', () => document.hidden && netLeave());
async function netPic(id, url) {
  if (mineOnline())
    try {
      const r = await api('PUT', wpath() + '/p/' + id, { url }, true);
      if (!r.ok) toast(r.j.error === 'full' ? '그림은 한 공간에 16장까지 올릴 수 있어요' : '그림을 올리지 못했어요');
    } catch (_) {}
}
const netPicURL = id => (Net.on && (Net.name || Home.name) ? '/api/' + wpath() + '/p/' + id : null);
// 켤 때: 어느 공간인지, 주인인지 손님인지 정함
// 저장소가 비워졌어도 서버 쿠키가 남아 있으면 내 공간을 다시 찾음 (ml=1: 로그인이 있다는 표시)
//   예전에 열쇠를 적어 두던 기기는 한 번만 쿠키로 옮기고 열쇠를 지움
const homesMine = async () => (await api('GET', 'me')).j.homes || [];
async function homeFind() {
  const all = [Home, ...homesAll()],
    old = all.filter((h, i) => h.name && h.key && !h.own && all.findIndex(q => q.name === h.name) === i);
  if (!old.length && (homeMine() || !/(^|; )ml=1/.test(document.cookie))) return;
  try {
    // 지금 공간이 마지막
    for (const h of old.reverse()) {
      const r = await api('POST', 'w/' + encodeURIComponent(h.name) + '/auth', {}, h.key);
      if (r.code !== 401) continue;
      homesDrop(h.name);
      if (h === Home) Home.key = '';
    }
    const l = await homesMine(); // 쿠키가 정말 남았는지 보고 나서야 열쇠를 지움
    if (!l.length) return;
    if (!homeMine()) Object.assign(Home, { name: l[0].name, key: '', own: 1, title: l[0].title });
    else if (l.some(h => h.name === Home.name)) Object.assign(Home, { key: '', own: 1 });
    homeWrite();
    homesKeep(...l.map(h => ({ ...h, own: 1 })));
  } catch (_) {}
}
// 다른 기기에서 열쇠를 바꿨거나 쿠키가 지워짐
function homeLost() {
  toast('로그인이 풀려서 저장하지 못했어요', homeAgain, '열쇠 넣기');
}
// 손님으로 다시 들어가서 열쇠를 넣게 함
function homeAgain() {
  Home.own = 0;
  Home.key = '';
  homeWrite();
  homesDrop(Home.name);
  jset(LAST_KEY, Home.name);
  WORLD.gone = true;
  location.replace(location.pathname + '#key');
  location.reload();
}
async function netBoot() {
  if (!Net.on) return;
  if(WORLD.official){
    WORLD.guest=true;WORLD.tz='Asia/Seoul';
    Net.world={title:'새해의 언덕',desc:'2027년, 소원을 하나 걸고 가세요.',props:[]};
    homeFind().catch(()=>{});
    return;
  }
  const first=typeof earlyWorld!=='undefined'?earlyWorld:null;
  await homeFind();
  if (!Net.name) {
    if (homeMine()) {
      location.replace('/' + encodeURIComponent(Home.name) + (location.hash === '#letter' ? '#letter' : ''));
      await new Promise(() => {});
    }
    return;
  }
  const mine = Home.name === Net.name && homeMine();
  try {
    const r = first ? await first : await api('GET', wpath() + (mine ? '' : '?v=1'));
    if (r.ok) Net.world = r.j;
    else if (r.code === 404) {
      Net.missing = true;
    }
  } catch (_) {}
  if (!mine) WORLD.guest = true;
  if (!Net.world && !Net.missing) throw Error('space request failed');
  if (Net.world) {
    const w = Net.world;
    WORLD.tz = mine ? '' : w.tz;
    Net.visits = w.visits || 0;
    Net.stones = w.stones || 0;
    Net.veil = !!w.veil;
    Net.at = w.at || 0;
    Net.fresh = true;
    if (mine) {
      for (const k of ['title', 'desc', 'index', 'discover', 'cover']) if (w[k] !== undefined) Home[k] = w[k];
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
// 새 열쇠로 바꿈. 전에 쓰던 열쇠와 다른 기기의 로그인은 모두 풀림. 됐으면 true
async function keyRenew() {
  const key = makeKey(),
    r = await api('POST', wpath() + '/key', { key: cleanKey(key) }, true).catch(() => null);
  if (!r || !r.ok) return false;
  Home.key = key;
  Home.own = r.j.session ? 1 : 0;
  homeWrite();
  homesKeep(Home);
  return true;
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
  'privacy',
  'terms',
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
  return (short ? o.replace(/^https?:\/\//, '') : o) + (WORLD.official?'/world/main':'/' + (Net.name || Home.name));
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
