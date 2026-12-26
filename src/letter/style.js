// 편지 꾸밈: 편지지 · 글씨체 · 잉크 · 스티커 · 우표(보내는 사람의 정령 얼굴)
//   편지 하나 = {text, from, paper, deco:{f 글씨체, c 잉크, a 정렬, s:[{k 스티커, x, y 종이 폭·높이 비율, r 회전, z 크기}], m:{t 우표 바탕, l 정령 모습}}}
//   이름을 늘리면 worker/letters.js 의 목록에도 추가
const LETTER = {
  chars: 160,
  lines: 8,
  from: 12,
  perDay: 3,
  stickers: 10,
  papers: {
    cream: '크림',
    sky: '하늘',
    kraft: '누런 종이',
    night: '밤하늘',
    grid: '모눈',
    dusk: '노을',
    meadow: '들판',
    snow: '눈',
  },
  fonts: { serif: '바탕', hand: '손글씨', sans: '고딕' },
  inks: ['기본', '파랑', '빨강', '초록', '보라', '밤색'],
  stickerNames: {
    daisy: '들꽃',
    moon: '달',
    star: '별',
    cloud: '구름',
    heart: '하트',
    leaf: '잎',
    butterfly: '나비',
    mushroom: '버섯',
    snow: '눈송이',
    door: '문',
    cassette: '카세트',
    tape: '테이프',
  },
  stamps: { day: '낮', dusk: '노을', night: '밤' },
};
const deco0 = () => ({ f: 'serif', c: 0, a: 'l', s: [], m: null });
// 저장돼 있거나 서버에서 온 꾸밈을 아는 것만 남김
function cleanDeco(d) {
  const o = { ...deco0(), ...(d && typeof d === 'object' ? d : {}) };
  if (!LETTER.fonts[o.f]) o.f = 'serif';
  o.c = clamp(o.c | 0, 0, LETTER.inks.length - 1);
  o.a = o.a === 'c' ? 'c' : 'l';
  o.s = (Array.isArray(o.s) ? o.s : []).filter(q => q && LETTER.stickerNames[q.k]).slice(0, LETTER.stickers);
  if (!o.m || !LETTER.stamps[o.m.t]) o.m = null;
  return o;
}
function paperStyle(el, paper, d) {
  el.dataset.p = LETTER.papers[paper] ? paper : 'cream';
  el.dataset.f = d.f;
  el.dataset.c = d.c;
  el.dataset.a = d.a;
}
function stickerEl(q) {
  const i = document.createElement('div');
  i.className = 'sti';
  i.style.backgroundImage = `url("${asset('stickers/' + q.k + '.svg')}")`;
  stickerPut(i, q);
  return i;
}
function stickerPut(i, q) {
  i.style.left = q.x * 100 + '%';
  i.style.top = q.y * 100 + '%';
  i.style.transform = `translate(-50%, -50%) rotate(${q.r}rad) scale(${q.z})`;
}
// 우표. 얼굴은 모습 정보로 이 기기에서 다시 그림 (사진이 오가지 않음)
function stampFill(el, m) {
  el.hidden = !m;
  if (!m) return;
  el.dataset.t = m.t;
  el.innerHTML = '<i></i>';
  faceOf(m.l).then(u => {
    if (u && el.firstChild) el.firstChild.style.backgroundImage = `url(${u})`;
  });
}
// 읽기용 종이 한 장을 채움
function paperFill(el, L) {
  const d = cleanDeco(L.deco);
  el.className = 'pap';
  paperStyle(el, L.paper, d);
  el.innerHTML =
    '<div class="pin"><div class="pt"></div><div class="pf"><span></span><div class="stm"></div></div></div><div class="stk"></div>';
  el.querySelector('.pt').textContent = L.text;
  el.querySelector('.pf span').textContent = L.sign ?? L.from ?? '';
  stampFill(el.querySelector('.stm'), d.m);
  for (const q of d.s) el.querySelector('.stk').appendChild(stickerEl(q));
}
