// 앱 안 브라우저(인스타·카톡 등)는 저장소가 따로라서 같은 폰이어도 정령과 공간을 서로 모름
//   그래서 지금 모습과 열쇠를 링크 뒤(#bring=)에 실어 기본 브라우저로 넘겨줌. # 뒤는 서버로 가지 않음
const HOMES_KEY = 'meadow-homes-v1',
  LOOK_NEW = 'meadow-look-new';
const inApp = /KAKAOTALK/i.test(navigator.userAgent)
  ? '카카오톡'
  : /Instagram/i.test(navigator.userAgent)
    ? '인스타그램'
    : /FBAN|FBAV|Line\/|NAVER\(inapp|DaumApps|Barcelona|Twitter/i.test(navigator.userAgent)
      ? '이 앱'
      : '';
// 이 기기에서 열쇠를 아는 공간들. 다른 공간으로 들어가도 먼저 쓰던 열쇠를 잃지 않게 함
const homesAll = () => jget(HOMES_KEY, []).filter(h => h && okAddr(h.name) && h.key);
const okAddr = n => /^[0-9a-z_-]{2,20}$/.test(n || '');
function homesKeep(...list) {
  const all = [...list, ...homesAll()].filter(h => h && okAddr(h.name) && h.key);
  jset(
    HOMES_KEY,
    all
      .filter((h, i) => all.findIndex(q => q.name === h.name) === i)
      .slice(0, 8)
      .map(({ name, key, title }) => ({ name, key, title: title || '' })),
  );
}
const homesDrop = name =>
  jset(
    HOMES_KEY,
    homesAll().filter(h => h.name !== name),
  );
// 이 공간의 주인으로 바꿔 앉음
function homeEnter(name, key, title) {
  homesKeep({ name, key, title }, Home);
  Object.assign(Home, { name, key, title: title || '', desc: '', cover: '', index: false, bell: false });
  Net.dirty = 0;
  WORLD.gone = true; // 떠나면서 지금 공간의 내용을 저 공간 자리에 저장하지 않게
  for (const k of [WORLD.saveKey, SPOT_KEY, LOOK_NEW])
    try {
      localStorage.removeItem(k);
    } catch (_) {}
  jset(HOME_KEY, Home);
}
function bringURL() {
  const o = { look: Look };
  if (Home.name && Home.key) o.home = { name: Home.name, key: Home.key, title: Home.title };
  if (Face.used) {
    const k = document.createElement('canvas');
    k.width = k.height = 160;
    k.getContext('2d').drawImage(faceCv, 0, 0, 160, 160);
    const f = k.toDataURL('image/webp', 0.7);
    if (f.length < 9000) o.face = f;
  }
  const b = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return location.origin + location.pathname + '#bring=' + b;
}
function openOutside() {
  const url = bringURL(),
    ua = navigator.userAgent;
  setTimeout(() => {
    // 앱이 막아서 그대로 남아 있으면 직접 붙여 넣게 함
    if (!document.hidden) copyText(url, '링크를 복사했어요. 사파리나 크롬 주소창에 붙여 넣어 주세요');
  }, 1800);
  if (/KAKAOTALK/i.test(ua)) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
  else if (/Android/i.test(ua))
    location.href = 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;action=android.intent.action.VIEW;end';
  else location.href = 'x-safari-' + url;
}
// 넘겨받기. 모습은 여기서 아직 꾸민 적이 없을 때만 바로 입고, 공간은 본인이 눌러야 이어짐
const Bring = { home: null };
function bringTake() {
  const m = /^#bring=([\w-]+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const o = JSON.parse(
      new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), q => q.charCodeAt(0))),
    );
    const own = localStorage.getItem('meadow-spirit-v1') && !localStorage.getItem(RAND_KEY);
    if (o.look && !own && !Home.name) {
      jset('meadow-spirit-v1', cleanLook(o.look));
      localStorage.removeItem(RAND_KEY);
      if (/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(o.face || '')) localStorage.setItem('meadow-face-v1', o.face);
    }
    const h = o.home;
    if (h && okAddr(h.name) && cleanKey(String(h.key)).length === 14 && h.name !== Home.name)
      Bring.home = { name: h.name, key: cleanKey(String(h.key)), title: [...String(h.title || '')].slice(0, 16).join('') };
  } catch (_) {}
}
// 앱 안에서 정령을 꾸몄으면 한 번만 알려 줌
function appHint() {
  if (jget('hint-app', 0)) return;
  jset('hint-app', 1);
  toast('이 모습은 ' + inApp + ' 안에만 저장돼요', openOutside, '브라우저로');
}
