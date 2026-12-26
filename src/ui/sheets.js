// 아래에서 올라오는 작은 창들의 공통 동작
const Sheets = { id: '', onClose: null };
function openSheet(id, onClose) {
  if (Sheets.id === id) return;
  closeSheet();
  Sheets.id = id;
  Sheets.at = performance.now();
  Sheets.onClose = onClose || null;
  document.getElementById(id).classList.add('open');
  document.body.classList.add('sheet');
}
function closeSheet() {
  if (!Sheets.id) return;
  const el = document.getElementById(Sheets.id),
    f = Sheets.onClose;
  Sheets.id = '';
  Sheets.onClose = null;
  el.classList.remove('open');
  document.body.classList.remove('sheet');
  if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
  f && f();
}
for (const id of ['home', 'keyIn', 'pen', 'box'])
  gripClose(document.querySelector('#' + id + ' .grip'), document.getElementById(id), closeSheet);
addEventListener(
  'pointerdown',
  e => {
    if (Sheets.id && !e.target.closest('#' + Sheets.id) && !e.target.closest('#toast')) {
      closeSheet();
      if (e.target === c) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    }
  },
  { capture: true },
);
addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
});
// 키보드가 뜨면 바뀌는 것: --kb 가린 높이, --vh 보이는 높이, --vt 브라우저가 화면을 밀어 올린 만큼
const Vis = { full: innerHeight, w: innerWidth, h: innerHeight, kb: false };
function visApply() {
  const q = window.visualViewport,
    st = document.documentElement.style,
    h = q ? q.height : innerHeight,
    t = q ? q.offsetTop : 0;
  if (innerWidth !== Vis.w) [Vis.w, Vis.full] = [innerWidth, h]; // 화면을 돌림
  Vis.full = Math.max(Vis.full, h);
  Vis.h = h;
  Vis.kb = Vis.full - h > 110; // 주소 줄이 접히는 정도는 키보드가 아님
  st.setProperty('--kb', Math.max(0, innerHeight - h - t) + 'px');
  st.setProperty('--vh', h + 'px');
  st.setProperty('--vt', t + 'px');
  document.body.classList.toggle('kbd', Vis.kb);
  if (Sheets.id === 'pen') penSize();
}
visApply();
addEventListener('resize', visApply);
if (window.visualViewport) for (const k of ['resize', 'scroll']) visualViewport.addEventListener(k, visApply);
