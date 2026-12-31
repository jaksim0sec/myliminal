// 이어지는 물건: 문은 다른 공간이나 웹 주소로, 텔레비전은 유튜브 영상으로
//   문 meta: to '/name' 또는 'https://…', tn 보여 줄 이름 / 텔레비전 meta: v 유튜브 영상 id, vt 제목
//   손님 화면에서는 남이 저장한 값이므로 쓸 때마다 다시 확인함 (http·https 밖의 주소는 버림)
const isTV = p => /^crt/.test(p.type);
function doorTo(p) {
  const v = p.meta.to;
  if (typeof v !== 'string') return null;
  if(v==='/'||v==='/world/main')return {in:v,name:p.meta.tn||v};
  if (/^\/[0-9a-z_-]{2,20}$/.test(v)) return { in: v, name: p.meta.tn || v };
  try {
    const u = new URL(v);
    if (u.protocol === 'https:' || u.protocol === 'http:')
      return { out: u.href, host: u.hostname.replace(/^www\./, ''), name: p.meta.tn || u.hostname.replace(/^www\./, '') };
  } catch (_) {}
  return null;
}
const tvOf = p => (isTV(p) && /^[\w-]{11}$/.test(p.meta.v || '') ? p.meta.v : '');
// 적은 글 → 주소. 이 사이트의 공간이면 '/name' 으로 줄임
function readDoor(s) {
  s = s.trim();
  const own = /^\/?([0-9a-z_-]{2,20})$/i.exec(s);
  if (own) return '/' + own[1].toLowerCase();
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return '';
    if (u.origin === location.origin) return /^\/[0-9a-z_-]{2,20}$/.test(u.pathname) ? u.pathname : '';
    return u.href.length < 500 ? u.href : '';
  } catch (_) {
    return '';
  }
}
function readTube(s) {
  const m = /(?:youtu\.be\/|v=|\/(?:embed|shorts|live)\/)([\w-]{11})(?![\w-])/.exec(s) || /^([\w-]{11})$/.exec(s.trim());
  return m ? m[1] : '';
}
// ---------- 적는 창 하나로 둘 다 ----------
const lk = document.getElementById('lkS'),
  lkI = document.getElementById('lkI'),
  lkN = document.getElementById('lkN'),
  lkE = document.getElementById('lkE');
let lkP = null;
function linkOpen(p) {
  lkP = p;
  const tv = isTV(p),
    pic = p.type === 'easel';
  document.getElementById('lkT').textContent = tv
    ? '어떤 영상을 틀까요?'
    : pic
      ? '어떤 그림인가요?'
      : '이 문은 어디로 이어질까요?';
  lkI.placeholder = tv ? '유튜브 링크' : pic ? '작품 링크 (안 써도 돼요)' : '/name 또는 웹 주소';
  lkI.value = tv ? (p.meta.v ? 'https://youtu.be/' + p.meta.v : '') : p.meta.to || '';
  lkN.value = (tv ? p.meta.vt : p.meta.tn) || '';
  lkN.placeholder = pic ? '그림 이름' : tv ? '제목 (안 써도 돼요)' : '문에 띄울 이름 (안 써도 돼요)';
  lkE.textContent = '';
  document.getElementById('lkGo').textContent = pic ? '저장' : '잇기';
  document.getElementById('lkOff').style.display = lkI.value || (pic && lkN.value) ? '' : 'none';
  setEdit(false);
  openSheet('lkS');
}
function linkSet(meta) {
  const p = lkP;
  closeSheet();
  if (!p || !Props.list.includes(p)) return;
  Hist.commit();
  Props.update(p, { meta });
  Hist.commit();
  Props.save();
  okay('저장했어요');
}
document.getElementById('lkGo').onclick = async () => {
  const tv = isTV(lkP),
    v = tv ? readTube(lkI.value) : readDoor(lkI.value);
  if (!v && !(lkP.type === 'easel' && !lkI.value.trim())) {
    lkE.textContent = tv ? '유튜브 영상 링크를 붙여넣어 주세요' : '/name 이나 https:// 로 시작하는 주소를 써 주세요';
    return;
  }
  let nm = [...lkN.value.trim()].slice(0, 24).join('');
  if (Net.on && v && !nm && (tv || v[0] === '/'))
    try {
      const r = await api('GET', tv ? 'tube/' + v : 'w/' + v.slice(1));
      if (r.code === 404) {
        lkE.textContent = tv ? '볼 수 없는 영상이에요' : '아직 없는 공간이에요';
        return;
      }
      if (r.ok) nm = [...(r.j.title || '')].slice(0, 24).join('');
    } catch (_) {}
  linkSet(tv ? { v, vt: nm } : { to: v, tn: nm });
};
document.getElementById('lkOff').onclick = () => linkSet(isTV(lkP) ? { v: '', vt: '' } : { to: '', tn: '' });
lkI._key = e => {
  if (e.key === 'Enter' && !e.isComposing) document.getElementById('lkGo').click();
};
gripClose(document.querySelector('#lkS .grip'), lk, () => closeSheet());
// ---------- 문 열고 가기 ----------
function doorGo(p) {
  const to = doorTo(p);
  if (!to) return;
  if (to.out) {
    open(to.out, '_blank', 'noopener,noreferrer');
    return;
  }
  if (!Net.on) {
    toast(`서버에 올리면 ${to.in} 공간으로 이어져요`);
    return;
  }
  veil.classList.add('on');
  setTimeout(() => location.assign(to.in), 260);
}
// ---------- 텔레비전 보기 ----------
const Tv = { on: false },
  tvEl = document.getElementById('tv');
function tvOpen(p) {
  const v = tvOf(p);
  if (!v) return;
  // 파일로 연 창에서는 유튜브가 재생을 막아서 새 창으로
  if (!/^https?:$/.test(location.protocol)) {
    open('https://www.youtube.com/watch?v=' + v, '_blank', 'noopener');
    return;
  }
  Tv.on = true;
  document.body.classList.add('still');
  document.getElementById('tvN').textContent = p.meta.vt || '';
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&playsinline=1&rel=0`;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.title = p.meta.vt || '영상';
  document.getElementById('tvS').replaceChildren(f);
  tvEl.classList.add('on');
}
function tvClose() {
  if (!Tv.on) return;
  Tv.on = false;
  tvEl.classList.remove('on');
  document.getElementById('tvS').replaceChildren();
  document.body.classList.toggle('still', still());
}
document.getElementById('tvX').onclick = tvClose;
addEventListener('keydown', e => {
  if (e.key === 'Escape') tvClose();
});
gripClose(document.querySelector('#wr .grip'), document.getElementById('wr'), () => closeSheet());
