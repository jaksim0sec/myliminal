// 물건 분류. 물건마다 꼬리표를 여러 개 붙이고, 서랍 위 줄에서 꼬리표를 누르거나 찾아서 거름
//   새 물건을 만들면 여기에 한 줄만 추가하면 됨. 앞에 쓴 꼬리표가 그 물건을 가장 잘 말해 주는 것
const TAGS = {
  mailbox: '편지 빈티지 쓸모',
  locks: '편지 감성 쓸모',
  bulbs: '감성 불빛 사진 카페 쓸모',
  pendant: '감성 불빛 카페',
  lantern: '불빛 캠핑 감성',
  lamp: '불빛 감성 카페',
  easel: '사진 감성 쓸모',
  mural: '감성 사진 카페 쓸모',
  greenhouse: '카페 자연 감성',
  housewin: '카페 감성',
  table: '카페',
  pool: '카페 감성 자연',
  blossom: '자연 감성',
  pot: '자연 카페',
  camper: '캠핑 감성 불빛',
  train: '감성 리미널',
  desk: '학교',
  board: '학교 쓸모',
  locker: '학교 리미널',
  classwin: '학교 감성 리미널',
  snowman: '겨울',
  radio: '빈티지 노래 쓸모',
  cairn: '자연 쓸모',
  door: '리미널 쓸모',
  'door-fly': '리미널',
  torii: '유적 리미널',
  column: '유적 리미널',
  arch: '유적',
  crt: '빈티지 영상 쓸모',
  'crt-sphere': '빈티지 영상 쓸모',
  'crt-console': '빈티지 영상 쓸모',
};
const TAG_ROW = ['감성', '카페', '불빛', '빈티지', '학교', '캠핑', '자연', '겨울', '리미널', '유적', '쓸모'];
// 찾을 때 같이 걸리는 말
const TAG_WORD = {
  bulbs: '폴라로이드 앵두전구 조명 전등',
  pendant: '펜던트 조명 전등 달',
  lantern: '등불 조명 전등',
  lamp: '조명 전등 무드등',
  easel: '그림 액자 전시 이젤 아이돌',
  mural: '벽화 그림 전시 흰벽 낙서 아이돌',
  greenhouse: '유리 식물 비닐하우스',
  housewin: '벽 창문 인테리어',
  table: '책상 의자 가구 바',
  pool: '분수 물 수영장 연못',
  blossom: '벚꽃 나무 벚나무',
  pot: '식물 화초',
  camper: '차 자동차 여행',
  train: '기차 지하철 모노레일 바다 물 선로',
  desk: '교실 의자 가구',
  board: '교실 글씨 낙서',
  locker: '교실 복도',
  classwin: '교실 커튼 창문',
  snowman: '눈 크리스마스',
  radio: '음악 카세트',
  mailbox: '우체통 쪽지',
  locks: '남산 하트 우체통 쪽지',
  cairn: '돌',
  crt: 'tv 티비 유튜브',
  'crt-sphere': 'tv 티비 유튜브',
  'crt-console': 'tv 티비 유튜브',
};
const tagsOf = id => (TAGS[id] || '').split(' ').filter(Boolean);
const Tag = { on: '', q: '' };
function tagHit(id) {
  if (!TAGS[id]) return false;
  if (Tag.on && !tagsOf(id).includes(Tag.on)) return false;
  const q = Tag.q.toLowerCase().replace(/[#\s]/g, '');
  return !q || (PropTypes.get(id).name + TAGS[id] + (TAG_WORD[id] || '')).toLowerCase().replace(/\s/g, '').includes(q);
}
const tagRow = document.getElementById('tagRow'),
  tagQ = document.getElementById('tagQ');
function tagPick(k) {
  Tag.on = Tag.on === k ? '' : k;
  Tag.q = tagQ.value = '';
  tagRow.classList.remove('typing');
  tagApply();
}
function tagApply() {
  for (const b of tagRow.querySelectorAll('.tgc')) b.classList.toggle('on', b.dataset.k === Tag.on);
  let n = 0;
  if (Drawer.tab === 'obj')
    for (const q of Drawer.cells) {
      const on = tagHit(q.id);
      q.el.style.display = on ? '' : 'none';
      n += on;
    }
  document.getElementById('tagNo').style.display = n || Drawer.tab !== 'obj' ? 'none' : '';
  sheetBody.scrollTop = sheetBody.scrollLeft = 0;
}
for (const k of ['', ...TAG_ROW]) {
  const b = document.createElement('div');
  b.className = 'tgc' + (k ? '' : ' on');
  b.dataset.k = k;
  b.setAttribute('role', 'button');
  b.textContent = k ? '#' + k : '전체';
  b.onclick = () => (k ? tagPick(k) : ((Tag.on = ''), tagApply()));
  tagRow.appendChild(b);
}
tagQ.addEventListener('input', () => {
  Tag.q = tagQ.value;
  if (Tag.q) Tag.on = ''; // 찾기는 언제나 전체에서
  tagRow.classList.toggle('typing', !!Tag.q);
  tagApply();
});
tagQ._key = e => {
  if (e.key === 'Enter' && !e.isComposing) tagQ.blur();
};
