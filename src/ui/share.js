// 공유. 다른 창들과 같은 유리 시트 하나: 미리보기 한 장 + 보낼 곳. 누르면 바로 보내짐
//   내 공간: 제목을 고칠 수 있고 사진을 새로 찍을 수 있음. 주소가 없으면 그 자리에서 정함
//   남의 공간: 그 공간의 이름과 사진만 보여 주고 바로 보냄
const Shr = { src: null, e: null, wide: null, line: '' },
  shrEl = k => document.getElementById('shr' + k);
const shareURL = () => homeURL(),
  shareTitle = () => spaceName(),
  shareDesc = () => (WORLD.guest ? Net.world && Net.world.desc : Home.desc) || '',
  hasAddr = () => !!(Net.name || Home.name);
// "12월 26일 새벽 1시 12분 · 눈"
function sceneLine() {
  const d = new Date(),
    h = Math.floor(hour) % 24,
    m = Math.floor((hour % 1) * 60),
    p = h < 6 ? '새벽' : h < 12 ? '아침' : h < 18 ? '오후' : h < 21 ? '저녁' : '밤',
    e = fxLive();
  return (
    `${d.getMonth() + 1}월 ${d.getDate()}일 ${p} ${h % 12 || 12}시 ${m}분` +
    (e ? ' · ' + { snow: '눈', petal: '벚꽃', leaf: '낙엽' }[e.id] : '')
  );
}
// 위에서 내려다보던 중이면 카메라를 낮춰서 지평선과 하늘이 들어오게 찍음
function scenicShot(w, h) {
  if (look < 0.26 || Space.inP) return renderShot(w, h);
  const s = [cx, cy, cz, range, rangeF, look, cameraY],
    y = HY + (h > w ? 2.1 : 1.75),
    r = h > w ? 11.5 : 9;
  try {
    return renderShotAt(w, h, () => {
      cx = X;
      cz = Z;
      cy = cameraY = y;
      range = r;
      look = 0.1;
    });
  } finally {
    [cx, cy, cz, range, rangeF, look, cameraY] = s;
    frame(t0 * 1000 + 1);
  }
}
// o = {src, e}: 카메라로 찍어 온 사진과 필터. 없으면 지금 풍경
function shareOpen(o) {
  setEdit(false);
  if (panelOpen) setPanel(false);
  if (Cam.on) setCam(false);
  closeSheet();
  Shr.src = (o && o.src) || null;
  Shr.e = (o && o.e) || null;
  Shr.line = sceneLine();
  const mine = !WORLD.guest,
    k = shrEl('V'),
    q = k.getContext('2d');
  Shr.wide = null;
  if (Shr.src || mine || !(Net.world && Net.world.cover)) {
    Shr.wide = Shr.src ? pfDraw(Shr.src, pfMix(Shr.e), COVER_W, COVER_H, 0.58) : scenicShot(COVER_W, COVER_H);
    q.drawImage(Shr.wide, 0, 0, k.width, k.height);
  } else {
    // 남의 공간은 주인이 고른 사진 그대로
    const im = new Image();
    im.onload = () => q.drawImage(im, 0, 0, k.width, k.height);
    im.src = `/og/${encodeURIComponent(Net.name)}.jpg?v=${Net.world.cover}`;
  }
  shrEl('N').value = 'field-' + (1000 + Math.floor(Math.random() * 9000));
  shrEl('E').textContent = '';
  shareUI();
  openSheet('shr', () => {
    if (mine) {
      homeSave();
      netDirty();
    }
  });
}
function shareUI() {
  const mine = !WORLD.guest,
    has = hasAddr(),
    s = document.getElementById('shr');
  s.classList.toggle('mine', mine);
  s.classList.toggle('new', !has);
  s.classList.toggle('shot', !!Shr.src);
  logSee();
  shrEl('K').style.display = Home.key ? '' : 'none'; // 열쇠를 보여 줄 수 있을 때만
  shrEl('H').textContent = mine ? '내 공간 공유' : '이 공간 공유';
  const t = shrEl('Ti');
  t.readOnly = !mine;
  t.value = mine ? Home.title : shareTitle();
  shrEl('D').textContent = shareDesc() || Shr.line;
  shrEl('U').textContent = has ? homeURL(true) : '';
  shrEl('P').textContent = homeURL(true).replace(/[^/]*$/, '');
}
shrEl('Ti').addEventListener('input', e => {
  if (WORLD.guest) return;
  Home.title = [...e.target.value].slice(0, 16).join('');
  navFrame();
});
shrEl('Ti')._key = e => {
  if (e.key === 'Enter' && !e.isComposing) e.target.blur();
};
shrEl('N').addEventListener('input', e => {
  const v0 = e.target.value,
    q = cleanName(v0);
  shrEl('E').textContent = /[^\x00-\x7f]/.test(v0) ? '주소는 알파벳과 숫자만 돼요' : '';
  if (q !== v0 && !e.isComposing) e.target.value = q;
});
shrEl('N')._key = e => {
  if (e.key === 'Enter' && !e.isComposing) shrEl('Mk').click();
};
// 첫 공유: 주소를 정하면 같은 자리가 보낼 곳으로 바뀜. 열쇠는 막아서지 않고 아래에 한 줄로 알려 줌
shrEl('Mk').onclick = async () => {
  const no = await makeWorld(shrEl('N').value, Home.title);
  if (no !== null) {
    shrEl('E').textContent = no;
    return;
  }
  coverNow();
  shareUI();
};
shrEl('K').onclick = () => keyOpen(() => shareOpen(Shr.src ? { src: Shr.src, e: Shr.e } : null));
shrEl('X').onclick = () => closeSheet();
shrEl('Cam').onclick = () => {
  closeSheet();
  setCam(true);
};
// ---------- 링크 미리보기 사진 ----------
//   꾸민 것이 바뀌었거나 사진을 새로 찍었을 때만 다시 올림. 보통 30~40KB
const COVER_W = 800,
  COVER_H = 420,
  COVER_KEY = 'meadow-cover-sig';
const coverSig = () => {
  let h = 5381;
  for (const ch of JSON.stringify(Props.dump()) + Space.ground) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return h + ':' + Home.name;
};
function coverNow() {
  if (WORLD.guest || !hasAddr() || !Shr.wide) return;
  const sig = coverSig();
  if (!Shr.src && Home.cover && jget(COVER_KEY, '') === sig) return;
  jset(COVER_KEY, sig);
  const k = document.createElement('canvas');
  k.width = COVER_W;
  k.height = COVER_H;
  k.getContext('2d').drawImage(Shr.wide, 0, 0, COVER_W, COVER_H);
  const id = picId();
  Home.cover = id;
  homeSave();
  // 링크를 받은 쪽이 바로 열어 볼 수 있으니 사진과 공간을 기다리지 않고 이어서 올림
  Promise.resolve(picPut(id, k.toDataURL('image/jpeg', 0.76))).then(() => netPush());
}
// ---------- 스토리용 세로 사진 (1080×1920) ----------
const FNT = 'Pretendard,system-ui,sans-serif';
function storyCard() {
  const k = document.createElement('canvas'),
    q = k.getContext('2d');
  k.width = 1080;
  k.height = 1920;
  q.drawImage(Shr.src ? pfDraw(Shr.src, pfMix(Shr.e), 1080, 1920) : scenicShot(1080, 1920), 0, 0);
  const G = q.createLinearGradient(0, 1300, 0, 1920);
  G.addColorStop(0, '#0000');
  G.addColorStop(1, '#0008');
  q.fillStyle = G;
  q.fillRect(0, 1300, 1080, 620);
  q.fillStyle = '#fff';
  let s = 96;
  q.font = `780 ${s}px ${FNT}`;
  s = Math.min(s, (s * 900) / q.measureText(shareTitle()).width);
  q.font = `780 ${s}px ${FNT}`;
  q.fillText(shareTitle(), 84, 1690);
  q.font = `600 38px ${FNT}`;
  q.fillText(hasAddr() ? homeURL(true) : Shr.line, 88, 1764, 900);
  return k;
}
const cardFile = async () => {
  const b = await new Promise(r => storyCard().toBlob(r, 'image/jpeg', 0.92));
  return new File([b], (Net.name || Home.name || 'space') + '.jpg', { type: 'image/jpeg' });
};
// ---------- 보내기 ----------
const nativeShare = async d => {
  if (!navigator.share) return false;
  try {
    await navigator.share(d);
    return true;
  } catch (e) {
    return e.name === 'AbortError';
  }
};
const canFile = f => !!navigator.share && !!navigator.canShare?.({ files: [f] });
const linkShare = () => nativeShare({ title: shareTitle(), url: shareURL() });
const SHARE = {
  async kk() {
    const K = document.querySelector('meta[name=kk]') ? await kakaoReady() : null;
    if (K)
      try {
        const link = { mobileWebUrl: shareURL(), webUrl: shareURL() };
        K.Share.sendDefault({
          objectType: 'feed',
          content: {
            title: shareTitle(),
            description: shareDesc() || Shr.line,
            imageUrl:
              location.origin +
              '/og/' +
              encodeURIComponent(Net.name || Home.name) +
              '.jpg?v=' +
              ((WORLD.guest ? Net.world && Net.world.cover : Home.cover) || ''),
            link,
          },
          buttons: [{ title: '들어가 보기', link }],
        });
        return;
      } catch (e) {
        console.warn(e);
      }
    if (touchDev && (await linkShare())) return;
    copyText(shareURL(), '링크를 복사했어요. 채팅창에 붙여 넣어요');
  },
  async ig() {
    const f = await cardFile();
    copyText(shareURL());
    if (touchDev && canFile(f) && (await nativeShare({ files: [f] }))) {
      toast('링크도 복사해 뒀어요. 스토리의 링크 스티커에 붙여 넣어요');
      return;
    }
    saveBlob(f, f.name);
    toast('사진을 저장하고 링크를 복사했어요');
  },
  async dc() {
    if (touchDev && (await linkShare())) return;
    copyText(shareURL(), '링크를 복사했어요. 채팅창에 붙여 넣어요');
  },
  ln: () => copyText(shareURL(), '링크를 복사했어요'),
  async sv() {
    const f = await cardFile();
    saveBlob(f, f.name);
    toast('사진을 저장했어요');
  },
};
const touchDev = matchMedia('(pointer:coarse)').matches;
for (const b of document.querySelectorAll('#shr [data-k]'))
  b.onclick = () => {
    const k = b.dataset.k;
    if (k !== 'sv') coverNow();
    Promise.resolve(SHARE[k]()).catch(() => toast('공유하지 못했어요. 링크를 복사해 주세요'));
  };
gripClose(document.querySelector('#shr .grip'), document.getElementById('shr'), () => closeSheet());
document.getElementById('tbShare').onclick = () => shareOpen();
let kkP = null;
function kakaoReady() {
  const m = document.querySelector('meta[name="kk"]');
  if (!m || !m.content || !Net.on) return null;
  return (kkP =
    kkP ||
    new Promise(r => {
      const s = document.createElement('script');
      s.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js';
      s.crossOrigin = 'anonymous';
      s.onload = () => {
        try {
          const K = window.Kakao;
          if (!K.isInitialized()) K.init(m.content);
          r(K);
        } catch (_) {
          r(null);
        }
      };
      s.onerror = () => r(null);
      document.head.appendChild(s);
    }));
}
if (Net.on) setTimeout(kakaoReady, 6000);
// 예전에 보낸 초대 링크(#mail, #stone)로 들어온 손님에게 바로 할 수 있는 단추
function arriveInvite() {
  const k = location.hash.slice(1);
  if (!WORLD.guest || WORLD.preview || Net.missing || !Net.world || !['mail', 'stone'].includes(k)) return;
  const bar = document.getElementById('inviteAction'),
    btn = document.getElementById('acceptInvite');
  const hide = () => {
    bar.hidden = true;
    history.replaceState(null, '', location.pathname + location.search);
  };
  document.getElementById('hideInvite').onclick = hide;
  btn.textContent = k === 'mail' ? '편지 쓰기' : Cairn.mine ? '오늘은 돌을 얹었어요' : '돌 하나 얹기';
  btn.onclick = () => {
    hide();
    visitSettle();
    if (k === 'mail') penOpen();
    else if (!Cairn.mine) cairnPut();
    else toast('오늘은 이미 돌을 얹었어요');
  };
  bar.hidden = false;
}
