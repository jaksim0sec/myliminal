// 주소 만들기(별명 + 알파벳 주소) → 열쇠 받기. 공유나 설정에서 필요할 때만 잠깐 나옴
const mEl = k => document.getElementById('m' + k),
  mk = document.getElementById('make');
let mkNext = null;
function makeOpen(next) {
  mEl('Ok').textContent = '저장했어요';
  mkNext = next || null;
  mk.classList.remove('k');
  mEl('Host').textContent = homeURL(true).replace(/[^/]*$/, '');
  mEl('Nick').value = Home.title;
  mEl('N').value = '';
  mEl('Err').textContent = '';
  openSheet('make');
}
function keyOpen(next) {
  mEl('Ok').textContent = '저장했어요';
  mkNext = next || null;
  mk.classList.add('k');
  mEl('Key').textContent = Home.key;
  openSheet('make');
}
const makeEnd = () => {
  const f = mkNext;
  mkNext = null;
  closeSheet();
  f && f();
};
mEl('N').addEventListener('input', e => {
  const v0 = e.target.value,
    q = cleanName(v0);
  mEl('Err').textContent = /[^\x00-\x7f]/.test(v0) ? '주소는 알파벳과 숫자만 돼요. 한글은 별명에 써요' : '';
  if (q !== v0 && !e.isComposing) e.target.value = q;
});
mEl('N')._key = e => {
  if (e.key === 'Enter' && !e.isComposing) mEl('Go').click();
};
mEl('Nick')._key = e => {
  if (e.key === 'Enter' && !e.isComposing) mEl('N').focus();
};
// 새 공간 만들기. 됐으면 null, 안 됐으면 보여 줄 말
let making = false;
async function makeWorld(name, nick) {
  const n = cleanName(name);
  if (n.length < 2) return '주소를 알파벳이나 숫자로 두 글자 이상 써 주세요';
  if (NAME_NO.has(n)) return '쓸 수 없는 주소예요';
  if (making) return '만드는 중이에요';
  making = true;
  const key = makeKey();
  try {
    if (Net.on) {
      const r = await api('POST', 'w', { name: n, key: cleanKey(key) });
      if (r.code === 409) return '누가 이미 쓰고 있어요';
      if (!r.ok) return '지금은 만들 수 없어요. 잠시 뒤에 다시 해 주세요';
    }
  } catch (_) {
    return '인터넷 연결을 확인해 주세요';
  } finally {
    making = false;
  }
  Home.name = n;
  Home.key = key;
  Home.title = [...(nick || '').trim()].slice(0, 16).join('') || Home.title;
  homeSave();
  homesKeep(Home);
  if (Net.on) {
    Net.name = n;
    history.replaceState(null, '', '/' + n);
    if (Face.used) jset(FACE_NEW, 1);
    for (const p of Props.list) if (p.meta.img) netPic(p.meta.img, picGet(p.meta.img));
    netPush();
  }
  if (document.activeElement) document.activeElement.blur();
  return null;
}
mEl('Go').onclick = async () => {
  const no = await makeWorld(mEl('N').value, mEl('Nick').value);
  if (no !== null) {
    mEl('Err').textContent = no;
    return;
  }
  mEl('Key').textContent = Home.key;
  mk.classList.add('k');
};
mEl('Kc').onclick = () => copyText(Home.key, '열쇠를 복사했어요');
mEl('Ks').onclick = () => keyImage().toBlob(b => saveBlob(b, '열쇠.png'));
mEl('Ok').onclick = makeEnd;
gripClose(document.querySelector('#make .grip'), mk, () => closeSheet());
// 다른 기기에서 열쇠로 들어오기
document.getElementById('kGo').onclick = async () => {
  const i = document.getElementById('kIn'),
    k = cleanKey(i.value),
    er = document.getElementById('kErr');
  if (k.length !== 14) {
    er.textContent = '열쇠는 열두 글자예요';
    return;
  }
  er.textContent = '';
  if (!Net.on) {
    er.textContent = k === Home.key ? '' : '열쇠가 맞지 않아요';
    if (k === Home.key) {
      closeSheet();
      guestView(false);
    }
    return;
  }
  const sv = Home.key;
  Home.key = k;
  try {
    const r = await api('POST', wpath() + '/auth', {}, true);
    if (r.ok) {
      Home.key = sv;
      homeEnter(Net.name, k, (Net.world && Net.world.title) || '');
      location.reload();
      return;
    }
    er.textContent = r.code === 429 ? '너무 많이 틀렸어요. 조금 뒤에 다시 해 주세요' : '열쇠가 맞지 않아요';
  } catch (_) {
    er.textContent = '인터넷 연결을 확인해 주세요';
  }
  Home.key = sv;
};
document.getElementById('kIn').addEventListener('input', e => {
  if (!e.isComposing) {
    const v0 = cleanKey(e.target.value).slice(0, 14);
    if (v0 !== e.target.value) e.target.value = v0;
  }
});
