// 로그인: 주소 + 열쇠. 이미 만든 공간이 있는 사람이 새 기기나 로그아웃한 기기에서 들어오는 문
//   여는 곳: 스페이스 설정, 첫 화면, 주소 만들기, 공유하기. 진짜 form이라 브라우저가 열쇠를 저장하고 다음에 채워 줌
const logEl = document.getElementById('log'),
  lEl = k => document.getElementById('log' + k),
  LAST_KEY = 'meadow-last'; // 마지막으로 쓰던 주소(비밀 아님)
let logT = -1e9,
  logging = false;
// 로그인 입구를 보일지
function logSee() {
  document.body.classList.toggle('mine', homeMine());
  document.body.classList.toggle('nonet', !Net.on);
}
function logOpen(name) {
  lEl('E').textContent = '';
  lEl('N').value = name || lEl('N').value || jget(LAST_KEY, '') || '';
  openSheet('log');
}
// 주소 칸: 그냥 이름, /이름, 전체 주소를 붙여 넣은 것 모두 받음
const logName = v0 => {
  const q = v0.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[?#].*$/, '');
  return q.includes('/') ? q.replace(/\/+$/, '').split('/').pop() : q;
};
// 됐으면 '', 아니면 보여 줄 말
async function signIn(name, key) {
  if (!Net.on) return '인터넷에 올린 뒤에 쓸 수 있어요';
  if (!okAddr(name)) return '주소를 확인해 주세요. 공유한 링크의 맨 끝 이름이에요';
  if (key.length !== 14) return '열쇠는 열두 글자예요';
  try {
    const r = await api('POST', 'w/' + name + '/auth', {}, key);
    if (r.code === 404 || r.code === 400) return '없는 주소예요. 철자를 확인해 주세요';
    if (r.code === 429) return '너무 많이 틀렸어요. 조금 뒤에 다시 해 주세요';
    if (r.code === 401) return '열쇠가 맞지 않아요';
    if (!r.ok) return '지금은 들어갈 수 없어요. 잠시 뒤에 다시 해 주세요';
    // 아직 주소 없이 꾸민 것이 있으면 사라지므로 한 번 더 물음
    if (!WORLD.guest && !Home.name && Hist.past.length && performance.now() - logT > 8000) {
      logT = performance.now();
      return '주소 없이 꾸며 둔 공간은 사라져요. 괜찮으면 한 번 더 눌러 주세요';
    }
    homeEnter(name, r.j.session ? '' : key, '');
    WORLD.gone = true;
    location.href = '/' + name;
    return '';
  } catch (_) {
    return '인터넷 연결을 확인해 주세요';
  }
}
logEl.addEventListener('submit', async e => {
  e.preventDefault();
  if (logging) return;
  logging = true;
  lEl('E').textContent = '';
  lEl('G').textContent = '들어가는 중이에요';
  const no = await signIn(logName(lEl('N').value), cleanKey(lEl('K').value));
  lEl('E').textContent = no;
  if (no) lEl('G').textContent = '로그인';
  logging = false;
});
lEl('S').onclick = () => {
  const k = lEl('K');
  k.type = k.type === 'password' ? 'text' : 'password';
  lEl('S').classList.toggle('on', k.type === 'text');
};
document.getElementById('pfLog').onclick = () => logOpen();
for (const e of document.querySelectorAll('.logA')) e.onclick = () => logOpen(e.id === 'gLog' ? Net.name : '');
gripClose(document.querySelector('#log .grip'), logEl, () => closeSheet());
