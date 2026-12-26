// 보내는 연출: 종이가 세 겹으로 접히고 → 봉투에 들어가 덮개가 닫히고 → 우편통으로 날아가고 → 글씨 없이 체크 하나
const flyEl = document.getElementById('fly'),
  okEl = document.getElementById('okay');
const go = (el, frames, ms, easing = 'cubic-bezier(.4,0,.2,1)', delay = 0) =>
  el.animate(frames, { duration: ms, easing, delay, fill: 'both' }).finished;
const Fly = { hold: false }; // 접는 동안에는 뒤 풍경을 멈춰서 연출이 끊기지 않게
// sent: 서버 답을 기다리는 약속. 잘 안 됐으면 봉투에 넣기 전에 멈추고 그 말을 돌려줌
async function letterFly(L, sent) {
  const r = penP.getBoundingClientRect(),
    h3 = r.height / 3,
    slow = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.01 : 1;
  flyEl.innerHTML =
    '<div class="fo"></div><div class="en"><i class="bk"></i><i class="fl"></i><i class="fr"></i><div class="stm"></div></div>';
  const fo = flyEl.firstChild,
    en = flyEl.lastChild,
    [, fl] = en.children;
  Object.assign(fo.style, { left: r.x + 'px', top: r.y + 'px', width: r.width + 'px', height: r.height + 'px' });
  const parts = [0, 1, 2].map(i => {
    const p = document.createElement('div');
    p.className = 'f3';
    p.style.cssText = `top:${i * h3}px;height:${h3 + 0.5}px;transform-origin:50% ${i ? 0 : 100}%`;
    p.innerHTML = '<div class="ff"><div></div></div><div class="fb"></div>';
    const c0 = p.querySelector('.ff div');
    paperFill(c0, L);
    c0.style.cssText = `position:absolute;left:0;top:${-i * h3}px;width:${r.width}px;height:${r.height}px`;
    p.querySelector('.fb').dataset.p = L.paper;
    fo.appendChild(p);
    return p;
  });
  en.dataset.p = L.paper;
  stampFill(en.querySelector('.stm'), cleanDeco(L.deco).m);
  const ew = Math.min(r.width * 0.86, 330),
    eh = ew * 0.62,
    ex = r.x + (r.width - ew) / 2,
    ey = Math.max(90, Vis.full * 0.44 - eh / 2); // 키보드가 내려가는 중이어도 같은 자리
  Object.assign(en.style, { left: ex + 'px', top: ey + 'px', width: ew + 'px', height: eh + 'px' });
  en.style.visibility = 'hidden'; // 다 접힐 때까지는 안 보임
  flyEl.classList.add('on');
  closeSheet();
  try {
    // 접기 → 봉투 → 덮개를 조금씩 겹쳐서 이어 감. 서버 답은 접는 도중이 아니라 다 봉한 뒤에만 기다림
    Fly.hold = true;
    frame(performance.now()); // 편지 쓰기 화면이 걷힌 풍경을 한 장 그려 두고 멈춤
    let msg,
      back = false;
    sent.then(q => {
      msg = q;
      back = true;
    });
    go(parts[2], [{ transform: 'rotateX(0)' }, { transform: 'rotateX(179deg)' }], 210 * slow, 'cubic-bezier(.4,0,.3,1)');
    parts[0].style.zIndex = 3;
    const k = (ew * 0.9) / r.width,
      dy = ey + eh * 0.5 - (r.y + r.height / 2),
      up = `translateY(${dy - eh * 0.72}px) scale(${k})`;
    await go(parts[0], [{ transform: 'rotateX(0)' }, { transform: 'rotateX(-179deg)' }], 200 * slow, 'cubic-bezier(.4,0,.3,1)', 110 * slow);
    en.style.visibility = '';
    fo.style.zIndex = 2;
    go(en, [{ transform: `translateY(${Vis.full - ey}px)` }, { transform: 'none' }], 230 * slow, 'cubic-bezier(.2,1,.3,1)');
    await go(fo, [{ transform: 'none' }, { transform: up }], 200 * slow, 'cubic-bezier(.3,.9,.3,1)');
    // 봉투 뒷면과 앞면 사이로 들어가도록 자리를 옮김
    fo.style.zIndex = '';
    en.insertBefore(fo, en.querySelector('.fr'));
    Object.assign(fo.style, { left: r.x - ex + 'px', top: r.y - ey + 'px' });
    await go(fo, [{ transform: up }, { transform: `translateY(${dy + eh * 0.06}px) scale(${k})` }], 150 * slow, 'cubic-bezier(.5,0,.6,1)');
    fl.style.zIndex = 5;
    await go(fl, [{ transform: 'rotateX(180deg)' }, { transform: 'rotateX(0)' }], 130 * slow, 'cubic-bezier(.4,0,.3,1)');
    fo.style.visibility = 'hidden';
    if (!back) {
      // 인터넷이 느리면 봉한 봉투가 가만히 떠서 기다림
      const w = en.animate([{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-1.2deg)' }, { transform: 'none' }], { duration: 1100, iterations: Infinity, easing: 'ease-in-out' });
      await sent;
      w.cancel();
    }
    if (msg) {
      await go(en, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(40px)', opacity: 0 }], 180 * slow);
      return msg; // 쓰던 편지는 그대로 있음
    }
    // 우편통까지 포물선으로
    Fly.hold = false;
    const m = mailboxNear(99),
      q = m && project([m.x, m.y + 1.08 * m.s, m.z]),
      a = [ex + ew / 2, ey + eh / 2],
      b = q ? [clamp(q.x, 24, innerWidth - 24), clamp(q.y, 70, innerHeight * 0.8)] : [innerWidth / 2, 90],
      mid = [(a[0] + b[0]) / 2 + (b[0] > a[0] ? -60 : 60), Math.min(a[1], b[1]) - 90],
      path = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mid[0] + t * t * b[0],
        y = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * mid[1] + t * t * b[1];
      path.push({
        transform: `translate(${x - a[0]}px,${y - a[1]}px) rotate(${sin(t * PI) * (b[0] > a[0] ? 13 : -13)}deg) scale(${lerp(1, 0.07, Math.pow(t, 0.8))})`,
        opacity: t > 0.93 ? 0 : 1,
      });
    }
    await go(en, path, 460 * slow, 'cubic-bezier(.45,.05,.6,.95)');
    if (m) {
      m._pop = performance.now();
      if (!Net.on || WORLD.preview) {
        m.meta.letter = true;
        propTouchShadow(m);
      }
    }
    okay('편지를 넣었어요');
    return '';
  } finally {
    Fly.hold = false;
    flyEl.classList.remove('on');
    flyEl.innerHTML = '';
  }
}
// 글씨 없는 성공 표시: 동그라미가 그려지고 체크가 그어짐. say는 화면을 읽어 주는 기기에만 들림
let okT = 0;
function okay(say) {
  clearTimeout(okT);
  okEl.classList.remove('on');
  void okEl.offsetWidth;
  okEl.querySelector('span').textContent = say || '';
  okEl.classList.add('on');
  try {
    navigator.vibrate && navigator.vibrate([12, 60, 18]);
  } catch (_) {}
  okT = setTimeout(() => okEl.classList.remove('on'), 1750);
}
