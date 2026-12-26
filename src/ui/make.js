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
  mEl('N').value =
    next && Shr.on
      ? 'meadow-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), v => v.toString(16).padStart(2, '0')).join('')
      : '';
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
mEl('Go').onclick = async () => {
  const n = cleanName(mEl('N').value),
    err = mEl('Err');
  mEl('N').value = n;
  if (n.length < 2) {
    err.textContent = '주소를 알파벳이나 숫자로 두 글자 이상 써 주세요';
    return;
  }
  if (NAME_NO.has(n)) {
    err.textContent = '쓸 수 없는 주소예요';
    return;
  }
  if (mk._busy) return;
  mk._busy = true;
  err.textContent = '';
  const key = makeKey();
  try {
    if (Net.on) {
      try {
        const r = await api('POST', 'w', { name: n, key: cleanKey(key) });
        if (r.code === 409) {
          err.textContent = '누가 이미 쓰고 있어요';
          return;
        }
        if (!r.ok) {
          err.textContent = '지금은 만들 수 없어요. 잠시 뒤에 다시 해 주세요';
          return;
        }
      } catch (_) {
        err.textContent = '인터넷 연결을 확인해 주세요';
        return;
      }
    }
  } finally {
    mk._busy = false;
  }
  Home.name = n;
  Home.key = key;
  Home.title = [...mEl('Nick').value.trim()].slice(0, 16).join('') || Home.title;
  homeSave();
  if (Net.on) {
    Net.name = n;
    history.replaceState(null, '', '/' + n);
    for (const p of Props.list) if (p.meta.img) netPic(p.meta.img, picGet(p.meta.img));
    netPush();
  }
  if (document.activeElement) document.activeElement.blur();
  mEl('Key').textContent = key;
  mk.classList.add('k');
  if (!Home.cover) setTimeout(shotCover, 450);
  if (Shr.on) mEl('Ok').textContent = '초대장으로 돌아가기';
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
      const nm = Net.name;
      Object.assign(Home, { name: nm, key: k, title: '', desc: '', cover: '', index: false, bell: false });
      jset(HOME_KEY, Home);
      try {
        localStorage.removeItem(WORLD.saveKey);
      } catch (_) {}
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
