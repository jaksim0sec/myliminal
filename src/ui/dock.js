// 고른 물건의 수정 패널. 화면 아래 고정, 물건을 가리지 않고 모든 설정이 한 번에 보임
//   윗줄: 이름 · 그 물건만의 설정 · 닫기 / 아랫줄: 돌리기 · 작게 · 크게 · 하나 더 · 치우기
//   구조물은 양 끝에 손잡이가 생겨서, 끌면 길이와 방향이 바뀜
const dock = document.getElementById('dock'),
  dkName = document.getElementById('dkName'),
  selDial = document.getElementById('selDial'),
  selTicks = document.getElementById('selTicks'),
  selChips = document.getElementById('selChips'),
  hdA = document.getElementById('hdA'),
  hdB = document.getElementById('hdB');
const Edit = { sel: null, focus: null };
{
  let s = '';
  for (let i = 0; i < 64; i++) {
    const big = i % 5 === 0;
    s += `<line x1="${i * 10 + 2}" y1="${big ? 12 : 16}" x2="${i * 10 + 2}" y2="${big ? 32 : 28}" stroke="#fff" stroke-opacity="${big ? 0.95 : 0.5}" stroke-width="${big ? 2.2 : 1.6}" stroke-linecap="round"/>`;
  }
  selTicks.innerHTML = `<svg width="640" height="44" viewBox="0 0 640 44">${s}</svg>`;
}
function editSelect(p) {
  const ch = Edit.sel !== p;
  if (ch && Smash.on)
    setTimeout(() => {
      if (!Edit.sel || !RUINS[Edit.sel.type]) setSmash(false);
    });
  Edit.sel = p;
  document.body.classList.toggle('selecting', !!p);
  if (!p) {
    if (ch) deckUI();
    return;
  }
  dkName.textContent = PropTypes.get(p.type).name;
  buildChips();
  deckUI();
  if (ch && isStruct(p)) selChips.scrollLeft = 0;
  else if (ch) {
    selChips.scrollLeft = 0;
    const lim = innerHeight - deckH - 74,
      L = isStruct(p) && !p.meta.inf ? (p._hl || 0) + 0.35 : 0,
      ys = (L ? [L, -L] : [0])
        .map(d => project([p.x + sin(p.yaw) * d, p.y + 0.2, p.z + cos(p.yaw) * d]))
        .filter(Boolean)
        .map(q => q.y),
      y = Math.max(...ys);
    if (y > lim) editPan(0, Math.max(-300, lim - 10 - y));
  }
} // 아래 판에 가려질 자리면 화면을 올림 (구조물은 앞쪽 손잡이까지)
function buildChips() {
  const p = Edit.sel;
  selChips.innerHTML = '';
  if (!p) return;
  let any = false;
  const add = (cls, label, html, fn, on) => {
    const b = document.createElement('div');
    b.className = cls + (on === undefined ? '' : on ? ' on' : ' off');
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', label);
    b.innerHTML = html;
    b.onclick = fn;
    selChips.appendChild(b);
    any = true;
    return b;
  };
  for (const o of PROP_UI[p.type] || []) {
    if (o.type === 'swatch')
      for (const s of o.opts) {
        const b = add('sw' + (p.meta[o.key] === s.v ? ' on' : ''), '색', '', () => {
          Hist.commit();
          Props.update(p, { meta: { [o.key]: s.v } });
          Hist.commit();
          buildChips();
        });
        b.style.background = hex(s.c);
      }
    else if (o.type === 'mode')
      add(
        'pill',
        o.label,
        svgI(o.icon) + `<b>${o.label}</b>`,
        () => {
          setSmash(!Smash.on);
          if (Smash.on) hintOnce('smash', '부술 곳을 눌러요');
        },
        Smash.on,
      );
    else if (o.show && !o.show(p)) continue;
    else if (o.type === 'act')
      add('pill', o.label, svgI(o.icon) + `<b>${o.label}</b>`, () => {
        Hist.commit();
        o.fn(p);
        Hist.commit();
      });
    else
      add(
        'pill',
        o.label,
        svgI(o.icon) + `<b>${o.label}</b>`,
        () => {
          Hist.commit();
          Props.update(p, { meta: { [o.key]: !p.meta[o.key] } });
          Hist.commit();
          buildChips();
        },
        !!p.meta[o.key],
      );
  }
  dock.classList.toggle('plain', !any);
  document.getElementById('dkTwin').style.display = PropTypes.get(p.type).one ? 'none' : '';
}
function resize(f) {
  const p = Edit.sel;
  if (!p) return;
  Hist.commit();
  if (isStruct(p)) structScale(p, f);
  else if (p.type === 'wall') Props.update(p, { meta: { h: r3(clamp(p.meta.h + (f < 1 ? -0.4 : 0.4), 0.6, 6)) } });
  else Props.update(p, { s: p.s * f });
  Hist.commit();
}
// 하나 더: 같은 설정으로 옆 빈자리에
function twin(p) {
  if (oneHeld(p.type)) return toast(PropTypes.get(p.type).one);
  Hist.commit();
  const meta = JSON.parse(JSON.stringify(p.meta)),
    o = { yaw: p.yaw, s: p.s, h: p.h, meta };
  if(isStruct(p)){delete meta.sid;delete meta.joint;}
  let q;
  if (isStruct(p) || p.type === 'wall') {
    const d = isStruct(p) ? structGeo(p).hw * 2 + 4 : 1.6;
    q = Props.add(p.type, p.x + cos(p.yaw) * d, p.z - sin(p.yaw) * d, o);
  } else {
    const d = (p.type === 'torii' ? 2.5 : p.type === 'arch' ? 1.9 : PropTypes.get(p.type).radius) * p.s * 2 + 0.3,
      x = p.x + cos(yaw) * d,
      z = p.z - sin(yaw) * d;
    q = Props.add(p.type, x, z, o);
    const f = p.h > 0.05 ? [q.x, q.z] : freeSpot(q, q.x, q.z);
    if (f) Props.update(q, { x: f[0], z: f[1] });
    else {
      Props.remove(q);
      return;
    }
  }
  oneClear(q);
  Hist.commit();
  editSelect(q);
}
document.getElementById('dkLess').onclick = () => resize(0.9);
document.getElementById('dkMore').onclick = () => resize(1 / 0.9);
document.getElementById('dkTwin').onclick = () => {
  if (Edit.sel) twin(Edit.sel);
};
document.getElementById('dkClose').onclick = () => {
  editSelect(null);
  if (planWant()) planAll();
};
document.getElementById('selDel').onclick = () => {
  if (Edit.sel) {
    const n = PropTypes.get(Edit.sel.type).name;
    Hist.commit();
    Props.remove(Edit.sel);
    editSelect(null);
    Hist.commit();
    toast(n + ' 치웠어요', () => Hist.undo());
  }
};

// 양 끝 손잡이
// 겹치지 않게 다른 소품 밖으로 밀어냄
function resolveOverlap(p, x, z) {
  if (p.type === 'wall' || p.h > 0.05 || isStruct(p) || PropTypes.get(p.type).hollow) return [x, z];
  const rp = PropTypes.get(p.type).radius * p.s;
  for (let it = 0; it < 3; it++)
    for (const o of Props.list) {
      if (o === p || o.h > 0.05 || o.type === 'wall' || isStruct(o) || PropTypes.get(o.type).hollow) continue;
      const ro = PropTypes.get(o.type).radius * o.s,
        dx = x - o.x,
        dz = z - o.z,
        d = hypot(dx, dz),
        m = (ro + rp) * 0.92;
      if (d < m) {
        if (d < 1e-3) {
          x += m;
          continue;
        }
        x = o.x + (dx * m) / d;
        z = o.z + (dz * m) / d;
      }
    }
  return [x, z];
}
// 캔버스 입력
function editDown(e, hh) {
  if (Smash.on && e.isPrimary !== false && smashDown(e)) return true;
  if (Wall.on) return wallDown(e);
  if (Build.on) return buildDown(e);
  if (Trail.on) return trailDown(e);
  if (e.pointerType === 'touch' && [...contacts.values()].some(v => v.touch && !v.prop && !v.heroDrag)) return false;
  if (hh) {
    contacts.set(e.pointerId, { heroDrag: true, sx: e.clientX, sy: e.clientY, moved: false });
    try {
      c.setPointerCapture(e.pointerId);
    } catch (_) {}
    return true;
  }
  const p =
    (B3.on && Edit.sel && isStruct(Edit.sel) && planPick(e.clientX, e.clientY) === Edit.sel ? Edit.sel : null) ||
    pickProp(e.clientX, e.clientY, e.pointerType === 'mouse' ? [6] : [10, 20]) ||
    (B3.on ? planPick(e.clientX, e.clientY) : null);
  if (!p) return false;
  const ph=isStruct(p)?resizePlaneHit(camRay(e.clientX,e.clientY),p.y):null;
  const hit = ph?{x:ph[0],z:ph[1]}:rayGround(e.clientX, e.clientY);
  contacts.set(e.pointerId, {
    prop: p,
    sx: e.clientX,
    sy: e.clientY,
    moved: false,
    startYaw:p.yaw, plane:isStruct(p)?p.y:null,
    fresh: Edit.sel !== p && (p.type === 'wall' || (isStruct(p) && !B3.on)),
    off: hit ? [p.x - hit.x, p.z - hit.z] : [0, 0],
  });
  try {
    c.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (Edit.sel !== p) editSelect(p);
  return true;
}
function editMove(a, e) {
  a.px = e.clientX;
  a.py = e.clientY;
  if (a.fresh) return; // 벽은 한 번 골라야 끌림(넓어서 실수로 끌리기 쉬움)
  if (!a.moved && hypot(e.clientX - a.sx, e.clientY - a.sy) > 6) {
    a.moved = true;
    a.prop._drag = true;
  }
  if (!a.moved) return;
  const ph=a.plane!==null?resizePlaneHit(camRay(e.clientX,e.clientY),a.plane):null;
  const hit = ph?{x:ph[0],z:ph[1],ok:true}:reach(rayGround(e.clientX, e.clientY), 18);
  if (!hit || !hit.ok) return;
  if(isStruct(a.prop)){
    const p=a.prop,root=assemblyRoot(p),x=hit.x+a.off[0],z=hit.z+a.off[1];
    if(root!==p)assemblyMoveRoot(p,x,z);
    else Props.update(p,planSnap(p,x,z,a.startYaw));
  }else moveProp(a.prop, hit.x + a.off[0], hit.z + a.off[1]);
}
function editUp(a) {
  if (a.prop._drag) {
    a.prop._drag = false;
    if(isStruct(a.prop))assemblyCommit(a.prop);
    propTouchShadow(a.prop);
  }
}
// 회전 다이얼: 좌우로 끌면 회전, 45° 근처에서 놓으면 맞춤
const DIAL_K = 0.011;
let dialDrag = null;
selDial.addEventListener('pointerdown', e => {
  if (!Edit.sel) return;
  dialDrag = { x: e.clientX };
  Edit.sel._drag = true;
  try {
    selDial.setPointerCapture(e.pointerId);
  } catch (_) {}
  e.stopPropagation();
});
selDial.addEventListener('pointermove', e => {
  if (!dialDrag || !Edit.sel) return;
  const d = e.clientX - dialDrag.x;
  dialDrag.x = e.clientX;
  const p=isStruct(Edit.sel)?assemblyRoot(Edit.sel):Edit.sel;
  if(isStruct(p))assemblyTurnRoot(p,p.yaw-d*DIAL_K);else Props.update(p, { yaw: p.yaw - d * DIAL_K });
});
const dialEnd = () => {
  if (!dialDrag) return;
  dialDrag = null;
  let p = Edit.sel;
  if (!p) return;
  p._drag = false;
  if(isStruct(p))p=assemblyRoot(p);
  const q = PI / 4,
    sn = Math.round(p.yaw / q) * q;
  if (abs(wrapA(p.yaw - sn)) < 0.06) {if(isStruct(p))assemblyTurnRoot(p,sn);else Props.update(p, { yaw: sn });}
  else propTouchShadow(p);
};
selDial.addEventListener('pointerup', dialEnd);
selDial.addEventListener('pointercancel', dialEnd);
// PC: 선택한 소품을 방향키로 밀기 (화면 기준 방향). 선택이 있을 땐 캐릭터 대신 소품이 움직임
addEventListener(
  'keydown',
  e => {
    if (!UI.editMode || !Edit.sel) return;
    const m = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[e.key.toLowerCase()];
    if (e.key === 'Delete' || e.key === 'Backspace') {
      Hist.commit();
      Props.remove(Edit.sel);
      editSelect(null);
      Hist.commit();
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (!m) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const st = e.shiftKey ? 0.5 : 0.1,
      cy = cos(yaw),
      sy = sin(yaw),
      wx = (m[0] * cy + m[1] * sy) * st,
      wz = (-m[0] * sy + m[1] * cy) * st;
    moveProp(Edit.sel, Edit.sel.x + wx, Edit.sel.z + wz);
  },
  { capture: true },
);
// 편집 모드 카메라·캐릭터 조작. 보통 때와 같은 손짓: 빈 곳을 끌면 둘러봄
//   한 손가락: 물건을 끌면 물건이, 정령을 끌면 정령이, 빈 곳을 끌면 시점이 돌아감 (탭=선택 해제)
//   두 손가락: 같이 끌면 자리 이동, 벌리면 줌
//   마우스: 왼쪽 드래그 = 둘러보기, 오른쪽 드래그 = 자리 이동, 휠 = 줌
function editPan(dx, dy) {
  const f = Edit.focus;
  if (!f) return;
  B3.fit = null;
  const k = (2 * range) / (FOC * Math.max(1, c.clientHeight)),
    kf = k / Math.max(0.35, sin(look));
  f[0] += -cos(yaw) * dx * k - sin(yaw) * dy * kf;
  f[1] += sin(yaw) * dx * k - cos(yaw) * dy * kf;
  const R=ZONE.r+8;f[0]=clamp(f[0],ZONE.x-R,ZONE.x+R);f[1]=clamp(f[1],ZONE.z-R,ZONE.z+R);
}
function editCamMove(a, e) {
  const x = e.clientX,
    y = e.clientY,
    ox = a.x,
    oy = a.y,
    o = a.touch ? [...contacts.values()].find(v => v !== a && v.touch && !v.prop && !v.heroDrag) : null;
  a.x = x;
  a.y = y;
  if (o) {
    const d0 = hypot(ox - o.x, oy - o.y),
      d1 = hypot(x - o.x, y - o.y);
    if (d0 > 1) zoom = clamp((zoom * d1) / d0, 0.27, 2.7);
    editPan((x - ox) / 2, (y - oy) / 2);
    a.two = o.two = true;
  } else if (a.btn === 2) editPan(x - ox, y - oy);
  else if (!a.two) {
    // 두 손가락을 떼는 순간 남은 손가락 때문에 화면이 휙 돌지 않도록 a.two 는 떼기 전까지 쉼
    B3.fit = null;
    targetYaw -= (x - ox) * 0.006;
    targetTilt = clamp(targetTilt + (y - oy) * 0.005, 0.06, 1.44);
  }
  lastCam = performance.now();
  return true;
}
function editHeroMove(a, e) {
  a.px = e.clientX;
  a.py = e.clientY;
  if (!a.moved && hypot(e.clientX - a.sx, e.clientY - a.sy) > 6) a.moved = true;
  if (!a.moved) return;
  const hit = rayGround(e.clientX, e.clientY);
  if (!hit || !hit.ok) return;
  X = hit.x;
  Z = hit.z;
  vx = vz = 0;
}
// 매 프레임: 다이얼 눈금과 구조물 양 끝 손잡이
function editFrame() {
  const p = Edit.sel;
  if (!p || !UI.editMode) {
    if (p) editSelect(null);
    handleFrame(null);
    return;
  }
  if (!Props.list.includes(p)) {
    editSelect(null);
    return;
  }
  selTicks.style.transform = `translateX(${((((-p.yaw / DIAL_K) % 50) + 50) % 50) - 50}px)`;
  handleFrame(p);
}
