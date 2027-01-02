// 옮기기 도우미: 끄는 동안 패널 치우기 · 가장자리에서 화면 밀기 · 꾸밀 수 있는 끝 표시 · 처음 한 번 안내
const ring = document.getElementById('ring'),
  ringP = ring.firstChild;
let ringK = 0,
  edgeT = 0;
function hintOnce(key, text) {
  try {
    if (localStorage.getItem('hint-' + key)) return;
    localStorage.setItem('hint-' + key, '1');
  } catch (_) {}
  toast(text);
}
function assistFrame(dt) {
  let a = null;
  if (UI.editMode)
    for (const v of contacts.values())
      if ((v.prop || v.heroDrag) && v.moved) {
        a = v;
        break;
      }
  const carry = document.body.classList.contains('carrying'),
    act = !!a || carry || !!hd;
  document.body.classList.toggle('moving', !!a || !!hd);
  // 가장자리에 잠깐 머물러야 천천히 밀림. 지나가다 스친 것으로는 화면이 움직이지 않음
  let x = 0,
    y = 0;
  if (a && a.px !== undefined) {
    const m = 26;
    x = a.px < m ? 1 : a.px > innerWidth - m ? -1 : 0;
    y = a.py < 70 ? 1 : a.py > innerHeight - m ? -1 : 0;
  }
  edgeT = x || y ? edgeT + dt : 0;
  if (edgeT > 0.35) {
    const v0 = 210 * Math.min(1, (edgeT - 0.35) / 0.6) * dt;
    editPan(x * v0, y * v0);
    const e = { clientX: a.px, clientY: a.py };
    a.prop ? editMove(a, e) : editHeroMove(a, e);
  }
  // 구역 끝에 가까워지면 경계선이 드러남
  const p = a ? a.prop || { x: X, z: Z } : act || Build.stroke ? Edit.sel || (Build.stroke && Build.stroke.p) : null,
    d = p ? Math.max(abs(p.x-ZONE.x),abs(p.z-ZONE.z)) : 0,
    to = p ? smooth(ZONE.r - 7, ZONE.r - 1.5, d) : 0;
  ringK = lerp(ringK, to, 1 - Math.exp(-dt * 9));
  if (ringK < 0.02) {
    if (ring.style.display !== 'none') ring.style.display = 'none';
    return;
  }
  let s = '',
    pen = false;
  for (let i = 0; i <= 96; i++) {
    const t = (i / 96) * T,
      k=ZONE.r/Math.max(abs(sin(t)),abs(cos(t))),
      x = ZONE.x + sin(t) * k,
      z = ZONE.z + cos(t) * k,
      q = project([x, Math.max(H(x, z), -0.46) + 0.05, z]);
    if (!q || q.y < -400 || q.y > innerHeight + 400 || abs(q.x) > 4000) {
      pen = false;
      continue;
    }
    s += (pen ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1);
    pen = true;
  }
  ring.style.display = 'block';
  ring.style.opacity = ringK;
  ringP.setAttribute('d', s);
}
