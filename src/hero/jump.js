// 점프. 화면 오른쪽 아래 버튼(누르고 있으면 계속) 또는 스페이스
const Jump = { v: 0, air: false, k: 0, land: 9, hold: false };
function jump() {
  if (Jump.air || UI.editMode || panelOpen || Cam.on || Sheets.id) return;
  Jump.v = 4.7;
  Jump.air = true;
  manualSit = false;
  idleT = 0;
  sit *= 0.3;
  lastInput = performance.now();
}
// 공중이면 높이를 직접 계산하고 true. f = 발밑 바닥
function jumpStep(f, dt) {
  Jump.land += dt;
  Jump.k = lerp(Jump.k, Jump.air ? 1 : 0, 1 - Math.exp(-dt * (Jump.air ? 14 : 18)));
  if (!Jump.air) return false;
  Jump.v -= 11.5 * dt;
  const next=HY+Jump.v*dt;
  if(Jump.v>0){HY=structCeiling(X,Z,HY,next);if(HY<next)Jump.v=0;}else HY=next;
  idleT = 0;
  if (Jump.v < 0 && HY <= f) {
    HY = f;
    Jump.air = false;
    Jump.land = 0;
    if (Jump.hold) setTimeout(jump, 70);
  }
  return true;
}
const jumpBob = () => (Jump.land < 0.6 ? -0.085 * sin(Math.min(1, Jump.land * 5) * PI) * Math.exp(-Jump.land * 3) : 0);
const jumpBtn = document.getElementById('jumpBtn');
jumpBtn.addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  Jump.hold = true;
  try {
    jumpBtn.setPointerCapture(e.pointerId);
  } catch (_) {}
  jump();
});
for (const k of ['pointerup', 'pointercancel'])
  jumpBtn.addEventListener(k, () => {
    Jump.hold = false;
  });
addEventListener('keydown', e => {
  if (e.key === ' ' && !UI.editMode && !panelOpen) {
    e.preventDefault();
    jump();
  }
});
