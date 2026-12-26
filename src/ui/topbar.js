// 위쪽. 왼쪽: 이 공간(이름·편지), 오른쪽: 사진·정령·꾸미기. 숨은 메뉴 없음
//   꾸미는 동안: 왼쪽 되돌리기·다시, 오른쪽 완료
const UI = { menuOpen: false, editMode: false },
  EDIT_TILT = 0.56; // 땅만 보이지 않고 앞쪽 풍경까지 들어오는 각도
let preEdit = null;
const tbEdit = document.getElementById('tbEdit'),
  navName = document.getElementById('navName'),
  tbView = document.getElementById('tbView');
function setEdit(o) {
  if (o === UI.editMode || (o && WORLD.guest)) return;
  UI.editMode = o;
  document.body.classList.toggle('editing', o);
  Edit.focus = o ? [cx, cz] : null;
  if (!o) {
    setSheet(false);
    setWall(false);
    setBuild(null);
    setTrail(false);
    setSongSheet(false);
    bubMemo.blur();
  }
  deckUI();
  closeSheet();
  if (o) {
    if (panelOpen) setPanel(false);
    preEdit = { tilt: targetTilt, zoom };
    targetTilt = EDIT_TILT;
    zoom = Math.min(zoom, 1);
    hintOnce('cam2', byTouch ? '한 손가락으로 둘러보고, 두 손가락으로 옮겨 다녀요' : '끌면 둘러보고, 오른쪽 단추로 끌면 옮겨 다녀요');
  } else if (preEdit) {
    targetTilt = preEdit.tilt;
    zoom = preEdit.zoom;
    preEdit = null;
  }
  lastCam = performance.now();
}
tbEdit.onclick = () => setEdit(true);
document.getElementById('tbDone').onclick = () => setEdit(false);
tbView.onclick = () => {
  home();
  lastCam = performance.now();
};
document.getElementById('navL').onclick = () => (WORLD.guest ? guestSheet() : openHome());
const spaceName = () =>
  WORLD.guest && !WORLD.preview ? (Net.world && Net.world.title) || Net.name || '빈 공간' : Home.title || Home.name || '내 공간';
const navAt = document.getElementById('navAt');
let navB = '';
function navFrame() {
  const n = spaceName(),
    a = Net.name || Home.name ? '/' + (Net.name || Home.name) : '';
  if (navName.textContent !== n) navName.textContent = n;
  if (navAt.textContent !== a) navAt.textContent = a;
  const fb = (0.74 + 0.26 * sky(hour).day).toFixed(2);
  if (fb !== navB) document.documentElement.style.setProperty('--fb', (navB = fb));
  // 시점이 많이 틀어졌을 때만 되돌리는 단추가 나옴
  const on = !UI.editMode && !panelOpen && !Cam.on && !Sheets.id && (zoom > 1.5 || zoom < 0.6 || targetTilt > 0.95);
  if (tbView.classList.contains('has') !== on) tbView.classList.toggle('has', on);
}
