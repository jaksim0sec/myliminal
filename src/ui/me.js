// 정령 꾸미기 시트. 정령을 톡 누르거나 더보기 → 정령
//   칸을 누르면 바로 입혀지고, 색은 고른 부위에 물들임. 시트가 열린 동안 카메라가 정령을 위쪽 빈자리에 세움
const me = document.getElementById('me'),
  meGrid = document.getElementById('meGrid'),
  mePal = document.getElementById('mePal'),
  meHue = document.getElementById('meHue'),
  meTone = document.getElementById('meTone'),
  meMix = document.getElementById('meMix');
const ME_PAL = [0xf7f3ea, 0xf2a7a0, 0xf3b562, 0xe8d96b, 0x8cc98a, 0x7dbbe0, 0x8f8fdc, 0xcf8fca, 0xc8372d, 0x7a4a32, 0x33383f];

const Me = { tab: 'head', part: 'dr', mix: false, range: 4, shift: 0, up: 0.08 };
const meGet = () => (Me.tab === 'face' ? Face.col : Look[meKey()]),
  meSet = c => {
    if (Me.tab === 'face') {
      Face.col = c ?? 0x33383f;
      if (Face.tool === 'eraser' || Face.tool === 'smudge') Face.tool = 'crayon';
      meUI();
    } else setLook({ [meKey()]: c });
  };
const meKey = () => (Me.tab === 'head' ? 'hd' : Me.tab === 'hat' ? 'hc' : Me.part);
function meTab(k) {
  Me.tab = k;
  Me.mix = false;
  meGrid.innerHTML = '';
  meGrid.className = k;
  const cell = (img, name, on, fn) => {
    const b = document.createElement('div');
    b.className = 'mc' + (on() ? ' on' : '');
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', name);
    if (img) b.style.backgroundImage = `url(${img})`;
    b.innerHTML = `<span>${name}</span>`;
    b.onclick = fn;
    b._on = on;
    meGrid.appendChild(b);
    return b;
  };
  if (k === 'head')
    MATS.forEach((n, i) =>
      cell(
        ME_PIC['m' + i],
        n,
        () => Look.mat === String(i),
        () => setLook({ mat: String(i) }),
      ),
    );
  if (k === 'face') {
    toolPicC = -1;
    for (const [id, n] of FACE_TOOLS) {
      const b = cell(
        '',
        n,
        () => Face.tool === id,
        () => {
          Face.tool = id;
          meUI();
        },
      );
      b._tool = id;
      b.insertAdjacentHTML('afterbegin', '<i></i>');
    }
  }
  document.getElementById('meInk').style.display = k === 'face' ? 'flex' : 'none';
  costume.bare(k === 'face');
  if (k === 'hat')
    for (const [id, n] of HATS)
      cell(
        ME_PIC[id],
        n,
        () => Look.hat === id,
        () => setLook({ hat: id }),
      );
  if (k === 'wear') {
    for (const [id, n] of [
      ['dr', '옷'],
      ['sc', '목도리'],
      ['sh', '신발'],
    ]) {
      const b = cell(
        '',
        n,
        () => Me.part === id,
        () => {
          Me.part = id;
          Me.mix = false;
          meUI();
        },
      );
      b.classList.add('part');
      b.insertAdjacentHTML('afterbegin', '<i></i>');
      b._c = id;
    }
    const b = cell(
      '',
      '목도리 벗기',
      () => Look.sn,
      () => setLook({ sn: !Look.sn }),
    );
    b.classList.add('part', 'tog');
  }
  meUI();
}
function meUI() {
  if (!me) return;
  if (Me.tab === 'face' && !Me.drag) toolPics();
  for (const b of document.querySelectorAll('#meTabs div')) b.classList.toggle('on', b.dataset.t === Me.tab);
  for (const b of meGrid.children) {
    b.classList.toggle('on', b._on());
    if (b._c) b.firstChild.style.background = hex({ dr: LK.d0, sc: LK.sc, sh: LK.sh }[b._c]);
    if (b._c === 'sc') b.classList.toggle('gone', Look.sn);
  }
  const key = meKey(),
    cur = meGet(),
    face = Me.tab === 'face',
    off =
      (face && (Face.tool === 'eraser' || Face.tool === 'smudge')) ||
      (Me.tab === 'hat' && Look.hat === 'none') ||
      (Me.tab === 'wear' && key === 'sc' && Look.sn);
  document.getElementById('meColor').classList.toggle('off', off);
  mePal.innerHTML = '';
  const add = (cls, label, bg, on, fn) => {
    const b = document.createElement('div');
    b.className = 'sw ' + cls + (on ? ' on' : '');
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', label);
    if (bg) b.style.background = bg;
    b.onclick = fn;
    mePal.appendChild(b);
  };
  if (!face)
    add('raw', '원래 색', '', cur === null, () => {
      Me.mix = false;
      meSet(null);
    });
  add('mix', '색 직접 만들기', '', Me.mix || (cur !== null && !ME_PAL.includes(cur)), () => {
    Me.mix = !Me.mix;
    meUI();
  });
  for (const c of ME_PAL) add('', '색', hex(c), cur === c, () => meSet(c));
  meMix.classList.toggle('open', Me.mix);
  if (Me.mix && !Me.drag) {
    const [h, t] = colorTone(cur ?? 0x7dbbe0);
    meHue.value = h;
    meTone.value = t;
  }
  meTone.style.setProperty(
    '--tr',
    `linear-gradient(90deg,${[0.02, 0.3, 0.55, 0.8, 1].map(t => hex(toneColor(+meHue.value, t))).join()})`,
  );
  for (const [i, v] of [
    ['meMir', Face.mirror],
    ['meUndo', !!Face.undo.length],
    ['meWipe', Face.used],
  ])
    document.getElementById(i).classList.toggle(i === 'meMir' ? 'on' : 'dim', i === 'meMir' ? v : !v);
  meCam();
}
for (const el of [meHue, meTone]) {
  el.addEventListener('input', () => {
    Me.drag = true;
    meSet(toneColor(+meHue.value, +meTone.value));
    Me.drag = false;
  });
}
for (const b of document.querySelectorAll('#meTabs div')) b.onclick = () => meTab(b.dataset.t);
document.getElementById('meDice').onclick = () => setLook(randomLook());
document.getElementById('meBack').onclick = () => {
  const old = { ...Look },
    k = faceClear();
  setLook({ ...LOOK0 });
  toast('처음 모습으로 돌렸어요', () => {
    setLook(old);
    if (k) {
      Face.undo.pop();
      facePut(k);
    }
    meUI();
  });
};
// 시트 위 빈자리에 정령이 들어오도록 거리와 높이를 맞춤
document.getElementById('meMir').onclick = () => {
  Face.mirror = !Face.mirror;
  meUI();
};
document.getElementById('meUndo').onclick = faceUndo;
document.getElementById('meWipe').onclick = faceClear;
document.getElementById('meSize').addEventListener('input', e => {
  Face.size = +e.target.value;
});
// 얼굴 앞이 트인 방향. 지금 보는 쪽에 가까운 것부터 찾음
function clearSide(a0) {
  let best = a0,
    most = -1;
  for (let i = 0; i < 16; i++) {
    const a = a0 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * PI) / 8;
    let free = 6;
    for (const p of Props.list) {
      if (isStruct(p)) continue;
      const dx = p.x - X,
        dz = p.z - Z,
        al = dx * sin(a) + dz * cos(a),
        r = (p._R || PropTypes.get(p.type).radius * p.s) + 0.55;
      if (al > -0.2 && al < free + r && abs(dx * cos(a) - dz * sin(a)) < r + al * 0.16) free = Math.max(0, al - r);
    }
    if (free > most + 0.01) {
      most = free;
      best = a;
    }
    if (free >= 6) break;
  }
  return best;
}
function meCam() {
  if (Face.hold || !panelOpen) return;
  const H1 = innerHeight,
    sh = me.offsetHeight + 12,
    vis = clamp((H1 - sh - 64) / H1, 0.24, 0.8);
  const f = Me.tab === 'face';
  Me.range = f
    ? clamp((Math.max(0.72 / vis, (0.76 * H1) / innerWidth) * FOC) / 2, 1.35, 6)
    : clamp(((1.42 / vis) * FOC) / 2, 2.6, 7);
  Me.shift = (0.5 - (64 / H1 + vis / 2)) * 2;
  Me.up = f ? 0.33 : 0.08;
  if (Me.f !== f) {
    Me.f = f;
    targetTilt = f ? 0.04 : 0.17;
    if (f) targetYaw = yaw + wrapA(angle - yaw);
    zoom = 1;
  }
}
addEventListener('resize', () => {
  if (panelOpen) meCam();
});
function setPanel(o) {
  if (o === panelOpen) return;
  panelOpen = o;
  document.body.classList.toggle('dressing', o);
  if (o) {
    savedCam = { yaw: targetYaw, tilt: targetTilt, zoom };
    meTab(Me.tab);
    angle = clearSide(angle);
    targetYaw = yaw + wrapA(angle - yaw);
    targetTilt = Me.tab === 'face' ? 0.04 : 0.17;
    manualSit = false;
    idleT = 0;
  } else if (savedCam) {
    targetYaw = yaw + wrapA(savedCam.yaw - yaw);
    targetTilt = savedCam.tilt;
    zoom = savedCam.zoom;
    savedCam = null;
  }
  if (!o) {
    costume.bare(false);
    Me.f = undefined;
    firstDone();
    meClosed();
  }
  lastCam = performance.now();
}
gripClose(document.getElementById('meGrip'), me, () => setPanel(false));
