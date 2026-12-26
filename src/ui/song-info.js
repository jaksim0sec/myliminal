// 노래 말풍선을 누르면 어떤 노래인지 보여 줌: 앨범 그림 · 제목 · 가수 · 한마디 · 들으러 가기
function songInfo(p) {
  const s = p && p.meta.song;
  if (!s) return;
  const art = $i('siA'),
    q = encodeURIComponent(`${s.t} ${s.a || ''}`.trim());
  art.replaceChildren();
  if (/^https:\/\//.test(s.art || '')) {
    const im = new Image();
    im.alt = '';
    im.onerror = () => im.remove();
    im.src = s.art.replace(/\/\d+x\d+(bb)?\./, '/400x400bb.');
    art.appendChild(im);
  }
  $i('siT').textContent = s.t;
  $i('siS').textContent = s.a || '';
  $i('siM').textContent = p.meta.memo || '';
  const go = u => () => open(u, '_blank', 'noopener,noreferrer');
  $i('siY').onclick = go('https://www.youtube.com/results?search_query=' + q);
  $i('siG').onclick = go(
    /^[0-9]{1,18}$/.test(s.id || '')
      ? 'https://music.apple.com/kr/song/' + s.id
      : 'https://music.apple.com/kr/search?term=' + q,
  );
  openSheet('si');
}
gripClose(document.querySelector('#si .grip'), $i('si'), () => closeSheet());
