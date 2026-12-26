// 새 편지 알림. 서버에 알림 키가 있으면 창을 닫아 둬도 오고, 없으면 창이 열려 있는 동안만
async function bellOn() {
  if (!('Notification' in window)) {
    toast('이 브라우저는 알림을 못 보내요. 홈 화면에 추가하면 될 수도 있어요');
    return;
  }
  if ((await Notification.requestPermission()) !== 'granted') {
    toast('브라우저 설정에서 알림을 허용해 주세요');
    return;
  }
  let far = false;
  if (mineOnline() && 'serviceWorker' in navigator && 'PushManager' in window)
    try {
      const k = await api('GET', 'push-key');
      if (k.j.key) {
        const rg = await navigator.serviceWorker.ready,
          raw = Uint8Array.from(atob(k.j.key.replace(/-/g, '+').replace(/_/g, '/')), q => q.charCodeAt(0)),
          s = await rg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
        far = (await api('POST', wpath() + '/push', s.toJSON(), true)).ok;
      }
    } catch (_) {}
  if (!far) toast('창을 열어 둔 동안에만 알림이 와요');
  Home.bell = true;
  homeUI();
}
async function bellRing() {
  const o = { body: '내 공간 우편통에 새 편지가 들어왔어요', tag: 'letter' };
  try {
    const r = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    r ? r.showNotification('새 편지', o) : new Notification('새 편지', o);
  } catch (_) {}
}
