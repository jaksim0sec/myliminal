// 포인터·키·휠 입력, 카메라 조작, 설정 패널 열기
let X = -0.54,
  Z = 0,
  t0 = 0,
  step = 0,
  motion = 0,
  zoom = 1,
  keys = {},
  dx = 0,
  dz = 0;
onkeydown = e => {
  if (!['SELECT', 'INPUT', 'TEXTAREA'].includes(e.target.tagName)) keys[e.key.toLowerCase()] = 1;
};
onkeyup = e => (keys[e.key.toLowerCase()] = 0);
onblur = () => {
  contacts.clear();
  keys = {};
  dx = dz = 0;
  sliding = false;
};
const contacts = new Map();
const HOME_TILT = 0.52;
let yaw = 0,
  targetYaw = 0,
  tilt = HOME_TILT,
  targetTilt = HOME_TILT,
  look = HOME_TILT;
function home() {
  targetYaw = 0;
  targetTilt = HOME_TILT;
  zoom = 1;
}
reset.onclick = home;
const wrapA = a => Math.atan2(sin(a), cos(a));
let savedCam = null;
let panelOpen = false,
  heroHover = false,
  heroHL = 0;
function heroHit(px, py) {
  if (typeof project !== 'function') return false;
  const q = project(headW);
  if (q && hypot(px - q.x, py - q.y) < q.s * 0.34) return true;
  const b = project([X, floorAt(X, Z) + 0.36, Z]);
  return !!(b && abs(px - b.x) < b.s * 0.3 && abs(py - b.y) < b.s * 0.38);
}
for (let [i, name] of '마리모 수정구슬 털실 플리스 가죽 기본 인형 솜 점토 고무'.split(' ').entries())
  mat.add(new Option(name, i, i == 1, i == 1));
c.oncontextmenu = e => e.preventDefault();
c.onpointerdown = e => {
  if (faceDown(e)) return;
  const hh = heroHit(e.clientX, e.clientY);
  if (UI.editMode && e.button === 0 && editDown(e, hh)) return;
  if (hh && e.button === 0 && !UI.editMode && !faceOn()) {
    contacts.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      hero: true,
      touch: e.pointerType === 'touch',
    });
    try {
      c.setPointerCapture(e.pointerId);
    } catch (_) {}
    return;
  }
  let move =
    !UI.editMode &&
    !panelOpen &&
    !Cam.on &&
    e.pointerType === 'touch' &&
    e.clientX < c.clientWidth * 0.41 &&
    ![...contacts.values()].some(v => v.move);
  contacts.set(e.pointerId, {
    t0: e.timeStamp,
    x: e.clientX,
    y: e.clientY,
    sx: e.clientX,
    sy: e.clientY,
    move,
    touch: e.pointerType === 'touch',
    btn: e.button,
  });
  try {
    c.setPointerCapture(e.pointerId);
  } catch (_) {}
};
c.onpointermove = e => {
  if (e.pointerType === 'mouse' && !contacts.size) {
    heroHover = !UI.editMode && heroHit(e.clientX, e.clientY);
    c.style.cursor = heroHover
      ? 'pointer'
      : UI.editMode && (pickProp(e.clientX, e.clientY, [6]) || heroHit(e.clientX, e.clientY))
        ? 'grab'
        : '';
  }
  let a = contacts.get(e.pointerId);
  if (!a) return;
  if (a.ink) {
    faceMove(a, e);
    return;
  }
  if (a.wall) {
    wallMove(a, e);
    return;
  }
  if (a.build) {
    buildMove(a, e);
    return;
  }
  if (a.trail) {
    trailMove(a, e);
    return;
  }
  if (a.prop) {
    editMove(a, e);
    return;
  }
  if (a.heroDrag) {
    editHeroMove(a, e);
    return;
  }
  if (UI.editMode && editCamMove(a, e)) return;
  let x = e.clientX,
    y = e.clientY;
  if (a.move) {
    dx = clamp((x - a.sx) / 42, -1.6, 1.6);
    dz = clamp((y - a.sy) / 42, -1.6, 1.6);
    a.x = x;
    a.y = y;
    return;
  }
  const other = a.touch ? [...contacts.values()].find(v => v !== a && !v.move && v.touch) : null;
  if (other) {
    let old = hypot(a.x - other.x, a.y - other.y);
    if (old > 1) {
      zoom = clamp((zoom * hypot(x - other.x, y - other.y)) / old, 0.77, 2.7);
      lastCam = performance.now();
    }
  } else {
    targetYaw -= (x - a.x) * 0.006;
    targetTilt = clamp(targetTilt + (y - a.y) * 0.005, -0.09, 1.44);
    lastCam = performance.now();
  }
  a.x = x;
  a.y = y;
};
let tap1 = null;
function doubleTap(e, a) {
  if (
    UI.editMode ||
    WORLD.guest ||
    Cam.on ||
    panelOpen ||
    a.hero ||
    e.type !== 'pointerup' ||
    a.btn === 2 ||
    hypot(e.clientX - a.sx, e.clientY - a.sy) > 9 ||
    e.timeStamp - (a.t0 || 0) > 420
  ) {
    return;
  }
  const t = e.timeStamp,
    o = tap1;
  tap1 = { t, x: e.clientX, y: e.clientY };
  if (!o || t - o.t > 380 || hypot(o.x - e.clientX, o.y - e.clientY) > 34) return;
  tap1 = null;
  const p = pickProp(e.clientX, e.clientY, [10, 22]);
  if (!p || (p.meta.inf && !inZone(p.x, p.z))) return;
  setEdit(true);
  Edit.focus = [lerp(X, p.x, 0.75), lerp(Z, p.z, 0.75)];
  editSelect(p);
}
const endPointer = e => {
  const a = contacts.get(e.pointerId);
  if (!a) return;
  contacts.delete(e.pointerId);
  if (a.ink) {
    faceUp();
    return;
  }
  if (a.wall) {
    wallUp(a, e);
    return;
  }
  if (a.build) {
    buildUp(a, e);
    return;
  }
  if (a.trail) {
    trailUp(a, e);
    return;
  }
  if (a.prop) {
    editUp(a, e);
    return;
  }
  if (a.heroDrag) return;
  if (
    UI.editMode &&
    !a.hero &&
    !a.move &&
    e.type === 'pointerup' &&
    hypot(e.clientX - (a.sx ?? a.x), e.clientY - (a.sy ?? a.y)) < 7
  )
    editSelect(null);
  if (a.hero && e.type === 'pointerup' && hypot(e.clientX - a.sx, e.clientY - a.sy) < 7) {
    Cam.on ? camPose() : setPanel(!panelOpen);
    return;
  }
  if (
    !a.hero &&
    e.type === 'pointerup' &&
    hypot(e.clientX - (a.sx ?? a.x), e.clientY - (a.sy ?? a.y)) < 7 &&
    panelOpen &&
    !faceOn()
  )
    setPanel(false);
  if (a.move) dx = dz = 0;
  doubleTap(e, a);
};
c.onpointerup = endPointer;
c.onpointercancel = endPointer;
c.onlostpointercapture = endPointer;
onwheel = e => {
  if (e.target !== c) return;
  zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), UI.editMode ? 0.27 : 0.77, 2.7);
  if (UI.editMode) B3.fit = null;
  lastCam = performance.now();
};
let lastCam = -1e9;
const REC_TILT = 0.52; // 걷는 동안 카메라가 올라가는 각도
const IDLE_TILT = 0.4; // 속도가 줄면 천천히 내려오는 각도
let walkedAt = -1e9;
// 쉬는 각도: 초원은 그대로, 물·구름 위는 하늘이 보이게 낮게, 지붕 아래는 눈높이
function restTilt(b) {
  return lerp(Space.ground === 'meadow' ? b : b * 0.42, 0.11, Space.inK);
}
