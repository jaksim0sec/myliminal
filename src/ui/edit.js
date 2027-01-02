// 편집 모드: 소품 선택 · 끌어서 이동 · 회전 다이얼 · 세부 설정 칩 · 삭제
//   캔버스 입력(input 모듈)에서 editDown/editMove/editUp/editHeroMove/editCamMove를 부름
// 소품별 세부 설정 칩 (색 동그라미 · 토글). 크기 −/+는 모든 소품 공통
const crtShell = [0xd3cbb8, 0x6a4630];
const toneCols = fn => {
  const seen = new Map();
  for (let t = 0; t < 6; t++) {
    const c = fn((t + 0.5) / 6);
    if (!seen.has(c)) seen.set(c, t);
  }
  return [...seen].map(([c, t]) => ({ v: t, c }));
};
const PROP_UI = {
  mailbox: [{ type: 'act', icon: 'letter', label: '편지함 열기', fn: () => setTimeout(boxOpen) }],
  easel: [
    { type: 'act', icon: 'pic', label: '사진 걸기', show: p => !p._live, fn: p => easelPick(p) },
    { type: 'act', icon: 'dice', label: '그리는 중...', show: p => !!p._live, fn() {} },
    ...EZ_STYLES.map(([k, n], i) => ({
      type: 'act',
      icon: 'brush',
      label: n + '로',
      show: p => !p._live && EZ_SRC.has(p.uid) && EZ_SRC.get(p.uid).style !== k,
      fn: p => {
        easelPaint(p, EZ_SRC.get(p.uid).im, k);
      },
    })),
    {
      type: 'act',
      icon: 'mend',
      label: '비우기',
      show: p => !p._live && !!p.meta.img,
      fn: p => {
        Props.update(p, { meta: { img: '', ar: 0.79 } });
        EZ_SRC.delete(p.uid);
        buildChips();
      },
    },
    { type: 'act', icon: 'link', label: '이름 · 링크', show: p => !p._live && !!p.meta.img, fn: p => linkOpen(p) },
    { key: 'wood', type: 'swatch', opts: EASEL_WOODS.map((c, i) => ({ v: i, c })) },
  ],
  radio: [{ key: 'tone', type: 'swatch', opts: RADIO_TONES.map((c, i) => ({ v: i, c })) }],
  crt: [
    {
      key: 'wood',
      type: 'swatch',
      opts: [
        { v: false, c: crtShell[0] },
        { v: true, c: crtShell[1] },
      ],
    },
    { key: 'antenna', type: 'toggle', icon: 'antenna' },
  ],
  'crt-sphere': [
    {
      key: 'tone',
      type: 'swatch',
      opts: toneCols(sd => [0xf2efe8, 0xf08a3c, 0x9fd8c8, 0xd94a3a][Math.floor(((sd * 7.3) % 1) * 4)]),
    },
    { key: 'antenna', type: 'toggle', icon: 'antenna' },
  ],
  'crt-console': [
    { key: 'tone', type: 'swatch', opts: toneCols(sd => [0x6e4527, 0x8a5a32, 0x4e3220][Math.floor(((sd * 5.1) % 1) * 3)]) },
    { key: 'antenna', type: 'toggle', icon: 'antenna' },
  ],
};
const DOOR_COLS = [0xf0f1f2, 0xe9d9b8, 0x9fb8c9, 0xb5483c, 0x2f3436];
const reroll = {
    type: 'act',
    icon: 'dice',
    label: '새 모양',
    fn: p => Props.update(p, { meta: { sd: 1 + Math.floor(Math.random() * 9999) } }),
  },
  scat = { type: 'act', icon: 'scatter', label: '흩뿌리기', fn: p => scatterProp(p) };
const matSw = {
    key: 'm',
    type: 'swatch',
    opts: [
      { v: 0, c: 0xd9d3c4 },
      { v: 1, c: 0x9fd6c6 },
      { v: 2, c: 0xffffff },
    ],
  },
  endless = { key: 'inf', type: 'toggle', icon: 'inf', label: '끝없이' },
  doorSw = { key: 'c', type: 'swatch', opts: DOOR_COLS.map((c, i) => ({ v: i, c })) };
for (const k in RUIN_COLS)
  PROP_UI[k] = [
    { type: 'mode', icon: 'hammer', label: '부수기' },
    {
      type: 'act',
      icon: 'mend',
      label: '고치기',
      show: p => !!(p.meta.f && p.meta.f.length),
      fn: p => {
        Props.update(p, { meta: { f: null } });
        p._an = null;
        buildChips();
      },
    },
    { key: 'c', type: 'swatch', opts: RUIN_COLS[k].map((c, i) => ({ v: i, c })) },
    {
      type: 'act',
      icon: 'dice',
      label: '새 결',
      show: p => !(p.meta.f && p.meta.f.length),
      fn: p => Props.update(p, { meta: { sd: 1 + Math.floor(Math.random() * 9999) } }),
    },
  ];
const doorLink = { type: 'act', icon: 'link', label: '이어 주기', fn: p => linkOpen(p) };
for (const k of ['crt', 'crt-sphere', 'crt-console'])
  PROP_UI[k].unshift({ type: 'act', icon: 'play', label: '영상 걸기', fn: p => linkOpen(p) });
Object.assign(PROP_UI, {
  hall: [matSw, endless, reroll],
  room: [matSw, reroll],
  stair: [matSw, endless, reroll],
  door: [doorLink, doorSw, scat],
  'door-fly': [
    doorLink,
    doorSw,
    { type: 'act', icon: 'up', label: '올리기', join: true, fn: p => Props.update(p, { h: Math.min(16, p.h + 0.7) }) },
    { type: 'act', icon: 'down', label: '내리기', fn: p => Props.update(p, { h: Math.max(0.1, p.h - 0.7) }) },
    reroll,
    scat,
  ],
});
for(const k of ["hall","room","stair"]) PROP_UI[k].unshift({type:"act",icon:"link",label:"결합 해제",show:p=>!!p.meta.joint,fn:assemblyDetach});
for (const [k, l] of [
  ['letter', '편지'],
  ['antenna', '안테나'],
])
  for (const a of Object.values(PROP_UI)) for (const o of a) if (o.key === k) o.label = l;
for (const k of ['mailbox', 'easel', 'radio', 'crt', 'crt-sphere', 'crt-console']) PROP_UI[k].push(scat);
const ICON = iconSet({
  brush: 'paint-brush',
  hammer: 'hammer',
  mend: 'wrench',
  note: 'music-notes',
  pic: 'image',
  play: 'play',
  back: 'caret-left',
  inf: 'infinity',
  dice: 'dice-five',
  scatter: 'circles-three-plus',
  up: 'arrow-up',
  down: 'arrow-down',
  letter: 'envelope-simple',
  stone: 'stack',
  antenna: 'television-simple',
  minus: 'minus',
  plus: 'plus',
  x: 'x',
  copy: 'copy',
  trash: 'trash',
  home: 'house',
  camera: 'camera',
  link: 'link',
  key: 'key',
  eye: 'eye',
  share: 'export',
  chat: 'chat-circle-dots',
  game: 'game-controller',
  check: 'check',
  erase: 'eraser',
  more: 'dots-three',
  right: 'caret-right',
  door: 'door-open',
  turn: 'arrow-clockwise',
  smudge: 'hand-pointing',
  snow: 'snowflake',
  petal: 'flower',
  leaf: 'leaf',
  person: 'user',
  bell: 'bell',
  search: 'magnifying-glass',
  reset: 'arrow-counter-clockwise',
  text: 'text-align-left',
  moon: 'moon',
});
const svgI = (k, d) => d || ICON[k];
const hex = c => '#' + c.toString(16).padStart(6, '0');
