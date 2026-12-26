// 편지 쓰기(손님). 종이 위에 바로 쓰고, 아래 줄에서 꾸밈
const pen = document.getElementById('pen'),
  penP = document.getElementById('penP'),
  penT = document.getElementById('penT'),
  penF = document.getElementById('penF'),
  penN = document.getElementById('penN'),
  penK = document.getElementById('penK'),
  penS = document.getElementById('penS'),
  penM = document.getElementById('penM');
const PEN_KEY = 'meadow-pen-v1',
  Pen = { paper: 'cream', d: deco0(), tab: 'paper', ok: '', busy: false, sel: null };
{
  const o = jget(PEN_KEY, null); // 종이·글씨체·우표는 지난번 그대로, 스티커는 매번 새로
  if (o) Object.assign(Pen, { paper: LETTER.papers[o.paper] ? o.paper : 'cream', d: { ...cleanDeco(o.d), s: [] } });
}
const mailDay = () => new Date().toISOString().slice(0, 10),
  sentKey = () => (Net.name || 'here') + mailDay(),
  sentToday = () => {
    const s = jget('meadow-sent-v1', {});
    return s.k === sentKey() ? s.n : 0;
  };
function penOpen() {
  if (sentToday() >= LETTER.perDay) {
    toast('편지는 하루에 세 통까지 넣을 수 있어요');
    return;
  }
  penUI();
  penTab(Pen.tab);
  penCount();
  penShow();
}
const penFull = () => matchMedia('(pointer:coarse),(max-width:600px)').matches;
function penShow() {
  openSheet('pen', () => stickerPick(null));
  penSize();
}
// 종이 폭: 키보드가 떠도 다 보일 크기로 처음부터 잡아서, 키보드가 오르내려도 종이가 그대로 있게 함
const PEN_R = 0.86; // 종이 높이 / 폭
function penSize() {
  if (!penFull()) {
    pen.style.removeProperty('--pw');
    pen.classList.remove('tight', 'scr');
    return;
  }
  const head = document.getElementById('penH').offsetHeight + parseFloat(getComputedStyle(pen).paddingTop) + 14,
    wide = Vis.full <= 480 && innerWidth >= 560,
    see = wide ? Vis.full : Vis.full - (jget('meadow-kb', 0) || Vis.full * 0.51), // 이 기기 키보드를 한 번 봤으면 그 높이로
    calm = clamp((Math.max(see, Vis.full * 0.4) - head) / PEN_R, 252, Math.min(innerWidth - 28, 430)),
    w = Vis.kb ? Math.min(calm, Math.max(252, (Vis.h - head) / PEN_R)) : calm,
    left = Vis.h - head - w * PEN_R;
  if (Vis.kb && !wide) jset('meadow-kb', Math.round(Math.max(Vis.full - Vis.h, jget('meadow-kb', 0) || 0)));
  pen.style.setProperty('--pw', Math.floor(w) + 'px');
  pen.classList.toggle('tight', Vis.kb && (wide || left < 122));
  pen.classList.toggle('scr', left < -6);
  if (left < -6) penSee();
  if (scrollY) scrollTo(0, 0); // 사파리가 입력칸을 보이려고 밀어 올린 화면을 되돌림
}
// 쓰고 있는 줄이 보이게 (종이가 다 안 들어갈 때만)
function penSee() {
  const box = document.getElementById('penW'),
    e = document.activeElement;
  if (e === penF) box.scrollTop = box.scrollHeight;
  else if (e === penT) {
    const lh = parseFloat(getComputedStyle(penT).lineHeight) || 24,
      m = penT.cloneNode();
    m.removeAttribute('id');
    m.style.cssText = 'position:absolute;visibility:hidden;height:0!important;width:' + penT.clientWidth + 'px';
    penT.parentNode.appendChild(m);
    m.value = penT.value.slice(0, penT.selectionStart) || ' ';
    const y = m.scrollHeight;
    m.remove();
    box.scrollTop = Math.max(0, penT.offsetTop + y + lh - box.clientHeight + 8);
  }
}
document.getElementById('penX').onclick = () => closeSheet();
// 종이 밖을 누르면 키보드를 내림. 꾸미기 줄을 누를 때는 키보드를 그대로 둠
document.getElementById('penW').addEventListener('pointerdown', e => {
  if (e.target.id === 'penW') document.activeElement.blur();
});
document.getElementById('penD').addEventListener('mousedown', e => e.preventDefault());
function penUI() {
  paperStyle(penP, Pen.paper, Pen.d);
  if (Pen.d.m) Pen.d.m.l = { mat: Look.mat, hat: Look.hat, hd: Look.hd, hc: Look.hc };
  stampFill(penM, Pen.d.m);
  jset(PEN_KEY, { paper: Pen.paper, d: { ...Pen.d, s: [] } });
  for (const b of penS.children) if (b._on) b.classList.toggle('on', b._on());
}
function penTab(k) {
  Pen.tab = k;
  for (const b of document.querySelectorAll('#penTabs div')) b.classList.toggle('on', b.dataset.t === k);
  penS.className = k;
  if (k !== 'sticker') stickerPick(null);
  penS.innerHTML = '';
  penS.scrollLeft = 0;
  const add = (cls, label, on, fn, html) => {
    const b = document.createElement('div');
    b.className = cls;
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', label);
    if (html) b.innerHTML = html;
    b._on = on;
    b.onclick = () => {
      fn(b);
      penUI();
    };
    penS.appendChild(b);
    return b;
  };
  if (k === 'paper')
    for (const [id, n] of Object.entries(LETTER.papers))
      add(
        'pchip',
        n + ' 편지지',
        () => Pen.paper === id,
        () => (Pen.paper = id),
        '<i></i><b></b>',
      ).querySelector('b').textContent = n;
  if (k === 'text') {
    for (const [id, n] of Object.entries(LETTER.fonts))
      add(
        'fchip ' + id,
        n,
        () => Pen.d.f === id,
        () => ((Pen.d.f = id), penTrim()),
      ).textContent = n;
    penS.appendChild(Object.assign(document.createElement('i'), { className: 'sep' }));
    LETTER.inks.forEach(
      (n, i) =>
        (add(
          'ink',
          n + ' 잉크',
          () => Pen.d.c === i,
          () => (Pen.d.c = i),
        ).dataset.c = i),
    );
    penS.appendChild(Object.assign(document.createElement('i'), { className: 'sep' }));
    add(
      'fchip al',
      '가운데 맞춤',
      () => Pen.d.a === 'c',
      () => (Pen.d.a = Pen.d.a === 'c' ? 'l' : 'c'),
      iconSet({ a: 'text-align-center' }).a,
    );
  }
  if (k === 'sticker')
    for (const [id, n] of Object.entries(LETTER.stickerNames))
      add('schip', n + ' 스티커', null, () => stickerAdd(id)).style.backgroundImage =
        `url("${asset('stickers/' + id + '.svg')}")`;
  if (k === 'stamp') {
    add(
      'fchip',
      '우표 없음',
      () => !Pen.d.m,
      () => (Pen.d.m = null),
    ).textContent = '없음';
    for (const [t, n] of Object.entries(LETTER.stamps)) {
      const b = add(
        'mchip',
        n + ' 우표',
        () => !!Pen.d.m && Pen.d.m.t === t,
        () => (Pen.d.m = { t }),
        '<div class="stm"></div>',
      );
      stampFill(b.firstChild, { t, l: Look });
    }
  }
  penUI();
}
for (const b of document.querySelectorAll('#penTabs div')) b.onclick = () => penTab(b.dataset.t);

// ---------- 스티커: 누르면 종이에 붙고, 끌어서 옮기고, 모서리 손잡이로 돌리고 키움. 종이 밖으로 끌면 떨어짐 ----------
function stickerAdd(k) {
  if (Pen.d.s.length >= LETTER.stickers) {
    toast(`스티커는 ${LETTER.stickers}개까지 붙일 수 있어요`);
    return;
  }
  const n = Pen.d.s.length,
    q = {
      k,
      x: 0.8 - (n % 4) * 0.19,
      y: k === 'tape' ? 0.03 : 0.72 - Math.floor(n / 4) * 0.2,
      r: k === 'tape' ? -0.04 : (Math.random() - 0.5) * 0.5,
      z: 1,
    };
  Pen.d.s.push(q);
  const el = stickerLive(q);
  el.animate([{ scale: 1.7, opacity: 0 }, { scale: 0.92, opacity: 1, offset: 0.6 }, { scale: 1 }], {
    duration: 260,
    easing: 'ease-out',
  });
  stickerPick(el);
}
function stickerPick(el) {
  Pen.sel = el;
  for (const e of penK.children) e.classList.toggle('sel', e === el);
}
function stickerLive(q) {
  const el = stickerEl(q),
    hd = document.createElement('u');
  el.appendChild(hd);
  penK.appendChild(el);
  let d = null;
  const drop = () => {
    el.remove();
    Pen.d.s.splice(Pen.d.s.indexOf(q), 1);
    if (Pen.sel === el) Pen.sel = null;
  };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (document.activeElement === penT) penT.blur();
    stickerPick(el);
    const r = penP.getBoundingClientRect(),
      c0 = [r.x + q.x * r.width, r.y + q.y * r.height];
    d = {
      r,
      turn: e.target === hd,
      x: e.clientX,
      y: e.clientY,
      q0: { ...q },
      c0,
      a: Math.atan2(e.clientY - c0[1], e.clientX - c0[0]),
      l: hypot(e.clientX - c0[0], e.clientY - c0[1]),
    };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (!d) return;
    if (d.turn) {
      q.r = wrapA(d.q0.r + Math.atan2(e.clientY - d.c0[1], e.clientX - d.c0[0]) - d.a);
      if (abs(q.r) < 0.06) q.r = 0;
      q.z = clamp((d.q0.z * hypot(e.clientX - d.c0[0], e.clientY - d.c0[1])) / d.l, 0.5, 2.4);
    } else {
      q.x = d.q0.x + (e.clientX - d.x) / d.r.width;
      q.y = d.q0.y + (e.clientY - d.y) / d.r.height;
      el.classList.toggle('off', q.x < -0.03 || q.x > 1.03 || q.y < -0.04 || q.y > 1.04);
    }
    stickerPut(el, q);
  });
  const up = () => {
    if (!d) return;
    d = null;
    if (el.classList.contains('off')) drop();
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return el;
}
penP.addEventListener('pointerdown', () => stickerPick(null));

// ---------- 글자 수와 줄 수를 넘기면 더 안 써짐 (한글 조합 중에는 끝난 뒤에 정리) ----------
function penCount() {
  const n = [...penT.value.trim()].length;
  penN.textContent = n ? `${n} / ${LETTER.chars}` : '';
  document.getElementById('penGo').classList.toggle('dim', !n);
  document.getElementById('penV').style.display = Net.veil ? '' : 'none';
}
function penTrim() {
  const over = () => penT.scrollHeight > penT.clientHeight + 4 || penT.value.split('\n').length > LETTER.lines;
  let v0 = penT.value.replace(/\n{3,}/g, '\n\n');
  if ([...v0].length > LETTER.chars) v0 = [...v0].slice(0, LETTER.chars).join('');
  if (v0 !== penT.value) penT.value = v0;
  if (over()) {
    const at = penT.selectionStart;
    penT.value = Pen.ok;
    penT.selectionStart = penT.selectionEnd = Math.min(at, Pen.ok.length);
    while (penT.value && over()) penT.value = penT.value.slice(0, -1);
  }
  Pen.ok = penT.value;
  penCount();
}
penT.addEventListener('input', e => {
  e.isComposing ? penCount() : penTrim();
  if (pen.classList.contains('scr')) penSee();
});
penT.addEventListener('compositionend', penTrim);
penF.addEventListener('input', e => {
  if (!e.isComposing && [...penF.value].length > LETTER.from) penF.value = [...penF.value].slice(0, LETTER.from).join('');
});

document.getElementById('penGo').onclick = async () => {
  penTrim();
  const text = penT.value.trim();
  if (!text || Pen.busy) return;
  Pen.busy = true;
  penT.blur();
  penF.blur();
  stickerPick(null);
  const L = { text, from: penF.value.trim(), paper: Pen.paper, deco: JSON.parse(JSON.stringify(Pen.d)) };
  try {
    const msg = await letterFly(L, letterSend(L));
    if (msg) {
      penShow();
      toast(msg);
      return;
    }
    jset('meadow-sent-v1', { k: sentKey(), n: sentToday() + 1 });
    penT.value = Pen.ok = '';
    Pen.d.s = [];
    penK.innerHTML = '';
  } finally {
    Pen.busy = false;
  }
};
// 보내기. 잘 갔으면 '', 아니면 보여 줄 말
async function letterSend(L) {
  if (Net.on && !WORLD.preview)
    try {
      const r = await api('POST', wpath() + '/letters', L);
      return r.ok
        ? ''
        : r.code === 429
          ? '편지는 하루에 세 통까지 넣을 수 있어요'
          : '편지를 넣지 못했어요. 잠시 뒤에 다시 해 주세요';
    } catch (_) {
      return '인터넷 연결을 확인해 주세요';
    }
  const l = jget(MAIL_KEY, []);
  l.unshift({ id: 'l' + Date.now().toString(36), at: Date.now(), read: false, ...L });
  jset(MAIL_KEY, l.slice(0, 200));
  return '';
}
