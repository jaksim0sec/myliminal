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
  hEl('Seen').style.display = Net.on && h ? '' : 'none';
  hEl('SeenN').textContent = (Net.visits || 0).toLocaleString() + '명';
  hEl('Mail').textContent = Mail.list.length ? (unread() ? '새 편지 ' + unread() : Mail.list.length + '통') : '없음';
  hEl('Idx').classList.toggle('on', Home.index);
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
