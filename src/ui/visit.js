// 남의 공간에 왔을 때의 화면. 내 공간과 달리 꾸미기·주소·설정이 없고, 구경하고 남기고 가는 데 필요한 것만
//   왼쪽 위: 이 공간의 이름과 주인이 언제까지 있었는지 (단추처럼 보이지 않는 제목)
//   오른쪽 위: 손님 자신의 정령 → 자기 공간으로
//   오른쪽 아래: 이 공간 알려 주기 · 사진
const Visit = { on: false, t: 0, a: '' },
  arrEl = document.getElementById('arr'),
  gstN = document.getElementById('gstN'),
  gstW = document.getElementById('gstW'),
  gstA = document.getElementById('gstA');
const hostWhen = () => leftWhen(WORLD.preview ? Date.now() : Net.at);
const hostDesc = () => (WORLD.preview ? Home.desc : Net.world && Net.world.desc) || '';
document.getElementById('gstL').onclick = guestSheet;
document.getElementById('gstS').onclick = () => document.getElementById('tbShare').click();
document.getElementById('gstR').onclick = () => {
  if (WORLD.preview) toast('손님은 여기서 자기 공간으로 가요');
  else location.href = '/';
};
// 도착: 여는 화면에 있던 이름이 그대로 풍경 위에 남았다가 왼쪽 위 제목으로 자리를 옮김
function visitArrive() {
  if (!WORLD.guest || Net.missing) return;
  document.getElementById('arrN').textContent = spaceName();
  document.getElementById('arrD').textContent = hostDesc();
  document.getElementById('arrW').textContent = Mk.on ? hostWhen() : '';
  if (!gstA.classList.contains('pic')) visitMe('');
  Visit.on = true;
  document.body.classList.add('arriving');
  arrEl.classList.add('on');
  clearTimeout(Visit.t);
  if (!coverOn()) visitClock();
}
// 느린 기기에서 여는 화면 뒤에 숨은 채 시간이 다 가지 않도록, 걷히는 순간부터 잼
function visitClock() {
  if (Visit.on) Visit.t = setTimeout(visitSettle, 4600);
}
function visitSettle() {
  if (!Visit.on) return;
  Visit.on = false;
  clearTimeout(Visit.t);
  arrEl.classList.remove('on');
  document.body.classList.remove('arriving');
}
// 기다리지 않고 움직이기 시작하면 바로 비켜 줌
for (const ev of ['pointerdown', 'keydown'])
  addEventListener(ev, () => Visit.on && !coverOn() && setTimeout(visitSettle, 350), { passive: true, capture: true });
function visitFrame() {
  if (!WORLD.guest) return;
  const n = spaceName(),
    w = Net.missing ? '아직 아무도 살지 않아요' : Mk.on ? hostWhen() : '';
  if (gstN.textContent !== n) gstN.textContent = n;
  if (gstW.textContent !== w) gstW.textContent = w;
}
function visitMe(u) {
  gstA.style.backgroundImage = u ? `url(${u})` : '';
  gstA.classList.toggle('pic', !!u);
  document.getElementById('gstT').textContent = Home.name && Home.key && !WORLD.preview ? '내 공간으로' : '나도 만들기';
}
