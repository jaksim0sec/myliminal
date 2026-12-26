// 짧은 알림(되돌리기 단추 포함) · 전체 초기화
const toastEl = document.getElementById('toast');
let toastT = 0;
function toast(text, undo, label) {
  toastEl.lastChild.textContent = label || '되돌리기';
  clearTimeout(toastT);
  toastEl.firstChild.textContent = text;
  const b = toastEl.lastChild;
  b.style.display = undo ? '' : 'none';
  b.onclick = () => {
    toastEl.classList.remove('on');
    undo && undo();
  };
  toastEl.classList.add('on');
  toastT = setTimeout(() => toastEl.classList.remove('on'), undo ? 5200 : 2200);
}
// 시트 손잡이: 아래로 끌거나 톡 누르면 닫힘
function gripClose(grip, el, close) {
  let y0 = null;
  grip.addEventListener('pointerdown', e => {
    y0 = e.clientY;
    try {
      grip.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  grip.addEventListener('pointermove', e => {
    if (y0 !== null) el.style.translate = `0 ${Math.max(0, e.clientY - y0)}px`;
  });
  const up = e => {
    if (y0 === null) return;
    const dy = e.clientY - y0;
    y0 = null;
    el.style.translate = '';
    if (dy > 44 || abs(dy) < 5) close();
  };
  grip.addEventListener('pointerup', up);
  grip.addEventListener('pointercancel', up);
}
// ---------- 시간·분위기 ----------
const timePill = document.getElementById('timePill'),
  dreamRange = document.getElementById('dreamRange');
function timeUI() {
  timePill.classList.toggle('on', flow.value === 'real');
}
timePill.onclick = () => {
  flow.value = flow.value === 'real' ? '0' : 'real';
  flow.onchange();
  WORLD.timeSet = flow.value !== 'real';
  Props._saveT = 0.3;
  timeUI();
};
timeRange.addEventListener('input', () => {
  if (flow.value !== '0') {
    flow.value = '0';
    flowRate = 0;
    timeUI();
  }
});
dreamRange.addEventListener('input', () => {
  dreamT = +dreamRange.value;
  Props._saveT = 0.3;
});
const envGet = () => ({ flow: flow.value, hour: todTarget ?? hour, dream: +dreamRange.value });
function envSet(e) {
  flow.value = e.flow;
  flow.onchange();
  if (e.flow !== 'real') {
    todTarget = e.hour;
    WORLD.timeSet = true;
  }
  dreamRange.value = e.dream;
  dreamT = e.dream;
  timeUI();
  Props._saveT = 0.3;
}
// ---------- 전체 초기화 ----------
const ask = document.getElementById('ask');
let askMe = false;
function setAsk(o) {
  document.body.classList.toggle('asking', o);
  if (o) {
    closeSheet();
    askMe = false;
    document.getElementById('askMe').classList.remove('on');
    setSheet(false);
    editSelect(null);
  }
}
function resetAll(empty, spirit) {
  Hist.commit();
  const snap = Hist.last,
    env = envGet(),
    look = { ...Look },
    pos = [X, Z];
  Props.load([]);
  if (!empty) Props.load(starterLayout());
  envSet({ flow: 'real', hour, dream: 0.65 });
  X = -0.54;
  Z = 0;
  vx = vz = 0;
  HY = floorAt(X, Z);
  home();
  if (UI.editMode) {
    Edit.focus = [X, Z];
    targetTilt = EDIT_TILT;
    preEdit = { tilt: HOME_TILT, zoom: 1 };
  }
  const fk = spirit ? faceClear() : null;
  if (spirit) setLook({ ...LOOK0 });
  Hist.commit();
  Props.save();
  if (!empty) Fx.on = '';
  fxUI();
  toast(empty ? '텅 비웠어요' : '처음으로 돌렸어요', () => {
    Props.load(JSON.parse(snap));
    envSet(env);
    [X, Z] = pos;
    HY = landAt(X, Z);
    if (spirit) setLook(look);
    if (fk) {
      Face.undo.pop();
      facePut(fk);
    }
    Hist.commit();
    Props.save();
  });
}
document.getElementById('resetAll').onclick = () => setAsk(true);
document.getElementById('askMe').onclick = e => {
  askMe = !askMe;
  e.currentTarget.classList.toggle('on', askMe);
};
document.getElementById('askFirst').onclick = () => {
  setAsk(false);
  resetAll(false, askMe);
};
document.getElementById('askEmpty').onclick = () => {
  setAsk(false);
  resetAll(true, askMe);
};
document.getElementById('askNo').onclick = () => setAsk(false);
addEventListener(
  'pointerdown',
  e => {
    if (document.body.classList.contains('asking') && !e.target.closest('#ask')) {
      setAsk(false);
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  { capture: true },
);
