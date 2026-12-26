// 이젤 그림 크게 보기. 제목과 링크를 달아 두면 같이 보임 (작품 전시 · 바로가기)
const Pv = { on: false },
  pvEl = document.getElementById('pv');
function picOpen(p) {
  const src = picGet(p.meta.img);
  if (!src) return;
  const to = doorTo(p),
    im = new Image(),
    go = document.getElementById('pvGo');
  im.alt = p.meta.tn || '그림';
  im.src = src;
  document.getElementById('pvS').replaceChildren(im);
  document.getElementById('pvN').textContent = p.meta.tn || '';
  go.style.display = to ? '' : 'none';
  go.querySelector('span').textContent = to ? to.host || to.in : '';
  go.onclick = () => doorGo(p);
  Pv.on = true;
  pvEl.classList.add('on');
  document.body.classList.add('still');
}
function picClose() {
  if (!Pv.on) return;
  Pv.on = false;
  pvEl.classList.remove('on');
  document.body.classList.toggle('still', still());
}
document.getElementById('pvX').onclick = picClose;
document.getElementById('pvS').onclick = picClose;
addEventListener('keydown', e => {
  if (e.key === 'Escape') picClose();
});
