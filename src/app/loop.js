// 프레임 페이싱: 움직일 때는 60번, 가만히 있을 때는 30번. 배터리가 거의 없을 때만 더 아낌
let loop,
  lastDraw = 0,
  lastInput = 0,
  lowPower = false;
try {
  navigator.getBattery &&
    navigator.getBattery().then(b => {
      const f = () => {
        lowPower = !b.charging && b.level < 0.15;
      };
      f();
      b.addEventListener('chargingchange', f);
      b.addEventListener('levelchange', f);
    });
} catch (_) {}
// 화면이 한 번 바뀌는 시간. 90·120Hz 화면에서도 고르게 나뉘도록 실제로 재서 씀
const Tick = { ms: 1000 / 60, at: 0, d: [] };
function tickFrame(ms) {
  const d = ms - Tick.at;
  Tick.at = ms;
  if (d < 4 || d > 60) return;
  Tick.d.push(d);
  if (Tick.d.length < 40) return;
  const p = Tick.d.sort((a, b) => a - b)[8];
  Tick.d.length = 0;
  if (p < 17.5) Tick.ms = lerp(Tick.ms, p, 0.5);
}
for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel'])
  addEventListener(
    ev,
    () => {
      lastInput = performance.now();
    },
    { passive: true, capture: true },
  );
function busy(now) {
  return (
    now - lastInput < 2500 ||
    motion > 0.02 ||
    abs(yaw - targetYaw) > 0.003 ||
    abs(tilt - targetTilt) > 0.003 ||
    contacts.size ||
    todTarget !== null ||
    abs(sit - sitTarget) > 0.01
  );
}
let paceWas = 0;
function animate(ms) {
  loop = requestAnimationFrame(animate);
  tickFrame(ms);
  // 편지를 쓰는 동안에는 뒤가 거의 안 보이므로 멈춰 둠: 글자가 밀리지 않고, 키보드가 화면 크기를 바꿔도 다시 그리지 않음
  const hold = Fly.hold || (Sheets.id === 'pen' && penFull() && performance.now() - Sheets.at > 600);
  if (still() || hold) {
    const d = Math.min(0.5, (ms - lastDraw) / 1000);
    if (d < 0.1) return;
    lastDraw = ms;
    netFrame(d);
    hereFrame(d);
    return;
  }
  const fps = performance.now() - flickT < 150 ? 20 : busy(ms) ? (lowPower ? 40 : 60) : lowPower ? 20 : 30,
    n = Math.max(1, Math.round(1000 / fps / Tick.ms + (Perf.lv > 1 ? 0.1 : -0.1))),
    want = n * Tick.ms,
    raw = ms - lastDraw;
  if (raw < want - Tick.ms * 0.5) return;
  lastDraw = ms;
  if (!coverOn() && !document.hidden) perfTick(raw, Math.max(want, paceWas));
  paceWas = want;
  frame(ms);
}
c.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  cancelAnimationFrame(loop);
});
c.addEventListener('webglcontextrestored', () => location.reload());
