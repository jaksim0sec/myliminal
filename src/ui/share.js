// 보내기. 화면 전체가 내 공간으로 만든 카드 한 장. 옆으로 넘기면 다른 모양
//   사진 한 장(찍은 것 또는 지금 장면) + 필터 → 카드 세 가지(가득·인화지·영화 한 장면) → 보내기
//   카카오 앱 키가 있으면(<meta name="kk">) 카톡 공유 창을 바로 염
const Shr = { on: false, tall: null, wide: null, own: null, e: PF0(), i: 0, cards: [], at: 0 },
  shr = document.getElementById('shr'),
  shrC = document.getElementById('shrC'),
  touchDev = matchMedia('(pointer:coarse)').matches;
const shareURL = () => homeURL() + (!Shr.photo && Shr.intent && Shr.intent !== 'visit' ? '#' + Shr.intent : ''),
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
const inviteText = document.getElementById('inviteText');
const invitePresets = {
  mail: '제 우체통을 채워주세요 📮',
  stone: '제 돌탑에 돌 하나 얹고 가세요 🪨',
  visit: '제 들판에 놀러 오세요 🌿',
};
const inviteLine = () => inviteText.value.trim() || invitePresets[Shr.intent];
const inviteCopy = () => inviteLine() + '\n' + shareURL();
function chooseInvite(k) {
  Shr.intent = k;
  inviteText.value = invitePresets[k];
  for (const b of document.querySelectorAll('[data-invite]')) b.setAttribute('aria-pressed', String(b.dataset.invite === k));
  shrUI();
}
for (const b of document.querySelectorAll('[data-invite]')) b.onclick = () => chooseInvite(b.dataset.invite);
function sendMode(photo) {
  Shr.photo = photo;
  shr.classList.toggle('photo', photo);
  document.getElementById('toText').setAttribute('aria-pressed', String(!photo));
  document.getElementById('toImage').setAttribute('aria-pressed', String(photo));
  if (photo && !Shr.built) {
    if (!Shr.tall) {
      Shr.tall = scenicShot(1080, 1920);
      Shr.wide = scenicShot(1600, 1000);
    }
    shrBuild();
    Shr.built = true;
    shrC.scrollLeft = 0;
  }
  shrUI();
}
document.getElementById('toText').onclick = () => sendMode(false);
document.getElementById('toImage').onclick = () => sendMode(true);
async function sendInvite() {
  if (await nativeShare({ title: shareTitle(), text: inviteLine(), url: shareURL() })) return;
  await copyText(inviteCopy(), '초대 문구와 링크를 복사했어요');
}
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
  btn.textContent = k === 'mail' ? '📮 편지 쓰기' : Cairn.mine ? '오늘은 돌을 얹었어요' : '🪨 돌 하나 얹기';
  btn.onclick = () => {
    hide();
    visitSettle();
    if (k === 'mail') penOpen();
    else if (!Cairn.mine) cairnPut();
    else toast('오늘은 이미 돌을 얹었어요');
  };
  bar.hidden = false;
}
function shareOpen(o) {
  setEdit(false);
  if (panelOpen) setPanel(false);
  closeSheet();
  Shr.line = sceneLine();
  if (o && o.src) {
    Shr.tall = Shr.wide = Shr.own = o.src;
    Shr.e = o.e;
  } else {
    Shr.own = null;
    Shr.tall = Shr.wide = null;
    Shr.e = PF0();
  }
  Shr.on = true;
  Shr.i = 0;
  document.body.classList.add('still');
  shr.classList.remove('on');
  void shr.offsetWidth;
  shr.classList.add('on');
  Shr.built = false;
  const stone = Props.list.some(p => p.type === 'cairn');
  document.querySelector('[data-invite=stone]').hidden = !stone;
  chooseInvite(WORLD.guest ? 'visit' : 'mail');
  sendMode(!!o?.src);
}
function shareClose() {
  if (!Shr.on) return;
  Shr.on = false;
  Shr.files = null;
  shr.classList.remove('on');
  document.body.classList.toggle('still', still());
  Shr.tall = Shr.wide = Shr.own = null;
  PF.src = null;
  if (Cam.on) setCam(false);
}
function shareUI() {
  if (Shr.on) shrUI();
}
function shrUI() {
  document.getElementById('inviteURL').textContent = hasAddr()
    ? shareURL().replace(/^https?:\/\//, '')
    : '보낼 때 초대 링크가 만들어져요';
  document.getElementById('shrGo').textContent = !hasAddr()
    ? '초대 링크 만들기'
    : Shr.photo
      ? navigator.share
        ? '사진 보내기'
        : '사진 저장하고 링크 복사'
      : navigator.share
        ? '초대장 보내기'
        : '초대 문구와 링크 복사';
  document.getElementById('shrN').textContent = !Net.on
    ? '파일로 열어서 링크는 아직 안 열려요'
    : !hasAddr()
      ? '처음 한 번만 주소를 만들면 돼요'
      : Shr.photo
        ? '옆으로 밀어서 사진을 고르세요'
        : '문구를 눌러 직접 바꿀 수 있어요';
  [...document.querySelectorAll('#shrD i')].forEach((d, i) => d.classList.toggle('on', i === Shr.i));
  [...shrC.children].forEach((d, i) => d.classList.toggle('on', i === Shr.i));
}
// ---------- 카드 세 가지 (1080×1920) ----------
const FNT = 'Pretendard,system-ui,sans-serif',
  txt = (q, t, x, y, s, w, col, al, mx) => {
    q.font = `${w} ${s}px ${FNT}`;
    q.fillStyle = col;
    q.textAlign = al || 'left';
    q.fillText(t, x, y, mx || 912);
  };
// 이름이 길면 글자를 줄임
const fitS = (q, t, s, w, mx) => {
  q.font = `${w} ${s}px ${FNT}`;
  const m = q.measureText(t).width;
  return m > mx ? (s * mx) / m : s;
};
const CARDS = [
  function full(q, e) {
    q.drawImage(pfDraw(Shr.tall, e, 1080, 1920), 0, 0);
    const G = q.createLinearGradient(0, 1240, 0, 1920);
    G.addColorStop(0, '#0000');
    G.addColorStop(0.55, '#0004');
    G.addColorStop(1, '#0008');
    q.fillStyle = G;
    q.fillRect(0, 1240, 1080, 680);
    const s = fitS(q, shareTitle(), 118, 780, 900);
    txt(q, Shr.line, 90, 1640 - s * 1.12, 37, 560, '#ffffffd9');
    txt(q, shareTitle(), 84, 1640, s, 780, '#fff');
    const d = shareDesc();
    if (d) txt(q, d, 90, 1708, 40, 500, '#ffffffe0');
    if (hasAddr()) txt(q, homeURL(true), 90, d ? 1790 : 1722, 38, 650, '#fff');
  },
  function print(q, e) {
    q.fillStyle = '#ece8df';
    q.fillRect(0, 0, 1080, 1920);
    const G = q.createRadialGradient(540, 760, 200, 540, 900, 1250);
    G.addColorStop(0, '#fff9');
    G.addColorStop(1, '#cfc8ba55');
    q.fillStyle = G;
    q.fillRect(0, 0, 1080, 1920);
    const x = 110,
      y = 230,
      w = 860,
      m = 44,
      pw = w - m * 2,
      ph = 1030,
      h = ph + m + 248;
    q.save();
    q.shadowColor = '#4a40303d';
    q.shadowBlur = 70;
    q.shadowOffsetY = 34;
    q.fillStyle = '#fdfcf9';
    q.fillRect(x, y, w, h);
    q.restore();
    q.drawImage(pfDraw(Shr.tall, e, pw, ph, 0.62), x + m, y + m);
    q.strokeStyle = '#0000001c';
    q.lineWidth = 2;
    q.strokeRect(x + m, y + m, pw, ph);
    const D = new Date(),
      st = `'${String(D.getFullYear()).slice(2)} ${D.getMonth() + 1} ${D.getDate()}`;
    q.save();
    q.shadowColor = '#5a1a00cc';
    q.shadowBlur = 9;
    q.font = '600 40px ui-monospace,Menlo,Consolas,monospace';
    q.textAlign = 'right';
    q.fillStyle = '#ffa347';
    q.fillText(st, x + w - m - 30, y + m + ph - 34);
    q.restore();
    const s = fitS(q, shareTitle(), 78, 740, pw);
    txt(q, shareTitle(), x + m, y + m + ph + 110, s, 740, '#26282a');
    txt(q, Shr.line, x + m, y + m + ph + 176, 34, 520, '#7c7a74');
    if (hasAddr()) txt(q, homeURL(true), 540, 1748, 40, 650, '#4b4a46', 'center');
  },
  function film(q, e) {
    const k = document.createElement('canvas');
    k.width = 30;
    k.height = 54;
    const z = k.getContext('2d');
    z.imageSmoothingQuality = 'high';
    z.drawImage(pfDraw(Shr.wide, e, 120, 216), 0, 0, 30, 54);
    const m = document.createElement('canvas');
    m.width = 216;
    m.height = 384;
    const y0 = m.getContext('2d');
    y0.imageSmoothingQuality = 'high';
    y0.drawImage(k, 0, 0, 216, 384);
    q.save();
    q.imageSmoothingQuality = 'high';
    q.drawImage(m, -60, -100, 1200, 2120);
    q.restore();
    q.fillStyle = '#0a0d1199';
    q.fillRect(0, 0, 1080, 1920);
    const h = 608,
      y = 640;
    q.save();
    q.shadowColor = '#0008';
    q.shadowBlur = 60;
    q.shadowOffsetY = 20;
    q.fillStyle = '#000';
    q.fillRect(0, y, 1080, h);
    q.restore();
    q.drawImage(pfDraw(Shr.wide, e, 1080, h, 0.56), 0, y);
    const s = fitS(q, shareTitle(), 104, 760, 900);
    txt(q, shareTitle(), 540, y - 92, s, 760, '#fff', 'center');
    txt(q, Shr.line, 540, y + h + 96, 37, 520, '#ffffffd0', 'center');
    const d = shareDesc();
    if (d) txt(q, d, 540, y + h + 158, 40, 560, '#fff', 'center');
    if (hasAddr()) txt(q, homeURL(true), 540, 1748, 40, 650, '#fffffff0', 'center');
  },
];
function shrBuild() {
  if (!shrC.children.length)
    CARDS.forEach((_, i) => {
      const d = document.createElement('div'),
        k = document.createElement('canvas');
      k.width = 1080;
      k.height = 1920;
      d.appendChild(k);
      d.onclick = () => shrC.scrollTo({ left: d.offsetLeft - (shrC.clientWidth - d.offsetWidth) / 2, behavior: 'smooth' });
      shrC.appendChild(d);
      Shr.cards.push(k);
    });
  shrDraw();
}
function shrDraw() {
  const files = (Shr.files = []);
  const e = pfMix(Shr.e);
  CARDS.forEach((f, i) => {
    const q = Shr.cards[i].getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalAlpha = 1;
    f(q, e);
    if (hasAddr() && navigator.share)
      Shr.cards[i].toBlob(
        b => {
          if (b) files[i] = new File([b], (Net.name || Home.name || 'space') + '.jpg', { type: 'image/jpeg' });
        },
        'image/jpeg',
        0.93,
      );
  });
  const b = document.createElement('canvas');
  b.width = 24;
  b.height = 52;
  b.getContext('2d').drawImage(pfDraw(Shr.tall, e, 48, 104), 0, 0, 24, 52);
  document.getElementById('shrB').style.backgroundImage = `url(${b.toDataURL()})`;
}
shrC.addEventListener(
  'scroll',
  () => {
    const w = shrC.children[0] ? shrC.children[1].offsetLeft - shrC.children[0].offsetLeft : 1,
      i = clamp(Math.round(shrC.scrollLeft / w), 0, CARDS.length - 1);
    if (i !== Shr.i) {
      Shr.i = i;
      shrUI();
    }
  },
  { passive: true },
);
// 보내는 사진이 링크 미리보기에도 그대로 쓰임 (주인일 때만)
function coverNow() {
  if (WORLD.guest || !Shr.on) return;
  const k = document.createElement('canvas');
  k.width = 1200;
  k.height = 630;
  k.getContext('2d').drawImage(pfDraw(Shr.wide, pfMix(Shr.e), 1200, 630, 0.58), 0, 0);
  coverPut(k);
}
function coverPut(k) {
  const id = picId();
  picPut(id, k.toDataURL('image/jpeg', 0.86));
  Home.cover = id;
  homeSave();
  netDirty();
}
function shotCover() {
  coverPut(scenicShot(1200, 630));
}
// ---------- 보내기 ----------
const cardFile = async () => {
  if (Shr.files?.[Shr.i]) return Shr.files[Shr.i];
  const k = Shr.cards[Shr.i],
    b = await new Promise(r => k.toBlob(r, 'image/jpeg', 0.93));
  return new File([b], (Net.name || Home.name || 'space') + '.jpg', { type: 'image/jpeg' });
};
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
const SHARE = {
  async go() {
    if (!Shr.photo) return sendInvite();
    const f = await cardFile();
    if (canFile(f)) {
      copyText(shareURL());
      if (await nativeShare({ files: [f], text: shareURL() })) return;
    }
    if (!canFile(f) && navigator.share && (await nativeShare({ title: shareTitle(), url: shareURL() }))) return;
    saveBlob(f, f.name);
    copyText(shareURL(), '카드를 저장하고 링크를 복사했어요');
  },
  async ig() {
    const f = await cardFile();
    copyText(shareURL());
    if (canFile(f) && (await nativeShare({ files: [f] }))) {
      toast('링크도 복사해 뒀어요. 스토리의 링크 스티커에 붙여넣어요');
      return;
    }
    saveBlob(f, f.name);
    toast('카드를 저장하고 링크를 복사했어요');
  },
  async kk() {
    const K = document.querySelector('meta[name=kk]') ? await kakaoReady() : null;
    if (K) {
      try {
        const link = { mobileWebUrl: shareURL(), webUrl: shareURL() },
          n = Net.name || Home.name;
        K.Share.sendDefault({
          objectType: 'feed',
          content: {
            title: shareTitle(),
            description: Shr.photo ? shareDesc() || Shr.line : inviteLine(),
            imageUrl: location.origin + '/og/' + encodeURIComponent(n) + '.jpg?v=' + (Home.cover || ''),
            link,
          },
          buttons: [{ title: '들어가 보기', link }],
        });
        return;
      } catch (e) {
        console.warn(e);
      }
    }
    if (!Shr.photo) return sendInvite();
    if (navigator.share && (await nativeShare({ title: shareTitle(), url: shareURL() }))) return;
    copyText(shareURL(), '링크를 복사했어요. 카톡 채팅창에 붙여넣어요');
  },
  copy() {
    return copyText(inviteCopy(), '초대 문구와 링크를 복사했어요');
  },
  async dc() {
    if (!Shr.photo) return sendInvite();
    if (navigator.share && (await nativeShare({ title: shareTitle(), text: shareURL() }))) return;
    await copyText(shareURL());
    toast(
      '링크를 복사했어요. 채팅창에 붙여넣어요',
      () => open('https://discord.com/channels/@me', '_blank', 'noopener'),
      '디스코드 열기',
    );
  },
  ln() {
    copyText(shareURL(), '링크를 복사했어요');
  },
  async sv() {
    const f = await cardFile();
    saveBlob(f, f.name);
    toast('카드를 저장했어요');
  },
};
// 주소가 아직 없으면 주소부터 정하고 그대로 이어짐. 카드 저장만은 주소 없이도 됨
for (const b of document.querySelectorAll('#shr [data-k]'))
  b.onclick = () => {
    const k = b.dataset.k;
    if (k !== 'sv' && !hasAddr()) {
      makeOpen(() => {
        if (Shr.built) shrDraw();
        shrUI();
      });
      return;
    }
    if (Shr.photo && k !== 'sv') coverNow();
    Promise.resolve(SHARE[k]()).catch(() => toast('공유하지 못했어요. 링크를 복사해 주세요'));
  };
document.getElementById('shrX').onclick = shareClose;
document.getElementById('shrF').onclick = () => edOpen(Shr.own || Shr.tall, 'share', Shr.e);
document.getElementById('shrP').onclick = () => {
  shareClose();
  setCam(true);
};
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || Sheets.id) return;
  if (Ed.on) edClose();
  else shareClose();
});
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
document.getElementById('tbShare').onclick = () => shareOpen();
