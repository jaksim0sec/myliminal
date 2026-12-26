// 처음 온 사람 길잡이. 내 공간은 만드는 법(꾸미고 나누기), 남의 공간은 남기고 가는 법만.
//   읽고 넘기는 설명 창이 아니라, 직접 해 보면 다음으로 넘어감
//   손가락 그림이 끌 자리를 보여 주거나, 눌러야 할 단추 둘레에 고리가 번짐. 다른 창이 열려 있는 동안은 숨음
const Coach = { steps: null, i: 0, t: 0, k: '' },
  coachEl = document.getElementById('coach'),
  coachT = document.getElementById('coachT'),
  coachF = document.getElementById('coachF'),
  coachR = document.getElementById('coachR');
const coachKey = () => 'coach-' + (WORLD.guest ? 'guest' : 'mine');
const byTouch = matchMedia('(pointer:coarse)').matches;
const $q = s => document.querySelector(s);
// text 말 · drag [가로, 세로] 손가락이 끄는 자리(화면 비율) · at 고리를 띄울 단추 · done 다 했는지 · when 이때만 보임
const COACH = {
  walk: {
    text: byTouch ? '왼쪽을 끌면 걸어요' : 'W A S D로 걸어요',
    drag: byTouch && [0.2, 0.7],
    start: s => (s.p = [X, Z]),
    done: s => hypot(X - s.p[0], Z - s.p[1]) > 1.6,
  },
  look: {
    text: byTouch ? '오른쪽을 끌면 둘러봐요' : '화면을 끌면 둘러봐요',
    drag: byTouch && [0.66, 0.5],
    start: s => (s.y = targetYaw),
    done: s => contacts.size > 0 && abs(targetYaw - s.y) > 0.45,
  },
  edit: { text: '붓을 눌러 꾸며요', at: () => tbEdit, done: () => UI.editMode },
  put: {
    text: () => (Drawer.open ? '위로 끌어 올리면 놓여요' : '놓을 것을 골라요'),
    at: () => (Drawer.open ? null : $q('#sheetTabs [data-t=obj]')),
    lift: () => Drawer.open && $q('#sheetBody .cell[style=""], #sheetBody .cell:not([style*="none"])'),
    start: s => (s.n = Props.list.length),
    when: () => UI.editMode,
    done: s => Props.list.length > s.n || (s.in && !UI.editMode),
    tick: s => (s.in = s.in || UI.editMode),
  },
  finish: { text: '다 되면 완료', at: () => $q('#tbDone'), done: () => !UI.editMode },
  share: { text: '링크로 보여 줄 수 있어요', at: () => $q('#tbShare'), secs: 6, done: () => Sheets.id === 'shr' },
  // 손님: 남기고 갈 수 있는 곳을 풍경 안에서 짚어 줌
  leave: {
    text: s => (s.p.type === 'mailbox' ? '우편통에 편지를 남길 수 있어요' : '돌탑에 돌 하나 얹고 가도 돼요'),
    start: s => {
      const d = p => hypot(p.x - X, p.z - Z) + (p.type === 'mailbox' ? 0 : 4);
      s.p = Props.list.filter(p => p.type === 'mailbox' || p.type === 'cairn').sort((a, b) => d(a) - d(b))[0];
    },
    spot: s => s.p && [s.p.x, s.p.y + 0.6 * s.p.s, s.p.z],
    secs: 14,
    done: s => !s.p || (Near.p === s.p && s.t > 0.6),
  },
};
function coachStart(again) {
  try {
    if (!again && localStorage.getItem(coachKey())) return;
  } catch (_) {}
  Coach.steps = (WORLD.guest ? ['walk', 'leave'] : ['walk', 'look', 'edit', 'put', 'finish', 'share'])
    .filter(k => k !== 'walk' || again || !coachKnows())
    .map(k => ({
      ...COACH[k],
      k,
      t: 0,
    }));
  Coach.i = -1;
  Coach.wait = 0.9;
  coachNext();
}
function coachNext() {
  Coach.i++;
  Coach.k = '';
  const s = Coach.steps[Coach.i];
  if (!s) return coachEnd();
  s.start && s.start(s);
}
function coachEnd() {
  Coach.steps = null;
  coachEl.classList.remove('on');
  try {
    localStorage.setItem(coachKey(), '1');
  } catch (_) {}
}
document.getElementById('coachX').onclick = coachEnd;
// 걷는 법은 내 공간에서든 남의 공간에서든 한 번 익혔으면 다시 묻지 않음
const coachKnows = () => !!jget('coach-walked', 0);
const coachBusy = () => coverOn() || Visit.on || panelOpen || Sheets.id || Song.open || Cam.on || still() || First.on;
function coachFrame(dt) {
  if (!Coach.steps) return;
  const s = Coach.steps[Coach.i];
  s.tick && s.tick(s);
  if (coachBusy() || (Coach.wait -= dt) > 0) {
    coachEl.classList.remove('on');
    if (s.k === 'share' && Sheets.id === 'shr') coachNext();
    return;
  }
  s.t += dt;
  if (s.done(s) || (s.secs && s.t > s.secs)) {
    if (s.k === 'walk') jset('coach-walked', 1);
    Coach.wait = 0.55;
    coachEl.classList.remove('on');
    coachNext();
    return;
  }
  const show = !s.when || s.when();
  coachEl.classList.toggle('on', show);
  if (!show) return;
  const text = typeof s.text === 'function' ? s.text(s) : s.text,
    lift = s.lift && s.lift(),
    b = lift || (s.at && s.at()),
    W = innerWidth,
    HH = innerHeight;
  if (Coach.k !== s.k + text) {
    Coach.k = s.k + text;
    coachT.textContent = text;
    coachF.className = s.drag ? 'side' : lift ? 'lift' : '';
    coachR.style.display = (b && !lift) || s.spot ? 'block' : 'none';
  }
  let x = W / 2,
    y = HH * 0.72;
  if (s.spot) {
    const w = s.spot(s),
      q = project(w),
      side = wrapA(Math.atan2(cx - w[0], cz - w[2]) - yaw) > 0 ? W - 34 : 34;
    x = q ? clamp(q.x, 34, W - 34) : side;
    y = q ? clamp(q.y, 120, HH - 220) : HH * 0.45;
    coachR.style.transform = `translate(${x}px,${y}px)`;
    coachR.style.width = coachR.style.height = '52px';
    y -= 62;
  } else if (s.drag) {
    x = W * s.drag[0];
    y = HH * s.drag[1];
    coachF.style.transform = `translate(${x}px,${y}px)`;
    y -= 58;
  } else if (b) {
    const r = b.getBoundingClientRect();
    x = r.x + r.width / 2;
    y = r.y + r.height / 2;
    if (lift) {
      coachF.style.transform = `translate(${x}px,${y - 14}px)`;
      y = r.y - 104;
    } else {
      coachR.style.transform = `translate(${x}px,${y}px)`;
      coachR.style.width = r.width + 'px';
      coachR.style.height = r.height + 'px';
      y = y < HH / 2 ? r.bottom + 34 : r.y - 34;
    }
  }
  // 말은 화면 안에, 오른쪽 끝 단추면 그 왼쪽에
  const w = coachEl.firstElementChild.offsetWidth / 2 + 12;
  if (s.k === 'edit') {
    x = b.getBoundingClientRect().x - w - 6;
    y = b.getBoundingClientRect().y + b.offsetHeight / 2;
  }
  coachEl.firstElementChild.style.transform = `translate(${clamp(x, w, W - w)}px,${clamp(y, 90, HH - 60)}px) translate(-50%,-50%)`;
}
