// 사진 찍기. 화면 틀에 보이는 그대로 큰 해상도로 다시 그려서 저장
const Cam = { on: false, ar: 9 / 16, shot: null, hide: false, out: null, card: false, busy: false },
  CAM_AR = [
    ['스토리', 9 / 16],
    ['피드', 4 / 5],
    ['정사각', 1],
  ];
let SHOT = null; // {w,h}: 이 크기로 한 장만 그림 (유리 UI 없이)
const camEl = document.getElementById('cam'),
  camF = document.getElementById('camF');
function setCam(o) {
  if (o === Cam.on) return;
  if (o) {
    setEdit(false);
    if (panelOpen) setPanel(false);
    closeSheet();
    camSave = { yaw: targetYaw, tilt: targetTilt, zoom };
    targetTilt = Math.min(targetTilt, 0.3);
    hintOnce('cam', '정령을 누르면 카메라를 봐요');
  } else {
    camSave && ((zoom = camSave.zoom), (targetTilt = camSave.tilt));
    Cam.hide = false;
    camShow(null);
  }
  Cam.on = o;
  document.body.classList.toggle('shooting', o);
  camFit();
  lastCam = performance.now();
}
let camSave = null;
function camFit() {
  for (const b of document.querySelectorAll('#camR div')) b.classList.toggle('on', +b.dataset.r === Cam.ar);
  document.getElementById('camHide').classList.toggle('on', Cam.hide);
  const W = innerWidth,
    H1 = innerHeight,
    top = 62,
    bot = 138,
    ah = H1 - top - bot;
  let w = W - 28,
    h = w / Cam.ar;
  if (h > ah) {
    h = ah;
    w = h * Cam.ar;
  }
  Cam.box = [(W - w) / 2, top + (ah - h) / 2, w, h];
  camF.style.cssText = `left:${Cam.box[0]}px;top:${Cam.box[1]}px;width:${w}px;height:${h}px`;
}
addEventListener('resize', () => {
  if (Cam.on) camFit();
});
for (const [n, r] of CAM_AR) {
  const b = document.createElement('div');
  b.dataset.r = r;
  b.setAttribute('role', 'button');
  b.textContent = n;
  b.onclick = () => {
    Cam.ar = r;
    camFit();
  };
  document.getElementById('camR').appendChild(b);
}
// 장면을 원하는 크기로 한 번 그려서 2D 캔버스로 옮김
function renderShot(w, h) {
  SHOT = { w: Math.round(w), h: Math.round(h) };
  const k = document.createElement('canvas');
  try {
    for (let i = 0; i < 2; i++) frame(t0 * 1000 + 1);
    k.width = c.width;
    k.height = c.height;
    k.getContext('2d').drawImage(c, 0, 0);
  } finally {
    SHOT = null;
    frame(t0 * 1000 + 1);
  }
  return k;
} // 화면은 바로 원래대로 다시 그려서 찌그러진 장면이 안 비침
let ac = null;
function camClick() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    const t = ac.currentTime,
      n = (ac.sampleRate * 0.05) | 0;
    for (const [at, f, v0] of [
      [0, 2600, 0.5],
      [0.075, 1500, 0.34],
    ]) {
      const b = ac.createBuffer(1, n, ac.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / n) * 9);
      const s = ac.createBufferSource(),
        q = ac.createBiquadFilter(),
        g1 = ac.createGain();
      s.buffer = b;
      q.type = 'bandpass';
      q.frequency.value = f;
      q.Q.value = 0.8;
      g1.gain.value = v0;
      s.connect(q).connect(g1).connect(ac.destination);
      s.start(t + at);
    }
  } catch (_) {}
  try {
    navigator.vibrate && navigator.vibrate(14);
  } catch (_) {}
}
document.getElementById('camGo').onclick = () => {
  if (Cam.busy) return;
  Cam.busy = true;
  camClick();
  camEl.classList.add('snap');
  setTimeout(() => {
    try {
      const [x, y, w, h] = Cam.box,
        W = innerWidth,
        H1 = innerHeight,
        k = Math.min(1080 / w, Math.sqrt(5.2e6 / (W * H1))),
        full = renderShot(W * k, H1 * k),
        o = document.createElement('canvas');
      o.width = Math.round(w * k);
      o.height = Math.round(h * k);
      o.getContext('2d').drawImage(full, Math.round(x * k), Math.round(y * k), o.width, o.height, 0, 0, o.width, o.height);
      Cam.shot = o;
      camShow(o);
    } catch (e) {
      console.error(e);
      toast('사진을 못 찍었어요');
    }
    Cam.busy = false;
  }, 120);
  setTimeout(() => camEl.classList.remove('snap'), 430);
};
document.getElementById('camX').onclick = () => setCam(false);
document.getElementById('camHide').onclick = () => {
  Cam.hide = !Cam.hide;
  camFit();
};
const ED_ICON = iconSet({
  ex: 'sun',
  co: 'circle-half',
  te: 'thermometer-simple',
  sa: 'drop',
  fa: 'cloud',
  gl: 'sparkle',
  vi: 'frame-corners',
  gr: 'dots-nine',
});
