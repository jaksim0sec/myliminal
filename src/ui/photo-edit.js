// 찍은 사진 고치기. 필터 줄(실제 사진으로 미리보기) · 세기 · 조정. 사진을 누르고 있으면 원본
const Ed = { on: false, src: null, e: PF0(), tab: 'f', a: 'ex', next: null, from: '' },
  ed = document.getElementById('ed'),
  edV = document.getElementById('edV'),
  edL = document.getElementById('edL'),
  edR = document.getElementById('edR'),
  edRn = document.getElementById('edRn');
const still = () => Ed.on || Shr.on || Tv.on || Pv.on;
// from: 'cam' 카메라에서 / 'share' 공유 화면에서
function edOpen(src, from, e) {
  Ed.on = true;
  Ed.src = src;
  Ed.from = from;
  Ed.e = e ? { f: e.f, k: e.k, adj: { ...e.adj } } : PF0();
  Ed.tab = 'f';
  ed.classList.add('on');
  document.body.classList.add('still');
  document.getElementById('edGo').textContent = from === 'share' ? '완료' : '다음';
  edFit();
  edTab('f');
  edDraw();
}
function edClose() {
  Ed.on = false;
  ed.classList.remove('on');
  document.body.classList.toggle('still', still());
}
function edFit() {
  const s = Ed.src;
  if (!s) return;
  const wide = innerHeight <= 480,
    W = wide ? innerWidth - 370 : innerWidth - 24,
    H1 = wide ? innerHeight - 76 : innerHeight - 76 - 218,
    a = s.width / s.height;
  let w = Math.min(W, 520),
    h = w / a;
  if (h > H1) {
    h = H1;
    w = h * a;
  }
  edV.style.width = w + 'px';
  edV.style.height = h + 'px';
  const d = Math.min(devicePixelRatio || 1, 2);
  edV.width = Math.min(s.width, Math.round(w * d));
  edV.height = Math.round(edV.width / a);
}
let edRaw = false,
  edQ = 0;
function edDraw() {
  if (edQ) return;
  edQ = 1;
  queueMicrotask(() => {
    edQ = 0;
    if (!Ed.on) return;
    edV.getContext('2d').drawImage(pfDraw(Ed.src, pfMix(edRaw ? PF0() : Ed.e), edV.width, edV.height), 0, 0);
  });
}
function edTab(k) {
  Ed.tab = k;
  for (const b of document.querySelectorAll('#edT div')) b.classList.toggle('on', b.dataset.t === k);
  edL.className = k;
  edL.innerHTML = '';
  edL.scrollLeft = 0;
  if (k === 'f')
    FILTERS.forEach(([n], i) => {
      const d = document.createElement('div'),
        q = document.createElement('canvas'),
        b = document.createElement('b');
      q.width = 136;
      q.height = 168;
      q.getContext('2d').drawImage(pfDraw(Ed.src, pfMix({ f: i, k: 1, adj: Ed.e.adj }), 136, 168, 0.55), 0, 0);
      b.textContent = n;
      d.append(q, b);
      d.setAttribute('role', 'button');
      d.onclick = () => {
        if (Ed.e.f !== i) {
          Ed.e.f = i;
          Ed.e.k = 1;
        }
        edUI();
        edDraw();
      };
      edL.appendChild(d);
    });
  else
    ADJ.forEach(([id, n]) => {
      const d = document.createElement('div');
      d.innerHTML = `<i>${ED_ICON[id]}</i><b>${n}</b>`;
      d.dataset.a = id;
      d.setAttribute('role', 'button');
      d.onclick = () => {
        Ed.a = id;
        edUI();
      };
      edL.appendChild(d);
    });
  edUI();
}
function edUI() {
  const e = Ed.e,
    f = Ed.tab === 'f';
  [...edL.children].forEach((d, i) => {
    const on = f ? i === e.f : d.dataset.a === Ed.a;
    d.classList.toggle('on', on);
    if (!f) d.classList.toggle('set', !!e.adj[d.dataset.a]);
    if (on) {
      const x = d.offsetLeft - (edL.clientWidth - d.offsetWidth) / 2;
      edL.scrollTo({ left: x, behavior: 'smooth' });
    }
  });
  const pos = f || ADJ_POS[Ed.a];
  edR.min = pos ? 0 : -1;
  edR.value = f ? e.k : e.adj[Ed.a] || 0;
  document.getElementById('edS').classList.toggle('off', f && !e.f);
  edNum();
}
const edNum = () => {
  const v0 = Math.round(+edR.value * 100);
  edRn.textContent = v0;
  edR.style.setProperty('--a', (+edR.min ? Math.min(50, 50 + v0 / 2) : 0) + '%');
  edR.style.setProperty('--b', (+edR.min ? Math.max(50, 50 + v0 / 2) : v0) + '%');
};
edR.addEventListener('input', () => {
  let v0 = +edR.value;
  if (abs(v0) < 0.035 && +edR.min) edR.value = v0 = 0;
  if (Ed.tab === 'f') Ed.e.k = v0;
  else Ed.e.adj[Ed.a] = v0;
  edNum();
  edDraw();
});
for (const b of document.querySelectorAll('#edT div')) b.onclick = () => edTab(b.dataset.t);
for (const [ty, v0] of [
  ['pointerdown', true],
  ['pointerup', false],
  ['pointercancel', false],
  ['pointerleave', false],
])
  edV.addEventListener(ty, () => {
    if (edRaw !== v0) {
      edRaw = v0;
      edDraw();
    }
  });
document.getElementById('edX').onclick = () => {
  edClose();
  if (Ed.from === 'share' && Shr.on) return;
};
document.getElementById('edGo').onclick = () => {
  const e = Ed.e,
    src = Ed.src;
  edClose();
  if (Ed.from === 'share' && Shr.on) {
    Shr.e = e;
    shrDraw();
  } else shareOpen({ src, e });
};
addEventListener('resize', () => {
  if (Ed.on) {
    edFit();
    edDraw();
  }
});
function camShow(o) {
  Cam.shot = o;
  if (o) edOpen(o, 'cam');
  else if (Ed.on) edClose();
}
