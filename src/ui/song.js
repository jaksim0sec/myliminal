// 라디오의 노래 말풍선 + 노래 고르기 서랍
//   라디오 meta: song {t 제목, a 가수, art 앨범이미지, p 미리듣기 주소, at 고른 시각} | null, memo 한마디
//   평소: 멀면 막대만, 가까우면 제목·가수·한마디. 편집: 말풍선을 눌러 고르고 고침
const $i = id => document.getElementById(id),
  bub = $i('bub'),
  bubT = $i('bubT'),
  bubMemo = $i('bubMemo'),
  songSheet = $i('songSheet'),
  songQ = $i('songQ'),
  songList = $i('songList');
const Song = { p: null, key: '', open: false, near: false, seq: 0, tm: 0 };
const SONG_FAR = 14,
  SONG_NEAR = 4.6,
  MEMO_MAX = 60;
function songFill(p, edit) {
  const s = p.meta.song,
    k = JSON.stringify([p.uid, s, p.meta.memo, edit, Song.near]);
  if (k === Song.key) return;
  Song.key = k;
  bub.classList.toggle('empty', !s);
  bub.classList.toggle('edit', edit);
  bub.classList.toggle('mini', !!s && !edit && !Song.near);
  bubT.textContent = s ? s.t : '노래 고르기';
  $i('bubA').textContent = s ? s.a : '';
  if (document.activeElement !== bubMemo) bubMemo.value = p.meta.memo || '';
  $i('bubM').textContent = p.meta.memo || '';
  bubFit();
  // 제목이 길면 흐르게
  bubT.classList.remove('run');
  const over = bubT.scrollWidth - bubT.parentNode.clientWidth;
  if (s && over > 2) {
    bubT.innerHTML = '';
    for (let i = 0; i < 2; i++) {
      const e = document.createElement('b');
      e.textContent = s.t;
      bubT.appendChild(e);
    }
    bubT.classList.add('run');
    bubT.style.animationDuration = Math.max(6, s.t.length * 0.42) + 's';
  }
}
function bubFit() {
  bubMemo.style.height = '0';
  bubMemo.style.height = bubMemo.scrollHeight + 'px';
}
function songFrame() {
  const edit = UI.editMode,
    fx = edit && Edit.focus ? Edit.focus[0] : X,
    fz = edit && Edit.focus ? Edit.focus[1] : Z;
  let p = null;
  if (!Song.open && !Wall.on && !Build.on && !Trail.on && !panelOpen && !document.body.classList.contains('carrying')) {
    if (edit && Edit.sel) p = Edit.sel.type === 'radio' ? Edit.sel : null;
    else {
      let bd = SONG_FAR;
      for (const q of Props.list)
        if (q.type === 'radio' && (edit || q.meta.song)) {
          const d = hypot(q.x - fx, q.z - fz);
          if (d < bd) {
            bd = d;
            p = q;
          }
        }
    }
  }
  if (p !== Song.p) {
    if (document.activeElement === bubMemo) bubMemo.blur();
    Song.p = p;
  }
  if (!p) {
    bub.style.display = 'none';
    return;
  }
  const d = hypot(p.x - X, p.z - Z);
  Song.near = Song.near ? d < SONG_NEAR + 0.6 : d < SONG_NEAR;
  bub.style.display = 'flex';
  songFill(p, edit);
  const q = project([p.x, p.y + 0.53 * p.s, p.z]);
  if (!q || q.x < -30 || q.x > innerWidth + 30 || q.y < 30 || q.y > innerHeight + 60) {
    bub.style.opacity = 0;
    return;
  }
  const w = bub.offsetWidth,
    h = bub.offsetHeight,
    vh = visualViewport ? visualViewport.height : innerHeight;
  const x = clamp(q.x - w * 0.5, 10, innerWidth - w - 10);
  let y = Math.max(66, q.y - h - 4);
  if (document.activeElement === bubMemo) y = Math.min(y, vh - h - 24);
  bub.style.opacity = edit ? 1 : smooth(SONG_FAR, SONG_FAR - 3, d);
  bub.style.transform = `translate(${x}px,${y}px)`;
}
function setSong(p, s) {
  Hist.commit();
  Props.update(p, { meta: { song: s, memo: s ? p.meta.memo : '' } });
  Hist.commit();
}
bub.addEventListener('pointerdown', e => {
  if (UI.editMode) e.stopPropagation();
});
$i('bubMain').onclick = () => {
  if (UI.editMode && Song.p) {
    if (Edit.sel !== Song.p) editSelect(Song.p);
    setSongSheet(true);
  } else if (Song.p && Song.p.meta.song && Song.near) {
    // 아직 여기서 재생하지는 않으므로 들을 수 있는 곳으로
    const s = Song.p.meta.song;
    open(
      /^[0-9]{1,18}$/.test(s.id)
        ? 'https://music.apple.com/song/' + s.id
        : 'https://music.apple.com/kr/search?term=' + encodeURIComponent(`${s.t} ${s.a || ''}`.trim()),
      '_blank',
      'noopener,noreferrer',
    );
  }
};
$i('bubX').onclick = () => {
  if (Song.p) setSong(Song.p, null);
};
bubMemo.addEventListener('input', () => {
  const v = bubMemo.value.replace(/\n/g, ' ').slice(0, MEMO_MAX);
  if (v !== bubMemo.value) bubMemo.value = v;
  if (Song.p) Props.update(Song.p, { meta: { memo: v } });
  bubFit();
});
bubMemo._key = e => {
  if (e.key === 'Escape' || (e.key === 'Enter' && !e.isComposing)) {
    e.preventDefault();
    bubMemo.blur();
  }
};
// ---------- 노래 고르기 ----------
function setSongSheet(o) {
  if (o === Song.open) return;
  if (o) {
    Song.target = Song.p;
    songQ.value = '';
    setTimeout(() => {
      if (Song.open) songHome();
    });
  }
  Song.open = o;
  document.body.classList.toggle('songing', o);
  // 누른 그 순간에 바로 포커스해야 첫 글자가 안 씹히고 아이폰에서도 키보드가 올라옴
  if (o) {
    songSheet.offsetHeight;
    songQ.focus({ preventScroll: true });
  } else songQ.blur();
}
function songRecent() {
  try {
    return JSON.parse(localStorage.getItem('meadow-songs-v1') || '[]');
  } catch (_) {
    return [];
  }
}
function songPick(s) {
  const p = Song.target;
  if (!p || !Props.list.includes(p)) {
    setSongSheet(false);
    return;
  }
  try {
    localStorage.setItem(
      'meadow-songs-v1',
      JSON.stringify([s, ...songRecent().filter(q => q.t !== s.t || q.a !== s.a)].slice(0, 12)),
    );
  } catch (_) {}
  setSong(p, { ...s, at: Date.now() });
  setSongSheet(false);
  songFrame();
  bubMemo.focus({ preventScroll: true });
} // 고르자마자 한마디 쓰기
function songRow(s, sub) {
  const r = document.createElement('div');
  r.className = 'row';
  r.setAttribute('role', 'button');
  const im = document.createElement('div');
  im.className = 'art';
  if (/^https:\/\//.test(s.art || '')) {
    const i = new Image();
    i.src = s.art;
    i.alt = '';
    i.onerror = () => i.remove();
    im.appendChild(i);
  }
  const tx = document.createElement('div');
  tx.className = 'tx';
  const a = document.createElement('b'),
    b = document.createElement('span');
  a.textContent = s.t;
  b.textContent = sub || s.a;
  tx.append(a, b);
  r.append(im, tx);
  r.onclick = () => songPick(s);
  return r;
}
function songShow(list, head, note) {
  songList.innerHTML = '';
  songList.scrollTop = 0;
  if (head && list.length) {
    const h = document.createElement('p');
    h.textContent = head;
    songList.appendChild(h);
  }
  for (const s of list) {
    const r = songRow(s);
    if (!head) r.classList.add('hit');
    songList.appendChild(r);
  }
  if (note) {
    const h = document.createElement('p');
    h.textContent = note;
    songList.appendChild(h);
  }
  const q = songQ.value.trim();
  if (q) {
    const m = q.split(/\s+[-–]\s+/),
      s = { t: m[0].slice(0, 80), a: (m[1] || '').slice(0, 60) };
    songList.appendChild(songRow(s, m[1] ? m[1] + ' · 직접 적기' : '이대로 적기 (제목 - 가수)'));
  }
}
// 검색 공급자. 다른 음악 API로 바꾸려면 이 함수만 교체: (검색어) → Promise<[{t,a,art,p}]>
async function songSearch(q) {
  if (Net.on) {
    const r = await api('GET', 'music/search?q=' + encodeURIComponent(q));
    if (!r.ok) throw Error('search ' + r.code);
    return r.j.songs || [];
  }
  const url =
    'https://itunes.apple.com/search?media=music&entity=song&country=KR&lang=ko_kr&limit=25&term=' + encodeURIComponent(q);
  const conv = j =>
    (j.results || [])
      .filter(r => r.trackName)
      .map(r => ({ t: r.trackName, a: r.artistName || '', art: r.artworkUrl100 || '', p: r.previewUrl || '' }));
  try {
    const r = await fetch(url);
    if (!r.ok) throw 0;
    return conv(await r.json());
  } catch (_) {}
  return new Promise((ok, no) => {
    const cb = '_song' + Date.now() + ((Math.random() * 1e4) | 0),
      el = document.createElement('script'),
      end = () => {
        clearTimeout(tm);
        delete window[cb];
        el.remove();
      },
      tm = setTimeout(() => {
        end();
        no();
      }, 7000);
    window[cb] = j => {
      end();
      ok(conv(j));
    };
    el.onerror = () => {
      end();
      no();
    };
    el.src = url + '&callback=' + cb;
    document.head.appendChild(el);
  });
}
// ---------- 인기곡: 여러 창구를 차례로 두드려 먼저 되는 것을 씀. 6시간 동안 기억 ----------
const CHART_KEY = 'meadow-chart-v1';
const CHART_SRC = [
  'https://rss.marketingtools.apple.com/api/v2/kr/music/most-played/100/songs.json',
  'https://rss.applemarketingtools.com/api/v2/kr/music/most-played/100/songs.json',
  'https://itunes.apple.com/kr/rss/topsongs/limit=100/json',
];
function chartRows(j) {
  const f = (j && j.feed) || {};
  if (Array.isArray(f.results))
    return f.results.map(r => ({
      id: String(r.id || ''),
      t: r.name || '',
      a: r.artistName || '',
      art: r.artworkUrl100 || '',
      p: '',
    }));
  if (Array.isArray(f.entry))
    return f.entry.map(r => {
      const im = r['im:image'] || [],
        lk = [].concat(r.link || []);
      return {
        id: (r.id && r.id.attributes && r.id.attributes['im:id']) || '',
        t: (r['im:name'] && r['im:name'].label) || '',
        a: (r['im:artist'] && r['im:artist'].label) || '',
        art: im.length ? im[im.length - 1].label : '',
        p: (lk.find(l => l.attributes && l.attributes.rel === 'enclosure') || { attributes: {} }).attributes.href || '',
      };
    });
  return [];
}
let chartGo = null;
function songChart() {
  let old = null;
  try {
    old = JSON.parse(localStorage.getItem(CHART_KEY) || 'null');
  } catch (_) {}
  if (old && Date.now() - old.at < 216e5 && old.l.length) return Promise.resolve(old.l);
  return (
    chartGo ||
    (chartGo = (async () => {
      for (const url of Net.on ? ['/api/music/chart'] : CHART_SRC) {
        const ac = new AbortController(),
          tm = setTimeout(() => ac.abort(), 6000);
        try {
          const r = await fetch(url, { signal: ac.signal });
          if (!r.ok) continue;
          const j = await r.json(),
            l = (j.songs || chartRows(j)).filter(s => s.t).slice(0, 100);
          if (l.length) {
            try {
              localStorage.setItem(CHART_KEY, JSON.stringify({ at: Date.now(), l }));
            } catch (_) {}
            return l;
          }
        } catch (_) {
        } finally {
          clearTimeout(tm);
        }
      }
      if (old && old.l.length) return old.l;
      throw 0;
    })().finally(() => {
      chartGo = null;
    }))
  );
}
// 검색 전 첫 화면: 최근에 고른 노래 몇 개 + 인기곡
function songHome() {
  const n = ++Song.seq,
    rec = songRecent().slice(0, 4);
  songShow(rec, '최근에 고른 노래');
  const h = document.createElement('p');
  h.textContent = '지금 많이 듣는 노래';
  songList.appendChild(h);
  const w = document.createElement('p');
  w.className = 'wait';
  w.textContent = '불러오는 중...';
  songList.appendChild(w);
  songChart().then(
    l => {
      if (n !== Song.seq || !Song.open) return;
      w.remove();
      l.forEach((s, i) => {
        const r = songRow(s);
        r.classList.add('rank');
        const b = document.createElement('i');
        b.textContent = i + 1;
        r.prepend(b);
        songList.appendChild(r);
      });
    },
    () => {
      if (n === Song.seq) {
        w.textContent = '인기곡을 불러오지 못했어요. 검색하거나 직접 적어도 돼요';
      }
    },
  );
}
songQ.addEventListener('input', () => {
  clearTimeout(Song.tm);
  const q = songQ.value.trim(),
    n = ++Song.seq;
  if (!q) {
    songHome();
    return;
  }
  if (!songList.querySelector('.hit')) songShow([], '', '찾는 중...');
  Song.tm = setTimeout(async () => {
    let l = [],
      note = '';
    try {
      l = await songSearch(q);
      if (!l.length) note = '찾은 노래가 없어요';
    } catch (_) {
      note = '지금은 검색이 안 돼요';
    }
    if (n === Song.seq && Song.open) songShow(l, '', note);
  }, 320);
});
songQ._key = e => {
  if (e.key === 'Escape') setSongSheet(false);
  if (e.key === 'Enter') songQ.blur();
};
addEventListener(
  'pointerdown',
  e => {
    if (Song.open && !e.target.closest('#songSheet')) {
      setSongSheet(false);
      if (e.target === c) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    }
  },
  { capture: true },
);
{
  let y0 = null;
  const gp = $i('songGrip');
  gp.addEventListener('pointerdown', e => {
    y0 = e.clientY;
    try {
      gp.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  gp.addEventListener('pointerup', e => {
    if (y0 !== null && (e.clientY - y0 > 40 || abs(e.clientY - y0) < 5)) setSongSheet(false);
    y0 = null;
  });
}
