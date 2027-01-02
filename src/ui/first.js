// 처음 들어온 사람은 정령부터 꾸밈
const First = { on: false };
function firstRun() {
  let had = true;
  try {
    had = !!localStorage.getItem('meadow-spirit-v1');
    // 손님은 묻지 않고 바로 들여보냄. 받은 정령은 기억해 두었다가 자기 공간을 만들 때 꾸미게 함
    if (WORLD.guest) {
      if (!had) {
        localStorage.setItem('meadow-spirit-v1', JSON.stringify(Look));
        localStorage.setItem(RAND_KEY, '1');
      }
      return;
    }
    // 이미 자기 공간이 있으면 (다른 기기에서 열쇠로 들어온 경우) 다시 묻지 않음
    if (homeMine()) {
      localStorage.removeItem(RAND_KEY);
      return;
    }
    if (localStorage.getItem(RAND_KEY)) had = false;
  } catch (_) {}
  if (had) return;
  First.on = true;
  logSee();
  document.body.classList.add('first');
  Me.tab = 'head';
  setPanel(true);
}
function firstDone() {
  if (!First.on) return;
  First.on = false;
  document.body.classList.remove('first');
  setLook({});
  if(WORLD.themePending) themeOpen();
}
document.getElementById('meGo').onclick = () => setPanel(false);
document.getElementById('camBtn').onclick = () => setCam(true);
// 손님이 왼쪽 위 이름을 누르면: 이 공간 소개 · 열쇠 · 신고
function guestSheet() {
  const w = Net.world || {};
  document.getElementById('gT').textContent = spaceName();
  document.getElementById('gD').textContent = (WORLD.preview ? Home.desc : w.desc) || '';
  logSee();
  if(WORLD.official){worldMenuOpen();return;}
  document.getElementById('gRep').style.display = Net.on && !WORLD.preview ? '' : 'none';
  openSheet('keyIn');
}
// 신고: 실수로 눌리지 않게 두 번
const gRep = document.getElementById('gRep');
let repT = 0;
gRep.onclick = async () => {
  const t = gRep.lastChild;
  if (performance.now() - repT > 4000) {
    repT = performance.now();
    t.textContent = '한 번 더 누르면 신고해요';
    setTimeout(() => (t.textContent = '이 공간 신고하기'), 4000);
    return;
  }
  repT = 0;
  const r = await api('POST', wpath() + '/report', { why: '' }).catch(() => ({ ok: false }));
  closeSheet();
  r.ok ? okay('신고했어요') : toast('신고하지 못했어요. 잠시 뒤에 다시 해 주세요');
};
document.getElementById('back').onclick = () => guestView(false);
