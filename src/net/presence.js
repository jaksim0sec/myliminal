// 지금 이 공간을 같이 보고 있는 사람 수. 누구인지는 모르고 숫자만. 나 혼자면 아무것도 안 보임
const Here = {
    // 기기마다 하나. 새로고침하거나 창을 두 개 열어도 나를 다른 사람으로 세지 않음
    id: (() => {
      const old = jget('meadow-here-id', '');
      if (/^[a-f0-9]{16}$/.test(old)) return old;
      const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
      jset('meadow-here-id', id);
      return id;
    })(),
    t: 2,
    n: 0,
  },
  eyes = document.getElementById('eyes');
const hereOn = () => !WORLD.official && Net.on && (Net.name || Home.name) && !Net.missing;
async function herePing() {
  try {
    const r = await api('POST', wpath() + '/here', { id: Here.id });
    if (r.ok) {
      Here.n = r.j.now | 0;
      syncStones(r.j.stones);
    }
  } catch (_) {}
  eyes.classList.toggle('on', Here.n > 0);
  eyes.querySelector('b').textContent = Here.n;
  eyes.setAttribute('aria-label', `지금 ${Here.n}명이 같이 보고 있어요`);
}
function hereFrame(dt) {
  if (!hereOn() || document.hidden || (Here.t -= dt) > 0) return;
  Here.t = 90;
  herePing();
}
addEventListener('pagehide', () => {
  if (hereOn())
    try {
      fetch('/api/' + wpath() + '/here', {
        method: 'POST',
        keepalive: true,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: Here.id, bye: 1 }),
      });
    } catch (_) {}
});
eyes.onclick = () => toast(`지금 ${Here.n}명이 같이 보고 있어요`);
