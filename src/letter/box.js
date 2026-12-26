// 편지함(주인). 목록 → 한 통씩 읽기. 읽기 힘들 수 있는 편지는 서버가 가려 두고, 누르면 보임
const MAIL_KEY = 'meadow-mail-v1',
  // st: wait 가져오는 중 · ok · lost 로그인이 풀림 · off 못 가져옴.  gone: 버렸지만 서버에서 아직 안 지워졌을 수 있는 것
  Mail = { list: [], t: 3, view: -1, st: 'ok', at: -1e9, gone: new Set() },
  boxL = document.getElementById('boxL'),
  boxV = document.getElementById('boxV'),
  boxW = document.getElementById('boxW');
const unread = () => Mail.list.filter(l => !l.read).length;
const nameOf = l => l.from || '이름 없는 손님';
const when = t => {
  const s = (Date.now() - t) / 1000;
  if (s < 90) return '방금';
  if (s < 3600) return Math.floor(s / 60) + '분 전';
  if (s < 86400) return Math.floor(s / 3600) + '시간 전';
  if (s < 86400 * 7) return Math.floor(s / 86400) + '일 전';
  const d = new Date(t);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
};
// 읽지 않은 편지가 있으면: 우편통 깃발·투입구, 위쪽 숫자, 창 제목, 앱 아이콘 숫자
function mailApply() {
  const n = WORLD.guest ? 0 : unread();
  if (!WORLD.guest)
    for (const p of Props.list)
      if (p.type === 'mailbox' && !!p.meta.letter !== n > 0) {
        p.meta.letter = n > 0;
        propTouchShadow(p);
      }
  const b = document.getElementById('tbMail');
  b.classList.toggle('has', n > 0);
  b.querySelector('i').textContent = n > 9 ? '9+' : n;
  if (WORLD.guest) return;
  const t = Home.title || APP_TITLE;
  document.title = n ? `(${n}) ${t}` : t;
  try {
    n ? navigator.setAppBadge && navigator.setAppBadge(n) : navigator.clearAppBadge && navigator.clearAppBadge();
  } catch (_) {}
}
function mailTake(list, first) {
  const old = new Map(Mail.list.map(l => [l.id, l])),
    cur = Mail.list[Mail.view];
  Mail.list = list.filter(l => l && l.id && typeof l.text === 'string' && !Mail.gone.has(l.id));
  // 여기서 이미 읽거나 연 것이 서버에 덜 적혔으면 다시 적음 (읽은 편지가 새 편지로 되살아나지 않게)
  for (const l of Mail.list) {
    const o = old.get(l.id);
    if (o && o.read && !l.read) {
      l.read = true;
      mailMark(l, 'read');
    }
    if (o && o.veil === false && l.veil) l.veil = false;
  }
  const fresh = Mail.list.filter(l => !l.read && !old.has(l.id));
  // 읽던 편지를 번호가 아니라 그 편지로 다시 찾음. 새 편지가 앞에 끼어들어도 엉뚱한 편지를 버리지 않음
  Mail.view = cur ? Mail.list.findIndex(l => l.id === cur.id) : -1;
  mailApply();
  mailShow();
  if (!fresh.length || first) return;
  Ltb.pop = performance.now(); // 우편통 위 말풍선이 톡 튀어나옴
  // 우편통이 화면에 없을 때만 말로 알림
  const m = mailboxNear(SONG_FAR);
  if (!m || UI.editMode || Sheets.id) toast('새 편지가 왔어요', () => boxOpen(true), '읽기');
  if (Home.bell && document.hidden) bellRing();
}
function mailLocal() {
  if (!Net.on) mailTake(jget(MAIL_KEY, []), !Mail.list.length);
}
async function mailPull(first) {
  if (Mail.st !== 'ok') Mail.st = 'wait';
  mailShow();
  try {
    const r = await api('GET', wpath() + '/letters', undefined, true);
    Mail.st = r.ok ? 'ok' : r.code === 401 ? 'lost' : 'off';
    if (r.ok) {
      Mail.at = performance.now();
      mailTake(r.j.letters || [], first);
    }
  } catch (_) {
    Mail.st = 'off';
  }
  mailShow();
  if (Mail.now) {
    Mail.now = false;
    if (Sheets.id === 'box' && Mail.view < 0) boxFirst();
  }
}
// 열려 있는 시트에 지금 편지함을 다시 보여 줌
function mailShow() {
  if (Sheets.id === 'box') boxUI();
  mailRow();
}
// 스페이스 설정의 편지함 줄
function mailRow() {
  const e = document.getElementById('hMail'),
    n = unread();
  e.classList.toggle('new', n > 0);
  e.textContent = n
    ? '새 편지 ' + n
    : Mail.list.length
      ? Mail.list.length + '통'
      : { wait: '가져오는 중', lost: '로그인이 풀렸어요', off: '가져오지 못했어요', ok: '없음' }[Mail.st];
}
function mailBoot() {
  mailApply(); // 지난번에 저장된 우편통 깃발은 믿지 않고 내림. 편지를 확인하면 다시 올라감
  if (mineOnline()) {
    Mail.st = 'wait';
    mailPull(true);
  } else if (!Net.on) mailTake(jget(MAIL_KEY, []), true);
  if ('serviceWorker' in navigator && Net.on) navigator.serviceWorker.register('/sw.js').catch(() => {});
  // 알림을 누르고 들어왔으면 편지부터
  if (location.hash === '#letter') {
    history.replaceState(null, '', location.pathname);
    const t = setInterval(() => {
      if (coverOn()) return;
      clearInterval(t);
      boxOpen(true);
    }, 200);
  }
}
if ('serviceWorker' in navigator)
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data !== 'letter') return;
    if (WORLD.guest) location.href = '/#letter';
    else boxOpen(true);
  });
// 편지 한 통에 생긴 일을 서버(또는 이 기기)에 남김
function mailMark(q, act) {
  if (mineOnline())
    api(act ? 'POST' : 'DELETE', `${wpath()}/letters/${q.id}${act ? '/' + act : ''}`, act ? {} : undefined, true).catch(() => {});
  else jset(MAIL_KEY, Mail.list);
}
// now: 목록을 건너뛰고 읽지 않은 것 중 가장 먼저 온 편지부터
function boxOpen(now) {
  setEdit(false);
  Mail.view = -1;
  openSheet('box', () => {
    Mail.view = -1;
  });
  if (now === true) boxFirst();
  boxUI();
  // 열 때마다 새로 확인함. 바로 읽으러 왔는데 아직 목록이 없으면 오는 대로 펼침
  if (mineOnline() && (Mail.st !== 'ok' || performance.now() - Mail.at > 4000)) {
    Mail.now = now === true && Mail.view < 0;
    mailPull(Mail.now);
  }
}
function boxFirst() {
  const i = Mail.list.findLastIndex(l => !l.read);
  if (i >= 0) boxRead(i);
}
function boxUI() {
  const l = Mail.list,
    q = l[Mail.view];
  document.getElementById('box').classList.toggle('reading', !!q);
  if (q) {
    paperFill(boxV, { ...q, sign: nameOf(q) });
    boxV.classList.toggle('veiled', !!q.veil);
    boxW.textContent = when(q.at);
    document.getElementById('boxPrev').classList.toggle('dim', Mail.view <= 0);
    document.getElementById('boxNext').classList.toggle('dim', Mail.view >= l.length - 1);
    document.getElementById('boxVeil').hidden = !q.veil;
    return;
  }
  boxL.innerHTML = '';
  if (!l.length) {
    const p = document.createElement('p');
    p.textContent = {
      wait: '편지를 가져오는 중이에요',
      lost: '로그인이 풀려서 편지를 볼 수 없어요. 편지는 그대로 있어요',
      off: '편지를 가져오지 못했어요. 인터넷 연결을 확인해 주세요',
      ok: '아직 편지가 없어요. 우편통 가까이 온 손님이 넣을 수 있어요',
    }[Mail.st];
    boxL.appendChild(p);
    if (Mail.st === 'lost' || Mail.st === 'off') {
      const b = document.createElement('div');
      b.className = 'fpill';
      b.setAttribute('role', 'button');
      b.textContent = Mail.st === 'lost' ? '열쇠로 다시 들어가기' : '다시 가져오기';
      b.onclick = () => (Mail.st === 'lost' ? homeAgain() : mailPull());
      boxL.appendChild(b);
    }
  }
  l.forEach((q, i) => {
    const d = document.createElement('div');
    d.className = 'env' + (q.read ? '' : ' new');
    d.dataset.p = LETTER.papers[q.paper] ? q.paper : 'cream';
    d.setAttribute('role', 'button');
    d.innerHTML = '<i></i><div class="stm"></div><b></b><span></span>';
    d.querySelector('b').textContent = nameOf(q);
    d.querySelector('span').textContent = q.veil ? '가려 둔 편지' : when(q.at);
    stampFill(d.querySelector('.stm'), q.veil ? null : cleanDeco(q.deco).m);
    d.onclick = () => boxRead(i);
    boxL.appendChild(d);
  });
}
function boxRead(i) {
  const q = Mail.list[i];
  if (!q) return;
  Mail.view = i;
  if (!q.read) {
    q.read = true;
    mailMark(q, 'read');
    mailApply();
  }
  boxUI();
}
document.getElementById('boxVeil').onclick = () => {
  const q = Mail.list[Mail.view];
  if (!q) return;
  q.veil = false;
  mailMark(q, 'unveil');
  boxUI();
};
document.getElementById('boxBack').onclick = () => {
  Mail.view = -1;
  boxUI();
};
document.getElementById('boxPrev').onclick = () => boxRead(Mail.view - 1);
document.getElementById('boxNext').onclick = () => boxRead(Mail.view + 1);
document.getElementById('boxDel').onclick = () => {
  const q = Mail.list[Mail.view];
  if (!q) return;
  const i = Mail.view;
  Mail.list.splice(i, 1);
  Mail.gone.add(q.id);
  Mail.view = -1;
  boxUI();
  mailApply();
  let back = false;
  const tm = setTimeout(() => !back && mailMark(q), 5300);
  toast('편지를 버렸어요', () => {
    back = true;
    clearTimeout(tm);
    Mail.gone.delete(q.id);
    Mail.list.splice(i, 0, q);
    boxUI();
    mailApply();
  });
};
document.getElementById('tbMail').onclick = e => {
  e.stopPropagation();
  boxOpen(true);
};
addEventListener('storage', e => {
  if (e.key === MAIL_KEY && !WORLD.guest) mailLocal();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) Mail.t = 0.5;
});

// ---------- 우편통 위 새 편지 말풍선. 라디오의 노래 말풍선과 같은 모양: 멀면 작게, 가까우면 누가 언제 ----------
const ltb = document.getElementById('ltb'),
  Ltb = { p: null, key: '', near: false, pop: 0 };
function mailboxNear(r) {
  let b = null,
    bd = r;
  for (const p of Props.list)
    if (p.type === 'mailbox' || p.type === 'locks') {
      const d = hypot(p.x - X, p.z - Z);
      if (d < bd) {
        bd = d;
        b = p;
      }
    }
  return b;
}
ltb.onclick = () => boxOpen(true);
function ltbFrame() {
  const n = WORLD.guest ? 0 : unread(),
    p = !n || UI.editMode || panelOpen || Cam.on || Sheets.id || Song.open ? null : mailboxNear(SONG_FAR);
  if (!p) {
    if (Ltb.p) ltb.style.display = 'none';
    Ltb.p = null;
    return;
  }
  const d = hypot(p.x - X, p.z - Z);
  Ltb.near = Ltb.near ? d < SONG_NEAR + 0.6 : d < SONG_NEAR;
  const l = Mail.list.filter(q => !q.read),
    key = [n, Ltb.near, l[0].id, when(l[0].at)].join();
  if (key !== Ltb.key) {
    Ltb.key = key;
    ltb.classList.toggle('mini', !Ltb.near);
    ltb.querySelector('b').textContent = Ltb.near ? (n > 1 ? `새 편지 ${n}` : '새 편지') : n;
    ltb.querySelector('span').textContent = `${nameOf(l[0])} · ${when(l[0].at)}`;
  }
  if (!Ltb.p) ltb.style.display = 'block';
  Ltb.p = p;
  const q = project([p.x, p.y + 1.6 * p.s, p.z]);
  if (!q || q.x < -30 || q.x > innerWidth + 30 || q.y < 30 || q.y > innerHeight + 60) {
    ltb.style.opacity = 0;
    ltb.style.pointerEvents = 'none';
    return;
  }
  const w = ltb.offsetWidth,
    h = ltb.offsetHeight,
    t = (performance.now() - Ltb.pop) / 700,
    k = t < 1 ? 1 + 0.28 * sin(t * PI * 2.5) * Math.exp(-t * 4) - Math.max(0, 1 - t * 5) : 1;
  ltb.style.opacity = smooth(SONG_FAR, SONG_FAR - 3, d);
  ltb.style.pointerEvents = '';
  ltb.style.transform = `translate(${clamp(q.x - w / 2, 10, innerWidth - w - 10)}px,${clamp(q.y - h - 6, 66, innerHeight - 140)}px) scale(${Math.max(0, k)})`;
}
