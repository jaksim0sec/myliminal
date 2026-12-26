// 정령을 꾸미는 동안만 아침 빛으로 봄. 공간의 시간은 그대로고 저장도 안 됨
//   해는 정령이 보는 쪽 비스듬한 앞에 고정. 얼굴을 그리는 동안에는 숨쉬기도 멈춤
const Morn = { r: 0, k: 0, az: 0, ft: null, shot: false };
function mornFrame(dt) {
  if (!Morn.shot) Morn.r = clamp(Morn.r + (panelOpen ? dt / 0.55 : -dt / 0.55));
  if (panelOpen && Morn.r < 0.05) Morn.az = angle + 0.62;
  Morn.k = smooth(0, 1, Morn.r);
}
const viewHour = () => (Morn.k ? (hour + (((9.3 - hour + 36) % 24) - 12) * Morn.k + 24) % 24 : hour);
function mornSky(S) {
  if (!Morn.k) return S;
  const F = norm3([sin(Morn.az) * 0.8, 0.6, cos(Morn.az) * 0.8]);
  return { ...S, L: norm3(mix3(S.L, F, Morn.k)) };
}
const heroTime = t => {
  if (!faceOn()) {
    Morn.ft = null;
    return t;
  }
  bobT = 9;
  if (Morn.ft === null) Morn.ft = t;
  return Morn.ft;
};
// 꾸미기 안에서 정령을 열었으면 끝나고 꾸미기로 돌아감
let meFrom = false;
function meOpen() {
  if (UI.editMode) {
    setEdit(false);
    meFrom = true;
  }
  setPanel(true);
}
document.getElementById('meDone').onclick = () => setPanel(false);
function meClosed() {
  const b = meFrom;
  meFrom = false;
  setTimeout(
    () => {
      if (panelOpen) return;
      if (WORLD.guest && !WORLD.preview) jset(LOOK_NEW, 1);
      avaShot();
      if (inApp) appHint();
      if (b && !UI.editMode) setEdit(true);
    },
    b ? 60 : 700,
  );
}
// 그리기 도구 칸: 아이콘 대신 그 도구로 실제로 그은 자국
let toolPicC = -1;
function toolPics() {
  if (toolPicC === Face.col) return;
  toolPicC = Face.col;
  const snap = faceSnap(),
    sv = { tool: Face.tool, col: Face.col, size: Face.size, used: Face.used },
    W = 280,
    H1 = 140,
    out = {},
    pt = i => {
      const t = i / 34;
      return [40 + 200 * t, 70 + 30 * sin(t * 6.6)];
    };
  const line = (tool, col, r, n = 34) => {
    Face.tool = tool;
    Face.col = col;
    let a = pt(0);
    for (let i = 1; i <= n; i++) a = faceLine(a, pt(i), r);
  };
  for (const [id] of FACE_TOOLS) {
    fx.clearRect(0, 0, FN, FN);
    if (id === 'smudge') {
      Face.col = sv.col;
      Face.tool = 'crayon';
      for (const y of [44, 58, 72]) {
        let a = [60, y + 8];
        for (let x = 60; x <= 130; x += 6) a = faceLine(a, [x, y + 8], 17);
      }
      Face.tool = 'smudge';
      for (let q = 0; q < 3; q++) {
        let a = [100, 54 + q * 14];
        for (let x = 100; x <= 236; x += 5) a = faceLine(a, [x, 54 + q * 14 + 8 * sin(x * 0.03)], 22);
      }
    } else if (id === 'eraser') {
      fx.fillStyle = css(sv.col);
      fx.beginPath();
      fx.roundRect(44, 34, 192, 74, 22);
      fx.fill();
      line('eraser', sv.col, 13);
    } else line(id, sv.col, { marker: 15, crayon: 22, pencil: 19, water: 27, powder: 33 }[id]);
    const k = document.createElement('canvas');
    k.width = W;
    k.height = H1;
    k.getContext('2d').drawImage(faceCv, 0, 0, W, H1, 0, 0, W, H1);
    out[id] = k.toDataURL();
  }
  Object.assign(Face, sv);
  fx.globalCompositeOperation = 'copy';
  fx.drawImage(snap, 0, 0);
  fx.globalCompositeOperation = 'source-over';
  for (const b of meGrid.children) if (b._tool) b.firstChild.style.backgroundImage = `url(${out[b._tool]})`;
}
