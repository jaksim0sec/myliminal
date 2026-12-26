// 스페이스 설정 시트에서 주인과 손님이 같이 쓰는 줄: 다른 공간으로 가기 · 브라우저로 이어 가기 · 넘겨받은 공간
//   오른쪽 위 얼굴을 누르면 어느 공간에서든 같은 시트가 열림. 손님에게는 꾸미기·내 공간·가기만 보임
const pEl = k => document.getElementById('pf' + k),
  goWhy = { t: 0 };
function profUI() {
  const has = homeMine();
  if (inApp) passGet();
  pEl('E').textContent = '';
  goWhy.t = 0;
  pEl('HomeT').textContent = has ? '내 공간으로' : '내 공간 만들기';
  pEl('Out').style.display = inApp ? '' : 'none';
  pEl('OutT').textContent = inApp + '에서는 정령과 공간이 따로 저장돼요';
  const b = Bring.home;
  pEl('Bring').style.display = b ? '' : 'none';
  if (b) pEl('BringT').textContent = (b.title ? b.title + ' ' : '') + '/' + b.name;
  // 이 기기로 주인인 다른 공간들
  const l = pEl('L');
  l.replaceChildren();
  for (const h of homesAll().filter(h => h.name !== (WORLD.guest ? '' : Home.name))) {
    const d = document.createElement('div');
    d.setAttribute('role', 'button');
    d.textContent = h.title || '/' + h.name;
    d.onclick = () => {
      homeEnter(h.name, h.key, h.title);
      location.href = '/' + h.name;
    };
    l.appendChild(d);
  }
}
document.getElementById('gstR').onclick = () => {
  if (WORLD.preview) return toast('손님도 여기서 정령을 꾸며요');
  openHome();
};
pEl('Home').onclick = () => {
  location.href = homeMine() ? '/' + Home.name : '/';
};
pEl('Info').onclick = guestSheet;
pEl('Move').onclick = () => pEl('Go').classList.toggle('open');
pEl('Out').onclick = openOutside;
pEl('Bring').onclick = async () => {
  const b = Bring.home,
    r = await api('POST', 'w/' + b.name + '/auth', { pass: b.pass }).catch(() => null);
  if (!r) return toast('인터넷 연결을 확인해 주세요');
  if (!r.ok) {
    Bring.home = null;
    profUI();
    return toast('링크가 오래됐어요. 앱에서 다시 넘겨 주세요');
  }
  homeEnter(b.name, '', b.title);
  location.href = '/' + b.name;
};
// 주소만 쓰면 구경하러, 열쇠까지 쓰면 주인으로 들어감
async function profGo() {
  const er = pEl('E'),
    raw = pEl('A').value.trim(),
    key = cleanKey(pEl('K').value),
    to = readDoor(raw);
  er.textContent = '';
  if (!to || to[0] !== '/') {
    er.textContent = cleanKey(raw).length === 14 ? '열쇠는 아래 칸에, 주소는 이 칸에 써 주세요' : '주소를 확인해 주세요. 예: /name';
    return;
  }
  if (key && key.length !== 14) {
    er.textContent = '열쇠는 열두 글자예요';
    return;
  }
  if (!Net.on) {
    er.textContent = '인터넷에 올린 뒤에 쓸 수 있어요';
    return;
  }
  const name = to.slice(1);
  try {
    const r = key
      ? await api('POST', 'w/' + name + '/auth', {}, key)
      : await api('GET', 'w/' + name);
    if (r.code === 404 || r.code === 400) er.textContent = '없는 공간이에요';
    else if (r.code === 429) er.textContent = '너무 많이 틀렸어요. 조금 뒤에 다시 해 주세요';
    else if (r.code === 401) er.textContent = '열쇠가 맞지 않아요';
    else if (!r.ok) er.textContent = '지금은 갈 수 없어요. 잠시 뒤에 다시 해 주세요';
    if (!r.ok) return;
    if (key) {
      // 아직 주소 없이 꾸민 것이 있으면 사라지므로 한 번 더 물음
      if (!Home.name && localStorage.getItem(WORLD.saveKey) && performance.now() - goWhy.t > 6000) {
        goWhy.t = performance.now();
        er.textContent = '주소 없이 꾸며 둔 공간은 사라져요. 괜찮으면 한 번 더 눌러 주세요';
        return;
      }
      homeEnter(name, r.j.session ? '' : key, '');
    }
    location.href = '/' + name;
  } catch (_) {
    er.textContent = '인터넷 연결을 확인해 주세요';
  }
}
pEl('GoB').onclick = profGo;
for (const k of ['A', 'K'])
  pEl(k)._key = e => {
    if (e.key === 'Enter' && !e.isComposing) k === 'A' && !pEl('A').value ? 0 : profGo();
  };
