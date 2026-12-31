// 내 공간: 주소 만들기 · 열쇠 · 링크 미리보기 · 검색 · 알림
const hEl = k => document.getElementById('h' + k);
function openHome() {
  setEdit(false);
  homeUI();
  pEl('Go').classList.remove('open');
  openSheet('home', () => {
    if (WORLD.guest) return;
    homeSave();
    netDirty();
    mailApply();
  });
  document.getElementById('hB').scrollTop = 0;
}
function homeUI() {
  const h = !!Home.name;
  hEl('Hd').textContent = WORLD.guest ? '내 정령' : '스페이스 설정';
  profUI();
  hEl('T').value = WORLD.guest ? Home.title || '손님' : Home.title;
  hEl('T').readOnly = !!WORLD.guest;
  hEl('D').value = Home.desc;
  hEl('Url').textContent = WORLD.guest
    ? h
      ? '/' + Home.name
      : '이 기기에 저장돼요'
    : h
      ? homeURL(true)
      : '아직 주소가 없어요';
  hEl('Addr').textContent = h ? '/' + Home.name : '만들기';
  hEl('Krow').style.display = hEl('Bye').style.display = h ? '' : 'none';
  hEl('Out').style.display = h && Home.own ? '' : 'none';
  hEl('KrowT').textContent = Home.key ? '지금 저장해 두세요. 나중에는 볼 수 없어요' : '잃어버렸으면 새로 받아요';
  hEl('Seen').style.display = Net.on && h ? '' : 'none';
  hEl('SeenN').textContent = (Net.visits || 0).toLocaleString() + '명';
  mailRow();
  hEl('Idx').classList.toggle('on', Home.index);
  hEl('Discover').classList.toggle('on', !!Home.discover);
  hEl('Discover').setAttribute('aria-checked',String(!!Home.discover));
  hEl('Bell').classList.toggle('on', Home.bell);
  WORLD.guest || avaUI();
}
for (const [k, f, mx] of [
  ['T', 'title', 16],
  ['D', 'desc', 70],
])
  hEl(k).addEventListener('input', e => {
    Home[f] = [...e.target.value].slice(0, mx).join('');
    navFrame();
  });
hEl('X').onclick = () => closeSheet();
hEl('Dress').onclick = () => {
  closeSheet();
  setPanel(true);
};
hEl('Addr').parentNode.onclick = () => {
  if (!Home.name) makeOpen(openHome);
  else copyText(homeURL(), '주소를 복사했어요');
};
hEl('Mail').parentNode.onclick = () => boxOpen();
hEl('Idx').onclick = () => {
  Home.index = !Home.index;
  homeUI();
};
hEl('Bell').onclick = async () => {
  if (Home.bell) {
    Home.bell = false;
    homeUI();
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      const subscription = await reg?.pushManager?.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        if (mineOnline()) await api('DELETE', wpath() + '/push', { endpoint: subscription.endpoint }, true);
      }
    } catch {
      toast('브라우저 설정에서도 알림을 꺼 주세요');
    }
    return;
  }
  bellOn();
};
hEl('Krow').onclick = () => keyOpen(openHome);
// 로그아웃: 이 기기의 로그인과 꾸미던 흔적만 지움. 서버의 공간은 그대로
let outT = -1e9;
hEl('Out').onclick = async () => {
  if (performance.now() - outT > 6000) {
    outT = performance.now();
    toast('다시 들어오려면 주소와 열쇠가 필요해요. 한 번 더 누르면 나가요', () => keyOpen(openHome), '열쇠 받기');
    return;
  }
  if (Net.dirty > 0) await netPush();
  const n = Home.name,
    r = await api('POST', 'w/' + encodeURIComponent(n) + '/out', {}).catch(() => null);
  if (!r || !r.ok) return toast('인터넷 연결을 확인해 주세요');
  WORLD.gone = true;
  Net.dirty = 0;
  homesDrop(n);
  jset(LAST_KEY, n);
  for (const k of [HOME_KEY, MAIL_KEY, WORLD.saveKey, SPOT_KEY])
    try {
      localStorage.removeItem(k);
    } catch (_) {}
  location.assign('/');
};
hEl('How').onclick = () => {
  closeSheet();
  coachStart(true);
};
hEl('Bye').onclick = () => {
  const i = document.getElementById('byeI');
  i.value = '';
  i.placeholder = Home.name;
  document.getElementById('byeE').textContent = '';
  openSheet('byeS');
};
document.getElementById('byeNo').onclick = () => closeSheet();
document.getElementById('byeGo').onclick = async () => {
  const er = document.getElementById('byeE');
  if (cleanName(document.getElementById('byeI').value) !== Home.name) {
    er.textContent = '주소가 달라요';
    return;
  }
  if (Net.on) {
    const r = await api('DELETE', wpath(), undefined, true).catch(() => ({ ok: false }));
    if (!r.ok) {
      er.textContent = '지우지 못했어요. 잠시 뒤에 다시 해 주세요';
      return;
    }
  }
  Net.dirty = 0;
  homesDrop(Home.name);
  Home.name = Home.key = '';
  Home.own = 0;
  for (const k of [HOME_KEY, MAIL_KEY, WORLD.saveKey, SPOT_KEY])
    try {
      localStorage.removeItem(k);
    } catch (_) {}
  WORLD.gone = true;
  location.assign(Net.on ? '/' : location.href);
};
gripClose(document.querySelector('#byeS .grip'), document.getElementById('byeS'), () => closeSheet());
hEl('See').onclick = () => {
  closeSheet();
  guestView(true);
};
