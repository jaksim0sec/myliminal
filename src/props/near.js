// 다가가면 옆에 뜨는 알약: 우편통(편지 쓰기·편지함), 문(이어진 곳), 텔레비전(영상)
const near = document.getElementById('near'),
  Near = { p: null, key: '' },
  NEAR_ICON = iconSet({
    mail: 'envelope-simple',
    door: 'door-open',
    out: 'arrow-square-out',
    tv: 'play',
    pic: 'frame-corners',
    stone: 'stack-plus',
  });
// 앉아 있는 주인도 다가가면 말풍선이 뜸: 언제까지 여기 있었는지
const MkP = { uid: 'maker', type: 'maker', s: 1, x: 0, y: 0, z: 0 };
function leftWhen(at) {
  const m = (Date.now() - at) / 6e4;
  if (!at || m < 5) return '방금까지 여기 있었어요';
  if (m < 60) return Math.floor(m) + '분 전까지 여기 있었어요';
  let o;
  try {
    o = { timeZone: WORLD.tz || undefined };
    new Intl.DateTimeFormat('en', o);
  } catch (_) {
    o = {};
  }
  const day = t => new Date(new Date(t).toLocaleDateString('en-US', o)).getTime(),
    d = Math.round((day(Date.now()) - day(at)) / 864e5),
    h = +new Intl.DateTimeFormat('en-GB', { ...o, hour: '2-digit', hourCycle: 'h23' }).format(at),
    part = h < 6 ? '새벽' : h < 12 ? '아침' : h < 18 ? '낮' : h < 21 ? '저녁' : '밤',
    clock = `${part} ${h % 12 || 12}시`;
  if (d < 1) return `오늘 ${clock}까지 있었어요`;
  if (d < 2) return `어제 ${clock}까지 있었어요`;
  return d < 31 ? `${d}일 전까지 여기 있었어요` : '오래전에 다녀갔어요';
}
function nearWhat(p) {
  if (p === MkP) return { icon: '', text: leftWhen(WORLD.preview ? Date.now() : Net.at), h: 1.42 };
  if (p.type === 'cairn')
    return WORLD.guest && !Cairn.mine
      ? { icon: 'stone', text: '돌 하나 얹기', h: 1.12, go: cairnPut }
      : { icon: '', text: Cairn.n ? `손님이 얹은 돌 ${Cairn.n}개` : '손님이 돌을 얹고 가는 곳', h: 1.12 };
  if (p.type === 'easel' || p.type === 'mural')
    return p.meta.img && !p._live ? { icon: 'pic', text: p.meta.tn || '크게 보기', h: 2.02, go: () => picOpen(p) } : null;
  if(p.type==='wish-rail') {
    const n=WishState.counts.get(p.meta.fid);
    return {icon:'mail',text:n===undefined?'소원 자물쇠':n+' / '+WISH_CAP+' · 소원 자물쇠',h:1.48,go:()=>wishOpen(p)};
  }
  if (p.type === 'locks')
    return { icon: 'mail', text: WORLD.guest ? '자물쇠에 편지 걸기' : '편지함', h: 1.4, go: () => (WORLD.guest ? penOpen() : boxOpen()) };
  if (p.type === 'mailbox')
    return !WORLD.guest && unread()
      ? null
      : { icon: 'mail', text: WORLD.guest ? '편지 쓰기' : '편지함', h: 1.62, go: () => (WORLD.guest ? penOpen() : boxOpen()) };
  if (p.type === 'door' || p.type === 'door-fly') {
    const to = doorTo(p);
    return to && { icon: to.out ? 'out' : 'door', text: to.name, h: 2.3, go: () => doorGo(p) };
  }
  if(WORLD.official&&['stone-gate','park-bench','park-lamp','garden-pine','greenhouse','table','pool','blossom','plaza-paving'].includes(p.type))return {icon:'pic',text:PropTypes.get(p.type).name,h:Math.min(2,PropTypes.get(p.type).height),go:()=>worldAssetOpen(p)};
  return tvOf(p) ? { icon: 'tv', text: p.meta.vt || '영상 보기', h: 1.15, go: () => tvOpen(p) } : null;
}
near.onclick = () => {
  const w = Near.p && nearWhat(Near.p);
  if (w && w.go) w.go();
};
function nearFrame() {
  let b = null,
    w = null,
    bd = 1e9;
  if (!(UI.editMode || panelOpen || Cam.on || Sheets.id || Song.open))
    for (const p of WORLD.guest && Mk.on ? [Object.assign(MkP, { x: Mk.x, y: Mk.y, z: Mk.z }), ...Props.list] : Props.list) {
      const d = hypot(p.x - X, p.z - Z) - (p.s - 1) * 0.8;
      if (d > 2.7) continue;
      // 누를 수 있는 것이 말만 하는 것보다 먼저
      const q = nearWhat(p),
        k = q && (q.go ? d : performance.now() < Cairn.say && p.type === 'cairn' ? -9 : d + 3);
      if (q && k < bd) [b, w, bd] = [p, q, k];
    }
  if (!b) {
    if (Near.p) near.style.display = 'none';
    Near.p = null;
    return;
  }
  const key = b.uid + w.icon + w.text;
  if (key !== Near.key) {
    Near.key = key;
    near.innerHTML = (NEAR_ICON[w.icon] || '') + '<b></b>';
    near.classList.toggle('say', !w.go);
    near.lastChild.textContent = w.text;
  }
  if (!Near.p) near.style.display = 'flex';
  Near.p = b;
  const pop = b._pop ? Math.max(0, 1 - (performance.now() - b._pop) / 500) : 0,
    q = project([b.x, b.y + w.h * b.s, b.z]),
    on = q && q.y > 40 && q.x > -40 && q.x < innerWidth + 40;
  near.style.opacity = on ? 1 : 0;
  near.style.pointerEvents = on && w.go ? '' : 'none';
  if (!on) return;
  const m = near.offsetWidth / 2 + 10;
  near.style.transform = `translate(${clamp(q.x, m, innerWidth - m)}px,${clamp(q.y - 10, 104, innerHeight - 150)}px) translate(-50%,-100%) scale(${1 + pop * 0.25})`;
}
