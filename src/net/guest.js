// 손님으로 보기. 서버 없이도 손님 화면을 그대로 확인할 수 있음
let guestSv = null;
const spiritKey = () => (WORLD.preview ? 'meadow-guest-look' : 'meadow-spirit-v1');
function guestUI() {
  document.body.classList.toggle('guest', !!WORLD.guest);
  document.body.classList.toggle('preview', !!WORLD.preview);
}
function guestView(on) {
  if (on === !!WORLD.preview) return;
  if (on) {
    setEdit(false);
    if (panelOpen) setPanel(false);
    spotSave();
    Props.save();
    guestSv = { look: { ...Look }, face: faceSnap(), pos: [X, Z, HY, angle] };
    WORLD.guest = WORLD.preview = true;
    Cairn.mine = false;
    makerSet(spotNow(), guestSv.look, guestSv.face.used ? guestSv.face : null);
    fx.clearRect(0, 0, FN, FN);
    Face.used = false;
    Face.undo = [];
    Face.dirty = true;
    setLook({ ...LOOK0, ...(jget('meadow-guest-look', null) || randomLook()) }, true);
    guestSpawn();
  } else {
    WORLD.guest = WORLD.preview = false;
    cairnBoot(Net.stones);
    cairnTouch();
    makerSet(null);
    if (panelOpen) setPanel(false);
    const s = guestSv;
    facePut(s.face);
    Face.undo = [];
    Face.saveT = 0;
    setLook(s.look, true);
    [X, Z, HY, angle] = s.pos;
    lastAngle = angle;
    cx = X;
    cz = Z;
    home();
    mailLocal();
  }
  guestUI();
  if (on) {
    visitMe('');
    visitArrive();
    setTimeout(avaShot, 5200);
  } else visitSettle();
}
function netWorldReady() {
  const w = Net.world;
  if (WORLD.guest && !WORLD.preview) {
    makerSet(w && w.spot, w && w.look, w && w.face);
    guestSpawn();
  } else if (w && !WORLD.guest) {
    // 남의 공간에서 갈아입고 왔으면 그 모습이 새것. 서버 것으로 덮지 않고 올려 보냄
    const mineNew = !!jget(LOOK_NEW, 0);
    if (mineNew) netDirty();
    if (w.look && !mineNew) {
      setLook(cleanLook(w.look), true);
      try {
        localStorage.setItem('meadow-spirit-v1', JSON.stringify(Look));
      } catch (_) {}
    }
    if (w.face && !mineNew) {
      const im = new Image();
      im.onload = () => {
        fx.clearRect(0, 0, FN, FN);
        fx.drawImage(im, 0, 0, FN, FN);
        Face.used = Face.dirty = true;
        try {
          localStorage.setItem('meadow-face-v1', w.face); // 받은 것을 다시 올리지 않음
        } catch (_) {}
      };
      im.src = w.face;
    }
    if (w.spot) {
      X = +w.spot.x || X;
      Z = +w.spot.z || Z;
      HY = floorAt(X, Z);
    }
  }
  if (Net.missing) toast('아직 없는 공간이에요');
  if (w && w.title) document.title = w.title;
  guestUI();
  if (!WORLD.guest) mailBoot();
  else if (location.hash === '#key') {
    // 로그인이 풀려서 열쇠를 넣으러 옴
    history.replaceState(null, '', location.pathname);
    const t = setInterval(() => {
      if (coverOn()) return;
      clearInterval(t);
      logOpen(Net.name);
    }, 200);
  }
}
