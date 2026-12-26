// 아래에서 올라오는 작은 창들의 공통 동작
const Sheets = { id: '', onClose: null };
function openSheet(id, onClose) {
  if (Sheets.id === id) return;
  closeSheet();
  Sheets.id = id;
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
if (window.visualViewport)
  for (const k of ['resize', 'scroll'])
    visualViewport.addEventListener(k, () =>
      document.documentElement.style.setProperty(
        '--kb',
        Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px',
      ),
    );
