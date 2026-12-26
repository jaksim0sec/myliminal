// 프레임 페이싱(배터리 절약)
let pacedFps = 60,
  loop,
  lastDraw = 0,
  lastInput = 0,
  onBattery = false;
try {
  navigator.getBattery &&
    navigator.getBattery().then(b => {
      const f = () => {
        onBattery = !b.charging;
      };
      f();
      b.addEventListener('chargingchange', f);
    });
} catch (_) {}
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
function animate(ms) {
  loop = requestAnimationFrame(animate);
  if (still()) {
    const d = Math.min(0.5, (ms - lastDraw) / 1000);
    if (d < 0.1) return;
    lastDraw = ms;
    netFrame(d);
    hereFrame(d);
    return;
  }
  const fps = performance.now() - flickT < 150 ? 20 : busy(ms) ? (onBattery ? 40 : 60) : onBattery ? 20 : 30;
  if (ms - lastDraw < 1000 / fps - 2) return;
  lastDraw = ms;
  pacedFps = fps;
  frame(ms);
}
c.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  cancelAnimationFrame(loop);
});
c.addEventListener('webglcontextrestored', () => location.reload());
